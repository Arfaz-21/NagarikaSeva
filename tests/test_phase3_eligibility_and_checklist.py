"""Phase 3 tests: deterministic 3-state eligibility boundary values, missing fields, and expired documents."""

from __future__ import annotations

from datetime import date, timedelta

from app.modules.eligibility.rule_engine import evaluate_rules
from tests.conftest import auth_headers, make_png_bytes, register_and_login


def test_rule_engine_boundary_values_and_falsy_zero_false():
    rules = {
        "operator": "AND",
        "conditions": [
            {"field": "age", "op": "between", "value": [16, 25]},
            {"field": "annual_family_income", "op": "lte", "value": 250000},
            {"field": "percentage", "op": "gte", "value": 60.0},
            {"field": "land_acres", "op": "lt", "value": 5.0},
            {"field": "puc_percentage", "op": "gt", "value": 50.0},
            {"field": "is_farmer", "op": "eq", "value": False},
        ],
    }

    # Exact inclusive lower boundaries + 0 income + False boolean (must NOT be treated as missing)
    res_lower = evaluate_rules(
        rules,
        {
            "age": 16,
            "annual_family_income": 0,
            "percentage": 60.0,
            "land_acres": 4.99,
            "puc_percentage": 50.01,
            "is_farmer": False,
        },
    )
    assert res_lower.status == "ELIGIBLE"
    assert res_lower.missing_fields == []

    # Exact inclusive upper boundaries
    res_upper = evaluate_rules(
        rules,
        {
            "age": 25,
            "annual_family_income": 250000,
            "percentage": 60.0,
            "land_acres": 0.0,
            "puc_percentage": 50.1,
            "is_farmer": False,
        },
    )
    assert res_upper.status == "ELIGIBLE"

    # Just outside boundaries -> NOT_ELIGIBLE
    for bad_override in [
        {"age": 15},
        {"age": 26},
        {"annual_family_income": 250001},
        {"percentage": 59.99},
        {"land_acres": 5.0},
        {"puc_percentage": 50.0},
    ]:
        facts = {
            "age": 20,
            "annual_family_income": 200000,
            "percentage": 75.0,
            "land_acres": 2.0,
            "puc_percentage": 70.0,
            "is_farmer": False,
            **bad_override,
        }
        res_bad = evaluate_rules(rules, facts)
        assert res_bad.status == "NOT_ELIGIBLE", bad_override


def test_missing_profile_fields_tri_state_semantics(client):
    # Partial profile: income & percentage pass, category missing -> MORE_INFO_NEEDED
    token, _ = register_and_login(
        client,
        "tri_state@example.com",
        dob=date.today() - timedelta(days=20 * 365),
    )
    client.put(
        "/api/v1/users/me/profile",
        json={"annual_family_income": 150000, "percentage": 80.0},
        headers=auth_headers(token),
    )

    resp = client.get("/api/v1/scholarships/eligible", headers=auth_headers(token))
    assert resp.status_code == 200
    data = resp.json()

    gov = next(
        item
        for item in data["more_info_needed"]
        if item["scholarship"]["code"] == "SAMPLE-GOV-SCHOL-001"
    )
    assert gov["status"] == "MORE_INFO_NEEDED"
    assert gov["missing_fields"] == ["category"]

    # OR logic with missing vs true/false
    or_rules = {
        "operator": "OR",
        "conditions": [
            {"field": "is_farmer", "op": "eq", "value": True},
            {"field": "owns_dairy", "op": "eq", "value": True},
        ],
    }
    assert evaluate_rules(or_rules, {"is_farmer": True}).status == "ELIGIBLE"
    assert evaluate_rules(or_rules, {"is_farmer": False}).status == "MORE_INFO_NEEDED"
    assert (
        evaluate_rules(or_rules, {"is_farmer": False, "owns_dairy": False}).status
        == "NOT_ELIGIBLE"
    )


