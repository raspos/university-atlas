"""데이터 감사. staging 을 검사하고 docs/AUDIT_REPORT.md·data/audit.json 을 쓴다.
blocking 오류가 있으면 종료 코드 1 — publish 하지 않는다(마지막 정상 배포본 유지)."""
import collections, json, re, statistics, sys, urllib.request, random
from pathlib import Path
from . import config
from .common import read_json, parse_rank, norm_name

ST = config.DATA / "staging"


def main(check_urls=True):
    res = {"blocking": [], "warnings": [], "info": {}, "checks": []}
    meta = read_json(ST / "meta.json")
    RANKED = [a for a in ("arwu", "cwur", "the", "qs") if meta["agency_editions"].get(a)]
    links = read_json(config.CLEAN / "links.json")
    ror = {o["ror"]: o for o in read_json(config.CLEAN / "ror.json")}

    def check(no, name, ok, detail, blocking=True):
        res["checks"].append({"no": no, "name": name, "ok": ok, "detail": detail})
        if not ok:
            (res["blocking"] if blocking else res["warnings"]).append(f"[{no}] {name}: {detail}")

    # 1. 대학 ID 중복 — 검색 색인과 파일이 1:1인지
    srch = read_json(ST / "search.json")
    ids = [s[0] for s in srch]
    files = {p.stem for p in (ST / "univ").glob("*.json")}
    dup = [i for i, c in collections.Counter(ids).items() if c > 1]
    check(1, "대학 ID 중복", not dup and set(ids) == files, f"검색 {len(ids)}건, 파일 {len(files)}개, 중복 {len(dup)}")

    # 2. 잘못된 대학명 연결 — 같은 출처에서 서로 다른 기관(slug)이 한 엔티티로 묶이고 같은 판에 함께 나온 경우
    per_ed = collections.defaultdict(list)
    for ag in RANKED:
        for ed in meta["agency_editions"][ag]:
            rows = read_json(ST / "rankings" / ag / f"{ed}.json")
            c = collections.Counter(r["id"] for r in rows)
            for i, n in c.items():
                if n > 1:
                    per_ed[ag].append((ed, i, n))
    for sub, info in meta["gras_subjects"].items():
        for ed in info["editions"]:
            rows = read_json(ST / "rankings" / "arwu_gras" / sub / f"{ed}.json")
            for i, n in collections.Counter(r["id"] for r in rows).items():
                if n > 1:
                    per_ed["arwu_gras"].append((sub, ed, i, n))
    check(2, "한 판 안에서 같은 대학이 두 번 나옴(잘못된 연결)", not any(per_ed.values()),
          {k: v[:10] for k, v in per_ed.items()} or "없음")

    # 3. 국가 불일치 — 원자료 국가와 ROR 국가
    mism = []
    for k, v in links.items():
        if v["ror"] and v.get("iso") and v["ror"] in ror and ror[v["ror"]]["country"] != v["iso"]:
            mism.append((k, v["name"], v["iso"], ror[v["ror"]]["country"]))
    check(3, "원자료 국가 ↔ ROR 국가", not mism, f"{len(mism)}건 {mism[:10]}")

    # 4. 평가 연도 — 판 연도 범위와 판마다 결과 수
    bad_years = []
    exp = {"arwu": (2003, 2026), "cwur": (2012, 2026), "the": (2011, 2026)}
    for ag, (a, b) in exp.items():
        eds = meta["agency_editions"][ag]
        if eds != list(range(a, b + 1)):
            bad_years.append((ag, eds))
    check(4, "평가 연도(판) 연속성", not bad_years, bad_years or "ARWU 2003–2026, CWUR 2012–2026 모두 있음")

    # 5·6. 공동 순위·순위 구간 — 원본 표기 보존, 구간을 한 숫자로 바꾸지 않았는지, 공동 순위 다음 순위가 건너뛰는지
    band_err, tie_err, unparsed = [], [], []
    for ag in RANKED:
        for ed in meta["agency_editions"][ag]:
            rows = read_json(ST / "rankings" / ag / f"{ed}.json")
            for r in rows:
                pr = parse_rank(r["r"])
                if pr is None or pr.get("unparsed"):
                    unparsed.append((ag, ed, r["r"]))
                elif pr["band"] and (r["hi"] == r["lo"]):
                    band_err.append((ag, ed, r["r"]))
                elif not pr["band"] and r["hi"] != r["lo"]:
                    band_err.append((ag, ed, r["r"]))
            exact = [r["lo"] for r in rows if r["lo"] is not None and r["hi"] == r["lo"]]
            c = collections.Counter(exact)
            pos = 1
            for rank in sorted(c):
                if rank != pos and rank < max(exact):
                    tie_err.append((ag, ed, rank, pos))
                    break
                pos += c[rank]
    check(5, "공동 순위 다음 순위 건너뛰기(1,2,2,4)", not tie_err, tie_err[:10] or "모든 판 정상", blocking=False)
    check(6, "순위 구간 보존(중간값 변환 없음)", not band_err and not unparsed, f"구간 오류 {len(band_err)}, 해석 불가 {unparsed[:5]}")

    # 7. 단위 변환 — 대학알리미 금액: 변환 후 연도 간 중앙값이 10배 이상 뛰지 않는지
    agg = read_json(ST / "korea" / "aggregate.json")
    unit_err = []
    for key in ("tuition", "edu_spend", "scholarship", "research_ext_pf", "tech_transfer_fee"):
        ser = agg.get(key, {}).get("전체", {})
        ys = sorted(ser, key=int)
        for a, b in zip(ys, ys[1:]):
            m1, m2 = ser[a]["median"], ser[b]["median"]
            if m1 and m2 and (m2 / m1 > 5 or m1 / m2 > 5):
                unit_err.append((key, a, b, m1, m2))
    check(7, "단위 변환(천원↔원)", not unit_err, unit_err or "금액 항목 중앙값 연속")

    # 8. 누락 — 판마다 결과 수가 직전 판의 절반 아래로 줄지 않는지 / 대학알리미 지표의 연도 공백
    miss = []
    for ag in RANKED:
        prev = None
        for ed in meta["agency_editions"][ag]:
            n = len(read_json(ST / "rankings" / ag / f"{ed}.json"))
            if prev and n < prev * 0.5:
                miss.append((ag, ed, n, prev))
            prev = n
    gaps = {}
    for key, gs in agg.items():
        ys = sorted(int(y) for y in gs.get("전체", {}))
        hole = [y for y in range(ys[0], ys[-1] + 1) if y not in ys] if ys else []
        if hole:
            gaps[key] = hole
    check(8, "누락 데이터", not miss, miss or "판별 결과 수 정상")
    res["info"]["kr_year_gaps"] = gaps
    if gaps:
        res["warnings"].append(f"[8] 대학알리미 지표 연도 공백: {gaps}")

    # 9. 비정상적 순위 급변(정보) — 개별 순위끼리 100계단 이상
    jumps = []
    for ag in RANKED:
        for ed in meta["agency_editions"][ag]:
            for r in read_json(ST / "rankings" / ag / f"{ed}.json"):
                if r.get("c") is not None and abs(r["c"]) >= 100:
                    jumps.append((ag, ed, r["id"], r["p"], r["r"]))
    res["info"]["rank_jumps_100plus"] = len(jumps)
    res["info"]["rank_jumps_sample"] = jumps[:30]

    # 10. 원본 ↔ 서비스 표시값 — 원본 파일을 다시 읽어 표본 대학의 순위·점수 대조
    mism10 = []
    keymap = read_json(config.DATA / "keymap.json")
    sample_slugs = ["harvard-university", "seoul-national-university", "the-university-of-tokyo", "tsinghua-university",
                    "korea-advanced-institute-of-science-and-technology-kaist", "yonsei-university", "korea-university",
                    "peking-university", "national-university-of-singapore", "university-of-oxford"]
    random.seed(7)
    for ed in random.sample(meta["agency_editions"]["arwu"], 8) + [2026, 2003]:
        raw = json.loads((config.RAW_SMALL / "arwu" / f"arwu_{ed}.json").read_text(encoding="utf-8"))["data"]["rankings"]
        rel = read_json(ST / "rankings" / "arwu" / f"{ed}.json")
        for slug in sample_slugs + [x["univUp"] for x in random.sample(raw, 15)]:
            src = next((x for x in raw if x["univUp"] == slug), None)
            if not src:
                continue
            eid = keymap.get(f"arwu:{slug}")
            uf = next((r for r in rel if r["id"] == eid and r["r"] == src["ranking"]), None)
            if not uf or (src.get("score") not in (None, "") and float(src["score"]) != uf["s"]):
                mism10.append((ed, slug, src["ranking"], uf))
    res["info"]["sample_compared"] = "ARWU 10개 판 × 표본 약 25곳"
    check(10, "원본 ↔ 배포값 대조(표본)", not mism10, mism10[:10] or "표본 전부 일치")

    # 11. 방법론 단절 — 단절 판에는 순위 변동을 계산하지 않았는지
    brk_err = []
    for ag in RANKED:
        brks = {c["edition"] for c in meta["methodology"][ag]["changes"] if c.get("break")}
        for ed in brks:
            p = ST / "rankings" / ag / f"{ed}.json"
            if p.exists() and any(r.get("c") is not None for r in read_json(p)):
                brk_err.append((ag, ed))
    check(11, "방법론 단절 판의 변동 미계산", not brk_err, brk_err or "단절 판 모두 변동 없음 처리")

    # 12. 출처 URL 유효성
    urls = set()
    for ag, m in meta["methodology"].items():
        for k in ("methodology_url", "home_url"):
            if m.get(k):
                urls.add(m[k])
    urls |= {"https://doi.org/10.5281/zenodo.23597012", "https://www.academyinfo.go.kr/main/main0830/main0830.do",
             "https://www.data.go.kr/data/15118998/fileData.do", "https://ror.org/04h9pn542"}
    bad = []
    if check_urls:
        for u in sorted(urls):
            try:
                req = urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0 (link check)"})
                code = urllib.request.urlopen(req, timeout=30).status
            except urllib.error.HTTPError as e:
                code = e.code
            except Exception as e:
                code = str(e)[:40]
            if code != 200:
                bad.append((u, code))
    check(12, "출처 URL", not bad, bad or f"{len(urls)}개 모두 200", blocking=False)

    # 라이덴은 순위를 발표하지 않으므로 라이덴 표에 순위 필드를 만들지 않았는지
    own = []
    for p in (ST / "leiden").rglob("*.json"):
        if any(("rank" in r or "r" in r) for r in read_json(p)[:3]):
            own.append(str(p))
    check(13, "라이덴 표에 순위 필드 없음(지표값만)", not own, own[:5] or "없음")

    # 10-2. CWUR·GRAS·대학알리미·라이덴 원본 ↔ 배포값 대조(표본)
    import re as _re, html as _html
    from .parse_sources import _cells, _open_xlsx, TREND_FIELDS
    m2 = []
    for ed in random.sample(meta["agency_editions"]["cwur"], 5):
        t = (config.RAW_SMALL / "cwur" / f"cwur_{ed}.html").read_text(encoding="utf-8", errors="ignore")
        tbl = t[t.find("<table"):t.find("</table>", t.find("<table"))]
        trs = _re.findall(r"<tr>(.*?)</tr>", tbl.split("</thead>", 1)[1], flags=_re.S)
        rel = read_json(ST / "rankings" / "cwur" / f"{ed}.json")
        for tr in random.sample(trs, 12):
            c = _cells(tr)
            sid = (c[1][1] or _re.sub(r"[^a-z0-9]+", "-", norm_name(c[1][0])).strip("-")).lower()
            eid = keymap.get(f"cwur:{sid}")
            rk = c[0][0].split("|")[0].strip()
            if not any(r["id"] == eid and r["r"] == rk for r in rel):
                m2.append(("cwur", ed, c[1][0], rk))
    for sub in random.sample(sorted(meta["gras_subjects"]), 6):
        ed = random.choice(meta["gras_subjects"][sub]["editions"])
        raw = json.loads((config.RAW_SMALL / "arwu" / "gras" / f"{sub}_{ed}.json").read_text(encoding="utf-8"))["data"]["rankings"]
        rel = read_json(ST / "rankings" / "arwu_gras" / sub / f"{ed}.json")
        for x in random.sample(raw, min(8, len(raw))):
            k = x["univUp"] or "n-" + _re.sub(r"[^a-z0-9]+", "-", norm_name(x["univNameEn"])).strip("-")
            ks = [keymap.get(f"arwu:{k}"), keymap.get(f"arwu:{k}~" + _re.sub(r"[^a-z0-9]+", "-", norm_name(x["univNameEn"])).strip("-"))]
            if not any(r["id"] in ks and r["r"] == x["ranking"] for r in rel):
                m2.append(("gras", sub, ed, x["univNameEn"], x["ranking"]))
    # 대학알리미: 원본 xlsx 에서 표본 행을 읽어 대학 파일 값과 비교(단위 변환·결측 규칙 반영)
    stem, (col, key, _u) = "067_tuition", TREND_FIELDS["067_tuition"][0]
    for stem, key, col in [("067_tuition", "tuition", "평균등록금(전체)"), ("039_employment", "employment", "취업률(%)"),
                           ("019_students", "students_in", "재학생(정원내)"), ("075_research_fund", "research_ext", "교외 합계")]:
        wb, _ = _open_xlsx(config.RAW_SMALL / "academyinfo_trend" / f"{stem}.xlsx")
        ws = wb.worksheets[0]; ws.reset_dimensions()
        it = ws.iter_rows(values_only=True); head = [str(h).strip() if h else h for h in next(it)]
        ci, yi, cd = head.index(col), head.index("공시연도"), head.index("학교코드")
        rows = [r for r in it if r and r[0]]
        cnt = collections.Counter((r[cd], r[yi]) for r in rows)
        for r in random.sample(rows, 25):
            if cnt[(r[cd], r[yi])] > 1 or r[ci] in (None, "", "0", 0):
                continue
            eid = keymap.get(f"academyinfo:{r[cd]}")
            u = read_json(ST / "univ" / f"{eid}.json")["kr"].get(key, {})
            got = u.get(str(int(r[yi])))
            want = float(r[ci])
            if key == "tuition" and want < 100000:
                want *= 1000
            if got is None or abs(float(got) - want) > 0.6:
                m2.append(("academyinfo", stem, r[cd], r[yi], r[ci], got))
    # 라이덴: 정제본 표본 ↔ 배포 표
    lei = read_json(config.CLEAN / "leiden_2026.json")["rows"]
    for x in random.sample([r for r in lei if r["field"] == "All sciences" and r["frac"] == 1], 20):
        rel = read_json(ST / "leiden" / "all-sciences" / "frac" / f"{x['period'].replace('–', '-')}.json")
        eid = keymap.get(f"leiden:{x['ror']}")
        y = next((r for r in rel if r["id"] == eid), None)
        if not y or y["P"] != x["P"] or y["Pt10"] != x["P_top_10"]:
            m2.append(("leiden", x["univ"], x["period"]))
    for ed in random.sample(meta["agency_editions"].get("the", []), min(5, len(meta["agency_editions"].get("the", [])))):
        raw = json.loads((config.RAW_SMALL / "the" / f"the_{ed}.json").read_text(encoding="utf-8"))["data"]
        rel = read_json(ST / "rankings" / "the" / f"{ed}.json")
        for x in random.sample([y for y in raw if str(y["rank"]).strip().lower() != "reporter"], 12):
            sid = ((x.get("url") or "").rstrip("/").rsplit("/", 1)[-1]).lower()
            eid = keymap.get(f"the:{sid}")
            if not any(r["id"] == eid and r["r"] == str(x["rank"]).strip() for r in rel):
                m2.append(("the", ed, x["name"], x["rank"]))
    check(10.2, "원본 ↔ 배포값 대조(CWUR·GRAS·THE·대학알리미·라이덴 표본)", not m2, m2[:10] or "표본 전부 일치")

    # 14. 연도 보존 — 정제본에 있던 대학알리미 연도가 배포본에서 통째로 빠지지 않았는지
    vals = read_json(config.CLEAN / "academyinfo_values.json")
    cy = collections.defaultdict(set)
    for v in vals:
        if v["value"] is not None:
            cy[v["key"]].add(v["year"])
    dropped = set(read_json(config.DATA / "build_log.json").get("kr_year_dropped_mostly_zero", []))
    lost = {k: sorted(y for y in ys - {int(y) for y in agg.get(k, {}).get("전체", {})} if f"{k}:{y}" not in dropped) for k, ys in cy.items()}
    lost = {k: v for k, v in lost.items() if v}
    check(14, "대학알리미 연도 보존(정제본 → 배포본)", not lost, lost or "모든 지표 연도 보존")

    # 15. 국가별 상위권 대학 수 — 원본 ARWU 파일과 ROR 국가로 독립 재계산
    cc = read_json(ST / "history" / "country_counts.json")["agencies"]["arwu"]
    bad15 = []
    for ed in (2003, 2010, 2018, 2026):
        raw = json.loads((config.RAW_SMALL / "arwu" / f"arwu_{ed}.json").read_text(encoding="utf-8"))["data"]["rankings"]
        for n in (10, 100):
            c = collections.Counter()
            for x in raw:
                pr = parse_rank(x["ranking"])
                if (pr["hi"] or pr["lo"]) <= n:
                    k = x["univUp"] or "n-" + _re.sub(r"[^a-z0-9]+", "-", norm_name(x["univNameEn"])).strip("-")
                    eid = keymap.get(f"arwu:{k}")
                    prof = read_json(ST / "univ" / f"{eid}.json")["profile"]
                    c[prof["country"] or "?"] += 1
            pub = cc[str(ed)]["by_n"][str(n)]["in"]
            if dict(c) != pub:
                bad15.append((ed, n))
    check(15, "국가별 상위권 대학 수 재계산(ARWU 4개 판 × 10·100위)", not bad15, bad15 or "일치")

    # 16. 발견 제목 수치 독립 재계산 — ARWU 원자료의 국가 문자열만으로(식별 계층을 거치지 않음)
    REG = {"United States": "US", "China": "CN", "Japan": "JP", "South Korea": "KR"}
    fnd = {f["id"]: f for f in read_json(ST / "findings.json")}
    bad16 = []
    for ed in (meta["agency_editions"]["arwu"][0], meta["agency_editions"]["arwu"][-1]):
        raw = json.loads((config.RAW_SMALL / "arwu" / f"arwu_{ed}.json").read_text(encoding="utf-8"))["data"]["rankings"]
        c500 = collections.Counter(REG.get(x["region"]) for x in raw if (parse_rank(x["ranking"])["hi"] or 0) <= 500)
        row = next((d for d in fnd["power-shift"]["chart"]["data"] if d["ed"] == ed), None)
        if not row or row["US"] != c500["US"] or row["CN"] != c500["CN"]:
            bad16.append((ed, dict(c500), row))
        arow = next((d for d in fnd["asia"]["chart"]["data"] if d["ed"] == ed), None)
        if not arow or arow["JP"] != c500["JP"] or arow["KR"] != c500["KR"]:
            bad16.append(("asia", ed, dict(c500), arow))
    check(16, "발견 수치 독립 재계산(ARWU 원자료 국가 문자열)", not bad16, bad16 or "첫 판·최신 판 미·중·일·한 500위 안 대학 수 일치")

    # 17. 대학알리미 교차 대조 — 따로 받은 '대학주요정보'(main2130) 2026 공시값과 추이 파일 값
    mi = config.RAW_SMALL / "academyinfo" / "main2130_2026_02.json"
    if mi.exists():
        rows = json.loads(mi.read_text(encoding="utf-8"))["resultList"]
        pairs = {"ae_tn": ("tuition", 1000), "fr_fd_ct": ("foreign", 1), "et_st_ct": ("students", 1)}
        n_cmp, diff = 0, []
        for r in rows:
            eid = keymap.get(f"academyinfo:{r['schl_id']}")
            if not eid:
                continue
            kr = read_json(ST / "univ" / f"{eid}.json")["kr"]
            for col, (key, mult) in pairs.items():
                if r.get(f"{col}_year") != "2026":
                    continue
                a = float(r[col] or 0) * mult
                b = kr.get(key, {}).get("2026")
                if a and b is not None:
                    n_cmp += 1
                    if abs(a - b) > max(1.0, 0.002 * a) and not (key == "tuition" and abs(a - b) < 100):
                        diff.append((r["lst_kor_schl_nm"], key, a, b))
        res["info"]["academyinfo_cross_check"] = {"compared": n_cmp, "differ": len(diff), "sample": diff[:10]}
        check(17, "대학알리미 교차 대조(대학주요정보 2026 ↔ 공시 추이)", len(diff) <= max(3, n_cmp * 0.01),
              f"비교 {n_cmp}건, 차이 {len(diff)}건 {diff[:5]}", blocking=False)

    # 18. ATLAS INDEX 감사
    ap = ST / "atlas" / "ranking.json"
    if ap.exists():
        AR = read_json(ap); AM = read_json(ST / "atlas" / "model.json"); AE = read_json(ST / "atlas" / "excluded.json")
        prob = []
        wsum = sum(AM["weights"]["consensus_available"].values())
        if abs(wsum - 1) > 1e-6:
            prob.append(f"가중치 합 {wsum}")
        doms = collections.Counter(i["key"] for i in AM["indicators"])
        if any(c > 1 for c in doms.values()):
            prob.append("한 지표가 두 영역에 중복")
        nulls = [u["name"] for u in AR["univ"] if any(v is None for v in u["values"].values())]
        if nulls:
            prob.append(f"평가 대학 중 결측값 {len(nulls)}곳(대체값 없이 평가됨)")
        if any(not e.get("reason") for e in AE):
            prob.append("사유 없는 제외")
        # 독립 재계산: 저장된 Z점수 → 영역 평균 → 가중합 → 순위가 저장된 순위와 같은지
        import numpy as _np
        ind = {i["key"]: i["domain"] for i in AM["indicators"]}
        w = AM["weights"]["consensus_available"]
        sc = []
        for u in AR["univ"]:
            dsum = collections.defaultdict(list)
            for k, z in u["z"].items():
                dsum[ind[k]].append(z)
            sc.append(sum(w[d] * _np.mean(v) for d, v in dsum.items()))
        order = _np.argsort(-_np.array(sc), kind="stable")
        rr = {}
        prev, pr = None, 0
        for pos, i in enumerate(order):
            s_ = round(float(sc[i]), 9)
            if s_ != prev:
                pr, prev = pos + 1, s_
            rr[i] = pr
        bad_rank = [AR["univ"][i]["name"] for i in range(len(sc)) if rr[i] != AR["univ"][i]["rank"]]
        if bad_rank:
            prob.append(f"재계산 순위 불일치 {len(bad_rank)}곳 {bad_rank[:3]}")
        res["info"]["atlas"] = {"evaluated": AR["n"], "excluded": len(AE), "weights_sum": round(wsum, 6), "seed": AM["montecarlo"]["seed"]}
        check(18, "ATLAS INDEX(가중치 합·지표 중복·결측 대체 없음·제외 사유·독립 재계산)", not prob, prob or f"{AR['n']}개 대학 전부 재계산 순위 일치")

    # 연결 현황
    st = collections.Counter((v["source"], "linked" if v["ror"] else v["basis"].split(":")[0]) for v in links.values())
    res["info"]["link_stats"] = {f"{a}|{b}": n for (a, b), n in sorted(st.items())}
    res["info"]["counts"] = meta["counts"]
    res["info"]["build_log"] = read_json(config.DATA / "build_log.json")
    (config.DATA / "audit.json").write_text(json.dumps(res, ensure_ascii=False, indent=1, default=str), encoding="utf-8")
    write_report(res, meta)
    print("blocking", len(res["blocking"]), "warnings", len(res["warnings"]))
    for b in res["blocking"]:
        print("BLOCK", b[:300])
    for w in res["warnings"]:
        print("WARN", w[:300])
    return 1 if res["blocking"] else 0


