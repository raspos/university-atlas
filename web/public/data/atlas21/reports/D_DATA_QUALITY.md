> **2026-12-05 후속 검증:** 교육부 2025-04-01 기준 모집단 189곳, 18지표 평가 154곳·제외 35곳을 확인했습니다. 5개 기관의 원문 배점 81개도 대조했습니다. 공통 17지표 권고 후보는 154곳입니다. [후속 검증 보고서](FOLLOWUP_20261205.md)를 우선 참고하세요. 아래의 193/153·150 수치는 보존된 12월 4일 기준 표본에 해당합니다.

2026-12-04 · by databrew · 공개 기본 모형 2.0.1-beta.1 / 비교 베타 2.1.0-beta.1

공개 기본 CONSENSUS의 153곳 점수·순위는 b241aee 기준과 동일하다. 주요 방법론 변경은 베타 비교이며 공식 변경 승인을 뜻하지 않는다. 아래 표본·가중치·자료 제한을 함께 읽어야 한다.

# D. 데이터 품질 보고서

보존된 후보 193곳,평가 153곳(79.27%),제외 40곳.153=일반 146+과기특성화 5+분교 2. 공식 2025 모집단의 법적 분교는 5곳이며, 이 중 3곳은 피인용 지표 미확보로 평가에서 제외되어 평가 표본의 분교는 2곳이다.

## 원자료 대조

| 파일 | SHA256 | 대조셀 | 누락 | 불일치 |
| --- | --- | --- | --- | --- |
| data\raw\academyinfo_trend\013_admission.xlsx | 5d68563fb87297f31329fbfcc991c938f3889bc1a93d4a78d3ba392c5dc4511f | 28734 | 0 | 0 |
| data\raw\academyinfo_trend\015_enrolled_fill.xlsx | 7d961d52b717e42ed82eb113260cfc8a65f6cb96edf4ca0f414ba17d3de5b42a | 4934 | 0 | 0 |
| data\raw\academyinfo_trend\019_students.xlsx | ca3ee77865200ec39d592b13d5534704e1cea3e57c9217317b8152d45b3471ae | 9818 | 0 | 0 |
| data\raw\academyinfo_trend\021_foreign.xlsx | e464c0d86f1df767fcf6003c065ee9a66a50262b390c5b0016a8aedc2a52feff | 8786 | 0 | 0 |
| data\raw\academyinfo_trend\025_dropout.xlsx | d780e0c61fb8391dd24966c0f4cbc0a28adf395dffccb2a09d2cab2dbe1dd30b | 14673 | 0 | 0 |
| data\raw\academyinfo_trend\039_employment.xlsx | 9ffd32e00487432fbaebcdfbd4ce71961c9d48840c0fc793a935a792c495e291 | 16161 | 0 | 0 |
| data\raw\academyinfo_trend\041_faculty.xlsx | 16e0e9b2ab73b9bda896e8ec4b09bbe20ecd3a9938a572084307f42676599162 | 9464 | 0 | 0 |
| data\raw\academyinfo_trend\047_spf.xlsx | d800901c500b478d49575f088547c6abdc31033616be663f46b2928a5347a9db | 9636 | 0 | 0 |
| data\raw\academyinfo_trend\043_faculty_ratio.xlsx | 20e574a03013d731d7463ffa293a4050fede76b4217e748d6b72852421953ba6 | 4818 | 0 | 0 |
| data\raw\academyinfo_trend\067_tuition.xlsx | 13de5c8dc2c7e50c9e65132def3d774e3b49f15f7b2aec98eb0e634cb3a98fb6 | 9534 | 0 | 0 |
| data\raw\academyinfo_trend\073_edu_spend.xlsx | 0a8da5a3bc61252f140234aa08d60284f05b97464289bc87864ba37adb25ae99 | 8108 | 0 | 0 |
| data\raw\academyinfo_trend\075_research_fund.xlsx | 68d5e0402875ee0f004938e81edd77350670cc9bb1b998e36bdf55ef886ab282 | 18756 | 0 | 0 |
| data\raw\academyinfo_trend\081_scholarship.xlsx | 11baf8e703dcd27920cd24867db3118b619cff3ad2d0a366e6abbc9cffbcfbd7 | 9732 | 0 | 0 |
| data\raw\academyinfo_trend\093_dorm.xlsx | 3745f28a20b05735cc82cc360a63562f5ff9efa66e6cfbc69f03431ca0243eb3 | 4373 | 0 | 0 |
| data\raw\academyinfo_trend\085_tech_transfer.xlsx | 58375d0d2cb3249a60e39ae41dc35560eb900d31f197949b9b975205885d2036 | 5784 | 0 | 0 |
| data\raw\academyinfo_trend\087_patent.xlsx | 0224e41f5a4964bbb23775563f4ff9463d8656128b4a9efd45d1e661c8aa8031 | 6458 | 0 | 0 |
| data\raw\academyinfo_trend\051_papers.xlsx | 3d56dd33032a74b1f77aa18fa3b9483dcd610ec4515005503ad44c29559c6d90 | 23450 | 0 | 0 |
| data\raw\academyinfo_trend\089_land_ratio.xlsx | abd8e752647c2f38c99a2f236b8d121434fb21b656bc5f080a170334b44d2e09 | 4417 | 0 | 0 |
| data\raw\academyinfo_trend\091_building_ratio.xlsx | 3893d6fce42429c0204a23b140a37087d02fa25e96d5e39b87039f3bc45330c6 | 4731 | 0 | 0 |
| data\raw\academyinfo_trend\095_endowment_ratio.xlsx | ad3342cdc9104d1b385e043696c68af6cdcf375ff2af6bc5a0f7dcf793890a86 | 3225 | 0 | 0 |
| data\raw\academyinfo_trend\097_legal_burden.xlsx | 5c25e34fe980fbe58b215b7c55ea34b0c5c16f0dee3005c4d5b0a460189c48bd | 2598 | 0 | 0 |

