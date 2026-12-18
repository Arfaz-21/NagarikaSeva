"""Build the student view from decrypted, request-scoped state."""

from datetime import datetime, timedelta, timezone

from scholar_autofill import practice_award
from scholar_review import document_conflicts
from scholar_rules import (
    DOCS,
    GROUPS,
    LIMITS,
    METADATA,
    destination,
    evaluate,
    expiry_details,
)


def submission_issue(a, today):
    if a["eligibility"] != "Potentially Eligible":
        return "Resolve eligibility and check the application window."
    if (
        not a["opens"]
        or not a["deadline"]
        or not a["opens"] <= today.isoformat() <= a["deadline"]
    ):
        return "The application window is not open."
    if a["missing"]:
        return "Review the outstanding documents before submitting."
    if (
        "draft" not in a["work"]
        or not a["fields"]
        or any(not f["valid"] or f["conflict"] for f in a["fields"])
    ):
        return "Save and validate the application first."
    return None


def student_snapshot(state, awards, revision, include_demo, *, today=None):
    today = today or datetime.now(timezone(timedelta(hours=5, minutes=30))).date()
    awards = [
        evaluate(practice_award(a), state, today)
        for a in awards
        if a.active and (include_demo or not a.demo)
    ]
    conflicts = document_conflicts(state["docs"])
    alerts = [
        item["label"] + " differs across documents. Review in Documents."
        for item in conflicts
    ]
    renewals = []
    for kind, d in state["docs"].items():
        d.pop("hash", None)
        if d["status"] != "Available":
            alerts.append(
                f"{kind} extraction complete. Verify the fields or enter missing details."
            )
        # Never turn an unreviewed OCR suggestion into a renewal alert.
        d["expiry"] = (
            expiry_details(kind, d["values"], today)
            if d["status"] == "Available"
            else {"status": "Verification required"}
        )
        d["validity"] = d["expiry"]["status"]
        if d["validity"] in ("Expired", "Expiring soon"):
            renewals.append(kind)
    renewals.sort(key=lambda kind: (state["docs"][kind]["expiry"]["expires"], kind))
    for a in awards:
        a["submission_issue"] = submission_issue(a, today)
        if a["id"] in state.get("submissions", {}):
            continue
        name = ("Demo - " if a["demo"] else "") + a["name"]
        if a["eligibility"] == "Potentially Eligible" and not a["work"]:
            alerts.append(f"Matching opportunity · {name}")
        if not a["work"] or a["eligibility"] == "Applications Closed":
            continue
        if a["deadline"] and a["deadline"] <= (today + timedelta(days=30)).isoformat():
            alerts.append(f"{name} closes {a['deadline']}")
        if a["missing"]:
            alerts.append(f"{name} needs attention for {a['missing']} documents")
        if a["ready"]:
            alerts.append(f"{name} is application ready")
        elif None in a["checks"] or any(not f["valid"] for f in a["fields"]):
            alerts.append(f"{name} needs profile or form review")
    return dict(
        **state,
        rev=revision,
        conflicts=conflicts,
        groups=GROUPS,
        kinds=DOCS,
        meta=METADATA,
        mapping={
            kind: {key: destination(kind, key) for key in fields.split()}
            for kind, fields in DOCS.items()
        },
        numbers=LIMITS,
        awards=awards,
        alerts=alerts,
        renewals=renewals,
        today=today,
    )
