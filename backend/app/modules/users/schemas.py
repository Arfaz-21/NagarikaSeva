"""Users and citizen profile Pydantic v2 schemas."""

from __future__ import annotations

import re
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.modules.documents.masking import assert_no_full_aadhaar


class CitizenProfileUpdate(BaseModel):
    state: str | None = Field(default=None, max_length=100)
    district: str | None = Field(default=None, max_length=100)
    annual_family_income: int | None = Field(default=None, ge=0)
    category: str | None = Field(default=None, max_length=32)
    education_level: str | None = Field(default=None, max_length=64)
    sslc_percentage: float | None = Field(default=None, ge=0.0, le=100.0)
    puc_percentage: float | None = Field(default=None, ge=0.0, le=100.0)
    percentage: float | None = Field(default=None, ge=0.0, le=100.0)
    occupation: str | None = Field(default=None, max_length=100)
    bank_name: str | None = Field(default=None, max_length=100)
    is_farmer: bool | None = None
    owns_dairy: bool | None = None
    is_business_owner: bool | None = None
    land_acres: float | None = Field(default=None, ge=0.0)
    gender: str | None = Field(default=None, max_length=32)
    disability_percentage: float | None = Field(default=None, ge=0.0, le=100.0)
    aadhaar_last4: str | None = Field(default=None, min_length=4, max_length=4)
    questionnaire_answers: dict[str, Any] | None = None
    extra_attributes: dict[str, Any] | None = None

    @field_validator("aadhaar_last4")
    @classmethod
    def _validate_aadhaar_last4(cls, value: str | None) -> str | None:
        if value is None:
            return None
        if not re.fullmatch(r"\d{4}", value):
            raise ValueError("Only the last 4 digits of Aadhaar are permitted.")
        return value

    @field_validator("extra_attributes", "questionnaire_answers")
    @classmethod
    def _reject_full_aadhaar_in_extra(
        cls, value: dict[str, Any] | None
    ) -> dict[str, Any] | None:
        if value is None:
            return None
        assert_no_full_aadhaar(value)
        return value


class CitizenProfileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    state: str | None
    district: str | None
    annual_family_income: int | None
    category: str | None
    education_level: str | None
    sslc_percentage: float | None
    puc_percentage: float | None
    percentage: float | None
    occupation: str | None
    bank_name: str | None
    is_farmer: bool | None
    owns_dairy: bool | None
    is_business_owner: bool | None
    land_acres: float | None
    gender: str | None
    disability_percentage: float | None
    aadhaar_last4: str | None
    questionnaire_answers: dict[str, Any]
    extra_attributes: dict[str, Any]
    updated_at: datetime


class DataDeletionOut(BaseModel):
    deleted: bool
    deleted_documents_count: int
    deleted_files_count: int
    message: str
