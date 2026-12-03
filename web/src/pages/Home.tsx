import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Search from "../components/Search";
import { Stat } from "../components/ui";
import { useData, useMany, type Finding, type LeidenRow, type Meta, type RankRow, type SearchRow } from "../lib/data";
import { countryName, fmtInt } from "../lib/format";
import { AGENCY_FULL, COUNTRY_COLOR } from "../lib/labels";

const LABEL: Record<string, string> = { US: "미국", CN: "중국", GB: "영국", DE: "독일", JP: "일본", KR: "한국", HK: "홍콩", TW: "대만", SG: "싱가포르", sum: "합계" };
const COLOR = (k: string) => COUNTRY_COLOR[k] ?? (k === "sum" ? "var(--navy)" : k === "HK" ? "var(--s2)" : k === "TW" ? "var(--s5)" : "var(--s3)");

function MiniChart({ f }: { f: Finding }) {
  const c = f.chart;
  if (!c.data || !c.series) return null;
  const common = { data: c.data, margin: { top: 6, right: 8, bottom: 0, left: -18 } };
  return (
    <div>
      <div className="h-[150px]">
        <ResponsiveContainer>
          {c.type === "bar" ? (
            <BarChart {...common}>
              <CartesianGrid vertical={false} stroke="var(--grid)" />
              <XAxis dataKey={c.x} tick={{ fontSize: 10, fill: "var(--ink-muted)" }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 10, fill: "var(--ink-muted)" }} tickLine={false} axisLine={false} width={44} tickFormatter={(v) => (v >= 10000 ? `${Math.round(v / 10000)}만` : String(v))} />
              <Tooltip formatter={(v, k) => [v == null ? "집계 불가" : fmtInt(Number(v)), LABEL[String(k)] ?? String(k)]} />
              {c.series.map((s) => <Bar key={s} dataKey={s} fill={COLOR(s)} radius={[2, 2, 0, 0]} />)}
            </BarChart>
          ) : (
            <LineChart {...common}>
              <CartesianGrid vertical={false} stroke="var(--grid)" />
              <XAxis dataKey={c.x} tick={{ fontSize: 10, fill: "var(--ink-muted)" }} tickLine={false} axisLine={false} interval="preserveStartEnd"
                tickFormatter={(v) => String(v).slice(-4)} />
              <YAxis tick={{ fontSize: 10, fill: "var(--ink-muted)" }} tickLine={false} axisLine={false} width={44} />
              <Tooltip formatter={(v, k) => [v == null ? "집계 불가" : String(v), LABEL[String(k)] ?? String(k)]} />
              {c.series.map((s) => <Line key={s} dataKey={s} stroke={COLOR(s)} strokeWidth={2} dot={false} isAnimationActive={false} />)}
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
      {c.series.length > 1 && (
        <div className="mt-1 flex flex-wrap gap-x-3 text-[11px] text-ink-soft">
          {c.series.map((s) => <span key={s} className="inline-flex items-center gap-1"><span className="h-0.5 w-3" style={{ background: COLOR(s) }} />{LABEL[s] ?? s}</span>)}
        </div>
      )}
    </div>
  );
}

function TopList({ title, rows, names, meta, to, note }: {
  title: string; rows: { id: string; label: string }[]; names: Map<string, SearchRow>; meta: Meta; to: string; note?: string;
}) {
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between border-b-2 border-navy pb-1.5">
        <h3 className="font-bold text-navy text-[15px]">{title}</h3>
        <Link to={to} className="text-[12px] text-ink-muted hover:text-navy shrink-0 ml-2">전체 보기</Link>
      </div>
      <ol className="mt-1">
        {rows.map((r, i) => {
          const n = names.get(r.id);
          return (
            <li key={r.id + i} className="flex items-baseline gap-3 py-1.5 border-b border-ivory-line text-[14px]">
              <span className="num w-12 shrink-0 text-ink-soft text-right">{r.label}</span>
              <Link to={`/u/${r.id}`} className="min-w-0 truncate hover:underline text-ink">{n?.[1] ?? n?.[2] ?? r.id}</Link>
              <span className="ml-auto shrink-0 text-[12px] text-ink-muted">{countryName(meta, n?.[3] ?? null)}</span>
            </li>
          );
        })}
      </ol>
      {note && <p className="mt-1 text-[11px] text-ink-muted">{note}</p>}
    </div>
  );
}

