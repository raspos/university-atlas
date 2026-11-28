# 대학의 좌표 | UNIVERSITY ATLAS

하나의 대학, 여러 개의 평가, 변화하는 경쟁력. — databrew EDUCATION

대학평가를 하는 곳이 아니라 대학평가를 읽는 곳. 자체 순위·점수·지수를 만들지 않는다.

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
