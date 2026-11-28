"""이용 허락이 필요한 평가(중앙일보·THE·QS·U.S. News) 가져오기 — 허락 기록이 있을 때만 동작한다.

자동 수집기는 만들지 않는다. 허락받은 원자료 파일(CSV·XLSX·JSON)을 관리자가
data/inbox/<기관>/ 에 넣으면 표준 형식(data/clean/<기관>.json)으로 바꾼다.

허락 기록: consent/<기관>.json  (사용자가 회신 원문을 근거로 직접 만든다)
  {"agency": "the", "granted_by": "...", "date": "YYYY-MM-DD", "scope": "저장·공개 범위", "evidence": "회신 보관 위치"}

열 이름 지정: data/inbox/<기관>/columns.json
  {"edition": "Year", "name": "Institution", "country": "Country", "rank": "Rank", "score": "Overall"}

사용: PYTHONPATH=pipeline python -m ua.gated_import the
"""
import csv, json, sys
from pathlib import Path
from . import config
from .common import parse_rank, to_num, write_json

AGENCIES = {"joongang": "중앙일보 대학평가", "the": "THE World University Rankings",
            "qs": "QS World University Rankings", "usnews": "U.S. News Best Global Universities"}


def read_rows(p: Path):
    if p.suffix.lower() == ".csv":
        with p.open(encoding="utf-8-sig", newline="") as f:
            return list(csv.DictReader(f))
    if p.suffix.lower() == ".json":
        d = json.loads(p.read_text(encoding="utf-8"))
        return d if isinstance(d, list) else d.get("rows", [])
    if p.suffix.lower() in (".xlsx", ".xlsm"):
        import openpyxl
        ws = openpyxl.load_workbook(p, read_only=True).worksheets[0]
        ws.reset_dimensions()
        it = ws.iter_rows(values_only=True)
        head = [str(h).strip() if h is not None else "" for h in next(it)]
        return [dict(zip(head, r)) for r in it if r and any(v is not None for v in r)]
    raise ValueError(f"지원하지 않는 형식: {p.name}")


def main(agency: str):
    if agency not in AGENCIES:
        sys.exit(f"알 수 없는 기관: {agency} ({', '.join(AGENCIES)})")
    consent = config.CONSENT / f"{agency}.json"
    if not consent.exists():
        sys.exit(f"[차단] {AGENCIES[agency]}: 이용 허락 기록({consent})이 없어 가져오지 않는다. docs/PERMISSION_REQUESTS.md 참고.")
    inbox = config.DATA / "inbox" / agency
    cols = json.loads((inbox / "columns.json").read_text(encoding="utf-8"))
    out, bad = [], []
    for p in sorted(inbox.iterdir()):
        if p.name == "columns.json" or p.is_dir():
            continue
        for i, r in enumerate(read_rows(p)):
            rk = parse_rank(r.get(cols["rank"]))
            ed = to_num(r.get(cols["edition"]))
            if not rk or rk.get("unparsed") or not ed or not r.get(cols["name"]):
                bad.append({"file": p.name, "row": i + 2, "reason": "순위·판 연도·이름 해석 불가", "raw": {k: str(v) for k, v in r.items()}})
                continue
            out.append({"edition": int(ed), "name": str(r[cols["name"]]).strip(), "country": str(r.get(cols.get("country", ""), "") or "").strip(),
                        "rank": rk, "score": to_num(r.get(cols.get("score", ""))), "file": p.name})
    write_json(config.CLEAN / f"{agency}.json", {"agency": agency, "consent": json.loads(consent.read_text(encoding="utf-8")), "rows": out})
    write_json(config.DATA / "quarantine" / f"{agency}_rejected.json", bad, compact=False)
    print(f"{AGENCIES[agency]}: {len(out)}행 가져옴, {len(bad)}행 격리")
    print("다음 단계: identity.py 에 이 기관을 추가하고 build_release → validate → publish (MAINTENANCE.md 참고)")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "")
