"""위키데이터(CC0) 한국어 이름 수집. ROR 이 준 위키데이터 ID 만 조회한다(이름으로 찾지 않음).
wbgetentities 50개씩, 요청 사이 1.5초."""
import json, time, urllib.parse, urllib.request
from . import config
from .common import read_json, write_json


def main():
    links = read_json(config.CLEAN / "links.json")
    ror = {o["ror"]: o for o in read_json(config.CLEAN / "ror.json")}
    want = {ror[v["ror"]]["wikidata"] for v in links.values()
            if v["ror"] and v["ror"] in ror and ror[v["ror"]].get("wikidata")}
    # 한국 교육기관 전체(대학알리미 교명을 위키데이터 한국어 이름으로도 대조하기 위해)
    want |= {o["wikidata"] for o in ror.values() if o["country"] == "KR" and "education" in o["types"] and o.get("wikidata")}
    want = sorted(want)
    out_p = config.RAW_SMALL / "wikidata" / "labels.json"
    out_p.parent.mkdir(parents=True, exist_ok=True)
    got = read_json(out_p) if out_p.exists() else {}
    todo = [q for q in want if q not in got]
    print("wikidata ids", len(want), "todo", len(todo))
    for i in range(0, len(todo), 50):
        ids = "|".join(todo[i:i + 50])
        url = ("https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=labels|aliases|sitelinks"
               "&languages=ko|en&sitefilter=kowiki&ids=" + urllib.parse.quote(ids))
        d = json.loads(urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": config.UA}), timeout=60).read())
        for q, e in d.get("entities", {}).items():
            got[q] = {"ko": e.get("labels", {}).get("ko", {}).get("value"),
                      "ko_aliases": [a["value"] for a in e.get("aliases", {}).get("ko", [])][:8],
                      "kowiki": e.get("sitelinks", {}).get("kowiki", {}).get("title")}
        write_json(out_p, got)
        time.sleep(1.5)
    print("done", len(got), "with ko", sum(1 for v in got.values() if v["ko"]))


if __name__ == "__main__":
    main()
