"""Document upload, masking, background OCR extraction, confirmation, and deletion."""

from __future__ import annotations

import logging
from datetime import UTC, date, datetime
from typing import Any

from fastapi import BackgroundTasks, HTTPException, UploadFile, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings
from app.modules.auth.models import User
from app.modules.consent.service import ensure_document_processing_consent
from app.modules.documents.masking import (
    MaskingError,
    mask_aadhaar_image,
    redact_aadhaar_in_dict,
)
from app.modules.documents.models import Document
from app.modules.documents.ocr import OCRProvider, get_ocr_provider
from app.modules.documents.schemas import (
    DocumentConfirmRequest,
    DocumentDeleteOut,
    DocumentExtractionOut,
    DocumentType,
)
from app.modules.documents.storage import (
    delete_encrypted_file,
    read_encrypted_file,
    read_upload_bounded,
    sanitize_filename,
    save_encrypted_file,
    validate_uploaded_file,
)
from app.modules.notifications.models import Notification
from app.modules.users.service import get_or_create_profile

logger = logging.getLogger(__name__)

_PROFILE_SYNC_FIELDS = {
    "state",
    "district",
    "annual_family_income",
    "category",
    "education_level",
    "sslc_percentage",
    "puc_percentage",
    "percentage",
    "occupation",
    "bank_name",
    "gender",
    "disability_percentage",
    "aadhaar_last4",
}


def _create_ocr_notification(
    db: Session,
    doc: Document,
    low_confidence: bool,
) -> None:
    if low_confidence:
        notif = Notification(
            user_id=doc.user_id,
            document_id=doc.id,
            notification_type="LOW_CONFIDENCE",
            title=f"Clearer upload needed: {doc.document_type}",
            message=(
                f"OCR confidence for '{doc.original_filename}' was low "
                f"({doc.overall_confidence:.2f}). Please upload a clearer document "
                "or enter the fields manually."
            ),
            dedup_key=f"ocr_low:{doc.id}",
        )
    else:
        notif = Notification(
            user_id=doc.user_id,
            document_id=doc.id,
            notification_type="OCR_READY",
            title=f"Document ready for confirmation: {doc.document_type}",
            message=(
                f"OCR finished for '{doc.original_filename}'. "
                "Please review and confirm the extracted fields."
            ),
            dedup_key=f"ocr_ready:{doc.id}",
        )
    existing = db.scalar(
        select(Notification).where(
            Notification.user_id == doc.user_id,
            Notification.dedup_key == notif.dedup_key,
        )
    )
    if existing is None:
        db.add(notif)


def run_document_ocr_job(
    document_id: str,
    db_bind: Any,
    ocr_provider_name: str | None = None,
) -> None:
    """Background task that decrypts stored document in memory and runs OCR."""
    settings = get_settings()
    SessionFactory = sessionmaker(
        bind=db_bind, autoflush=False, autocommit=False, expire_on_commit=False
    )
    provider: OCRProvider = get_ocr_provider(ocr_provider_name)

    with SessionFactory() as db:
        doc = db.get(Document, document_id)
        if doc is None:
            return
        doc.ocr_status = "PROCESSING"
        db.add(doc)
        db.commit()

        try:
            plaintext = read_encrypted_file(doc.encrypted_path)
            result = provider.extract_with_confidence(
                raw_bytes=plaintext,
                document_type=doc.document_type,
                content_type=doc.content_type,
            )
            extracted_clean = redact_aadhaar_in_dict(result.fields)
            if doc.document_type == DocumentType.AADHAAR and doc.aadhaar_last4:
                extracted_clean["aadhaar_last4"] = doc.aadhaar_last4
                extracted_clean["masked_aadhaar"] = f"XXXX-XXXX-{doc.aadhaar_last4}"

            doc.extracted_fields = extracted_clean
            doc.field_confidences = result.field_confidences
            doc.overall_confidence = result.overall_confidence
            if doc.issue_date is None and result.issue_date is not None:
                doc.issue_date = result.issue_date
            if doc.expiry_date is None and result.expiry_date is not None:
                doc.expiry_date = result.expiry_date

            is_low = result.overall_confidence < settings.ocr_low_confidence_threshold
            if is_low:
                doc.ocr_status = "LOW_CONFIDENCE"
                doc.low_confidence_warning = (
                    f"OCR confidence ({result.overall_confidence:.2f}) is below the "
                    f"threshold ({settings.ocr_low_confidence_threshold:.2f}). "
                    "Please upload a clearer image or enter the fields manually."
                )
            else:
                doc.ocr_status = "PENDING_CONFIRMATION"
                doc.low_confidence_warning = None

            _create_ocr_notification(db, doc, low_confidence=is_low)
            db.add(doc)
            db.commit()
        except Exception:  # noqa: BLE001
            logger.exception("Background OCR job failed for document_id=%s", document_id)
            doc.ocr_status = "FAILED"
            doc.low_confidence_warning = (
                "OCR processing failed. Please upload a clearer document or enter fields manually."
            )
            db.add(doc)
            db.commit()


