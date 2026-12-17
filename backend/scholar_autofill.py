"""Build private preparation forms without changing the published catalogue."""

from scholar_rules import LIMITS, STUDY_LEVELS, Input

# These are optional preparation aids, not provider requirements.
PERSONAL = "dob gender parent email phone address state pin identity"
STUDIES = "institution level course year academic_year branch_name registration"
PAYMENT = "holder bank ifsc account"


def practice_award(award):
    if (
        award.demo
        or not award.form
        or not award.id.startswith(
            ("ka-", "csss-", "pragati-", "saksham-", "swanath-", "depwd-")
        )
    ):
        return award
    fields = list(award.form)
    keys = {f.key for f in fields}
    sources = {f.source for f in fields}
    extra = [PERSONAL, STUDIES]
    kinds = {doc.kind for doc in award.documents}
    if "Income" in kinds:
        extra.append("income")
    if award.jurisdiction == "Karnataka" or "Category" in kinds:
        extra.append("category")
    if award.id == "csss-2026-fresh":
        extra.append(
            "puc_board puc_exam_year puc_registration puc_total puc_obtained puc_percentage"
        )
    else:
        extra.append("percentage total obtained cgpa result")
    extra.extend(
        ["sslc_registration sslc_total sslc_obtained sslc_percentage", PAYMENT]
    )
    for source in " ".join(extra).split():
        key = {
            "income": "annual_income",
            "institution": "institution_name",
            "dob": "birth_date",
        }.get(source, source)
        if key in keys or source in sources:
            continue
        kind = "number" if source in LIMITS else "date" if source == "dob" else "text"
        fields.append(
            Input(
                key=key,
                source=source,
                type="select" if source == "level" else kind,
                options=list(STUDY_LEVELS) if source == "level" else [],
                required=False,
            )
        )
    return award.model_copy(update={"form": fields})
