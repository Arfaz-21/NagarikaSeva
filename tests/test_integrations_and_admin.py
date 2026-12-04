"""Tests for mock external integrations, admin verification, and applications."""

from __future__ import annotations

from datetime import date, timedelta

from tests.conftest import (
    auth_headers,
    create_admin_and_login,
    register_and_login,
)


def test_mock_integrations_are_clearly_labelled(client):
    token, _ = register_and_login(client, "intuser@example.com")

    dl = client.get("/api/v1/integrations/digilocker/documents", headers=auth_headers(token))
    assert dl.status_code == 200
    assert dl.json()["is_mock"] is True
    assert dl.json()["provider"] == "MOCK_DIGILOCKER"

    b4s = client.get("/api/v1/integrations/buddy4study/catalog", headers=auth_headers(token))
    assert b4s.status_code == 200
    b4s_data = b4s.json()
    assert b4s_data["is_mock"] is True
    assert b4s_data["provider"] == "MOCK_BUDDY4STUDY"
    assert b4s_data["items"][0]["is_sample"] is True
    assert b4s_data["items"][0]["last_verified"] is None
    assert b4s_data["items"][0]["deadline"] is None
    assert b4s_data["items"][0]["source_url"] is None


def test_admin_scheme_verification_and_application_lifecycle(client, db_session_factory):
    admin_token, _ = create_admin_and_login(client, db_session_factory)
    citizen_token, _ = register_and_login(
        client,
        "applicant@example.com",
        dob=date.today() - timedelta(days=20 * 365),
    )

    # Admin creates a new scheme -> starts as SAMPLE with last_verified=None
    created = client.post(
        "/api/v1/admin/schemes",
        json={
            "code": "CUSTOM-PROTO-001",
            "name": "SAMPLE: Custom Prototype Grant",
            "description": "Prototype test grant.",
            "category": "scholarship",
            "eligibility_rules": {
                "operator": "AND",
                "conditions": [
                    {"field": "state", "op": "eq", "value": "Karnataka"},
                    {"field": "annual_family_income", "op": "lte", "value": 200000},
                ],
            },
            "required_documents": ["aadhaar", "income_certificate"],
        },
        headers=auth_headers(admin_token),
    )
    assert created.status_code == 201
    scheme_id = created.json()["id"]
    assert created.json()["last_verified"] is None
    assert created.json()["data_status"] == "SAMPLE"

    # Admin verifies the scheme -> sets last_verified & VERIFIED status
    verified = client.post(
        f"/api/v1/admin/schemes/{scheme_id}/verify",
        json={
            "deadline": "2027-03-31",
            "source_url": "https://example.invalid/verified-by-admin",
            "verification_notes": "Human reviewer checked scheme criteria.",
        },
        headers=auth_headers(admin_token),
    )
    assert verified.status_code == 200
    assert verified.json()["last_verified"] is not None
    assert verified.json()["data_status"] == "VERIFIED"
    assert verified.json()["is_sample"] is False

    # Citizen grants consent, tries applying before profile is eligible -> 400
    client.post(
        "/api/v1/consents",
        json={"purpose": "document_processing", "accepted_terms": True},
        headers=auth_headers(citizen_token),
    )
    ineligible_app = client.post(
        "/api/v1/applications",
        json={"scheme_id": scheme_id},
        headers=auth_headers(citizen_token),
    )
    assert ineligible_app.status_code == 400

    # Citizen updates profile -> eligible -> submits mock application -> sync status
    client.put(
        "/api/v1/users/me/profile",
        json={"state": "Karnataka", "annual_family_income": 150000},
        headers=auth_headers(citizen_token),
    )
    app_resp = client.post(
        "/api/v1/applications",
        json={"scheme_id": scheme_id},
        headers=auth_headers(citizen_token),
    )
    assert app_resp.status_code == 201
    app_data = app_resp.json()
    assert app_data["is_mock_submission"] is True
    assert app_data["status"] == "MOCK_SUBMITTED"
    assert app_data["adapter_label"] == "MOCK_APPLICATION_STATUS"

    sync_resp = client.post(
        f"/api/v1/applications/{app_data['id']}/sync-status",
        headers=auth_headers(citizen_token),
    )
    assert sync_resp.status_code == 200
    assert sync_resp.json()["is_mock"] is True
    assert sync_resp.json()["application"]["status"] == "MOCK_UNDER_REVIEW"
