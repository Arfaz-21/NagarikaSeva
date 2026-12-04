"""ConsentRecord SQLAlchemy model."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class ConsentRecord(Base):
    """Records citizen consent and parental consent for minors (< 18)."""

    __tablename__ = "consent_records"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    user_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    purpose: Mapped[str] = mapped_column(
        String(64), default="document_processing", nullable=False
    )
    granted: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_minor_at_consent: Mapped[bool] = mapped_column(Boolean, nullable=False)
    parental_consent_required: Mapped[bool] = mapped_column(Boolean, nullable=False)
    parental_consent_granted: Mapped[bool] = mapped_column(
        Boolean, default=False, nullable=False
    )
    guardian_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    guardian_relationship: Mapped[str | None] = mapped_column(String(64), nullable=True)
    policy_version: Mapped[str] = mapped_column(String(32), default="1.0", nullable=False)
    granted_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC), nullable=False
    )
    parental_consent_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    revoked_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    user = relationship("User", back_populates="consents")
