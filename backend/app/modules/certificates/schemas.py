"""Certificates Pydantic v2 schemas."""

from __future__ import annotations

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class CertificateCreateRequest(BaseModel):
    code: str = Field(min_length=2, max_length=64)
    name: str = Field(min_length=2, max_length=255)
    document_type: str = Field(min_length=2, max_length=64)
    issuing_authority: str = Field(min_length=2, max_length=200)
    jurisdiction: Literal["central", "karnataka"] = "karnataka"
    description: str = Field(min_length=2)
    official_url: str | None = Field(default=None, max_length=512)
    required_documents: list[str] = Field(default_factory=list)
    steps: list[str] = Field(default_factory=list)
    validity_months: int | None = Field(default=None, ge=1)
    renewal_steps: list[str] = Field(default_factory=list)
    is_sample: bool = True


class CertificateOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    code: str
    name: str
    document_type: str
    issuing_authority: str
    jurisdiction: str
    description: str
    official_url: str | None
    required_documents: list[str]
    steps: list[str]
    validity_months: int | None
    renewal_steps: list[str]
    is_sample: bool
    data_status: str
    last_verified: datetime | None
    verified_by: str | None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class CertificateRenewalAlertOut(BaseModel):
    document_id: str
    document_type: str
    expiry_date: date
    days_remaining: int
    alert_status: Literal["EXPIRED", "EXPIRING_SOON"]
    certificate_name: str | None
    official_url: str | None
    renewal_steps: list[str]
