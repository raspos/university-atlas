# 관리자·유지보수 설명서

정적 사이트(GitHub Pages)라 웹 관리자 화면은 두지 않았다. 관리 기능은 아래 명령줄 파이프라인으로 수행한다. 비밀정보(API 키 등)는 저장소·프런트엔드에 두지 않는다.

## 구조

```
pipeline/ua/
  config.py              경로·수집일·출처 목록
  fetch_academyinfo*.py  대학알리미 수집(공식 다운로드 절차)
  fetch_arwu.py          ARWU·GRAS 공개 JSON
  fetch_cwur.py          CWUR 공개 표
  fetch_wikidata.py      한국어 이름(ROR이 준 위키데이터 ID만)
  parse_sources.py       원자료 → data/clean (원자료는 읽기만)
  identity.py            대학 식별(ROR 연결) → data/clean/links.json, data/review/*
  build_release.py       배포 후보 → data/staging (findings.py 포함)
  validate.py            감사 → docs/AUDIT_REPORT.md, data/audit.json
  publish.py             검증 통과 시에만 staging → web/public/data (이전 판은 data.prev)
  gated_import.py        허락이 필요한 평가 가져오기(허락 기록 없으면 차단)
data/manual/             수기 지정: matches.json(대학 연결), methodology.json, kr_breaks.json
web/                     React + TypeScript + Vite + Recharts + d3-geo
```

## 새 평가가 발표됐을 때

```powershell
$env:PYTHONPATH="pipeline"; $env:PYTHONIOENCODING="utf-8"
```

1. `pipeline/ua/config.py`의 `COLLECTED_AT`을 오늘로 바꾼다. 라이덴 새 판이면 `LEIDEN_EDITIONS`에 추가.
2. 수집: `python -m ua.fetch_arwu`, `python -m ua.fetch_cwur`(새 판 쪽 이름을 `PAGES`에 추가), `python -m ua.fetch_academyinfo_trend`(기존 파일 지우고 받기).
3. 정제: `python -m ua.parse_sources`
4. 식별: `python -m ua.identity` → `data/review/match_queue.json`(미연결), `match_conflicts.json`(충돌), `match_renames.json`(옛 이름) 확인.
   - 확인한 연결은 `data/manual/matches.json`에 `{"arwu:<slug>": {"ror": "<ROR ID>", "note": "근거"}}` 형식으로 적는다. 다른 대학으로 잘못 붙은 것을 끊으려면 `"ror": null`.
5. `python -m ua.fetch_wikidata`(새 ID만 조회)
6. `python -m ua.build_release`
7. `python -m ua.publish` — 내부에서 validate 를 돌려 차단 오류가 0일 때만 배포 데이터를 바꾼다. 실패하면 기존 데이터가 그대로 남는다.
8. 방법론이 바뀐 판이면 `data/manual/methodology.json`의 `changes`에 `break: true`로 추가한다. 그 판의 순위 변동은 계산되지 않는다.
9. `cd web; npm run build` 후 화면 점검, 승인 후 커밋·푸시.

## 허락받은 평가 데이터 올리기(CSV·JSON·XLSX)

1. 회신 원문을 근거로 `consent/<기관>.json` 작성(joongang·the·qs·usnews).
2. 파일을 `data/inbox/<기관>/`에 넣고 열 이름을 `columns.json`에 지정.
3. `python -m ua.gated_import <기관>` → `data/clean/<기관>.json`, 해석 불가 행은 `data/quarantine/`.
4. 아직 연결 단계(identity·build)에 이 기관을 넣는 코드는 없다. 첫 데이터가 들어올 때 ARWU 처리부를 본떠 추가한다.

## 검증 항목(validate.py)

ID 중복, 한 판 안 중복 연결(종합·학문별), 원자료 국가와 ROR 국가, 판 연속성, 공동 순위(1,2,2,4), 구간 보존, 천원↔원 단위, 누락, 순위 급변(정보), 원본↔배포 표본 대조(ARWU·CWUR·GRAS·대학알리미·라이덴), 방법론 단절 판 변동 미계산, 출처 URL, 라이덴 순위 필드 없음, ATLAS INDEX(가중치 합·결측 대체 없음·독립 재계산), 대학알리미 연도 보존, 국가별 상위권 대학 수 독립 재계산.

## 자동 갱신

`.github/workflows/pages.yml`은 커밋된 `web/public/data`로 빌드·배포만 한다. 원자료 자동 수집은 넣지 않았다(ARWU·CWUR는 약관이 없어 사람이 확인하고 돌리는 편이 안전하다. 대학알리미는 다운로드 사유 등록이 필요하다).