async def upload_and_queue_document(
    db: Session,
    user: User,
    document_type: DocumentType,
    file: UploadFile,
    background_tasks: BackgroundTasks,
    issue_date: date | None = None,
    expiry_date: date | None = None,
    ocr_provider: OCRProvider | None = None,
) -> Document:
    """Validate consent & file, mask Aadhaar synchronously if applicable, encrypt, and queue OCR."""
    ensure_document_processing_consent(db, user)

    raw_bytes = await read_upload_bounded(file)
    filename = sanitize_filename(file.filename)
    detected_mime = validate_uploaded_file(
        raw_bytes=raw_bytes,
        filename=filename,
        declared_content_type=file.content_type,
    )

    provider = ocr_provider or get_ocr_provider()
    aadhaar_masked = False
    aadhaar_last4: str | None = None
    bytes_to_encrypt = raw_bytes

    if document_type == DocumentType.AADHAAR:
        try:
            bytes_to_encrypt, aadhaar_last4 = mask_aadhaar_image(
                raw_bytes=raw_bytes,
                content_type=detected_mime,
                ocr_provider=provider,
            )
            aadhaar_masked = True
        except MaskingError as exc:
            logger.warning(
                "Aadhaar masking failed for user_id=%s: %s", user.id, str(exc)
            )
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=(
                    f"Aadhaar masking failed; file deleted and nothing was saved. "
                    f"Please upload a clearer Aadhaar image again. ({exc})"
                ),
            ) from exc

    encrypted_path = save_encrypted_file(user.id, bytes_to_encrypt)
    try:
        doc = Document(
            user_id=user.id,
            document_type=document_type.value,
            original_filename=filename[:255],
            content_type=detected_mime,
            file_size=len(bytes_to_encrypt),
            encrypted_path=encrypted_path,
            aadhaar_masked=aadhaar_masked,
            aadhaar_last4=aadhaar_last4,
            ocr_provider=provider.provider_name,
            ocr_status="QUEUED",
            extracted_fields={},
            field_confidences={},
            overall_confidence=None,
            confirmed_fields=None,
            confirmed=False,
            issue_date=issue_date,
            expiry_date=expiry_date,
        )
        db.add(doc)
        db.commit()
        db.refresh(doc)
    except Exception:
        db.rollback()
        delete_encrypted_file(encrypted_path)
        raise

    background_tasks.add_task(
        run_document_ocr_job,
        doc.id,
        db.get_bind(),
        provider.provider_name,
    )

    logger.info(
        "Document %s uploaded and queued for OCR (user_id=%s type=%s masked=%s)",
        doc.id,
        user.id,
        document_type.value,
        aadhaar_masked,
    )
    return doc


def list_user_documents(db: Session, user_id: str) -> list[Document]:
    """List documents owned by the user."""
    return list(
        db.scalars(
            select(Document)
            .where(Document.user_id == user_id)
            .order_by(desc(Document.created_at))
        ).all()
    )


