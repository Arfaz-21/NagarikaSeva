"""Users and citizen profile service."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modules.auth.models import User
from app.modules.documents.models import Document
from app.modules.documents.storage import delete_encrypted_file
from app.modules.users.models import CitizenProfile
from app.modules.users.schemas import CitizenProfileUpdate, DataDeletionOut


def get_or_create_profile(db: Session, user_id: str) -> CitizenProfile:
    """Fetch citizen profile, creating an empty one if absent."""
    profile = db.scalar(
        select(CitizenProfile).where(CitizenProfile.user_id == user_id)
    )
    if profile is None:
        profile = CitizenProfile(
            user_id=user_id,
            questionnaire_answers={},
            extra_attributes={},
        )
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


def update_profile(
    db: Session, user_id: str, payload: CitizenProfileUpdate
) -> CitizenProfile:
    """Update citizen profile with explicitly provided fields."""
    profile = get_or_create_profile(db, user_id)
    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field in {"extra_attributes", "questionnaire_answers"} and value is not None:
            merged = dict(getattr(profile, field) or {})
            merged.update(value)
            setattr(profile, field, merged)
        else:
            setattr(profile, field, value)
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return profile


def delete_user_account_and_data(db: Session, user: User) -> DataDeletionOut:
    """Delete all uploaded encrypted files and cascading DB records for a user."""
    docs = db.scalars(select(Document).where(Document.user_id == user.id)).all()
    deleted_files = 0
    for doc in docs:
        if doc.encrypted_path and delete_encrypted_file(doc.encrypted_path):
            deleted_files += 1
    doc_count = len(docs)

    db.delete(user)
    db.commit()
    return DataDeletionOut(
        deleted=True,
        deleted_documents_count=doc_count,
        deleted_files_count=deleted_files,
        message="All user data, encrypted files, and account records have been deleted.",
    )
