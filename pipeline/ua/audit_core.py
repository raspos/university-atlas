"""Reusable databrew quality records. No dependency on the index generator."""
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from pathlib import Path
import json
import math


@dataclass(frozen=True)
class AuditRecord:
    check: str
    status: str
    target: str
    field: str
    expected: object
    actual: object
    difference: float | None
    evidence: list[str]
    reason: str
    severity: str
    executed_at: str
    model_version: str


class Audit:
    def __init__(self, version, executed_at=None):
        self.version = version
        self.executed_at = executed_at or datetime.now(timezone.utc).isoformat()
        self.records = []

    def add(self, check, passed, *, target="dataset", field="", expected=None,
            actual=None, evidence=(), reason="", warning=False, severity="error"):
        difference = None
        if isinstance(expected, (int, float)) and isinstance(actual, (int, float)):
            if math.isfinite(expected) and math.isfinite(actual):
                difference = float(actual - expected)
        record = AuditRecord(check, "PASS" if passed else "WARNING" if warning else "FAIL",
                             str(target), field, expected, actual, difference, list(evidence),
                             reason, "info" if passed else "warning" if warning else severity,
                             self.executed_at, self.version)
        self.records.append(record)
        return record

    def equal(self, check, expected, actual, **kwargs):
        return self.add(check, expected == actual, expected=expected, actual=actual, **kwargs)

    def close(self, check, expected, actual, tolerance=1e-9, **kwargs):
        ok = expected is not None and actual is not None and math.isfinite(actual) and abs(expected - actual) <= tolerance
        return self.add(check, ok, expected=expected, actual=actual, **kwargs)

    def result(self):
        counts = {status: sum(r.status == status for r in self.records) for status in ["PASS", "WARNING", "FAIL"]}
        return {"model_version": self.version, "executed_at": self.executed_at,
                "status": "FAIL" if counts["FAIL"] else "WARNING" if counts["WARNING"] else "PASS",
                "counts": counts, "records": [asdict(record) for record in self.records]}

    def save(self, path):
        path = Path(path)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(self.result(), ensure_ascii=False, allow_nan=False, indent=2), encoding="utf-8")

    def require_pass(self):
        failures = [r for r in self.records if r.status == "FAIL"]
        if failures:
            raise RuntimeError(f"ATLAS AUDIT: {len(failures)} FAIL; preserve the last verified release")
