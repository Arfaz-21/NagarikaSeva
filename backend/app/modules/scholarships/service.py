"""Scholarships eligibility evaluation and document checklist service."""

from __future__ import annotations

from datetime import date, timedelta

from fastapi import HTTPException, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.modules.auth.models import User
from app.modules.documents.models import Document
from app.modules.eligibility.rule_engine import evaluate_rules
from app.modules.eligibility.service import build_confirmed_citizen_facts
from app.modules.scholarships.models import Scholarship
from app.modules.scholarships.schemas import (
    EligibleScholarshipsResponse,
    ExpiringDocumentItem,
    ScholarshipChecklistOut,
    ScholarshipEvaluationItem,
    ScholarshipOut,
)


def list_scholarships(
    db: Session,
    q: str | None = None,
    provider_type: str | None = None,
    active_only: bool = True,
) -> list[Scholarship]:
    stmt = select(Scholarship).order_by(Scholarship.code)
    if active_only:
        stmt = stmt.where(Scholarship.is_active.is_(True))
    if provider_type:
        stmt = stmt.where(Scholarship.provider_type == provider_type.lower())
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                Scholarship.name.ilike(pattern),
                Scholarship.description.ilike(pattern),
                Scholarship.provider_name.ilike(pattern),
                Scholarship.code.ilike(pattern),
            )
        )
    return list(db.scalars(stmt).all())


def get_scholarship_or_404(
    db: Session, scholarship_id: str, active_only: bool = False
) -> Scholarship:
    s = db.get(Scholarship, scholarship_id)
    if s is None or (active_only and not s.is_active):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scholarship not found.",
        )
    return s


def evaluate_all_scholarships_for_user(
    db: Session,
    user: User,
    provider_type: str | None = None,
) -> EligibleScholarshipsResponse:
    """Deterministically evaluate all active scholarships into 3 states."""
    facts = build_confirmed_citizen_facts(db, user)
    scholarships = list_scholarships(db, provider_type=provider_type, active_only=True)

    eligible: list[ScholarshipEvaluationItem] = []
    more_info_needed: list[ScholarshipEvaluationItem] = []
    not_eligible: list[ScholarshipEvaluationItem] = []

    for sch in scholarships:
        res = evaluate_rules(sch.eligibility_rules, facts)
        item = ScholarshipEvaluationItem(
            scholarship=ScholarshipOut.model_validate(sch),
            status=res.status,
            reasons=res.reasons,
            missing_fields=res.missing_fields,
            matched_conditions=res.matched_conditions,
            failed_conditions=res.failed_conditions,
        )
        if res.status == "ELIGIBLE":
            eligible.append(item)
        elif res.status == "MORE_INFO_NEEDED":
            more_info_needed.append(item)
        else:
            not_eligible.append(item)

    return EligibleScholarshipsResponse(
        eligible=eligible,
        more_info_needed=more_info_needed,
        not_eligible=not_eligible,
    )


def get_scholarship_checklist(
    db: Session,
    user: User,
    scholarship_id: str,
    reference_date: date | None = None,
) -> ScholarshipChecklistOut:
    """Compute required, missing, unconfirmed, expiring, and expired documents."""
    sch = get_scholarship_or_404(db, scholarship_id, active_only=True)
    docs = list(db.scalars(select(Document).where(Document.user_id == user.id)).all())

    today = reference_date or date.today()
    alert_cutoff = today + timedelta(days=get_settings().expiry_alert_days)

    confirmed_by_type: dict[str, list[Document]] = {}
    unconfirmed_types: set[str] = set()
    for d in docs:
        if d.confirmed:
            confirmed_by_type.setdefault(d.document_type, []).append(d)
        else:
            unconfirmed_types.add(d.document_type)

    confirmed_valid: list[str] = []
    missing: list[str] = []
    unconfirmed_needed: list[str] = []
    expiring_soon: list[ExpiringDocumentItem] = []
    expired: list[ExpiringDocumentItem] = []

    for req_doc in sch.required_documents:
        matching_confirmed = confirmed_by_type.get(req_doc, [])
        if not matching_confirmed:
            missing.append(req_doc)
            if req_doc in unconfirmed_types:
                unconfirmed_needed.append(req_doc)
            continue

        # Check if at least one confirmed doc of this type is non-expired
        has_non_expired = False
        for d in matching_confirmed:
            if d.expiry_date is None:
                has_non_expired = True
            elif d.expiry_date <= today:
                expired.append(
                    ExpiringDocumentItem(
                        document_id=d.id,
                        document_type=d.document_type,
                        expiry_date=d.expiry_date,
                        days_remaining=(d.expiry_date - today).days,
                        status="EXPIRED",
                    )
                )
            else:
                has_non_expired = True
                if d.expiry_date <= alert_cutoff:
                    expiring_soon.append(
                        ExpiringDocumentItem(
                            document_id=d.id,
                            document_type=d.document_type,
                            expiry_date=d.expiry_date,
                            days_remaining=(d.expiry_date - today).days,
                            status="EXPIRING_SOON",
                        )
                    )

        if has_non_expired:
            confirmed_valid.append(req_doc)
        else:
            missing.append(req_doc)

    ready = len(missing) == 0
    return ScholarshipChecklistOut(
        scholarship_id=sch.id,
        scholarship_code=sch.code,
        scholarship_name=sch.name,
        required_documents=list(sch.required_documents),
        custom_requirements=list(sch.custom_requirements),
        confirmed_valid_documents=confirmed_valid,
        missing_documents=missing,
        unconfirmed_uploaded_documents=unconfirmed_needed,
        expiring_soon_documents=expiring_soon,
        expired_documents=expired,
        ready_to_apply=ready,
    )
