"""Calendar boundaries and confirmed certificate lifecycle in the student workspace."""

from datetime import date, timedelta

import pytest

from scholar_rules import Requirement, demos, evaluate, expiry_details, reminder_date
from scholar_snapshot import student_snapshot


@pytest.mark.parametrize(
    "last,start",
    [
        ("2026-03-31", "2026-02-28"),
        ("2028-03-31", "2028-02-29"),
        ("2027-01-17", "2026-12-17"),
        ("2026-02-28", "2026-01-28"),
        ("2027-05-31", "2027-04-30"),
    ],
)
def test_calendar_month(last, start):
    end = date.fromisoformat(last)
    first = date.fromisoformat(start)
    assert reminder_date(end) == first

    def info(day):
        return expiry_details("Passport", {"expires": last}, day)

    assert info(first - timedelta(days=1))["status"] == "Valid"
    assert info(first)["status"] == "Expiring soon"
    assert info(end)["days_left"] == 0
    assert info(end)["status"] == "Expiring soon"
    assert info(end + timedelta(days=1))["status"] == "Expired"


def file(expires=None, verified=True, **values):
    return {
        "status": "Available" if verified else "Verification required",
        "values": dict(expires=expires, **values),
    }


def snapshot(docs, today=date(2026, 12, 17)):
    state = dict(docs=docs, profile={}, sources={}, work={})
    return student_snapshot(state, [], 1, False, today=today)


def test_only_confirmed_dates_generate_reminders():
    docs = {
        "Passport": file("2027-01-17"),
        "EWS": file("2026-12-01"),
        "Bonafide": file("2027-01-18"),
        "Non-creamy layer": file("2026-12-18", False),
        "Other": file(),
        "SSLC": file("2026-12-18"),
        "Category": file(category="ST"),
    }
    snap = snapshot(docs)
    assert snap["renewals"] == ["EWS", "Passport"]
    assert snap["docs"]["Passport"]["expiry"]["days_left"] == 31
    assert snap["docs"]["Other"]["validity"] == "Validity unconfirmed"
    assert snap["docs"]["Non-creamy layer"]["validity"] == "Verification required"
    docs["EWS"] = file("2028-01-01")
    del docs["Passport"]
    assert snapshot(docs)["renewals"] == []


@pytest.mark.parametrize("category", ["SC", "Scheduled Tribe"])
def test_expired_income_does_not_expire_permanent_caste(category):
    a = next(demos())
    a.documents = [Requirement(kind="Income"), Requirement(kind="Category")]
    state = dict(
        docs={"Income": file("2026-12-17", income=80000, category=category)},
        profile={},
        work={},
    )
    result = evaluate(a, state, date(2026, 12, 18))
    assert [item["status"] for item in result["checklist"]] == ["Expired", "Available"]
    assert result["missing"] == 1
    assert snapshot(state["docs"])["renewals"] == ["Income"]
    state["docs"]["Income"]["values"]["expires"] = None
    assert snapshot(state["docs"])["renewals"] == []
