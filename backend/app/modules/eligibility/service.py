"""Eligibility service combining confirmed citizen facts with 3-state JSON rules."""

from __future__ import annotations

from typing import Any

from fastapi import HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.modules.auth.models import User
from app.modules.auth.service import calculate_age
from app.modules.documents.masking import redact_aadhaar_in_dict
from app.modules.documents.service import get_confirmed_document_attributes
from app.modules.eligibility.explainer import ExplanationOut, get_explainer_provider
from app.modules.eligibility.models import EligibilityEvaluation, Scheme
from app.modules.eligibility.rule_engine import evaluate_rules
from app.modules.users.service import get_or_create_profile


def build_confirmed_citizen_facts(db: Session, user: User) -> dict[str, Any]:
    """Assemble evaluation facts ONLY from user DOB, CitizenProfile, and CONFIRMED docs.

    Unconfirmed OCR-extracted fields are strictly excluded.
    """
    profile = get_or_create_profile(db, user.id)
    facts: dict[str, Any] = {
        "age": calculate_age(user.date_of_birth),
    }

    confirmed_doc_attrs = get_confirmed_document_attributes(db, user.id)
    facts.update(confirmed_doc_attrs)

    if profile.questionnaire_answers:
        facts.update(redact_aadhaar_in_dict(profile.questionnaire_answers))

    profile_fields = {
        "state": profile.state,
        "district": profile.district,
        "annual_family_income": profile.annual_family_income,
        "category": profile.category,
        "education_level": profile.education_level,
        "sslc_percentage": profile.sslc_percentage,
        "puc_percentage": profile.puc_percentage,
        "percentage": profile.percentage,
        "occupation": profile.occupation,
        "bank_name": profile.bank_name,
        "is_farmer": profile.is_farmer,
        "owns_dairy": profile.owns_dairy,
        "is_business_owner": profile.is_business_owner,
        "land_acres": profile.land_acres,
        "gender": profile.gender,
        "disability_percentage": profile.disability_percentage,
    }
    for key, val in profile_fields.items():
        if val is not None:
            facts[key] = val

    if profile.extra_attributes:
        facts.update(redact_aadhaar_in_dict(profile.extra_attributes))

    return redact_aadhaar_in_dict(facts)


def list_schemes(db: Session, active_only: bool = True) -> list[Scheme]:
    stmt = select(Scheme).order_by(Scheme.code)
    if active_only:
        stmt = stmt.where(Scheme.is_active.is_(True))
    return list(db.scalars(stmt).all())


def get_scheme_or_404(
    db: Session, scheme_id: str, active_only: bool = False
) -> Scheme:
    scheme = db.get(Scheme, scheme_id)
    if scheme is None or (active_only and not scheme.is_active):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scheme not found.",
        )
    return scheme


def evaluate_user_for_scheme(
    db: Session, user: User, scheme_id: str
) -> EligibilityEvaluation:
    """Run deterministic 3-state JSON rule evaluation for a user and persist snapshot."""
    scheme = get_scheme_or_404(db, scheme_id)
    if not scheme.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Scheme is currently inactive.",
        )

    facts = build_confirmed_citizen_facts(db, user)
    result = evaluate_rules(scheme.eligibility_rules, facts)

    evaluation = EligibilityEvaluation(
        user_id=user.id,
        scheme_id=scheme.id,
        status=result.status,
        eligible=result.eligible,
        matched_conditions=result.matched_conditions,
        failed_conditions=result.failed_conditions,
        missing_fields=result.missing_fields,
        reasons=result.reasons,
        input_snapshot=facts,
    )
    db.add(evaluation)
    db.commit()
    db.refresh(evaluation)
    return evaluation


def evaluate_user_for_all_schemes(
    db: Session, user: User
) -> list[EligibilityEvaluation]:
    """Evaluate all active schemes deterministically for the current user."""
    schemes = list_schemes(db, active_only=True)
    facts = build_confirmed_citizen_facts(db, user)
    evaluations: list[EligibilityEvaluation] = []

    for scheme in schemes:
        result = evaluate_rules(scheme.eligibility_rules, facts)
        ev = EligibilityEvaluation(
            user_id=user.id,
            scheme_id=scheme.id,
            status=result.status,
            eligible=result.eligible,
            matched_conditions=result.matched_conditions,
            failed_conditions=result.failed_conditions,
            missing_fields=result.missing_fields,
            reasons=result.reasons,
            input_snapshot=facts,
        )
        db.add(ev)
        evaluations.append(ev)

    db.commit()
    for ev in evaluations:
        db.refresh(ev)
    return evaluations


def list_user_evaluations(db: Session, user_id: str) -> list[EligibilityEvaluation]:
    return list(
        db.scalars(
            select(EligibilityEvaluation)
            .where(EligibilityEvaluation.user_id == user_id)
            .order_by(desc(EligibilityEvaluation.evaluated_at))
        ).all()
    )


def explain_evaluation(
    db: Session,
    user_id: str,
    evaluation_id: str,
    question: str | None = None,
) -> ExplanationOut:
    """Explain an owned eligibility evaluation strictly from DB content."""
    evaluation = db.get(EligibilityEvaluation, evaluation_id)
    if evaluation is None or evaluation.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Eligibility evaluation not found.",
        )
    scheme = get_scheme_or_404(db, evaluation.scheme_id)
    explainer = get_explainer_provider()
    return explainer.explain(scheme, evaluation, question=question)