진학원자료학과별합계검사 8994건,상태 PASS. 분모 0에따라원자료 0을결측으로바꾼예외 1660건은상세로컬로그에보존한다. 모든 0을관측 0으로인정하거나결측을 0으로채우지않는다.

## 지표별 확보율(후보 193)

| 지표 | 확보 | 후보 | 확보율% |
| --- | --- | --- | --- |
| sci_pf | 186 | 193 | 96.37 |
| dom_pf | 186 | 193 | 96.37 |
| res_ext_pf | 186 | 193 | 96.37 |
| res_int_pf | 186 | 193 | 96.37 |
| oa_pptop10 | 154 | 193 | 79.79 |
| oa_pptop1 | 154 | 193 | 79.79 |
| edu_spend | 187 | 193 | 96.89 |
| faculty_ratio | 187 | 193 | 96.89 |
| scholarship | 187 | 193 | 96.89 |
| dorm | 186 | 193 | 96.37 |
| building_ratio | 187 | 193 | 96.89 |
| employment | 186 | 193 | 96.37 |
| advance_rate | 186 | 193 | 96.37 |
| fill_rate | 186 | 193 | 96.37 |
| enrolled_fill | 187 | 193 | 96.89 |
| dropout | 187 | 193 | 96.89 |
| growth5 | 186 | 193 | 96.37 |
| foreign_ratio | 180 | 193 | 93.26 |

## 대학별 충족률과 제외사유

