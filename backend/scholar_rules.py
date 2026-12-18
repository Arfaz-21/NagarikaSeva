import re
from calendar import monthrange
from datetime import date, timedelta
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, HttpUrl, model_validator

GROUPS = {
    "Personal": "name dob gender address state pin identity",
    "Contact": "email phone",
    "Family": "parent income",
    "Current studies": "level qualification course year branch_name semester sgpa percentage cgpa registration board exam_year total obtained result",
    "Institution": "institution",
    "Category": "category",
    "Bank": "holder bank branch account ifsc",
}
DOCS = {
    "Identity": "name dob gender address state pin identity",
    "Income": "name parent income category",
    "Category": "name category",
    "SSLC": "name dob registration institution board exam_year total obtained percentage result",
    "PUC or diploma": "name registration institution board exam_year total obtained percentage cgpa stream result",
    "Previous year": "name registration institution board exam_year total obtained percentage cgpa qualification course branch_name semester sgpa result",
    "Bonafide": "name institution course year",
    "Admission receipt": "name institution course",
    "Fee receipt": "name institution",
    "Bank passbook": "holder bank branch account ifsc",
    "Other": "name",
}
DOCS.update(
    {
        "Passport": "name dob gender address",
        "EWS": "name parent income category",
        "Non-creamy layer": "name parent category",
        "Bonafide": "name institution course branch_name year registration academic_year",
        "Admission receipt": "name institution registration course academic_year",
        "Fee receipt": "name institution registration course academic_year",
    }
)
GROUPS["Current studies"] += " academic_year"
META = "certificate authority issued expires"
METADATA = {k: META for k in ("Income", "Category", "Non-creamy layer", "EWS", "Other")}
METADATA.update(
    {
        "Passport": "issued expires",
        "Bonafide": "issued expires",
        "Admission receipt": "receipt amount_paid payment_date payment_status",
        "Fee receipt": "receipt amount_paid payment_date payment_status",
    }
)
EXTRA = set(" ".join(METADATA.values()).split()) | {"stream"}


def doc_keys(kind):
    return (DOCS[kind] + " " + METADATA.get(kind, "")).split()


def destination(kind, key):
    prefix = {"SSLC": "sslc", "PUC or diploma": "puc"}.get(kind)
    if prefix and key in DOCS[kind].split() and key not in ("name", "dob"):
        return prefix + "_" + key
    return key


for level in ("SSLC", "PUC or diploma"):
    GROUPS[level] = " ".join(
        destination(level, k) for k in DOCS[level].split() if k not in ("name", "dob")
    )


def migrate(state):
    # Move only values with known school provenance. Keep manual edits intact.
    for kind, doc in state["docs"].items():
        doc["values"] = {k: doc["values"].get(k) for k in doc_keys(kind)}
        if kind not in ("SSLC", "PUC or diploma"):
            continue
        for key, value in doc["values"].items():
            target = destination(kind, key)
            if key == target:
                continue
            if state["sources"].get(key) == kind:
                state["profile"].pop(key, None)
                state["sources"].pop(key, None)
            if (
                doc["status"] == "Available"
                and target not in state["profile"]
                and value is not None
                and not state.get("schema")
            ):
                state["profile"][target] = value
                state["sources"][target] = kind
        for legacy in ("qualification", "cgpa"):
            if state["sources"].get(legacy) == kind:
                state["sources"].pop(legacy, None)
                state["profile"].pop(legacy, None)
    state["schema"] = 2
    return state


def sc_st(category):
    code = re.sub(r"[\s./_-]", "", (category or "").upper())
    return code in {
        "SC",
        "ST",
        "SCST",
        "SCHEDULEDCASTE",
        "SCHEDULEDTRIBE",
        "SCHEDULEDCASTES",
        "SCHEDULEDTRIBES",
    }


def combined_expiry(values):
    """Last inclusive day before the fifth anniversary, unless printed dates override."""
    if (
        not values.get("category")
        or sc_st(values["category"])
        or not values.get("issued")
    ):
        return None
    issued = date.fromisoformat(values["issued"])
    try:
        anniversary = issued.replace(year=issued.year + 5)
    except ValueError:  # 29 February
        anniversary = date(issued.year + 5, 3, 1)
    return (anniversary - timedelta(days=1)).isoformat()


