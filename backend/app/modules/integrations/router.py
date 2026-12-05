"""Integration API routes (mock adapters clearly labelled)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.applications.models import Application
from app.modules.auth.models import User
from app.modules.integrations.mock_adapters import (
    get_application_status_adapter,
    get_digilocker_adapter,
    get_scholarship_portal_adapter,
)
from app.modules.integrations.schemas import (
    ApplicationStatusResult,
    DigiLockerFetchResult,
    ScholarshipPortalListResult,
)

router = APIRouter(prefix="/integrations", tags=["integrations"])


@router.get("/digilocker/documents", response_model=DigiLockerFetchResult)
def mock_digilocker_fetch(
    current_user: User = Depends(get_current_user),
) -> DigiLockerFetchResult:
    """Fetch dummy documents from the MOCK_DIGILOCKER adapter."""
    adapter = get_digilocker_adapter()
    return adapter.fetch_documents(current_user.id)


@router.get("/buddy4study/catalog", response_model=ScholarshipPortalListResult)
def mock_buddy4study_catalog(
    _current_user: User = Depends(get_current_user),
) -> ScholarshipPortalListResult:
    """Fetch SAMPLE opportunities from the MOCK_BUDDY4STUDY adapter (no scraping)."""
    adapter = get_scholarship_portal_adapter()
    return adapter.list_sample_opportunities()


@router.get("/status/{external_reference}", response_model=ApplicationStatusResult)
def mock_external_status(
    external_reference: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ApplicationStatusResult:
    """Query simulated status only for an external_reference owned by current_user."""
    owned = db.scalar(
        select(Application).where(
            Application.user_id == current_user.id,
            Application.external_reference == external_reference,
        )
    )
    if owned is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application reference not found.",
        )
    adapter = get_application_status_adapter()
    return adapter.check_status(external_reference)
