"""CitizenProfile SQLAlchemy model."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import JSON, Boolean, DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class CitizenProfile(Base):
    """Stores confirmed citizen attributes used by the deterministic rule engine.

    Note: Never stores full Aadhaar numbers; only last 4 digits (`aadhaar_last4`).
    """

    __tablename__ = "citizen_profiles"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    user_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        index=True,
        nullable=False,
    )
    state: Mapped[str | None] = mapped_column(String(100), nullable=True)
    district: Mapped[str | None] = mapped_column(String(100), nullable=True)
    annual_family_income: Mapped[int | None] = mapped_column(Integer, nullable=True)
    category: Mapped[str | None] = mapped_column(String(32), nullable=True)
    education_level: Mapped[str | None] = mapped_column(String(64), nullable=True)
    sslc_percentage: Mapped[float | None] = mapped_column(Float, nullable=True)
    puc_percentage: Mapped[float | None] = mapped_column(Float, nullable=True)
    percentage: Mapped[float | None] = mapped_column(Float, nullable=True)
    occupation: Mapped[str | None] = mapped_column(String(100), nullable=True)
    bank_name: Mapped[str | None] = mapped_column(String(100), nullable=True)

    is_farmer: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    owns_dairy: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    is_business_owner: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    land_acres: Mapped[float | None] = mapped_column(Float, nullable=True)

    gender: Mapped[str | None] = mapped_column(String(32), nullable=True)
    disability_percentage: Mapped[float | None] = mapped_column(Float, nullable=True)
    aadhaar_last4: Mapped[str | None] = mapped_column(String(4), nullable=True)

    questionnaire_answers: Mapped[dict[str, Any]] = mapped_column(
        JSON, default=dict, nullable=False
    )
    extra_attributes: Mapped[dict[str, Any]] = mapped_column(
        JSON, default=dict, nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        onupdate=lambda: datetime.now(UTC),
        nullable=False,
    )

    user = relationship("User", back_populates="profile")
