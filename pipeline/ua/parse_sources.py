"""원자료 → 정제 데이터(data/clean). 원자료는 읽기만 한다."""
import collections, html, json, re, zipfile, warnings
from pathlib import Path
from . import config
from .common import write_json, read_json, to_num, parse_rank

warnings.filterwarnings("ignore")


# ---------- ROR ----------
def parse_ror():
    z = zipfile.ZipFile(config.RAW_BIG / "ror" / "ror-v2.16.zip")
    name = [n for n in z.namelist() if n.endswith(".json")][0]
    orgs = json.loads(z.read(name))
    out = []
    for o in orgs:
        loc = (o.get("locations") or [{}])[0].get("geonames_details", {})
        ext = {e["type"]: (e.get("preferred") or (e.get("all") or [None])[0]) for e in o.get("external_ids", [])}
        out.append({
            "ror": o["id"].rsplit("/", 1)[-1],
            "status": o["status"], "types": o["types"],
            "names": [{"v": n["value"], "lang": n.get("lang"), "t": n["types"]} for n in o["names"]],
            "country": loc.get("country_code"), "city": loc.get("name"),
            "lat": loc.get("lat"), "lng": loc.get("lng"),
            "established": o.get("established"),
            "website": next((l["value"] for l in o.get("links", []) if l["type"] == "website"), None),
            "wikidata": ext.get("wikidata"),
            "rel": [{"type": r["type"], "ror": r["id"].rsplit("/", 1)[-1], "label": r["label"]}
                    for r in o.get("relationships", []) if r["type"] in ("successor", "predecessor", "parent")],
        })
    write_json(config.CLEAN / "ror.json", out)
    print("ror", len(out))


# ---------- Leiden ----------
LEIDEN_COLS = ["P", "P_top_1", "P_top_10", "PP_top_1", "PP_top_10", "PP_top_10_lb", "PP_top_10_ub",
               "MNCS", "P_collab", "PP_collab", "P_int_collab", "PP_int_collab", "P_industry_collab",
               "PP_industry_collab", "P_OA", "PP_OA", "PA_F"]


def parse_leiden(edition=2026):
    import openpyxl
    wb = openpyxl.load_workbook(config.RAW_BIG / "leiden" / f"LR{edition}.xlsx", read_only=True)
    ws = wb["Results"]
    ws.reset_dimensions()
    it = ws.iter_rows(values_only=True)
    head = list(next(it))
    idx = {h: i for i, h in enumerate(head)}
    rows = []
    for r in it:
        if not r or r[0] is None:
            continue
        rec = {"univ": r[idx["University"]], "ror": r[idx["ROR_ID"]], "country": r[idx["Country"]],
               "field": r[idx["Field"]], "period": r[idx["Period"]], "frac": int(r[idx["Frac_counting"]])}
        for c in LEIDEN_COLS:
            v = r[idx[c]] if idx[c] < len(r) else None
            rec[c] = None if v is None else (round(v, 6) if isinstance(v, float) else v)
        rows.append(rec)
    write_json(config.CLEAN / f"leiden_{edition}.json", {"edition": edition, "columns": head, "rows": rows})
    print("leiden", edition, len(rows))


# ---------- ARWU ----------
def arwu_key(r):
    """ARWU 공개 자료 일부(약 375행)는 univUp 이 비어 있다. 그때는 이름으로 키를 만들고 'n-' 을 붙여 구분한다."""
    if r.get("univUp"):
        return r["univUp"]
    from .common import norm_name
    return "n-" + re.sub(r"[^a-z0-9]+", "-", norm_name(r["univNameEn"])).strip("-")


