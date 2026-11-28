import json, re, unicodedata, gzip
from pathlib import Path


def norm_name(s: str) -> str:
    """이름 대조용 정규화. 대조 키로만 쓰고 표시값은 원문을 쓴다."""
    s = unicodedata.normalize("NFKD", s or "")
    s = "".join(c for c in s if not unicodedata.combining(c)).lower()
    s = s.replace("&", " and ").replace("’", "'")
    s = re.sub(r"^the\s+", "", s)
    s = re.sub(r"[\.,'`\"()\-–—/:]", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def write_json(path: Path, obj, compact=True):
    path.parent.mkdir(parents=True, exist_ok=True)
    txt = json.dumps(obj, ensure_ascii=False, separators=(",", ":") if compact else None,
                     indent=None if compact else 1)
    path.write_text(txt, encoding="utf-8")


def read_json(path: Path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def to_num(v):
    if v is None:
        return None
    if isinstance(v, (int, float)):
        return v
    v = str(v).strip().replace(",", "")
    if v in ("", "-", "N/A", "n/a"):
        return None
    try:
        f = float(v)
        return int(f) if f.is_integer() and "." not in v else f
    except ValueError:
        return None


def parse_rank(s):
    """공식 표기 그대로 보존 + 정렬·집계용 하한/상한. 구간을 중간값으로 바꾸지 않는다."""
    if s is None:
        return None
    raw = str(s).strip().replace("–", "-").replace("—", "-")
    if raw in ("", "-"):
        return None
    tied = raw.startswith("=") or raw.startswith("T")
    core = raw.lstrip("=T").strip()
    m = re.fullmatch(r"(\d+)\s*-\s*(\d+)", core)
    if m:
        return {"raw": str(s).strip(), "lo": int(m.group(1)), "hi": int(m.group(2)), "band": True, "tied": tied}
    m = re.fullmatch(r"(\d+)\+?", core)
    if m:
        n = int(m.group(1))
        return {"raw": str(s).strip(), "lo": n, "hi": n if not core.endswith("+") else None, "band": core.endswith("+"), "tied": tied}
    return {"raw": str(s).strip(), "lo": None, "hi": None, "band": False, "tied": tied, "unparsed": True}
