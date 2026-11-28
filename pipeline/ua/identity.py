"""대학 식별 체계 구축.

원칙: 이름이 비슷하다는 이유로 합치지 않는다.
연결 순서 ① 수기 지정(data/manual/matches.json) ② 원자료가 준 ROR(라이덴) ③ 같은 나라 안에서
정규화한 이름이 ROR 이름(공식명·라벨·별칭) 하나와만 정확히 일치. 그 밖은 연결하지 않고 검토 목록에 남긴다.
"""
import collections, json, re
from . import config
from .common import norm_name, read_json, write_json

COUNTRY_ALIASES = {
    "USA": "US", "United States": "US", "UK": "GB", "United Kingdom": "GB", "South Korea": "KR", "Korea": "KR",
    "China": "CN", "Hong Kong": "HK", "China-Hong Kong": "HK", "Hong Kong SAR": "HK", "China-Taiwan": "TW",
    "Taiwan": "TW", "Macau": "MO", "Macao": "MO", "China-Macau": "MO", "China-Macao": "MO", "Russia": "RU",
    "Russian Federation": "RU", "Czech Republic": "CZ", "Czechia": "CZ", "Iran": "IR", "Turkey": "TR",
    "Türkiye": "TR", "Viet Nam": "VN", "Vietnam": "VN", "Slovak Republic": "SK", "Slovakia": "SK",
    "Netherlands": "NL", "The Netherlands": "NL", "UAE": "AE", "United Arab Emirates": "AE",
    "Saudi Arabia": "SA", "Egypt": "EG", "Brunei": "BN", "Brunei Darussalam": "BN", "Syria": "SY",
    "Palestine": "PS", "North Macedonia": "MK", "Macedonia": "MK", "Moldova": "MD", "Venezuela": "VE",
    "Tanzania": "TZ", "Bolivia": "BO", "Ivory Coast": "CI", "Côte d'Ivoire": "CI", "Cote d'Ivoire": "CI",
    "Laos": "LA", "Puerto Rico": "PR", "Kosovo": "XK", "Bosnia and Herzegovina": "BA", "Bosnia-Herzegovina": "BA",
    "Trinidad and Tobago": "TT", "Republic of Ireland": "IE", "Ireland": "IE", "Luxembourg": "LU",
    "Kazakhstan": "KZ", "Kyrgyzstan": "KG", "Reunion": "RE", "Réunion": "RE", "Greenland": "GL",
    "Guadeloupe": "GP", "New Caledonia": "NC", "French Polynesia": "PF", "Northern Cyprus": "CY",
    "Congo": "CG", "Democratic Republic of the Congo": "CD", "DR Congo": "CD", "Eswatini": "SZ", "Swaziland": "SZ",
    "Cape Verde": "CV", "Faroe Islands": "FO", "Curacao": "CW", "Curaçao": "CW", "Bermuda": "BM", "Guam": "GU",
}


def build_country_map(ror_orgs, ref):
    m = dict(COUNTRY_ALIASES)
    for iso, c in ref.items():
        m.setdefault(c["en"], iso)
    return m


def load():
    ror = read_json(config.CLEAN / "ror.json")
    by_id = {o["ror"]: o for o in ror}
    idx = collections.defaultdict(set)
    idx_old = collections.defaultdict(set)
    for o in ror:
        target = idx if o["status"] == "active" else idx_old
        for n in o["names"]:
            if "acronym" in n["t"]:
                continue
            target[(o["country"], norm_name(n["v"]))].add(o["ror"])
    return by_id, idx, idx_old


def variants(name):
    """정해진 표기 변형만 만든다(유사도 추정 없음). (규칙 이름, 변형 이름)."""
    out = []
    n = name.strip()
    m = re.fullmatch(r"(.+?)\s*\(([^()]+)\)", n)
    if m:
        out.append(("drop_paren", m.group(1)))
    for sep in (r"\s+[-–]\s+", r"\s+at\s+"):
        if re.search(sep, n):
            out.append(("campus_comma", re.sub(sep, ", ", n, count=1)))
            out.append(("campus_space", re.sub(sep, " ", n, count=1)))
    if re.search(r"(ue|oe|ae)", n):
        out.append(("de_umlaut", n.replace("ue", "ü").replace("oe", "ö").replace("ae", "ä")))
    if " | " in n:
        out.append(("drop_after_bar", n.split(" | ")[0]))
    if re.search(r"\bUniv\b", n):
        out.append(("expand_univ", re.sub(r"\bUniv\b", "University", n)))
    return out


