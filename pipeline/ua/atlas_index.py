"""ATLAS INDEX — DataBrew 대한민국 대학 경쟁력 평가모형 (2.0).

원천 데이터: 대학알리미 공시데이터 추이(공공누리 1유형), OpenAlex(CC0, ROR 연결).
기존 평가기관 순위는 점수 계산에 쓰지 않는다(가중치 설계와 비교·검증에만 쓴다).
결측은 0으로 채우지 않는다. 모든 대학에 같은 지표·같은 가중치를 쓰고, 핵심 지표가 하나라도 없으면 평가에서 제외하고 사유를 남긴다.
출력: data/staging/atlas/*.json (validate·publish 를 거쳐 web/public/data/atlas)
"""
import collections, itertools, json, math
import numpy as np
from scipy import stats
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
from . import config
from .common import read_json, write_json
from .citations import citation_indicators

ST = config.DATA / "staging" / "atlas"
BASE_YEAR = 2025           # 취업률이 있는 최신 공시연도
PAST_YEARS = [2024, 2022, 2020, 2015]   # 전년 대비, MOMENTUM 3·5·10년
OA_WINDOW = {2025: "2021-2024", 2024: "2020-2023", 2022: "2018-2021", 2020: "2016-2019", 2015: "2011-2014"}
SEED = 20261203
MIN_STUDENTS = 300         # 정원내 재학생 300명 미만은 1인당 지표가 크게 흔들려 제외

DOMAINS = ["research", "education", "outcomes", "sustainability", "international"]
DOMAIN_KO = {"research": "연구성과", "education": "교육 여건·성과", "outcomes": "졸업생 취업·학생 성과",
             "sustainability": "지속가능성", "international": "국제화", "reputation": "평판조사", "awards": "교수·동문 수상",
             "size": "규모 보정", "industry": "산학협력", "value": "등록금 대비 교육 투자"}

# 지표: (키, 영역, 방향, 로그 변환, 한국어 이름, 단위)
INDICATORS = [
    ("sci_pf", "research", 1, True, "전임교원 1인당 SCI급 논문", "편"),
    ("dom_pf", "research", 1, True, "전임교원 1인당 국내 논문", "편"),
    ("res_ext_pf", "research", 1, True, "전임교원 1인당 교외 연구비", "천원"),
    ("res_int_pf", "research", 1, True, "전임교원 1인당 교내 연구비", "천원"),
    ("oa_pptop10", "research", 1, False, "피인용 상위 10% 논문 비율(OpenAlex, 분야 정규화)", "%"),
    ("oa_pptop1", "research", 1, False, "피인용 상위 1% 논문 비율(OpenAlex, 분야 정규화)", "%"),
    ("edu_spend", "education", 1, True, "학생 1인당 교육비", "원"),
    ("faculty_ratio", "education", 1, False, "전임교원 확보율(학생정원 기준)", "%"),
    ("scholarship", "education", 1, True, "재학생 1인당 장학금", "원"),
    ("dorm", "education", 1, False, "기숙사 수용률", "%"),
    ("building_ratio", "education", 1, False, "교사시설 확보율(재학생 기준)", "%"),
    ("employment", "outcomes", 1, False, "졸업생 취업률", "%"),
    ("advance_rate", "outcomes", 1, False, "졸업생 진학률", "%"),
    ("fill_rate", "sustainability", 1, False, "신입생 충원율(정원내)", "%"),
    ("enrolled_fill", "sustainability", 1, False, "재학생 충원율(정원내)", "%"),
    ("dropout", "sustainability", -1, False, "중도탈락률", "%"),
    ("growth5", "sustainability", 1, False, "정원내 재학생 5년 증감률", "%"),
    ("foreign_ratio", "international", 1, True, "외국인 유학생 비율", "%"),
]
MONEY = {"res_ext_pf", "res_int_pf", "edu_spend", "scholarship"}   # 같은 해 중앙값 대비로 바꿔 명목 상승을 지운다
EXCLUDED_INDICATORS = [
    ("평판조사", "공식 평판조사 원자료를 확보하지 못함(대체 지표로 메우지 않음)"),
    ("교수·동문 학술상 수상", "대학별 수상 실적 원자료 미확보"),
    ("기술이전 수입·특허(산학협력)", "공시 행이 없는 대학이 46~61곳(0인지 미공시인지 구분 불가)"),
    ("수익용 기본재산 확보율·법정부담금 부담률(재정)", "사립대만 해당해 공통 지표로 쓸 수 없음"),
    ("유지취업률·창업 성과·외국인 교원 비율·산학협력 연구비", "대학알리미 공시데이터 추이에서 제공되지 않음"),
    ("전임교원 1인당 학생 수", "전임교원 확보율과 같은 양을 거꾸로 잰 것이라 중복 반영 방지를 위해 제외"),
]


