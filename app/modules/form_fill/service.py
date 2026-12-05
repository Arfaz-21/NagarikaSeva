"""Form-fill demo service."""

from __future__ import annotations

from typing import Any

from sqlalchemy.orm import Session

from app.modules.auth.models import User
from app.modules.documents.masking import redact_aadhaar_in_dict
from app.modules.eligibility.service import build_confirmed_citizen_facts
from app.modules.scholarships.service import (
    get_scholarship_checklist,
    get_scholarship_or_404,
)
from app.modules.users.service import get_or_create_profile
from app.modules.form_fill.schemas import FormFillPreviewOut


def build_scholarship_form_preview(
    db: Session, user: User, scholarship_id: str
) -> FormFillPreviewOut:
    """Map confirmed profile and confirmed document fields to a mock scholarship form."""
    sch = get_scholarship_or_404(db, scholarship_id, active_only=True)
    profile = get_or_create_profile(db, user.id)
    facts = build_confirmed_citizen_facts(db, user)
    checklist = get_scholarship_checklist(db, user, scholarship_id)

    masked_aadhaar = (
        f"XXXX-XXXX-{profile.aadhaar_last4}"
        if profile.aadhaar_last4
        else facts.get("masked_aadhaar")
    )

    candidate_form: dict[str, Any] = {
        "applicant_full_name": user.full_name,
        "date_of_birth": user.date_of_birth.isoformat(),
        "masked_aadhaar": masked_aadhaar,
        "state": facts.get("state"),
        "district": facts.get("district"),
        "category": facts.get("category"),
        "annual_family_income": facts.get("annual_family_income"),
        "education_level": facts.get("education_level"),
        "sslc_percentage": facts.get("sslc_percentage"),
        "puc_percentage": facts.get("puc_percentage"),
        "bank_name": facts.get("bank_name"),
    }

    mapped_fields = {
        k: v for k, v in redact_aadhaar_in_dict(candidate_form).items() if v is not None
    }
    missing_form_fields = [k for k, v in candidate_form.items() if v is None]

    return FormFillPreviewOut(
        is_mock_demo=True,
        scholarship_id=sch.id,
        scholarship_code=sch.code,
        scholarship_name=sch.name,
        mapped_fields=mapped_fields,
        missing_form_fields=missing_form_fields,
        checklist_missing_documents=checklist.missing_documents,
        notice=(
            "FORM-FILL DEMO: Only user-confirmed profile and document fields are mapped. "
            "Full Aadhaar numbers are never populated; no external portal submission occurred."
        ),
    )
