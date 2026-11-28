"""THE World University Rankings 연도별 공개 JSON 수집(2011~).

순위 화면이 내려받는 JSON(https://www.timeshighereducation.com/json/ranking_tables/world_university_rankings/<연도>)을
연도별 1회씩 받는다. 2026-11-26 사용자가 취재 목적 수집을 지시. 요청 사이 3초.
실행(사용자): $env:PYTHONPATH="pipeline"; python -m ua.fetch_the
"""
import hashlib, json, time, urllib.request
from . import config

URL = "https://www.timeshighereducation.com/json/ranking_tables/world_university_rankings/{y}"


def main(years=range(2011, 2027)):
    out = config.RAW_SMALL / "the"
    out.mkdir(parents=True, exist_ok=True)
    mp = out / "manifest.json"
    man = json.loads(mp.read_text(encoding="utf-8")) if mp.exists() else {}
    for y in years:
        p = out / f"the_{y}.json"
        if p.exists():
            continue
        url = URL.format(y=y)
        req = urllib.request.Request(url, headers={"User-Agent": config.UA, "Accept-Encoding": "identity"})
        try:
            raw = urllib.request.urlopen(req, timeout=120).read()
            n = len(json.loads(raw).get("data", []))
        except Exception as e:  # 해당 연도 없음 등
            print(y, "실패", e)
            time.sleep(3)
            continue
        p.write_bytes(raw)
        man[p.name] = {"url": url, "edition": y, "rows": n, "sha256": hashlib.sha256(raw).hexdigest(), "collected_at": config.COLLECTED_AT}
        mp.write_text(json.dumps(man, ensure_ascii=False, indent=1), encoding="utf-8")
        print(y, n)
        time.sleep(3)


if __name__ == "__main__":
    main()
