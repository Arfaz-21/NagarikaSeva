"""Tests for consent gating and under-18 parental consent enforcement."""

from __future__ import annotations

from datetime import date, timedelta

from tests.conftest import auth_headers, make_png_bytes, register_and_login


def test_adult_requires_consent_before_document_processing(client):
    token, user = register_and_login(
        client,
        "adult@example.com",
        dob=date.today() - timedelta(days=20 * 365),
    )
    assert user["is_minor"] is False

    # Upload blocked without consent
    png = make_png_bytes()
    blocked = client.post(
        "/api/v1/documents",
        data={"document_type": "income_certificate"},
        files={"file": ("income.png", png, "image/png")},
        headers=auth_headers(token),
    )
    assert blocked.status_code == 403

    # Grant consent -> allowed
    grant = client.post(
        "/api/v1/consents",
        json={"purpose": "document_processing", "accepted_terms": True},
        headers=auth_headers(token),
    )
    assert grant.status_code == 201
    assert grant.json()["parental_consent_required"] is False

    allowed = client.post(
        "/api/v1/documents",
        data={"document_type": "income_certificate"},
        files={"file": ("income.png", png, "image/png")},
        headers=auth_headers(token),
    )
    assert allowed.status_code == 201

    # Revoke consent -> blocked again
    rev = client.post(
        "/api/v1/consents/revoke",
        json={"purpose": "document_processing"},
        headers=auth_headers(token),
    )
    assert rev.status_code == 200
    assert rev.json()["can_process_documents"] is False

    blocked_again = client.post(
        "/api/v1/documents",
        data={"document_type": "income_certificate"},
        files={"file": ("income.png", png, "image/png")},
        headers=auth_headers(token),
    )
    assert blocked_again.status_code == 403


def test_minor_requires_parental_consent_step(client):
    token, user = register_and_login(
        client,
        "minor@example.com",
        dob=date.today() - timedelta(days=16 * 365),
    )
    assert user["is_minor"] is True

    # Self-consent alone is insufficient for < 18
    self_consent = client.post(
        "/api/v1/consents",
        json={"purpose": "document_processing", "accepted_terms": True},
        headers=auth_headers(token),
    )
    assert self_consent.status_code == 201
    assert self_consent.json()["is_minor_at_consent"] is True
    assert self_consent.json()["parental_consent_required"] is True
    assert self_consent.json()["parental_consent_granted"] is False

    status_before = client.get("/api/v1/consents/status", headers=auth_headers(token))
    assert status_before.status_code == 200
    assert status_before.json()["can_process_documents"] is False

    png = make_png_bytes()
    blocked = client.post(
        "/api/v1/documents",
        data={"document_type": "marksheet"},
        files={"file": ("marksheet.png", png, "image/png")},
        headers=auth_headers(token),
    )
    assert blocked.status_code == 403
    assert "parental consent" in blocked.json()["detail"].lower()

    # Record parental consent step
    parental = client.post(
        "/api/v1/consents/parental",
        json={
            "purpose": "document_processing",
            "guardian_name": "Parent Guardian",
            "guardian_relationship": "Mother",
            "guardian_confirmed": True,
        },
        headers=auth_headers(token),
    )
    assert parental.status_code == 200
    assert parental.json()["parental_consent_granted"] is True

    # Now upload succeeds
    allowed = client.post(
        "/api/v1/documents",
        data={"document_type": "marksheet"},
        files={"file": ("marksheet.png", png, "image/png")},
        headers=auth_headers(token),
    )
    assert allowed.status_code == 201
