"""Certificates search and renewal alert service."""

from __future__ import annotations

from datetime import date, timedelta

from fastapi import HTTPException, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.modules.auth.models import User
from app.modules.certificates.models import Certificate
from app.modules.certificates.schemas import CertificateRenewalAlertOut
from app.modules.documents.models import Document


def search_certificates(
    db: Session,
    q: str | None = None,
    jurisdiction: str | None = None,
    active_only: bool = True,
) -> list[Certificate]:
    stmt = select(Certificate).order_by(Certificate.code)
    if active_only:
        stmt = stmt.where(Certificate.is_active.is_(True))
    if jurisdiction:
        stmt = stmt.where(Certificate.jurisdiction == jurisdiction.lower())
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                Certificate.name.ilike(pattern),
                Certificate.description.ilike(pattern),
                Certificate.document_type.ilike(pattern),
            )
        )
    return list(db.scalars(stmt).all())


def get_certificate_or_404(
    db: Session, certificate_id: str, active_only: bool = False
) -> Certificate:
    cert = db.get(Certificate, certificate_id)
    if cert is None or (active_only and not cert.is_active):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Certificate guide not found.",
        )
    return cert


def get_certificate_renewal_alerts(
    db: Session, user: User, reference_date: date | None = None
) -> list[CertificateRenewalAlertOut]:
    """Check user's documents for upcoming expiry or expiration and attach renewal steps."""
    today = reference_date or date.today()
    cutoff = today + timedelta(days=get_settings().expiry_alert_days)

    docs = list(
        db.scalars(
            select(Document).where(
                Document.user_id == user.id,
                Document.expiry_date.is_not(None),
            )
        ).all()
    )
    certs_by_type = {
        c.document_type: c
        for c in db.scalars(select(Certificate).where(Certificate.is_active.is_(True))).all()
    }

    alerts: list[CertificateRenewalAlertOut] = []
    for doc in docs:
        if doc.expiry_date is None or doc.expiry_date > cutoff:
            continue
        cert = certs_by_type.get(doc.document_type)
        alert_status = "EXPIRED" if doc.expiry_date <= today else "EXPIRING_SOON"
        alerts.append(
            CertificateRenewalAlertOut(
                document_id=doc.id,
                document_type=doc.document_type,
                expiry_date=doc.expiry_date,
                days_remaining=(doc.expiry_date - today).days,
                alert_status=alert_status,
                certificate_name=cert.name if cert else None,
                official_url=cert.official_url if cert else None,
                renewal_steps=list(cert.renewal_steps) if cert else [],
            )
        )
    return alerts