# ---------------------------------------------------------------- 자료 준비
def load_panel():
    vals = read_json(config.CLEAN / "academyinfo_values.json")
    schools = {s["code"]: s for s in read_json(config.CLEAN / "academyinfo_schools.json")}
    links = read_json(config.CLEAN / "links.json")
    v = collections.defaultdict(dict)   # (code, year) -> key -> value
    multi = collections.Counter((r["code"], r["year"], r["key"]) for r in vals if r["value"] is not None)
    off = collections.defaultdict(collections.Counter)
    for r in vals:
        if r["base_year"] is not None:
            off[r["file"]][r["year"] - int(r["base_year"])] += 1
    main_off = {f: c.most_common(1)[0][0] for f, c in off.items()}
    for r in vals:
        if r["value"] is None:
            continue
        if multi[(r["code"], r["year"], r["key"])] > 1 and r["base_year"] is not None and r["year"] - int(r["base_year"]) != main_off[r["file"]]:
            continue
        val = r["value"]
        if r["key"] in ("tuition", "edu_spend", "edu_spend_total", "scholarship", "scholarship_total") and val < (1e5 if "total" not in r["key"] else 1e9):
            val = val * 1000   # 천원 단위 해(2019·2020년 이전) → 원
        v[(r["code"], r["year"])][r["key"]] = val
    ror_of = {v_["src_id"]: v_["ror"] for v_ in links.values() if v_["source"] == "academyinfo" and v_["ror"]}
    oa_p = config.RAW_SMALL / "openalex" / "kr_counts.json"
    oa = read_json(oa_p) if oa_p.exists() else {}
    return v, schools, ror_of, oa


def build_units(schools):
    """평가 단위: 일반대학(학교종류 '대학교'). 제2~4캠퍼스는 대표학교(본교)에 합치고, 분교는 따로 둔다."""
    unit_of, members = {}, collections.defaultdict(list)
    for code, s in schools.items():
        if s.get("kind") != "대학교" or s.get("status") != "기존":
            continue
        camp = s.get("campus")
        if camp in ("본교", "분교"):
            unit_of[code] = code
        elif camp and "캠퍼스" in camp and s.get("rep") in schools and schools[s["rep"]].get("campus") == "본교":
            unit_of[code] = s["rep"]
        else:
            unit_of[code] = code
    for c, u in unit_of.items():
        members[u].append(c)
    return members


def wmean(pairs):
    pairs = [(x, w) for x, w in pairs if x is not None and w]
    sw = sum(w for _, w in pairs)
    return sum(x * w for x, w in pairs) / sw if sw else None


def unit_indicators(v, members, unit, year, ror_of, oa):
    """한 단위·한 해의 지표. 합칠 수 있는 것은 분자·분모를 더하고, 비율만 있는 것은 알맞은 분모로 가중평균한다."""
    rows = [v.get((c, year), {}) for c in members]
    if not any(rows):
        return None
    S = lambda k: sum(r[k] for r in rows if k in r) if any(k in r for r in rows) else None
    stu_in, stu_out = S("students_in"), S("students_out")
    stu_tot = (stu_in or 0) + (stu_out or 0) if stu_in is not None else None
    fac = S("faculty")
    fp = S("faculty_papers")
    out = {"students": stu_in, "students_total": stu_tot, "faculty": fac, "intake": S("intake")}
    out["sci_pf"] = S("papers_sci") / fp if fp and S("papers_sci") is not None else None
    out["dom_pf"] = wmean([(r.get("papers_dom_pf"), r.get("faculty_papers")) for r in rows])
    out["res_ext_pf"] = S("research_ext") / fac if fac and S("research_ext") is not None else None
    out["res_int_pf"] = S("research_int") / fac if fac and S("research_int") is not None else None
    out["edu_spend"] = wmean([(r.get("edu_spend"), (r.get("students_in") or 0) + (r.get("students_out") or 0)) for r in rows])
    out["faculty_ratio"] = wmean([(r.get("faculty_ratio"), r.get("students_in")) for r in rows])
    out["scholarship"] = wmean([(r.get("scholarship"), (r.get("students_in") or 0) + (r.get("students_out") or 0)) for r in rows])
    out["dorm"] = wmean([(r.get("dorm"), (r.get("students_in") or 0) + (r.get("students_out") or 0)) for r in rows])
    out["building_ratio"] = wmean([(r.get("building_ratio"), (r.get("students_in") or 0) + (r.get("students_out") or 0)) for r in rows])
    out["employment"] = wmean([(r.get("employment"), r.get("graduates")) for r in rows])
    g, a = S("advance_grads"), S("advance_n")
    out["advance_rate"] = 100 * a / g if g else None
    rec, ent = S("recruit"), S("entrants")
    out["fill_rate"] = 100 * ent / rec if rec else None
    out["enrolled_fill"] = wmean([(r.get("enrolled_fill"), r.get("students_in")) for r in rows])
    reg, dro = S("registered"), S("dropouts")
    out["dropout"] = 100 * dro / reg if reg else None
    fo = S("foreign")
    out["foreign_ratio"] = 100 * fo / stu_tot if stu_tot and fo is not None else None
    out["tuition"] = wmean([(r.get("tuition"), r.get("students_in")) for r in rows])
    out["med_quota"] = S("med_quota")
    out["papers_sci"] = S("papers_sci")
    out["research_ext"] = S("research_ext")
    # OpenAlex: ROR 이 있는 단위만(분교는 본교와 분리된 기록이 없어 결측)
    ror = ror_of.get(unit)
    rec_oa = oa.get(ror, {}) if ror else {}
    out.update(citation_indicators(rec_oa, OA_WINDOW.get(year)))
    return out


