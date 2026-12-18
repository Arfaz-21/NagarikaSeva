import asyncio

import database
from routers.scholarships import (
    calculate_priority_score,
    check_eligibility,
    get_scholarship_checklist,
)


def test_legacy_eligibility_and_checklist(tmp_path, monkeypatch):
    monkeypatch.setattr(database, "DB_PATH", tmp_path / "awards.db")
    database.init_db()
    award = asyncio.run(check_eligibility())["results"][0]
    docs = ", ".join(award["required_documents"])
    matches = asyncio.run(check_eligibility(documents_provided_list=docs))["results"]
    assert not next(row for row in matches if row["id"] == award["id"])["missing_documents"]
    checklist = asyncio.run(get_scholarship_checklist(award["id"], docs))
    assert checklist["missing_count"] == 0


def test_priority_deadlines_and_weight():
    def score(deadline, match):
        return calculate_priority_score({"deadline": deadline}, match, 0, 0, [])

    assert score("invalid", 100) == score(None, 100)
    assert score(None, 100) - score(None, 0) == 25
    assert score("2000-01-01", 100) < score(None, 100)
