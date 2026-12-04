"""Assistant Pydantic v2 schemas."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, model_validator


class AssistantAskRequest(BaseModel):
    question: str | None = Field(default=None, max_length=1000)
    audio_base64: str | None = None
    language: Literal["en", "kn"] = "en"
    include_audio: bool = False
    scholarship_id: str | None = None
    scheme_id: str | None = None
    certificate_id: str | None = None

    @model_validator(mode="after")
    def _require_input(self) -> "AssistantAskRequest":
        if not (self.question and self.question.strip()) and not self.audio_base64:
            raise ValueError("Provide either 'question' or 'audio_base64'.")
        return self


class AssistantAskResponse(BaseModel):
    language: Literal["en", "kn"]
    transcript: str
    answer_text: str
    audio_base64: str | None = None
    grounded_in_db: bool = True
    uncertain: bool
    ai_service_available: bool = True
    fallback_used: bool = False
    providers_used: dict[str, str]
    disclaimer: str | None = None
