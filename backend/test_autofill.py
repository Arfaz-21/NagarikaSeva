from datetime import date

from karnataka_awards import karnataka_awards
from national_awards import additional_national, national_awards
from scholar_autofill import practice_award
from scholar_rules import demos, evaluate


def test_optional_fields_keep_catalogue_requirements():
    for award in [*karnataka_awards(), *national_awards(), *additional_national()]:
        original = list(award.form)
        form = practice_award(award).form
        assert award.form == original
        assert [f for f in form if f.required] == [f for f in original if f.required]
        assert len({f.key for f in form}) == len(form)
        assert len(form) > len(original)
    demo = next(demos())
    assert practice_award(demo) is demo


def test_verified_sources_and_expired_proof():
    award = practice_award(next(karnataka_awards()))
    profile = dict(name="Mira", category="SC", income=75000)
    values = dict(**profile, expires="2026-12-16")
    doc = dict(values=values, status="Available")
    state = dict(
        profile=profile,
        sources=dict.fromkeys(profile, "Income"),
        docs={"Income": doc},
        work={},
    )

    def fields():
        return {
            f["source"]: f for f in evaluate(award, state, date(2026, 12, 17))["fields"]
        }

    current = fields()
    assert current["income"]["value"] is None and current["income"]["blocked"]
    assert current["category"]["value"] == "SC"
    values["expires"] = "2027-12-16"
    current = fields()
    assert (
        current["income"]["value"] == 75000 and current["income"]["origin"] == "Income"
    )
    doc["status"] = "Verification required"
    assert fields()["name"]["value"] is None
    doc["status"] = "Available"
    values["income"] = 83000
    assert fields()["income"]["blocked"]
    assert fields()["income"]["value"] is None
