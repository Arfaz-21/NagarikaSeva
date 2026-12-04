"""Auth business logic including password and mock OTP login."""

from __future__ import annotations

import hashlib
import hmac
import secrets
from datetime import UTC, date, datetime, timedelta

from fastapi import HTTPException, status
from sqlalchemy import desc, or_, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import create_access_token, hash_password, verify_password
from app.modules.auth.models import OTPChallenge, User
from app.modules.auth.schemas import (
    SendOTPResponse,
    TokenResponse,
    UserOut,
    UserRegisterRequest,
)


def calculate_age(dob: date, today: date | None = None) -> int:
    """Compute exact age in full years."""
    ref = today or date.today()
    return ref.year - dob.year - ((ref.month, ref.day) < (dob.month, dob.day))


def to_user_out(user: User) -> UserOut:
    """Convert User ORM model to UserOut schema with derived age fields."""
    age = calculate_age(user.date_of_birth)
    return UserOut(
        id=user.id,
        email=user.email,
        phone=user.phone,
        full_name=user.full_name,
        date_of_birth=user.date_of_birth,
        age=age,
        is_minor=age < 18,
        role=user.role,
        created_at=user.created_at,
    )


def _normalize_identifier(identifier: str) -> str:
    return identifier.strip().lower()


def _hash_otp(otp: str) -> str:
    secret = get_settings().jwt_secret_key.encode("utf-8")
    return hmac.new(secret, otp.strip().encode("utf-8"), hashlib.sha256).hexdigest()


def _find_user_by_identifier(db: Session, identifier: str) -> User | None:
    norm = _normalize_identifier(identifier)
    return db.scalar(select(User).where(or_(User.email == norm, User.phone == identifier.strip())))


def register_user(db: Session, payload: UserRegisterRequest) -> User:
    """Register a new citizen user (public registration always assigns citizen role)."""
    norm_email = payload.email.lower() if payload.email else None
    norm_phone = payload.phone.strip() if payload.phone else None

    if norm_email:
        if db.scalar(select(User).where(User.email == norm_email)):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            )
    if norm_phone:
        if db.scalar(select(User).where(User.phone == norm_phone)):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this phone number already exists.",
            )

    user = User(
        email=norm_email,
        phone=norm_phone,
        password_hash=hash_password(payload.password) if payload.password else None,
        full_name=payload.full_name.strip(),
        date_of_birth=payload.date_of_birth,
        role="citizen",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def authenticate_user(db: Session, email: str, password: str) -> TokenResponse:
    """Verify email + password credentials and issue a JWT bearer token."""
    user = db.scalar(select(User).where(User.email == email.lower()))
    if not user or not user.password_hash or not verify_password(password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive.",
        )
    token = create_access_token(subject=user.id, role=user.role)
    return TokenResponse(access_token=token, user=to_user_out(user))


def send_mock_otp(db: Session, identifier: str) -> SendOTPResponse:
    """Generate and persist a mock OTP challenge for an existing citizen user."""
    settings = get_settings()
    if settings.app_env == "production":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Mock OTP authentication is disabled in production.",
        )

    user = _find_user_by_identifier(db, identifier)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No registered account found for that email or phone number.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive.",
        )
    if user.role == "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin accounts must authenticate with password, not mock OTP.",
        )

    otp_code = f"{secrets.randbelow(900000) + 100000}"
    expires_at = datetime.now(UTC) + timedelta(minutes=settings.otp_expire_minutes)

    challenge = OTPChallenge(
        user_id=user.id,
        identifier=_normalize_identifier(identifier),
        otp_hash=_hash_otp(otp_code),
        expires_at=expires_at,
    )
    db.add(challenge)
    db.commit()

    return SendOTPResponse(
        identifier=identifier.strip(),
        is_mock=True,
        expires_in_minutes=settings.otp_expire_minutes,
        mock_otp=otp_code if settings.otp_provider == "mock" else None,
        message="MOCK OTP generated for prototype login. Use /auth/verify-otp to obtain a JWT.",
    )


def verify_mock_otp(db: Session, identifier: str, otp: str) -> TokenResponse:
    """Verify mock OTP and issue a JWT access token."""
    if get_settings().app_env == "production":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Mock OTP authentication is disabled in production.",
        )
    norm = _normalize_identifier(identifier)
    challenge = db.scalar(
        select(OTPChallenge)
        .where(
            OTPChallenge.identifier == norm,
            OTPChallenge.consumed.is_(False),
        )
        .order_by(desc(OTPChallenge.created_at))
    )
    if challenge is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No active OTP challenge found. Request a new OTP.",
        )

    now = datetime.now(UTC)
    expires_at = challenge.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=UTC)
    if now > expires_at:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="OTP has expired. Request a new OTP.",
        )
    if challenge.attempts >= 5:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many invalid OTP attempts. Request a new OTP.",
        )

    if not hmac.compare_digest(challenge.otp_hash, _hash_otp(otp)):
        challenge.attempts += 1
        db.add(challenge)
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid OTP code.",
        )

    user = db.get(User, challenge.user_id)
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account not found or inactive.",
        )
    if user.role == "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin accounts cannot log in via mock OTP.",
        )

    challenge.consumed = True
    db.add(challenge)
    db.commit()

    token = create_access_token(subject=user.id, role=user.role)
    return TokenResponse(access_token=token, user=to_user_out(user))
