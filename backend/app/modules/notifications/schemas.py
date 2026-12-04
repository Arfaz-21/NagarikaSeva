"""Notifications Pydantic v2 schemas."""

from __future__ import annotations

from datetime import date, datetime

from pydantic import BaseModel, ConfigDict


class NotificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    document_id: str | None
    notification_type: str
    title: str
    message: str
    due_date: date | None
    is_read: bool
    created_at: datetime


class ExpiryCheckRunOut(BaseModel):
    checked_documents: int
    notifications_created: int
    reference_date: date
