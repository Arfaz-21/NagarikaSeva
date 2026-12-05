"""Applications service (mock adapter submission + manual status tracking)."""

from __future__ import annotations

from fastapi import HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.modules.applications.models import Application
from app.modules.applications.schemas import (
    ApplicationOut,
    ApplicationStatusSyncOut,
    ManualApplicationTrackRequest,
    ManualStatusUpdateRequest,
)
from app.modules.auth.models import User
from app.modules.consent.service import ensure_document_processing_consent
from app.modules.documents.masking import redact_aadhaar_in_dict
from app.modules.eligibility.rule_engine import evaluate_rules
from app.modules.eligibility.service import (
    build_confirmed_citizen_facts,
    get_scheme_or_404,
)
from app.modules.integrations.mock_adapters import get_application_status_adapter
from app.modules.scholarships.service import get_scholarship_or_404


def create_mock_application(
    db: Session, user: User, scheme_id: str
) -> Application:
    """Create and submit an application via the mock adapter after consent & eligibility check."""
    ensure_document_processing_consent(db, user)
    scheme = get_scheme_or_404(db, scheme_id)
    if not scheme.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot apply to an inactive scheme.",
        )

    facts = build_confirmed_citizen_facts(db, user)
    result = evaluate_rules(scheme.eligibility_rules, facts)
    if not result.eligible:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Citizen does not meet deterministic eligibility criteria for this scheme.",
        )

    adapter = get_application_status_adapter()
    submission = adapter.submit_application(scheme.code, facts)

    app_record = Application(
        user_id=user.id,
        scheme_id=scheme.id,
        target_type="scheme",
        target_id=scheme.id,
        tracking_mode="mock_adapter",
        status=submission.status,
        external_reference=submission.external_reference,
        is_mock_submission=adapter.is_mock,
        adapter_label=adapter.provider_label,
        submitted_data_snapshot=redact_aadhaar_in_dict(facts),
    )
    db.add(app_record)
    db.commit()
    db.refresh(app_record)
    return app_record


def create_manual_application_tracker(
    db: Session, user: User, payload: ManualApplicationTrackRequest
) -> Application:
    """Create a manual citizen-tracked application entry (never scrapes portals)."""
    scheme_id: str | None = None
    if payload.target_type == "scheme":
        scheme = get_scheme_or_404(db, payload.target_id)
        scheme_id = scheme.id
    else:
        get_scholarship_or_404(db, payload.target_id)

    record = Application(
        user_id=user.id,
        scheme_id=scheme_id,
        target_type=payload.target_type,
        target_id=payload.target_id,
        tracking_mode="manual",
        status=payload.status,
        external_reference=payload.external_reference,
        notes=payload.notes,
        is_mock_submission=False,
        adapter_label="MANUAL_CITIZEN_TRACKER",
        submitted_data_snapshot={},
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def update_manual_application_status(
    db: Session,
    user_id: str,
    application_id: str,
    payload: ManualStatusUpdateRequest,
) -> Application:
    record = get_owned_application(db, user_id, application_id)
    record.status = payload.status
    if payload.external_reference is not None:
        record.external_reference = payload.external_reference
    if payload.notes is not None:
        record.notes = payload.notes
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def list_user_applications(db: Session, user_id: str) -> list[Application]:
    return list(
        db.scalars(
            select(Application)
            .where(Application.user_id == user_id)
            .order_by(desc(Application.created_at))
        ).all()
    )


def get_owned_application(
    db: Session, user_id: str, application_id: str
) -> Application:
    record = db.get(Application, application_id)
    if record is None or record.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found.",
        )
    return record


def sync_application_status(
    db: Session, user_id: str, application_id: str
) -> ApplicationStatusSyncOut:
    record = get_owned_application(db, user_id, application_id)
    if record.tracking_mode == "manual":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Manual applications are updated via PATCH /applications/{id}/status, not mock portal sync.",
        )
    adapter = get_application_status_adapter()
    status_res = adapter.check_status(record.external_reference or record.id)
    record.status = status_res.status
    db.add(record)
    db.commit()
    db.refresh(record)
    return ApplicationStatusSyncOut(
        application=ApplicationOut.model_validate(record),
        is_mock=status_res.is_mock,
        provider=status_res.provider,
        mock_notice=status_res.mock_notice,
    )
