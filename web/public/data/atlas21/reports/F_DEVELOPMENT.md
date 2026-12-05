> **2026-12-05 후속 검증:** 교육부 2025-04-01 기준 모집단 189곳, 18지표 평가 154곳·제외 35곳을 확인했습니다. 5개 기관의 원문 배점 81개도 대조했습니다. 공통 17지표 권고 후보는 154곳입니다. [후속 검증 보고서](FOLLOWUP_20261205.md)를 우선 참고하세요. 아래의 193/153·150 수치는 보존된 12월 4일 기준 표본에 해당합니다.

2026-12-04 · by databrew · 공개 기본 모형 2.0.1-beta.1 / 비교 베타 2.1.0-beta.1

공개 기본 CONSENSUS의 153곳 점수·순위는 b241aee 기준과 동일하다. 주요 방법론 변경은 베타 비교이며 공식 변경 승인을 뜻하지 않는다. 아래 표본·가중치·자료 제한을 함께 읽어야 한다.

# F. 개발 및 배포 보고서

## 변경

독립감사레코드(audit_core),수학·원천집계(atlas21_math/data/sources),6모형분석(atlas21_analysis),단절과기여도(atlas21_history),원자료대조와엄격후보(atlas21_quality),보고서(atlas21_reports),배포게이트(atlas_audit,publish,Actions)를구현했다. UI는중복모형제거·전년자료구별·과거교명검색·1/3/5/10년과 4정렬·기여도·베타모형/스펙트럼/행렬/PCA/군집/범위·JSON/보고서다운로드를제공한다. 기존기본점수/순위와원자료는보존했다.

## 실행

```text
PYTHONPATH=pipeline python -m ua.atlas21_analysis
PYTHONPATH=pipeline python -m ua.atlas21_history
PYTHONPATH=pipeline python -m ua.atlas21_quality
PYTHONPATH=pipeline python -m ua.atlas21_reports
PYTHONPATH=pipeline python -m ua.atlas_audit --raw
PYTHONPATH=pipeline python -m pytest -q tests
cd web
npm run test
npm run lint
npm run build
```

전체 갱신은 ua.refresh를 사용한다. build_release가분석/시계열을생성하고publish는기존validate와독립 AUDIT가통과한뒤에만원자적으로로컬data를교체한다. 검토된 베타 입력이 달라지면 품질·엄격 후보·보고서를 재생성하기 전 빌드를 중단한다. Actions도 독립 감사 후 빌드·배포한다. 상세 로그는 data/review에 로컬 보관하며 공개 화면에는 audit_summary만 제공한다.

## 실제 검증 기록

```json
{
  "date_kst": "2026-12-04",
  "status": "PASS",
  "tests": {
    "python": 38,
    "vitest": 13,
    "typescript_build": "PASS",
    "eslint_errors": 0,
    "eslint_existing_fast_refresh_warnings": 5
  },
  "browser": {
    "profile_checks": 4204,
    "candidate_mobile_en_checks": 193,
    "routes_two_languages_three_widths": 78,
    "interaction_checks": 74,
    "page_errors": [],
    "failures": [],
    "initial_profile_timeouts_rechecked": 18,
    "note": "Initial development-server reload timeouts were rechecked successfully against the static build."
  },
  "preservation": {
    "baseline_commit": "b241aee8ac9359a072506de80adb68823292ac56",
    "official_scores_and_ranks": "153/153 unchanged",
    "archive_files": 5006,
    "archive_value_changes": 0,
    "search_rows": 4204,
    "search_change": "JSON row ordering only; all 4,204 ID-keyed records identical"
  },
  "staging_independent_audit": {
    "PASS": 25989,
    "WARNING": 2,
    "FAIL": 0
  },
  "external_url_limits": [
    {
      "url": "https://ror.org/04h9pn542",
      "status": 429
    },
    {
      "url": "https://www.topuniversities.com/world-university-rankings",
      "status": 403
    }
  ],
  "deployment": {
    "status": "deployed and HTTPS verified",
    "url": "https://univ-atlas.databrew.co.kr/",
    "beta_url": "https://univ-atlas.databrew.co.kr/#/method/beta",
    "code_commit": "a73ae4fee170000cf0ac27f082129a124f32dcab",
    "workflow_run": "https://github.com/raspos/university-atlas/actions/runs/47357180728",
    "verified_at_utc": "2026-12-04T14:47:16.162694+00:00",
    "data_and_report_checks": 14,
    "production_page_checks": 32,
    "page_errors": []
  },
  "remaining_required_before_official_21": [
    "As-of-2025 legal institution roster",
    "Primary-edition subindicator classification and construct review"
  ],
  "unverified_data": [
    "Foreign faculty and international student retention/graduation",
    "Discipline composition and graduate-student share",
    "All historical unit/definition exceptions and campus denominator scope"
  ]
}
```

## 남은 검토

2025법적모집단과 81개원문배점대조는완료했다. 기관개념의공통영역분류는해석가정이며,캠퍼스교육비분모와역사단위/정의예외는추가검토대상이다. 미확보된 외국인 교수·유지·졸업 성과와 학문계열 자료는 대체 생성하지 않았다. 현재 모형은 연구용이며, 오류 수정·베타 공개와 공식 방법론 확정을 구분한다.

## 2026-12-05 후속 검증 기록

```json
{
  "date_kst": "2026-12-05",
  "status": "PASS",
  "source_review_version": "2.1.0-beta.2",
  "tests": {
    "python": 44,
    "vitest": 13,
    "typescript_build": "PASS",
    "eslint_errors": 0,
    "eslint_existing_fast_refresh_warnings": 5
  },
  "independent_audit_with_raw": {
    "PASS": 34434,
    "WARNING": 2,
    "FAIL": 0
  },
  "staging_independent_audit": {
    "PASS": 31260,
    "WARNING": 2,
    "FAIL": 0
  },
  "browser": {
    "routes_two_languages_three_widths": 36,
    "type_filter_checks": 6,
    "model_selector_options": 6,
    "errors": []
  },
  "preservation": {
    "baseline_commit": "b241aee8ac9359a072506de80adb68823292ac56",
    "official_scores_and_ranks": "153/153 unchanged",
    "official_model_changed": false
  },
  "scope": "Focused checks of changed routes and the new profile; Dec 4 full archive checks remain historical evidence."
}
```
