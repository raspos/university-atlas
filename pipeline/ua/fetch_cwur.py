"""CWUR 연도별 공개 순위 페이지 수집(2012~2026). 2026-11-25 사용자 지시(취재 목적). 요청 사이 3초."""
import json, time, urllib.request, hashlib
from . import config

PAGES = {2012: "2012.php", 2013: "2013.php", 2014: "2014.php", 2015: "2015.php", 2016: "2016.php",
         2017: "2017.php", 2018: "2018-19.php", 2019: "2019-20.php", 2020: "2020-21.php", 2021: "2021.php",
         2022: "2022-23.php", 2023: "2023.php", 2024: "2024.php", 2025: "2025.php", 2026: "2026.php"}


def main():
    out = config.RAW_SMALL / "cwur"
    out.mkdir(parents=True, exist_ok=True)
    mpath = out / "manifest.json"
    manifest = json.loads(mpath.read_text(encoding="utf-8")) if mpath.exists() else {}
    for yr, page in PAGES.items():
        p = out / f"cwur_{yr}.html"
        if p.exists():
            continue
        url = "https://cwur.org/" + page
        raw = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": config.UA}), timeout=120).read()
        p.write_bytes(raw)
        manifest[p.name] = {"url": url, "edition": yr, "sha256": hashlib.sha256(raw).hexdigest(),
                            "collected_at": config.COLLECTED_AT}
        print(p.name, len(raw))
        time.sleep(3)
    mpath.write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
