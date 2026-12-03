# 대학의 좌표 | UNIVERSITY ATLAS

하나의 대학, 여러 개의 평가, 변화하는 경쟁력. — databrew EDUCATION

**2.0:** 대학알리미 공시와 OpenAlex 논문 데이터로 산출한 DataBrew 자체 평가모형 **ATLAS INDEX**(CONSENSUS·EQUAL·PCA·ENTROPY·OBJECTIVE)와 경쟁력 순위·상승 순위·시뮬레이터·신뢰도 분석을 제공한다. 기존 국내외 대학평가 아카이브는 비교·검증 자료로 유지하며, 기존 평가기관의 순위는 ATLAS 점수 계산에 쓰지 않는다. 방법: [docs/ATLAS_METHOD.md](docs/ATLAS_METHOD.md)

- 데이터 출처: [docs/DATA_INVENTORY.md](docs/DATA_INVENTORY.md)
- 감사 보고서: [docs/AUDIT_REPORT.md](docs/AUDIT_REPORT.md)
- 방법론 변경 이력: [docs/METHODOLOGY_CHANGES.md](docs/METHODOLOGY_CHANGES.md)
- 관리·갱신: [docs/MAINTENANCE.md](docs/MAINTENANCE.md)
- 이용 허락 요청: [docs/PERMISSION_REQUESTS.md](docs/PERMISSION_REQUESTS.md)
- databrew 등록: [docs/DATABREW_REGISTRATION.md](docs/DATABREW_REGISTRATION.md)

## 실행

```powershell
$env:PYTHONPATH="pipeline"; $env:PYTHONIOENCODING="utf-8"
python -m ua.parse_sources; python -m ua.identity; python -m ua.build_release; python -m ua.publish
cd web; npm ci; npm run build
```

웹: React + TypeScript + Vite + Recharts + d3-geo, HashRouter(공유 URL `#/u/<대학 ID>`, `#/compare?ids=a,b`).
