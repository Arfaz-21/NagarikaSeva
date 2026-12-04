"""Integration Pydantic v2 schemas explicitly labelled as mock."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel


class MockDigiLockerDoc(BaseModel):
    doc_type: str
    title: str
    issuer: str
    is_sample: bool = True
    dummy_fields: dict[str, Any]


class DigiLockerFetchResult(BaseModel):
    is_mock: bool = True
    provider: str = "MOCK_DIGILOCKER"
    mock_notice: str
    documents: list[MockDigiLockerDoc]


class MockPortalScholarshipItem(BaseModel):
    code: str
    title: str
    provider_name: str
    is_sample: bool = True
    data_status: str = "SAMPLE"
    last_verified: datetime | None = None
    deadline: str | None = None
    source_url: str | None = None
    note: str


class ScholarshipPortalListResult(BaseModel):
    is_mock: bool = True
    provider: str = "MOCK_BUDDY4STUDY"
    mock_notice: str
    items: list[MockPortalScholarshipItem]


class MockSubmissionResult(BaseModel):
    is_mock: bool = True
    provider: str = "MOCK_APPLICATION_STATUS"
    external_reference: str
    status: str
    mock_notice: str


class ApplicationStatusResult(BaseModel):
    is_mock: bool = True
    provider: str = "MOCK_APPLICATION_STATUS"
    external_reference: str
    status: str
    checked_at: datetime
    mock_notice: str
