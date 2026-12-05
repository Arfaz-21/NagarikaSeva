"""Document SQLAlchemy model."""

from __future__ import annotations

import uuid
from datetime import UTC, date, datetime
from typing import Any

from sqlalchemy import JSON, Boolean, Date, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Document(Base):
    """Stores metadata, OCR confidence, expiry dates, and confirmation state.

    Privacy guarantee:
    - Never stores full Aadhaar number (only `aadhaar_last4`).
    - `encrypted_path` points to a Fernet-encrypted file (and for Aadhaar, masked BEFORE encryption).
    """

    __tablename__ = "documents"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    user_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    document_type: Mapped[str] = mapped_column(String(64), nullable=False)
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    content_type: Mapped[str] = mapped_column(String(128), nullable=False)
    file_size: Mapped[int] = mapped_column(Integer, nullable=False)
    encrypted_path: Mapped[str] = mapped_column(String(512), nullable=False)

    aadhaar_masked: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    aadhaar_last4: Mapped[str | None] = mapped_column(String(4), nullable=True)

    ocr_provider: Mapped[str] = mapped_column(String(32), nullable=False)
    ocr_status: Mapped[str] = mapped_column(
        String(32), default="QUEUED", nullable=False
    )
    extracted_fields: Mapped[dict[str, Any]] = mapped_column(
        JSON, default=dict, nullable=False
    )
    field_confidences: Mapped[dict[str, float]] = mapped_column(
        JSON, default=dict, nullable=False
    )
    overall_confidence: Mapped[float | None] = mapped_column(Float, nullable=True)
    low_confidence_warning: Mapped[str | None] = mapped_column(Text, nullable=True)

    confirmed_fields: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    confirmed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    confirmed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    issue_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    expiry_date: Mapped[date | None] = mapped_column(Date, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC), nullable=False
    )

    user = relationship("User", back_populates="documents")
