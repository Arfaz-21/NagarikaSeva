"""Applications API routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.applications.schemas import (
    ApplicationCreateRequest,
    ApplicationOut,
    ApplicationStatusSyncOut,
    ManualApplicationTrackRequest,
    ManualStatusUpdateRequest,
)
from app.modules.applications.service import (
    create_manual_application_tracker,
    create_mock_application,
    get_owned_application,
    list_user_applications,
    sync_application_status,
    update_manual_application_status,
)
from app.modules.auth.models import User

router = APIRouter(prefix="/applications", tags=["applications"])


@router.post("", response_model=ApplicationOut, status_code=status.HTTP_201_CREATED)
def submit_application(
    payload: ApplicationCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ApplicationOut:
    """Submit a mock application after verifying consent and deterministic eligibility."""
    record = create_mock_application(db, current_user, payload.scheme_id)
    return ApplicationOut.model_validate(record)


@router.post("/manual", response_model=ApplicationOut, status_code=status.HTTP_201_CREATED)
def track_manual_application(
    payload: ManualApplicationTrackRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ApplicationOut:
    """Record a manual application entry for citizen self-tracking."""
    record = create_manual_application_tracker(db, current_user, payload)
    return ApplicationOut.model_validate(record)


@router.patch("/{application_id}/status", response_model=ApplicationOut)
def update_manual_status(
    application_id: str,
    payload: ManualStatusUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ApplicationOut:
    """Manually update application status and reference notes."""
    record = update_manual_application_status(db, current_user.id, application_id, payload)
    return ApplicationOut.model_validate(record)


@router.get("", response_model=list[ApplicationOut])
def list_my_applications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ApplicationOut]:
    """List applications belonging to the authenticated user."""
    records = list_user_applications(db, current_user.id)
    return [ApplicationOut.model_validate(r) for r in records]


@router.get("/{application_id}", response_model=ApplicationOut)
def get_application(
    application_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ApplicationOut:
    """Get a single owned application."""
    record = get_owned_application(db, current_user.id, application_id)
    return ApplicationOut.model_validate(record)


@router.post("/{application_id}/sync-status", response_model=ApplicationStatusSyncOut)
def sync_status(
    application_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ApplicationStatusSyncOut:
    """Sync application status from the mock status adapter."""
    return sync_application_status(db, current_user.id, application_id)
