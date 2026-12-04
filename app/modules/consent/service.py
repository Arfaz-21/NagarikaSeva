"""Consent service enforcing consent and under-18 parental consent."""

from __future__ import annotations

from datetime import UTC, datetime

from fastapi import HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.modules.auth.models import User
from app.modules.auth.service import calculate_age
from app.modules.consent.models import ConsentRecord
from app.modules.consent.schemas import (
    ConsentOut,
    ConsentStatusOut,
    GrantConsentRequest,
    ParentalConsentRequest,
)


def _get_latest_active_consent(
    db: Session, user_id: str, purpose: str = "document_processing"
) -> ConsentRecord | None:
    return db.scalar(
        select(ConsentRecord)
        .where(
            ConsentRecord.user_id == user_id,
            ConsentRecord.purpose == purpose,
            ConsentRecord.granted.is_(True),
            ConsentRecord.revoked_at.is_(None),
        )
        .order_by(desc(ConsentRecord.granted_at))
    )


def grant_consent(
    db: Session, user: User, payload: GrantConsentRequest
) -> ConsentRecord:
    """Record citizen consent for a given purpose."""
    if not payload.accepted_terms:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="accepted_terms must be true to record consent.",
        )

    is_minor = calculate_age(user.date_of_birth) < 18
    existing = _get_latest_active_consent(db, user.id, payload.purpose)
    if existing:
        existing.policy_version = payload.policy_version
        existing.is_minor_at_consent = is_minor
        existing.parental_consent_required = is_minor
        db.add(existing)
        db.commit()
        db.refresh(existing)
        return existing

    record = ConsentRecord(
        user_id=user.id,
        purpose=payload.purpose,
        granted=True,
        is_minor_at_consent=is_minor,
        parental_consent_required=is_minor,
        parental_consent_granted=False,
        policy_version=payload.policy_version,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def grant_parental_consent(
    db: Session, user: User, payload: ParentalConsentRequest
) -> ConsentRecord:
    """Record parental/guardian consent step for users under 18."""
    if not payload.guardian_confirmed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="guardian_confirmed must be true to record parental consent.",
        )

    record = _get_latest_active_consent(db, user.id, payload.purpose)
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Citizen consent must be recorded before parental consent.",
        )

    record.parental_consent_granted = True
    record.guardian_name = payload.guardian_name.strip()
    record.guardian_relationship = payload.guardian_relationship.strip()
    record.parental_consent_at = datetime.now(UTC)
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def revoke_consent(
    db: Session, user: User, purpose: str = "document_processing"
) -> ConsentRecord | None:
    """Revoke any active consent for the specified purpose."""
    record = _get_latest_active_consent(db, user.id, purpose)
    if record is None:
        return None
    record.granted = False
    record.parental_consent_granted = False
    record.revoked_at = datetime.now(UTC)
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def get_consent_status(
    db: Session, user: User, purpose: str = "document_processing"
) -> ConsentStatusOut:
    """Evaluate whether user currently meets consent requirements."""
    is_minor = calculate_age(user.date_of_birth) < 18
    record = _get_latest_active_consent(db, user.id, purpose)

    if record is None:
        return ConsentStatusOut(
            can_process_documents=False,
            reason="Consent has not been granted for document processing.",
            is_minor=is_minor,
            parental_consent_required=is_minor,
            parental_consent_granted=False,
            active_consent=None,
        )

    if is_minor and not record.parental_consent_granted:
        return ConsentStatusOut(
            can_process_documents=False,
            reason="Users under 18 require a completed parental consent step.",
            is_minor=True,
            parental_consent_required=True,
            parental_consent_granted=False,
            active_consent=ConsentOut.model_validate(record),
        )

    return ConsentStatusOut(
        can_process_documents=True,
        reason="Active consent verified.",
        is_minor=is_minor,
        parental_consent_required=is_minor,
        parental_consent_granted=record.parental_consent_granted,
        active_consent=ConsentOut.model_validate(record),
    )


def ensure_document_processing_consent(db: Session, user: User) -> ConsentRecord:
    """Gate document upload and OCR processing behind active consent (+ parental for <18)."""
    status_out = get_consent_status(db, user, purpose="document_processing")
    if not status_out.can_process_documents:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=status_out.reason,
        )
    record = _get_latest_active_consent(db, user.id, "document_processing")
    assert record is not None
    return record
