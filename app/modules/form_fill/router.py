"""Form-fill demo API routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.auth.models import User
from app.modules.form_fill.schemas import FormFillPreviewOut
from app.modules.form_fill.service import build_scholarship_form_preview

router = APIRouter(prefix="/form-fill", tags=["form-fill"])


@router.post("/scholarships/{scholarship_id}/preview", response_model=FormFillPreviewOut)
def preview_scholarship_form(
    scholarship_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> FormFillPreviewOut:
    """Map confirmed profile & document attributes to a mock scholarship form."""
    return build_scholarship_form_preview(db, current_user, scholarship_id)