# ---------------------------------------------------------------- 표준화·모형
def winsor(x, p=1):
    lo, hi = np.nanpercentile(x, p), np.nanpercentile(x, 100 - p)
    return np.clip(x, lo, hi), (float(lo), float(hi))


def transform(table, keys, params=None, year_medians=None):
    """지표 행렬을 방향 맞춤·(돈)중앙값 대비·로그·윈저라이징·Z점수로. params 가 있으면 기준연도 모수를 그대로 쓴다."""
    meta = {k: (d, lg) for k, _, d, lg, *_ in INDICATORS}
    X = np.array([[row[k] for k in keys] for row in table], dtype=float)
    out_params = {}
    Z = np.zeros_like(X)
    for j, k in enumerate(keys):
        x = X[:, j].copy()
        if k in MONEY:
            x = x / year_medians[k]
        d, lg = meta[k]
        if lg:
            x = np.log1p(np.maximum(x, 0) * (100 if k == "foreign_ratio" else 1))
        if params is None:
            xw, (lo, hi) = winsor(x)
            mu, sd = float(np.mean(xw)), float(np.std(xw, ddof=0))
            out_params[k] = {"lo": lo, "hi": hi, "mu": mu, "sd": sd}
        else:
            lo, hi, mu, sd = (params[k][q] for q in ("lo", "hi", "mu", "sd"))
            xw = np.clip(x, lo, hi)
        Z[:, j] = d * (xw - mu) / sd
    return Z, out_params


def domain_scores(Z, keys):
    dom = {k: d for k, d, *_ in INDICATORS}
    D = np.zeros((Z.shape[0], len(DOMAINS)))
    for i, dname in enumerate(DOMAINS):
        idx = [j for j, k in enumerate(keys) if dom[k] == dname]
        D[:, i] = Z[:, idx].mean(axis=1)
    return D


def ranks(score):
    """높을수록 1위, 같은 점수는 같은 순위(1,2,2,4)."""
    order = (-score).argsort(kind="stable")
    r = np.empty(len(score), dtype=int)
    prev, prev_rank = None, 0
    for pos, i in enumerate(order):
        s = round(float(score[i]), 9)
        if s != prev:
            prev_rank, prev = pos + 1, s
        r[i] = prev_rank
    return r


def consensus_weights():
    wm = read_json(config.DATA / "manual" / "atlas_weight_map.json")
    per_ag = {}
    total = collections.Counter()
    for ag, a in wm["agencies"].items():
        s = sum(w for _, _, w in a["items"])
        c = collections.Counter()
        for _, d, w in a["items"]:
            c[d] += 100 * w / s
        per_ag[ag] = dict(c)
        for d, w in c.items():
            total[d] += w / len(wm["agencies"])
    initial = {"research": 42.47, "education": 21.88, "outcomes": 11.25, "reputation": 9.10, "awards": 6.00,
               "sustainability": 5.00, "size": 2.00, "international": 1.50, "industry": 0.80}
    return {k: round(v, 3) for k, v in total.items()}, per_ag, initial


def renorm(w, keep):
    s = sum(w.get(d, 0) for d in keep)
    return {d: (w.get(d, 0) / s if s else 0) for d in keep}


def pca_weights(Z, keys):
    C = np.corrcoef(Z, rowvar=False)
    ev, vec = np.linalg.eigh(C)
    order = ev.argsort()[::-1]
    ev, vec = ev[order], vec[:, order]
    keep = [i for i, e in enumerate(ev) if e > 1] or [0]
    for i in range(vec.shape[1]):
        if vec[:, i].sum() < 0:
            vec[:, i] *= -1
    w = np.zeros(len(keys))
    for i in keep:
        w += (ev[i] / ev[keep].sum()) * vec[:, i] ** 2
    w = w / w.sum()
    pcs = [{"eigen": round(float(ev[i]), 3), "explained": round(float(ev[i] / ev.sum()), 4),
            "loadings": {k: round(float(vec[j, i]), 3) for j, k in enumerate(keys)}} for i in range(min(6, len(keys)))]
    mixed = bool((vec[:, 0] < -0.05).any())
    return dict(zip(keys, w)), pcs, keep, mixed


def entropy_weights(Z, keys):
    X = (Z - Z.min(axis=0)) / (Z.max(axis=0) - Z.min(axis=0) + 1e-12) + 1e-9
    P = X / X.sum(axis=0)
    n = X.shape[0]
    e = -(P * np.log(P)).sum(axis=0) / math.log(n)
    d = 1 - e
    w = d / d.sum()
    return dict(zip(keys, w))