def reminder_date(expiry):
    """One calendar month before the last valid day, clamped at month end."""
    year = expiry.year - (expiry.month == 1)
    month = expiry.month - 1 or 12
    if year < 1:
        return date.min
    return date(year, month, min(expiry.day, monthrange(year, month)[1]))


def expiry_details(kind, values, today):
    """Interpret dates for the requested proof, which may share a combined file."""
    if "expires" not in doc_keys(kind):
        return {"status": "No expiry applicable"}
    permanent = kind in ("Income", "Category") and sc_st(values.get("category"))
    if permanent and kind == "Category":
        return {"status": "Caste valid until cancelled", "permanent_caste": True}
    if not values.get("expires"):
        return {
            "status": "Caste valid until cancelled · Check income validity separately"
            if permanent
            else "Validity unconfirmed",
            "permanent_caste": permanent,
        }
    expiry = date.fromisoformat(values["expires"])
    reminder = reminder_date(expiry)
    return {
        "status": "Expired"
        if expiry < today
        else "Expiring soon"
        if reminder <= today
        else "Valid",
        "expires": expiry.isoformat(),
        "remind_on": reminder.isoformat(),
        "days_left": (expiry - today).days,
        "permanent_caste": permanent,
    }


def validity(kind, values, today):
    return expiry_details(kind, values, today)["status"]


KEYS = set(" ".join(GROUPS.values()).split())
LIMITS = dict(
    income=10**10,
    amount_paid=10**10,
    semester=20,
    sgpa=10,
    percentage=100,
    cgpa=10,
    year=15,
    exam_year=2200,
    total=100000,
    obtained=100000,
    age=130,
)
MASK = {"identity", "account"}


for level in ("SSLC", "PUC or diploma"):
    for k in DOCS[level].split():
        if k in LIMITS:
            LIMITS[destination(level, k)] = LIMITS[k]


STUDY_LEVELS = ("School", "PUC", "Diploma", "UG", "PG", "Research")


def clean(key, value):
    v = str(value).strip()
    if not v:
        return None
    if len(v) > 200 or key not in KEYS | EXTRA:
        raise ValueError(key)
    if key == "level" and v not in STUDY_LEVELS:
        raise ValueError(key)
    if key == "pin" and not re.fullmatch(r"[1-9]\d{5}", v):
        raise ValueError(key)
    if key in LIMITS:
        if key == "year" and v.isdigit() and int(v) == 0:
            raise ValueError(key)
        if not re.fullmatch(r"\d+(\.\d{1,2})?", v) or not 0 <= float(v) <= LIMITS[key]:
            raise ValueError(key)
        if key in ("year", "exam_year") and not v.isdigit():
            raise ValueError(key)
        return float(v)
    if key in MASK:
        digits = re.sub(r"[\sXx*-]", "", v)
        if not re.fullmatch(r"\d{4,20}", digits):
            raise ValueError(key)
        return "****" + digits[-4:]
    if key == "certificate" and re.fullmatch(
        r"RD[ -]?(?:[0-9][ -]?){9,16}[0-9]", v, re.I
    ):
        return re.sub(r"[ -]", "", v.upper())
    if re.search(r"(?:\d[ -]?){12}", v):
        raise ValueError(key)
    if key in ("dob", "issued", "expires", "payment_date"):
        parsed = date.fromisoformat(v)
        if key != "expires" and parsed > date.today():
            raise ValueError(key)
        return parsed.isoformat()
    if key == "ifsc" and not re.fullmatch("[A-Z]{4}0[A-Z0-9]{6}", v.upper()):
        raise ValueError(key)
    if key == "email" and not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", v):
        raise ValueError(key)
    if key == "phone" and not re.fullmatch(r"\d{10}", v):
        raise ValueError(key)
    return v.upper() if key == "ifsc" else v


class Schema(BaseModel):
    model_config = ConfigDict(
        extra="forbid", str_strip_whitespace=True, str_min_length=1
    )


def category_code(value):
    key = (
        re.sub(r"[\s.-]", "", str(value).upper())
        .removeprefix("CATEGORY")
        .removeprefix("CAT")
    )
    return {
        "1": "I",
        "2A": "IIA",
        "2B": "IIB",
        "3A": "IIIA",
        "3B": "IIIB",
        "SCHEDULEDCASTE": "SC",
        "SCHEDULEDTRIBE": "ST",
    }.get(key, key)


