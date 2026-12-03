"""대학알리미 '공시데이터 추이'(main0830) 지표 파일 수집.

사이트의 공식 다운로드 절차를 따른다: 다운로드 사유 등록(doInsert) → 파일 받기(FileDown).
사유: 사용자 '기타(databrew)', 목적 '언론보도' — 2026-11-25 사용자 승인.
요청 사이 4초 쉰다. 이미 받은 파일은 다시 받지 않는다.
"""
import http.cookiejar, json, time, urllib.parse, urllib.request, hashlib, sys
from . import config

BASE = "https://www.academyinfo.go.kr"
PAGE = BASE + "/main/main0830/main0830.do"

# 학교종류 02(대학) 지표 파일 코드 → 내부 지표 키
WANT = {
    "013": "admission",        # 입학정원, 정원내 충원율, 경쟁률
    "015": "enrolled_fill",    # 정원내 재학생 충원율
    "019": "students",         # 정원내외 재학생수
    "021": "foreign",          # 외국인 유학생
    "025": "dropout",          # 중도탈락학생비율
    "039": "employment",       # 졸업생 취업률
    "041": "faculty",          # 전임·비전임 교원수
    "047": "spf",              # 전임교원 1인당 학생수
    "043": "faculty_ratio",    # 전임교원 확보율
    "051": "papers",           # 전임교원 1인당 논문 실적
    "067": "tuition",          # 평균 등록금
    "073": "edu_spend",        # 학생 1인당 교육비
    "075": "research_fund",    # 전임교원 1인당 연구비
    "081": "scholarship",      # 재학생 1인당 장학금
    "093": "dorm",             # 기숙사 수용률
    "077": "small_class",      # 소규모 강좌 비율
    "087": "patent",           # 국내특허 출원
    "085": "tech_transfer",    # 기술이전 수입료
    # ATLAS INDEX 2.0 추가(2026-12-03)
    "089": "land_ratio",       # 교지확보율
    "091": "building_ratio",   # 교사시설 확보율
    "095": "endowment_ratio",  # 수익용 기본재산 확보율
    "097": "legal_burden",     # 법정부담금 부담률
    "083": "loan_rate",        # 학자금 대출 이용률
    "202": "advance_raw_0823", # (원자료) 졸업생 진학 현황 2008~2023, 학과별
    "400": "advance_raw_24",   # (원자료) 졸업생 진학 현황 2024~, 학과별
}


def main():
    out = config.RAW_SMALL / "academyinfo_trend"
    out.mkdir(parents=True, exist_ok=True)
    jar = http.cookiejar.CookieJar()
    op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
    op.addheaders = [("User-Agent", config.UA)]
    op.open(PAGE, timeout=60).read()
    hdr = {"X-Requested-With": "XMLHttpRequest", "Referer": PAGE}
    lst = json.loads(op.open(urllib.request.Request(BASE + "/main/main0830/selectGongsiDataList.do",
                                                    data=b"", headers=hdr), timeout=60).read())["resultList"]
    (out / "list.json").write_text(json.dumps(lst, ensure_ascii=False, indent=1), encoding="utf-8")
    mpath = out / "manifest.json"
    manifest = json.loads(mpath.read_text(encoding="utf-8")) if mpath.exists() else {}
    for r in lst:
        code = r["std_dta_div_cd"]
        if r["accm_schl_div_cd"] != "02" or code not in WANT:
            continue
        dest = out / f"{code}_{WANT[code]}.xlsx"
        if dest.exists() and dest.stat().st_size > 0:
            continue
        reason = urllib.parse.urlencode({
            "schlDivCd": "02", "itemId": r["item_id"],
            "dwldUsrDivCd": "008", "dwldEtcUsrNm": "databrew",
            "dwldPrpsCd": "006", "dwldEtcPrpsCtnt": "",
            "dwldDtlCtnt": "대학 데이터저널리즘 서비스 제작용 공시 지표 추이 확인",
        }).encode()
        res = json.loads(op.open(urllib.request.Request(BASE + "/popup/main2120/doInsert.do", data=reason,
                                                        headers={**hdr, "Referer": BASE + "/popup/main2120/doInit.do"}),
                                 timeout=60).read())
        if int(res.get("M_CODE", 0)) < 0:
            print("사유 등록 실패", code, res, file=sys.stderr)
            continue
        time.sleep(1)
        form = urllib.parse.urlencode({
            "selectSchlDivCd": "02", "itemId": r["item_id"], "schl_div_cd": "", "searchValue": "",
            "file_nm": r["file_nm"], "file_path": r["file_pth_nm"],
            "file_dtl_nm": r["file_dtl_nm"], "std_dta_div_cd": code}).encode()
        raw = op.open(urllib.request.Request(BASE + "/main/main0830/FileDown.do", data=form,
                                             headers={"Referer": PAGE}), timeout=180).read()
        if raw[:2] != b"PK":
            print("xlsx 아님", code, raw[:200], file=sys.stderr)
            continue
        dest.write_bytes(raw)
        manifest[dest.name] = {"code": code, "official_name": r["file_nm"], "file_created": r["file_crtn_stt_dtm"],
                               "sha256": hashlib.sha256(raw).hexdigest(), "bytes": len(raw),
                               "collected_at": config.COLLECTED_AT, "source": PAGE}
        mpath.write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")
        print("ok", dest.name, len(raw))
        time.sleep(4)


if __name__ == "__main__":
    main()