def pick(cands, by_id):
    """후보가 여럿이면 교육기관만 남겨 하나일 때만 인정."""
    if len(cands) == 1:
        return next(iter(cands)), "ror_name_exact"
    edu = {c for c in cands if "education" in by_id[c]["types"]}
    if len(edu) == 1:
        return next(iter(edu)), "ror_name_exact_edu"
    return None, f"ambiguous:{len(cands)}"


def main():
    by_id, idx, idx_old = load()
    ref = read_json(config.DATA / "reference" / "countries.json")
    cmap = build_country_map(None, ref)
    manual_p = config.DATA / "manual" / "matches.json"
    manual = read_json(manual_p) if manual_p.exists() else {}
    acr = collections.defaultdict(set)
    for o in by_id.values():
        if o["status"] == "active" and "education" in o["types"]:
            for n in o["names"]:
                if "acronym" in n["t"]:
                    acr[(o["country"], n["v"])].add(o["ror"])

    # ---- 라이덴: 원자료가 ROR 을 준다
    leiden = read_json(config.CLEAN / "leiden_2026.json")["rows"]
    leiden_names = {}
    links, queue = {}, []
    for r in leiden:
        key = f"leiden:{r['ror']}"
        if key in links:
            continue
        ok = r["ror"] in by_id
        links[key] = {"source": "leiden", "src_id": r["ror"], "name": r["univ"], "country_src": r["country"],
                      "ror": r["ror"] if ok else None, "basis": "source_ror" if ok else "source_ror_not_in_dump"}
        if ok:
            leiden_names[(by_id[r["ror"]]["country"], norm_name(r["univ"]))] = r["ror"]

    def match(source, src_id, name, country_txt):
        m = match1(source, src_id, name, country_txt)
        if not m["ror"] and m.get("iso") == "CN" and m["basis"] != "manual":
            # 일부 원자료(CWUR 최근 판)는 홍콩·마카오 대학 소재지를 'China'로 적는다. ROR 은 HK·MO 로 둔다.
            for alt in ("Hong Kong", "Macau"):
                m2 = match1(source, src_id, name, alt)
                if m2["ror"]:
                    m2["basis"] += "+cn_to_" + m2["iso"]
                    return m2
        return m

    def match1(source, src_id, name, country_txt):
        key = f"{source}:{src_id}"
        iso = cmap.get(country_txt.strip()) if country_txt else None
        if key in manual:
            m = manual[key]
            return {"ror": m.get("ror"), "basis": "manual", "iso": iso or m.get("country"), "note": m.get("note")}
        if iso is None:
            return {"ror": None, "basis": "country_unmapped", "iso": None}
        nn = norm_name(name)
        if (iso, nn) in leiden_names:
            return {"ror": leiden_names[(iso, nn)], "basis": "leiden_name_exact", "iso": iso}
        c = idx.get((iso, nn))
        if c:
            got, why = pick(c, by_id)
            return {"ror": got, "basis": why, "iso": iso}
        for rule, v in variants(name):
            vn = norm_name(v)
            if (iso, vn) in leiden_names:
                return {"ror": leiden_names[(iso, vn)], "basis": f"variant_exact:{rule}", "iso": iso}
            c = idx.get((iso, vn))
            if c:
                got, why = pick(c, by_id)
                if got:
                    return {"ror": got, "basis": f"variant_exact:{rule}", "iso": iso}
        # 통폐합·개명으로 비활성이 된 ROR 기록(그 기관 자신의 기록)과 정확히 일치
        c = idx_old.get((iso, nn))
        if c and len(c) == 1:
            return {"ror": next(iter(c)), "basis": "ror_inactive_exact", "iso": iso}
        # 약칭 단독 표기(예: KAIST): 그 나라 교육기관 중 약칭이 하나뿐일 때만
        if re.fullmatch(r"[A-Z][A-Z&]{2,9}", name.strip()):
            c = acr.get((iso, name.strip()), set())
            if len(c) == 1:
                return {"ror": next(iter(c)), "basis": "acronym_unique_edu", "iso": iso}
        return {"ror": None, "basis": "no_exact_name", "iso": iso}

    # ---- ARWU (종합 + GRAS): slug 가 연도 사이 같은 기관을 가리킨다
    arwu = read_json(config.CLEAN / "arwu_overall.json")["rows"] + read_json(config.CLEAN / "arwu_gras.json")["rows"]
    seen, years, names = {}, collections.defaultdict(set), collections.defaultdict(dict)
    for r in sorted(arwu, key=lambda x: -x["edition"]):
        seen.setdefault(r["slug"], r)
        names[r["slug"]].setdefault(r["name"], r["region"])
        if "subject" not in r:
            years[f"arwu:{r['slug']}"].add(r["edition"])
    for slug, r in seen.items():
        m = None
        for nm, rg in names[slug].items():   # 최신 표기부터, 그 slug 가 쓴 모든 표기로 시도
            m = match("arwu", slug, nm, rg)
            if m["ror"]:
                break
        links[f"arwu:{slug}"] = {"source": "arwu", "src_id": slug, "name": r["name"], "country_src": r["region"], **m}

    # ---- CWUR: 2012·2013판은 slug 가 없어 이름으로 키를 만든다
    cw = read_json(config.CLEAN / "cwur.json")["rows"]
    seen, cnames = {}, collections.defaultdict(dict)
    for r in sorted(cw, key=lambda x: -x["edition"]):
        sid = (r["slug"] or re.sub(r"[^a-z0-9]+", "-", norm_name(r["name"])).strip("-")).lower()
        r["_sid"] = sid
        seen.setdefault(sid, r)
        cnames[sid].setdefault(r["name"], r["location"])
        years[f"cwur:{sid}"].add(r["edition"])
    for sid, r in seen.items():
        m = None
        for nm, loc in cnames[sid].items():
            m = match("cwur", sid, nm, loc)
            if m["ror"]:
                break
        links[f"cwur:{sid}"] = {"source": "cwur", "src_id": sid, "name": r["name"], "country_src": r["location"], **m}

    # ---- THE·QS: 원자료의 기관 slug 를 키로(연도 사이 같은 기관), 최신 표기부터 모든 표기로 시도
    for src, fname, loc_key in (("the", "the.json", "location"), ("qs", "qs.json", "location")):
        fp = config.CLEAN / fname
        if not fp.exists():
            continue
        seen_s, snames = {}, collections.defaultdict(dict)
        for r in sorted(read_json(fp)["rows"], key=lambda x: -x["edition"]):
            sid = (r.get("slug") or re.sub(r"[^a-z0-9]+", "-", norm_name(r["name"])).strip("-")).lower()
            seen_s.setdefault(sid, r)
            snames[sid].setdefault(r["name"], r.get(loc_key))
            years[f"{src}:{sid}"].add(r["edition"])
        for sid, r in seen_s.items():
            m = None
            for nm, loc in snames[sid].items():
                m = match(src, sid, nm, loc)
                if m["ror"]:
                    break
            links[f"{src}:{sid}"] = {"source": src, "src_id": sid, "name": r["name"], "country_src": r.get(loc_key), **m}

    # ---- 대학알리미: 한국어 이름 ↔ ROR 한국어 라벨 (본교만)
    ko_idx = collections.defaultdict(set)
    for o in by_id.values():
        if o["country"] == "KR" and o["status"] == "active":
            for n in o["names"]:
                if n["lang"] == "ko" or re.search(r"[가-힣]", n["v"]):
                    ko_idx[n["v"].replace(" ", "")].add(o["ror"])
    # 위키데이터 한국어 라벨(ROR 이 준 위키데이터 ID 경유)도 같은 방식으로 대조한다
    wd_p = config.RAW_SMALL / "wikidata" / "labels.json"
    wd = read_json(wd_p) if wd_p.exists() else {}
    ko_wd = collections.defaultdict(set)
    for o in by_id.values():
        if o["country"] == "KR" and o["status"] == "active" and o.get("wikidata") in wd and wd[o["wikidata"]].get("ko"):
            ko_wd[wd[o["wikidata"]]["ko"].replace(" ", "")].add(o["ror"])
    schools = read_json(config.CLEAN / "academyinfo_schools.json")
    for s in schools:
        key = f"academyinfo:{s['code']}"
        years[key] = {int(y) for y in s["names"]}
        if key in manual:
            m = manual[key]
            links[key] = {"source": "academyinfo", "src_id": s["code"], "name": s["name"], "country_src": "KR",
                          "iso": "KR", "ror": m.get("ror"), "basis": "manual", "note": m.get("note")}
            continue
        got, why = None, "not_main_campus"
        if s.get("campus") == "본교":
            cand = set()
            for nm in {s["name"], re.sub(r"\(.*?\)$", "", s["name"])}:
                cand |= ko_idx.get(nm.replace(" ", ""), set())
            if not cand and s["name"].startswith("국립"):
                # 2023년 이후 교명에 '국립'을 붙인 대학: ROR 한국어 라벨이 옛 교명인 경우
                cand = ko_idx.get(s["name"][2:].replace(" ", ""), set())
                if len(cand) == 1:
                    why = "ror_ko_label_drop_gukrip"
            if not cand:
                for nm in {s["name"], re.sub(r"\(.*?\)$", "", s["name"])}:
                    cand |= ko_wd.get(nm.replace(" ", ""), set())
                if len(cand) == 1:
                    why = "wikidata_ko_label_exact"
            if len(cand) == 1:
                got = next(iter(cand))
                why = why if why in ("ror_ko_label_drop_gukrip", "wikidata_ko_label_exact") else "ror_ko_label_exact"
            elif cand:
                got, why = pick(cand, by_id)
            else:
                why = "no_ko_label"
        links[key] = {"source": "academyinfo", "src_id": s["code"], "name": s["name"], "country_src": "KR",
                      "iso": "KR", "ror": got, "basis": why}

    # 같은 출처의 서로 다른 기관이 같은 ROR 로 묶이면(충돌) 둘 다 풀고 검토로 보낸다
    by_src_ror = collections.defaultdict(list)
    for k, v in links.items():
        if v["ror"]:
            by_src_ror[(v["source"], v["ror"])].append(k)
    # 단, 같은 판(연도)에 함께 나온 적이 없으면 같은 기관의 옛 이름·옛 코드로 보고(ROR 이 그 이름을 그 기관 이름으로 등재) 연결을 유지하되 기록한다
    conflicts, renames = [], []
    for (src, ror_id), ks in by_src_ror.items():
        if len(ks) > 1 and src != "leiden":
            ys = [years.get(k, set()) for k in ks]
            disjoint = all(not (ys[i] & ys[j]) for i in range(len(ks)) for j in range(i + 1, len(ks))) and all(ys)
            rec = {"source": src, "ror": ror_id, "keys": ks, "names": [links[k]["name"] for k in ks],
                   "years": [sorted(y) for y in ys]}
            if disjoint:
                renames.append(rec)
                for k in ks:
                    links[k]["basis"] += "+disjoint_years"
                continue
            # 공식 표기(ROR display·한국어 라벨)와 정확히 같은 이름 하나만 연결을 남기고 나머지는 푼다
            o = by_id[ror_id]
            official = {norm_name(n["v"]) for n in o["names"] if "ror_display" in n["t"] or n["lang"] == "ko"}
            keep = [k for k in ks if links[k]["basis"] == "manual"] or [k for k in ks if norm_name(links[k]["name"]) in official]
            rec["kept"] = keep[0] if len(keep) == 1 else None
            conflicts.append(rec)
            for k in ks:
                if k == rec["kept"]:
                    links[k]["basis"] += "+kept_official_name"
                    continue
                links[k]["ror"] = None
                links[k]["basis"] = "conflict_same_ror"
    for k, v in links.items():
        if not v["ror"]:
            queue.append({"key": k, **v})
    write_json(config.CLEAN / "links.json", links)
    write_json(config.DATA / "review" / "match_queue.json", queue, compact=False)
    write_json(config.DATA / "review" / "match_conflicts.json", conflicts, compact=False)
    write_json(config.DATA / "review" / "match_renames.json", renames, compact=False)
    stat = collections.Counter((v["source"], "linked" if v["ror"] else v["basis"].split(":")[0]) for v in links.values())
    for k in sorted(stat):
        print(k, stat[k])


if __name__ == "__main__":
    main()
