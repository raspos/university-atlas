"""확정된 모형 JSON에서 사람이 읽는 방법론 문서를 생성한다."""
from . import config
from .common import read_json


def render_method(atlas_dir):
    model = read_json(atlas_dir / "model.json")
    ranking = read_json(atlas_dir / "ranking.json")
    gap = read_json(atlas_dir / "gap.json")
    excluded = read_json(atlas_dir / "excluded.json")
    names = ranking["domain_ko"]
    weights = model["weights"]
    lines = ["# ATLAS INDEX 방법론 (2.0)", "",
             f"- 기준: {model['year']}년 대학알리미 공시, 평가 {model['n_evaluated']}개 대학, 제외 {model['n_excluded']}개.",
             f"- 지표 {len(model['indicators'])}개, 평가 영역 {len(weights['consensus_available'])}개.",
             f"- OpenAlex 피인용 지표: {'적용' if model['openalex']['used'] else '미적용'}"
             f"(충족률 {model['openalex']['coverage']:.1%}, 포함 기준 90%).", "",
             "이 문서는 atlas_index 실행 시 같은 실행의 JSON 산출물에서 자동 생성한다.", ""]

    def table(headers, rows):
        def row(values):
            return "| " + " | ".join(str(value).replace("|", "\\|").replace("\n", " ") for value in values) + " |"
        lines.extend([row(headers), row(["---"] * len(headers))])
        lines.extend(row(values) for values in rows)
        lines.append("")

    lines += ["## 1. 가중치", ""]
    table(["영역", "초기값(대분류)", "세부 지표 재분류", "ATLAS 적용(확보 영역 재조정)"],
          [(names.get(domain, domain), f"{initial:.2f}%", f"{weights['reclassified_all'].get(domain, 0):.2f}%",
            f"{100 * weights['consensus_available'][domain]:.2f}%" if domain in weights['consensus_available'] else "–")
           for domain, initial in weights["initial"].items()])
    lines += ["세부 지표 재분류표: data/manual/atlas_weight_map.json. 기관별 합 100 → 기관당 1/5 → 확보 영역만 합 100%로 재조정.", "",
              "## 2. 지표", ""]
    table(["영역", "지표", "방향", "변환", "중앙값", "왜도", "VIF"],
          [(names.get(ind['domain'], ind['domain']), ind['ko'], "+" if ind['dir'] > 0 else "−",
            ("로그·" if ind['log'] else "") + "윈저(1%)·Z", f"{ind['desc']['median']:.3g}",
            f"{ind['desc']['skew']:.2f}", f"{ind['vif']:.1f}") for ind in model['indicators']])
    lines += ["금액은 그해 전국 중앙값 대비 값으로 바꾸고, 방향 맞춤·필요 시 로그 변환·상하위 1% 윈저라이징·Z 표준화를 적용한다. 영역 점수는 영역 내 지표 Z점수의 평균이다. 표시 점수는 전국 평균 50·표준편차 10 기준이다.", "",
              f"핵심 지표 하나라도 결측이거나 정원내 재학생이 {model['min_students']}명 미만이면 제외한다. 결측을 0으로 채우거나 대학별로 다른 가중치를 쓰지 않는다.", "",
              "피인용 비율은 최근 4년 article·review 중 분야·연도 정규화 피인용 상위 10%·1% 논문의 비율이다. all·top10·top1 집계가 모두 있고 전체 논문이 50편 이상이어야 계산한다. 수집된 0과 미수집을 구분한다.", "",
              "쓰지 않은 지표:"]
    lines += [f"- {ind['name']}: {ind['reason']}" for ind in model['excluded_indicators']]
    lines += ["", "## 3. 모형", ""]
    table(["모형", "설명"], [(item['ko'], item['desc']) for item in model['models'].values()])
    table(["모형 쌍", "스피어만", "켄달"],
          [(f"{item['a']}–{item['b']}", item['spearman'], item['kendall']) for item in model['model_corr']
           if item['a'] != 'objective' and item['b'] != 'objective'])
    table(["표준화 비교(CONSENSUS 대비)", "스피어만", "최대 순위 이동"],
          [(name, item['spearman'], item['max_rank_shift']) for name, item in model['normalization'].items()])
    pca = model['pca']
    mc = model['montecarlo']
    cluster = model['clusters']
    lines += [f"PCA: 고윳값 1 초과 성분 {len(pca['kept'])}개, PC1 설명력 {100 * pca['components'][0]['explained']:.1f}%, "
              f"PC1 적재량 부호 혼재={pca['pc1_mixed_signs']}. 통계적 가중치는 교육적 중요도가 아니다.", "",
              f"몬테카를로: 디리클레(α=CONSENSUS×100) {mc['draws']:,}회, 시드 {mc['seed']}. 모형 민감도이며 확률 예측이 아니다.", "",
              f"군집: k-평균 k={cluster['k']}, 실루엣 {cluster['silhouette'][str(cluster['k'])]}.", "",
              f"구조 요인 회귀 R²={model['structure_reg']['r2']}. 구조와 점수가 함께 움직인다는 뜻이며 원인이라는 뜻은 아니다.", ""]
    table(["구조 요인", "해당 대학", "비해당 대학", "평균 점수(해당/비해당)"],
          [(item['factor'], item['n_yes'], item['n_no'], f"{item['mean_t_yes']}/{item['mean_t_no']}")
           for item in model['structure']])
    lines += ["## 4. 기존 평가와의 일치도(GAP)", ""]
    table(["비교", "공통 대학", "스피어만", "켄달"],
          [(name, item['n'], item['spearman'], item['kendall']) for name, item in gap.items()])
    lines += ["## 5. MOMENTUM", "",
              f"기준연도({model['year']}) 표준화 모수를 과거 연도에 그대로 적용한다. 금액 지표는 그해 중앙값 대비 값이며, 두 시점 모두 평가 가능한 균형 패널에서 점수 변화를 계산한다. 순위 변화가 아니다.", "",
              "연도별 제외 수: " + ", ".join(f"{year}년 {count}곳" for year, count in model['momentum_excluded'].items()) + ".", "",
              "## 6. 한계", "",
              "- 평판조사·수상 원자료가 없어 CONSENSUS와 OBJECTIVE가 같다.",
              "- 산학협력·재정 지표는 공시 범위 문제로 빠졌다.",
              "- OpenAlex ROR 연결·논문 50편·집계 완전성 조건을 만족하지 않는 대학은 피인용 지표 적용 시 제외된다. 분교 기록을 본교에서 임의로 나누지 않는다.",
              "- 공시값은 대학이 제출한 자료이며, 학문 구성(의대·이공계 비중)이 연구 지표에 영향을 준다.", "",
              "## 7. 제외한 대학", ""]
    table(["대학", "설립", "제외 사유"], [(item['name'], item['estab'], item['reason']) for item in excluded])
    return "\n".join(lines).rstrip() + "\n"


def write_method(atlas_dir, output_path):
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(render_method(atlas_dir), encoding="utf-8")


if __name__ == "__main__":
    write_method(config.DATA / "staging" / "atlas", config.DOCS / "ATLAS_METHOD.md")
