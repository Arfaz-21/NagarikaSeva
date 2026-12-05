"""Pure deterministic 3-state JSON rule engine for citizen eligibility evaluation.

Design rules:
- Eligibility is ALWAYS decided by deterministic rules stored as JSON, never by an LLM.
- Missing profile/document fields yield 'MORE_INFO_NEEDED', never 'NOT_ELIGIBLE'.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Literal

SUPPORTED_LOGICAL_OPERATORS = {"AND", "OR", "NOT"}
SUPPORTED_LEAF_OPS = {
    "eq",
    "neq",
    "gt",
    "gte",
    "lt",
    "lte",
    "in",
    "not_in",
    "between",
    "contains",
    "exists",
}

EligibilityStatus = Literal["ELIGIBLE", "MORE_INFO_NEEDED", "NOT_ELIGIBLE"]
_Tri = Literal["TRUE", "FALSE", "UNKNOWN"]


class RuleValidationError(ValueError):
    """Raised when a JSON eligibility rule tree is invalid."""


@dataclass
class EvaluationResult:
    status: EligibilityStatus
    eligible: bool
    matched_conditions: list[dict[str, Any]] = field(default_factory=list)
    failed_conditions: list[dict[str, Any]] = field(default_factory=list)
    missing_fields: list[str] = field(default_factory=list)
    reasons: list[str] = field(default_factory=list)


def validate_rule_tree(node: dict[str, Any]) -> None:
    """Validate structure and operators of a JSON rule tree."""
    if not isinstance(node, dict):
        raise RuleValidationError("Rule node must be a JSON object.")

    if "operator" in node:
        op = str(node["operator"]).upper()
        if op not in SUPPORTED_LOGICAL_OPERATORS:
            raise RuleValidationError(f"Unsupported logical operator: {op}")
        conditions = node.get("conditions")
        if not isinstance(conditions, list) or not conditions:
            raise RuleValidationError(
                f"Logical group '{op}' must contain a non-empty 'conditions' list."
            )
        if op == "NOT" and len(conditions) != 1:
            raise RuleValidationError("'NOT' operator must contain exactly 1 child condition.")
        for child in conditions:
            validate_rule_tree(child)
        return

    if "field" in node and "op" in node:
        leaf_op = str(node["op"]).lower()
        if leaf_op not in SUPPORTED_LEAF_OPS:
            raise RuleValidationError(f"Unsupported condition operator: {leaf_op}")
        if leaf_op != "exists" and "value" not in node:
            raise RuleValidationError(f"Operator '{leaf_op}' requires a 'value'.")
        if leaf_op == "between":
            val = node.get("value")
            if not isinstance(val, list) or len(val) != 2:
                raise RuleValidationError("'between' requires a 2-element [min, max] list.")
        if leaf_op in {"in", "not_in"} and not isinstance(node.get("value"), list):
            raise RuleValidationError(f"'{leaf_op}' requires a list value.")
        return

    raise RuleValidationError(
        "Rule node must specify either 'operator' + 'conditions' or 'field' + 'op'."
    )


def _normalize(val: Any) -> Any:
    if isinstance(val, str):
        return val.strip().lower()
    return val


def _evaluate_leaf(
    node: dict[str, Any],
    facts: dict[str, Any],
) -> tuple[_Tri, dict[str, Any], str | None]:
    field_name = str(node["field"])
    op = str(node["op"]).lower()
    expected = node.get("value")
    label = node.get("label")
    actual = facts.get(field_name)

    if op == "exists":
        want_exists = bool(node.get("value", True))
        present = actual is not None and actual != ""
        passed = present if want_exists else not present
        if not present and want_exists:
            detail = {
                "field": field_name,
                "op": op,
                "expected": want_exists,
                "actual": None,
                "reason": label or f"Missing required field '{field_name}'",
            }
            return "UNKNOWN", detail, field_name
        detail = {
            "field": field_name,
            "op": op,
            "expected": want_exists,
            "actual": present,
            "reason": label or f"{field_name} {'is present' if present else 'is absent'}",
        }
        return ("TRUE" if passed else "FALSE"), detail, None

    if actual is None or actual == "":
        detail = {
            "field": field_name,
            "op": op,
            "expected": expected,
            "actual": None,
            "reason": label or f"More information needed: missing '{field_name}'",
        }
        return "UNKNOWN", detail, field_name

    passed = False
    try:
        if op == "eq":
            passed = _normalize(actual) == _normalize(expected)
        elif op == "neq":
            passed = _normalize(actual) != _normalize(expected)
        elif op == "gt":
            passed = actual > expected
        elif op == "gte":
            passed = actual >= expected
        elif op == "lt":
            passed = actual < expected
        elif op == "lte":
            passed = actual <= expected
        elif op == "between":
            low, high = expected[0], expected[1]
            passed = low <= actual <= high
        elif op == "in":
            normalized_expected = [_normalize(x) for x in expected]
            passed = _normalize(actual) in normalized_expected
        elif op == "not_in":
            normalized_expected = [_normalize(x) for x in expected]
            passed = _normalize(actual) not in normalized_expected
        elif op == "contains":
            if isinstance(actual, str):
                passed = _normalize(str(expected)) in _normalize(actual)
            elif isinstance(actual, list):
                passed = _normalize(expected) in [_normalize(x) for x in actual]
    except TypeError:
        passed = False

    reason_text = (
        f"{label} (actual: {actual})"
        if label
        else f"{field_name} ({actual}) {'matched' if passed else 'did not match'} {op} {expected}"
    )
    detail = {
        "field": field_name,
        "op": op,
        "expected": expected,
        "actual": actual,
        "reason": reason_text,
    }
    return ("TRUE" if passed else "FALSE"), detail, None


def _eval_node(
    node: dict[str, Any],
    facts: dict[str, Any],
) -> tuple[_Tri, list[dict[str, Any]], list[dict[str, Any]], list[str]]:
    if "operator" in node:
        op = str(node["operator"]).upper()
        children = node["conditions"]

        if op == "NOT":
            tri, matched, failed, missing = _eval_node(children[0], facts)
            if tri == "UNKNOWN":
                return "UNKNOWN", [], [], missing
            if tri == "FALSE":
                return "TRUE", failed or matched, [], []
            return "FALSE", [], matched or failed, []

        all_matched: list[dict[str, Any]] = []
        all_failed: list[dict[str, Any]] = []
        all_missing: list[str] = []
        child_tris: list[_Tri] = []

        for child in children:
            c_tri, c_matched, c_failed, c_missing = _eval_node(child, facts)
            child_tris.append(c_tri)
            all_matched.extend(c_matched)
            all_failed.extend(c_failed)
            all_missing.extend(c_missing)

        if op == "AND":
            if "FALSE" in child_tris:
                return "FALSE", all_matched, all_failed, all_missing
            if "UNKNOWN" in child_tris:
                return "UNKNOWN", all_matched, all_failed, all_missing
            return "TRUE", all_matched, [], []

        # OR
        if "TRUE" in child_tris:
            return "TRUE", all_matched, [], []
        if "UNKNOWN" in child_tris:
            return "UNKNOWN", all_matched, all_failed, all_missing
        return "FALSE", all_matched, all_failed, all_missing

    tri, detail, missing_field = _evaluate_leaf(node, facts)
    if tri == "TRUE":
        return "TRUE", [detail], [], []
    if tri == "FALSE":
        return "FALSE", [], [detail], []
    return "UNKNOWN", [], [], ([missing_field] if missing_field else [])


def evaluate_rules(rule_tree: dict[str, Any], facts: dict[str, Any]) -> EvaluationResult:
    """Deterministically evaluate a JSON rule tree against confirmed citizen facts."""
    validate_rule_tree(rule_tree)
    tri, matched, failed, missing = _eval_node(rule_tree, facts)
    dedup_missing = sorted(set(missing))

    if tri == "TRUE":
        status_val: EligibilityStatus = "ELIGIBLE"
        reasons = [c["reason"] for c in matched] or ["All eligibility rules matched."]
    elif tri == "FALSE":
        status_val = "NOT_ELIGIBLE"
        reasons = [c["reason"] for c in failed] or ["One or more eligibility rules were not met."]
    else:
        status_val = "MORE_INFO_NEEDED"
        reasons = [
            f"More information needed: missing confirmed field '{f}'."
            for f in dedup_missing
        ]

    return EvaluationResult(
        status=status_val,
        eligible=(status_val == "ELIGIBLE"),
        matched_conditions=matched,
        failed_conditions=failed,
        missing_fields=dedup_missing,
        reasons=reasons,
    )