def write_report(res, meta):
    L = ["# 데이터 감사 보고서", "", f"- 수집 기준일: {meta['collected_at']}", f"- 판정: {'통과' if not res['blocking'] else '차단'}"
         f" (차단 {len(res['blocking'])}건, 경고 {len(res['warnings'])}건)", ""]
    L += ["## 검사 결과", "", "| 번호 | 항목 | 결과 | 내용 |", "|---|---|---|---|"]
    for c in res["checks"]:
        d = c["detail"] if isinstance(c["detail"], str) else json.dumps(c["detail"], ensure_ascii=False, default=str)
        L.append(f"| {c['no']} | {c['name']} | {'정상' if c['ok'] else '오류'} | {d[:300]} |")
    L += ["", "## 수록 규모", "", "```", json.dumps(res["info"]["counts"], ensure_ascii=False, indent=1), "```",
          "", "## 대학 식별 연결 현황(출처|상태: 건수)", "", "```", json.dumps(res["info"]["link_stats"], ensure_ascii=False, indent=1), "```",
          "", f"## 순위 100계단 이상 변동(개별 순위끼리, 정보): {res['info']['rank_jumps_100plus']}건", "",
          "", "## 경고", ""] + [f"- {w}" for w in res["warnings"]] + ["", "## 빌드 기록", "", "```",
          json.dumps(res["info"]["build_log"], ensure_ascii=False, indent=1)[:4000], "```"]
    (config.DOCS / "AUDIT_REPORT.md").write_text("\n".join(L), encoding="utf-8")


if __name__ == "__main__":
    sys.exit(main(check_urls="--no-urls" not in sys.argv))
