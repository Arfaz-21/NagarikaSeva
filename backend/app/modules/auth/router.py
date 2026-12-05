"""Auth API routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.auth.models import User
from app.modules.auth.schemas import (
    SendOTPRequest,
    SendOTPResponse,
    TokenResponse,
    UserLoginRequest,
    UserOut,
    UserRegisterRequest,
    VerifyOTPRequest,
)
from app.modules.auth.service import (
    authenticate_user,
    register_user,
    send_mock_otp,
    to_user_out,
    verify_mock_otp,
)

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(payload: UserRegisterRequest, db: Session = Depends(get_db)) -> UserOut:
    """Register a new citizen account."""
    user = register_user(db, payload)
    return to_user_out(user)


@router.post("/login", response_model=TokenResponse)
def login(payload: UserLoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    """Authenticate with email and password and obtain a JWT token."""
    return authenticate_user(db, payload.email, payload.password)


@router.post("/send-otp", response_model=SendOTPResponse)
def send_otp(payload: SendOTPRequest, db: Session = Depends(get_db)) -> SendOTPResponse:
    """Generate a mock OTP challenge for passwordless prototype login."""
    return send_mock_otp(db, payload.identifier)


@router.post("/verify-otp", response_model=TokenResponse)
def verify_otp(payload: VerifyOTPRequest, db: Session = Depends(get_db)) -> TokenResponse:
    """Verify mock OTP and obtain a JWT token."""
    return verify_mock_otp(db, payload.identifier, payload.otp)


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)) -> UserOut:
    """Return the authenticated user's account details."""
    return to_user_out(current_user)