class Rule(Schema):
    field: str
    op: Literal["min", "max", "in"]
    values: list[str] = Field(min_length=1)

    @model_validator(mode="after")
    def check(self):
        if self.field not in KEYS | {"age"}:
            raise ValueError("Unknown rule")
        if self.op != "in" and (self.field not in LIMITS or len(self.values) != 1):
            raise ValueError("Numeric rule required")
        if self.field in LIMITS and any(
            not re.fullmatch(r"\d+(\.\d+)?", v) for v in self.values
        ):
            raise ValueError("Invalid threshold")
        return self

    def matches(self, profile):
        value = profile.get(self.field)
        if value is None:
            return None
        if self.op == "in":
            if self.field in LIMITS:
                return float(value) in map(float, self.values)
            if self.field == "category":
                return category_code(value) in {category_code(x) for x in self.values}
            return value.casefold() in [x.casefold() for x in self.values]
        limit = float(self.values[0])
        return value >= limit if self.op == "min" else value <= limit


class Requirement(Schema):
    kind: str
    when: Rule | None = None
    bank: str | None = None
    issued_since: date | None = None
    require_expiry: bool = False


class Input(Schema):
    key: str = Field(pattern=r"^[a-z][a-z0-9_]{0,50}$")
    source: str | None = None
    type: Literal["text", "number", "date", "select", "radio", "checkbox"] = "text"
    options: list[str] = []
    required: bool = True
    when: Rule | None = None


class Award(Schema):
    id: str = Field(pattern=r"^[a-z][a-z0-9_-]{0,40}$")
    name: str
    provider: str
    sector: Literal["Government", "Private", "Institutional", "NGO"]
    description: str
    amount: int = Field(ge=0)
    opens: date | None
    deadline: date | None
    jurisdiction: Literal["National", "Karnataka"] = "National"
    levels: list[str] = []
    institute_deadline: date | None = None
    correction_deadline: date | None = None
    category_income_limits: dict[str, int] = {}
    guidance: bool = False
    overlap: str | None = None
    portal: HttpUrl
    source: HttpUrl
    verified: date | None = None
    instructions: str
    rules: list[Rule]
    documents: list[Requirement]
    form: list[Input]
    active: bool = True
    demo: bool = True
    cycle: str | None = None
    amount_note: str = "per year"
    questions: dict[str, str] = {}
    faq: HttpUrl | None = None

    @model_validator(mode="after")
    def check(self):
        if self.guidance:
            if self.deadline or self.opens or self.demo:
                raise ValueError("Guidance entries have no confirmed window")
        elif not self.opens or not self.deadline or self.opens > self.deadline:
            raise ValueError("Check application window")
        if any(u.scheme != "https" or u.username for u in (self.portal, self.source)):
            raise ValueError("Check dates and HTTPS links")
        if self.faq and (self.faq.scheme != "https" or self.faq.username):
            raise ValueError("Invalid FAQ URL")
        if not self.demo and not (self.rules or self.questions):
            raise ValueError("At least one eligibility condition required")
        if not self.demo and (not self.verified or self.verified > date.today()):
            raise ValueError("Verification date required")
        if len({f.key for f in self.form}) != len(self.form):
            raise ValueError("Duplicate field")
        for f in self.form:
            if (
                f.source
                and f.source not in KEYS
                or f.type in ("radio", "select")
                and not f.options
            ):
                raise ValueError("Check mapping and choices")
        if any(
            d.kind not in DOCS or d.bank and d.kind != "Bank passbook"
            for d in self.documents
        ):
            raise ValueError("Unknown document")
        return self


