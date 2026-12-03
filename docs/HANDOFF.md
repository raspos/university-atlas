# 대학의 좌표 | UNIVERSITY ATLAS — 인수인계서

작성 2026-12-03 · 다음 작업자가 이 문서만 보고 이어갈 수 있도록 현재 상태·실행법·남은 일·결정 사항을 정리했다.

---

## 1. 한눈에 보는 현재 상태

| 구분 | 상태 |
|---|---|
| 공개 사이트 | https://univ-atlas.databrew.co.kr/ — **v1(평가 아카이브)** 이 공개 중. HTTPS 강제 설정 완료 |
| 저장소 | https://github.com/raspos/university-atlas (공개). `main` = `a6be45c`(v1, 푸시됨) |
| 2.0 작업 | 로컬 브랜치 `atlas-index-2` = `112b776` + 후속 미커밋 변경 (**푸시 안 함, 공개 전 사용자 승인 필요**) |
| 로컬 폴더 | `C:\Users\kimwo\OneDrive\바탕 화면\_Projects\university-atlas` |
| 대용량 원자료 | `C:\Users\kimwo\.university-atlas\raw` (라이덴 2026 xlsx 221MB, ROR zip). git·OneDrive 밖 |
| 감사 | 18항목 차단 0건·경고 2건. Python 26개·웹 5개 검사 통과. 상세는 docs/AUDIT_REPORT.md |
| 배포 방식 | GitHub Actions(`.github/workflows/pages.yml`) → Pages. 도메인은 databrew-control 의 `domains.py` 로 연결 |

---

## 2. 무엇을 만들었나

### v1 — 평가 아카이브(공개 중)
- 대학 4,204곳·124개 나라·지역, 평가 6종을 대학 단위(ROR 기반)로 연결
  - ARWU 2003–2026(학문별 GRAS 2017–2026), THE 2011–2026, CWUR 2012–2026, CWTS 라이덴 2026(논문 2006–2024, CC BY 4.0)
  - 중앙일보 2025·2026 종합평가 상위 30, INUE·한경 2025(114개) — 기사 이미지 표를 직접 판독해 `data/manual/*.csv` 로 입력, 합계·전년순위로 대조 검증
  - 대학알리미 공시데이터 추이 2008–2026(공공누리 제1유형)
- 화면: 대학평가 · 대학 도감 · 대학 비교 · 순위의 역사 · 평가의 해부

### 2.0 — ATLAS INDEX(로컬, 브랜치 `atlas-index-2`)
- 사용자 기획서 'UNIVERSITY ATLAS 2.0'(2026-12-03)에 따라 **v1의 "자체 순위 금지" 원칙 폐기**, DataBrew 자체 평가모형 구축
- 2025년 공시 기준 **153개 대학 평가**, 40곳 제외(사유 공개)
- 5개 영역·18개 지표, 모형 5종(CONSENSUS·EQUAL·PCA·ENTROPY·OBJECTIVE) + 규모 영역 비교 변형
- 화면: 경쟁력 순위(새 첫 화면) · 상승 순위(MOMENTUM) · 나만의 평가(SIMULATOR) · 평가 비교(GAP) · 신뢰도(STABILITY) · 평가 방법(METHOD), 대학 프로필 상단 ATLAS DNA. v1 화면은 '아카이브' 메뉴로 이동(`/archive` 등)
- 상위 5: 포항공과대학교 87.5 · 한국과학기술원 80.4 · 광주과학기술원 79.4 · 울산과학기술원 78.3 · 성균관대학교 75.2
- 기존 평가와 순서 일치도(스피어만): 한경 0.9296(109곳) · 중앙 2026 0.6768(29곳) · THE 0.8798(41곳) · CWUR 0.7003(53곳) · ARWU 0.6317(29곳)
- 상세 방법·수치: `docs/ATLAS_METHOD.md`(모형 출력으로 자동 생성)

---

