"""Schemes questionnaire and recommendation API routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.auth.models import User
from app.modules.eligibility.schemas import SchemeOut
from app.modules.eligibility.service import get_scheme_or_404
from app.modules.schemes.schemas import (
    SchemeQuestionnaireRequest,
    SchemeRecommendationsResponse,
)
from app.modules.schemes.service import (
    get_scheme_recommendations,
    list_filtered_schemes,
    submit_questionnaire_and_recommend,
)

router = APIRouter(prefix="/schemes", tags=["schemes"])


@router.get("", response_model=list[SchemeOut])
def list_schemes_filtered(
    q: str | None = Query(default=None),
    jurisdiction: str | None = Query(default=None, pattern="^(central|karnataka)$"),
    sector: str | None = Query(default=None),
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
) -> list[SchemeOut]:
    """List or search active Central and Karnataka schemes."""
    return [
        SchemeOut.model_validate(s)
        for s in list_filtered_schemes(db, q=q, jurisdiction=jurisdiction, sector=sector)
    ]


@router.post("/questionnaire", response_model=SchemeRecommendationsResponse)
def submit_questionnaire(
    payload: SchemeQuestionnaireRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SchemeRecommendationsResponse:
    """Save farming/dairy/business/occupation answers and recommend schemes."""
    return submit_questionnaire_and_recommend(db, current_user, payload)


@router.get("/recommendations", response_model=SchemeRecommendationsResponse)
def recommend_schemes(
    jurisdiction: str | None = Query(default=None, pattern="^(central|karnataka)$"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SchemeRecommendationsResponse:
    """Recommend Central and Karnataka schemes using confirmed profile & answers."""
    return get_scheme_recommendations(db, current_user, jurisdiction=jurisdiction)


@router.get("/{scheme_id}", response_model=SchemeOut)
def get_scheme_detail(
    scheme_id: str,
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
) -> SchemeOut:
    """Retrieve full scheme details."""
    return SchemeOut.model_validate(get_scheme_or_404(db, scheme_id, active_only=True))
