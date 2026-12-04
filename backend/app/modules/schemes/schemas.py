"""Schemes questionnaire and recommendation Pydantic v2 schemas."""

from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field

from app.modules.eligibility.schemas import SchemeOut


class SchemeQuestionnaireRequest(BaseModel):
    state: str | None = Field(default=None, max_length=100)
    occupation: str | None = Field(default=None, max_length=100)
    annual_family_income: int | None = Field(default=None, ge=0)
    category: str | None = Field(default=None, max_length=32)
    education_level: str | None = Field(default=None, max_length=64)
    is_farmer: bool | None = None
    owns_dairy: bool | None = None
    is_business_owner: bool | None = None
    land_acres: float | None = Field(default=None, ge=0.0)
    extra_answers: dict[str, Any] = Field(default_factory=dict)


class SchemeRecommendationItem(BaseModel):
    scheme: SchemeOut
    status: Literal["ELIGIBLE", "MORE_INFO_NEEDED", "NOT_ELIGIBLE"]
    reasons: list[str]
    missing_fields: list[str]


class SchemeRecommendationsResponse(BaseModel):
    central_eligible: list[SchemeRecommendationItem]
    karnataka_eligible: list[SchemeRecommendationItem]
    more_info_needed: list[SchemeRecommendationItem]
    not_eligible: list[SchemeRecommendationItem]
