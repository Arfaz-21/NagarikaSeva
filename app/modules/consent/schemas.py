"""Consent Pydantic v2 schemas."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class GrantConsentRequest(BaseModel):
    purpose: str = Field(default="document_processing", min_length=2, max_length=64)
    accepted_terms: bool
    policy_version: str = Field(default="1.0", min_length=1, max_length=32)


class ParentalConsentRequest(BaseModel):
    purpose: str = Field(default="document_processing", min_length=2, max_length=64)
    guardian_name: str = Field(min_length=2, max_length=200)
    guardian_relationship: str = Field(min_length=2, max_length=64)
    guardian_confirmed: bool


class RevokeConsentRequest(BaseModel):
    purpose: str = Field(default="document_processing", min_length=2, max_length=64)


class ConsentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    purpose: str
    granted: bool
    is_minor_at_consent: bool
    parental_consent_required: bool
    parental_consent_granted: bool
    guardian_name: str | None
    guardian_relationship: str | None
    policy_version: str
    granted_at: datetime
    parental_consent_at: datetime | None
    revoked_at: datetime | None


class ConsentStatusOut(BaseModel):
    can_process_documents: bool
    reason: str
    is_minor: bool
    parental_consent_required: bool
    parental_consent_granted: bool
    active_consent: ConsentOut | None