def parse_arwu():
    d = config.RAW_SMALL / "arwu"
    overall, inds = [], {}
    for p in sorted(d.glob("arwu_*.json")):
        yr = int(p.stem.split("_")[1])
        data = read_json(p)["data"]
        inds[yr] = data.get("indicators")
        for r in data["rankings"]:
            overall.append({"edition": yr, "name": r["univNameEn"], "slug": arwu_key(r), "region": r["region"],
                            "rank": parse_rank(r["ranking"]), "region_rank": r.get("regionRanking"),
                            "score": to_num(r.get("score")), "ind": r.get("indData")})
    write_json(config.CLEAN / "arwu_overall.json", {"indicators": inds, "rows": overall})
    subj_meta = read_json(d / "gras_subjects.json") if (d / "gras_subjects.json").exists() else []
    gras = []
    for p in sorted((d / "gras").glob("*.json")):
        code, yr = p.stem.split("_")
        for r in read_json(p)["data"]["rankings"]:
            gras.append({"edition": int(yr), "subject": code, "name": r["univNameEn"], "slug": arwu_key(r),
                         "region": r["region"], "rank": parse_rank(r["ranking"]), "score": to_num(r.get("score"))})
    # 같은 표 안에서 slug 가 겹치면(원자료가 통합 전 기관에 통합 후 slug 를 붙인 경우) 최신 교명과 다른 행에 별도 키
    from .common import norm_name
    latest = {}
    for r in sorted(overall + gras, key=lambda x: -x["edition"]):
        latest.setdefault(r["slug"], r["name"])
    collide = 0
    for rows, keyf in ((overall, lambda r: r["edition"]), (gras, lambda r: (r["edition"], r["subject"]))):
        cnt = collections.Counter((keyf(r), r["slug"]) for r in rows)
        for r in rows:
            if cnt[(keyf(r), r["slug"])] > 1 and r["name"] != latest[r["slug"]]:
                r["slug"] = r["slug"] + "~" + re.sub(r"[^a-z0-9]+", "-", norm_name(r["name"])).strip("-")
                collide += 1
    write_json(config.CLEAN / "arwu_gras.json", {"subjects": subj_meta, "rows": gras})
    write_json(config.CLEAN / "arwu_overall.json", {"indicators": inds, "rows": overall})
    print("slug collisions split", collide)
    print("arwu", len(overall), "gras", len(gras))


# ---------- CWUR ----------
def _cells(tr):
    tds = re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", tr, flags=re.S)
    out = []
    for td in tds:
        slug = re.search(r'href="[^"]*/([^"/]+)\.php"', td)
        txt = html.unescape(re.sub(r"<br\s*/?>", "|", td))
        txt = re.sub(r"<[^>]+>", "", txt).replace("\xa0", " ").strip()
        out.append((txt, slug.group(1) if slug else None))
    return out


def parse_cwur():
    rows = []
    for p in sorted((config.RAW_SMALL / "cwur").glob("cwur_*.html")):
        yr = int(p.stem.split("_")[1])
        t = p.read_text(encoding="utf-8", errors="ignore")
        tbl = t[t.find("<table"):t.find("</table>", t.find("<table"))]
        head = [re.sub(r"\s+", " ", c[0].replace(" ", " ")).strip() for c in _cells(re.search(r"<thead>(.*?)</thead>", tbl, flags=re.S).group(1))]
        for tr in re.findall(r"<tr>(.*?)</tr>", tbl.split("</thead>", 1)[1], flags=re.S):
            c = _cells(tr)
            if len(c) != len(head):
                continue
            rec = dict(zip(head, [x[0] for x in c]))
            if "Country" in rec:          # 2021판은 'Country' 표기
                rec["Location"] = rec.pop("Country")
            rank_txt = rec["World Rank"].split("|")[0].strip()
            rows.append({"edition": yr, "name": rec["Institution"], "slug": c[1][1], "location": rec["Location"],
                         "rank": parse_rank(rank_txt), "national_rank": rec.get("National Rank"),
                         "score": to_num(rec.get("Score")),
                         "sub": {k: v for k, v in rec.items() if k not in ("World Rank", "Institution", "Location", "National Rank", "Score")}})
    write_json(config.CLEAN / "cwur.json", {"rows": rows})
    print("cwur", len(rows))


