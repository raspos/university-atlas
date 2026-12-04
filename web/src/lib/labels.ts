// 표시 이름·단위·색. 색은 나라(엔티티)에 고정 — 필터로 바뀌지 않는다.
export const AGENCY_LABEL: Record<string, string> = {
  arwu: "ARWU",
  arwu_gras: "ARWU 학문별",
  cwur: "CWUR",
  the: "THE",
  joongang: "중앙일보",
  hankyung: "한경",
  leiden: "라이덴",
};
export const AGENCY_FULL: Record<string, string> = {
  arwu: "ARWU 세계대학학술순위",
  arwu_gras: "ARWU 학문별 순위(GRAS)",
  cwur: "CWUR 세계대학순위",
  the: "THE 세계대학순위",
  joongang: "중앙일보 대학평가",
  hankyung: "INUE·한경 대학평가",
  leiden: "CWTS 라이덴 랭킹",
};
export const INTL_AGS = ["arwu", "the", "cwur"] as const;
export const KR_AGS = ["joongang", "hankyung"] as const;
export const AG_COLOR: Record<string, string> = {
  arwu: "var(--s1)",
  the: "var(--s5)",
  cwur: "var(--s4)",
  joongang: "var(--s2)",
  hankyung: "var(--s3)",
};
export const AGENCY_SOURCE_URL: Record<string, (ed: number) => string> = {
  arwu: (ed) => `https://www.shanghairanking.com/rankings/arwu/${ed}`,
  arwu_gras: (ed) => `https://www.shanghairanking.com/rankings/gras/${ed}`,
  cwur: (ed) => `https://cwur.org/${({ 2018: "2018-19", 2019: "2019-20", 2020: "2020-21", 2022: "2022-23" } as Record<number, string>)[ed] ?? ed}.php`,
  leiden: () => "https://traditional.leidenranking.com/ranking/2026/list",
  the: (ed) => `https://www.timeshighereducation.com/world-university-rankings/${ed}/world-ranking`,
  joongang: (ed) => (ed === 2026 ? "https://news.nate.com/view/20261124n01417" : "https://news.nate.com/view/20251126n01428"),
  hankyung: () => "https://www.hankyung.com/article/2025092443477",
};

export const COUNTRY_COLOR: Record<string, string> = {
  US: "var(--s1)",
  CN: "var(--s2)",
  GB: "var(--s3)",
  JP: "var(--s4)",
  KR: "var(--s7)",
  DE: "var(--s6)",
  FR: "var(--s5)",
  AU: "var(--s8)",
};
export const OTHER_COLOR = "#94A3B8";
export const SERIES = ["var(--s1)", "var(--s2)", "var(--s3)", "var(--s4)", "var(--s5)"]; // 비교 대학 5곳(순서 고정)

export const FIELD_KO: Record<string, string> = {
  "All sciences": "전체 분야",
  "Biomedical and health sciences": "생의학·보건",
  "Life and earth sciences": "생명·지구과학",
  "Mathematics and computer science": "수학·컴퓨터과학",
  "Physical sciences and engineering": "물리과학·공학",
  "Social sciences and humanities": "사회과학·인문학",
};
export const GRAS_CAT_KO: Record<string, string> = {
  "Natural Sciences": "자연과학", Engineering: "공학", "Life Sciences": "생명과학", "Medical Sciences": "의학", "Social Sciences": "사회과학",
};

export const LEIDEN_IND: Record<string, { ko: string; fmt: "int" | "pct" | "dec" }> = {
  Pt10: { ko: "피인용 상위 10% 논문 수", fmt: "int" },
  PPt10: { ko: "피인용 상위 10% 논문 비율", fmt: "pct" },
  P: { ko: "논문 수", fmt: "int" },
  Pt1: { ko: "피인용 상위 1% 논문 수", fmt: "int" },
  MNCS: { ko: "평균 표준화 피인용", fmt: "dec" },
  PPint: { ko: "국제 공동연구 비율", fmt: "pct" },
  PPind: { ko: "산학 공동연구 비율", fmt: "pct" },
  PPoa: { ko: "오픈액세스 비율", fmt: "pct" },
};

// 대학알리미 지표. scale: 표시 단위로 나눌 값
export const KR_METRIC: Record<string, { ko: string; unit: string; scale?: number; digits?: number; group: string }> = {
  students: { ko: "재학생 수", unit: "명", group: "학생" },
  intake: { ko: "입학정원", unit: "명", group: "학생" },
  fill_rate: { ko: "신입생 충원율(정원내)", unit: "%", digits: 1, group: "학생" },
  competition: { ko: "신입생 경쟁률(정원내)", unit: ":1", digits: 1, group: "학생" },
  enrolled_fill: { ko: "재학생 충원율(정원내)", unit: "%", digits: 1, group: "학생" },
  dropout: { ko: "중도탈락률", unit: "%", digits: 1, group: "학생" },
  foreign: { ko: "외국인 유학생 수", unit: "명", group: "학생" },
  employment: { ko: "취업률", unit: "%", digits: 1, group: "학생" },
  faculty: { ko: "전임교원 수", unit: "명", group: "교원·연구" },
  spf: { ko: "전임교원 1인당 학생 수(학생정원 기준)", unit: "명", digits: 1, group: "교원·연구" },
  faculty_ratio: { ko: "전임교원 확보율(학생정원 기준)", unit: "%", digits: 1, group: "교원·연구" },
  research_ext: { ko: "교외 연구비", unit: "억원", scale: 100000, digits: 1, group: "교원·연구" },
  research_ext_pf: { ko: "전임교원 1인당 교외 연구비", unit: "만원", scale: 10, digits: 0, group: "교원·연구" },
  papers_intl_pf: { ko: "전임교원 1인당 국제 논문", unit: "편", digits: 2, group: "교원·연구" },
  tuition: { ko: "평균 등록금", unit: "만원", scale: 10000, digits: 0, group: "재정" },
  scholarship: { ko: "재학생 1인당 장학금", unit: "만원", scale: 10000, digits: 0, group: "재정" },
  edu_spend: { ko: "학생 1인당 교육비", unit: "만원", scale: 10000, digits: 0, group: "재정" },
  dorm: { ko: "기숙사 수용률", unit: "%", digits: 1, group: "교육여건" },
};
export const KR_DEFAULT = ["students", "fill_rate", "employment", "dropout", "foreign", "spf", "tuition", "edu_spend", "scholarship", "research_ext", "faculty", "dorm"];
