"""Form-fill demo Pydantic v2 schemas."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel


class FormFillPreviewOut(BaseModel):
    is_mock_demo: bool = True
    scholarship_id: str
    scholarship_code: str
    scholarship_name: str
    mapped_fields: dict[str, Any]
    missing_form_fields: list[str]
    checklist_missing_documents: list[str]
    notice: str
