"""Eligibility and scheme Pydantic v2 schemas."""

from __future__ import annotations

from datetime import date, datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.modules.eligibility.rule_engine import RuleValidationError, validate_rule_tree


class SchemeCreateRequest(BaseModel):
    code: str = Field(min_length=2, max_length=64)
    name: str = Field(min_length=2, max_length=255)
    jurisdiction: Literal["central", "karnataka"] = "karnataka"
    sector: str = Field(default="welfare", max_length=64)
    description: str = Field(min_length=2)
    benefits_summary: str | None = None
    category: str = Field(default="welfare", max_length=64)
    eligibility_rules: dict[str, Any]
    required_documents: list[str] = Field(default_factory=list)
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


class SchemeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    code: str
    name: str
    jurisdiction: str
    sector: str
    description: str
    benefits_summary: str | None
    category: str
    eligibility_rules: dict[str, Any]
    required_documents: list[str]
    deadline: date | None
    source_url: str | None
    is_sample: bool
    data_status: str
    last_verified: datetime | None
    verified_by: str | None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class EligibilityEvaluationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    scheme_id: str
    status: str
    eligible: bool
    matched_conditions: list[dict[str, Any]]
    failed_conditions: list[dict[str, Any]]
    missing_fields: list[str]
    reasons: list[str]
    input_snapshot: dict[str, Any]
    evaluated_at: datetime


class ExplainRequest(BaseModel):
    question: str | None = Field(default=None, max_length=500)