## 3. 2.0 모형의 핵심 결정(바꾸기 전에 꼭 읽을 것)

1. **가중치**: 5개 기관 세부 지표를 9개 공통 영역으로 재분류(`data/manual/atlas_weight_map.json`), 기관 합 100 → 기관당 1/5. 기획서의 초기값(연구 42.47% 등)과 재분류값(연구 36.78%, 평판 14.1% 등)을 모두 공개. 실제 적용은 자료를 확보한 5개 영역만 남겨 합 100%로 재조정(연구 55.4 · 교육 13.3 · 취업·학생성과 17.2 · 지속가능성 7.3 · 국제화 6.9).
2. **평판조사·수상 실적은 원자료가 없어 제외, 다른 지표로 대체하지 않음** → OBJECTIVE = CONSENSUS(화면에 명시). 시뮬레이터의 기관 방식 프리셋도 빠진 영역을 표시하고 "모의 평가"로 안내.
3. **결측은 0으로 채우지 않고, 대학마다 다른 가중치를 쓰지 않음**: 핵심 지표 하나라도 없으면 제외(사유 저장). 재학생(정원내) 300명 미만도 제외.
4. **평가 단위**: 학교종류 '대학교'만. 제2~4캠퍼스는 대표학교(본교)에 합산(분자·분모 합 또는 알맞은 분모 가중평균), 분교는 따로.
5. **빠진 지표와 이유**: 산학협력(특허·기술이전 — 46~61곳이 공시 행 없음, 0과 미공시 구분 불가), 재정(사립만 해당), 유지취업률·창업·외국인 교원(공시 추이에 없음), 전임교원 1인당 학생 수(확보율과 중복).
6. **표준화**: 방향 맞춤 → 금액은 그해 중앙값 대비 → 치우친 지표 로그 → 상하위 1% 윈저라이징 → Z. 영역 점수 = 영역 내 Z 평균, 표시 점수 = 평균 50·표준편차 10.
7. **MOMENTUM**: 기준연도(2025) 표준화 모수를 과거 연도(2024·2022·2020·2015)에 그대로 적용, 균형 패널, 점수 변화로 표시(순위 변화 아님).
8. **몬테카를로**: 디리클레(α = CONSENSUS×100) 1만 회, 시드 20261203 고정. "모형 민감도"이며 확률 예측이 아님을 화면에 명시.
9. **피인용(OpenAlex) 지표는 충족률 90% 이상일 때만 자동 포함**(`atlas_index.py` 의 OA 게이트). 현재 충족률 90.0%로 포함(아래 4-1).

---

## 4. 남은 일(우선순위 순)

### 4-1. OpenAlex 피인용 수집 — 완료(2026-12-03)

- 211개 ROR × 5개 기간 × 3개 집계 = 3,165개 값 확보. 현재 기간·전 기간 모두 완료.
- 무료 키 이메일 인증은 사용자 승인과 인증 완료 후 진행했다. 키·이메일은 저장소·보고서에 기록하지 않았고, 발급 키는 수집 세션의 메모리에만 보관했다.
- 한국성서대·가톨릭꽃동네대·강서대·광신대·서울한영대 5곳을 공식 도메인·교명 이력·ROR 원자료로 수동 연결했다. 근거는 data/manual/matches.json. 이름 유사도만으로 연결하지 않았다.
- 기존 평가 대상 170곳 중 153곳(90%)이 최근 논문 50편·세 집계 완료 조건을 충족했다. 기존 90% 게이트를 유지해 피인용 2개 지표를 포함했다. 평가 대상은 153곳, 제외는 40곳이다. 종전 인수인계서의 “분교 3곳만 제외” 예상과 달리 최소 논문 수·결측 조건으로 총 17곳이 추가 제외됐다.
- 전체 수집기가 0.25초 요청 간격을 공유하고, 요청마다 원자적으로 저장한다. 일일 한도·권한 오류에서 중단하며 재실행 시 완료 값을 건너뛴다. 선택적 OPENALEX_API_KEY 지원. 상세는 docs/MAINTENANCE.md.
- 미수집 피인용값을 0으로 채우던 계산을 수정했다. all·top10·top1이 모두 있어야 계산하며 관측된 0은 보존한다.
- 모형 재계산·로컬 배포 데이터 교체·웹 빌드를 완료했다. GitHub 공개·푸시는 하지 않았다.

