import type { Meta, Profile, SearchRow } from "./data";
import { KR_METRIC } from "./labels";

export const fmtInt = (v: number | null | undefined) => (v == null ? "–" : Math.round(v).toLocaleString("ko-KR"));
export const fmtPct = (v: number | null | undefined, d = 1) => (v == null ? "–" : `${(v * 100).toFixed(d)}%`);
export const fmtDec = (v: number | null | undefined, d = 2) => (v == null ? "–" : v.toFixed(d));

export function fmtKr(key: string, v: number | null | undefined) {
  if (v == null) return "–";
  const m = KR_METRIC[key];
  if (!m) return String(v);
  const x = v / (m.scale ?? 1);
  return `${x.toLocaleString("ko-KR", { maximumFractionDigits: m.digits ?? 0, minimumFractionDigits: m.digits ?? 0 })}${m.unit === ":1" ? ":1" : m.unit}`;
}
export const krScaled = (key: string, v: number) => v / (KR_METRIC[key]?.scale ?? 1);

export function displayName(p: { ko: string | null; en: string | null }) {
  return p.ko || p.en || "(이름 없음)";
}
export function countryName(meta: Meta | null, iso: string | null) {
  if (!iso) return "–";
  return meta?.countries[iso]?.ko ?? iso;
}
export function subName(p: Profile) {
  return p.ko && p.en && p.ko !== p.en ? p.en : null;
}

// ---------- 검색: 공백 무시, 대소문자 무시. 정확 > 앞부분 > 포함. 평가 수록 대학 우선.
const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[\s.,'’()\-–]/g, "");

export function searchUnivs(rows: SearchRow[], meta: Meta | null, q: string, limit = 12) {
  const n = norm(q);
  if (!n) return [];
  const ctyMatch = new Set<string>();
  if (meta) {
    for (const [iso, c] of Object.entries(meta.countries)) {
      if (norm(c.ko) === n || norm(c.en) === n) ctyMatch.add(iso);
    }
  }
  const scored: [number, SearchRow][] = [];
  for (const r of rows) {
    const [, ko, en, iso, , acr, alts, ranked] = r;
    let best = 0;
    const names = [ko, en, ...acr, ...alts].filter(Boolean) as string[];
    for (const nm of names) {
      const x = norm(nm);
      if (x === n) best = Math.max(best, 100);
      else if (x.startsWith(n)) best = Math.max(best, 60 - Math.min(20, x.length - n.length) / 2);
      else if (n.length >= 2 && x.includes(n)) best = Math.max(best, 30);
    }
    if (iso && ctyMatch.has(iso)) best = Math.max(best, 20);
    if (best > 0) scored.push([best + (ranked ? 5 : 0) - (r[8] === 0 ? 15 : 0), r]);
  }
  scored.sort((a, b) => b[0] - a[0] || (a[1][2] ?? "").localeCompare(b[1][2] ?? ""));
  return scored.slice(0, limit).map((s) => s[1]);
}

export function toCSV(rows: (string | number | null)[][]) {
  return "﻿" + rows.map((r) => r.map((c) => (c == null ? "" : /[",\n]/.test(String(c)) ? `"${String(c).replace(/"/g, '""')}"` : String(c))).join(",")).join("\n");
}
export function downloadText(name: string, text: string, type = "text/csv") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// Source units remain in model metadata; monetary indicators share the profile display scale.
export function formatAtlasIndicator(key: string, value: number | null, sourceUnit: string) {
  if (value == null) return {value: "N/A", unit: sourceUnit};
  const money = ["edu_spend","scholarship","res_ext_pf","res_int_pf"].includes(key);
  const scale = key.startsWith("res_") ? 10 : 10000;
  return {value: (money ? value / scale : value).toLocaleString("ko-KR", {maximumFractionDigits: money ? 0 : 2}), unit: money ? "만원" : sourceUnit};
}
