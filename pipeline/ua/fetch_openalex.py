"""OpenAlex(CC0) 국내 대학 논문·피인용 지표 수집.

ROR 로 연결된 대학알리미 대학마다, 논문 출판 기간(4년)별로
전체 논문 수, 분야 정규화 피인용 상위 10%·1% 논문 수를 센다(works?filter=...&per_page=1 의 meta.count).
OpenAlex 의 citation_normalized_percentile 은 같은 분야·같은 해 논문 대비 백분위다.
요청 사이 0.25초, 이미 받은 값은 건너뛴다. 키 없이 동작(무료 한도 안).
"""
import json, time, urllib.parse, urllib.request
from . import config
from .common import read_json, write_json

WINDOWS = {"2021-2024": (2021, 2024), "2020-2023": (2020, 2023), "2018-2021": (2018, 2021), "2016-2019": (2016, 2019), "2011-2014": (2011, 2014)}
KINDS = {"all": "", "top10": ",citation_normalized_percentile.is_in_top_10_percent:true",
         "top1": ",citation_normalized_percentile.is_in_top_1_percent:true"}


def count(ror, y0, y1, extra):
    flt = f"institutions.ror:{ror},publication_year:{y0}-{y1},type:article|review{extra}"
    url = "https://api.openalex.org/works?per_page=1&select=id&filter=" + urllib.parse.quote(flt, safe=":,|")
    req = urllib.request.Request(url, headers={"User-Agent": config.UA})
    for i in range(4):
        try:
            return json.loads(urllib.request.urlopen(req, timeout=60).read())["meta"]["count"]
        except urllib.error.HTTPError as e:
            if e.code == 429:
                time.sleep(5 * (i + 1))
                continue
            raise
    raise RuntimeError("429 반복: " + ror)


def main():
    links = read_json(config.CLEAN / "links.json")
    rors = sorted({v["ror"] for v in links.values() if v["source"] == "academyinfo" and v["ror"]})
    out_p = config.RAW_SMALL / "openalex" / "kr_counts.json"
    out_p.parent.mkdir(parents=True, exist_ok=True)
    got = read_json(out_p) if out_p.exists() else {}
    import threading
    from concurrent.futures import ThreadPoolExecutor
    lock = threading.Lock()
    n = [0]

    def work(ror):
        rec = dict(got.get(ror, {}))
        for w, (y0, y1) in WINDOWS.items():
            for k, extra in KINDS.items():
                key = f"{w}|{k}"
                if key not in rec:
                    rec[key] = count(ror, y0, y1, extra)
                    n[0] += 1
                    time.sleep(0.2)
        with lock:
            got[ror] = rec
            write_json(out_p, got)

    with ThreadPoolExecutor(max_workers=4) as ex:   # 4개 동시 요청: OpenAlex 초당 10건 제한 안
        list(ex.map(work, rors))
    n = n[0]
    meta = {"collected_at": config.COLLECTED_AT, "windows": WINDOWS, "kinds": list(KINDS),
            "source": "https://api.openalex.org/works (CC0)", "institutions": len(got)}
    write_json(out_p.with_name("meta.json"), meta, compact=False)
    print("institutions", len(got), "new requests", n)


if __name__ == "__main__":
    main()
