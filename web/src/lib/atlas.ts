// ATLAS INDEX 데이터 형식과 공통 도구
export const DOMAINS = ["research", "education", "outcomes", "sustainability", "international"] as const;
export type Domain = (typeof DOMAINS)[number];
export const DOMAIN_KO: Record<string, string> = {
  research: "연구성과", education: "교육 여건·성과", outcomes: "취업·학생 성과", sustainability: "지속가능성",
  international: "국제화", value: "등록금 대비 교육 투자",
};
export const DOMAIN_COLOR: Record<string, string> = {
  research: "var(--domain-research)",
  education: "var(--domain-education)",
  outcomes: "var(--domain-outcomes)",
  sustainability: "var(--domain-sustainability)",
  international: "var(--domain-international)",
  value: "var(--domain-value)",
};
export const MODEL_KO: Record<string, string> = {
  consensus: "CONSENSUS", equal: "EQUAL WEIGHT", pca: "PCA", entropy: "ENTROPY", consensus_size: "규모 영역 포함",
};

export type AtlasUniv = {
  unit: string; eid: string | null; name: string; members: string[]; estab: string; capital: string; region: string; campus: string;
  special: boolean; med: boolean; students: number; score: number; rank: number; prev_rank: number | null; prev_n: number;
  domains: Record<string, number | null>; model_ranks: Record<string, number>; model_scores: Record<string, number>;
  mc: { median: number; p5: number; p95: number; best: number; worst: number; top10: number; top20: number; top50: number };
  cluster: number; similar: string[]; values: Record<string, number | null>; z: Record<string, number>;
  aliases?: string[]; previous?: Record<string, { rank: number | null; delta: number | null; reason: string | null; missing?: string[]; newly_eligible?: boolean }>; series_breaks?: { date: string; kind: string; source: string }[]; value_return: number | null; history: Record<string, number>;
};
export type Ranking = {
  year: number; n: number; domains: string[]; domain_ko: Record<string, string>; univ: AtlasUniv[];
  clusters: { id: number; n: number; label: string; centroid: Record<string, number> }[];
  presets: Record<string, { ko: string; w: Record<string, number>; dropped?: Record<string, number>; note?: string }>;
};
export type Indicator = {
  key: string; domain: string; dir: number; log: boolean; ko: string; unit: string; vif: number;
  desc: { n: number; mean: number; sd: number; min: number; p25: number; median: number; p75: number; max: number; skew: number; kurtosis: number; outliers_iqr: number; winsor: [number, number]; log: boolean };
};
export type Model = {
  openalex: { coverage: number; used: boolean };
  year: number; n_evaluated: number; n_excluded: number; min_students: number;
  indicators: Indicator[]; excluded_indicators: { name: string; reason: string }[];
  weights: { initial: Record<string, number>; reclassified_all: Record<string, number>; per_agency: Record<string, Record<string, number>>; consensus_available: Record<string, number>; pca: Record<string, number>; entropy: Record<string, number>; size_variant: Record<string, number> };
  models: Record<string, { ko: string; desc: string; level: string; same_as: string | null; weights: Record<string, number> }>;
  pca: { components: { eigen: number; explained: number; loadings: Record<string, number> }[]; kept: number[]; pc1_mixed_signs: boolean };
  corr: { keys: string[]; spearman: number[][] }; high_corr_pairs: [string, string, number][];
  normalization: Record<string, { spearman: number; kendall: number; max_rank_shift: number }>;
  model_corr: { a: string; b: string; spearman: number; kendall: number }[];
  sensitivity: { domain: string; factor: number; spearman: number; mean_abs_shift: number; max_shift: number }[];
  montecarlo: { draws: number; seed: number; alpha: Record<string, number> };
  clusters: { k: number; silhouette: Record<string, number> };
  structure: { factor: string; n_yes: number; n_no: number; mean_t_yes: number; mean_t_no: number; median_rank_yes: number; median_rank_no: number; mannwhitney_p: number }[];
  structure_reg: { r2: number; coef: Record<string, number> };
  momentum_excluded: Record<string, number>;
};
export type Momentum = Record<string, { from: number; to: number; n: number; rows: { unit: string; d_score: number; d_domain: Record<string, number> }[] }>;
export type Gap = Record<string, { agency: string; edition: number; n: number; spearman: number; kendall: number;
  rows: { unit: string; agency_rank: string; agency_order: number; atlas_order: number; diff: number }[] }>;
export type Excluded = { unit: string; name: string; estab: string; reason: string }[];

// 공개 점수와 같은 소수 둘째 자리 기준을 거쳐 한 자리로 표시한다.
export const displayAtlasScore = (score: number) => Number(score.toFixed(2)).toFixed(1);

export function rankBy(univ: AtlasUniv[], w: Record<string, number>, indicatorDomains?: Record<string, string>) {
  const keys = Object.keys(w).filter((k) => w[k] > 0);
  if (keys.length === 0) return [];
  const tot = keys.reduce((a, k) => a + w[k], 0);
  const sc = univ.map((u) => {
    let s = 0, ok = true;
    for (const k of keys) {
      const zs = Object.entries(indicatorDomains ?? {}).filter(([, domain]) => domain === k).map(([key]) => u.z[key]);
      const v = zs.length ? 50 + 10 * zs.reduce((sum, z) => sum + z, 0) / zs.length : u.domains[k];
      if (v == null) { ok = false; break; }
      s += (w[k] / tot) * ((v - 50) / 10);
    }
    return { u, s: ok ? s : null };
  });
  const valid = sc.filter((x) => x.s != null).sort((a, b) => (b.s as number) - (a.s as number));
  const mean = valid.reduce((sum, x) => sum + (x.s as number), 0) / (valid.length || 1);
  const sd = Math.sqrt(valid.reduce((sum, x) => sum + ((x.s as number) - mean) ** 2, 0) / (valid.length || 1));
  let prev: number | null = null, prevRank = 0;
  return valid.map((x, i) => {
    const r = Math.round((x.s as number) * 1e9) !== prev ? i + 1 : prevRank;
    prev = Math.round((x.s as number) * 1e9); prevRank = r;
    return { ...x, s: sd ? 50 + 10 * ((x.s as number) - mean) / sd : 50, rank: r };
  });
}
export const typeOf = (u: AtlasUniv) => (u.special ? "과학기술 특성화" : u.campus === "분교" ? "분교" : "일반");
export const isPublic = (u: AtlasUniv) => ["국공립", "국립대법인", "특별법국립", "특별법법인"].includes(u.estab);

// Largest remainder display: decimal labels sum to exactly 100.0; calculations retain original weights.
export function displayWeights(weights: Record<string, number>): Record<string, number> {
  const entries = Object.entries(weights), total = entries.reduce((s, [,v]) => s + v, 0);
  if (!total) return Object.fromEntries(entries.map(([k]) => [k, 0]));
  const raw = entries.map(([k,v]) => ({k, value: 1000*v/total}));
  const result = Object.fromEntries(raw.map(x => [x.k, Math.floor(x.value)]));
  const missing = 1000 - Object.values(result).reduce((s,v) => s+v,0);
  raw.sort((a,b) => (b.value%1)-(a.value%1));
  raw.slice(0,missing).forEach(x => result[x.k]++);
  return Object.fromEntries(Object.entries(result).map(([k,v]) => [k,v/10]));
}
