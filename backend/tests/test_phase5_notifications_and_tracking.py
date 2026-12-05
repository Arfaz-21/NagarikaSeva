"""Phase 5 tests: expiry alerts, daily scheduler job, notifications, and manual tracking."""

from __future__ import annotations

from datetime import date, timedelta

from tests.conftest import (
    auth_headers,
    create_admin_and_login,
    make_png_bytes,
    register_and_login,
)


def test_admin_expiry_job_expired_and_expiring_plus_user_isolation(
    client, db_session_factory
):
    admin_token, _ = create_admin_and_login(client, db_session_factory)
    token_a, _ = register_and_login(client, "notif_a@example.com")
    token_b, _ = register_and_login(client, "notif_b@example.com")

    client.post(
        "/api/v1/consents",
        json={"purpose": "document_processing", "accepted_terms": True},
        headers=auth_headers(token_a),
    )

    today = date.today()
    # 1 expired document, 1 expiring in 15 days, 1 valid in 90 days
    for name, exp in [
        ("expired.png", (today - timedelta(days=2)).isoformat()),
        ("soon.png", (today + timedelta(days=15)).isoformat()),
        ("later.png", (today + timedelta(days=90)).isoformat()),
    ]:
        up = client.post(
            "/api/v1/documents",
            data={"document_type": "income_certificate", "expiry_date": exp},
            files={"file": (name, make_png_bytes(), "image/png")},
            headers=auth_headers(token_a),
        ).json()
        client.put(
            f"/api/v1/documents/{up['id']}/confirm",
            json={"confirmed_fields": {"annual_family_income": 120000}},
            headers=auth_headers(token_a),
        )

    # Trigger daily expiry check via admin endpoint
    run1 = client.post(
        "/api/v1/admin/jobs/run-expiry-check",
        headers=auth_headers(admin_token),
    )
    assert run1.status_code == 200
    assert run1.json()["checked_documents"] == 3
    assert run1.json()["notifications_created"] == 2

    # Idempotent second run on same day creates 0 duplicates
    run2 = client.post(
        "/api/v1/admin/jobs/run-expiry-check",
        headers=auth_headers(admin_token),
    )
    assert run2.status_code == 200
    assert run2.json()["notifications_created"] == 0

    notifs_a = client.get("/api/v1/notifications", headers=auth_headers(token_a)).json()
    types = {n["notification_type"] for n in notifs_a}
    assert "EXPIRED" in types
    assert "EXPIRING_SOON" in types

    # Certificate renewal alerts match both expired & expiring soon
    alerts = client.get("/api/v1/certificates/my-alerts", headers=auth_headers(token_a)).json()
    assert len(alerts) == 2
    assert {a["alert_status"] for a in alerts} == {"EXPIRED", "EXPIRING_SOON"}

    # User B cannot see or mark User A's notifications read
    assert client.get("/api/v1/notifications", headers=auth_headers(token_b)).json() == []
    notif_id = notifs_a[0]["id"]
    assert (
        client.patch(
            f"/api/v1/notifications/{notif_id}/read",
            headers=auth_headers(token_b),
        ).status_code
        == 404
    )


def test_manual_tracking_for_scholarship_and_isolation(client):
    token_a, _ = register_and_login(client, "track_a@example.com")
    token_b, _ = register_and_login(client, "track_b@example.com")

    scholarships = client.get("/api/v1/scholarships", headers=auth_headers(token_a)).json()
    sch_id = scholarships[0]["id"]

    created = client.post(
        "/api/v1/applications/manual",
        json={
            "target_type": "scholarship",
            "target_id": sch_id,
            "status": "SUBMITTED",
            "external_reference": "SSP-2026-0001",
            "notes": "Submitted on SSP portal manually.",
        },
        headers=auth_headers(token_a),
    )
    assert created.status_code == 201
    app_id = created.json()["id"]
    assert created.json()["tracking_mode"] == "manual"
    assert created.json()["is_mock_submission"] is False

    # Cannot call mock sync-status on manual tracker
    sync_blocked = client.post(
        f"/api/v1/applications/{app_id}/sync-status",
        headers=auth_headers(token_a),
    )
    assert sync_blocked.status_code == 400

    # User B cannot access or update User A's tracked application
    assert (
        client.get(f"/api/v1/applications/{app_id}", headers=auth_headers(token_b)).status_code
        == 404
    )
    assert (
        client.patch(
            f"/api/v1/applications/{app_id}/status",
            json={"status": "REJECTED"},
            headers=auth_headers(token_b),
        ).status_code
        == 404
    )

    # User A updates manual status
    upd = client.patch(
        f"/api/v1/applications/{app_id}/status",
        json={"status": "UNDER_REVIEW", "notes": "District verification pending."},
        headers=auth_headers(token_a),
    )
    assert upd.status_code == 200
    assert upd.json()["status"] == "UNDER_REVIEW"
