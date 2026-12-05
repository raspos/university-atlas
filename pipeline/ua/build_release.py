"""정제 데이터 → 배포 후보(data/staging). validate 를 통과하면 publish 가 web/public/data 로 옮긴다.

평가기관 아카이브 부분은 발표된 순위·점수와 공시값만 옮긴다(평가기관 결과를 합치지 않는다). 자체 평가모형은 atlas_index.py 가 따로 만든다.
집계(상위 N위 안 대학 수, 순위 상관 등)는 기관별로 따로 계산한다.
"""
import collections, json, math, re, shutil, statistics
from . import config
from .common import norm_name, read_json, write_json, parse_rank, to_num

STAGING = config.DATA / "staging"
METHOD = read_json(config.DATA / "manual" / "methodology.json")["agencies"]
COUNTRIES = read_json(config.DATA / "reference" / "countries.json")
THRESHOLDS = [10, 50, 100, 200, 500, 1000]
FOCUS = ["US", "GB", "CN", "JP", "KR", "DE", "FR", "AU", "CA", "SG", "HK", "TW"]

# 대학알리미 금액 항목: 공시연도별 중앙값이 10만 미만이면 그해 파일 단위를 천원으로 보고 원으로 바꾼다(검증에서 다시 확인).
MONEY_KEYS = {"tuition", "edu_spend", "edu_spend_total", "scholarship", "scholarship_total", "tech_transfer_fee"}
MONEY_THRESH = {"tuition": 100000, "edu_spend": 100000, "scholarship": 100000,
                "edu_spend_total": 1e9, "scholarship_total": 1e8, "tech_transfer_fee": 3e6}


def breaks_for(agency):
    return {c["edition"] for c in METHOD.get(agency, {}).get("changes", []) if c.get("break")}


def iso_of(links, key):
    v = links.get(key)
    return v.get("iso") if v else None


def copy_reviewed_beta(reviewed, fresh):
    """Ignore JSON object ordering, but require exactly unchanged reviewed values."""
    import hashlib
    unchanged = reviewed.exists() and all((reviewed/name).exists() and read_json(reviewed/name)==read_json(fresh/name) for name in ["input_matrix.json","history.json","source_review.json"])
    if unchanged and (reviewed/"quality.json").exists():
        source_review=read_json(reviewed/"quality.json")
        unchanged=all(hashlib.sha256((config.ROOT/entry['file'].replace('\\','/')).read_bytes()).hexdigest()==entry['sha256'] for entry in source_review['source_cells']['files'])
    if not unchanged:
        raise RuntimeError("2.1 beta source changed: regenerate candidate, quality and reports before publishing")
    required=["candidate.json", "quality.json", "identity.json", "missing_sensitivity.json", "audit_summary.json", "reports"]
    if any(not (reviewed/name).exists() for name in required):
        raise RuntimeError('Reviewed beta outputs are incomplete; preserve the previous release')
    for name in required:
        source=reviewed/name
        if source.is_dir():shutil.copytree(source,fresh/name,dirs_exist_ok=True)
        elif source.exists():shutil.copyfile(source,fresh/name)


