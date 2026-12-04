"""Applications Pydantic v2 schemas."""

from __future__ import annotations

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field


class ApplicationCreateRequest(BaseModel):
    scheme_id: str


class ManualApplicationTrackRequest(BaseModel):
    target_type: Literal["scheme", "scholarship"] = "scheme"
    target_id: str
    status: Literal["DRAFT", "SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED"] = "SUBMITTED"
    external_reference: str | None = Field(default=None, max_length=128)
    notes: str | None = Field(default=None, max_length=1000)


class ManualStatusUpdateRequest(BaseModel):
    status: Literal["DRAFT", "SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED"]
    external_reference: str | None = Field(default=None, max_length=128)
    notes: str | None = Field(default=None, max_length=1000)


class ApplicationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    scheme_id: str | None
    target_type: str
    target_id: str
    tracking_mode: str
    status: str
    external_reference: str | None
    notes: str | None
    is_mock_submission: bool
    adapter_label: str
    submitted_data_snapshot: dict[str, Any]
    created_at: datetime
    updated_at: datetime


class ApplicationStatusSyncOut(BaseModel):
    application: ApplicationOut
    is_mock: bool = True
    provider: str
    mock_notice: str
