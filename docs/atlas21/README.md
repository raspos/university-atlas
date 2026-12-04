# UNIVERSITY ATLAS 2.1 검수·베타

2026-12-04 · by databrew

공개 기본 모형은 **2.0.1-beta.1**, 대안 비교는 **2.1.0-beta.1**이다. 기본 153개 대학의 점수와 순위는 보존했다.

- [A. 통합 검수](A_INTEGRATED_AUDIT.md): 정상·미검증·필수 해결, 외부 검수의 오류 여부와 조치
- [B. 통계 분석](B_STATISTICAL_ANALYSIS.md): 6모형 TOP30, 전체 대학 비교, 가중치·국제화·규모·결측·PCA·군집
- [C. 변화 분석](C_MOMENTUM.md): 1·3·5·10년, 점수·순위 상승/하락, 기여도, 국제화 대안
- [D. 데이터 품질](D_DATA_QUALITY.md): 193곳 식별자, 40곳 제외, 원자료 대조와 미확보 자료
- [E. 기사 관점](E_INSIGHTS.md): 실제 수치를 갖춘 14개 관점과 한계
- [F. 개발·배포](F_DEVELOPMENT.md): 코드·검증·갱신·배포 및 남은 검토

[운영 사이트](https://univ-atlas.databrew.co.kr/) · [베타 비교](https://univ-atlas.databrew.co.kr/#/method/beta) · [English beta](https://univ-atlas.databrew.co.kr/#/method/beta?lang=en)

## 상태

**정상:** 독립 수치 감사 29,163건 통과, 해석 경고 2건, 핵심 오류 0건. 원자료 208,190개 셀 대조와 진학자·졸업자 합계 검사를 통과했다. Python 38개·웹 13개 테스트, 타입 검사와 빌드 통과. 린트 오류 0건, 기존 Fast Refresh 경고 5건.

**미검증:** 모든 과거 연도의 지표 정의·단위 예외, 교육비 캠퍼스 가중분모의 범위, 외국인 교수·학업 유지·졸업 성과, 학문계열·대학원 비중. 이 자료들은 임의로 대체 생성하지 않았다.

**공식 2.1 전환 전 필수 해결:** 2025년 당시 법적 학교 모집단과 기관별 세부 지표의 공통 영역 재분류를 추가 확인해야 한다. CONSTRAINED는 검토 후보이며, 특정 대학의 위치에 맞춘 조정을 하지 않았다. 통합 이력 제한과 학위과정생 비율을 결합한 엄격 후보는 150곳이다.

## 재현

Python 3.12에서 `pip install -r pipeline/requirements-audit.txt`를 실행한다. 현재 공개 자료의 독립 감사는 `PYTHONPATH=pipeline python -m ua.atlas_audit`로 실행한다. 원자료가 있는 작업 환경에서는 `--raw`를 추가한다.

대안 분석은 `ua.atlas21_analysis`, 시계열은 `ua.atlas21_history`, 원자료 대조·엄격 후보는 `ua.atlas21_quality`, 보고서는 `ua.atlas21_reports`를 순서대로 실행한다. 각 모듈은 `--data data/staging`으로 공개본을 건드리지 않고 후보 자료를 생성할 수 있다.

전체 갱신은 `ua.refresh`를 사용한다. 입력·과거 비교 값이 바뀌면 검토된 베타를 자동 재사용하지 않고 중단한다. 후보 자료와 보고서를 다시 생성한 뒤 `ua.publish --no-urls`를 실행하면 기존 검사와 독립 수치 감사가 통과한 경우에만 로컬 공개 자료를 교체한다. GitHub Pages도 독립 감사·테스트·빌드가 통과해야 배포한다.

개발자용 상세 로그는 `data/review/atlas21*.json`에 로컬 보관한다. 공개 화면에서는 `web/public/data/atlas21/audit_summary.json`과 분석 JSON, 여섯 보고서만 제공한다. 이전 공개 버전은 Git 커밋 `b241aee8ac9359a072506de80adb68823292ac56`과 작업 환경의 별도 해시 스냅샷으로 보존했다.
