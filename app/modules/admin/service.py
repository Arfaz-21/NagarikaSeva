"""Admin service functions for managing scholarships, schemes, certificates, and rules."""

from __future__ import annotations

from datetime import UTC, datetime

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.modules.admin.schemas import (
    AdminDeleteOut,
    AdminStatsOut,
    CertificateUpdateRequest,
    CertificateVerifyRequest,
    RulesUpdateRequest,
    SchemeUpdateRequest,
    SchemeVerifyRequest,
    ScholarshipUpdateRequest,
)
from app.modules.applications.models import Application
from app.modules.auth.models import User
from app.modules.certificates.models import Certificate
from app.modules.certificates.schemas import CertificateCreateRequest
from app.modules.certificates.service import get_certificate_or_404
from app.modules.documents.models import Document
from app.modules.eligibility.models import EligibilityEvaluation, Scheme
from app.modules.eligibility.schemas import SchemeCreateRequest
from app.modules.eligibility.service import get_scheme_or_404
from app.modules.scholarships.models import Scholarship
from app.modules.scholarships.schemas import ScholarshipCreateRequest
from app.modules.scholarships.service import get_scholarship_or_404


def create_scheme_admin(db: Session, payload: SchemeCreateRequest) -> Scheme:
    if db.scalar(select(Scheme).where(Scheme.code == payload.code)):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Scheme with code '{payload.code}' already exists.",
        )
    scheme = Scheme(
        code=payload.code,
        name=payload.name,
        jurisdiction=payload.jurisdiction,
        sector=payload.sector,
        description=payload.description,
        benefits_summary=payload.benefits_summary,
        category=payload.category,
        eligibility_rules=payload.eligibility_rules,
        required_documents=payload.required_documents,
        deadline=payload.deadline,
        source_url=payload.source_url,
        is_sample=payload.is_sample,
        data_status="SAMPLE" if payload.is_sample else "UNVERIFIED",
        last_verified=None,
        verified_by=None,
    )
    db.add(scheme)
    db.commit()
    db.refresh(scheme)
    return scheme


def update_scheme_admin(
    db: Session, scheme_id: str, payload: SchemeUpdateRequest
) -> Scheme:
    scheme = get_scheme_or_404(db, scheme_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(scheme, field, value)
    db.add(scheme)
    db.commit()
    db.refresh(scheme)
    return scheme


def delete_scheme_admin(db: Session, scheme_id: str) -> AdminDeleteOut:
    scheme = get_scheme_or_404(db, scheme_id)
    db.delete(scheme)
    db.commit()
    return AdminDeleteOut(deleted=True, resource_type="scheme", resource_id=scheme_id)


def update_scheme_rules_admin(
    db: Session, scheme_id: str, payload: RulesUpdateRequest
) -> Scheme:
    scheme = get_scheme_or_404(db, scheme_id)
    scheme.eligibility_rules = payload.eligibility_rules
    if payload.required_documents is not None:
        scheme.required_documents = payload.required_documents
    db.add(scheme)
    db.commit()
    db.refresh(scheme)
    return scheme


def verify_scheme_admin(
    db: Session, scheme_id: str, admin_user: User, payload: SchemeVerifyRequest
) -> Scheme:
    scheme = get_scheme_or_404(db, scheme_id)
    if payload.deadline is not None:
        scheme.deadline = payload.deadline
    if payload.source_url is not None:
        scheme.source_url = payload.source_url
    if payload.description is not None:
        scheme.description = payload.description
    if payload.eligibility_rules is not None:
        scheme.eligibility_rules = payload.eligibility_rules

    scheme.is_sample = False
    scheme.data_status = "VERIFIED"
    scheme.last_verified = datetime.now(UTC)
    scheme.verified_by = admin_user.id
    db.add(scheme)
    db.commit()
    db.refresh(scheme)
    return scheme


def create_scholarship_admin(
    db: Session, payload: ScholarshipCreateRequest
) -> Scholarship:
    if db.scalar(select(Scholarship).where(Scholarship.code == payload.code)):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Scholarship with code '{payload.code}' already exists.",
        )
    sch = Scholarship(
        code=payload.code,
        name=payload.name,
        provider_type=payload.provider_type,
        provider_name=payload.provider_name,
        description=payload.description,
        eligibility_rules=payload.eligibility_rules,
        required_documents=payload.required_documents,
        custom_requirements=payload.custom_requirements,
        deadline=payload.deadline,
        source_url=payload.source_url,
        is_sample=payload.is_sample,
        data_status="SAMPLE" if payload.is_sample else "UNVERIFIED",
        last_verified=None,
        verified_by=None,
    )
    db.add(sch)
    db.commit()
    db.refresh(sch)
    return sch


