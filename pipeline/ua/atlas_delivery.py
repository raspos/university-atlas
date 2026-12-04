"""원천 버전·충족률·요청한 분석 결과를 같은 모형 산출물에서 생성한다."""
import hashlib
import statistics
import platform
from importlib.metadata import version

from . import config
from .common import read_json, write_json

MODEL_VERSION = "2.0.1-beta.1"


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def generate(atlas_dir, coverage):
    model = read_json(atlas_dir / 'model.json')
    ranking = read_json(atlas_dir / 'ranking.json')
    source_files = [
        ('academyinfo', '대학알리미 공시데이터 추이', config.CLEAN / 'academyinfo_values.json',
         'https://www.academyinfo.go.kr/main/main0830/main0830.do', '공공누리 제1유형'),
        ('openalex', 'OpenAlex 논문 집계', config.RAW_SMALL / 'openalex/kr_counts.json',
         'https://api.openalex.org/works', 'CC0'),
        ('ror', 'ROR v2.16 (2026-11-19)', config.CLEAN / 'ror.json', 'https://ror.org/', 'CC0'),
        ('weights', '5개 기관 세부 지표 재분류', config.DATA / 'manual/atlas_weight_map.json',
         None, '각 기관 방법론을 재분류한 databrew 작성 자료'),
        ('identity', '대학 연결 수동 확인', config.DATA / 'manual/matches.json',
         None, 'databrew 작성 자료'),
    ]
    sources = [{'id': key, 'name': name, 'path': path.relative_to(config.ROOT).as_posix(),
                'sha256': sha256(path), 'url': url, 'license': license_name}
               for key, name, path, url, license_name in source_files]
    code_paths = [config.ROOT / 'pipeline/ua/atlas_index.py', config.ROOT / 'pipeline/ua/citations.py']
    algorithm = hashlib.sha256(''.join(sha256(path) for path in code_paths).encode()).hexdigest()
    oa_meta = read_json(config.RAW_SMALL / 'openalex/meta.json')
    versions = {
        'status': 'beta', 'model_version': MODEL_VERSION, 'algorithm_sha256': algorithm,
        'numeric_storage': '계산용 가중치·Z·입력값은 float64 정밀도를 보존하고 화면 표시만 반올림',
        'runtime': {'python': platform.python_version(), **{name: version(name) for name in ['numpy', 'scipy', 'scikit-learn', 'openpyxl']}},
        'snapshot_date': config.COLLECTED_AT, 'evaluation_year': model['year'], 'sources': sources,
        'openalex_collected_at': oa_meta['collected_at'], 'publication_windows': oa_meta['windows'],
        'candidate_universities': len(coverage), 'evaluated_universities': ranking['n'],
        'required_indicators': len(model['indicators']), 'openalex_gate': model['openalex'],
        'models': {key: {'n': ranking['n'], 'required_indicators': len(model['indicators']),
                         'complete_cases_pct': 100, 'candidate_coverage_pct': round(100 * ranking['n'] / len(coverage), 2),
                         'same_as': item['same_as']} for key, item in model['models'].items()},
        'formulas': {
            'indicator': '높을수록 좋은 방향으로 정렬 → 금액은 같은 해 중앙값 대비 → 필요한 지표에 log1p → 상하위 1% 윈저라이징 → Z',
            'domain': '영역 Z = 영역 내 지표 Z의 산술평균; 영역 표시점수 = 50 + 10 × 영역 Z',
            'consensus': 's = Σ(영역 가중치 × 영역 Z); 종합 표시점수 = 50 + 10 × (s − 평가대학 평균) / 평가대학 표준편차',
            'momentum': '기준연도 표준화 모수를 과거에 동일 적용한 두 시점 점수 차이; 균형 패널',
        },
        'limits': ['OBJECTIVE는 CONSENSUS와 중복되어 제거했다. 기본 종합점수·순위는 그대로다.',
                   '학문계열별 구성 비율 원자료를 확보하지 못해 의대·특성화·규모·설립·지역의 구조 요인 분석만 제공한다.',
                   '피인용은 대학 ROR 연결과 논문 50편·집계 완전성 조건을 만족해야 계산한다.',
                   '가중치 분포에 대한 민감도는 실제 경쟁력의 확률 예측이 아니다.'],
    }
    write_json(atlas_dir / 'coverage.json', {'year': model['year'], 'indicators': model['indicators'], 'universities': coverage})
    write_json(atlas_dir / 'reproducibility.json', versions)
    write_results(atlas_dir, versions)