# ---------- 대학알리미 ----------
TREND_FIELDS = {
    # 파일: [(원문 열 이름, 내부 키, 표기 단위)] — 단위는 파일 원문 그대로이며 연도별 단위 차이는 validate 에서 잡는다
    "013_admission": [("입학정원", "intake", "명"), ("정원내모집인원", "recruit", "명"), ("정원내지원자", "applicants", "명"),
                      ("정원내입학자", "entrants", "명"), ("정원내신입생충원율(%)", "fill_rate", "%"), ("경쟁률", "competition", ":1")],
    "015_enrolled_fill": [("정원내재학생충원율(%)", "enrolled_fill", "%")],
    "019_students": [("재학생(정원내)", "students_in", "명"), ("재학생(정원외)", "students_out", "명")],
    "021_foreign": [("외국인 유학생 계", "foreign", "명"), ("학위과정(대학) 소계", "foreign_degree", "명")],
    "025_dropout": [("재적학생", "registered", "명"), ("사유별중도탈락학생", "dropouts", "명"), ("중도탈락학생비율(%)", "dropout", "%")],
    "039_employment": [("졸업자", "graduates", "명"), ("취업자", "employed", "명"), ("취업률(%)", "employment", "%")],
    "041_faculty": [("전임교원 계", "faculty", "명"), ("비전임교원 계", "faculty_non", "명")],
    "047_spf": [("전임교원1인당학생수(학생정원기준)", "spf", "명"), ("전임교원1인당학생수(재학생기준)", "spf_enrolled", "명")],
    "043_faculty_ratio": [("전임교원 확보율(학생정원 기준)", "faculty_ratio", "%")],
    "067_tuition": [("평균등록금(전체)", "tuition", "원·천원"), ("의학계열 학생정원", "med_quota", "명")],
    "073_edu_spend": [("총교육비", "edu_spend_total", "원·천원"), ("학생1인당교육비", "edu_spend", "원·천원")],
    "075_research_fund": [("교외 합계", "research_ext", "천원"), ("교내 합계", "research_int", "천원"),
                          ("전임교원 1인당 연구비(교외)", "research_ext_pf", "천원"), ("전임교원 1인당 연구비(교내)", "research_int_pf", "천원")],
    "081_scholarship": [("총계", "scholarship_total", "원·천원"), ("재학생1인당 장학금", "scholarship", "원·천원")],
    "093_dorm": [("기숙사수용률", "dorm", "%")],
    "085_tech_transfer": [("기술이전 건수", "tech_transfer_n", "건"), ("기술이전 수입료", "tech_transfer_fee", "천원")],
    "087_patent": [("국내특허 등록", "patent_dom", "건"), ("해외특허 등록", "patent_intl", "건")],
    "051_papers": [("전임교원1인당논문실적(국내)", "papers_dom_pf", "편"), ("전임교원1인당논문실적(국제)", "papers_intl_pf", "편"),
                   ("논문실적(국제, SCI급/SCOPUS학술지)", "papers_sci", "편"), ("전임\n교원", "faculty_papers", "명"),
                   ("전임교원1인당논문실적(국제, SCI급/SCOPUS학술지)", "papers_sci_pf", "편")],
    "089_land_ratio": [("재학생기준 교지확보율", "land_ratio", "%")],
    "091_building_ratio": [("교사시설확보율(재학생기준)", "building_ratio", "%")],
    "095_endowment_ratio": [("수익용기본재산확보율", "endowment_ratio", "%")],
    "097_legal_burden": [("부담율", "legal_burden", "%")],
}
# 비율·1인당 값: 같은 행의 분모(입학정원·재학생·전임교원)가 0이면 0을 '해당 없음'(결측)으로 본다
RATIO_KEYS = {"land_ratio", "building_ratio", "papers_sci_pf", "fill_rate", "competition", "enrolled_fill", "dropout", "employment", "spf", "spf_enrolled", "faculty_ratio",
              "papers_dom_pf", "papers_intl_pf", "tuition", "edu_spend", "research_ext_pf", "research_int_pf", "scholarship", "dorm"}
DENOM_COLS = ["입학정원(학부)", "입학정원", "재학생수(학부)", "재학생수", "재학생", "전임교원수(학부+대학원)", "전임교원수", "졸업자"]
BASE_COLS = ["공시연도", "대표학교코드", "학교코드", "학교명", "본분교명", "대학구분", "학교종류", "설립유형",
             "설립구분", "소재지유형", "지역명", "학교상태", "기준년도"]


