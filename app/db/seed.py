"""Idempotent database seed data marked strictly SAMPLE with last_verified=None."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modules.certificates.models import Certificate
from app.modules.eligibility.models import Scheme
from app.modules.scholarships.models import Scholarship

SAMPLE_SCHEMES = [
    {
        "code": "SAMPLE-CENTRAL-EDU-001",
        "name": "SAMPLE: Central Merit-cum-Means Education Scheme",
        "jurisdiction": "central",
        "sector": "education",
        "description": (
            "SAMPLE central scheme placeholder for deterministic eligibility testing. "
            "No real rules, deadlines, or official URLs are claimed."
        ),
        "benefits_summary": "SAMPLE placeholder educational support.",
        "category": "scholarship",
        "eligibility_rules": {
            "operator": "AND",
            "conditions": [
                {"field": "age", "op": "between", "value": [16, 25]},
                {"field": "annual_family_income", "op": "lte", "value": 250000},
                {
                    "field": "education_level",
                    "op": "in",
                    "value": ["sslc", "puc", "diploma", "undergraduate", "postgraduate"],
                },
                {"field": "percentage", "op": "gte", "value": 60},
            ],
        },
        "required_documents": ["aadhaar", "income_certificate", "marksheet"],
        "deadline": None,
        "source_url": None,
        "is_sample": True,
        "data_status": "SAMPLE",
        "last_verified": None,
        "verified_by": None,
    },
    {
        "code": "SAMPLE-KA-AGRI-002",
        "name": "SAMPLE: Karnataka Farmer & Dairy Livelihood Scheme",
        "jurisdiction": "karnataka",
        "sector": "agriculture",
        "description": (
            "SAMPLE Karnataka scheme placeholder for farming/dairy questionnaire recommendations. "
            "Deadlines and URLs remain null until verified by a human."
        ),
        "benefits_summary": "SAMPLE placeholder farming/dairy assistance.",
        "category": "welfare",
        "eligibility_rules": {
            "operator": "AND",
            "conditions": [
                {"field": "state", "op": "eq", "value": "Karnataka"},
                {
                    "operator": "OR",
                    "conditions": [
                        {"field": "is_farmer", "op": "eq", "value": True},
                        {"field": "owns_dairy", "op": "eq", "value": True},
                    ],
                },
            ],
        },
        "required_documents": ["aadhaar", "domicile_certificate"],
        "deadline": None,
        "source_url": None,
        "is_sample": True,
        "data_status": "SAMPLE",
        "last_verified": None,
        "verified_by": None,
    },
    {
        "code": "SAMPLE-KA-BIZ-003",
        "name": "SAMPLE: Karnataka Small Enterprise Support Scheme",
        "jurisdiction": "karnataka",
        "sector": "business",
        "description": (
            "SAMPLE Karnataka micro-business scheme placeholder for questionnaire recommendations."
        ),
        "benefits_summary": "SAMPLE placeholder enterprise grant.",
        "category": "welfare",
        "eligibility_rules": {
            "operator": "AND",
            "conditions": [
                {"field": "state", "op": "eq", "value": "Karnataka"},
                {"field": "is_business_owner", "op": "eq", "value": True},
                {"field": "annual_family_income", "op": "lte", "value": 500000},
            ],
        },
        "required_documents": ["aadhaar", "income_certificate"],
        "deadline": None,
        "source_url": None,
        "is_sample": True,
        "data_status": "SAMPLE",
        "last_verified": None,
        "verified_by": None,
    },
]

SAMPLE_SCHOLARSHIPS = [
    {
        "code": "SAMPLE-GOV-SCHOL-001",
        "name": "SAMPLE: Government Post-Matric Student Scholarship",
        "provider_type": "government",
        "provider_name": "SAMPLE Government Department",
        "description": (
            "SAMPLE government scholarship placeholder. Rules and checklist are synthetic."
        ),
        "eligibility_rules": {
            "operator": "AND",
            "conditions": [
                {"field": "annual_family_income", "op": "lte", "value": 250000},
                {"field": "category", "op": "in", "value": ["SC", "ST", "OBC", "EWS"]},
                {"field": "percentage", "op": "gte", "value": 55},
            ],
        },
        "required_documents": [
            "aadhaar",
            "income_certificate",
            "caste_certificate",
            "sslc_marksheet",
        ],
        "custom_requirements": ["Valid Aadhaar and income certificate"],
        "deadline": None,
        "source_url": None,
        "is_sample": True,
        "data_status": "SAMPLE",
        "last_verified": None,
        "verified_by": None,
    },
    {
        "code": "SAMPLE-PRIV-SBI-002",
        "name": "SAMPLE: SBI Foundation Merit Scholarship",
        "provider_type": "private",
        "provider_name": "SAMPLE Private Foundation (SBI Demo)",
        "description": (
            "SAMPLE private scholarship requiring an SBI bank account and SBI passbook."
        ),
        "eligibility_rules": {
            "operator": "AND",
            "conditions": [
                {"field": "annual_family_income", "op": "lte", "value": 300000},
                {"field": "puc_percentage", "op": "gte", "value": 75},
                {"field": "bank_name", "op": "eq", "value": "SBI"},
            ],
        },
        "required_documents": [
            "aadhaar",
            "income_certificate",
            "puc_marksheet",
            "sbi_passbook",
        ],
        "custom_requirements": ["Active SBI savings account (SBI passbook required)"],
        "deadline": None,
        "source_url": None,
        "is_sample": True,
        "data_status": "SAMPLE",
        "last_verified": None,
        "verified_by": None,
    },
]

SAMPLE_CERTIFICATES = [
    {
        "code": "SAMPLE-CERT-INCOME-001",
        "name": "SAMPLE: Income Certificate (Karnataka)",
        "document_type": "income_certificate",
        "issuing_authority": "SAMPLE Revenue Department / Tahsildar",
        "jurisdiction": "karnataka",
        "description": "SAMPLE guide for obtaining and renewing an income certificate.",
        "official_url": None,
        "required_documents": ["aadhaar", "domicile_certificate"],
        "steps": [
            "SAMPLE Step 1: Gather identity and address proof.",
            "SAMPLE Step 2: Submit application at authorized citizen center or portal.",
            "SAMPLE Step 3: Download signed certificate after verification.",
        ],
        "validity_months": 12,
        "renewal_steps": [
            "SAMPLE Renewal 1: Apply at least 30 days before expiry date.",
            "SAMPLE Renewal 2: Upload updated income proof.",
        ],
        "is_sample": True,
        "data_status": "SAMPLE",
        "last_verified": None,
        "verified_by": None,
    },
    {
        "code": "SAMPLE-CERT-CASTE-002",
        "name": "SAMPLE: Caste Certificate (Karnataka)",
        "document_type": "caste_certificate",
        "issuing_authority": "SAMPLE Revenue Department",
        "jurisdiction": "karnataka",
        "description": "SAMPLE guide for obtaining a caste certificate.",
        "official_url": None,
        "required_documents": ["aadhaar", "domicile_certificate"],
        "steps": [
            "SAMPLE Step 1: Collect family caste/school record.",
            "SAMPLE Step 2: Submit request through official citizen portal.",
        ],
        "validity_months": None,
        "renewal_steps": [],
        "is_sample": True,
        "data_status": "SAMPLE",
        "last_verified": None,
        "verified_by": None,
    },
]


def seed_sample_data(db: Session) -> int:
    """Insert SAMPLE schemes, scholarships, and certificates if absent."""
    inserted = 0
    for item in SAMPLE_SCHEMES:
        if db.scalar(select(Scheme).where(Scheme.code == item["code"])) is None:
            db.add(Scheme(**item))
            inserted += 1
    for item in SAMPLE_SCHOLARSHIPS:
        if db.scalar(select(Scholarship).where(Scholarship.code == item["code"])) is None:
            db.add(Scholarship(**item))
            inserted += 1
    for item in SAMPLE_CERTIFICATES:
        if db.scalar(select(Certificate).where(Certificate.code == item["code"])) is None:
            db.add(Certificate(**item))
            inserted += 1
    if inserted:
        db.commit()
    return inserted


def seed_sample_schemes(db: Session) -> int:
    """Backward-compatible wrapper seeding all sample catalog entries."""
    return seed_sample_data(db)
