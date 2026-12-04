"""Application SQLAlchemy model (supports mock adapter & manual citizen tracking)."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Application(Base):
    """Tracks citizen scheme/scholarship applications (mock adapter or manual tracking)."""

    __tablename__ = "applications"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    user_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    scheme_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("schemes.id", ondelete="CASCADE"),
        index=True,
        nullable=True,
    )
    target_type: Mapped[str] = mapped_column(
        String(32), default="scheme", nullable=False
    )  # "scheme" | "scholarship"
    target_id: Mapped[str] = mapped_column(String(36), index=True, nullable=False)
    tracking_mode: Mapped[str] = mapped_column(
        String(32), default="mock_adapter", nullable=False
    )  # "mock_adapter" | "manual"

    status: Mapped[str] = mapped_column(String(64), default="MOCK_SUBMITTED", nullable=False)
    external_reference: Mapped[str | None] = mapped_column(String(128), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_mock_submission: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    adapter_label: Mapped[str] = mapped_column(
        String(64), default="MOCK_APPLICATION_STATUS", nullable=False
    )
    submitted_data_snapshot: Mapped[dict[str, Any]] = mapped_column(
        JSON, default=dict, nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        onupdate=lambda: datetime.now(UTC),
        nullable=False,
    )

    user = relationship("User", back_populates="applications")
    scheme = relationship("Scheme", back_populates="applications")