def _find_col(head, want):
    """열 이름이 연도별 파일마다 조금씩 다를 수 있어 정확 일치 → 공백 무시 일치 순으로 찾는다."""
    if want in head:
        return head.index(want)
    w = want.replace(" ", "")
    for i, h in enumerate(head):
        if h and h.replace(" ", "") == w:
            return i
    return None


def _open_xlsx(p):
    """일부 원본 파일은 docProps/core.xml(문서 속성)의 CRC 가 깨져 있다. 원본은 두고 메모리에서 그 항목만 빼고 연다."""
    import io, openpyxl
    try:
        return openpyxl.load_workbook(p, read_only=True), False
    except zipfile.BadZipFile:
        z = zipfile.ZipFile(p)
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as w:
            for n in z.namelist():
                if n != "docProps/core.xml":
                    w.writestr(n, z.read(n))
        return openpyxl.load_workbook(io.BytesIO(buf.getvalue()), read_only=True), True


def parse_academyinfo():
    d = config.RAW_SMALL / "academyinfo_trend"
    schools, values, missing_cols, repaired = {}, [], {}, []
    skipped_half = 0
    zero_na = 0
    for stem, fields in TREND_FIELDS.items():
        p = d / f"{stem}.xlsx"
        if not p.exists():
            missing_cols[stem] = ["<파일 없음>"]
            continue
        wb, fixed = _open_xlsx(p)
        if fixed:
            repaired.append(stem)
        ws = wb.worksheets[0]
        ws.reset_dimensions()
        it = ws.iter_rows(values_only=True)
        head = [str(h).strip() if h is not None else None for h in next(it)]
        bi = {c: head.index(c) for c in BASE_COLS if c in head}
        di = [head.index(c) for c in DENOM_COLS if c in head]
        cols = []
        for orig, key, unit in fields:
            i = _find_col(head, orig)
            if i is None:
                missing_cols.setdefault(stem, []).append(orig)
            else:
                cols.append((i, key, unit, head[i]))
        for r in it:
            if not r or r[0] is None:
                continue
            code = str(r[bi["학교코드"]])
            yr = int(r[bi["공시연도"]])
            info = {k: r[i] for k, i in bi.items()}
            s = schools.setdefault(code, {"code": code, "names": {}, "rep": info.get("대표학교코드")})
            s["names"][yr] = info.get("학교명")
            if yr >= s.get("_yr", 0):
                s["_yr"] = yr
                for k, c in (("name", "학교명"), ("campus", "본분교명"), ("kind", "학교종류"), ("estab", "설립유형"),
                             ("estab2", "설립구분"), ("capital", "소재지유형"), ("region", "지역명"), ("status", "학교상태")):
                    if info.get(c) is not None:
                        s[k] = info[c]
            bt = str(info.get("기준년도") or "")
            if "하반기" in bt:
                # 재학생 충원율은 2021년 공시부터 전년도 하반기·당해 상반기 두 행. 당해 상반기만 쓴다(2020년 이전 정의와 같은 시점)
                skipped_half = skipped_half + 1
                continue
            zero_denom = any(to_num(r[j]) == 0 for j in di)
            for i, key, unit, orig in cols:
                val = to_num(r[i])
                if key in RATIO_KEYS and zero_denom and val == 0:
                    zero_na += 1
                    val = None
                values.append({"code": code, "year": yr, "base_year": to_num(re.sub(r"\D", "", bt)[:4] or None), "key": key,
                               "value": val, "raw": None if r[i] is None else str(r[i]), "unit": unit,
                               "file": stem, "col": orig})
    for s in schools.values():
        s.pop("_yr", None)
        s["names"] = {str(k): v for k, v in sorted(s["names"].items())}
    # 진학률: 학과별 원자료(202·400)를 학교·공시연도로 합산해 다시 계산(진학자 / 졸업자 × 100)
    adv = collections.defaultdict(lambda: [0, 0])
    for stem in ("202_advance_raw_0823", "400_advance_raw_24"):
        p = d / f"{stem}.xlsx"
        if not p.exists():
            continue
        wb, _ = _open_xlsx(p)
        ws = wb.worksheets[0]
        ws.reset_dimensions()
        it = ws.iter_rows(values_only=True)
        head = [str(h).strip() if h is not None else "" for h in next(it)]
        hi = {h: i for i, h in enumerate(head)}
        gcols = [hi[c] for c in ("졸업자_남", "졸업자_여")]
        acols = [i for h, i in hi.items() if (h.startswith("국내_계_") or (h.startswith("국외_") and not h.startswith("국외_계")))]
        for r in it:
            if not r or r[0] is None:
                continue
            k = (str(r[hi["학교코드"]]), int(r[hi["공시연도"]]))
            adv[k][0] += sum(to_num(r[i]) or 0 for i in gcols)
            adv[k][1] += sum(to_num(r[i]) or 0 for i in acols)
    for (code, yr), (g, a) in adv.items():
        if code in schools and g > 0:
            values.append({"code": code, "year": yr, "base_year": None, "key": "advance_grads", "value": g, "raw": str(g), "unit": "명", "file": "advance", "col": "졸업자 합계"})
            values.append({"code": code, "year": yr, "base_year": None, "key": "advance_n", "value": a, "raw": str(a), "unit": "명", "file": "advance", "col": "진학자 합계"})
            values.append({"code": code, "year": yr, "base_year": None, "key": "advance_rate", "value": round(100 * a / g, 2), "raw": None, "unit": "%", "file": "advance", "col": "진학자/졸업자(재계산)"})
    write_json(config.CLEAN / "academyinfo_schools.json", list(schools.values()))
    write_json(config.CLEAN / "academyinfo_values.json", values)
    write_json(config.CLEAN / "academyinfo_parse_log.json", {"missing_cols": missing_cols, "repaired_metadata": repaired, "skipped_second_half_rows": skipped_half, "zero_as_na": zero_na}, compact=False)
    print("academyinfo schools", len(schools), "values", len(values), "missing cols", missing_cols, "repaired", repaired)


