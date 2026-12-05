> **2026-12-05 후속 검증:** [공식 2025 명단·기관 배점과 17지표 후보](docs/atlas21/FOLLOWUP_20261205.md). 법적 189개 단위, 평가 후보 154곳. 현재 공식 153곳의 점수·순위는 보존했습니다.

> **2.1 검수·베타 공개:** [모형 비교](https://univ-atlas.databrew.co.kr/#/method/beta) · [보고서 A~F](docs/atlas21/README.md). 기존 153곳의 기본 점수·순위는 보존했습니다.

# 대학의 좌표 | UNIVERSITY ATLAS

다섯 개의 평가체계, 새로운 대학 순위. — databrew EDUCATION

**2.0 BETA · 연구용 모형:** 대학알리미 공시와 OpenAlex 논문 데이터로 산출한 databrew 자체 평가모형 **ATLAS INDEX**(CONSENSUS·EQUAL·PCA·ENTROPY·OBJECTIVE)와 경쟁력 순위·상승 순위·시뮬레이터·신뢰도 분석을 제공한다. 기존 국내외 대학평가 아카이브는 비교·검증 자료로 유지하며, 기존 평가기관의 순위는 ATLAS 점수 계산에 쓰지 않는다. 방법: [docs/ATLAS_METHOD.md](docs/ATLAS_METHOD.md)

- 전체 기획서: [docs/REQUIREMENTS_2_0.md](docs/REQUIREMENTS_2_0.md)
- 모형별 TOP 30·영역 TOP 10·상승 TOP 20·기사화 후보: [docs/ATLAS_RESULTS.md](docs/ATLAS_RESULTS.md)
- 데이터 출처: [docs/DATA_INVENTORY.md](docs/DATA_INVENTORY.md)
- 감사 보고서: [docs/AUDIT_REPORT.md](docs/AUDIT_REPORT.md)
- 방법론 변경 이력: [docs/METHODOLOGY_CHANGES.md](docs/METHODOLOGY_CHANGES.md)
- 관리·갱신: [docs/MAINTENANCE.md](docs/MAINTENANCE.md)
- 이용 허락 요청: [docs/PERMISSION_REQUESTS.md](docs/PERMISSION_REQUESTS.md)
- databrew 등록: [docs/databrew_REGISTRATION.md](docs/databrew_REGISTRATION.md)

## 실행

```powershell
$env:PYTHONPATH="pipeline"; $env:PYTHONIOENCODING="utf-8"
python -m ua.refresh
# OpenAlex 미수집분을 함께 갱신: python -m ua.refresh --fetch-openalex
# 실행 단계만 확인: python -m ua.refresh --plan
```

웹: React + TypeScript + Vite + Recharts + d3-geo, HashRouter(공유 URL `#/u/<대학 ID>`, `#/compare?ids=a,b`).

최초 웹 의존성 설치는 web 폴더에서 `npm ci`. 갱신 명령은 원자료 정제 → 식별 → 모형·보고서·충족률·버전 생성 → 감사와 로컬 데이터 교체 → Python·웹 테스트 → 웹 빌드를 수행하며 실패한 단계에서 멈춘다. Git commit·push·외부 배포는 실행하지 않는다. 공식 순위 확정과 공개·푸시는 별도 사용자 승인 후 진행한다.

## English version

[Open University Atlas in English](https://univ-atlas.databrew.co.kr/#/?lang=en). Use the header language switch to keep your current page and university type. [Localization and validation notes](docs/ENGLISH_VERSION.md).