| 대학 | 평가 | 확보/18 | 사유 | 결측 |
| --- | --- | --- | --- | --- |
| 가야대학교(김해) | True | 18 | None |  |
| 가천대학교 | True | 18 | None |  |
| 가톨릭관동대학교 | True | 18 | None |  |
| 가톨릭꽃동네대학교 | False | 16 | 핵심 지표 결측: 피인용 상위 10% 논문 비율(OpenAlex, 분야 정규화), 피인용 상위 1% 논문 비율(OpenAlex, 분야 정규화) | oa_pptop10,oa_pptop1 |
| 가톨릭대학교 | True | 18 | None |  |
| 감리교신학대학교 | False | 16 | 핵심 지표 결측: 피인용 상위 10% 논문 비율(OpenAlex, 분야 정규화), 피인용 상위 1% 논문 비율(OpenAlex, 분야 정규화) | oa_pptop10,oa_pptop1 |
| 강남대학교 | True | 18 | None |  |
| 강서대학교 | False | 16 | 핵심 지표 결측: 피인용 상위 10% 논문 비율(OpenAlex, 분야 정규화), 피인용 상위 1% 논문 비율(OpenAlex, 분야 정규화) | oa_pptop10,oa_pptop1 |
| 강원대학교 | True | 18 | None |  |
| 건국대학교 | True | 18 | None |  |
| 건국대학교(글로컬) | False | 16 | 핵심 지표 결측: 피인용 상위 10% 논문 비율(OpenAlex, 분야 정규화), 피인용 상위 1% 논문 비율(OpenAlex, 분야 정규화) | oa_pptop10,oa_pptop1 |
| 건양대학교 | True | 18 | None |  |
| 경기대학교 | True | 18 | None |  |
| 경남대학교 | True | 18 | None |  |
| 경동대학교 | True | 18 | None |  |
| 경북대학교 | True | 18 | None |  |
| 경상국립대학교 | True | 18 | None |  |
| 경성대학교 | True | 18 | None |  |
| 경운대학교 | True | 18 | None |  |
| 경일대학교 | True | 18 | None |  |
| 경희대학교 | True | 18 | None |  |
| 계명대학교 | True | 18 | None |  |
| 고려대학교 | True | 18 | None |  |
| 고려대학교(세종) | False | 16 | 핵심 지표 결측: 피인용 상위 10% 논문 비율(OpenAlex, 분야 정규화), 피인용 상위 1% 논문 비율(OpenAlex, 분야 정규화) | oa_pptop10,oa_pptop1 |
| 고신대학교 | True | 18 | None |  |
| 광신대학교 | True | 18 | None |  |
| 광운대학교 | True | 18 | None |  |
| 광주가톨릭대학교 | False | 16 | 정원내 재학생 300명 미만(1인당 지표 불안정) | oa_pptop10,oa_pptop1 |
| 광주과학기술원 | True | 18 | None |  |
| 광주대학교 | True | 18 | None |  |
| 광주여자대학교 | True | 18 | None |  |
| 국립경국대학교 | True | 18 | None |  |
| 국립공주대학교 | True | 18 | None |  |
| 국립군산대학교 | True | 18 | None |  |
| 국립금오공과대학교 | True | 18 | None |  |
| 국립목포대학교 | True | 18 | None |  |
| 국립목포해양대학교 | True | 18 | None |  |
| 국립부경대학교 | True | 18 | None |  |
| 국립순천대학교 | True | 18 | None |  |
| 국립창원대학교 | True | 18 | None |  |
| 국립한국교통대학교 | True | 18 | None |  |
| 국립한국해양대학교 | True | 18 | None |  |
| 국립한밭대학교 | True | 18 | None |  |
| 국민대학교 | True | 18 | None |  |
| 극동대학교 | True | 18 | None |  |
| 금강대학교 | False | 15 | 정원내 재학생 300명 미만(1인당 지표 불안정) | oa_pptop10,oa_pptop1,foreign_ratio |
| 김천대학교 | True | 18 | None |  |
| 나사렛대학교 | True | 18 | None |  |
| 남부대학교 | True | 18 | None |  |
| 남서울대학교 | True | 18 | None |  |
| 단국대학교 | True | 18 | None |  |
| 대구가톨릭대학교 | True | 18 | None |  |
| 대구경북과학기술원 | True | 18 | None |  |
| 대구대학교 | True | 18 | None |  |
| 대구예술대학교 | False | 16 | 정원내 재학생 300명 미만(1인당 지표 불안정) | oa_pptop10,oa_pptop1 |
| 대구한의대학교 | True | 18 | None |  |
| 대신대학교 | False | 16 | 핵심 지표 결측: 피인용 상위 10% 논문 비율(OpenAlex, 분야 정규화), 피인용 상위 1% 논문 비율(OpenAlex, 분야 정규화) | oa_pptop10,oa_pptop1 |
| 대전가톨릭대학교 | False | 16 | 정원내 재학생 300명 미만(1인당 지표 불안정) | oa_pptop10,oa_pptop1 |
| 대전대학교 | True | 18 | None |  |
| 대전신학대학교 | False | 14 | 정원내 재학생 300명 미만(1인당 지표 불안정) | oa_pptop10,oa_pptop1,dorm,foreign_ratio |
| 대진대학교 | True | 18 | None |  |
| 덕성여자대학교 | True | 18 | None |  |
| 동국대학교 | True | 18 | None |  |
| 동국대학교(WISE) | True | 18 | None |  |
| 동덕여자대학교 | True | 18 | None |  |
| 동명대학교 | True | 18 | None |  |
| 동서대학교 | True | 18 | None |  |
| 동신대학교 | True | 18 | None |  |
| 동아대학교 | True | 18 | None |  |
| 동양대학교 | True | 18 | None |  |
| 동의대학교 | True | 18 | None |  |
| 루터대학교 | False | 15 | 정원내 재학생 300명 미만(1인당 지표 불안정) | oa_pptop10,oa_pptop1,foreign_ratio |
| 명지대학교 | True | 18 | None |  |
| 목원대학교 | True | 18 | None |  |
| 목포가톨릭대학교 | False | 15 | 핵심 지표 결측: 피인용 상위 10% 논문 비율(OpenAlex, 분야 정규화), 피인용 상위 1% 논문 비율(OpenAlex, 분야 정규화), 외국인 유학생 비율 | oa_pptop10,oa_pptop1,foreign_ratio |
| 배재대학교 | True | 18 | None |  |
| 백석대학교 | True | 18 | None |  |
| 부산가톨릭대학교 | True | 18 | None |  |
| 부산대학교 | True | 18 | None |  |
| 부산외국어대학교 | True | 18 | None |  |
| 부산장신대학교 | False | 15 | 정원내 재학생 300명 미만(1인당 지표 불안정) | oa_pptop10,oa_pptop1,foreign_ratio |
| 삼육대학교 | True | 18 | None |  |
| 상명대학교 | True | 18 | None |  |
| 상지대학교 | True | 18 | None |  |
| 서강대학교 | True | 18 | None |  |
| 서경대학교 | True | 18 | None |  |
| 서울과학기술대학교 | True | 18 | None |  |
| 서울기독대학교 | False | 16 | 핵심 지표 결측: 피인용 상위 10% 논문 비율(OpenAlex, 분야 정규화), 피인용 상위 1% 논문 비율(OpenAlex, 분야 정규화) | oa_pptop10,oa_pptop1 |
| 서울대학교 | True | 18 | None |  |
| 서울시립대학교 | True | 18 | None |  |
| 서울신학대학교 | True | 18 | None |  |
| 서울여자대학교 | True | 18 | None |  |
| 서울장신대학교 | False | 16 | 정원내 재학생 300명 미만(1인당 지표 불안정) | oa_pptop10,oa_pptop1 |
| 서울한영대학교 | False | 16 | 핵심 지표 결측: 피인용 상위 10% 논문 비율(OpenAlex, 분야 정규화), 피인용 상위 1% 논문 비율(OpenAlex, 분야 정규화) | oa_pptop10,oa_pptop1 |
| 서원대학교 | True | 18 | None |  |
| 선문대학교 | False | 17 | 핵심 지표 결측: 신입생 충원율(정원내) | fill_rate |
| 성결대학교 | True | 18 | None |  |
| 성공회대학교 | True | 18 | None |  |
| 성균관대학교 | True | 18 | None |  |
| 성신여자대학교 | True | 18 | None |  |
| 세명대학교 | True | 18 | None |  |
| 세종대학교 | True | 18 | None |  |
| 세한대학교 | True | 18 | None |  |
| 송원대학교 | True | 18 | None |  |
| 수원가톨릭대학교 | False | 16 | 정원내 재학생 300명 미만(1인당 지표 불안정) | oa_pptop10,oa_pptop1 |
| 수원대학교 | True | 18 | None |  |
| 숙명여자대학교 | True | 18 | None |  |
| 순천향대학교 | True | 18 | None |  |
| 숭실대학교 | True | 18 | None |  |
| 신경주대학교 | True | 18 | None |  |
| 신라대학교 | True | 18 | None |  |
| 신한대학교 | True | 18 | None |  |
| 아신대학교 | False | 16 | 정원내 재학생 300명 미만(1인당 지표 불안정) | oa_pptop10,oa_pptop1 |
| 아주대학교 | True | 18 | None |  |
| 안양대학교 | True | 18 | None |  |
| 연세대학교 | True | 18 | None |  |
| 연세대학교(미래) | True | 18 | None |  |
| 영남대학교 | True | 18 | None |  |
| 영남신학대학교 | False | 16 | 핵심 지표 결측: 피인용 상위 10% 논문 비율(OpenAlex, 분야 정규화), 피인용 상위 1% 논문 비율(OpenAlex, 분야 정규화) | oa_pptop10,oa_pptop1 |
| 영산선학대학교 | False | 16 | 정원내 재학생 300명 미만(1인당 지표 불안정) | oa_pptop10,oa_pptop1 |
| 예수대학교 | False | 15 | 핵심 지표 결측: 피인용 상위 10% 논문 비율(OpenAlex, 분야 정규화), 피인용 상위 1% 논문 비율(OpenAlex, 분야 정규화), 외국인 유학생 비율 | oa_pptop10,oa_pptop1,foreign_ratio |
| 예원예술대학교 | True | 18 | None |  |
| 용인대학교 | True | 18 | None |  |
| 우석대학교 | True | 18 | None |  |
| 우송대학교 | True | 18 | None |  |
| 울산과학기술원 | True | 18 | None |  |
| 울산대학교 | True | 18 | None |  |
| 원광대학교 | True | 18 | None |  |
| 위덕대학교 | True | 18 | None |  |
| 유원대학교 | False | 16 | 핵심 지표 결측: 피인용 상위 10% 논문 비율(OpenAlex, 분야 정규화), 피인용 상위 1% 논문 비율(OpenAlex, 분야 정규화) | oa_pptop10,oa_pptop1 |
| 을지대학교 | True | 18 | None |  |
| 이화여자대학교 | True | 18 | None |  |
| 인제대학교 | True | 18 | None |  |
| 인천가톨릭대학교 | True | 18 | None |  |
| 인천대학교 | True | 18 | None |  |
| 인하대학교 | True | 18 | None |  |
| 장로회신학대학교 | False | 16 | 핵심 지표 결측: 피인용 상위 10% 논문 비율(OpenAlex, 분야 정규화), 피인용 상위 1% 논문 비율(OpenAlex, 분야 정규화) | oa_pptop10,oa_pptop1 |
| 전남대학교 | True | 18 | None |  |
| 전북대학교 | True | 18 | None |  |
| 전주대학교 | True | 18 | None |  |
| 제주국제대학교 | False | 16 | 정원내 재학생 300명 미만(1인당 지표 불안정) | oa_pptop10,oa_pptop1 |
| 제주대학교 | True | 18 | None |  |
| 조선대학교 | True | 18 | None |  |
| 중부대학교 | True | 18 | None |  |
| 중앙대학교 | True | 18 | None |  |
| 중앙승가대학교 | False | 12 | 정원내 재학생 300명 미만(1인당 지표 불안정) | sci_pf,dom_pf,res_ext_pf,res_int_pf,oa_pptop10,oa_pptop1 |
| 중원대학교 | True | 18 | None |  |
| 차의과학대학교 | True | 18 | None |  |
| 창신대학교 | True | 18 | None |  |
| 청주대학교 | True | 18 | None |  |
| 초당대학교 | True | 18 | None |  |
| 총신대학교 | True | 18 | None |  |
| 추계예술대학교 | False | 16 | 핵심 지표 결측: 피인용 상위 10% 논문 비율(OpenAlex, 분야 정규화), 피인용 상위 1% 논문 비율(OpenAlex, 분야 정규화) | oa_pptop10,oa_pptop1 |
| 충남대학교 | True | 18 | None |  |
| 충북대학교 | True | 18 | None |  |
| 칼빈대학교 | True | 18 | None |  |
| 평택대학교 | True | 18 | None |  |
| 포항공과대학교 | True | 18 | None |  |
| 한경국립대학교 | True | 18 | None |  |
| 한국공학대학교 | True | 18 | None |  |
| 한국과학기술원 | True | 18 | None |  |
| 한국교원대학교 | True | 18 | None |  |
| 한국기술교육대학교 | True | 18 | None |  |
| 한국성서대학교 | False | 16 | 핵심 지표 결측: 피인용 상위 10% 논문 비율(OpenAlex, 분야 정규화), 피인용 상위 1% 논문 비율(OpenAlex, 분야 정규화) | oa_pptop10,oa_pptop1 |
| 한국에너지공과대학교 | False | 12 | 정원내 재학생 300명 미만(1인당 지표 불안정) | oa_pptop10,oa_pptop1,employment,advance_rate,growth5,foreign_ratio |
| 한국외국어대학교 | True | 18 | None |  |
| 한국전통문화대학교 | True | 18 | None |  |
| 한국체육대학교 | True | 18 | None |  |
| 한국침례신학대학교 | True | 18 | None |  |
| 한국항공대학교 | True | 18 | None |  |
| 한남대학교 | True | 18 | None |  |
| 한동대학교 | True | 18 | None |  |
| 한라대학교 | True | 18 | None |  |
| 한림대학교 | True | 18 | None |  |
| 한서대학교 | True | 18 | None |  |
| 한성대학교 | True | 18 | None |  |
| 한세대학교 | True | 18 | None |  |
| 한신대학교 | True | 18 | None |  |
| 한양대학교 | True | 18 | None |  |
| 한양대학교(ERICA) | False | 16 | 핵심 지표 결측: 피인용 상위 10% 논문 비율(OpenAlex, 분야 정규화), 피인용 상위 1% 논문 비율(OpenAlex, 분야 정규화) | oa_pptop10,oa_pptop1 |
| 한일장신대학교 | False | 16 | 핵심 지표 결측: 피인용 상위 10% 논문 비율(OpenAlex, 분야 정규화), 피인용 상위 1% 논문 비율(OpenAlex, 분야 정규화) | oa_pptop10,oa_pptop1 |
| 협성대학교 | True | 18 | None |  |
| 호남대학교 | True | 18 | None |  |
| 호남신학대학교 | False | 16 | 핵심 지표 결측: 피인용 상위 10% 논문 비율(OpenAlex, 분야 정규화), 피인용 상위 1% 논문 비율(OpenAlex, 분야 정규화) | oa_pptop10,oa_pptop1 |
| 호서대학교 | True | 18 | None |  |
| 홍익대학교 | True | 18 | None |  |
| 화성의과학대학교 | False | 16 | 핵심 지표 결측: 피인용 상위 10% 논문 비율(OpenAlex, 분야 정규화), 피인용 상위 1% 논문 비율(OpenAlex, 분야 정규화) | oa_pptop10,oa_pptop1 |
| 영산대학교 | False | 0 | 해당 연도 공시 없음 | sci_pf,dom_pf,res_ext_pf,res_int_pf,oa_pptop10,oa_pptop1,edu_spend,faculty_ratio,scholarship,dorm,building_ratio,employment,advance_rate,fill_rate,enrolled_fill,dropout,growth5,foreign_ratio |
| 한국전통문화대학교(일반) | False | 0 | 해당 연도 공시 없음 | sci_pf,dom_pf,res_ext_pf,res_int_pf,oa_pptop10,oa_pptop1,edu_spend,faculty_ratio,scholarship,dorm,building_ratio,employment,advance_rate,fill_rate,enrolled_fill,dropout,growth5,foreign_ratio |
| 가야대학교 | False | 0 | 해당 연도 공시 없음 | sci_pf,dom_pf,res_ext_pf,res_int_pf,oa_pptop10,oa_pptop1,edu_spend,faculty_ratio,scholarship,dorm,building_ratio,employment,advance_rate,fill_rate,enrolled_fill,dropout,growth5,foreign_ratio |
| 선교청대학교 | False | 0 | 해당 연도 공시 없음 | sci_pf,dom_pf,res_ext_pf,res_int_pf,oa_pptop10,oa_pptop1,edu_spend,faculty_ratio,scholarship,dorm,building_ratio,employment,advance_rate,fill_rate,enrolled_fill,dropout,growth5,foreign_ratio |
| 인천대학교 | False | 0 | 해당 연도 공시 없음 | sci_pf,dom_pf,res_ext_pf,res_int_pf,oa_pptop10,oa_pptop1,edu_spend,faculty_ratio,scholarship,dorm,building_ratio,employment,advance_rate,fill_rate,enrolled_fill,dropout,growth5,foreign_ratio |
| 명신대학교 | False | 0 | 해당 연도 공시 없음 | sci_pf,dom_pf,res_ext_pf,res_int_pf,oa_pptop10,oa_pptop1,edu_spend,faculty_ratio,scholarship,dorm,building_ratio,employment,advance_rate,fill_rate,enrolled_fill,dropout,growth5,foreign_ratio |