# ---------- THE ----------
def parse_the():
    """THE: 순위 문자열 앞뒤 공백 제거. 'Reporter'(자료만 내고 순위 없음)는 미평가로 따로 둔다.
    점수가 구간(예: 10.7–22.1)이거나 구간 순위의 0점이면 숫자 점수로 쓰지 않고 원문만 남긴다."""
    rows, reporters = [], []
    for p in sorted((config.RAW_SMALL / "the").glob("the_*.json")):
        yr = int(p.stem.split("_")[1])
        for r in read_json(p)["data"]:
            raw_rank = str(r.get("rank") or "").strip()
            slug = (r.get("url") or "").rstrip("/").rsplit("/", 1)[-1] or None
            base = {"edition": yr, "name": r["name"].strip(), "slug": slug, "location": (r.get("location") or "").strip()}
            if raw_rank.lower() == "reporter" or not raw_rank:
                reporters.append(base)
                continue
            rk = parse_rank(raw_rank)
            sc_raw = str(r.get("scores_overall") or "").strip()
            sc = to_num(sc_raw) if re.fullmatch(r"\d+(\.\d+)?", sc_raw) else None
            if sc == 0 and rk and rk["band"]:
                sc = None
            rows.append({**base, "rank": rk, "score": sc, "score_raw": sc_raw or None,
                         "sub": {k: r.get(k) for k in ("scores_teaching", "scores_research", "scores_citations",
                                                        "scores_industry_income", "scores_international_outlook") if r.get(k) not in (None, "")}})
    write_json(config.CLEAN / "the.json", {"rows": rows, "reporters": reporters})
    print("the", len(rows), "reporters", len(reporters))


def main():
    import sys
    steps = sys.argv[1:] or ["ror", "leiden", "arwu", "cwur", "the", "academyinfo"]
    for s in steps:
        {"ror": parse_ror, "leiden": parse_leiden, "arwu": parse_arwu, "cwur": parse_cwur,
         "academyinfo": parse_academyinfo, "the": parse_the}[s]()


if __name__ == "__main__":
    main()