def main():
    if not STAGING.resolve().is_relative_to(config.ROOT.resolve()):
        raise RuntimeError('Staging path must remain inside the repository')
    if STAGING.exists():
        shutil.rmtree(STAGING)
    STAGING.mkdir(parents=True)
    ror = {o["ror"]: o for o in read_json(config.CLEAN / "ror.json")}
    links = read_json(config.CLEAN / "links.json")
    wd = read_json(config.RAW_SMALL / "wikidata" / "labels.json")
    schools = {s["code"]: s for s in read_json(config.CLEAN / "academyinfo_schools.json")}
    log = collections.Counter()

    # ------------------------------------------------------------------ 대학 엔티티
    ent = {}            # id -> profile
    key2id = {}         # source key -> entity id
    unlinked_by_name = {}

    def ror_entity(rid):
        eid = "r" + rid
        if eid not in ent:
            o = ror[rid]
            en = next((n["v"] for n in o["names"] if "ror_display" in n["t"]), o["names"][0]["v"])
            ko = next((n["v"] for n in o["names"] if n["lang"] == "ko"), None)
            w = wd.get(o.get("wikidata") or "", {})
            ent[eid] = {"id": eid, "en": en, "ko": ko, "ko_src": "ror" if ko else None,
                        "ko_wd": w.get("ko"), "kowiki": w.get("kowiki"),
                        "aliases": sorted({n["v"] for n in o["names"] if n["v"] not in (en, ko)} | set(w.get("ko_aliases", []))),
                        "country": o["country"], "city": o["city"], "lat": o["lat"], "lng": o["lng"],
                        "founded": o["established"], "website": o["website"], "ror": rid, "wikidata": o.get("wikidata"),
                        "ror_status": o["status"], "types": o["types"], "rel": o["rel"], "src_names": {}, "kr": None}
        return eid

    for k, v in links.items():
        if v["ror"] and v["ror"] in ror:
            eid = ror_entity(v["ror"])
        else:
            # 미연결: 같은 출처끼리만 키를 유지. 출처가 다르면 '나라+정규화 이름'이 정확히 같을 때만 같은 엔티티
            nk = (v.get("iso"), norm_name(v["name"]))
            if (v["source"] != "academyinfo" and nk in unlinked_by_name and nk[0]
                    and v["source"] not in ent[unlinked_by_name[nk]]["src_names"]):
                eid = unlinked_by_name[nk]
            else:
                eid = {"arwu": "a", "cwur": "c", "academyinfo": "k", "leiden": "l", "the": "t", "qs": "q"}[v["source"]] + "-" + re.sub(r"[^a-z0-9]+", "-", v["src_id"].lower()).strip("-")
                if v["source"] == "academyinfo":
                    eid = "k" + v["src_id"]
                unlinked_by_name.setdefault(nk, eid)
                ent.setdefault(eid, {"id": eid, "en": v["name"] if v["source"] != "academyinfo" else None,
                                     "ko": v["name"] if v["source"] == "academyinfo" else None,
                                     "ko_src": "academyinfo" if v["source"] == "academyinfo" else None,
                                     "aliases": [], "country": v.get("iso"), "city": None, "founded": None,
                                     "website": None, "ror": None, "wikidata": None, "src_names": {}, "kr": None,
                                     "unlinked": True})
        key2id[k] = eid
        ent[eid]["src_names"].setdefault(v["source"], set()).add(v["name"])
        if v["source"] == "academyinfo":
            s = schools[v["src_id"]]
            kr = ent[eid]["kr"] or {"codes": [], "names": {}}
            kr["codes"].append(s["code"])
            for y, nm in s["names"].items():
                kr["names"].setdefault(y, nm)
            if s.get("status") == "기존" or "name" not in kr:
                kr.update({"name": s["name"], "campus": s.get("campus"), "kind": s.get("kind"), "estab": s.get("estab"),
                           "capital": s.get("capital"), "region": s.get("region"), "status": s.get("status"),
                           "rep": s.get("rep")})
            ent[eid]["kr"] = kr
            # 한국어 이름은 대학알리미 현재 교명을 우선
            if s.get("status") == "기존" and (s.get("campus") == "본교"):
                ent[eid]["ko"], ent[eid]["ko_src"] = re.sub(r"\(.*?\)$", "", s["name"]) if s["name"].endswith(")") and s.get("campus") == "본교" else s["name"], "academyinfo"

    for e in ent.values():
        if not e["ko"] and e.get("ko_wd"):
            e["ko"], e["ko_src"] = e["ko_wd"], "wikidata"
        e["src_names"] = {k: sorted(v) for k, v in e["src_names"].items()}
        extra = set()
        for ns in e["src_names"].values():
            extra |= set(ns)
        e["aliases"] = sorted((set(e.get("aliases", [])) | extra) - {e["en"], e["ko"]} - {None})
        c = COUNTRIES.get(e["country"] or "", {})
        e["country_ko"] = c.get("ko")
        e["continent"] = (c.get("continent") or "").lower() or None
    log["entities"] = len(ent)
    write_json(config.DATA / "keymap.json", key2id)   # 검증용(배포 안 함)

    # ------------------------------------------------------------------ 순위표
    rankings = collections.defaultdict(list)   # (agency, edition[, subject]) -> rows
    arwu = read_json(config.CLEAN / "arwu_overall.json")
    for r in arwu["rows"]:
        eid = key2id[f"arwu:{r['slug']}"]
        rankings[("arwu", r["edition"])].append({"id": eid, "rank": r["rank"], "score": r["score"], "name": r["name"],
                                                 "region_src": r["region"], "ind": r["ind"]})
    gras = read_json(config.CLEAN / "arwu_gras.json")
    subj_name = {}
    for cat in gras["subjects"]:
        for s in cat["detail"]:
            subj_name[s["code"]] = {"en": s["nameEn"], "cat": cat["nameEn"], "cat_code": cat["code"]}
    for r in gras["rows"]:
        eid = key2id[f"arwu:{r['slug']}"]
        rankings[("arwu_gras", r["edition"], r["subject"])].append({"id": eid, "rank": r["rank"], "score": r["score"], "name": r["name"]})
    cw = read_json(config.CLEAN / "cwur.json")
    for r in cw["rows"]:
        sid = (r["slug"] or re.sub(r"[^a-z0-9]+", "-", norm_name(r["name"])).strip("-")).lower()
        eid = key2id[f"cwur:{sid}"]
        rankings[("cwur", r["edition"])].append({"id": eid, "rank": r["rank"], "score": r["score"], "name": r["name"],
                                                 "region_src": r["location"], "sub": r["sub"]})

    # 전년 대비 변동: 같은 기관, 바로 앞 판, 둘 다 개별 순위, 그 사이 방법론 단절 없음일 때만
    def attach_change(agency, key_fn):
        brk = breaks_for(agency)
        groups = collections.defaultdict(dict)
        for k, rows in rankings.items():
            if k[0] == agency:
                groups[key_fn(k)][k[1]] = rows
        for g, by_ed in groups.items():
            eds = sorted(by_ed)
            for i, ed in enumerate(eds):
                prev = {r["id"]: r for r in by_ed[eds[i - 1]]} if i > 0 and eds[i - 1] == ed - 1 else {}
                for r in by_ed[ed]:
                    p = prev.get(r["id"])
                    r["prev"] = p["rank"]["raw"] if p else None
                    if p and ed not in brk and not r["rank"]["band"] and not p["rank"]["band"] and r["rank"]["lo"] and p["rank"]["lo"]:
                        r["chg"] = p["rank"]["lo"] - r["rank"]["lo"]
                    else:
                        r["chg"] = None
                        if p and ed in brk:
                            r["chg_note"] = "method"
    attach_change("arwu", lambda k: "all")
    for src in ("the", "qs"):
        fp = config.CLEAN / f"{src}.json"
        if not fp.exists():
            continue
        for r in read_json(fp)["rows"]:
            sid = (r.get("slug") or re.sub(r"[^a-z0-9]+", "-", norm_name(r["name"])).strip("-")).lower()
            rankings[(src, r["edition"])].append({"id": key2id[f"{src}:{sid}"], "rank": r["rank"], "score": r["score"],
                                                  "name": r["name"], "region_src": r.get("location")})
    # ---- 국내 평가(중앙일보·한국경제): 기사 이미지 표를 옮겨 적은 data/manual/*.csv. 학교코드로 대학알리미 엔티티에 붙인다
    import csv as _csv
    cur_codes = {}
    for code, sch in schools.items():
        if sch.get("status") == "기존":
            prev = cur_codes.get(sch["name"])
            if prev is None or (sch.get("campus") == "본교" and schools[prev].get("campus") != "본교"):
                cur_codes[sch["name"]] = code
    ko_ent = {}
    for e in ent.values():
        if e.get("ko"):
            ko_ent.setdefault(e["ko"].replace(" ", ""), e["id"])

    def kr_name(n):
        """중앙일보 약칭 → 대학알리미 교명. 정해진 규칙만 쓴다."""
        n = n.strip().replace(" ", "")
        n = n.replace("(서울)", "")
        m = re.fullmatch(r"(.+?)(\(.+\))?", n)
        base, camp = m.group(1), m.group(2) or ""
        if base.endswith("여대"):
            base = base[:-2] + "여자대학교"
        elif base.endswith("대") and not base.endswith("대학교"):
            base = base + "학교"
        return base + camp

    kr_unmatched = []
    kr_prev = {}
    for src, fname in (("joongang", "joongang_overall.csv"), ("hankyung", "hankyung_2025_overall.csv")):
        fp = config.DATA / "manual" / fname
        if not fp.exists():
            continue
        for r in _csv.DictReader(fp.open(encoding="utf-8")):
            ed = int(r.get("edition") or 2025)
            nm = kr_name(r["name"])
            code = cur_codes.get(nm)
            eid = key2id.get(f"academyinfo:{code}") if code else ko_ent.get(nm)
            if not eid:
                kr_unmatched.append((src, ed, r["name"], nm))
                continue
            sc = to_num(r.get("score") or r.get("total"))
            rankings[(src, ed)].append({"id": eid, "rank": parse_rank(r["rank"]), "score": sc, "name": r["name"]})
            if r.get("prev_rank"):
                kr_prev[(src, ed, eid)] = r["prev_rank"]
            ent[eid]["src_names"].setdefault(src, []).append(r["name"])
    log["kr_eval_unmatched"] = kr_unmatched
    attach_change("cwur", lambda k: "all")
    attach_change("joongang", lambda k: "all")
    attach_change("hankyung", lambda k: "all")
    # 중앙일보가 함께 발표한 전년 순위는 원문 값으로 덮어쓴다(이 서비스에 없는 해의 순위도 원문에 있음)
    for (src, ed, eid), pv in kr_prev.items():
        for r in rankings[(src, ed)]:
            if r["id"] == eid:
                r["prev"] = pv
                if ed in breaks_for(src):
                    r["chg"], r["chg_note"] = None, "method"
                else:
                    pr = parse_rank(pv)
                    r["chg"] = pr["lo"] - r["rank"]["lo"] if pr and pr["lo"] and r["rank"]["lo"] else None
    attach_change("the", lambda k: "all")
    attach_change("qs", lambda k: "all")
    attach_change("arwu_gras", lambda k: k[2])

    editions = collections.defaultdict(list)
    for k, rows in rankings.items():
        ag, ed = k[0], k[1]
        rows.sort(key=lambda r: (r["rank"]["lo"] or 10**9, r["name"]))
        out = [{"id": r["id"], "r": r["rank"]["raw"], "lo": r["rank"]["lo"], "hi": r["rank"]["hi"], "s": r["score"],
                "p": r.get("prev"), "c": r.get("chg"), **({"m": 1} if r.get("chg_note") else {})} for r in rows]
        if ag == "arwu_gras":
            write_json(STAGING / "rankings" / "arwu_gras" / k[2] / f"{ed}.json", out)
            editions[("arwu_gras", k[2])].append(ed)
        else:
            write_json(STAGING / "rankings" / ag / f"{ed}.json", out)
            editions[(ag, None)].append(ed)
    log["ranking_tables"] = len(rankings)

    # ------------------------------------------------------------------ 라이덴(지표값만, 순위 없음)
    lei = read_json(config.CLEAN / "leiden_2026.json")["rows"]
    lei_periods = sorted({r["period"] for r in lei})
    lei_fields = sorted({r["field"] for r in lei}, key=lambda f: (f != "All sciences", f))
    lei_tab = collections.defaultdict(list)
    lei_univ = collections.defaultdict(lambda: collections.defaultdict(dict))
    for r in lei:
        eid = key2id[f"leiden:{r['ror']}"]
        cnt = "frac" if r["frac"] == 1 else "full"
        rec = {"id": eid, "P": r["P"], "Pt10": r["P_top_10"], "PPt10": r["PP_top_10"], "PPt10lb": r["PP_top_10_lb"],
               "PPt10ub": r["PP_top_10_ub"], "Pt1": r["P_top_1"], "MNCS": r["MNCS"], "PPint": r["PP_int_collab"],
               "PPind": r["PP_industry_collab"], "PPoa": r["PP_OA"], "PAf": r["PA_F"]}
        lei_tab[(r["field"], r["period"], cnt)].append(rec)
        if cnt == "frac" or r["field"] == "All sciences":
            lei_univ[eid][(r["field"], cnt)][r["period"]] = {k: rec[k] for k in ("P", "Pt10", "PPt10", "PPt10lb", "PPt10ub", "PPint", "PPoa")}
    fslug = {f: re.sub(r"[^a-z]+", "-", f.lower()).strip("-") for f in lei_fields}
    for (f, p, cnt), rows in lei_tab.items():
        write_json(STAGING / "leiden" / fslug[f] / cnt / f"{p.replace('–', '-')}.json", rows)

    # ------------------------------------------------------------------ 대학알리미 시계열
    vals = read_json(config.CLEAN / "academyinfo_values.json")
    offset = collections.defaultdict(collections.Counter)
    for v in vals:
        if v["base_year"] is not None:
            offset[v["file"]][v["year"] - int(v["base_year"])] += 1
    main_off = {f: c.most_common(1)[0][0] for f, c in offset.items()}
    med = collections.defaultdict(list)
    for v in vals:
        if v["key"] in MONEY_KEYS and v["value"]:
            med[(v["key"], v["year"])].append(v["value"])
    unit_k = {k: statistics.median(x) < MONEY_THRESH[k[0]] for k, x in med.items()}
    kr_series = collections.defaultdict(lambda: collections.defaultdict(dict))
    dup_dropped = 0
    multi = collections.Counter((v["code"], v["year"], v["key"]) for v in vals if v["value"] is not None)
    for v in vals:
        if v["value"] is None:
            continue
        by = v["base_year"]
        if multi[(v["code"], v["year"], v["key"])] > 1 and by is not None and v["year"] - int(by) != main_off[v["file"]]:
            # 같은 공시연도에 기준년도가 둘인 해(2012~2016 일부 지표): 그 지표의 일반적인 공시-기준 간격과 다른 행은 뺀다
            dup_dropped += 1
            continue
        val = v["value"]
        if v["key"] in MONEY_KEYS and unit_k.get((v["key"], v["year"])):
            val = round(val * 1000, 1)
        eid = key2id.get(f"academyinfo:{v['code']}")
        if eid is None:
            continue
        cur = kr_series[eid][v["key"]].get(v["year"])
        if cur is not None and cur != val:
            # 같은 엔티티에 코드가 여럿(옛 코드)인데 같은 해 값이 다르면 둘 다 싣지 않는다
            kr_series[eid][v["key"]][v["year"]] = "CONFLICT"
            log["kr_conflict"] += 1
        else:
            kr_series[eid][v["key"]][v["year"]] = val
    # 지표-연도 전체에서 값의 절반 넘게 0이면 그해는 공시되지 않은 것으로 보고 뺀다(예: 2008년 재학생 충원율)
    zy = collections.defaultdict(lambda: [0, 0])
    for eid, ser in kr_series.items():
        for key, per in ser.items():
            for y, x in per.items():
                if x != "CONFLICT":
                    zy[(key, y)][0] += 1
                    zy[(key, y)][1] += (x == 0)
    COUNT_OK_ZERO = {"patent_dom", "patent_intl", "tech_transfer_n", "tech_transfer_fee", "foreign", "foreign_degree",
                     "students_out", "dropouts", "faculty_non"}
    dead = {k for k, (n, z) in zy.items() if n and z / n > 0.5 and k[0] not in COUNT_OK_ZERO}
    for eid, ser in kr_series.items():
        for key in ser:
            for y in [y for y in ser[key] if (key, y) in dead]:
                del ser[key][y]
    log["kr_year_dropped_mostly_zero"] = sorted(f"{k}:{y}" for k, y in dead)
    # 재학생 = 정원내 + 정원외 (대학알리미 정의). 두 값이 다 있을 때만
    for eid, ser in kr_series.items():
        a, b = ser.get("students_in", {}), ser.get("students_out", {})
        ser["students"] = {y: a[y] + b[y] for y in a if y in b and a[y] != "CONFLICT" and b[y] != "CONFLICT"}
        for k in list(ser):
            ser[k] = {y: x for y, x in ser[k].items() if x != "CONFLICT"}
    log["kr_dup_base_year_dropped"] = dup_dropped
    log["kr_zero_as_na"] = read_json(config.CLEAN / "academyinfo_parse_log.json").get("zero_as_na")
    log["kr_money_unit_converted_years"] = sorted(f"{k[0]}:{k[1]}" for k, t in unit_k.items() if t)

    # ------------------------------------------------------------------ 대학별 파일
    by_univ = collections.defaultdict(lambda: collections.defaultdict(list))
    for k, rows in rankings.items():
        for r in rows:
            item = {"ed": k[1], "r": r["rank"]["raw"], "lo": r["rank"]["lo"], "hi": r["rank"]["hi"], "s": r["score"]}
            if k[0] == "arwu_gras":
                item["sub"] = k[2]
            by_univ[r["id"]][k[0]].append(item)
    present = set(by_univ) | set(lei_univ) | set(kr_series) | {e["id"] for e in ent.values() if e.get("kr")}
    for eid in present:
        e = ent[eid]
        rk = {ag: sorted(v, key=lambda x: (x["ed"], x.get("sub", ""))) for ag, v in by_univ[eid].items()}
        lu = {f"{f}|{cnt}": dict(sorted(per.items())) for (f, cnt), per in lei_univ.get(eid, {}).items()}
        prof = {k: e.get(k) for k in ("id", "en", "ko", "ko_src", "kowiki", "aliases", "country", "country_ko", "city",
                                      "lat", "lng", "founded", "website", "ror", "wikidata", "ror_status", "rel", "kr", "unlinked", "src_names")}
        write_json(STAGING / "univ" / f"{eid}.json", {"profile": prof, "rankings": rk, "leiden": lu,
                                                     "kr": {k: dict(sorted(v.items())) for k, v in kr_series.get(eid, {}).items()}})
    log["univ_files"] = len(present)

    # ------------------------------------------------------------------ 검색 색인
    srch = []
    for eid in present:
        e = ent[eid]
        acr = [a for a in e["aliases"] if re.fullmatch(r"[A-Z][A-Za-z&\-]{1,9}", a)]
        alts = [a for a in e["aliases"] if a not in acr][:6]
        kr = e.get("kr") or {}
        current = 0 if (kr and kr.get("status") not in (None, "기존")) or e.get("ror_status") in ("inactive", "withdrawn") else 1
        srch.append([eid, e["ko"], e["en"], e["country"], e.get("city") or kr.get("region"), acr[:4], alts,
                     1 if by_univ.get(eid) or lei_univ.get(eid) else 0, current])
    srch.sort(key=lambda x: (-x[8], -x[7], x[2] or x[1] or ""))
    write_json(STAGING / "search.json", srch)

    # ------------------------------------------------------------------ 국가별 상위권 대학 수 (기관별 따로)
    # 집계 기준: 발표 순위의 하한(lo)이 N 이하 = 'N위 안'. 구간이 N에 걸치면(lo<=N<hi) 따로 센다.
    def ent_country(eid):
        return ent[eid]["country"]
    cc = {}
    RANK_AGS = [a for a in ("arwu", "cwur", "the", "qs") if editions.get((a, None))]
    for ag in RANK_AGS:
        out = {}
        for ed in sorted(editions[(ag, None)]):
            rows = rankings[(ag, ed)]
            per = {}
            for n in THRESHOLDS:
                inside, straddle = collections.Counter(), collections.Counter()
                for r in rows:
                    lo, hi = r["rank"]["lo"], r["rank"]["hi"] or r["rank"]["lo"]
                    if lo is None:
                        continue
                    if hi <= n:
                        inside[ent_country(r["id"]) or "?"] += 1
                    elif lo <= n < hi:
                        straddle[ent_country(r["id"]) or "?"] += 1
                if max([r["rank"]["hi"] or r["rank"]["lo"] or 0 for r in rows]) >= n:
                    per[n] = {"in": dict(inside), "straddle": dict(straddle)}
            out[ed] = {"published": len(rows), "by_n": per}
        cc[ag] = out
    # 라이덴: 피인용 상위 10% 논문 수(분수 계산)의 나라별 합과 비중 — 지표값 합계이며 순위가 아니다
    lei_share = {}
    for p in lei_periods:
        rows = lei_tab[("All sciences", p, "frac")]
        tot = sum(r["Pt10"] or 0 for r in rows)
        agg = collections.Counter()
        for r in rows:
            agg[ent_country(r["id"]) or "?"] += r["Pt10"] or 0
        lei_share[p] = {"total_Pt10": round(tot, 1), "n_univ": len(rows),
                        "by_country": {k: round(v, 1) for k, v in agg.items()}}
    write_json(STAGING / "history" / "country_counts.json", {"thresholds": THRESHOLDS, "focus": FOCUS, "agencies": cc,
                                                           "leiden_pt10": {"periods": lei_periods, "data": lei_share}})

    # ------------------------------------------------------------------ 기관 간 순위 상관(같은 판 연도, 둘 다 개별 순위인 공통 대학)
    def spearman(a, b):
        n = len(a)
        def rk(x):
            o = sorted(range(n), key=lambda i: x[i])
            r = [0.0] * n
            i = 0
            while i < n:
                j = i
                while j + 1 < n and x[o[j + 1]] == x[o[i]]:
                    j += 1
                for t in range(i, j + 1):
                    r[o[t]] = (i + j) / 2 + 1
                i = j + 1
            return r
        ra, rb = rk(a), rk(b)
        ma, mb = sum(ra) / n, sum(rb) / n
        cov = sum((x - ma) * (y - mb) for x, y in zip(ra, rb))
        va = math.sqrt(sum((x - ma) ** 2 for x in ra)); vb = math.sqrt(sum((y - mb) ** 2 for y in rb))
        return cov / (va * vb) if va and vb else None
    corr = []
    import itertools
    for a1, a2 in itertools.combinations(RANK_AGS, 2):
        for ed in sorted(set(editions[(a1, None)]) & set(editions[(a2, None)])):
            A = {r["id"]: r["rank"]["lo"] for r in rankings[(a1, ed)] if not r["rank"]["band"] and r["rank"]["lo"]}
            C = {r["id"]: r["rank"]["lo"] for r in rankings[(a2, ed)] if not r["rank"]["band"] and r["rank"]["lo"]}
            common = sorted(set(A) & set(C))
            if len(common) >= 30:
                corr.append({"edition": ed, "pair": [a1, a2], "n": len(common),
                             "rho": round(spearman([A[i] for i in common], [C[i] for i in common]), 3),
                             "pts": [[i, A[i], C[i]] for i in common]})
    write_json(STAGING / "analysis" / "rank_correlation.json", corr)

    # ------------------------------------------------------------------ 한국 대학 집계(대학알리미, 4년제 '대학' 본교·분교 모두, 해당 연도 값 있는 대학만)
    kr_agg = collections.defaultdict(lambda: collections.defaultdict(lambda: collections.defaultdict(list)))
    for eid, ser in kr_series.items():
        kr = ent[eid].get("kr") or {}
        groups = ["전체", kr.get("capital") or "?", kr.get("estab") or "?"]
        for key, per in ser.items():
            for y, x in per.items():
                for g in groups:
                    kr_agg[key][g][y].append(x)
    SUM_KEYS = {"students", "students_in", "foreign", "intake", "faculty", "research_ext", "research_int",
                "applicants", "entrants", "graduates", "employed", "registered", "dropouts", "patent_dom", "patent_intl",
                "tech_transfer_n", "tech_transfer_fee", "edu_spend_total", "scholarship_total", "recruit"}
    out = {}
    for key, gs in kr_agg.items():
        out[key] = {}
        for g, ys in gs.items():
            out[key][g] = {y: {"n": len(x), "median": round(statistics.median(x), 2),
                               **({"sum": round(sum(x), 1)} if key in SUM_KEYS else {})} for y, x in sorted(ys.items())}
    write_json(STAGING / "korea" / "aggregate.json", out)

    # ------------------------------------------------------------------ 메타
    countries_present = {ent[i]["country"] for i in present if ent[i]["country"]}
    ag_years = {}
    for (ag, sub), eds in editions.items():
        if sub is None:
            ag_years[ag] = sorted(eds)
    ag_years["arwu_gras"] = sorted({e for (ag, s), eds in editions.items() if ag == "arwu_gras" for e in eds})
    ag_years["leiden"] = [2026]
    subjects = {code: {**subj_name.get(code, {}), "editions": sorted(eds)} for (ag, code), eds in editions.items() if ag == "arwu_gras"}
    kr_years = sorted({y for s in kr_series.values() for per in s.values() for y in per})
    meta = {"collected_at": config.COLLECTED_AT,
            "counts": {"universities": len(present), "countries": len(countries_present),
                       "agencies": len([a for a in ("arwu", "cwur", "the", "qs", "leiden", "joongang", "hankyung") if ag_years.get(a)]),
                       "ranked_universities": len([i for i in present if by_univ.get(i) or lei_univ.get(i)]),
                       "kr_universities": len([i for i in present if ent[i].get("kr")])},
            "years": {"min": min(min(v) for v in ag_years.values() if v), "max": max(max(v) for v in ag_years.values() if v)},
            "agency_editions": ag_years, "gras_subjects": subjects,
            "leiden": {"edition": 2026, "periods": lei_periods, "fields": lei_fields, "field_slugs": fslug},
            "kr_years": kr_years,
            "kr_breaks": read_json(config.DATA / "manual" / "kr_breaks.json"),
            "methodology": METHOD,
            "countries": {k: COUNTRIES[k] for k in sorted(countries_present) if k in COUNTRIES}}
    write_json(STAGING / "meta.json", meta)
    write_json(config.DATA / "build_log.json", dict(log), compact=False)
    from . import findings
    findings.main()
    from . import atlas_index   # ATLAS INDEX 2.0(자체 평가모형)
    atlas_index.main()
    from . import atlas21_analysis, atlas21_history
    atlas21_analysis.main(STAGING)
    atlas21_history.main(STAGING)
    from . import atlas21_source_review
    atlas21_source_review.main(STAGING)
    # Other beta outputs must be deliberately regenerated for the same snapshot.
    # Keep reviewed candidates only while the input-matrix fingerprint is unchanged.
    reviewed = config.RELEASE / "atlas21"
    fresh = STAGING / "atlas21"
    copy_reviewed_beta(reviewed, fresh)
    print(json.dumps(dict(log), ensure_ascii=False)[:2000])


if __name__ == "__main__":
    main()
