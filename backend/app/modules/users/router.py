"""Users API routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.auth.models import User
from app.modules.users.schemas import (
    CitizenProfileOut,
    CitizenProfileUpdate,
    DataDeletionOut,
)
from app.modules.users.service import (
    delete_user_account_and_data,
    get_or_create_profile,
    update_profile,
)

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/me/profile", response_model=CitizenProfileOut)
def get_my_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CitizenProfileOut:
    """Return the authenticated user's citizen profile."""
    profile = get_or_create_profile(db, current_user.id)
    return CitizenProfileOut.model_validate(profile)


@router.put("/me/profile", response_model=CitizenProfileOut)
def update_my_profile(
    payload: CitizenProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CitizenProfileOut:
    """Update the authenticated user's citizen profile."""
    profile = update_profile(db, current_user.id, payload)
    return CitizenProfileOut.model_validate(profile)


@router.delete("/me", response_model=DataDeletionOut)
def delete_my_account(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DataDeletionOut:
    """Delete the authenticated user's account and all associated data & files."""
    return delete_user_account_and_data(db, current_user)