def test_checklist_expired_today_expiring_boundary_and_renewal_replacement(client):
    token, _ = register_and_login(client, "expired_chk@example.com")
    client.post(
        "/api/v1/consents",
        json={"purpose": "document_processing", "accepted_terms": True},
        headers=auth_headers(token),
    )

    scholarships = client.get("/api/v1/scholarships", headers=auth_headers(token)).json()
    gov_sch = next(s for s in scholarships if s["code"] == "SAMPLE-GOV-SCHOL-001")

    today = date.today()

    # Upload & confirm aadhaar (no expiry), caste_certificate (no expiry), sslc_marksheet (no expiry)
    for doc_type, extra_fields in [
        ("aadhaar", {"aadhaar_last4": "0000"}),
        ("caste_certificate", {"category": "OBC"}),
        ("sslc_marksheet", {"sslc_percentage": 85.0}),
    ]:
        up = client.post(
            "/api/v1/documents",
            data={"document_type": doc_type},
            files={"file": (f"{doc_type}.png", make_png_bytes(), "image/png")},
            headers=auth_headers(token),
        ).json()
        client.put(
            f"/api/v1/documents/{up['id']}/confirm",
            json={"confirmed_fields": extra_fields, "sync_to_profile": False},
            headers=auth_headers(token),
        )

    # Upload & confirm income_certificate EXPIRED today (boundary: expiry_date == today)
    up_exp = client.post(
        "/api/v1/documents",
        data={
            "document_type": "income_certificate",
            "expiry_date": today.isoformat(),
        },
        files={"file": ("income_expired.png", make_png_bytes(), "image/png")},
        headers=auth_headers(token),
    ).json()
    client.put(
        f"/api/v1/documents/{up_exp['id']}/confirm",
        json={"confirmed_fields": {"annual_family_income": 150000}, "sync_to_profile": False},
        headers=auth_headers(token),
    )

    chk1 = client.get(
        f"/api/v1/scholarships/{gov_sch['id']}/checklist",
        headers=auth_headers(token),
    ).json()
    assert "income_certificate" in chk1["missing_documents"]
    assert len(chk1["expired_documents"]) == 1
    assert chk1["expired_documents"][0]["status"] == "EXPIRED"
    assert chk1["expired_documents"][0]["days_remaining"] == 0
    assert chk1["ready_to_apply"] is False

    # Upload & confirm a renewed income_certificate at exact 30-day alert boundary (EXPIRING_SOON)
    up_30 = client.post(
        "/api/v1/documents",
        data={
            "document_type": "income_certificate",
            "expiry_date": (today + timedelta(days=30)).isoformat(),
        },
        files={"file": ("income_30d.png", make_png_bytes(), "image/png")},
        headers=auth_headers(token),
    ).json()
    client.put(
        f"/api/v1/documents/{up_30['id']}/confirm",
        json={"confirmed_fields": {"annual_family_income": 150000}, "sync_to_profile": False},
        headers=auth_headers(token),
    )

    chk2 = client.get(
        f"/api/v1/scholarships/{gov_sch['id']}/checklist",
        headers=auth_headers(token),
    ).json()
    assert chk2["missing_documents"] == []
    assert "income_certificate" in chk2["confirmed_valid_documents"]
    assert len(chk2["expiring_soon_documents"]) == 1
    assert chk2["expiring_soon_documents"][0]["days_remaining"] == 30
    assert chk2["ready_to_apply"] is True

    # Upload & confirm a 31-day valid income_certificate -> NOT flagged as expiring soon
    up_31 = client.post(
        "/api/v1/documents",
        data={
            "document_type": "income_certificate",
            "expiry_date": (today + timedelta(days=31)).isoformat(),
        },
        files={"file": ("income_31d.png", make_png_bytes(), "image/png")},
        headers=auth_headers(token),
    ).json()
    client.put(
        f"/api/v1/documents/{up_31['id']}/confirm",
        json={"confirmed_fields": {"annual_family_income": 150000}, "sync_to_profile": False},
        headers=auth_headers(token),
    )
    chk3 = client.get(
        f"/api/v1/scholarships/{gov_sch['id']}/checklist",
        headers=auth_headers(token),
    ).json()
    # Only the 30-day doc is in expiring_soon_documents; the 31-day doc is outside the 30-day window
    assert all(item["days_remaining"] <= 30 for item in chk3["expiring_soon_documents"])
    assert any(item["document_id"] == up_30["id"] for item in chk3["expiring_soon_documents"])
    assert not any(item["document_id"] == up_31["id"] for item in chk3["expiring_soon_documents"])
