"""Schemes questionnaire and Central/Karnataka recommendation service."""

from __future__ import annotations

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.modules.auth.models import User
from app.modules.documents.masking import redact_aadhaar_in_dict
from app.modules.eligibility.models import Scheme
from app.modules.eligibility.rule_engine import evaluate_rules
from app.modules.eligibility.schemas import SchemeOut
from app.modules.eligibility.service import build_confirmed_citizen_facts
from app.modules.schemes.schemas import (
    SchemeQuestionnaireRequest,
    SchemeRecommendationItem,
    SchemeRecommendationsResponse,
)
from app.modules.users.service import get_or_create_profile


def submit_questionnaire_and_recommend(
    db: Session, user: User, payload: SchemeQuestionnaireRequest
) -> SchemeRecommendationsResponse:
    """Persist questionnaire answers (farming/dairy/business/occupation) and recommend schemes."""
    profile = get_or_create_profile(db, user.id)
    data = payload.model_dump(exclude_unset=True)
    extra = data.pop("extra_answers", None)
    for field, val in data.items():
        if val is not None:
            setattr(profile, field, val)
    if extra:
        merged = dict(profile.questionnaire_answers or {})
        merged.update(redact_aadhaar_in_dict(extra))
        profile.questionnaire_answers = merged
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return get_scheme_recommendations(db, user)


def list_filtered_schemes(
    db: Session,
    q: str | None = None,
    jurisdiction: str | None = None,
    sector: str | None = None,
) -> list[Scheme]:
    stmt = select(Scheme).where(Scheme.is_active.is_(True)).order_by(Scheme.code)
    if jurisdiction:
        stmt = stmt.where(Scheme.jurisdiction == jurisdiction.lower())
    if sector:
        stmt = stmt.where(Scheme.sector == sector.lower())
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                Scheme.name.ilike(pattern),
                Scheme.description.ilike(pattern),
                Scheme.code.ilike(pattern),
            )
        )
    return list(db.scalars(stmt).all())


def get_scheme_recommendations(
    db: Session, user: User, jurisdiction: str | None = None
) -> SchemeRecommendationsResponse:
    """Deterministically recommend Central and Karnataka schemes."""
    facts = build_confirmed_citizen_facts(db, user)
    schemes = list_filtered_schemes(db, jurisdiction=jurisdiction)

    central_eligible: list[SchemeRecommendationItem] = []
    karnataka_eligible: list[SchemeRecommendationItem] = []
    more_info_needed: list[SchemeRecommendationItem] = []
    not_eligible: list[SchemeRecommendationItem] = []

    for scheme in schemes:
        res = evaluate_rules(scheme.eligibility_rules, facts)
        item = SchemeRecommendationItem(
            scheme=SchemeOut.model_validate(scheme),
            status=res.status,
            reasons=res.reasons,
            missing_fields=res.missing_fields,
        )
        if res.status == "ELIGIBLE":
            if scheme.jurisdiction == "central":
                central_eligible.append(item)
            else:
                karnataka_eligible.append(item)
        elif res.status == "MORE_INFO_NEEDED":
            more_info_needed.append(item)
        else:
            not_eligible.append(item)

    return SchemeRecommendationsResponse(
        central_eligible=central_eligible,
        karnataka_eligible=karnataka_eligible,
        more_info_needed=more_info_needed,
        not_eligible=not_eligible,
    )
