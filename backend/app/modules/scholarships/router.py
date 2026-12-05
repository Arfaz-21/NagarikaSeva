"""Scholarships API routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.auth.models import User
from app.modules.scholarships.schemas import (
    EligibleScholarshipsResponse,
    ScholarshipChecklistOut,
    ScholarshipOut,
)
from app.modules.scholarships.service import (
    evaluate_all_scholarships_for_user,
    get_scholarship_checklist,
    get_scholarship_or_404,
    list_scholarships,
)

router = APIRouter(prefix="/scholarships", tags=["scholarships"])


@router.get("", response_model=list[ScholarshipOut])
def get_scholarships(
    q: str | None = Query(default=None),
    provider_type: str | None = Query(default=None, pattern="^(government|private)$"),
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
) -> list[ScholarshipOut]:
    """List or search active government and private scholarships."""
    return [
        ScholarshipOut.model_validate(s)
        for s in list_scholarships(db, q=q, provider_type=provider_type, active_only=True)
    ]


@router.get("/eligible", response_model=EligibleScholarshipsResponse)
def get_eligible_scholarships(
    provider_type: str | None = Query(default=None, pattern="^(government|private)$"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> EligibleScholarshipsResponse:
    """Evaluate all active scholarships deterministically (ELIGIBLE / MORE_INFO_NEEDED / NOT_ELIGIBLE)."""
    return evaluate_all_scholarships_for_user(db, current_user, provider_type=provider_type)


@router.get("/{scholarship_id}", response_model=ScholarshipOut)
def get_scholarship(
    scholarship_id: str,
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
) -> ScholarshipOut:
    """Get a single scholarship by ID."""
    return ScholarshipOut.model_validate(
        get_scholarship_or_404(db, scholarship_id, active_only=True)
    )


@router.get("/{scholarship_id}/checklist", response_model=ScholarshipChecklistOut)
def get_checklist(
    scholarship_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ScholarshipChecklistOut:
    """Return required, missing, unconfirmed, and expiring/expired document checklist."""
    return get_scholarship_checklist(db, current_user, scholarship_id)