def get_owned_document(db: Session, user_id: str, document_id: str) -> Document:
    """Fetch a document and strictly enforce user ownership."""
    doc = db.get(Document, document_id)
    if doc is None or doc.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found.",
        )
    return doc


def get_document_extraction(
    db: Session, user_id: str, document_id: str
) -> DocumentExtractionOut:
    """Return OCR extraction status, extracted fields, and confidence details."""
    doc = get_owned_document(db, user_id, document_id)
    settings = get_settings()
    low_conf = (
        doc.ocr_status == "LOW_CONFIDENCE"
        or (
            doc.overall_confidence is not None
            and doc.overall_confidence < settings.ocr_low_confidence_threshold
        )
    )
    return DocumentExtractionOut(
        document_id=doc.id,
        document_type=doc.document_type,
        ocr_status=doc.ocr_status,
        ocr_provider=doc.ocr_provider,
        extracted_fields=doc.extracted_fields,
        field_confidences=doc.field_confidences,
        overall_confidence=doc.overall_confidence,
        low_confidence=low_conf,
        low_confidence_warning=doc.low_confidence_warning,
        issue_date=doc.issue_date,
        expiry_date=doc.expiry_date,
        confirmed=doc.confirmed,
    )


def confirm_document_fields(
    db: Session,
    user: User,
    document_id: str,
    payload: DocumentConfirmRequest,
) -> Document:
    """Confirm (or manually enter/correct) OCR fields and dates before eligibility use."""
    doc = get_owned_document(db, user.id, document_id)
    ensure_document_processing_consent(db, user)

    sanitized_fields = redact_aadhaar_in_dict(payload.confirmed_fields)
    if doc.document_type == DocumentType.AADHAAR and doc.aadhaar_last4:
        sanitized_fields["aadhaar_last4"] = doc.aadhaar_last4
        sanitized_fields["masked_aadhaar"] = f"XXXX-XXXX-{doc.aadhaar_last4}"

    if payload.issue_date is not None:
        doc.issue_date = payload.issue_date
    if payload.expiry_date is not None:
        doc.expiry_date = payload.expiry_date

    doc.confirmed_fields = sanitized_fields
    doc.confirmed = True
    doc.ocr_status = "CONFIRMED"
    doc.confirmed_at = datetime.now(UTC)

    if payload.sync_to_profile:
        profile = get_or_create_profile(db, user.id)
        for key, value in sanitized_fields.items():
            if key in _PROFILE_SYNC_FIELDS and value is not None:
                setattr(profile, key, value)
        db.add(profile)

    db.add(doc)
    db.commit()
    db.refresh(doc)
    return doc


def download_decrypted_document(
    db: Session, user_id: str, document_id: str
) -> tuple[Document, bytes]:
    """Decrypt and return the stored (masked if Aadhaar) document bytes."""
    doc = get_owned_document(db, user_id, document_id)
    plaintext = read_encrypted_file(doc.encrypted_path)
    return doc, plaintext


def delete_user_document(
    db: Session, user_id: str, document_id: str
) -> DocumentDeleteOut:
    """Delete an owned document record and its encrypted file on disk."""
    doc = get_owned_document(db, user_id, document_id)
    file_deleted = delete_encrypted_file(doc.encrypted_path)
    db.delete(doc)
    db.commit()
    return DocumentDeleteOut(
        deleted=True,
        document_id=document_id,
        file_deleted=file_deleted,
    )


def get_confirmed_document_attributes(db: Session, user_id: str) -> dict[str, Any]:
    """Collect merged attributes ONLY from user-confirmed documents."""
    docs = db.scalars(
        select(Document)
        .where(Document.user_id == user_id, Document.confirmed.is_(True))
        .order_by(Document.confirmed_at)
    ).all()
    merged: dict[str, Any] = {}
    for doc in docs:
        if doc.confirmed_fields:
            merged.update(redact_aadhaar_in_dict(doc.confirmed_fields))
    return merged
