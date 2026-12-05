"""End-to-end tests for mock OTP login, scholarship workflow, checklists, and form-fill demo."""

from __future__ import annotations

from datetime import date, timedelta

from tests.conftest import auth_headers, make_png_bytes


def test_mock_otp_login_and_full_scholarship_workflow(client):
    # 1. Register with phone + date of birth and login via Mock OTP
    dob = (date.today() - timedelta(days=20 * 365)).isoformat()
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "phone": "+919876543210",
            "full_name": "Asha Citizen",
            "date_of_birth": dob,
        },
    )
    assert reg.status_code == 201, reg.text

    otp_req = client.post(
        "/api/v1/auth/send-otp",
        json={"identifier": "+919876543210"},
    )
    assert otp_req.status_code == 200
    otp_code = otp_req.json()["mock_otp"]
    assert otp_code is not None

    # Wrong OTP fails
    bad_verify = client.post(
        "/api/v1/auth/verify-otp",
        json={"identifier": "+919876543210", "otp": "000000"},
    )
    assert bad_verify.status_code == 401

    # Valid OTP issues JWT
    verify = client.post(
        "/api/v1/auth/verify-otp",
        json={"identifier": "+919876543210", "otp": otp_code},
    )
    assert verify.status_code == 200
    token = verify.json()["access_token"]

    # 2. Record consent
    consent = client.post(
        "/api/v1/consents",
        json={"purpose": "document_processing", "accepted_terms": True},
        headers=auth_headers(token),
    )
    assert consent.status_code == 201

    # 3. Upload Aadhaar, Income Certificate (expiring in 10 days), and PUC Marksheet
    soon_expiry = (date.today() + timedelta(days=10)).isoformat()
    up_aadhaar = client.post(
        "/api/v1/documents",
        data={"document_type": "aadhaar"},
        files={
            "file": (
                "aadhaar.png",
                make_png_bytes(metadata={"mock_aadhaar": "1111 2222 7788"}),
                "image/png",
            )
        },
        headers=auth_headers(token),
    )
    assert up_aadhaar.status_code == 201
    aadhaar_id = up_aadhaar.json()["id"]

    up_income = client.post(
        "/api/v1/documents",
        data={"document_type": "income_certificate", "expiry_date": soon_expiry},
        files={"file": ("income.png", make_png_bytes(), "image/png")},
        headers=auth_headers(token),
    )
    assert up_income.status_code == 201
    income_id = up_income.json()["id"]

    up_puc = client.post(
        "/api/v1/documents",
        data={"document_type": "puc_marksheet"},
        files={"file": ("puc.png", make_png_bytes(), "image/png")},
        headers=auth_headers(token),
    )
    assert up_puc.status_code == 201
    puc_id = up_puc.json()["id"]

    # 4. Inspect OCR extraction results & confidence scores
    ext_aadhaar = client.get(
        f"/api/v1/documents/{aadhaar_id}/extraction",
        headers=auth_headers(token),
    ).json()
    assert ext_aadhaar["ocr_status"] == "PENDING_CONFIRMATION"
    assert ext_aadhaar["overall_confidence"] >= 0.70
    assert ext_aadhaar["extracted_fields"]["aadhaar_last4"] == "7788"

    ext_income = client.get(
        f"/api/v1/documents/{income_id}/extraction",
        headers=auth_headers(token),
    ).json()
    ext_puc = client.get(
        f"/api/v1/documents/{puc_id}/extraction",
        headers=auth_headers(token),
    ).json()

    # 5. Confirm all extracted fields via PUT /documents/{id}/confirm
    for doc_id, fields in [
        (aadhaar_id, ext_aadhaar["extracted_fields"]),
        (income_id, ext_income["extracted_fields"]),
        (puc_id, ext_puc["extracted_fields"]),
    ]:
        conf = client.put(
            f"/api/v1/documents/{doc_id}/confirm",
            json={"confirmed_fields": fields, "sync_to_profile": True},
            headers=auth_headers(token),
        )
        assert conf.status_code == 200
        assert conf.json()["confirmed"] is True

    # Set bank_name = "SBI" on profile (without uploading sbi_passbook yet)
    client.put(
        "/api/v1/users/me/profile",
        json={"bank_name": "SBI", "category": "OBC", "percentage": 84.0},
        headers=auth_headers(token),
    )

    # 6. Check eligible scholarships -> SBI scholarship should be ELIGIBLE
    elig = client.get("/api/v1/scholarships/eligible", headers=auth_headers(token))
    assert elig.status_code == 200
    elig_data = elig.json()
    sbi_item = next(
        item
        for item in elig_data["eligible"]
        if item["scholarship"]["code"] == "SAMPLE-PRIV-SBI-002"
    )
    sbi_id = sbi_item["scholarship"]["id"]

    # 7. Check SBI scholarship checklist -> sbi_passbook is MISSING & income_certificate is EXPIRING_SOON
    checklist = client.get(
        f"/api/v1/scholarships/{sbi_id}/checklist",
        headers=auth_headers(token),
    )
    assert checklist.status_code == 200
    chk = checklist.json()
    assert "sbi_passbook" in chk["missing_documents"]
    assert "aadhaar" in chk["confirmed_valid_documents"]
    assert "puc_marksheet" in chk["confirmed_valid_documents"]
    assert len(chk["expiring_soon_documents"]) == 1
    assert chk["expiring_soon_documents"][0]["document_type"] == "income_certificate"
    assert chk["ready_to_apply"] is False

    # 8. Form-fill demo maps confirmed fields and never exposes full Aadhaar
    ff = client.post(
        f"/api/v1/form-fill/scholarships/{sbi_id}/preview",
        headers=auth_headers(token),
    )
    assert ff.status_code == 200
    ff_data = ff.json()
    assert ff_data["is_mock_demo"] is True
    assert ff_data["mapped_fields"]["bank_name"] == "SBI"
    assert ff_data["mapped_fields"]["masked_aadhaar"] == "XXXX-XXXX-7788"
    assert "sbi_passbook" in ff_data["checklist_missing_documents"]

    # 9. Assistant & notifications
    assist = client.post(
        "/api/v1/assistant/ask",
        json={
            "question": "Which documents are required?",
            "language": "en",
            "scholarship_id": sbi_id,
        },
        headers=auth_headers(token),
    )
    assert assist.status_code == 200
    assert "sbi_passbook" in assist.json()["answer_text"]

    notifs = client.get("/api/v1/notifications", headers=auth_headers(token))
    assert notifs.status_code == 200
    assert len(notifs.json()) >= 3