### 4-2. 추가 기획서 7–10장 반영 — 완료

- 전체 원문은 docs/REQUIREMENTS_2_0.md. 메인 우선 배치·모바일 근거 확인·BETA·대학별 충족률·버전 공개를 구현했다.
- 상세 구현·검증은 docs/UI_UX_2026-12-03.md, 분석 최종 산출물은 docs/ATLAS_RESULTS.md.

### 4-3. 2.0 공개(사용자 승인 후)
1. 로컬 미리보기로 결과 확인을 받는다: 바탕 화면 `.claude\launch.json` 의 `ua-dist`(포트 8871, `web/dist` 미리보기).
2. 390px 모바일·1280px 데스크톱에서 2.0 여섯 화면과 서울대 프로필 점검 완료. 표 넘침 수정, 검색·필터·메뉴·가중치·비교·기간 조작 검사 통과. 추가 기획서의 메인 배치와 상세 근거·재현성 요구사항까지 반영했다.
3. 승인되면 `atlas-index-2` 를 `main` 에 병합 → push → Actions 배포. 배포 반영을 반복 확인하지 말 것(사용자 원칙: push 성공까지만).

### 4-4. databrew 허브 카드 — **커밋 안 된 변경이 남아 있음**
- 위치: `_Projects\databrew`. 변경: `index.html`·`en/index.html`(카드), `sitemap.xml`, `projects/university-atlas/`, `en/projects/university-atlas/`, `content/university-atlas.md`, `shots/university-atlas*.jpg`, `thumbs/magazine/university-atlas.webp`.
- 한·영 카드·프로젝트 소개와 메인 캡처를 **2.0 BETA** 내용으로 로컬 갱신했다. 공개·푸시는 승인 후. 썸네일은 허브 표지 양식(사진 배경·흰 제목·구리 밑줄·부제)에 맞춰 만들었음.
- 같은 저장소의 `content/lee-gpt.md`, `projects/lee-gpt/` 는 **다른 작업의 미커밋 파일**이다. 건드리거나 함께 커밋하지 말 것.

### 4-5. 그 밖의 과제
- QS·U.S. News: 수집 차단(QS 403 반복·권한 검사 차단, U.S. News 연결 끊김). 우회하지 않음. 사용자가 파일을 `data/inbox/qs|usnews/` 에 주면 `gated_import.py` 로 반영 가능(허락 기록 `consent/<기관>.json` 필요).
- 중앙일보 2024년 이전·31위 이하, THE 학문별 순위 미수집.
- 대학 식별 미연결 약 620건(`data/review/match_queue.json`), 수동 연결 63건(`data/manual/matches.json`).
- 대학별 OG/SEO 없음(HashRouter), 차트 이미지 저장 기능 없음, 웹 관리자 없음(CLI 파이프라인 + `docs/MAINTENANCE.md`).

---

## 5. 실행 방법

```powershell
cd "C:\Users\kimwo\OneDrive\바탕 화면\_Projects\university-atlas"
$env:PYTHONPATH="pipeline"; $env:PYTHONIOENCODING="utf-8"
python -m ua.parse_sources            # 원자료 → data/clean
python -m ua.identity                 # 대학 식별(ROR) → links.json, data/review/*
python -m ua.build_release            # staging 생성(findings·atlas_index 포함)
python -m ua.publish                  # 감사 통과 시에만 web/public/data 교체(실패 시 기존 유지)
cd web; npm ci; npm run build
python -m pytest -q tests             # (저장소 루트에서, PYTHONPATH=pipeline)
```