## 식별자 전수 결과

193곳의 학교코드·대표코드·ROR 존재 및 관계·영문명·연도별 교명·기관별 ID·연도별 결측을 identity.json에 기록했다. 동명 기관을 유사한 이름만으로 새로 연결하지 않았다. 경상국립대는 학교코드 0000007 / ROR 00saywf64가 일치한다. 저장된 중앙일보 수기 원본에 해당 행이 없어, 코드 오류로 간주하지 않았다. 중앙일보 자료 미수록을 실제 전 기간 미평가로 해석하지 않는다.

| 학교코드 | 날짜 | 사건 | 시계열 | 공식출처 |
| --- | --- | --- | --- | --- |
| 0000007 | 2021-03-01 | institution_merger | break | https://www.gnu.ac.kr/archives/cm/cntnts/cntntsView.do?cntntsId=4033&mi=7470 |
| 0000021 | 2025-03-01 | institution_merger | break | https://www.gknu.ac.kr/main/board/view.do?board_idx=224924&manage_idx=1&menu_idx=72&search.category1=106 |
| 0000037 | 2023-03-01 | institution_merger | break | https://www.moe.go.kr/boardCnts/viewRenew.do?boardID=294&boardSeq=92934&lev=0&m=020402&opType=N&page=1&s=moe&searchType=null&statusYN=W |
| 0000003 | 2026-03-01 | institution_merger | break | https://new.kangwon.ac.kr/iphak/index.do |
| 0000028 | 2026-03-01 | institution_merger | break | https://www.changwon.ac.kr/portal/na/ntt/selectNttInfo.do?mi=13606&nttSn=1403873 |
| 0000039 | 2012-03-01 | legal_type_conversion | break | https://www.hanbat.ac.kr/thumbnail/dataDetail/BULLETIN_202403070536366460.pdf |
| 0000034 | 2023-11-16 | rename | continuous | https://aicc.ut.ac.kr/120th/sub02_00.do |

