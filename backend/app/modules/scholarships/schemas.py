"""Scholarships Pydantic v2 schemas."""

from __future__ import annotations

from datetime import date, datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.modules.eligibility.rule_engine import RuleValidationError, validate_rule_tree


class ScholarshipCreateRequest(BaseModel):
    code: str = Field(min_length=2, max_length=64)
    name: str = Field(min_length=2, max_length=255)
    provider_type: Literal["government", "private"] = "government"
    provider_name: str = Field(min_length=2, max_length=200)
    description: str = Field(min_length=2)
    eligibility_rules: dict[str, Any]
    required_documents: list[str] = Field(default_factory=list)
    custom_requirements: list[str] = Field(default_factory=list)
    deadline: date | None = None
    source_url: str | None = Field(default=None, max_length=512)
    is_sample: bool = True

    @field_validator("eligibility_rules")
    @classmethod
    def _validate_rules(cls, value: dict[str, Any]) -> dict[str, Any]:
        try:
            validate_rule_tree(value)
        except RuleValidationError as exc:
            raise ValueError(str(exc)) from exc
        return value


class ScholarshipOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    code: str
    name: str
    provider_type: str
    provider_name: str
    description: str
    eligibility_rules: dict[str, Any]
    required_documents: list[str]
    custom_requirements: list[str]
    deadline: date | None
    source_url: str | None
    is_sample: bool
    data_status: str
    last_verified: datetime | None
    verified_by: str | None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class ScholarshipEvaluationItem(BaseModel):
    scholarship: ScholarshipOut
    status: Literal["ELIGIBLE", "MORE_INFO_NEEDED", "NOT_ELIGIBLE"]
    reasons: list[str]
    missing_fields: list[str]
    matched_conditions: list[dict[str, Any]]
    failed_conditions: list[dict[str, Any]]


class EligibleScholarshipsResponse(BaseModel):
    eligible: list[ScholarshipEvaluationItem]
    more_info_needed: list[ScholarshipEvaluationItem]
    not_eligible: list[ScholarshipEvaluationItem]


class ExpiringDocumentItem(BaseModel):
    document_id: str
    document_type: str
    expiry_date: date
    days_remaining: int
    status: Literal["EXPIRED", "EXPIRING_SOON"]


class ScholarshipChecklistOut(BaseModel):
    scholarship_id: str
    scholarship_code: str
    scholarship_name: str
    required_documents: list[str]
    custom_requirements: list[str]
    confirmed_valid_documents: list[str]
    missing_documents: list[str]
    unconfirmed_uploaded_documents: list[str]
    expiring_soon_documents: list[ExpiringDocumentItem]
    expired_documents: list[ExpiringDocumentItem]
    ready_to_apply: bool
