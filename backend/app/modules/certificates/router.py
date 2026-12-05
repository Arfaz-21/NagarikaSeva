"""Certificates API routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.auth.models import User
from app.modules.certificates.schemas import CertificateOut, CertificateRenewalAlertOut
from app.modules.certificates.service import (
    get_certificate_or_404,
    get_certificate_renewal_alerts,
    search_certificates,
)

router = APIRouter(prefix="/certificates", tags=["certificates"])


@router.get("", response_model=list[CertificateOut])
def list_or_search_certificates(
    q: str | None = Query(default=None),
    jurisdiction: str | None = Query(default=None, pattern="^(central|karnataka)$"),
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
) -> list[CertificateOut]:
    """Search certificate guides, official links, required docs, and steps."""
    certs = search_certificates(db, q=q, jurisdiction=jurisdiction, active_only=True)
    return [CertificateOut.model_validate(c) for c in certs]


@router.get("/my-alerts", response_model=list[CertificateRenewalAlertOut])
def my_certificate_expiry_alerts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[CertificateRenewalAlertOut]:
    """Get renewal and expiry alerts for the authenticated user's documents."""
    return get_certificate_renewal_alerts(db, current_user)


@router.get("/{certificate_id}", response_model=CertificateOut)
def get_certificate(
    certificate_id: str,
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
) -> CertificateOut:
    """Get full certificate guide, steps, and renewal instructions."""
    return CertificateOut.model_validate(
        get_certificate_or_404(db, certificate_id, active_only=True)
    )