# ---------------------------------------------------------------- 실행
def main():
    ST.mkdir(parents=True, exist_ok=True)
    v, schools, ror_of, oa = load_panel()
    members = build_units(schools)
    keys = [k for k, *_ in INDICATORS]
    ind_meta = {k: {"domain": d, "dir": dr, "log": lg, "ko": ko, "unit": u} for k, d, dr, lg, ko, u in INDICATORS}
    # 피인용(OpenAlex) 지표는 다른 지표가 모두 있는 대학의 90% 이상에서 값이 있을 때만 모형에 넣는다
    OA_KEYS = ["oa_pptop10", "oa_pptop1"]
    _all = keys
    keys = [k for k in _all if k not in OA_KEYS]

    def table_for(year):
        rows, excluded = [], []
        for unit, mem in members.items():
            cur = unit_indicators(v, mem, unit, year, ror_of, oa)
            if cur is None:
                excluded.append({"unit": unit, "reason": "해당 연도 공시 없음"})
                continue
            past = unit_indicators(v, mem, unit, year - 5, ror_of, oa)
            cur["growth5"] = 100 * (cur["students"] / past["students"] - 1) if past and past.get("students") and cur.get("students") else None
            if not cur.get("students") or cur["students"] < MIN_STUDENTS:
                excluded.append({"unit": unit, "reason": f"정원내 재학생 {MIN_STUDENTS}명 미만(1인당 지표 불안정)"})
                continue
            miss = [ind_meta[k]["ko"] for k in keys if cur.get(k) is None]
            if miss:
                excluded.append({"unit": unit, "reason": "핵심 지표 결측: " + ", ".join(miss)})
                continue
            cur["unit"] = unit
            rows.append(cur)
        return rows, excluded

    def name_of(u):
        s = schools[u]
        return s["name"]

    pre, _ = table_for(BASE_YEAR)
    oa_cov = (sum(1 for r in pre if r.get("oa_pptop10") is not None) / len(pre)) if pre else 0
    oa_used = oa_cov >= 0.9
    if oa_used:
        keys = _all
    else:
        EXCLUDED_INDICATORS.insert(0, ("피인용 상위 10%·1% 논문 비율(OpenAlex)",
                                       f"수집이 끝나지 않아 다른 지표가 모두 있는 대학 중 {oa_cov:.0%}만 값이 있음(기준 90%) — 수집 완료 후 포함"))
    base, excl = table_for(BASE_YEAR)
    med = {k: float(np.median([r[k] for r in base])) for k in MONEY}
    Z, params = transform(base, keys, year_medians=med)
    D = domain_scores(Z, keys)
    n = len(base)

    # ---- 기술통계·이상치·상관·다중공선성
    desc = {}
    for j, k in enumerate(keys):
        x = np.array([r[k] for r in base], dtype=float)
        q1, q3 = np.percentile(x, [25, 75])
        iqr = q3 - q1
        desc[k] = {"n": int(len(x)), "mean": float(np.mean(x)), "sd": float(np.std(x, ddof=1)), "min": float(x.min()),
                   "p25": float(q1), "median": float(np.median(x)), "p75": float(q3), "max": float(x.max()),
                   "skew": float(stats.skew(x)), "kurtosis": float(stats.kurtosis(x)),
                   "outliers_iqr": int(((x < q1 - 3 * iqr) | (x > q3 + 3 * iqr)).sum()),
                   "winsor": [params[k]["lo"], params[k]["hi"]], "log": ind_meta[k]["log"]}
    rho = stats.spearmanr(Z).statistic
    corr = {"keys": keys, "spearman": np.round(rho, 3).tolist()}
    R = np.corrcoef(Z, rowvar=False)
    try:
        vif = np.diag(np.linalg.inv(R))
    except np.linalg.LinAlgError:
        vif = np.full(len(keys), np.nan)
    high_pairs = [(keys[i], keys[j], round(float(rho[i, j]), 3)) for i in range(len(keys)) for j in range(i + 1, len(keys)) if abs(rho[i, j]) >= 0.8]

    # ---- 가중치
    cons_all, per_ag, initial = consensus_weights()
    w_cons = renorm(cons_all, DOMAINS)
    w_equal = {d: 1 / len(DOMAINS) for d in DOMAINS}
    pca_w, pcs, pc_keep, pc_mixed = pca_weights(Z, keys)
    ent_w = entropy_weights(Z, keys)

    def score_domain_w(Dm, w):
        return Dm @ np.array([w[d] for d in DOMAINS])

    def score_ind_w(Zm, w):
        return Zm @ np.array([w[k] for k in keys])

    models = {
        "consensus": {"ko": "CONSENSUS", "desc": "5개 평가기관 세부 지표를 공통 영역으로 재분류해 같은 비중으로 합친 가중치(확보한 영역만, 합 100%로 재조정)",
                      "weights": w_cons, "level": "domain", "score": score_domain_w(D, w_cons)},
        "equal": {"ko": "EQUAL WEIGHT", "desc": "5개 평가 영역에 같은 가중치", "weights": w_equal, "level": "domain", "score": score_domain_w(D, w_equal)},
        "pca": {"ko": "PCA", "desc": "주성분 분석(고윳값 1 초과 성분의 설명력 × 적재량 제곱)으로 정한 통계적 지표 가중치", "weights": pca_w, "level": "indicator", "score": score_ind_w(Z, pca_w)},
        "entropy": {"ko": "ENTROPY", "desc": "지표값의 정보량(엔트로피)으로 정한 변별력 가중치", "weights": ent_w, "level": "indicator", "score": score_ind_w(Z, ent_w)},
        "objective": {"ko": "OBJECTIVE", "desc": "평판조사를 뺀 객관적 실적 모형. 평판·수상 원자료가 없어 CONSENSUS 와 같은 지표·가중치가 되며 결과도 같다",
                      "weights": w_cons, "level": "domain", "score": score_domain_w(D, w_cons), "same_as": "consensus"},
    }
    # 규모 보정: (가) 1인당 지표만(기본) (나) 규모 영역(총량 지표)을 따로 둔 경우
    size_raw = np.array([[math.log1p(r["papers_sci"] or 0), math.log1p(r["research_ext"] or 0), math.log1p(r["students"])] for r in base])
    size_z = ((size_raw - size_raw.mean(0)) / size_raw.std(0)).mean(1)
    w_size = renorm(cons_all, DOMAINS + ["size"])
    size_score = score_domain_w(D, {d: w_size[d] for d in DOMAINS}) + w_size["size"] * size_z
    models["consensus_size"] = {"ko": "CONSENSUS + 규모 영역", "desc": "규모 보정을 독립 영역(총 SCI 논문·총 교외연구비·재학생 수의 로그)으로 둔 비교용 변형",
                                "weights": w_size, "level": "domain", "score": size_score}

    for m in models.values():
        sc = m["score"]
        m["rank"] = ranks(sc)
        m["t"] = 50 + 10 * (sc - sc.mean()) / sc.std()

    # ---- 표준화 방식 비교(CONSENSUS 기준)
    def alt_consensus(Zalt):
        return score_domain_w(domain_scores(Zalt, keys), w_cons)
    X = np.array([[r[k] for k in keys] for r in base], dtype=float)
    pct = np.zeros_like(X)
    for j, k in enumerate(keys):
        pct[:, j] = ind_meta[k]["dir"] * stats.rankdata(X[:, j]) / n
    noz = np.zeros_like(X)
    for j, k in enumerate(keys):
        x = X[:, j] / (med[k] if k in MONEY else 1)
        noz[:, j] = ind_meta[k]["dir"] * (x - x.mean()) / x.std()
    nolog = np.zeros_like(X)
    for j, k in enumerate(keys):
        x = X[:, j] / (med[k] if k in MONEY else 1)
        xw, _ = winsor(x)
        nolog[:, j] = ind_meta[k]["dir"] * (xw - xw.mean()) / xw.std()
    base_c = models["consensus"]["score"]
    norm_cmp = {}
    for label, alt in (("백분위 순위 표준화", pct), ("로그·윈저라이징 없이 Z점수", noz), ("윈저라이징만(로그 없음)", nolog)):
        sc = alt_consensus(alt)
        norm_cmp[label] = {"spearman": round(float(stats.spearmanr(base_c, sc).statistic), 4),
                           "kendall": round(float(stats.kendalltau(base_c, sc).statistic), 4),
                           "max_rank_shift": int(np.abs(ranks(base_c) - ranks(sc)).max())}

    # ---- 모형 간 순위 상관
    mk = list(models)
    model_corr = [{"a": a, "b": b, "spearman": round(float(stats.spearmanr(models[a]["score"], models[b]["score"]).statistic), 4),
                   "kendall": round(float(stats.kendalltau(models[a]["score"], models[b]["score"]).statistic), 4)}
                  for a, b in itertools.combinations(mk, 2)]

    # ---- 민감도: 영역 가중치를 하나씩 ±50%(상대) 바꾸고 재조정
    base_rank = models["consensus"]["rank"]
    sens = []
    for d in DOMAINS:
        for f in (0.5, 1.5):
            w = dict(w_cons)
            w[d] *= f
            w = renorm(w, DOMAINS)
            r = ranks(score_domain_w(D, w))
            sens.append({"domain": d, "factor": f, "spearman": round(float(stats.spearmanr(base_rank, r).statistic), 4),
                         "mean_abs_shift": round(float(np.abs(r - base_rank).mean()), 2), "max_shift": int(np.abs(r - base_rank).max())})

    # ---- 몬테카를로: CONSENSUS 가중치를 중심으로 한 디리클레 분포(집중도 100)
    rng = np.random.default_rng(SEED)
    alpha = np.array([w_cons[d] for d in DOMAINS]) * 100
    W = rng.dirichlet(alpha, size=10000)
    allr = np.zeros((10000, n), dtype=np.int32)
    for i in range(10000):
        allr[i] = ranks(D @ W[i])
    mc = {"draws": 10000, "seed": SEED, "alpha": dict(zip(DOMAINS, np.round(alpha, 2).tolist()))}

    # ---- 군집
    sil = {}
    best_k, best_s, best_lab = None, -1, None
    for k in range(3, 7):
        km = KMeans(n_clusters=k, n_init=20, random_state=SEED).fit(D)
        s = float(silhouette_score(D, km.labels_))
        sil[k] = round(s, 4)
        if s > best_s:
            best_k, best_s, best_lab, best_cent = k, s, km.labels_, km.cluster_centers_
    cluster_info = []
    for c in range(best_k):
        cen = best_cent[c]
        top = [DOMAINS[i] for i in np.argsort(cen)[::-1]]
        level = "상위" if cen.mean() > 0.3 else "하위" if cen.mean() < -0.3 else "중위"
        label = (f"{level}권 · {DOMAIN_KO[top[0]]} 강점" if cen[DOMAINS.index(top[0])] > 0.3 else f"{level}권 · {DOMAIN_KO[top[0]]} 상대 강점") if cen.max() - cen.min() > 0.4 else f"{level}권 · 고른 구성"
        cluster_info.append({"id": c, "n": int((best_lab == c).sum()), "label": label,
                             "centroid": {d: round(float(cen[i]), 3) for i, d in enumerate(DOMAINS)}})

    # ---- 구조 요인: 의대, 설립, 소재지, 규모, 과학기술특성화
    def attrs(u):
        s = schools[u]
        return {"estab": s.get("estab"), "capital": s.get("capital"), "region": s.get("region"), "campus": s.get("campus"),
                "special": any(t in s["name"] for t in ("과학기술원", "포항공과", "한국에너지공과"))}
    struct = []
    T = models["consensus"]["t"]
    groups = {
        "의대 보유": [((r.get("med_quota") or 0) > 0) for r in base],
        "국공립": [attrs(r["unit"])["estab"] in ("국공립", "국립대법인", "특별법국립", "특별법법인") for r in base],
        "수도권": [attrs(r["unit"])["capital"] == "수도권" for r in base],
        "과학기술 특성화": [attrs(r["unit"])["special"] for r in base],
        "분교": [attrs(r["unit"])["campus"] == "분교" for r in base],
        "재학생 1만 명 이상": [r["students"] >= 10000 for r in base],
    }
    for g, mask in groups.items():
        m = np.array(mask)
        if m.sum() and (~m).sum():
            t = stats.mannwhitneyu(T[m], T[~m])
            struct.append({"factor": g, "n_yes": int(m.sum()), "n_no": int((~m).sum()),
                           "mean_t_yes": round(float(T[m].mean()), 2), "mean_t_no": round(float(T[~m].mean()), 2),
                           "median_rank_yes": float(np.median(base_rank[m])), "median_rank_no": float(np.median(base_rank[~m])),
                           "mannwhitney_p": float(t.pvalue)})
    Xs = np.column_stack([np.ones(n)] + [np.array(groups[g], dtype=float) for g in groups])
    beta, *_ = np.linalg.lstsq(Xs, T, rcond=None)
    pred = Xs @ beta
    r2 = 1 - ((T - pred) ** 2).sum() / ((T - T.mean()) ** 2).sum()
    struct_reg = {"r2": round(float(r2), 4), "coef": {g: round(float(b), 3) for g, b in zip(["상수"] + list(groups), beta)}}

    # ---- MOMENTUM: 기준연도 모수로 과거 연도를 같은 방식으로 재산출(균형 패널)
    mom_scores = {BASE_YEAR: {r["unit"]: (float(models["consensus"]["score"][i]), D[i].tolist()) for i, r in enumerate(base)}}
    mom_excl = {}
    for y in PAST_YEARS:
        rows_y, ex_y = table_for(y)
        mom_excl[y] = len(ex_y)
        if not rows_y:
            continue
        med_y = {k: float(np.median([r[k] for r in rows_y])) for k in MONEY}
        Zy, _ = transform(rows_y, keys, params=params, year_medians=med_y)
        Dy = domain_scores(Zy, keys)
        sy = score_domain_w(Dy, w_cons)
        mom_scores[y] = {r["unit"]: (float(sy[i]), Dy[i].tolist()) for i, r in enumerate(rows_y)}
    sd_base = float(models["consensus"]["score"].std())
    prev_y = PAST_YEARS[0]
    prev_rank = {}
    if mom_scores.get(prev_y):
        us = list(mom_scores[prev_y])
        rr = ranks(np.array([mom_scores[prev_y][u][0] for u in us]))
        prev_rank = dict(zip(us, rr.tolist()))
    momentum = {}
    for y in PAST_YEARS[1:]:
        common = [u for u in mom_scores[BASE_YEAR] if u in mom_scores.get(y, {})]
        momentum[str(BASE_YEAR - y)] = {
            "from": y, "to": BASE_YEAR, "n": len(common),
            "rows": sorted([{"unit": u, "d_score": round(10 * (mom_scores[BASE_YEAR][u][0] - mom_scores[y][u][0]) / sd_base, 2),
                             "d_domain": {d: round(10 * (mom_scores[BASE_YEAR][u][1][i] - mom_scores[y][u][1][i]), 2) for i, d in enumerate(DOMAINS)}}
                            for u in common], key=lambda x: -x["d_score"])}

    # ---- GAP: 기존 평가와 비교(공통 대학)
    keymap = read_json(config.DATA / "keymap.json")
    unit_eid = {r["unit"]: keymap.get(f"academyinfo:{r['unit']}") for r in base}
    eid_unit = {e: u for u, e in unit_eid.items() if e}
    gap = {}
    rk_dir = config.DATA / "staging" / "rankings"
    for ag, ed in (("hankyung", 2025), ("joongang", 2026), ("joongang", 2025), ("the", 2026), ("arwu", 2026), ("cwur", 2026)):
        p = rk_dir / ag / f"{ed}.json"
        if not p.exists():
            continue
        rows = [r for r in read_json(p) if r["id"] in eid_unit and r["lo"]]
        if len(rows) < 8:
            continue
        units = [eid_unit[r["id"]] for r in rows]
        a_order = stats.rankdata([r["lo"] for r in rows])          # 그 평가 안에서 한국 대학끼리의 순서
        idx = {r["unit"]: i for i, r in enumerate(base)}
        atl = stats.rankdata([base_rank[idx[u]] for u in units])
        gap[f"{ag}_{ed}"] = {
            "agency": ag, "edition": ed, "n": len(units),
            "spearman": round(float(stats.spearmanr(a_order, atl).statistic), 4),
            "kendall": round(float(stats.kendalltau(a_order, atl).statistic), 4),
            "rows": [{"unit": u, "agency_rank": r["r"], "agency_order": float(ao), "atlas_order": float(at), "diff": float(ao - at)}
                     for u, r, ao, at in zip(units, rows, a_order, atl)]}

    # ---- DNA: 유사 대학(영역 점수 거리)
    Dt = 50 + 10 * D
    dist = np.sqrt(((Dt[:, None, :] - Dt[None, :, :]) ** 2).sum(-1))

    # ---- 단위별 결과
    univ = []
    for i, r in enumerate(base):
        u = r["unit"]
        a = attrs(u)
        ranks_m = {m: int(models[m]["rank"][i]) for m in models}
        col = allr[:, i]
        near = [base[j]["unit"] for j in np.argsort(dist[i])[1:6]]
        univ.append({
            "unit": u, "eid": unit_eid.get(u), "name": name_of(u), "members": members[u],
            "estab": a["estab"], "capital": a["capital"], "region": a["region"], "campus": a["campus"], "special": a["special"],
            "med": (r.get("med_quota") or 0) > 0, "students": r["students"],
            "score": round(float(models["consensus"]["t"][i]), 2), "rank": int(base_rank[i]),
            "prev_rank": prev_rank.get(u), "prev_n": len(prev_rank),
            "domains": {d: round(float(Dt[i, k]), 2) for k, d in enumerate(DOMAINS)},
            "model_ranks": ranks_m, "model_scores": {m: round(float(models[m]["t"][i]), 2) for m in models},
            "mc": {"median": float(np.median(col)), "p5": int(np.percentile(col, 5)), "p95": int(np.percentile(col, 95)),
                   "best": int(col.min()), "worst": int(col.max()),
                   "top10": round(float((col <= 10).mean()), 4), "top20": round(float((col <= 20).mean()), 4), "top50": round(float((col <= 50).mean()), 4)},
            "cluster": int(best_lab[i]), "similar": near,
            "values": {k: (float(r[k]) if r[k] is not None else None) for k in keys},
            "z": {k: float(Z[i, j]) for j, k in enumerate(keys)},
            "size_z": float(size_z[i]),
            "value_return": round(float(r["edu_spend"] / r["tuition"]), 4) if r.get("tuition") else None,
            "history": {str(y): round(50 + 10 * (mom_scores[y][u][0] - models["consensus"]["score"].mean()) / sd_base, 2)
                        for y in [BASE_YEAR] + PAST_YEARS if u in mom_scores.get(y, {})},
        })
    univ.sort(key=lambda x: x["rank"])
    for e in excl:
        e["name"] = name_of(e["unit"])
        e["estab"] = schools[e["unit"]].get("estab")

    # 시뮬레이터 프리셋: 기관 방식은 기관 가중치를 확보한 영역만 남겨 재조정(공식 결과 재현이 아님)
    presets = {"atlas": {"ko": "ATLAS 기본", "w": w_cons}}
    ag_ko = {"arwu": "ARWU 방식", "the": "THE 방식", "cwur": "CWUR 방식", "joongang": "중앙일보 방식", "hankyung": "한경 방식"}
    for ag, w in per_ag.items():
        kept = renorm(w, DOMAINS)
        presets[ag] = {"ko": ag_ko[ag], "w": kept, "dropped": {d: round(w[d], 2) for d in w if d not in DOMAINS and w[d] > 0}}
    presets.update({
        "research": {"ko": "연구 중심", "w": renorm({"research": 60, "education": 15, "outcomes": 10, "sustainability": 10, "international": 5}, DOMAINS)},
        "jobs": {"ko": "취업 중심", "w": renorm({"research": 10, "education": 20, "outcomes": 50, "sustainability": 15, "international": 5}, DOMAINS)},
        "teaching": {"ko": "교육 중심", "w": renorm({"research": 10, "education": 50, "outcomes": 20, "sustainability": 15, "international": 5}, DOMAINS)},
        "norep": {"ko": "평판 제외", "w": w_cons, "note": "평판조사 원자료가 없어 ATLAS 기본과 같음"},
        "value": {"ko": "등록금 대비 성과 중심", "w": renorm({"research": 15, "education": 15, "outcomes": 30, "sustainability": 10, "international": 0, "value": 30}, DOMAINS + ["value"])},
    })
    vr = np.array([u["value_return"] or np.nan for u in univ], dtype=float)
    vz = (np.log(vr) - np.nanmean(np.log(vr))) / np.nanstd(np.log(vr))
    for u, z in zip(univ, vz):
        u["domains"]["value"] = round(float(50 + 10 * z), 2) if not np.isnan(z) else None

    write_json(ST / "ranking.json", {"year": BASE_YEAR, "n": n, "domains": DOMAINS, "domain_ko": DOMAIN_KO, "univ": univ,
                                     "clusters": cluster_info, "presets": presets})
    write_json(ST / "model.json", {
        "year": BASE_YEAR, "n_evaluated": n, "n_excluded": len(excl), "min_students": MIN_STUDENTS,
        "openalex": {"coverage": round(oa_cov, 4), "used": oa_used},
        "indicators": [{"key": k, **ind_meta[k], "desc": desc[k], "vif": round(float(vif[j]), 3)} for j, k in enumerate(keys)],
        "excluded_indicators": [{"name": a, "reason": b} for a, b in EXCLUDED_INDICATORS],
        "weights": {"initial": initial, "reclassified_all": cons_all, "per_agency": per_ag, "consensus_available": w_cons,
                    "pca": {k: float(x) for k, x in pca_w.items()}, "entropy": {k: float(x) for k, x in ent_w.items()},
                    "size_variant": w_size},
        "models": {m: {"ko": x["ko"], "desc": x["desc"], "level": x["level"], "same_as": x.get("same_as"),
                       "weights": {k: float(w) for k, w in x["weights"].items()}} for m, x in models.items()},
        "pca": {"components": pcs, "kept": pc_keep, "pc1_mixed_signs": pc_mixed},
        "corr": corr, "high_corr_pairs": high_pairs, "normalization": norm_cmp, "model_corr": model_corr,
        "sensitivity": sens, "montecarlo": mc, "clusters": {"k": best_k, "silhouette": sil}, "structure": struct, "structure_reg": struct_reg,
        "transform_params": params, "money_medians": med,
        "momentum_excluded": mom_excl,
    })
    write_json(ST / "excluded.json", excl)
    write_json(ST / "momentum.json", momentum)
    write_json(ST / "gap.json", gap)
    # 대학별 데이터 충족률은 평가 제외 대학까지 같은 지표 집합으로 공개한다.
    coverage = []
    reasons = {e["unit"]: e["reason"] for e in excl}
    for unit, mem in members.items():
        cur = unit_indicators(v, mem, unit, BASE_YEAR, ror_of, oa) or {}
        past = unit_indicators(v, mem, unit, BASE_YEAR - 5, ror_of, oa)
        cur["growth5"] = 100 * (cur["students"] / past["students"] - 1) if past and past.get("students") and cur.get("students") else None
        missing = [key for key in keys if cur.get(key) is None]
        coverage.append({"unit": unit, "name": name_of(unit), "required": len(keys), "available": len(keys) - len(missing),
                         "coverage": round(100 * (len(keys) - len(missing)) / len(keys), 2),
                         "evaluated": unit not in reasons, "reason": reasons.get(unit), "missing": missing,
                         "ror": ror_of.get(unit), "oa_works": cur.get("oa_works")})
    from .atlas_delivery import generate
    generate(ST, coverage)
    from .atlas_method import write_method
    write_method(ST, config.DOCS / "ATLAS_METHOD.md")
    print("evaluated", n, "excluded", len(excl), "k", best_k, "top5", [(u["rank"], u["name"], u["score"]) for u in univ[:5]])


if __name__ == "__main__":
    main()