def demos():
    today = date.today()
    for i, sector in enumerate(["Government", "Private", "Institutional", "NGO"]):
        portal = (
            "https://ssp.postmatric.karnataka.gov.in/"
            if not i
            else "https://scholarships.gov.in/"
        )
        rules = [Rule(field="percentage", op="min", values=[str(60 + i * 5)])]
        docs = [Requirement(kind="Previous year")]
        form = [
            Input(key="applicant_name", source="name"),
            Input(key="birth_date", source="dob", type="date"),
        ]
        if i == 0:
            rules += [
                Rule(field="income", op="max", values=["250000"]),
                Rule(field="state", op="in", values=["Karnataka"]),
            ]
            docs += [
                Requirement(kind="Income"),
                Requirement(
                    kind="Category",
                    when=Rule(field="category", op="in", values=["SC", "ST"]),
                ),
            ]
            form += [
                Input(key="annual_income", source="income", type="number"),
                Input(
                    key="category",
                    source="category",
                    type="select",
                    options=["General", "SC", "ST", "OBC", "Other"],
                ),
            ]
        elif i == 1:
            docs += [Requirement(kind="Bank passbook", bank="Example Bank")]
            form += [
                Input(key="bank_ifsc", source="ifsc"),
                Input(key="residence", type="radio", options=["Hostel", "Home"]),
            ]
        else:
            form += [Input(key="institution_name", source="institution")]
        form.append(Input(key="reviewed", type="checkbox"))
        yield Award(
            id=f"demo-{i}",
            name=[
                "State study grant",
                "Merit bursary",
                "Campus award",
                "Learning fund",
            ][i],
            sector=sector,
            provider=f"Example {sector} Fund",
            amount=10000 + i * 5000,
            opens=today - timedelta(days=30),
            deadline=today + timedelta(days=[12, 24, 60, -1][i]),
            description="Fictional study support for a year of education.",
            portal=portal,
            source=portal,
            instructions="Review your details. Portal links are for exploration only. These examples have no official application.",
            rules=rules,
            documents=docs,
            form=form,
        )


def validate_input(f, v):
    if f.type == "checkbox":
        return (v is None and not f.required) or (
            isinstance(v, bool) and (v or not f.required)
        )
    if v is None or (isinstance(v, str) and not v.strip()):
        return not f.required
    if isinstance(v, bool):
        return False
    try:
        if f.type == "date":
            date.fromisoformat(str(v))
        if f.type == "number" and not re.fullmatch(r"\d+(\.\d+)?", str(v)):
            return False
        if f.source:
            clean(f.source, v)
        return f.type not in ("radio", "select") or v in f.options
    except ValueError:
        return False


def category_limit(a, profile):
    category = category_code(profile.get("category", ""))
    return next(
        (
            v
            for k, v in a.category_income_limits.items()
            if category_code(k) == category
        ),
        None,
    )


def applicable_rules(a, profile):
    rules = list(a.rules)
    if a.category_income_limits:
        limit = category_limit(a, profile)
        if limit is None:
            # The largest ceiling can rule someone out, but cannot confirm a match.
            limit = max(a.category_income_limits.values())
        rules.append(Rule(field="income", op="max", values=[str(limit)]))
    # CSSS Fresh already asks about the undergraduate degree. Count it once.
    if a.levels and "degree" not in a.questions:
        rules.append(Rule(field="level", op="in", values=a.levels))
    return rules


def profile_answers(a, profile):
    """Only derive an answer when the confirmed field resolves the whole question."""
    derived = {}
    gender = str(profile.get("gender", "")).strip().casefold()
    if "girl" in a.questions and gender in (
        "female",
        "girl",
        "woman",
        "f",
        "male",
        "boy",
        "man",
        "m",
    ):
        derived["girl"] = ("gender", gender in ("female", "girl", "woman", "f"))
    if "degree" in a.questions and profile.get("level") in STUDY_LEVELS:
        derived["degree"] = ("level", profile["level"] == "UG")
    return derived


def form_fields(award, state, profile, draft, today):
    """Use only confirmed sources. Keep each student's overrides separate."""
    fields = []
    for f in award.form:
        active = f.when.matches(profile) if f.when else True
        if active is False:
            continue
        source = f.source
        suggested = profile.get(source)
        origin = state.get("sources", {}).get(source)
        blocked = None
        if origin in DOCS:
            doc = state["docs"].get(origin)
            proof = (
                "Category" if source == "category" and origin == "Income" else origin
            )
            if not doc or doc["status"] != "Available":
                blocked = "Review the source document first."
            elif validity(proof, doc["values"], today) == "Expired":
                blocked = "The source document has expired."
            elif not any(
                destination(origin, k) == source and v == suggested
                for k, v in doc["values"].items()
            ):
                blocked = "The reviewed document and profile differ."
        if blocked or active is None:
            suggested = None
        if source in MASK and suggested:
            suggested = clean(source, suggested)
        manual = f.key in draft
        value = draft.get(f.key, suggested)
        valid = validate_input(f, value)
        conflict = manual and suggested is not None and value != suggested
        if (
            conflict
            and source in LIMITS
            and valid
            and value is not None
            and str(value).strip()
        ):
            conflict = float(value) != suggested
        fields.append(
            dict(
                **f.model_dump(),
                value=value,
                manual=manual,
                suggested=suggested,
                origin=origin,
                blocked=blocked,
                conflict=conflict,
                valid=active is True
                and valid
                and not (f.required and source and suggested is None)
                and not (blocked and manual and value not in (None, "")),
                unresolved=active is None,
            )
        )
    return fields


