"""커밋된 배포 데이터만으로 돌 수 있는 무결성 검사(원자료 없이 CI 에서 실행)."""
import json
from pathlib import Path

from ua.common import parse_rank, norm_name

D = Path(__file__).resolve().parents[1] / "web" / "public" / "data"


def load(p):
    return json.loads((D / p).read_text(encoding="utf-8"))


def test_parse_rank_keeps_bands():
    r = parse_rank("101-150")
    assert r["lo"] == 101 and r["hi"] == 150 and r["band"]
    assert parse_rank("=12")["tied"] and parse_rank("12")["lo"] == 12


def test_norm_name():
    assert norm_name("The University of Tokyo") == norm_name("University of Tokyo")


def test_search_matches_files():
    ids = [s[0] for s in load("search.json")]
    assert len(ids) == len(set(ids))
    assert len(ids) == len(list((D / "univ").glob("*.json")))


def test_no_duplicate_in_table_and_bands_preserved():
    meta = load("meta.json")
    for ag in ("arwu", "cwur"):
        for ed in meta["agency_editions"][ag]:
            rows = load(f"rankings/{ag}/{ed}.json")
            assert len({r["id"] for r in rows}) == len(rows)
            for r in rows:
                pr = parse_rank(r["r"])
                assert (pr["lo"], pr["hi"]) == (r["lo"], r["hi"])


def test_no_own_ranking_in_leiden():
    for p in (D / "leiden").rglob("*.json"):
        for r in json.loads(p.read_text(encoding="utf-8"))[:5]:
            assert "r" not in r and "rank" not in r


def test_meta_counts_match():
    meta = load("meta.json")
    assert meta["counts"]["universities"] == len(load("search.json"))


def test_snu_and_tokyo_link_across_sources():
    snu = load("univ/r04h9pn542.json")
    assert snu["profile"]["ko"] == "서울대학교"
    assert {"arwu", "cwur"} <= set(snu["rankings"]) and snu["leiden"] and snu["kr"]
    tokyo = load("univ/r057zh3y96.json")
    assert {"arwu", "cwur"} <= set(tokyo["rankings"])
