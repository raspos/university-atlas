"""ShanghaiRanking ARWU(2003~)·GRAS(2017~) 공개 API 수집.

사이트가 화면 표시에 쓰는 공개 JSON(api/pub/v1)을 연도·학문별 1회씩 받는다.
2026-11-25 사용자가 취재 목적 수집을 지시(약관 페이지 없음, 'All Rights Reserved' 표기).
요청 사이 2초. 이미 받은 파일은 건너뛴다.
"""
import json, time, urllib.request, hashlib, sys
from . import config

API = "https://www.shanghairanking.com/api/pub/v1"


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": config.UA})
    for i in range(3):
        try:
            return urllib.request.urlopen(req, timeout=90).read()
        except Exception as e:  # 네트워크 오류만 재시도
            print("retry", url, e, file=sys.stderr)
            time.sleep(10 * (i + 1))
    raise RuntimeError(url)


def save(path, raw, manifest, meta):
    path.write_bytes(raw)
    manifest[path.name] = {**meta, "sha256": hashlib.sha256(raw).hexdigest(), "collected_at": config.COLLECTED_AT}


def main():
    out = config.RAW_SMALL / "arwu"
    (out / "gras").mkdir(parents=True, exist_ok=True)
    mpath = out / "manifest.json"
    manifest = json.loads(mpath.read_text(encoding="utf-8")) if mpath.exists() else {}
    for yr in range(2003, 2027):
        p = out / f"arwu_{yr}.json"
        if not p.exists():
            url = f"{API}/arwu/rank?version={yr}"
            save(p, get(url), manifest, {"url": url, "edition": yr})
            print(p.name)
            time.sleep(2)
    subj = json.loads(get(f"{API}/gras/rank?version=2026&subj_code=AS0101"))["data"]["subjCategory"]
    (out / "gras_subjects.json").write_text(json.dumps(subj, ensure_ascii=False, indent=1), encoding="utf-8")
    for cat in subj:
        for s in cat["detail"]:
            for v in [int(x) for x in s["versions"].split(",") if x]:
                p = out / "gras" / f"{s['code']}_{v}.json"
                if p.exists():
                    continue
                url = f"{API}/gras/rank?version={v}&subj_code={s['code']}"
                save(p, get(url), manifest, {"url": url, "edition": v, "subject": s["code"]})
                time.sleep(2)
            mpath.write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")
            print("gras", s["code"], s["nameEn"])
    mpath.write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