def update_scholarship_admin(
    db: Session, scholarship_id: str, payload: ScholarshipUpdateRequest
) -> Scholarship:
    sch = get_scholarship_or_404(db, scholarship_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(sch, field, value)
    db.add(sch)
    db.commit()
    db.refresh(sch)
    return sch


def delete_scholarship_admin(db: Session, scholarship_id: str) -> AdminDeleteOut:
    sch = get_scholarship_or_404(db, scholarship_id)
    db.delete(sch)
    db.commit()
    return AdminDeleteOut(
        deleted=True, resource_type="scholarship", resource_id=scholarship_id
    )


def update_scholarship_rules_admin(
    db: Session, scholarship_id: str, payload: RulesUpdateRequest
) -> Scholarship:
    sch = get_scholarship_or_404(db, scholarship_id)
    sch.eligibility_rules = payload.eligibility_rules
    if payload.required_documents is not None:
        sch.required_documents = payload.required_documents
    db.add(sch)
    db.commit()
    db.refresh(sch)
    return sch


def verify_scholarship_admin(
    db: Session, scholarship_id: str, admin_user: User, payload: SchemeVerifyRequest
) -> Scholarship:
    sch = get_scholarship_or_404(db, scholarship_id)
    if payload.deadline is not None:
        sch.deadline = payload.deadline
    if payload.source_url is not None:
        sch.source_url = payload.source_url
    if payload.description is not None:
        sch.description = payload.description
    if payload.eligibility_rules is not None:
        sch.eligibility_rules = payload.eligibility_rules
    sch.is_sample = False
    sch.data_status = "VERIFIED"
    sch.last_verified = datetime.now(UTC)
    sch.verified_by = admin_user.id
    db.add(sch)
    db.commit()
    db.refresh(sch)
    return sch


def create_certificate_admin(
    db: Session, payload: CertificateCreateRequest
) -> Certificate:
    if db.scalar(select(Certificate).where(Certificate.code == payload.code)):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Certificate with code '{payload.code}' already exists.",
        )
    cert = Certificate(
        code=payload.code,
        name=payload.name,
        document_type=payload.document_type,
        issuing_authority=payload.issuing_authority,
        jurisdiction=payload.jurisdiction,
        description=payload.description,
        official_url=payload.official_url,
        required_documents=payload.required_documents,
        steps=payload.steps,
        validity_months=payload.validity_months,
        renewal_steps=payload.renewal_steps,
        is_sample=payload.is_sample,
        data_status="SAMPLE" if payload.is_sample else "UNVERIFIED",
        last_verified=None,
        verified_by=None,
    )
    db.add(cert)
    db.commit()
    db.refresh(cert)
    return cert


def update_certificate_admin(
    db: Session, certificate_id: str, payload: CertificateUpdateRequest
) -> Certificate:
    cert = get_certificate_or_404(db, certificate_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(cert, field, value)
    db.add(cert)
    db.commit()
    db.refresh(cert)
    return cert


def delete_certificate_admin(db: Session, certificate_id: str) -> AdminDeleteOut:
    cert = get_certificate_or_404(db, certificate_id)
    db.delete(cert)
    db.commit()
    return AdminDeleteOut(
        deleted=True, resource_type="certificate", resource_id=certificate_id
    )


def verify_certificate_admin(
    db: Session,
    certificate_id: str,
    admin_user: User,
    payload: CertificateVerifyRequest,
) -> Certificate:
    cert = get_certificate_or_404(db, certificate_id)
    if payload.official_url is not None:
        cert.official_url = payload.official_url
    if payload.steps is not None:
        cert.steps = payload.steps
    if payload.renewal_steps is not None:
        cert.renewal_steps = payload.renewal_steps
    if payload.validity_months is not None:
        cert.validity_months = payload.validity_months
    cert.is_sample = False
    cert.data_status = "VERIFIED"
    cert.last_verified = datetime.now(UTC)
    cert.verified_by = admin_user.id
    db.add(cert)
    db.commit()
    db.refresh(cert)
    return cert


def get_admin_stats(db: Session) -> AdminStatsOut:
    unverified_schemes = (
        db.scalar(select(func.count(Scheme.id)).where(Scheme.last_verified.is_(None))) or 0
    )
    unverified_schs = (
        db.scalar(
            select(func.count(Scholarship.id)).where(Scholarship.last_verified.is_(None))
        )
        or 0
    )
    unverified_certs = (
        db.scalar(
            select(func.count(Certificate.id)).where(Certificate.last_verified.is_(None))
        )
        or 0
    )
    return AdminStatsOut(
        total_users=db.scalar(select(func.count(User.id))) or 0,
        total_documents=db.scalar(select(func.count(Document.id))) or 0,
        total_evaluations=db.scalar(select(func.count(EligibilityEvaluation.id))) or 0,
        total_applications=db.scalar(select(func.count(Application.id))) or 0,
        total_scholarships=db.scalar(select(func.count(Scholarship.id))) or 0,
        total_schemes=db.scalar(select(func.count(Scheme.id))) or 0,
        total_certificates=db.scalar(select(func.count(Certificate.id))) or 0,
        unverified_sample_records=unverified_schemes + unverified_schs + unverified_certs,
    )
