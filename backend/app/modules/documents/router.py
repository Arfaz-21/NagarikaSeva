"""Documents API routes."""

from __future__ import annotations

from datetime import date

from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    File,
    Form,
    Response,
    UploadFile,
    status,
)
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.auth.models import User
from app.modules.documents.schemas import (
    DocumentConfirmRequest,
    DocumentDeleteOut,
    DocumentExtractionOut,
    DocumentOut,
    DocumentType,
)
from app.modules.documents.service import (
    confirm_document_fields,
    delete_user_document,
    download_decrypted_document,
    get_document_extraction,
    get_owned_document,
    list_user_documents,
    upload_and_queue_document,
)
from app.modules.documents.storage import sanitize_filename

router = APIRouter(prefix="/documents", tags=["documents"])


@router.post("", response_model=DocumentOut, status_code=status.HTTP_201_CREATED)
async def upload_document(
    background_tasks: BackgroundTasks,
    document_type: DocumentType = Form(...),
    file: UploadFile = File(...),
    issue_date: date | None = Form(default=None),
    expiry_date: date | None = Form(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DocumentOut:
    """Upload, validate, mask (if Aadhaar), encrypt, and queue background OCR."""
    doc = await upload_and_queue_document(
        db=db,
        user=current_user,
        document_type=document_type,
        file=file,
        background_tasks=background_tasks,
        issue_date=issue_date,
        expiry_date=expiry_date,
    )
    return DocumentOut.model_validate(doc)


@router.get("", response_model=list[DocumentOut])
def list_my_documents(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[DocumentOut]:
    """List documents uploaded by the authenticated user."""
    docs = list_user_documents(db, current_user.id)
    return [DocumentOut.model_validate(d) for d in docs]


@router.get("/{document_id}", response_model=DocumentOut)
def get_document(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DocumentOut:
    """Get metadata and OCR fields for an owned document."""
    doc = get_owned_document(db, current_user.id, document_id)
    return DocumentOut.model_validate(doc)


@router.get("/{document_id}/extraction", response_model=DocumentExtractionOut)
def get_extraction(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DocumentExtractionOut:
    """Get OCR extraction results, confidence scores, and low-confidence guidance."""
    return get_document_extraction(db, current_user.id, document_id)


@router.put("/{document_id}/confirm", response_model=DocumentOut)
def confirm_document_put(
    document_id: str,
    payload: DocumentConfirmRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DocumentOut:
    """Confirm or manually enter OCR-extracted fields and dates before eligibility use."""
    doc = confirm_document_fields(db, current_user, document_id, payload)
    return DocumentOut.model_validate(doc)


@router.post("/{document_id}/confirm", response_model=DocumentOut, include_in_schema=False)
def confirm_document_post_alias(
    document_id: str,
    payload: DocumentConfirmRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DocumentOut:
    """Backward-compatible alias for PUT /documents/{id}/confirm."""
    doc = confirm_document_fields(db, current_user, document_id, payload)
    return DocumentOut.model_validate(doc)


@router.get("/{document_id}/download")
def download_document(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    """Download decrypted stored file (Aadhaar files are always masked)."""
    doc, plaintext = download_decrypted_document(db, current_user.id, document_id)
    safe_filename = sanitize_filename(doc.original_filename)
    return Response(
        content=plaintext,
        media_type=doc.content_type,
        headers={
            "Content-Disposition": f'attachment; filename="{safe_filename}"'
        },
    )


@router.delete("/{document_id}", response_model=DocumentDeleteOut)
def delete_document(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DocumentDeleteOut:
    """Delete a user document and remove its encrypted file from disk."""
    return delete_user_document(db, current_user.id, document_id)
