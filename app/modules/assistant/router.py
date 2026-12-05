"""Assistant API routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.assistant.schemas import AssistantAskRequest, AssistantAskResponse
from app.modules.assistant.service import ask_assistant
from app.modules.auth.models import User

router = APIRouter(prefix="/assistant", tags=["assistant"])


@router.post("/ask", response_model=AssistantAskResponse)
def ask_voice_assistant(
    payload: AssistantAskRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AssistantAskResponse:
    """Ask the bilingual (en/kn) DB-grounded assistant via text or audio."""
    return ask_assistant(db, current_user, payload)
