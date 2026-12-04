"""Admin API routes (all require admin role)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import require_admin
from app.modules.admin.schemas import (
    AdminDeleteOut,
    AdminStatsOut,
    CertificateUpdateRequest,
    CertificateVerifyRequest,
    RulesUpdateRequest,
    SchemeUpdateRequest,
    SchemeVerifyRequest,
    ScholarshipUpdateRequest,
)
from app.modules.admin.service import (
    create_certificate_admin,
    create_scheme_admin,
    create_scholarship_admin,
    delete_certificate_admin,
    delete_scheme_admin,
    delete_scholarship_admin,
    get_admin_stats,
    update_certificate_admin,
    update_scheme_admin,
    update_scheme_rules_admin,
    update_scholarship_admin,
    update_scholarship_rules_admin,
    verify_certificate_admin,
    verify_scheme_admin,
    verify_scholarship_admin,
)
from app.modules.auth.models import User
from app.modules.certificates.schemas import CertificateCreateRequest, CertificateOut
from app.modules.certificates.service import search_certificates
from app.modules.eligibility.schemas import SchemeCreateRequest, SchemeOut
from app.modules.eligibility.service import list_schemes
from app.modules.notifications.schemas import ExpiryCheckRunOut
from app.modules.notifications.service import run_daily_expiry_check
from app.modules.scholarships.schemas import ScholarshipCreateRequest, ScholarshipOut
from app.modules.scholarships.service import list_scholarships

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/stats", response_model=AdminStatsOut)
def admin_stats(
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminStatsOut:
    """Return anonymized platform counts (admin only)."""
    return get_admin_stats(db)


# --- Schemes ---


@router.get("/schemes", response_model=list[SchemeOut])
def admin_list_schemes(
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[SchemeOut]:
    return [SchemeOut.model_validate(s) for s in list_schemes(db, active_only=False)]


@router.post("/schemes", response_model=SchemeOut, status_code=status.HTTP_201_CREATED)
def admin_create_scheme(
    payload: SchemeCreateRequest,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> SchemeOut:
    return SchemeOut.model_validate(create_scheme_admin(db, payload))


@router.patch("/schemes/{scheme_id}", response_model=SchemeOut)
def admin_update_scheme(
    scheme_id: str,
    payload: SchemeUpdateRequest,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> SchemeOut:
    return SchemeOut.model_validate(update_scheme_admin(db, scheme_id, payload))


@router.delete("/schemes/{scheme_id}", response_model=AdminDeleteOut)
def admin_delete_scheme(
    scheme_id: str,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminDeleteOut:
    return delete_scheme_admin(db, scheme_id)


@router.put("/schemes/{scheme_id}/rules", response_model=SchemeOut)
def admin_update_scheme_rules(
    scheme_id: str,
    payload: RulesUpdateRequest,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> SchemeOut:
    return SchemeOut.model_validate(update_scheme_rules_admin(db, scheme_id, payload))


@router.post("/schemes/{scheme_id}/verify", response_model=SchemeOut)
def admin_verify_scheme(
    scheme_id: str,
    payload: SchemeVerifyRequest,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> SchemeOut:
    return SchemeOut.model_validate(verify_scheme_admin(db, scheme_id, admin_user, payload))


# --- Scholarships ---


@router.get("/scholarships", response_model=list[ScholarshipOut])
def admin_list_scholarships(
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[ScholarshipOut]:
    return [ScholarshipOut.model_validate(s) for s in list_scholarships(db, active_only=False)]


@router.post("/scholarships", response_model=ScholarshipOut, status_code=status.HTTP_201_CREATED)
def admin_create_scholarship(
    payload: ScholarshipCreateRequest,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> ScholarshipOut:
    return ScholarshipOut.model_validate(create_scholarship_admin(db, payload))


@router.patch("/scholarships/{scholarship_id}", response_model=ScholarshipOut)
def admin_update_scholarship(
    scholarship_id: str,
    payload: ScholarshipUpdateRequest,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> ScholarshipOut:
    return ScholarshipOut.model_validate(
        update_scholarship_admin(db, scholarship_id, payload)
    )


@router.delete("/scholarships/{scholarship_id}", response_model=AdminDeleteOut)
def admin_delete_scholarship(
    scholarship_id: str,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminDeleteOut:
    return delete_scholarship_admin(db, scholarship_id)


@router.put("/scholarships/{scholarship_id}/rules", response_model=ScholarshipOut)
def admin_update_scholarship_rules(
    scholarship_id: str,
    payload: RulesUpdateRequest,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> ScholarshipOut:
    return ScholarshipOut.model_validate(
        update_scholarship_rules_admin(db, scholarship_id, payload)
    )


@router.post("/scholarships/{scholarship_id}/verify", response_model=ScholarshipOut)
def admin_verify_scholarship(
    scholarship_id: str,
    payload: SchemeVerifyRequest,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> ScholarshipOut:
    return ScholarshipOut.model_validate(
        verify_scholarship_admin(db, scholarship_id, admin_user, payload)
    )


# --- Certificates ---


@router.get("/certificates", response_model=list[CertificateOut])
def admin_list_certificates(
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[CertificateOut]:
    return [CertificateOut.model_validate(c) for c in search_certificates(db, active_only=False)]


@router.post("/certificates", response_model=CertificateOut, status_code=status.HTTP_201_CREATED)
def admin_create_certificate(
    payload: CertificateCreateRequest,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> CertificateOut:
    return CertificateOut.model_validate(create_certificate_admin(db, payload))


@router.patch("/certificates/{certificate_id}", response_model=CertificateOut)
def admin_update_certificate(
    certificate_id: str,
    payload: CertificateUpdateRequest,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> CertificateOut:
    return CertificateOut.model_validate(
        update_certificate_admin(db, certificate_id, payload)
    )


@router.delete("/certificates/{certificate_id}", response_model=AdminDeleteOut)
def admin_delete_certificate(
    certificate_id: str,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminDeleteOut:
    return delete_certificate_admin(db, certificate_id)


@router.post("/certificates/{certificate_id}/verify", response_model=CertificateOut)
def admin_verify_certificate(
    certificate_id: str,
    payload: CertificateVerifyRequest,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> CertificateOut:
    return CertificateOut.model_validate(
        verify_certificate_admin(db, certificate_id, admin_user, payload)
    )


# --- Background Jobs ---


@router.post("/jobs/run-expiry-check", response_model=ExpiryCheckRunOut)
def admin_run_expiry_check(
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> ExpiryCheckRunOut:
    """Manually trigger the daily document expiry notification scan (admin only)."""
    return run_daily_expiry_check(db)
