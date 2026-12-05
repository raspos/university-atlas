import { useTranslation, Link } from "../lib/i18n";
import { Line, LineChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DOMAINS, DOMAIN_COLOR, DOMAIN_KO, MODEL_KO, type Ranking } from "../lib/atlas";
import { useData } from "../lib/data";
import StabilityRangeBar from "./StabilityRangeBar";
import { Delta, Notes, Section } from "./ui";

export default function AtlasDNA({ eid }: { eid: string }) {
  const { tr, lang } = useTranslation();
  const { data: R } = useData<Ranking>("atlas/ranking.json");
  const { data: C } = useData<{ universities: {unit:string; name:string; reason:string|null; missing:string[]; evaluated:boolean}[] }>("atlas/coverage.json");
  const { data: I } = useData<{unit:string;eid:string}[]>("atlas21/identity.json");
  const { data: S } = useData<{candidate17:{n:number;rows:{eid:string|null;rank:number;score:number}[]}}>("atlas21/source_review.json");
  if (!R) return null;
  const u = R.univ.find((x) => x.eid === eid);
  if (!u) {
    const added=S?.candidate17.rows.find(row=>row.eid===eid);
    if(added)return <Section title={lang==="ko"?"2.1 베타 · 공식 2025 모집단":"2.1 beta · official 2025 population"}><p className="text-sm">CONSTRAINED · {lang==="ko"?"공통 17지표":"17 shared indicators"} · {added.rank} / {S!.candidate17.n} · {added.score.toFixed(2)}</p><p className="my-2 text-xs text-ink-muted">{lang==="ko"?"2025년의 평가 단위이며, 이후 통합 이력과 구별합니다.":"This is the 2025 evaluation unit, distinct from subsequent merger events."}</p><Link to="/method/beta" className="underline text-sm">{tr("평가 방법")} →</Link></Section>;

    const unit=I?.find(i=>i.eid===eid)?.unit;
    const excluded=C?.universities.find(c=>c.unit===unit&&!c.evaluated);
    return excluded ? <Section title={tr("ATLAS 평가 제외")}><p className="text-sm">{tr(excluded.reason ?? "필수 지표 미확보")}</p><p className="text-xs text-ink-muted mt-2">{excluded.missing.join(", ")}</p><Link className="underline text-sm" to="/method">{tr("평가 대상 및 제외 사유")} →</Link></Section> : null;
  }

  const by = new Map(R.univ.map((x) => [x.unit, x]));
  const radar = DOMAINS.map((d) => ({ d: tr(DOMAIN_KO[d]), v: u.domains[d] ?? 50, avg: 50 }));
  const lastBreak = Math.max(0, ...(u.series_breaks ?? []).map(e => Number(e.date.slice(0,4))));
  const hist = Object.entries(u.history)
    .filter(([year]) => Number(year) >= lastBreak)
    .map(([y, s]) => ({ y: Number(y), s }))
    .sort((a, b) => a.y - b.y);
  const cl = R.clusters.find((c) => c.id === u.cluster);

  return (
    <Section
      title="ATLAS DNA"
      sub={
        <span className="num">
          {R.year} · {tr("{0}개 대학", R.n)} · {tr("연구용")}
        </span>
      }
    >
      {!!u.series_breaks?.length && <p className="mb-3 text-sm text-warn">{tr("통합에 따른 시계열 단절")} · {u.series_breaks.map(e=>e.date).join(", ")}</p>}
      <div className="grid gap-6 lg:grid-cols-[220px_1fr_260px]">
        {/* Col 1: Rank & Models */}
        <div className="min-w-0 lg:border-r lg:border-line lg:pr-5">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <p className="text-[11.5px] font-medium text-ink-muted">{tr("경쟁력 순위")}</p>
              <p className="num text-[38px] font-semibold tracking-[-0.03em] text-ink leading-none mt-1">
                {u.rank}
                <span className="text-[14px] font-normal text-ink-muted ml-0.5">{tr("위")}</span>
              </p>
            </div>
            <div className="text-right">
              <div className="num text-[18px] font-semibold text-accent">{u.score.toFixed(1)}</div>
              {u.prev_rank != null && (
                <div className="mt-0.5 inline-flex items-center gap-1 text-[12px]">
                  <span className="text-ink-muted">{tr("전년")}</span>
                  <Delta value={u.prev_rank - u.rank} />
                </div>
              )}
            </div>
          </div>

          {cl && (
            <p className="mt-3 inline-flex items-center rounded-md bg-subtle border border-line px-2 py-0.5 text-[11.5px] text-ink-soft">
              {tr(cl.label)}
            </p>
          )}

          <div className="mt-4 pt-3 border-t border-line space-y-1 text-[12.5px]">
            {["consensus", "equal", "pca", "entropy"].map((m) => (
              <div key={m} className="flex justify-between items-center">
                <span className="text-ink-muted">{MODEL_KO[m]}</span>
                <span className="num font-medium text-ink">{tr("{0}위", u.model_ranks[m])}</span>
              </div>
            ))}
          </div>

          <div className="mt-3 pt-2.5 border-t border-line">
            <div className="flex justify-between text-[11.5px] text-ink-muted mb-1">
              <span>{tr("가중치 90% 범위")}</span>
              <span className="num font-medium text-ink">{tr("{0}–{1}위", u.mc.p5, u.mc.p95)}</span>
            </div>
            <StabilityRangeBar rank={u.rank} p5={u.mc.p5} p95={u.mc.p95} modelRanks={u.model_ranks} maxRank={R.n} />
          </div>
        </div>

        {/* Col 2: Radar + Domain Horizontal Bars */}
        <div className="min-w-0 grid gap-4 sm:grid-cols-[1fr_190px] items-center">
          <div className="h-[220px]">
            <ResponsiveContainer>
              <RadarChart data={radar} outerRadius="72%">
                <PolarGrid stroke="var(--border-subtle)" />
                <PolarAngleAxis dataKey="d" tick={{ fontSize: 11, fill: "var(--ink-soft)" }} />
                <PolarRadiusAxis domain={[20, 80]} tick={false} axisLine={false} />
                <Radar dataKey="avg" stroke="var(--ink-faint)" fill="none" strokeDasharray="3 3" isAnimationActive={false} />
                <Radar dataKey="v" stroke="var(--accent)" fill="var(--accent)" fillOpacity={0.14} strokeWidth={2} isAnimationActive={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    border: "1px solid var(--border-subtle)",
                    borderRadius: "8px",
                    boxShadow: "var(--shadow-popover)",
                    fontSize: "12px",
                    padding: "6px 10px",
                  }}
                  formatter={(v: number, k: string) => [v.toFixed(1), k === "avg" ? tr("전국 평균") : tr(u.name)]}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2.5">
            {DOMAINS.map((d) => {
              const score = u.domains[d] ?? 50;
              const pct = Math.max(4, Math.min(100, ((score - 20) / 60) * 100));
              return (
                <div key={d}>
                  <div className="flex justify-between text-[12px] mb-1">
                    <span className="inline-flex items-center gap-1.5 text-ink-soft">
                      <span className="h-2 w-2 rounded-[2px]" style={{ background: DOMAIN_COLOR[d] }} />
                      <span>{tr(DOMAIN_KO[d])}</span>
                    </span>
                    <span className="num font-semibold text-ink">{score.toFixed(1)}</span>
                  </div>
                  <div className="relative h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: DOMAIN_COLOR[d] }} />
                    <div className="absolute inset-y-0 left-1/2 w-px bg-ink/25" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Col 3: Historical Score Line + Similar Peers */}
        <div className="min-w-0 lg:border-l lg:border-line lg:pl-5 flex flex-col justify-between gap-4">
          {hist.length > 1 && (
            <div>
              <p className="text-[11.5px] font-medium text-ink-muted mb-1">{tr("연도별 점수 추이")}</p>
              <div className="h-[104px]">
                <ResponsiveContainer>
                  <LineChart data={hist} margin={{ top: 6, right: 8, bottom: 0, left: -22 }}>
                    <XAxis dataKey="y" tick={{ fontSize: 10, fill: "var(--axis)" }} tickLine={false} axisLine={false} />
                    <YAxis
                      domain={["dataMin - 3", "dataMax + 3"]}
                      tick={{ fontSize: 10, fill: "var(--axis)" }}
                      tickLine={false}
                      axisLine={false}
                      width={42}
                      tickCount={3}
                      tickFormatter={(v) => Number(v).toFixed(0)}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        border: "1px solid var(--border-subtle)",
                        borderRadius: "8px",
                        boxShadow: "var(--shadow-popover)",
                        fontSize: "12px",
                        padding: "5px 8px",
                      }}
                      formatter={(v: number) => [v.toFixed(1), tr("ATLAS 점수")]}
                      labelFormatter={(y) => tr("{0}년 공시", y)}
                    />
                    <Line dataKey="s" stroke="var(--accent)" strokeWidth={2} dot={{ r: 2.5, fill: "var(--accent)", strokeWidth: 0 }} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div>
            <p className="text-[11.5px] font-medium text-ink-muted mb-1.5">{tr("구성이 비슷한 대학")}</p>
            <ul className="divide-y divide-line text-[13px]">
              {u.similar.map((s) => {
                const x = by.get(s);
                if (!x) return null;
                return (
                  <li key={s} className="flex justify-between py-1">
                    {x.eid ? (
                      <Link className="text-ink hover:text-accent hover:underline truncate" to={`/u/${x.eid}`}>
                        {tr(x.name)}
                      </Link>
                    ) : (
                      <span className="truncate">{tr(x.name)}</span>
                    )}
                    <span className="num text-ink-muted shrink-0 ml-2">{tr("{0}위", x.rank)}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>

      <Notes>
        <p>
          {tr("영역 점수는 전국 평균 50, 표준편차 10 기준입니다(점선 = 전국 평균). 장기 추이는 ")}
          {R.year}
          {tr("년 기준의 표준화 방식으로 과거 공시를 다시 계산한 점수입니다. ")}
          <Link className="underline text-ink" to="/method">
            {tr("평가 방법")}
          </Link>
        </p>
      </Notes>
    </Section>
  );
}
