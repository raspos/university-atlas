"""배포 데이터에서 직접 계산한 '발견' — 제목의 수치는 모두 계산값이다. staging/findings.json 에 쓴다.
데이터가 바뀌면 문장도 바뀐다. 계산 결과가 가설과 다르면 그 결과대로 쓴다."""
import json
from .common import read_json, write_json
from . import config

ST = config.DATA / "staging"


def n_in(cc, ag, ed, n, iso):
    d = cc["agencies"][ag].get(str(ed), {}).get("by_n", {}).get(str(n))
    # 구간이 기준선에 걸친 판은 그 기준의 대학 수를 정할 수 없어 비운다(과소 집계 방지)
    if d is None or d["straddle"]:
        return None
    return d["in"].get(iso, 0)


def main():
    cc = read_json(ST / "history" / "country_counts.json")
    meta = read_json(ST / "meta.json")
    corr = read_json(ST / "analysis" / "rank_correlation.json")
    kr = read_json(ST / "korea" / "aggregate.json")
    A = meta["agency_editions"]["arwu"]
    first, last = A[0], A[-1]
    out = []

    # 1. 세계 대학의 권력 이동 — ARWU 500위 안 미국·중국
    series = [{"ed": e, "US": n_in(cc, "arwu", e, 500, "US"), "CN": n_in(cc, "arwu", e, 500, "CN")} for e in A]
    cross = next((s["ed"] for s in series if s["CN"] is not None and s["US"] is not None and s["CN"] > s["US"]), None)
    s_last = series[-1]
    if cross:
        title = f"ARWU 500위 안 중국 대학 {s_last['CN']}곳, {cross}년판에서 처음 미국을 앞섰다"
    else:
        title = f"ARWU 500위 안 중국 대학 {series[0]['CN']}곳 → {s_last['CN']}곳, 미국은 {series[0]['US']}곳 → {s_last['US']}곳"
    out.append({"id": "power-shift", "topic": "세계 대학의 권력 이동", "title": title,
                "chart": {"type": "line", "x": "ed", "series": ["US", "CN"], "data": series},
                "lead": f"{first}년판 ARWU 500위 안에 미국 대학은 {series[0]['US']}곳, 중국 대학은 {series[0]['CN']}곳이었다. "
                        f"{last}년판에서는 미국 {s_last['US']}곳, 중국 {s_last['CN']}곳이다.",
                "method": "ARWU 판별 공식 순위에서 순위 상한이 500 이하인 대학 수. 마지막 구간이 500에 걸친 판(예: 402-503)은 대학 수를 정할 수 없어 비웠다.",
                "sources": ["arwu"], "period": f"{first}–{last}", "link": "/history"})

    # 2. 라이덴 — 피인용 상위 10% 논문 비중
    L = cc["leiden_pt10"]
    p0, p1 = L["periods"][0], L["periods"][-1]
    def share(p, iso):
        d = L["data"][p]
        return round(100 * d["by_country"].get(iso, 0) / d["total_Pt10"], 1)
    out.append({"id": "leiden-share", "topic": "세계 대학의 권력 이동",
                "title": f"피인용 상위 10% 논문 비중, 중국 {share(p0, 'CN')}% → {share(p1, 'CN')}%, 미국 {share(p0, 'US')}% → {share(p1, 'US')}%",
                "chart": {"type": "line", "x": "period", "series": ["US", "CN", "GB", "DE", "JP", "KR"],
                          "data": [{"period": p, **{c: share(p, c) for c in ("US", "CN", "GB", "DE", "JP", "KR")}} for p in L["periods"]]},
                "lead": f"라이덴 랭킹 2026에 실린 {L['data'][p1]['n_univ']:,}개 대학이 낸 피인용 상위 10% 논문(분수 계산)을 나라별로 더했다. "
                        f"{p0}년 논문에서 {p1}년 논문 사이의 변화다.",
                "method": "라이덴 수록 대학 합계 중 비중. 세계 전체 논문 중 비중이 아니다.",
                "sources": ["leiden"], "period": f"{p0}–{p1}", "link": "/history"})

    # 3. 아시아 — 일본·한국·중국 ARWU 500위 안
    asia = [{"ed": e, **{c: n_in(cc, "arwu", e, 500, c) for c in ("CN", "JP", "KR", "HK", "TW", "SG")}} for e in A]
    out.append({"id": "asia", "topic": "아시아 대학의 경쟁",
                "title": f"ARWU 500위 안 일본 대학 {asia[0]['JP']}곳 → {asia[-1]['JP']}곳, 한국 {asia[0]['KR']}곳 → {asia[-1]['KR']}곳",
                "chart": {"type": "line", "x": "ed", "series": ["CN", "JP", "KR", "HK", "TW", "SG"], "data": asia},
                "lead": f"같은 기간 중국은 {asia[0]['CN']}곳에서 {asia[-1]['CN']}곳으로 늘었다.",
                "method": "ARWU 판별 500위 안(구간 상한 기준) 대학 수.", "sources": ["arwu"], "period": f"{first}–{last}",
                "link": "/history?tab=asia"})

    # 4. 한국 — 100위 안 첫 진입
    kr100 = [(e, n_in(cc, "arwu", e, 100, "KR")) for e in A]
    firstin = next((e for e, n in kr100 if n), None)
    kr500 = [(e, n_in(cc, "arwu", e, 500, "KR")) for e in A]
    kr500_ok = [x for x in kr500 if x[1] is not None]
    out.append({"id": "korea-20y", "topic": "한국 대학의 20년",
                "title": (f"한국 대학의 ARWU 100위 진입은 {firstin}년판이 처음" if firstin else "한국 대학은 ARWU 100위 안에 든 적이 없다")
                         + f" · 500위 안 {kr500_ok[0][1]}곳 → {kr500_ok[-1][1]}곳",
                "chart": {"type": "bar", "x": "ed", "series": ["KR"], "data": [{"ed": e, "KR": n} for e, n in kr500]},
                "lead": "ARWU는 1~100위만 개별 순위로 발표하고 그 아래는 구간으로 발표한다. 구간이 500위에 걸친 판은 비웠다.",
                "method": "ARWU 판별 100위·500위 안(구간 상한 기준) 한국 대학 수.", "sources": ["arwu"],
                "period": f"{first}–{last}", "link": "/history?tab=korea"})

    # 5. 같은 대학, 다른 평가 — 순위 상관
    if corr:
        c = corr[-1]
        out.append({"id": "same-univ", "topic": "같은 대학, 다른 평가",
                    "title": f"ARWU와 CWUR의 순위 상관계수 {c['rho']} ({c['edition']}년판, 공통 {c['n']}개 대학)",
                    "chart": {"type": "scatter", "edition": c["edition"]},
                    "lead": "두 평가 모두에서 개별 순위를 받은 대학끼리 순위 순서가 얼마나 같은지를 스피어만 상관으로 쟀다. 1이면 순서가 같다.",
                    "method": "ARWU 1–100위(개별 순위)이면서 CWUR 개별 순위가 있는 대학만. 구간 순위는 쓰지 않는다.",
                    "sources": ["arwu", "cwur"], "period": str(c["edition"]), "link": "/methodology?tab=compare"})

    # 6. 숫자로 읽는 한국 대학 — 외국인 유학생(정의가 바뀐 2013년 이후)·입학정원
    f = kr.get("foreign", {}).get("전체", {})
    it = kr.get("intake", {}).get("전체", {})
    fy = sorted((y for y in f if int(y) >= 2013), key=int)
    iy = sorted(it, key=int)
    if fy and iy:
        out.append({"id": "korea-numbers", "topic": "숫자로 읽는 한국 대학",
                    "title": f"4년제 대학 외국인 유학생 {f[fy[0]]['sum']:,.0f}명({fy[0]}) → {f[fy[-1]]['sum']:,.0f}명({fy[-1]})",
                    "chart": {"type": "bar", "x": "y", "series": ["sum"], "data": [{"y": y, "sum": f[y]["sum"]} for y in fy]},
                    "lead": f"같은 기간 입학정원 합계는 {it[iy[0]]['sum']:,.0f}명({iy[0]})에서 {it[iy[-1]]['sum']:,.0f}명({iy[-1]})이 됐다.",
                    "method": "대학알리미 공시데이터 추이(4년제 대학, 본교·분교 포함)의 합계. 외국인 유학생은 산정 범위가 바뀐 2013년 공시부터 잇는다. 합계는 그해 값을 공시한 대학만 더했다.",
                    "sources": ["academyinfo"], "period": f"{fy[0]}–{fy[-1]}", "link": "/history?tab=numbers"})
    write_json(ST / "findings.json", out)
    for o in out:
        print(o["title"])


if __name__ == "__main__":
    main()
