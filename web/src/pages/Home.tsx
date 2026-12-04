import { useTranslation, Link } from "../lib/i18n";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Search from "../components/Search";
import { Stat } from "../components/ui";
import { useData, useMany, type Finding, type LeidenRow, type Meta, type RankRow, type SearchRow } from "../lib/data";
import { countryName, fmtInt } from "../lib/format";
import { AGENCY_FULL, COUNTRY_COLOR } from "../lib/labels";

const LABEL: Record<string, string> = {
  US: "미국",
  CN: "중국",
  GB: "영국",
  DE: "독일",
  JP: "일본",
  KR: "한국",
  HK: "홍콩",
  TW: "대만",
  SG: "싱가포르",
  sum: "합계",
};

const COLOR = (k: string) =>
  COUNTRY_COLOR[k] ?? (k === "sum" ? "var(--accent)" : k === "HK" ? "var(--s8)" : k === "TW" ? "var(--s5)" : "var(--s3)");

function MiniChart({ f }: { f: Finding }) {
  const { tr } = useTranslation();
  const c = f.chart;
  if (!c.data || !c.series) return null;
  const common = { data: c.data, margin: { top: 6, right: 8, bottom: 0, left: -18 } };

  return (
    <div>
      <div className="h-[150px]">
        <ResponsiveContainer>
          {c.type === "bar" ? (
            <BarChart {...common}>
              <CartesianGrid vertical={false} stroke="var(--grid-subtle)" />
              <XAxis
                dataKey={c.x}
                tick={{ fontSize: 10, fill: "var(--axis)" }}
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fontSize: 10, fill: "var(--axis)" }}
                tickLine={false}
                axisLine={false}
                width={44}
                tickCount={3}
                tickFormatter={(v) => (v >= 10000 ? tr("{0}만", Math.round(v / 10000)) : String(v))}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  border: "1px solid var(--border-subtle)",
                  borderRadius: "8px",
                  boxShadow: "var(--shadow-popover)",
                  fontSize: "12px",
                  padding: "6px 10px",
                }}
                formatter={(v, k) => [v == null ? tr("집계 불가") : fmtInt(Number(v)), tr(LABEL[String(k)] ?? String(k))]}
              />
              {c.series.map((s) => (
                <Bar key={s} dataKey={s} fill={COLOR(s)} radius={[2, 2, 0, 0]} />
              ))}
            </BarChart>
          ) : (
            <LineChart {...common}>
              <CartesianGrid vertical={false} stroke="var(--grid-subtle)" />
              <XAxis
                dataKey={c.x}
                tick={{ fontSize: 10, fill: "var(--axis)" }}
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
                tickFormatter={(v) => String(v).slice(-4)}
              />
              <YAxis tick={{ fontSize: 10, fill: "var(--axis)" }} tickLine={false} axisLine={false} width={44} tickCount={3} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  border: "1px solid var(--border-subtle)",
                  borderRadius: "8px",
                  boxShadow: "var(--shadow-popover)",
                  fontSize: "12px",
                  padding: "6px 10px",
                }}
                formatter={(v, k) => [v == null ? tr("집계 불가") : String(v), tr(LABEL[String(k)] ?? String(k))]}
              />
              {c.series.map((s) => (
                <Line
                  key={s}
                  dataKey={s}
                  stroke={COLOR(s)}
                  strokeWidth={s === "KR" ? 2.5 : 1.8}
                  dot={false}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
      {c.series.length > 1 && (
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-ink-soft">
          {c.series.map((s) => (
            <span key={s} className="inline-flex items-center gap-1">
              <span className="h-0.5 w-3" style={{ background: COLOR(s) }} />
              {tr(LABEL[s] ?? s)}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function TopList({
  title,
  rows,
  names,
  meta,
  to,
  note,
}: {
  title: string;
  rows: { id: string; label: string }[];
  names: Map<string, SearchRow>;
  meta: Meta;
  to: string;
  note?: string;
}) {
  const { tr } = useTranslation();
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between border-b border-ink pb-2">
        <h3 className="font-semibold text-ink text-[14.5px]">{tr(title)}</h3>
        <Link to={to} className="text-[12px] text-ink-muted hover:text-ink shrink-0 ml-2 underline">
          {tr("전체 보기")}
        </Link>
      </div>
      <ol className="mt-1 divide-y divide-line">
        {rows.map((r, i) => {
          const n = names.get(r.id);
          return (
            <li key={r.id + i} className="flex items-baseline gap-3 py-1.5 text-[13.5px]">
              <span className="num w-12 shrink-0 text-ink-muted text-right">{r.label}</span>
              <Link to={`/u/${r.id}`} className="min-w-0 truncate hover:text-accent hover:underline text-ink">
                {tr(n?.[1] ?? n?.[2] ?? r.id)}
              </Link>
              <span className="ml-auto shrink-0 text-[11.5px] text-ink-faint">{tr(countryName(meta, n?.[3] ?? null))}</span>
            </li>
          );
        })}
      </ol>
      {note && <p className="mt-1.5 text-[11px] text-ink-muted">{tr(note)}</p>}
    </div>
  );
}

export default function Home() {
  const { tr } = useTranslation();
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
      <section className="pt-6 pb-6 border-b border-line">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-ink">
            {tr("대학평가 아카이브")}
          </h1>
          <div className="flex flex-wrap gap-2 text-[12.5px]">
            {[
              ["/rankings", "국내외 대학평가"],
              ["/universities", "대학 도감"],
              ["/compare", "대학 비교"],
              ["/history", "순위의 역사"],
              ["/methodology", "평가기관 방법론"],
            ].map(([to, label]) => (
              <Link
                key={to}
                to={to}
                className="rounded-md border border-line bg-subtle px-2.5 py-1 text-ink-soft hover:text-ink hover:border-line-strong transition-colors"
              >
                {tr(label)}
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-4 max-w-2xl">
          <Search big />
        </div>

        {meta && (
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-5 max-w-3xl">
            <Stat value={fmtInt(meta.counts.universities)} label={tr("수록 대학")} />
            <Stat value={fmtInt(meta.counts.countries)} label={tr("수록 국가·지역")} />
            <Stat value={String(meta.counts.agencies)} label={tr("대학평가")} />
            <Stat value={`${meta.years.min}–${meta.years.max}`} label={tr("평가 수록 기간")} />
          </div>
        )}
      </section>

      {findings && (
        <section className="py-6 border-b border-line" aria-label={tr("데이터로 본 발견")}>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {findings
              .filter((f) => f.chart.data)
              .map((f) => (
                <article key={f.id} className="flex flex-col rounded-lg border border-line bg-white p-4">
                  <p className="text-[11px] font-medium text-accent">{tr(f.topic)}</p>
                  <h2 className="mt-1 text-[15px] font-semibold text-ink leading-snug">{tr(f.title)}</h2>
                  <div className="mt-3">
                    <MiniChart f={f} />
                  </div>
                  <p className="mt-2.5 text-[12.5px] text-ink-soft leading-relaxed">{tr(f.lead)}</p>
                  <Link to={f.link} className="mt-auto pt-2.5 text-[12.5px] font-medium text-ink hover:text-accent underline">
                    {tr("자세히")} →
                  </Link>
                </article>
              ))}
          </div>
        </section>
      )}

      {meta && (
        <section className="py-6">
          <h2 className="text-[16px] font-semibold text-ink mb-4">{tr("최신 대학평가")}</h2>
          <div className="grid gap-8 md:grid-cols-3">
            {LIST_AGS.map((a, i) => {
              const t = tables[i] as RankRow[] | null;
              return t ? (
                <TopList
                  key={a}
                  title={tr("{0} {1}", AGENCY_FULL[a], ae![a].at(-1))}
                  meta={meta}
                  names={names}
                  to={`/rankings?a=${a}`}
                  rows={t.slice(0, 10).map((r) => ({ id: r.id, label: r.r }))}
                />
              ) : null;
            })}
            {lei && (
              <TopList
                title={tr("라이덴 랭킹 2026 · 피인용 상위 10% 논문 수")}
                meta={meta}
                names={names}
                to="/rankings?a=leiden"
                rows={[...lei]
                  .sort((a, b) => b.Pt10 - a.Pt10)
                  .slice(0, 10)
                  .map((r) => ({ id: r.id, label: fmtInt(r.Pt10) }))}
                note={tr("{0} 논문, 분수 계산. 라이덴은 순위를 매기지 않으며 지표값 순서다.", lp)}
              />
            )}
          </div>
        </section>
      )}
    </div>
  );
}