강원·창원의 2026년 통합을 2025년 성과와 혼동하지 않는다. 과거 산업대학→일반대학의 학교코드 전환이나 폐교 대학 제외로 장기 모집단이 달라질 수 있다. 이전 대학의 비율·점수를 임의로 합산하지 않는다.

## 시점·단위·남은 자료

공시연도와 실적연도는 input_provenance 및 원자료 행에 별도로 보존한다.2025년 공시는 모든 지표의 성과가 2025년에 발생했다는 뜻이 아니다. 취업 등 지표의 실적 시차는 파일별 관측 기준연도로 확인한다. OpenAlex논문창은 2021–2024등 4년,수집일은 reproducibility.json에 있다. 개별 공시 행에는 독립적인 수집일이 없어 해시로 동일 스냅샷을 식별한다.

외국인 전임교원·외국인 학업 유지 및 졸업·학문계열 구성·대학원 비중·과거 지표 정의 변경·2025년 당시 법적 모집단 자료가 추가로 필요하다. 교육비의 전체 학부+대학원 분모와 현 캠퍼스 집계 분모의 차이, 과거 금액 단위의 예외도 원 공시 지침과 맞춰야 한다.93건의 금액 규칙 차이를 확인했으나 대부분 미사용 총액이다. 연도에 따른 일괄 보정을 진실로 간주하지 않았다.

