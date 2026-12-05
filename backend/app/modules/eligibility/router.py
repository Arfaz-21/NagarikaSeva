"""Eligibility and schemes API routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.auth.models import User
from app.modules.eligibility.explainer import ExplanationOut
from app.modules.eligibility.schemas import (
    EligibilityEvaluationOut,
    ExplainRequest,
    SchemeOut,
)
from app.modules.eligibility.service import (
    evaluate_user_for_all_schemes,
    evaluate_user_for_scheme,
    explain_evaluation,
    get_scheme_or_404,
    list_schemes,
    list_user_evaluations,
)

schemes_router = APIRouter(prefix="/schemes", tags=["schemes"])
eligibility_router = APIRouter(prefix="/eligibility", tags=["eligibility"])


@schemes_router.get("", response_model=list[SchemeOut])
def get_schemes(
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
) -> list[SchemeOut]:
    """List active schemes (seed records are marked SAMPLE with last_verified=null)."""
    return [SchemeOut.model_validate(s) for s in list_schemes(db, active_only=True)]


@schemes_router.get("/{scheme_id}", response_model=SchemeOut)
def get_scheme(
    scheme_id: str,
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
) -> SchemeOut:
    """Retrieve a single scheme definition."""
    return SchemeOut.model_validate(get_scheme_or_404(db, scheme_id))


@eligibility_router.post("/evaluate/{scheme_id}", response_model=EligibilityEvaluationOut)
def evaluate_scheme(
    scheme_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> EligibilityEvaluationOut:
    """Deterministically evaluate user eligibility for a scheme."""
    ev = evaluate_user_for_scheme(db, current_user, scheme_id)
    return EligibilityEvaluationOut.model_validate(ev)


@eligibility_router.post("/evaluate-all", response_model=list[EligibilityEvaluationOut])
def evaluate_all_schemes(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[EligibilityEvaluationOut]:
    """Deterministically evaluate user eligibility across all active schemes."""
    evs = evaluate_user_for_all_schemes(db, current_user)
    return [EligibilityEvaluationOut.model_validate(e) for e in evs]


@eligibility_router.get("/history", response_model=list[EligibilityEvaluationOut])
def get_evaluation_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[EligibilityEvaluationOut]:
    """Get authenticated user's eligibility evaluation history."""
    evs = list_user_evaluations(db, current_user.id)
    return [EligibilityEvaluationOut.model_validate(e) for e in evs]


@eligibility_router.post(
    "/evaluations/{evaluation_id}/explain", response_model=ExplanationOut
)
def explain_result(
    evaluation_id: str,
    payload: ExplainRequest | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ExplanationOut:
    """Explain a deterministic eligibility result strictly from database records."""
    question = payload.question if payload else None
    return explain_evaluation(db, current_user.id, evaluation_id, question=question)
