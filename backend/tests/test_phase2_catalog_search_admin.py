"""Phase 2 tests: scholarships, schemes, certificates, keyword search, SAMPLE seed data, and admin CRUD."""

from __future__ import annotations

from tests.conftest import (
    auth_headers,
    create_admin_and_login,
    register_and_login,
)


def test_sample_seed_data_and_search_across_catalogs(client):
    token, _ = register_and_login(client, "catalog_user@example.com")

    # Scholarships search & provider filter
    all_sch = client.get("/api/v1/scholarships", headers=auth_headers(token)).json()
    assert len(all_sch) >= 2
    for s in all_sch:
        assert s["is_sample"] is True
        assert s["data_status"] == "SAMPLE"
        assert s["last_verified"] is None
        assert s["deadline"] is None
        assert s["source_url"] is None

    sbi_search = client.get(
        "/api/v1/scholarships?q=SBI&provider_type=private",
        headers=auth_headers(token),
    ).json()
    assert len(sbi_search) == 1
    assert sbi_search[0]["code"] == "SAMPLE-PRIV-SBI-002"

    # Schemes search & jurisdiction/sector filters
    ka_agri = client.get(
        "/api/v1/schemes?q=Dairy&jurisdiction=karnataka&sector=agriculture",
        headers=auth_headers(token),
    ).json()
    assert len(ka_agri) == 1
    assert ka_agri[0]["code"] == "SAMPLE-KA-AGRI-002"
    assert ka_agri[0]["last_verified"] is None

    # Certificates search & detail
    certs = client.get(
        "/api/v1/certificates?q=caste&jurisdiction=karnataka",
        headers=auth_headers(token),
    ).json()
    assert len(certs) == 1
    assert certs[0]["code"] == "SAMPLE-CERT-CASTE-002"
    assert certs[0]["last_verified"] is None
    assert certs[0]["official_url"] is None


def test_admin_crud_and_verification_for_scholarships_schemes_certificates(
    client, db_session_factory
):
    citizen_token, _ = register_and_login(client, "nonadmin@example.com")
    admin_token, _ = create_admin_and_login(client, db_session_factory)

    # Citizen blocked from admin write routes
    assert (
        client.post(
            "/api/v1/admin/scholarships",
            json={
                "code": "X-1",
                "name": "Unauthorized",
                "provider_type": "private",
                "provider_name": "Org",
                "description": "Blocked",
                "eligibility_rules": {"field": "age", "op": "gte", "value": 18},
            },
            headers=auth_headers(citizen_token),
        ).status_code
        == 403
    )

    # Admin Scholarship CRUD + rule update + verify
    sch_create = client.post(
        "/api/v1/admin/scholarships",
        json={
            "code": "ADM-SCH-01",
            "name": "SAMPLE: Admin Test Scholarship",
            "provider_type": "private",
            "provider_name": "SAMPLE Foundation",
            "description": "Created by admin",
            "eligibility_rules": {"field": "age", "op": "gte", "value": 18},
            "required_documents": ["aadhaar"],
        },
        headers=auth_headers(admin_token),
    )
    assert sch_create.status_code == 201
    sch_id = sch_create.json()["id"]

    sch_patch = client.patch(
        f"/api/v1/admin/scholarships/{sch_id}",
        json={"name": "Updated Admin Scholarship"},
        headers=auth_headers(admin_token),
    )
    assert sch_patch.status_code == 200
    assert sch_patch.json()["name"] == "Updated Admin Scholarship"

    sch_rules = client.put(
        f"/api/v1/admin/scholarships/{sch_id}/rules",
        json={
            "eligibility_rules": {"field": "age", "op": "between", "value": [18, 30]},
            "required_documents": ["aadhaar", "sbi_passbook"],
        },
        headers=auth_headers(admin_token),
    )
    assert sch_rules.status_code == 200
    assert "sbi_passbook" in sch_rules.json()["required_documents"]

    sch_verify = client.post(
        f"/api/v1/admin/scholarships/{sch_id}/verify",
        json={"source_url": "https://example.invalid/sch", "deadline": "2027-05-01"},
        headers=auth_headers(admin_token),
    )
    assert sch_verify.status_code == 200
    assert sch_verify.json()["data_status"] == "VERIFIED"
    assert sch_verify.json()["last_verified"] is not None

    sch_del = client.delete(
        f"/api/v1/admin/scholarships/{sch_id}",
        headers=auth_headers(admin_token),
    )
    assert sch_del.status_code == 200
    assert sch_del.json()["deleted"] is True

    # Admin Certificate CRUD + verify + delete
    cert_create = client.post(
        "/api/v1/admin/certificates",
        json={
            "code": "ADM-CERT-01",
            "name": "SAMPLE: Admin Certificate",
            "document_type": "domicile_certificate",
            "issuing_authority": "SAMPLE Tahsildar",
            "jurisdiction": "karnataka",
            "description": "Admin created certificate guide",
            "required_documents": ["aadhaar"],
            "steps": ["Step 1"],
            "validity_months": 24,
            "renewal_steps": ["Renew 1"],
        },
        headers=auth_headers(admin_token),
    )
    assert cert_create.status_code == 201
    cert_id = cert_create.json()["id"]

    cert_patch = client.patch(
        f"/api/v1/admin/certificates/{cert_id}",
        json={"validity_months": 36},
        headers=auth_headers(admin_token),
    )
    assert cert_patch.status_code == 200
    assert cert_patch.json()["validity_months"] == 36

    cert_verify = client.post(
        f"/api/v1/admin/certificates/{cert_id}/verify",
        json={"official_url": "https://example.invalid/cert"},
        headers=auth_headers(admin_token),
    )
    assert cert_verify.status_code == 200
    assert cert_verify.json()["data_status"] == "VERIFIED"
    assert cert_verify.json()["last_verified"] is not None

    cert_del = client.delete(
        f"/api/v1/admin/certificates/{cert_id}",
        headers=auth_headers(admin_token),
    )
    assert cert_del.status_code == 200
    assert cert_del.json()["deleted"] is True

    # Admin Scheme patch & delete
    scheme_create = client.post(
        "/api/v1/admin/schemes",
        json={
            "code": "ADM-SCM-01",
            "name": "SAMPLE: Admin Scheme",
            "jurisdiction": "central",
            "sector": "education",
            "description": "Temp scheme",
            "eligibility_rules": {"field": "age", "op": "gte", "value": 16},
        },
        headers=auth_headers(admin_token),
    )
    assert scheme_create.status_code == 201
    scheme_id = scheme_create.json()["id"]

    scheme_patch = client.patch(
        f"/api/v1/admin/schemes/{scheme_id}",
        json={"sector": "business"},
        headers=auth_headers(admin_token),
    )
    assert scheme_patch.status_code == 200
    assert scheme_patch.json()["sector"] == "business"

    scheme_del = client.delete(
        f"/api/v1/admin/schemes/{scheme_id}",
        headers=auth_headers(admin_token),
    )
    assert scheme_del.status_code == 200
    assert scheme_del.json()["deleted"] is True
