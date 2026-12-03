# 데이터 감사 보고서

- 수집 기준일: 2026-12-03
- 판정: 통과 (차단 0건, 경고 2건)

## 검사 결과

| 번호 | 항목 | 결과 | 내용 |
|---|---|---|---|
| 1 | 대학 ID 중복 | 정상 | 검색 4204건, 파일 4204개, 중복 0 |
| 2 | 한 판 안에서 같은 대학이 두 번 나옴(잘못된 연결) | 정상 | 없음 |
| 3 | 원자료 국가 ↔ ROR 국가 | 정상 | 0건 [] |
| 4 | 평가 연도(판) 연속성 | 정상 | ARWU 2003–2026, CWUR 2012–2026 모두 있음 |
| 5 | 공동 순위 다음 순위 건너뛰기(1,2,2,4) | 오류 | [["the", 2016, 104, 105], ["the", 2017, 132, 133], ["the", 2019, 42, 43], ["the", 2022, 92, 93], ["the", 2025, 79, 80], ["the", 2026, 82, 83]] |
| 6 | 순위 구간 보존(중간값 변환 없음) | 정상 | 구간 오류 0, 해석 불가 [] |
| 7 | 단위 변환(천원↔원) | 정상 | 금액 항목 중앙값 연속 |
| 8 | 누락 데이터 | 정상 | 판별 결과 수 정상 |
| 10 | 원본 ↔ 배포값 대조(표본) | 정상 | 표본 전부 일치 |
| 11 | 방법론 단절 판의 변동 미계산 | 정상 | 단절 판 모두 변동 없음 처리 |
| 12 | 출처 URL | 오류 | [["https://ror.org/04h9pn542", 429], ["https://www.topuniversities.com/world-university-rankings", 403]] |
| 13 | 라이덴 표에 순위 필드 없음(지표값만) | 정상 | 없음 |
| 10.2 | 원본 ↔ 배포값 대조(CWUR·GRAS·THE·대학알리미·라이덴 표본) | 정상 | 표본 전부 일치 |
| 14 | 대학알리미 연도 보존(정제본 → 배포본) | 정상 | 모든 지표 연도 보존 |
| 15 | 국가별 상위권 대학 수 재계산(ARWU 4개 판 × 10·100위) | 정상 | 일치 |
| 16 | 발견 수치 독립 재계산(ARWU 원자료 국가 문자열) | 정상 | 첫 판·최신 판 미·중·일·한 500위 안 대학 수 일치 |
| 17 | 대학알리미 교차 대조(대학주요정보 2026 ↔ 공시 추이) | 정상 | 비교 727건, 차이 0건 [] |
| 18 | ATLAS INDEX(가중치 합·지표 중복·결측 대체 없음·제외 사유·독립 재계산) | 정상 | 153개 대학 전부 재계산 순위 일치 |

## 수록 규모

```
{
 "universities": 4204,
 "countries": 124,
 "agencies": 6,
 "ranked_universities": 4016,
 "kr_universities": 310
}
```

## 대학 식별 연결 현황(출처|상태: 건수)

```
{
 "academyinfo|conflict_same_ror": 13,
 "academyinfo|linked": 215,
 "academyinfo|no_ko_label": 34,
 "academyinfo|not_main_campus": 52,
 "arwu|ambiguous": 6,
 "arwu|conflict_same_ror": 20,
 "arwu|linked": 2442,
 "arwu|no_exact_name": 213,
 "cwur|ambiguous": 3,
 "cwur|linked": 2590,
 "cwur|no_exact_name": 272,
 "leiden|linked": 1618,
 "the|ambiguous": 8,
 "the|conflict_same_ror": 1,
 "the|linked": 2242,
 "the|no_exact_name": 216
}
```

## 순위 100계단 이상 변동(개별 순위끼리, 정보): 1284건


## 경고

