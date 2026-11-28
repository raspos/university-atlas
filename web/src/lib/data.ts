// 배포 데이터 로더. 모든 경로는 상대 경로(GitHub Pages 하위 경로 대응).
import { useEffect, useState } from "react";

const cache = new Map<string, Promise<unknown>>();

export function load<T>(path: string): Promise<T> {
  if (!cache.has(path)) {
    const p = fetch(`./data/${path}`).then((r) => {
      if (!r.ok) throw new Error(`${r.status} ${path}`);
      return r.json();
    });
    p.catch(() => cache.delete(path));
    cache.set(path, p);
  }
  return cache.get(path) as Promise<T>;
}

export function useData<T>(path: string | null): { data: T | null; error: string | null; loading: boolean } {
  const [state, set] = useState<{ data: T | null; error: string | null; loading: boolean }>({ data: null, error: null, loading: !!path });
  useEffect(() => {
    let alive = true;
    if (!path) {
      set({ data: null, error: null, loading: false });
      return;
    }
    set((s) => ({ ...s, loading: true, error: null }));
    load<T>(path).then(
      (d) => alive && set({ data: d, error: null, loading: false }),
      (e) => alive && set({ data: null, error: String(e), loading: false }),
    );
    return () => {
      alive = false;
    };
  }, [path]);
  return state;
}

export function useMany<T>(paths: string[]): { data: (T | null)[]; loading: boolean } {
  const key = paths.join("|");
  const [state, set] = useState<{ data: (T | null)[]; loading: boolean }>({ data: [], loading: true });
  useEffect(() => {
    let alive = true;
    set((s) => ({ ...s, loading: true }));
    Promise.all(paths.map((p) => load<T>(p).catch(() => null))).then((d) => alive && set({ data: d, loading: false }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state;
}

// ---------- 타입
export type RankRow = { id: string; r: string; lo: number | null; hi: number | null; s: number | null; p: string | null; c: number | null; m?: 1 };
export type SearchRow = [string, string | null, string | null, string | null, string | null, string[], string[], number, number];
export type Country = { ko: string; en: string; continent: string | null; region_ko: string | null };
export type Change = { edition: number; kind: string; ko: string; evidence: string; break: boolean };
export type WeightItem = { key: string; ko: string; group: string; w: number };
export type Agency = {
  name_ko: string; name_en: string; publisher: string; first_edition?: number; has_composite?: boolean;
  methodology_url?: string; home_url?: string; survey?: boolean | null; collected?: boolean; license?: string;
  weights?: { editions: string; items: WeightItem[] }; weights_note?: string; counting_note?: string;
  changes: Change[]; rank_reporting?: string; fields?: string[];
};
export type Meta = {
  collected_at: string;
  counts: { universities: number; countries: number; agencies: number; ranked_universities: number; kr_universities: number };
  years: { min: number; max: number };
  agency_editions: Record<string, number[]>;
  gras_subjects: Record<string, { en: string; cat: string; cat_code: string; editions: number[] }>;
  leiden: { edition: number; periods: string[]; fields: string[]; field_slugs: Record<string, string> };
  kr_years: number[];
  kr_breaks: Record<string, { year: number; ko: string }[]>;
  methodology: Record<string, Agency>;
  countries: Record<string, Country>;
};
export type RankItem = { ed: number; r: string; lo: number | null; hi: number | null; s: number | null; sub?: string };
export type LeidenPt = { P: number; Pt10: number; PPt10: number; PPt10lb: number; PPt10ub: number; PPint: number; PPoa: number };
export type Profile = {
  id: string; en: string | null; ko: string | null; ko_src: string | null; kowiki: string | null; aliases: string[];
  country: string | null; country_ko: string | null; city: string | null; lat: number | null; lng: number | null;
  founded: number | null; website: string | null; ror: string | null; wikidata: string | null; ror_status?: string;
  rel?: { type: string; ror: string; label: string }[];
  kr: null | { codes: string[]; names: Record<string, string>; name: string; campus: string; kind: string; estab: string; capital: string; region: string; status: string; rep: string };
  unlinked?: boolean; src_names: Record<string, string[]>;
};
export type Univ = {
  profile: Profile;
  rankings: Record<string, RankItem[]>;
  leiden: Record<string, Record<string, LeidenPt>>;
  kr: Record<string, Record<string, number>>;
};
export type LeidenRow = { id: string; P: number; Pt10: number; PPt10: number; PPt10lb: number; PPt10ub: number; Pt1: number; MNCS: number; PPint: number; PPind: number; PPoa: number; PAf: number };
export type Finding = {
  id: string; topic: string; title: string; lead: string; method: string; sources: string[]; period: string; link: string;
  chart: { type: string; x?: string; series?: string[]; data?: Record<string, number | string | null>[]; edition?: number };
};
export type CountryCounts = {
  thresholds: number[]; focus: string[];
  agencies: Record<string, Record<string, { published: number; by_n: Record<string, { in: Record<string, number>; straddle: Record<string, number> }> }>>;
  leiden_pt10: { periods: string[]; data: Record<string, { total_Pt10: number; n_univ: number; by_country: Record<string, number> }> };
};
export type Corr = { edition: number; pair: string[]; n: number; rho: number; pts: [string, number, number][] };
export type KrAgg = Record<string, Record<string, Record<string, { n: number; median: number; sum?: number }>>>;
