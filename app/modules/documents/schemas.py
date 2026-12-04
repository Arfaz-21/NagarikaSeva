"""Document Pydantic v2 schemas."""

from __future__ import annotations

from datetime import date, datetime
from enum import StrEnum
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.modules.documents.masking import assert_no_full_aadhaar


class DocumentType(StrEnum):
    AADHAAR = "aadhaar"
    INCOME_CERTIFICATE = "income_certificate"
    CASTE_CERTIFICATE = "caste_certificate"
    DOMICILE_CERTIFICATE = "domicile_certificate"
    SSLC_MARKSHEET = "sslc_marksheet"
    PUC_MARKSHEET = "puc_marksheet"
    MARKSHEET = "marksheet"
    SBI_PASSBOOK = "sbi_passbook"
    BANK_PASSBOOK = "bank_passbook"


class DocumentConfirmRequest(BaseModel):
    confirmed_fields: dict[str, Any] = Field(default_factory=dict)
    issue_date: date | None = None
    expiry_date: date | None = None
    sync_to_profile: bool = True

    @field_validator("confirmed_fields")
    @classmethod
    def _reject_full_aadhaar(cls, value: dict[str, Any]) -> dict[str, Any]:
        assert_no_full_aadhaar(value)
        return value


class DocumentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    document_type: str
    original_filename: str
    content_type: str
    file_size: int
    aadhaar_masked: bool
    aadhaar_last4: str | None
    ocr_provider: str
    ocr_status: str
    extracted_fields: dict[str, Any]
    field_confidences: dict[str, float]
    overall_confidence: float | None
    low_confidence_warning: str | None
    confirmed_fields: dict[str, Any] | None
    confirmed: bool
    confirmed_at: datetime | None
    issue_date: date | None
    expiry_date: date | None
    created_at: datetime


class DocumentExtractionOut(BaseModel):
    document_id: str
    document_type: str
    ocr_status: str
    ocr_provider: str
    extracted_fields: dict[str, Any]
    field_confidences: dict[str, float]
    overall_confidence: float | None
    low_confidence: bool
    low_confidence_warning: str | None
    issue_date: date | None
    expiry_date: date | None
    confirmed: bool


class DocumentDeleteOut(BaseModel):
    deleted: bool
    document_id: str
    file_deleted: bool
