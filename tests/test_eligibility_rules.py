"""Tests for deterministic JSON eligibility rules, OCR confirmation gating, and DB-grounded explainer."""

from __future__ import annotations

from datetime import date, timedelta

from app.modules.eligibility.rule_engine import evaluate_rules
from tests.conftest import auth_headers, make_png_bytes, register_and_login


def test_deterministic_rule_engine_operators():
    rules = {
        "operator": "AND",
        "conditions": [
            {"field": "age", "op": "between", "value": [18, 25]},
            {"field": "annual_family_income", "op": "lte", "value": 250000},
            {
                "operator": "OR",
                "conditions": [
                    {"field": "category", "op": "in", "value": ["SC", "ST", "OBC"]},
                    {"field": "percentage", "op": "gte", "value": 85},
                ],
            },
            {"operator": "NOT", "conditions": [{"field": "state", "op": "eq", "value": "Excluded"}]},
        ],
    }

    res_ok = evaluate_rules(
        rules,
        {
            "age": 20,
            "annual_family_income": 180000,
            "category": "obc",
            "percentage": 70,
            "state": "Karnataka",
        },
    )
    assert res_ok.eligible is True
    assert res_ok.missing_fields == []

    res_fail = evaluate_rules(
        rules,
        {
            "age": 20,
            "annual_family_income": 500000,
            "category": "General",
            "percentage": 70,
            "state": "Karnataka",
        },
    )
    assert res_fail.eligible is False
    assert len(res_fail.failed_conditions) >= 1


def test_unconfirmed_ocr_not_used_until_confirmed_and_explainer_grounded(client):
    token, _ = register_and_login(
        client,
        "elig@example.com",
        dob=date.today() - timedelta(days=20 * 365),
    )
    client.post(
        "/api/v1/consents",
        json={"purpose": "document_processing", "accepted_terms": True},
        headers=auth_headers(token),
    )

    # Fetch seeded SAMPLE scheme
    schemes = client.get("/api/v1/schemes", headers=auth_headers(token)).json()
    scholarship = next(s for s in schemes if s["code"] == "SAMPLE-CENTRAL-EDU-001")
    assert scholarship["is_sample"] is True
    assert scholarship["data_status"] == "SAMPLE"
    assert scholarship["last_verified"] is None
    assert scholarship["deadline"] is None
    assert scholarship["source_url"] is None

    # Upload income_certificate & marksheet -> OCR runs in background, NOT yet confirmed
    up_inc = client.post(
        "/api/v1/documents",
        data={"document_type": "income_certificate"},
        files={"file": ("income.png", make_png_bytes(), "image/png")},
        headers=auth_headers(token),
    ).json()
    ext_inc = client.get(
        f"/api/v1/documents/{up_inc['id']}/extraction",
        headers=auth_headers(token),
    ).json()
    assert ext_inc["confirmed"] is False
    assert ext_inc["extracted_fields"]["annual_family_income"] == 180000

    up_mark = client.post(
        "/api/v1/documents",
        data={"document_type": "marksheet"},
        files={"file": ("marksheet.png", make_png_bytes(), "image/png")},
        headers=auth_headers(token),
    ).json()
    ext_mark = client.get(
        f"/api/v1/documents/{up_mark['id']}/extraction",
        headers=auth_headers(token),
    ).json()
    assert ext_mark["confirmed"] is False

    # Evaluate BEFORE confirming OCR -> status must be MORE_INFO_NEEDED with missing fields
    ev_before = client.post(
        f"/api/v1/eligibility/evaluate/{scholarship['id']}",
        headers=auth_headers(token),
    ).json()
    assert ev_before["status"] == "MORE_INFO_NEEDED"
    assert ev_before["eligible"] is False
    assert "annual_family_income" in ev_before["missing_fields"]
    assert "education_level" in ev_before["missing_fields"]
    assert "percentage" in ev_before["missing_fields"]

    # Confirm both OCR documents via PUT
    client.put(
        f"/api/v1/documents/{up_inc['id']}/confirm",
        json={"confirmed_fields": ext_inc["extracted_fields"], "sync_to_profile": True},
        headers=auth_headers(token),
    )
    client.put(
        f"/api/v1/documents/{up_mark['id']}/confirm",
        json={"confirmed_fields": ext_mark["extracted_fields"], "sync_to_profile": True},
        headers=auth_headers(token),
    )

    # Evaluate AFTER confirming OCR -> now deterministically eligible!
    ev_after = client.post(
        f"/api/v1/eligibility/evaluate/{scholarship['id']}",
        headers=auth_headers(token),
    ).json()
    assert ev_after["eligible"] is True
    assert ev_after["missing_fields"] == []

    # Explainer grounded in DB: says "I am not sure" for missing deadline & out-of-DB question
    exp_deadline = client.post(
        f"/api/v1/eligibility/evaluations/{ev_after['id']}/explain",
        json={"question": "What is the application deadline?"},
        headers=auth_headers(token),
    ).json()
    assert exp_deadline["grounded_in_db"] is True
    assert exp_deadline["uncertain"] is True
    assert "not sure" in exp_deadline["question_answer"].lower()
    assert exp_deadline["last_verified"] is None
    assert "SAMPLE" in exp_deadline["disclaimer"]

    exp_unknown = client.post(
        f"/api/v1/eligibility/evaluations/{ev_after['id']}/explain",
        json={"question": "What is the helpline phone number?"},
        headers=auth_headers(token),
    ).json()
    assert exp_unknown["uncertain"] is True
    assert "not sure" in exp_unknown["question_answer"].lower()
