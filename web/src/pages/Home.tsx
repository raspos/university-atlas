import { useTranslation, Link } from "../lib/i18n";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Search from "../components/Search";
import { Stat } from "../components/ui";
import { useData, useMany, type Finding, type LeidenRow, type Meta, type RankRow, type SearchRow } from "../lib/data";
import { countryName, fmtInt } from "../lib/format";
import { AGENCY_FULL, COUNTRY_COLOR } from "../lib/labels";
const LABEL: Record<string, string> = { US: "미국", CN: "중국", GB: "영국", DE: "독일", JP: "일본", KR: "한국", HK: "홍콩", TW: "대만", SG: "싱가포르", sum: "합계" };
const COLOR = (k: string) => COUNTRY_COLOR[k] ?? (k === "sum" ? "var(--navy)" : k === "HK" ? "var(--s2)" : k === "TW" ? "var(--s5)" : "var(--s3)");
function MiniChart({ f }: {
    f: Finding;
}) {
    const { tr } = useTranslation();
    const c = f.chart;
    if (!c.data || !c.series)
        return null;
    const common = { data: c.data, margin: { top: 6, right: 8, bottom: 0, left: -18 } };
    return (<div>
      <div className="h-[150px]">
        <ResponsiveContainer>
          {tr(c.type === "bar" ? (<BarChart {...common}>
              <CartesianGrid vertical={false} stroke="var(--grid)"/>
              <XAxis dataKey={c.x} tick={{ fontSize: 10, fill: "var(--ink-muted)" }} tickLine={false} axisLine={false} interval="preserveStartEnd"/>
              <YAxis tick={{ fontSize: 10, fill: "var(--ink-muted)" }} tickLine={false} axisLine={false} width={44} tickFormatter={(v) => tr((v >= 10000 ? tr("{0}\uB9CC", Math.round(v / 10000)) : String(v)))}/>
              <Tooltip formatter={(v, k) => tr([v == null ? "집계 불가" : fmtInt(Number(v)), LABEL[String(k)] ?? String(k)])}/>
              {tr(c.series.map((s) => <Bar key={s} dataKey={s} fill={COLOR(s)} radius={[2, 2, 0, 0]}/>))}
            </BarChart>) : (<LineChart {...common}>
              <CartesianGrid vertical={false} stroke="var(--grid)"/>
              <XAxis dataKey={c.x} tick={{ fontSize: 10, fill: "var(--ink-muted)" }} tickLine={false} axisLine={false} interval="preserveStartEnd" tickFormatter={(v) => tr(String(v).slice(-4))}/>
              <YAxis tick={{ fontSize: 10, fill: "var(--ink-muted)" }} tickLine={false} axisLine={false} width={44}/>
              <Tooltip formatter={(v, k) => tr([v == null ? "집계 불가" : String(v), LABEL[String(k)] ?? String(k)])}/>
              {tr(c.series.map((s) => <Line key={s} dataKey={s} stroke={COLOR(s)} strokeWidth={2} dot={false} isAnimationActive={false}/>))}
            </LineChart>))}
        </ResponsiveContainer>
      </div>
      {tr(c.series.length > 1 && (<div className="mt-1 flex flex-wrap gap-x-3 text-[11px] text-ink-soft">
          {tr(c.series.map((s) => <span key={s} className="inline-flex items-center gap-1"><span className="h-0.5 w-3" style={{ background: COLOR(s) }}/>{tr(LABEL[s] ?? s)}</span>))}
        </div>))}
    </div>);
}
function TopList({ title, rows, names, meta, to, note }: {
    title: string;
    rows: {
        id: string;
        label: string;
    }[];
    names: Map<string, SearchRow>;
    meta: Meta;
    to: string;
    note?: string;
}) {
    const { tr } = useTranslation();
    return (<div className="min-w-0">
      <div className="flex items-baseline justify-between border-b-2 border-navy pb-1.5">
        <h3 className="font-bold text-navy text-[15px]">{tr(title)}</h3>
        <Link to={to} className="text-[12px] text-ink-muted hover:text-navy shrink-0 ml-2">{tr("\uC804\uCCB4 \uBCF4\uAE30")}</Link>
      </div>
      <ol className="mt-1">
        {tr(rows.map((r, i) => {
            const n = names.get(r.id);
            return (<li key={r.id + i} className="flex items-baseline gap-3 py-1.5 border-b border-ivory-line text-[14px]">
              <span className="num w-12 shrink-0 text-ink-soft text-right">{tr(r.label)}</span>
              <Link to={`/u/${r.id}`} className="min-w-0 truncate hover:underline text-ink">{tr(n?.[1] ?? n?.[2] ?? r.id)}</Link>
              <span className="ml-auto shrink-0 text-[12px] text-ink-muted">{tr(countryName(meta, n?.[3] ?? null))}</span>
            </li>);
        }))}
      </ol>
      {tr(note && <p className="mt-1 text-[11px] text-ink-muted">{tr(note)}</p>)}
    </div>);
}
export default function Home() {
    const { tr } = useTranslation();
    const { data: meta } = useData<Meta>("meta.json");
    const { data: findings } = useData<Finding[]>("findings.json");
    const { data: search } = useData<SearchRow[]>("search.json");
    const ae = meta?.agency_editions;
    const LIST_AGS = ["arwu", "the", "cwur", "joongang", "hankyung"].filter((a) => ae?.[a]?.length);
    const lp = meta?.leiden.periods.at(-1);
    const { data: tables } = useMany<unknown>(meta ? [...LIST_AGS.map((a) => `rankings/${a}/${ae![a].at(-1)}.json`), `leiden/all-sciences/frac/${lp!.replace("–", "-")}.json`] : []);
    const names = new Map((search ?? []).map((s) => [s[0], s]));
    const lei = tables[LIST_AGS.length] as LeidenRow[] | null;
    return (<div>
      <section className="pt-10 md:pt-16 pb-8">
        <h1 className="text-[34px] md:text-[48px] font-bold text-navy leading-none">{tr("\uB300\uD559\uC758 \uC88C\uD45C")}</h1>
        <p className="serif mt-2 text-[14px] md:text-[16px] tracking-[0.2em] text-burgundy">UNIVERSITY ATLAS</p>
        <p className="mt-4 text-[16px] md:text-[18px] text-ink-soft">{tr("\uD558\uB098\uC758 \uB300\uD559, \uC5EC\uB7EC \uAC1C\uC758 \uD3C9\uAC00, \uBCC0\uD654\uD558\uB294 \uACBD\uC7C1\uB825.")}</p>
        <div className="mt-7 max-w-2xl"><Search big/></div>
        {tr(meta && (<div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl">
            <Stat value={fmtInt(meta.counts.universities)} label={tr("\uC218\uB85D \uB300\uD559")}/>
            <Stat value={fmtInt(meta.counts.countries)} label={tr("\uC218\uB85D \uAD6D\uAC00\u00B7\uC9C0\uC5ED")}/>
            <Stat value={String(meta.counts.agencies)} label={tr("\uB300\uD559\uD3C9\uAC00")}/>
            <Stat value={`${meta.years.min}–${meta.years.max}`} label={tr("\uD3C9\uAC00 \uC218\uB85D \uAE30\uAC04")}/>
          </div>))}
      </section>

      {tr(findings && (<section className="py-8 border-t border-navy/15" aria-label={tr("\uB370\uC774\uD130\uB85C \uBCF8 \uBC1C\uACAC")}>
          <div className="grid gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
            {tr(findings.filter((f) => f.chart.data).map((f) => (<article key={f.id} className="flex flex-col">
                <p className="text-[11px] tracking-[0.12em] text-burgundy font-medium">{tr(f.topic)}</p>
                <h2 className="mt-1 text-[17px] font-bold text-navy leading-snug">{tr(f.title)}</h2>
                <div className="mt-3"><MiniChart f={f}/></div>
                <p className="mt-2 text-[13px] text-ink-soft leading-relaxed">{tr(f.lead)}</p>
                <Link to={f.link} className="mt-2 text-[13px] text-navy underline">{tr("\uC790\uC138\uD788")}</Link>
              </article>)))}
          </div>
        </section>))}

      {tr(meta && (<section className="py-8 border-t border-navy/15">
          <h2 className="text-[19px] font-bold text-navy mb-5">{tr("\uCD5C\uC2E0 \uB300\uD559\uD3C9\uAC00")}</h2>
          <div className="grid gap-8 md:grid-cols-3">
            {tr(LIST_AGS.map((a, i) => {
                const t = tables[i] as RankRow[] | null;
                return t ? <TopList key={a} title={tr(tr("{0} {1}", AGENCY_FULL[a], ae![a].at(-1)))} meta={meta} names={names} to={`/rankings?a=${a}`} rows={t.slice(0, 10).map((r) => ({ id: r.id, label: r.r }))}/> : null;
            }))}
            {tr(lei && <TopList title={tr("\uB77C\uC774\uB374 \uB7AD\uD0B9 2026 \u00B7 \uD53C\uC778\uC6A9 \uC0C1\uC704 10% \uB17C\uBB38 \uC218")} meta={meta} names={names} to="/rankings?a=leiden" rows={[...lei].sort((a, b) => b.Pt10 - a.Pt10).slice(0, 10).map((r) => ({ id: r.id, label: fmtInt(r.Pt10) }))} note={tr("{0} \uB17C\uBB38, \uBD84\uC218 \uACC4\uC0B0. \uB77C\uC774\uB374\uC740 \uC21C\uC704\uB97C \uB9E4\uAE30\uC9C0 \uC54A\uC73C\uBA70 \uC9C0\uD45C\uAC12 \uC21C\uC11C\uB2E4.", lp)}/>)}
          </div>
        </section>))}
    </div>);
}