- 주요 모듈: `pipeline/ua/atlas_index.py`(2.0 모형 전체), `validate.py`(감사 18항목), `fetch_*.py`(수집기), `gated_import.py`(허락 필요한 평가 가져오기)
- 2.0 출력: `web/public/data/atlas/{ranking,model,momentum,gap,excluded}.json`
- 수기 자료: `data/manual/`(matches·methodology·kr_breaks·atlas_weight_map·joongang_overall·hankyung_2025_overall)
- 배포 도메인 관리: `_Projects\databrew-control\scripts\domains.py`(registry 항목 `university-atlas`, state live)

---

## 6. 지켜야 할 원칙·주의

- 수집은 공개 경로만, 요청 간격 유지. **봇 차단·CAPTCHA·권한 검사 차단은 우회하지 않는다.**
- 대학알리미 다운로드 사유는 사용자 승인값(기타 'databrew' / 언론보도)만 사용.
- 비밀값: Cloudflare·GitHub 토큰은 `_Projects\databrew\.env.txt`(git 제외). 값을 출력·커밋하지 말 것. GitHub 토큰은 workflow dispatch 권한 없음(403).
- 이름이 비슷하다는 이유로 대학을 합치지 않는다(ROR·정해진 변형 규칙·수동 확인만).
- 라이덴은 순위 번호를 표시하지 않는다(지표값만).
- 공개 화면에는 독자에게 필요한 문구만, 검증·방법 설명은 접기(details)로.
- 답변·보고는 한국어, 결과는 보고서 형식(정상 / 미검증 / 필수 해결).
- 공개·푸시는 사용자 승인 후.

---

## 7. 참고 문서

- `docs/ATLAS_METHOD.md` — 2.0 가중치·지표·모형·통계 결과
- `docs/AUDIT_REPORT.md` — 최근 감사 결과
- `docs/DATA_INVENTORY.md` — 출처·재이용 조건·미확보 목록
- `docs/MAINTENANCE.md` — 갱신 절차
- `docs/METHODOLOGY_CHANGES.md` — 평가기관 방법론 변경 이력
- `docs/PERMISSION_REQUESTS.md` — 이용 허락 요청 목록
- `docs/DATABREW_REGISTRATION.md` — 허브 등록용 소개(2.0 BETA 문구 갱신 완료)

## 8. 2026-12-03 후속 작업 검증

상세 결과와 남은 승인 사항: [후속 검증 보고서](FOLLOWUP_2026-12-03.md). 추가 기획서 반영은 docs/UI_UX_2026-12-03.md를 확인한다. university-atlas와 허브 변경은 공개 승인 전까지 로컬에 있다.

## 9. 추가 기획서 완료 상태

모형 2.0.0-beta.2. 공개 수치 정밀도를 보존했고 여섯 모형의 순위·점수 재현 검사가 통과했다. CLI 자동 갱신과 Python 26개·웹 5개·13개 화면 검증을 완료했다. 공개·푸시만 승인 대기다. 상세: [추가 기획서 반영 보고서](UI_UX_2026-12-03.md).

2026-12-03 사용자가 GitHub 게시와 `univ-atlas.databrew.co.kr` 공개를 승인했다. 기존 공개·푸시 승인 대기 문구는 이 요청으로 해소되었으며, GitHub Pages의 main 배포로 진행한다.

## 10. 영어 버전

13개 전체 화면에 한국어·영어 전환을 추가했다. 영어 주소는 `https://univ-atlas.databrew.co.kr/#/?lang=en`이며 화면·유형 선택을 유지한다. 평가 대상 153곳의 영문명은 기존 식별 자료를 사용한다. 공개 JSON·모형·점수는 변경하지 않았다. 유지보수와 검증 기록은 [ENGLISH_VERSION.md](ENGLISH_VERSION.md).
