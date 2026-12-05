"""Scheme and EligibilityEvaluation SQLAlchemy models."""

from __future__ import annotations

import uuid
from datetime import UTC, date, datetime
from typing import Any

from sqlalchemy import JSON, Boolean, Date, DateTime, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Scheme(Base):
    """Central and Karnataka citizen service schemes with deterministic JSON rules."""

    __tablename__ = "schemes"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    code: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    jurisdiction: Mapped[str] = mapped_column(
        String(32), default="karnataka", nullable=False
    )  # "central" | "karnataka"
    sector: Mapped[str] = mapped_column(
        String(64), default="welfare", nullable=False
    )  # "education" | "agriculture" | "dairy" | "business" | "welfare"
    description: Mapped[str] = mapped_column(Text, nullable=False)
    benefits_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    category: Mapped[str] = mapped_column(String(64), default="welfare", nullable=False)
    eligibility_rules: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False)
    required_documents: Mapped[list[str]] = mapped_column(
        JSON, default=list, nullable=False
    )

    deadline: Mapped[date | None] = mapped_column(Date, nullable=True)
    source_url: Mapped[str | None] = mapped_column(String(512), nullable=True)

    is_sample: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    data_status: Mapped[str] = mapped_column(String(32), default="SAMPLE", nullable=False)
    last_verified: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    verified_by: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )

    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        onupdate=lambda: datetime.now(UTC),
        nullable=False,
    )

    evaluations = relationship(
        "EligibilityEvaluation", back_populates="scheme", cascade="all, delete-orphan"
    )
    applications = relationship(
        "Application", back_populates="scheme", cascade="all, delete-orphan"
    )


class EligibilityEvaluation(Base):
    """Stores deterministic 3-state eligibility evaluation results."""

    __tablename__ = "eligibility_evaluations"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    user_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    scheme_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("schemes.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    status: Mapped[str] = mapped_column(
        String(32), default="NOT_ELIGIBLE", nullable=False
    )
    eligible: Mapped[bool] = mapped_column(Boolean, nullable=False)
    matched_conditions: Mapped[list[dict[str, Any]]] = mapped_column(
        JSON, default=list, nullable=False
    )
    failed_conditions: Mapped[list[dict[str, Any]]] = mapped_column(
        JSON, default=list, nullable=False
    )
    missing_fields: Mapped[list[str]] = mapped_column(
        JSON, default=list, nullable=False
    )
    reasons: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    input_snapshot: Mapped[dict[str, Any]] = mapped_column(
        JSON, default=dict, nullable=False
    )
    evaluated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC), nullable=False
    )

    user = relationship("User", back_populates="evaluations")
    scheme = relationship("Scheme", back_populates="evaluations")