def write_results(atlas_dir, versions):
    ranking = read_json(atlas_dir / 'ranking.json')
    model = read_json(atlas_dir / 'model.json')
    momentum = read_json(atlas_dir / 'momentum.json')
    gap = read_json(atlas_dir / 'gap.json')
    units = {u['unit']: u for u in ranking['univ']}
    lines = ['> 최신 검수와 모형 추천은 [2.1 통계 보고서](atlas21/B_STATISTICAL_ANALYSIS.md)를 우선 참고하세요. 아래는 보존된 2.0 기본 모형의 결과입니다.', '', '# UNIVERSITY ATLAS 2.0 — 분석 결과와 모형 후보', '',
             '**BETA · 연구용 모형. 공식 순위로 확정되지 않았다.**', '',
             f"기준연도 {ranking['year']}; 평가 {ranking['n']}곳 / 후보 {versions['candidate_universities']}곳; 지표 {len(model['indicators'])}개.",
             f"모형 버전 {MODEL_VERSION}; 알고리즘 SHA-256 `{versions['algorithm_sha256']}`.", '',
             '## 공식 평가모형 후보 추천', '',
             'CONSENSUS를 해석 가능한 기본 후보로 추천한다. 기존 5개 기관의 지표 구성을 같은 비중으로 통합해 가중치의 출처를 설명할 수 있고, 모든 대학에 같은 지표·같은 가중치를 적용한다. 특정 대학의 순위나 기존 서열과의 일치를 목표로 가중치를 조정하지 않았다.', '',
             'EQUAL은 영역의 정책적 중요도를 같게 보는 대안이고, PCA·ENTROPY는 분산·변별력에 따른 통계적 대안이다. 어느 모형도 정답이나 교육적 가치의 절대 척도가 아니다. 중복 OBJECTIVE 모형은 제거했다. 공식 모형 확정은 사용자 검토 후 별도로 결정한다.', '',
             '## 1. 평가모형별 TOP 30', '']

    def table(headers, rows):
        def row(values):
            return '| ' + ' | '.join(str(v).replace('|', '\\|') for v in values) + ' |'
        lines.extend([row(headers), row(['---'] * len(headers))])
        lines.extend(row(values) for values in rows)
        lines.append('')

    for key in ['consensus', 'equal', 'pca', 'entropy']:
        lines += [f"### {model['models'][key]['ko']}", '']
        rows = sorted(ranking['univ'], key=lambda u: (u['model_ranks'][key], u['unit']))[:30]
        table(['순위', '대학', '점수'], [(u['model_ranks'][key], u['name'], f"{u['model_scores'][key]:.2f}") for u in rows])
    lines += ['## 2. 평가 영역별 TOP 10', '', '공개된 영역 점수 내림차순. 종합점수와 영역 점수는 각각 평균 50 기준이며 서로 같은 값이 아니다.', '']
    for domain in ranking['domains']:
        lines += [f"### {ranking['domain_ko'][domain]}", '']
        table(['대학', '영역 점수'], [(u['name'], f"{u['domains'][domain]:.2f}") for u in
              sorted(ranking['univ'], key=lambda u: (-u['domains'][domain], u['unit']))[:10]])
    mom = momentum['5']
    lines += [f"## 3. 최근 5년 상승 TOP 20 ({mom['from']}–{mom['to']})", '',
              f"두 시점 모두 자료가 있는 {mom['n']}곳의 점수 변화. 현재 순위 변화가 아니다.", '']
    table(['대학', '점수 변화'], [(units[r['unit']]['name'], f"{r['d_score']:+.2f}") for r in sorted(mom['rows'], key=lambda r: -r['d_score'])[:20]])
    lines += ['## 4. 기존 평가와 순서 차이가 큰 대학', '',
              '두 평가에 공통인 한국 대학 안에서 순서를 다시 매겨 비교한다. 양수는 ATLAS 순서가 더 앞선 경우다. 평판 원자료가 없어 차이를 평판 효과로 분리하거나 고평가·저평가로 단정할 수 없다.', '']
    for key, g in gap.items():
        lines += [f"### {key} — 공통 {g['n']}곳, Spearman {g['spearman']}, Kendall {g['kendall']}", '']
        table(['대학', '기존(공통 한국 대학 순서)', 'ATLAS(공통 순서)', '차이'],
              [(units[r['unit']]['name'], r['agency_order'], r['atlas_order'], f"{r['diff']:+}")
               for r in sorted(g['rows'], key=lambda r: -abs(r['diff']))[:10]])
    lines += ['## 5. 민감도', '']
    table(['영역', '가중치 배율', 'Spearman', '평균 순위 이동', '최대 이동'],
          [(ranking['domain_ko'][s['domain']], s['factor'], s['spearman'], s['mean_abs_shift'], s['max_shift']) for s in model['sensitivity']])
    lines += [f"디리클레 {model['montecarlo']['draws']:,}회, 시드 {model['montecarlo']['seed']}. 설정한 가중치 분포 아래의 모형 민감도다.", '',
              '## 6. 데이터 확보·미확보 및 재현성', '']
    table(['모형', '대상', '포함 대학의 지표 충족률', '전체 후보 대비'],
          [(model['models'][key]['ko'], value['n'], '100%', f"{value['candidate_coverage_pct']}%") for key, value in versions['models'].items()])
    lines += [f"피인용 포함 게이트: 다른 핵심 지표를 충족한 대학의 {model['openalex']['coverage']:.1%}(기준 90%). 논문 50편·ROR 연결·완전한 집계 요건을 추가로 적용한다.", '']
    lines += [f"- {i['name']}: {i['reason']}" for i in model['excluded_indicators']]
    lines += ['- 학문계열 구성 비율은 원자료 미확보로 직접 통제하지 못했다. 의대·특성화·규모 등 구조 요인의 연관 분석은 방법론 페이지에 공개했다.', '',
              '원천 파일·가중치·식별 수기 자료의 SHA-256과 수집 시점은 `web/public/data/atlas/reproducibility.json`, 대학별 충족률·미확보 지표는 `coverage.json`, 계산식은 `docs/ATLAS_METHOD.md`에서 확인한다.', '',
              '## 7. 기사화 후보 데이터 발견 10개', '',
              '표본·비교 범위가 서로 다르므로 인과관계나 대학 전체의 절대적 우열로 해석하지 않는다.', '']
    mean = lambda values: sum(values) / len(values)
    biggest = max(mom['rows'], key=lambda r: r['d_score'])
    broad = max(ranking['univ'], key=lambda u: max(u['model_ranks'][k] for k in ['consensus','equal','pca','entropy']) - min(u['model_ranks'][k] for k in ['consensus','equal','pca','entropy']))
    rank_values = [broad['model_ranks'][k] for k in ['consensus','equal','pca','entropy']]
    widths = [u['mc']['p95'] - u['mc']['p5'] for u in ranking['univ']]
    edu = max(ranking['univ'], key=lambda u: u['domains']['education'])
    research = max(ranking['univ'], key=lambda u: u['domains']['research'])
    jobs = max(ranking['univ'], key=lambda u: u['domains']['outcomes'])
    comparison = gap['hankyung_2025']
    diverge = max(comparison['rows'], key=lambda r: abs(r['diff']))
    metro = mean([u['score'] for u in ranking['univ'] if u['capital'] == '수도권'])
    other = mean([u['score'] for u in ranking['univ'] if u['capital'] != '수도권'])
    size = next(c for c in model['model_corr'] if c['a'] == 'consensus' and c['b'] == 'consensus_size')
    findings = [
        f"종합 상위 5곳 중 과학기술 특성화대학은 {sum(u['special'] for u in ranking['univ'][:5])}곳이다. 학문 구성이 연구 지표에 미치는 영향을 함께 취재할 수 있다.",
        f"연구성과 영역 최고는 {research['name']}({research['domains']['research']:.2f}점), 교육 여건·성과 최고는 {edu['name']}({edu['domains']['education']:.2f}점)다.",
        f"졸업생 취업·학생 성과 영역 최고는 {jobs['name']}({jobs['domains']['outcomes']:.2f}점)다. 취업률 단독 순위와 구분해야 한다.",
        f"5년 균형 패널 {mom['n']}곳에서 상승 폭이 가장 큰 곳은 {units[biggest['unit']]['name']}({biggest['d_score']:+.2f}점)다.",
        f"네 모형 사이 순위 폭이 가장 큰 {broad['name']}는 {min(rank_values)}–{max(rank_values)}위다. 가중치가 서열에 만드는 차이를 보여준다.",
        f"평가 대상 전체의 몬테카를로 90% 순위 구간 폭 중앙값은 {statistics.median(widths):g}계단이다.",
        f"INUE·한경과 공통 {comparison['n']}곳의 순서 일치도는 Spearman {comparison['spearman']}다. 같은 표본의 독립 검증 자료가 필요하다.",
        f"INUE·한경과 공통 표본에서 절대 순서 차이가 가장 큰 대학은 {units[diverge['unit']]['name']}({diverge['diff']:+}계단)다. 공식 세계·전국 순위 차이와 구분한다.",
        f"평가 표본에서 수도권 평균 종합점수는 {metro:.2f}, 비수도권은 {other:.2f}다. 의대·대학 유형·선택된 표본이 다른 점을 함께 설명해야 한다.",
        f"규모를 독립 영역으로 추가한 변형과 기본 모형의 Spearman은 {size['spearman']}다. 전체 순서의 유사성이 개별 대학의 이동이 없다는 뜻은 아니다.",
    ]
    lines += [f"{i}. {finding}" for i, finding in enumerate(findings, 1)]
    lines += ['', '## 8. 구현·공개 상태', '',
              '메인 TOP 100·상승·GAP·모형별 순위 변화·가중치 시뮬레이터, 모바일 근거 펼치기, 대학별 충족률·원천 버전을 구현했다. 자동 갱신은 `python -m ua.refresh`로 수행한다. 공개·푸시는 별도 승인 전까지 보류한다. 최신 검증 실행 결과는 인수인계서에 기록한다.', '']
    (config.DOCS / 'ATLAS_RESULTS.md').write_text('\n'.join(lines).rstrip() + '\n', encoding='utf-8')