export default function Home() {
  const { data: meta } = useData<Meta>("meta.json");
  const { data: findings } = useData<Finding[]>("findings.json");
  const { data: search } = useData<SearchRow[]>("search.json");
  const ae = meta?.agency_editions;
  const LIST_AGS = ["arwu", "the", "cwur", "joongang", "hankyung"].filter((a) => ae?.[a]?.length);
  const lp = meta?.leiden.periods.at(-1);
  const { data: tables } = useMany<unknown>(
    meta ? [...LIST_AGS.map((a) => `rankings/${a}/${ae![a].at(-1)}.json`), `leiden/all-sciences/frac/${lp!.replace("–", "-")}.json`] : [],
  );
  const names = new Map((search ?? []).map((s) => [s[0], s]));
  const lei = tables[LIST_AGS.length] as LeidenRow[] | null;

  return (
    <div>
      <section className="pt-10 md:pt-16 pb-8">
        <h1 className="text-[34px] md:text-[48px] font-bold text-navy leading-none">대학의 좌표</h1>
        <p className="serif mt-2 text-[14px] md:text-[16px] tracking-[0.2em] text-burgundy">UNIVERSITY ATLAS</p>
        <p className="mt-4 text-[16px] md:text-[18px] text-ink-soft">하나의 대학, 여러 개의 평가, 변화하는 경쟁력.</p>
        <div className="mt-7 max-w-2xl"><Search big /></div>
        {meta && (
          <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl">
            <Stat value={fmtInt(meta.counts.universities)} label="수록 대학" />
            <Stat value={fmtInt(meta.counts.countries)} label="수록 국가·지역" />
            <Stat value={String(meta.counts.agencies)} label="대학평가" />
            <Stat value={`${meta.years.min}–${meta.years.max}`} label="평가 수록 기간" />
          </div>
        )}
      </section>

      {findings && (
        <section className="py-8 border-t border-navy/15" aria-label="데이터로 본 발견">
          <div className="grid gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
            {findings.filter((f) => f.chart.data).map((f) => (
              <article key={f.id} className="flex flex-col">
                <p className="text-[11px] tracking-[0.12em] text-burgundy font-medium">{f.topic}</p>
                <h2 className="mt-1 text-[17px] font-bold text-navy leading-snug">{f.title}</h2>
                <div className="mt-3"><MiniChart f={f} /></div>
                <p className="mt-2 text-[13px] text-ink-soft leading-relaxed">{f.lead}</p>
                <Link to={f.link} className="mt-2 text-[13px] text-navy underline">자세히</Link>
              </article>
            ))}
          </div>
        </section>
      )}

      {meta && (
        <section className="py-8 border-t border-navy/15">
          <h2 className="text-[19px] font-bold text-navy mb-5">최신 대학평가</h2>
          <div className="grid gap-8 md:grid-cols-3">
            {LIST_AGS.map((a, i) => {
              const t = tables[i] as RankRow[] | null;
              return t ? <TopList key={a} title={`${AGENCY_FULL[a]} ${ae![a].at(-1)}`} meta={meta} names={names} to={`/rankings?a=${a}`}
                rows={t.slice(0, 10).map((r) => ({ id: r.id, label: r.r }))} /> : null;
            })}
            {lei && <TopList title="라이덴 랭킹 2026 · 피인용 상위 10% 논문 수" meta={meta} names={names} to="/rankings?a=leiden"
              rows={[...lei].sort((a, b) => b.Pt10 - a.Pt10).slice(0, 10).map((r) => ({ id: r.id, label: fmtInt(r.Pt10) }))}
              note={`${lp} 논문, 분수 계산. 라이덴은 순위를 매기지 않으며 지표값 순서다.`} />}
          </div>
        </section>
      )}
    </div>
  );
}