- [5] 공동 순위 다음 순위 건너뛰기(1,2,2,4): [('the', 2016, 104, 105), ('the', 2017, 132, 133), ('the', 2019, 42, 43), ('the', 2022, 92, 93), ('the', 2025, 79, 80), ('the', 2026, 82, 83)]
- [12] 출처 URL: [('https://ror.org/04h9pn542', 429), ('https://www.topuniversities.com/world-university-rankings', 403)]

## 빌드 기록

```
{
 "entities": 4204,
 "kr_eval_unmatched": [],
 "ranking_tables": 604,
 "kr_year_dropped_mostly_zero": [
  "building_ratio:2008",
  "building_ratio:2009",
  "building_ratio:2010",
  "building_ratio:2011",
  "building_ratio:2012",
  "building_ratio:2013",
  "enrolled_fill:2008",
  "enrolled_fill:2009",
  "enrolled_fill:2010",
  "enrolled_fill:2011",
  "enrolled_fill:2012",
  "land_ratio:2008",
  "land_ratio:2009",
  "land_ratio:2010",
  "land_ratio:2011",
  "land_ratio:2012",
  "land_ratio:2013",
  "land_ratio:2024",
  "land_ratio:2025",
  "land_ratio:2026",
  "med_quota:2008",
  "med_quota:2009",
  "med_quota:2010",
  "med_quota:2011",
  "med_quota:2012",
  "med_quota:2013",
  "med_quota:2014",
  "med_quota:2015",
  "med_quota:2016",
  "med_quota:2017",
  "med_quota:2018",
  "med_quota:2019",
  "med_quota:2020",
  "med_quota:2021",
  "med_quota:2022",
  "med_quota:2023",
  "med_quota:2024",
  "med_quota:2025",
  "med_quota:2026",
  "spf_enrolled:2008",
  "spf_enrolled:2009",
  "spf_enrolled:2010",
  "spf_enrolled:2011",
  "spf_enrolled:2012",
  "spf_enrolled:2013"
 ],
 "kr_dup_base_year_dropped": 3885,
 "kr_zero_as_na": 1660,
 "kr_money_unit_converted_years": [
  "edu_spend:2010",
  "edu_spend:2011",
  "edu_spend:2012",
  "edu_spend:2013",
  "edu_spend:2014",
  "edu_spend:2015",
  "edu_spend:2016",
  "edu_spend:2017",
  "edu_spend:2018",
  "edu_spend_total:2010",
  "edu_spend_total:2011",
  "edu_spend_total:2012",
  "edu_spend_total:2013",
  "edu_spend_total:2014",
  "edu_spend_total:2015",
  "edu_spend_total:2016",
  "edu_spend_total:2017",
  "edu_spend_total:2018",
  "scholarship:2008",
  "scholarship:2009",
  "scholarship:2010",
  "scholarship:2011",
  "scholarship:2012",
  "scholarship:2013",
  "scholarship:2014",
  "scholarship:2015",
  "scholarship:2016",
  "scholarship:2017",
  "scholarship:2018",
  "scholarship_total:2008",
  "scholarship_total:2009",
  "scholarship_total:2010",
  "scholarship_total:2011",
  "scholarship_total:2012",
  "scholarship_total:2013",
  "scholarship_total:2014",
  "scholarship_total:2015",
  "scholarship_total:2016",
  "scholarship_total:2017",
  "scholarship_total:2018",
  "tech_transfer_fee:2008",
  "tech_transfer_fee:2009",
  "tech_transfer_fee:2010",
  "tech_transfer_fee:2011",
  "tech_transfer_fee:2012",
  "tech_transfer_fee:2013",
  "tech_transfer_fee:2014",
  "tech_transfer_fee:2015",
  "tech_transfer_fee:2016",
  "tech_transfer_fee:2017",
  "tech_transfer_fee:2018",
  "tuition:2008",
  "tuition:2009",
  "tuition:2010",
  "tuition:2011",
  "tuition:2012",
  "tuition:2013",
  "tuition:2014",
  "tuition:2015",
  "tuition:2016",
  "tuition:2017",
  "tuition:2018",
  "tuition:2019"
 ],
 "univ_files": 4204
}
```