## 공식 방법론 대조

| 기관 | 1차출처 | 확인/한계 |
| --- | --- | --- |
| ARWU2025 | https://www.shanghairanking.com/methodology/arwu/2025 | 6항목 10/20/20/20/20/10 확인;PCP는단순규모가아닌복합 1인당학술성과 |
| THE2025 | https://www.timeshighereducation.com/sites/default/files/breaking_news_files/the_2025_world_university_rankings_methodology.pdf | 17개양수가중지표+0%해외교류=18;본평가 2027방법론과섞지않음 |
| CWUR | https://www.cwur.org/methodology/world-university-rankings.php | 교육 25·동문취업 25·교수 10·연구 40;동문고위직은현재졸업취업률과다름 |
| 중앙 2026 | https://www.joongang.co.kr/article/25481316 | 32지표 240점,4부문 80/55/75/30확인;세부그래픽의모든배점독립재확인미완료 |
| 한경 2025 | https://www.hankyung.com/article/2025092443477 | 기관원문순위표확인;저장수기재분류의모든세부개념을독립확인하지못함 |

공식 총점 확인과 ATLAS 재분류의 개념적 타당성은 별개다. 미확인 세부 항목을 임의로 배분하지 않았다. 기존 수기표를 보존한 조건부 모형 비교를 제공한다.

행정구역근거: [행정안전부](https://www.mois.go.kr/frt/bbs/type010/commonSelectBoardArticle.do?bbsId=BBSMSTR_000000000008&nttId=126845). 정식명칭전남광주통합특별시·시행 2026-07-01. “전남광주”는다운로드원라벨이며공식약칭으로인증하지않았다. 현재경계집단과과거공시지역을자동동일시하지않는다.
