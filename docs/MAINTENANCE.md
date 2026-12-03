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

## OpenAlex 피인용 집계 재개

`python -m ua.fetch_openalex`를 저장소 루트에서 실행한다(PYTHONPATH=pipeline). 선택적으로 `OPENALEX_API_KEY` 환경변수의 키를 Authorization 헤더로 전송한다. 키는 코드·로그·프런트엔드·Git에 기록하지 않는다. 키 발급에는 사용자의 이메일 제공과 인증이 필요하며 승인 없이 대신 신청하지 않는다.

- 4개 작업 스레드가 전체 요청 간격 0.25초를 공유한다.
- 모든 대학의 최신 기간부터 수집한 뒤 과거 기간을 순서대로 받는다.
- 성공한 요청마다 `data/raw/openalex/kr_counts.json`을 임시 파일로 쓴 뒤 원자적으로 교체한다. 재실행 시 저장된 0을 포함한 완료 값을 건너뛴다. 같은 파일을 쓰는 수집기는 한 번에 하나만 실행한다.
- 일일 한도 소진이면 저장 후 종료 코드 2로 중단한다. 초당 제한·일시적 서버 오류는 Retry-After를 반영해 제한적으로 재시도하고, 장시간 대기·권한 오류는 다음 실행이나 사용자 확인으로 넘긴다. 무료 일일 한도는 한국시간 09:00에 초기화된다.
- `meta.json`의 status, target_institutions, current_complete, all_windows_complete, stop_reasons를 확인한다. collected_at은 실제 실행 시각(UTC)이다.
- 한 논문 기간의 all·top10·top1 집계가 모두 있고 all이 50편 이상이어야 피인용 비율을 계산한다. 미수집은 0으로 채우지 않는다. 모형의 90% 포함 기준도 그대로 유지한다.
- 자료 수집 후 `build_release` → `publish` → 웹 빌드와 화면 점검 순서로 검증한다. 로컬 배포 데이터 갱신과 공개 Git push를 구분하며, 공개·푸시는 사용자 승인 후 진행한다.

공식 정책: https://help.openalex.org/api/authentication/ · https://help.openalex.org/api/errors/ (2026-12-03 확인).

## 2.0 자동 갱신 명령

저장소 루트에서 `PYTHONPATH=pipeline`을 설정한 뒤 `python -m ua.refresh`를 실행한다. 원자료 정제 → ROR 식별 → 평가·충족률·버전·분석 보고서 생성 → 감사와 로컬 데이터 교체 → Python 테스트 → 웹 테스트 → 프로덕션 빌드 순서이며 첫 실패에서 중단한다. 최초 웹 의존성은 web에서 `npm ci`로 설치한다. 이 명령은 Git 커밋·푸시·외부 공개를 수행하지 않는다.

`--plan`은 실행 계획만 출력한다. `--fetch-openalex`는 정제·식별 뒤 OpenAlex 미수집 집계를 먼저 수집한다. 키는 OPENALEX_API_KEY 환경변수로만 전달한다. 기존에 제한된 QS·U.S. News나 사유 등록이 필요한 대학알리미 다운로드는 자동 요청하지 않는다.

새 자동 산출물: `atlas/coverage.json`(193개 평가 단위별 지표 충족률·미확보 사유), `atlas/reproducibility.json`(모형·원천 버전과 SHA-256), `docs/ATLAS_RESULTS.md`(모형별 TOP 30·영역별 TOP 10·5년 상승 TOP 20·민감도·미확보 현황·추천 모형·기사화 후보 10개). 공식 모형 확정 전 BETA·연구용 표시를 유지한다.

변경 없는 대용량 입력은 정제본을 재사용한다. 원자료·파서 변경을 감지해 필요한 그룹만 정제하며, 전체 재정제는 `--reparse`를 사용한다. 스냅샷 날짜는 한국시간 오늘이 기본이고 `--snapshot-date YYYY-MM-DD`로 지정한다. 수집 API 키는 환경변수로만 주입하며 기록하지 않는다.
