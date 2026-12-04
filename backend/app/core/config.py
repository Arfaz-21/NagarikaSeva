"""Application settings loaded from environment / .env file."""

from __future__ import annotations

import secrets
from functools import lru_cache
from pathlib import Path
from typing import Literal

from cryptography.fernet import Fernet
from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


def _ephemeral_jwt_secret() -> str:
    return secrets.token_urlsafe(32)


def _ephemeral_fernet_key() -> str:
    return Fernet.generate_key().decode("ascii")


class Settings(BaseSettings):
    """Application settings. Secrets should be placed in .env (never committed)."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "AI-Powered Citizen Services Platform (Prototype)"
    app_env: Literal["development", "test", "production"] = "development"
    debug: bool = False
    api_v1_prefix: str = "/api/v1"

    database_url: str = "sqlite:///./citizen_services.db"

    jwt_secret_key: str = Field(default_factory=_ephemeral_jwt_secret)
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60

    file_encryption_key: str = Field(default_factory=_ephemeral_fernet_key)

    upload_storage_dir: Path = Path("./storage/encrypted_uploads")
    max_upload_size_bytes: int = 5 * 1024 * 1024  # 5 MiB

    ocr_provider: Literal["mock", "tesseract", "paddleocr"] = "mock"
    ocr_low_confidence_threshold: float = 0.70
    expiry_alert_days: int = 30

    enable_scheduler: bool = True
    expiry_check_interval_seconds: int = 86400

    otp_provider: Literal["mock"] = "mock"
    otp_expire_minutes: int = 10

    assistant_provider: Literal["mock", "gemini", "bhashini"] = "mock"
    stt_provider: Literal["mock", "gemini", "bhashini"] = "mock"
    tts_provider: Literal["mock", "gemini", "bhashini"] = "mock"
    gemini_api_key: str | None = None
    bhashini_api_key: str | None = None
    bhashini_user_id: str | None = None

    explainer_provider: Literal["mock"] = "mock"
    integration_mode: Literal["mock"] = "mock"

    @model_validator(mode="after")
    def _validate_production_secrets(self) -> "Settings":
        if "CHANGE_ME" in self.jwt_secret_key:
            raise ValueError("Placeholder JWT_SECRET_KEY ('CHANGE_ME...') is not permitted.")
        if "CHANGE_ME" in self.file_encryption_key:
            raise ValueError("Placeholder FILE_ENCRYPTION_KEY ('CHANGE_ME...') is not permitted.")
        if self.app_env == "production":
            if len(self.jwt_secret_key) < 24:
                raise ValueError("Valid JWT_SECRET_KEY (>= 24 chars) must be set in .env for production.")
        Fernet(self.file_encryption_key.encode("ascii"))
        return self


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()
