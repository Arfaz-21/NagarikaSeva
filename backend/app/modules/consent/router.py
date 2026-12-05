"""Consent API routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.auth.models import User
from app.modules.consent.schemas import (
    ConsentOut,
    ConsentStatusOut,
    GrantConsentRequest,
    ParentalConsentRequest,
    RevokeConsentRequest,
)
from app.modules.consent.service import (
    get_consent_status,
    grant_consent,
    grant_parental_consent,
    revoke_consent,
)

router = APIRouter(prefix="/consents", tags=["consent"])


@router.post("", response_model=ConsentOut, status_code=status.HTTP_201_CREATED)
def record_consent(
    payload: GrantConsentRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ConsentOut:
    """Record citizen consent prior to document processing."""
    record = grant_consent(db, current_user, payload)
    return ConsentOut.model_validate(record)


@router.post("/parental", response_model=ConsentOut)
def record_parental_consent(
    payload: ParentalConsentRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ConsentOut:
    """Record parental/guardian consent step required for users under 18."""
    record = grant_parental_consent(db, current_user, payload)
    return ConsentOut.model_validate(record)


@router.post("/revoke", response_model=ConsentStatusOut)
def revoke_my_consent(
    payload: RevokeConsentRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ConsentStatusOut:
    """Revoke active consent for a purpose."""
    revoke_consent(db, current_user, payload.purpose)
    return get_consent_status(db, current_user, payload.purpose)


@router.get("/status", response_model=ConsentStatusOut)
def consent_status(
    purpose: str = "document_processing",
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ConsentStatusOut:
    """Check whether consent (and parental consent if <18) is satisfied."""
    return get_consent_status(db, current_user, purpose)
