"""Auth Pydantic v2 schemas including mock OTP login."""

from __future__ import annotations

import re
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator


class UserRegisterRequest(BaseModel):
    email: EmailStr | None = None
    phone: str | None = Field(default=None, min_length=10, max_length=20)
    password: str | None = Field(default=None, min_length=8, max_length=128)
    full_name: str = Field(min_length=2, max_length=200)
    date_of_birth: date

    @field_validator("phone")
    @classmethod
    def _validate_phone(cls, value: str | None) -> str | None:
        if value is None:
            return None
        digits = re.sub(r"[\s\-+]", "", value)
        if not digits.isdigit() or not (10 <= len(digits) <= 15):
            raise ValueError("phone must contain 10 to 15 digits.")
        return value.strip()

    @field_validator("date_of_birth")
    @classmethod
    def _validate_dob(cls, value: date) -> date:
        today = date.today()
        if value >= today:
            raise ValueError("date_of_birth must be in the past.")
        if (today.year - value.year) > 120:
            raise ValueError("date_of_birth is out of valid range.")
        return value

    @model_validator(mode="after")
    def _ensure_identifier(self) -> "UserRegisterRequest":
        if not self.email and not self.phone:
            raise ValueError("At least one of email or phone must be provided.")
        if self.email and not self.password and not self.phone:
            raise ValueError("password is required when registering with email only.")
        return self


class UserLoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class SendOTPRequest(BaseModel):
    identifier: str = Field(min_length=3, max_length=255)


class SendOTPResponse(BaseModel):
    identifier: str
    is_mock: bool = True
    expires_in_minutes: int
    mock_otp: str | None = None
    message: str


class VerifyOTPRequest(BaseModel):
    identifier: str = Field(min_length=3, max_length=255)
    otp: str = Field(min_length=4, max_length=10)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    email: EmailStr | None
    phone: str | None
    full_name: str
    date_of_birth: date
    age: int
    is_minor: bool
    role: str
    created_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut
