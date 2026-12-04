"""Tests for authentication, route prefixing, user isolation, and admin RBAC."""

from __future__ import annotations

from tests.conftest import (
    auth_headers,
    create_admin_and_login,
    make_png_bytes,
    register_and_login,
)


def test_all_routes_under_api_v1(client):
    schema = client.app.openapi()
    paths = list(schema["paths"].keys())
    assert paths, "OpenAPI paths should not be empty"
    for p in paths:
        assert p.startswith("/api/v1"), f"Route {p} does not start with /api/v1"


def test_public_registration_cannot_escalate_to_admin(client):
    resp = client.post(
        "/api/v1/auth/register",
        json={
            "email": "citizen@example.com",
            "password": "Password123!",
            "full_name": "Citizen One",
            "date_of_birth": "2002-05-10",
            "role": "admin",
        },
    )
    assert resp.status_code == 201
    assert resp.json()["role"] == "citizen"


def test_user_data_isolation_and_admin_rbac(client, db_session_factory):
    token_a, _ = register_and_login(client, "usera@example.com")
    token_b, _ = register_and_login(client, "userb@example.com")

    # User A grants consent and uploads a document
    c_resp = client.post(
        "/api/v1/consents",
        json={"purpose": "document_processing", "accepted_terms": True},
        headers=auth_headers(token_a),
    )
    assert c_resp.status_code == 201

    png = make_png_bytes()
    up = client.post(
        "/api/v1/documents",
        data={"document_type": "income_certificate"},
        files={"file": ("income.png", png, "image/png")},
        headers=auth_headers(token_a),
    )
    assert up.status_code == 201
    doc_id = up.json()["id"]

    # User B cannot access, confirm, download, or delete User A's document
    assert client.get(f"/api/v1/documents/{doc_id}", headers=auth_headers(token_b)).status_code == 404
    assert (
        client.get(f"/api/v1/documents/{doc_id}/download", headers=auth_headers(token_b)).status_code
        == 404
    )
    assert (
        client.post(
            f"/api/v1/documents/{doc_id}/confirm",
            json={"confirmed_fields": {"annual_family_income": 100000}},
            headers=auth_headers(token_b),
        ).status_code
        == 404
    )
    assert (
        client.delete(f"/api/v1/documents/{doc_id}", headers=auth_headers(token_b)).status_code
        == 404
    )

    # Regular citizen cannot call admin endpoints
    assert client.get("/api/v1/admin/stats", headers=auth_headers(token_a)).status_code == 403
    assert client.get("/api/v1/admin/schemes", headers=auth_headers(token_a)).status_code == 403

    # Admin can access admin routes
    admin_token, _ = create_admin_and_login(client, db_session_factory)
    stats_resp = client.get("/api/v1/admin/stats", headers=auth_headers(admin_token))
    assert stats_resp.status_code == 200
    assert stats_resp.json()["total_users"] >= 3
