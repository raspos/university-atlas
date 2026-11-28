"""QS World University Rankings 연도별 공개 결과 수집.

연도별 순위 화면(https://www.topuniversities.com/world-university-rankings/<연도>)의 설정에서 순위 노드 ID를 읽고,
화면이 쓰는 목록 요청(/rankings/endpoint?nid=..&page=..)을 페이지마다 받는다.
2026-11-26 사용자가 취재 목적 수집을 지시. 요청 사이 3초. 봇 차단 화면이 오면 그 연도는 건너뛴다(우회하지 않음).
실행(사용자): $env:PYTHONPATH="pipeline"; python -m ua.fetch_qs
"""
import hashlib, json, re, time, urllib.request
from . import config

BASE = "https://www.topuniversities.com"
PER_PAGE = 100


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": config.UA})
    return urllib.request.urlopen(req, timeout=120).read()


def nid_for(year):
    path = "/world-university-rankings" if year is None else f"/world-university-rankings/{year}"
    t = get(BASE + path).decode("utf-8", "ignore")
    m = re.search(r'"qs_rankings_rest_api"\s*:\s*\{\s*"nid"\s*:\s*"(\d+)"', t)
    return m.group(1) if m else None


def main(years=range(2012, 2027), delay=12):
    """페이지 단위로 저장해 이어받는다. 403(요청 제한)이 오면 그 연도는 멈추고 다음 실행 때 이어서 받는다.
    모든 페이지를 받은 연도만 qs_<연도>.json 으로 완성한다(불완전한 연도는 쓰지 않음)."""
    out = config.RAW_SMALL / "qs"
    pages = out / "pages"
    pages.mkdir(parents=True, exist_ok=True)
    mp = out / "manifest.json"
    man = json.loads(mp.read_text(encoding="utf-8")) if mp.exists() else {}
    nids = json.loads((out / "nids.json").read_text(encoding="utf-8")) if (out / "nids.json").exists() else {}
    for y in years:
        if (out / f"qs_{y}.json").exists():
            continue
        if str(y) not in nids:
            try:
                nids[str(y)] = nid_for(y)
            except Exception as e:
                print(y, "화면 접근 실패", e)
                time.sleep(delay)
                continue
            (out / "nids.json").write_text(json.dumps(nids, indent=1), encoding="utf-8")
            time.sleep(delay)
        nid = nids[str(y)]
        if not nid:
            print(y, "순위 노드 ID 없음")
            continue
        page, total, blocked = 0, None, False
        while True:
            pp = pages / f"{y}_{page}.json"
            if pp.exists():
                d = json.loads(pp.read_text(encoding="utf-8"))
            else:
                url = f"{BASE}/rankings/endpoint?nid={nid}&page={page}&items_per_page={PER_PAGE}&tab=indicators"
                try:
                    raw = get(url)
                except Exception as e:
                    print(y, "목록 멈춤", page, e)
                    blocked = True
                    time.sleep(delay)
                    break
                pp.write_bytes(raw)
                d = json.loads(raw)
                time.sleep(delay)
            total = d.get("total_record", total)
            n = len(d.get("score_nodes") or [])
            if n == 0 or (page + 1) * PER_PAGE >= int(total or 0):
                break
            page += 1
        if blocked or total is None:
            continue
        rows = []
        for i in range(page + 1):
            rows += json.loads((pages / f"{y}_{i}.json").read_text(encoding="utf-8")).get("score_nodes") or []
        if len(rows) != int(total):
            print(y, "행 수 불일치", len(rows), total)
            continue
        raw = json.dumps({"edition": y, "nid": nid, "total_record": total, "score_nodes": rows}, ensure_ascii=False).encode("utf-8")
        (out / f"qs_{y}.json").write_bytes(raw)
        man[f"qs_{y}.json"] = {"edition": y, "nid": nid, "rows": len(rows), "sha256": hashlib.sha256(raw).hexdigest(),
                               "collected_at": config.COLLECTED_AT, "source": f"{BASE}/world-university-rankings/{y}"}
        mp.write_text(json.dumps(man, ensure_ascii=False, indent=1), encoding="utf-8")
        print(y, "완료", len(rows))


if __name__ == "__main__":
    main()
