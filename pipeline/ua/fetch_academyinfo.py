"""대학알리미 '대학주요정보 한눈에 보기' 수집.

공공데이터포털 15118998(교육부_대학알리미_대학주요정보, 공공누리 제1유형)이 원본 URL 로
연결하는 화면(/main/main2130/doInit.do)이 쓰는 조회 요청을 그대로, 공시연도별 1회씩 보낸다.
로그인·인증 우회 없음. 요청 사이 3초 쉰다.
"""
import http.cookiejar, json, time, urllib.parse, urllib.request, hashlib
from . import config

PAGE = "https://www.academyinfo.go.kr/main/main2130/doInit.do"
API = "https://www.academyinfo.go.kr/main/main2130/selectSchlList.do"


def main():
    out = config.RAW_SMALL / "academyinfo"
    out.mkdir(parents=True, exist_ok=True)
    jar = http.cookiejar.CookieJar()
    op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
    op.addheaders = [("User-Agent", config.UA)]
    op.open(PAGE, timeout=60).read()
    manifest = []
    for yr in config.ACADEMYINFO_YEARS:
        for div in config.ACADEMYINFO_DIVS:
            body = urllib.parse.urlencode({"svyYr": yr, "schKndCdArr": "", "schEstbDivCdArr": "",
                                           "schZnCdArr": "", "schZnCdArr1": "", "numStu": "",
                                           "lst_kor_schl_nm": "", "schl_div_cd": div}).encode()
            req = urllib.request.Request(API, data=body, headers={
                "X-Requested-With": "XMLHttpRequest", "Referer": PAGE})
            raw = op.open(req, timeout=120).read()
            d = json.loads(raw)
            p = out / f"main2130_{yr}_{div}.json"
            p.write_bytes(raw)
            manifest.append({"file": p.name, "svyYr": yr, "schl_div_cd": div,
                             "rows": len(d.get("resultList", [])),
                             "sha256": hashlib.sha256(raw).hexdigest(),
                             "url": API, "collected_at": config.COLLECTED_AT})
            print(p.name, manifest[-1]["rows"])
            time.sleep(3)
    (out / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