def evaluate(a, state, today):
    a = a.model_copy(update={"rules": applicable_rules(a, state["profile"])})
    p = dict(state["profile"])
    if p.get("dob"):
        birth = date.fromisoformat(p["dob"])
        p["age"] = (
            today.year
            - birth.year
            - ((today.month, today.day) < (birth.month, birth.day))
        )
    work = state["work"].get(a.id, {})
    checks = [r.matches(p) for r in a.rules]
    pending_category = bool(a.category_income_limits) and category_limit(a, p) is None
    if pending_category:
        for i, rule in enumerate(a.rules):
            if rule.field == "income" and checks[i] is True:
                checks[i] = None
    # Answers are scoped to this cycle and exact prompt. Edited prompts need confirmation.
    answers = work.get("answers", {})
    responses = {key: answers.get(prompt) for key, prompt in a.questions.items()}
    derived = profile_answers(a, p)
    for key, (_, result) in derived.items():
        responses[key] = result
    checks.extend(responses.values())
    eligibility = (
        "Applications Closed"
        if a.deadline and today > a.deadline
        else (
            "Not Eligible"
            if False in checks
            else "Eligibility Uncertain"
            if None in checks
            else "Check current notice"
            if a.guidance
            else "Potentially Eligible"
        )
    )
    checklist = []
    for req in a.documents:
        doc = state["docs"].get(req.kind)
        source_kind = req.kind
        combined = state["docs"].get("Income")
        if req.kind == "Category" and combined and combined["values"].get("category"):
            if not doc or (
                combined["status"] == "Available"
                and (
                    doc["status"] != "Available"
                    or validity("Category", doc["values"], today) == "Expired"
                )
            ):
                doc = combined
                source_kind = "Income"
        applies = req.when.matches(p) if req.when else True
        status = "Missing"
        if applies is False:
            status = "Not applicable"
        elif applies is None:
            status = "Verification required"
        elif doc:
            v = doc["values"]
            if doc["status"] != "Available":
                status = doc["status"]
            elif req.kind == "Income" and v.get("income") is None:
                status = "Verification required"
            elif req.kind == "Category" and not v.get("category"):
                status = "Verification required"
            elif validity(req.kind, v, today) == "Expired":
                status = "Expired"
            elif (
                req.issued_since
                and v.get("issued")
                and v["issued"] < req.issued_since.isoformat()
            ):
                status = "Updated certificate required"
            elif (req.require_expiry and not v.get("expires")) or (
                req.issued_since and not v.get("issued")
            ):
                status = "Verification required"
            elif req.bank and (v.get("bank") or "").casefold() != req.bank.casefold():
                status = "Invalid"
            else:
                status = "Available"
        checklist.append(dict(status=status, applies=applies, source_kind=source_kind))
    required = [d for d in checklist if d["applies"] is not False]
    count = sum(d["status"] == "Available" for d in required)
    fields = form_fields(a, state, p, work.get("draft", {}), today)
    ready = (
        a.demo
        and eligibility == "Potentially Eligible"
        and a.opens
        and today >= a.opens
        and count == len(required)
        and all(f["valid"] and not f["conflict"] for f in fields)
    )
    return dict(
        **a.model_dump(mode="json"),
        checks=checks,
        responses=responses,
        gender_from_profile="girl" in derived,
        answer_fields={key: field for key, (field, _) in derived.items()},
        pending_category=pending_category,
        age=p.get("age") if any(r.field == "age" for r in a.rules) else None,
        eligibility=eligibility,
        checklist=checklist,
        readiness=int(100 * count / len(required)) if required else 100,
        missing=len(required) - count,
        fields=fields,
        ready=ready,
        work=work,
    )
