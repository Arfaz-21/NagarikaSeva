"""Notifications and daily document expiry check service."""

from __future__ import annotations

from datetime import date, timedelta

from fastapi import HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.modules.documents.models import Document
from app.modules.notifications.models import Notification
from app.modules.notifications.schemas import ExpiryCheckRunOut


def list_user_notifications(
    db: Session, user_id: str, unread_only: bool = False
) -> list[Notification]:
    stmt = (
        select(Notification)
        .where(Notification.user_id == user_id)
        .order_by(desc(Notification.created_at))
    )
    if unread_only:
        stmt = stmt.where(Notification.is_read.is_(False))
    return list(db.scalars(stmt).all())


def mark_notification_read(
    db: Session, user_id: str, notification_id: str
) -> Notification:
    notif = db.get(Notification, notification_id)
    if notif is None or notif.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found.",
        )
    notif.is_read = True
    db.add(notif)
    db.commit()
    db.refresh(notif)
    return notif


def run_daily_expiry_check(
    db: Session, reference_date: date | None = None
) -> ExpiryCheckRunOut:
    """Scan documents with expiry_date and emit idempotent expiry/renewal reminders."""
    settings = get_settings()
    today = reference_date or date.today()
    alert_cutoff = today + timedelta(days=settings.expiry_alert_days)

    docs = list(
        db.scalars(
            select(Document).where(
                Document.confirmed.is_(True),
                Document.expiry_date.is_not(None),
            )
        ).all()
    )

    created = 0
    for doc in docs:
        if doc.expiry_date is None or doc.expiry_date > alert_cutoff:
            continue

        if doc.expiry_date <= today:
            notif_type = "EXPIRED"
            dedup_key = f"expired:{doc.id}:{doc.expiry_date.isoformat()}"
            title = f"Document expired: {doc.document_type}"
            message = (
                f"Your {doc.document_type} ('{doc.original_filename}') expired on "
                f"{doc.expiry_date.isoformat()}. Please renew and upload an updated copy."
            )
        else:
            days_left = (doc.expiry_date - today).days
            notif_type = "EXPIRING_SOON"
            dedup_key = f"expiring:{doc.id}:{doc.expiry_date.isoformat()}"
            title = f"Document expiring in {days_left} days: {doc.document_type}"
            message = (
                f"Your {doc.document_type} ('{doc.original_filename}') will expire on "
                f"{doc.expiry_date.isoformat()}. Consider renewing it soon."
            )

        existing = db.scalar(
            select(Notification).where(
                Notification.user_id == doc.user_id,
                Notification.dedup_key == dedup_key,
            )
        )
        if existing is not None:
            continue

        db.add(
            Notification(
                user_id=doc.user_id,
                document_id=doc.id,
                notification_type=notif_type,
                title=title,
                message=message,
                due_date=doc.expiry_date,
                dedup_key=dedup_key,
            )
        )
        created += 1

    if created:
        db.commit()

    return ExpiryCheckRunOut(
        checked_documents=len(docs),
        notifications_created=created,
        reference_date=today,
    )
