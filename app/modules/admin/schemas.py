"""Admin Pydantic v2 schemas."""

from __future__ import annotations

from datetime import date
from typing import Any, Literal

from pydantic import BaseModel, Field, field_validator

from app.modules.eligibility.rule_engine import RuleValidationError, validate_rule_tree


class SchemeUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=255)
    jurisdiction: Literal["central", "karnataka"] | None = None
    sector: str | None = Field(default=None, max_length=64)
    description: str | None = Field(default=None, min_length=2)
    benefits_summary: str | None = None
    category: str | None = Field(default=None, max_length=64)
    required_documents: list[str] | None = None
    deadline: date | None = None
    source_url: str | None = Field(default=None, max_length=512)
    is_active: bool | None = None


class ScholarshipUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=255)
    provider_type: Literal["government", "private"] | None = None
    provider_name: str | None = Field(default=None, min_length=2, max_length=200)
    description: str | None = Field(default=None, min_length=2)
    required_documents: list[str] | None = None
    custom_requirements: list[str] | None = None
    deadline: date | None = None
    source_url: str | None = Field(default=None, max_length=512)
    is_active: bool | None = None


class CertificateUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=255)
    issuing_authority: str | None = Field(default=None, min_length=2, max_length=200)
    jurisdiction: Literal["central", "karnataka"] | None = None
    description: str | None = Field(default=None, min_length=2)
    official_url: str | None = Field(default=None, max_length=512)
    required_documents: list[str] | None = None
    steps: list[str] | None = None
    validity_months: int | None = Field(default=None, ge=1)
    renewal_steps: list[str] | None = None
    is_active: bool | None = None


class AdminDeleteOut(BaseModel):
    deleted: bool
    resource_type: str
    resource_id: str


class SchemeVerifyRequest(BaseModel):
    deadline: date | None = None
    source_url: str | None = Field(default=None, max_length=512)
    description: str | None = None
    eligibility_rules: dict[str, Any] | None = None
    verification_notes: str | None = Field(default=None, max_length=500)

    @field_validator("eligibility_rules")
    @classmethod
    def _validate_rules(cls, value: dict[str, Any] | None) -> dict[str, Any] | None:
        if value is not None:
            try:
                validate_rule_tree(value)
            except RuleValidationError as exc:
                raise ValueError(str(exc)) from exc
        return value


class RulesUpdateRequest(BaseModel):
    eligibility_rules: dict[str, Any]
    required_documents: list[str] | None = None

    @field_validator("eligibility_rules")
    @classmethod
    def _validate_rules(cls, value: dict[str, Any]) -> dict[str, Any]:
        try:
            validate_rule_tree(value)
        except RuleValidationError as exc:
            raise ValueError(str(exc)) from exc
        return value


class CertificateVerifyRequest(BaseModel):
    official_url: str | None = Field(default=None, max_length=512)
    steps: list[str] | None = None
    renewal_steps: list[str] | None = None
    validity_months: int | None = Field(default=None, ge=1)


class AdminStatsOut(BaseModel):
    total_users: int
    total_documents: int
    total_evaluations: int
    total_applications: int
    total_scholarships: int
    total_schemes: int
    total_certificates: int
    unverified_sample_records: int
