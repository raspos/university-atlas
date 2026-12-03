// ATLAS MOMENTUM · GAP · STABILITY
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis, ReferenceLine } from "recharts";
import { Empty, Loading, Notes, PageHead, Section, Select, Tabs } from "../components/ui";
import { DOMAINS, DOMAIN_KO, MODEL_KO, type Gap, type Momentum, type Ranking } from "../lib/atlas";
import { useData } from "../lib/data";
import { AGENCY_FULL } from "../lib/labels";

function useUnits() {
  const { data: R } = useData<Ranking>("atlas/ranking.json");
  const by = useMemo(() => new Map((R?.univ ?? []).map((u) => [u.unit, u])), [R]);
  return { R, by };
}
const Name = ({ u }: { u?: { eid: string | null; name: string } }) => (u ? (u.eid ? <Link className="hover:underline" to={`/u/${u.eid}`}>{u.name}</Link> : <>{u.name}</>) : <>–</>);

export function MomentumPage() {
  const { R, by } = useUnits();
  const { data: M } = useData<Momentum>("atlas/momentum.json");
  const [span, setSpan] = useState("5");
  const [dom, setDom] = useState("all");
  if (!R || !M) return <Loading />;
  const m = M[span];
  if (!m) return <Empty>자료가 없습니다.</Empty>;
  const val = (x: (typeof m.rows)[number]) => (dom === "all" ? x.d_score : x.d_domain[dom]);
  const sorted = [...m.rows].sort((a, b) => val(b) - val(a));
  const List = ({ rows, up }: { rows: typeof sorted; up: boolean }) => (
    <ol className="divide-y divide-ivory-line">
      {rows.map((x, i) => {
        const u = by.get(x.unit);
        const v = val(x);
        return (
          <li key={x.unit} className="flex items-center gap-3 py-1.5 text-[14px]">
            <span className="num w-6 text-ink-muted text-right">{i + 1}</span>
            <span className="flex-1 min-w-0 truncate"><Name u={u} /></span>
            <span className="relative w-28 h-3 bg-ivory-dark rounded-sm overflow-hidden" aria-hidden>
              <span className="absolute top-0 bottom-0 left-0" style={{ width: `${Math.min(100, Math.abs(v) * 6)}%`, background: up ? "var(--navy)" : "var(--burgundy)" }} />
            </span>
            <span className={`num w-14 text-right ${up ? "text-navy" : "text-burgundy"}`}>{v > 0 ? "+" : ""}{v.toFixed(1)}</span>
          </li>
        );
      })}
    </ol>
  );
  return (
    <div>
      <PageHead kicker="ATLAS MOMENTUM" title="대학 경쟁력 상승 순위">같은 지표·같은 기준으로 과거 공시를 다시 계산해, 경쟁력이 오르거나 내린 속도를 봅니다.</PageHead>
      <div className="mt-4 flex flex-wrap gap-3 items-end">
        <Tabs value={span} onChange={setSpan} items={[["3", "최근 3년"], ["5", "최근 5년"], ["10", "최근 10년"]]} />
        <Select label="영역" value={dom} onChange={setDom} options={[["all", "종합"], ...DOMAINS.map((d) => [d, DOMAIN_KO[d]] as [string, string])]} />
      </div>
      <p className="mt-3 text-[13px] text-ink-soft">{m.from}년 공시 → {m.to}년 공시 · 두 해 모두 평가된 {m.n}개 대학</p>
      <div className="mt-4 grid gap-8 md:grid-cols-2">
        <Section title="경쟁력이 가장 많이 오른 대학"><List rows={sorted.slice(0, 20)} up /></Section>
        <Section title="경쟁력이 가장 많이 내린 대학"><List rows={sorted.slice(-20).reverse()} up={false} /></Section>
      </div>
      <Notes>
        <p>값은 점수 변화(전국 평균 50·표준편차 10 기준 점수 단위)입니다. {m.to}년의 표준화 기준(평균·표준편차·윈저라이징 경계)을 과거 연도에 그대로 적용했고, 금액 지표는 그해 전국 중앙값 대비 값으로 바꿔 물가·명목 상승 효과를 지웠습니다.</p>
        <p>논문 피인용 지표를 포함하는 평가에서는 각 시점의 4년 논문 기간(예: {m.from}년 공시 ↔ {m.from - 4}–{m.from - 1}년 논문)을 사용합니다. 취업률·외국인 학생 등은 대학알리미 정의가 바뀐 2013년 이후 자료만 쓰므로 10년 비교({m.to === 2025 ? "2015" : ""}년~)에도 같은 정의입니다.</p>
        <p>순위 변화가 아니라 점수 변화입니다. 다른 대학이 함께 오르면 순위는 그대로일 수 있습니다.</p>
      </Notes>
    </div>
  );
}

const AG = [["hankyung_2025", "INUE·한경 2025"], ["joongang_2026", "중앙일보 2026"], ["joongang_2025", "중앙일보 2025"], ["the_2026", "THE 2026"], ["arwu_2026", "ARWU 2026"], ["cwur_2026", "CWUR 2026"]] as const;

export function GapPage() {
  const { R, by } = useUnits();
  const { data: G } = useData<Gap>("atlas/gap.json");
  const [k, setK] = useState("hankyung_2025");
  if (!R || !G) return <Loading />;
  const g = G[k];
  if (!g) return <Empty>비교할 공통 대학이 없습니다.</Empty>;
  const pts = g.rows.map((r) => ({ ...r, name: by.get(r.unit)?.name ?? r.unit, cap: by.get(r.unit)?.capital }));
  const up = [...pts].sort((a, b) => b.diff - a.diff).slice(0, 12);
  const down = [...pts].sort((a, b) => a.diff - b.diff).slice(0, 12);
  const capGap = ["수도권", "비수도권"].map((c) => {
    const xs = pts.filter((p) => p.cap === c);
    return { c, n: xs.length, mean: xs.length ? xs.reduce((a, p) => a + p.diff, 0) / xs.length : 0 };
  });
  return (
    <div>
      <PageHead kicker="ATLAS GAP" title="대학 서열의 재발견">기존 대학평가와 ATLAS INDEX의 순서가 얼마나 다른지 봅니다.</PageHead>
      <div className="mt-4 flex flex-wrap items-end gap-4">
        <Select label="비교할 평가" value={k} onChange={setK} options={AG.filter(([x]) => G[x]).map(([x, l]) => [x, l])} />
        <p className="text-[15px]">스피어만 순위 상관 <b className="num text-navy text-[22px]">{g.spearman}</b> <span className="text-[12px] text-ink-muted">공통 {g.n}개 대학 · 켄달 {g.kendall}</span></p>
      </div>
      <Section title="두 평가의 순서 비교">
        <div className="h-[380px]"><ResponsiveContainer>
          <ScatterChart margin={{ top: 10, right: 16, bottom: 20, left: 4 }}>
            <CartesianGrid stroke="var(--grid)" />
            <XAxis type="number" dataKey="agency_order" reversed domain={[1, "dataMax"]} tick={{ fontSize: 11, fill: "var(--ink-muted)" }} label={{ value: `${AGENCY_FULL[g.agency]} 안 한국 대학 순서`, position: "insideBottom", offset: -10, fontSize: 12 }} />
            <YAxis type="number" dataKey="atlas_order" reversed domain={[1, "dataMax"]} tick={{ fontSize: 11, fill: "var(--ink-muted)" }} width={40} label={{ value: "ATLAS 순서", angle: -90, position: "insideLeft", fontSize: 12 }} />
            <ZAxis range={[44, 44]} />
            <ReferenceLine segment={[{ x: 1, y: 1 }, { x: g.n, y: g.n }]} stroke="var(--ink-muted)" strokeDasharray="4 4" />
            <Tooltip cursor={false} content={({ payload }) => payload?.[0] ? (() => { const p = payload[0].payload as (typeof pts)[number]; return <div className="rounded border border-ivory-line bg-white px-2 py-1 text-[12px] shadow-sm"><b>{p.name}</b><br />{AGENCY_FULL[g.agency]} {p.agency_rank}위(한국 내 {p.agency_order}번째) · ATLAS {p.atlas_order}번째</div>; })() : null} />
            <Scatter data={pts.filter((p) => p.cap === "수도권")} fill="var(--s1)" />
            <Scatter data={pts.filter((p) => p.cap !== "수도권")} fill="var(--s2)" />
          </ScatterChart>
        </ResponsiveContainer></div>
        <p className="text-[12px] text-ink-soft"><span className="inline-block h-2.5 w-2.5 rounded-full mr-1 align-middle" style={{ background: "var(--s1)" }} />수도권 <span className="inline-block h-2.5 w-2.5 rounded-full ml-3 mr-1 align-middle" style={{ background: "var(--s2)" }} />비수도권 · 점선 위쪽은 ATLAS 순서가 더 앞선 대학</p>
        <p className="mt-2 text-[13px]">평균 순서 차이(+면 ATLAS가 더 앞): {capGap.map((c) => `${c.c} ${c.mean > 0 ? "+" : ""}${c.mean.toFixed(1)}(${c.n}곳)`).join(" · ")}</p>
      </Section>
      <div className="grid gap-8 md:grid-cols-2">
        {[{ t: "ATLAS에서 더 앞선 대학", rows: up }, { t: "ATLAS에서 더 뒤인 대학", rows: down }].map(({ t, rows }) => (
          <Section key={t} title={t}>
            <table className="data"><thead><tr><th>대학</th><th className="text-right">기존(한국 내)</th><th className="text-right">ATLAS</th><th className="text-right">차이</th></tr></thead>
              <tbody>{rows.map((p) => <tr key={p.unit}><td><Name u={by.get(p.unit)} /></td><td className="num text-right">{p.agency_order}</td><td className="num text-right">{p.atlas_order}</td><td className={`num text-right ${p.diff > 0 ? "text-navy" : "text-burgundy"}`}>{p.diff > 0 ? "+" : ""}{p.diff}</td></tr>)}</tbody></table>
          </Section>
        ))}
      </div>
      <Notes>
        <p>두 평가에 모두 있는 한국 대학만 남겨 각 평가 안에서의 순서를 다시 매겨 비교했습니다. 세계 평가는 세계 순위를 한국 대학끼리의 순서로 바꾼 값입니다.</p>
        <p>순서가 다르다고 해서 어느 쪽이 대학을 높게 혹은 낮게 평가했다고 볼 수는 없습니다. 기존 평가는 평판조사·수상 실적·기관 제출 자료 등 ATLAS에 없는 자료를 쓰고, 평가 대상 대학도 다릅니다.</p>
      </Notes>
    </div>
  );
}

export function StabilityPage() {
  const { R } = useUnits();
  const [n, setN] = useState(40);
  if (!R) return <Loading />;
  const models = ["consensus", "equal", "pca", "entropy"];
  const rows = R.univ.slice(0, n).map((u) => {
    const rs = models.map((m) => u.model_ranks[m]);
    return { u, min: Math.min(...rs), max: Math.max(...rs), mean: rs.reduce((a, b) => a + b, 0) / rs.length };
  });
  const stable = [...R.univ].filter((u) => u.rank <= 50).sort((a, b) => (a.mc.p95 - a.mc.p5) - (b.mc.p95 - b.mc.p5)).slice(0, 10);
  const sensitive = [...R.univ].filter((u) => u.rank <= 50).sort((a, b) => (b.mc.p95 - b.mc.p5) - (a.mc.p95 - a.mc.p5)).slice(0, 10);
  const W = 120;
  return (
    <div>
      <PageHead kicker="ATLAS STABILITY" title="대학 경쟁력의 신뢰도">가중치와 평가 방식을 바꿔도 순위가 얼마나 유지되는지 봅니다.</PageHead>
      <Section title="모형별 순위와 가중치 흔들기 결과" right={<Select label="대상" value={String(n)} onChange={(v) => setN(Number(v))} options={[["20", "상위 20"], ["40", "상위 40"], ["80", "상위 80"]]} />}>
        <div className="scroll-x"><table className="data min-w-[760px]">
          <thead><tr><th>ATLAS</th><th>대학</th>{models.map((m) => <th key={m} className="text-right">{MODEL_KO[m]}</th>)}<th className="text-right">모형 최고–최저</th><th className="text-right">평균 순위</th><th className="text-right">변동폭</th><th>가중치 흔들기 90% 범위</th><th className="text-right">10위 안</th><th className="text-right">20위 안</th><th className="text-right">50위 안</th></tr></thead>
          <tbody>{rows.map(({ u, min, max, mean }) => (
            <tr key={u.unit}>
              <td className="num font-bold text-navy">{u.rank}</td>
              <td className="whitespace-nowrap"><Name u={u} /></td>
              {models.map((m) => <td key={m} className="num text-right">{u.model_ranks[m]}</td>)}
              <td className="num text-right">{min}–{max}</td><td className="num text-right">{mean.toFixed(1)}</td><td className="num text-right">{max - min}</td>
              <td>
                <svg width={W} height="14" aria-label={`${u.mc.p5}위에서 ${u.mc.p95}위`}>
                  <line x1="0" x2={W} y1="7" y2="7" stroke="var(--grid)" />
                  <line x1={(u.mc.p5 / (n + 20)) * W} x2={(Math.min(u.mc.p95, n + 20) / (n + 20)) * W} y1="7" y2="7" stroke="var(--navy)" strokeWidth="4" strokeLinecap="round" />
                </svg>
                <span className="num text-[11px] text-ink-muted ml-1">{u.mc.p5}–{u.mc.p95}</span>
              </td>
              <td className="num text-right">{Math.round(u.mc.top10 * 100)}%</td>
              <td className="num text-right">{Math.round(u.mc.top20 * 100)}%</td>
              <td className="num text-right">{Math.round(u.mc.top50 * 100)}%</td>
            </tr>
          ))}</tbody>
        </table></div>
      </Section>
      <div className="grid gap-8 md:grid-cols-2">
        <Section title="가중치가 바뀌어도 안정적인 대학 (상위 50 안)">
          <ul>{stable.map((u) => <li key={u.unit} className="flex justify-between border-b border-ivory-line py-1.5 text-[14px]"><Name u={u} /><span className="num text-ink-soft">{u.mc.p5}–{u.mc.p95}위</span></li>)}</ul>
        </Section>
        <Section title="가중치에 민감한 대학 (상위 50 안)">
          <ul>{sensitive.map((u) => <li key={u.unit} className="flex justify-between border-b border-ivory-line py-1.5 text-[14px]"><Name u={u} /><span className="num text-ink-soft">{u.mc.p5}–{u.mc.p95}위</span></li>)}</ul>
        </Section>
      </div>
      <Notes>
        <p>'가중치 흔들기'는 CONSENSUS 가중치를 중심으로 한 디리클레 분포에서 가중치 조합을 1만 번 뽑아 순위를 다시 매긴 결과입니다(시드 고정). 90% 범위와 진입 비율은 그렇게 정한 가중치 분포 아래에서의 모형 민감도이며, 대학 경쟁력이 실제로 그 확률로 바뀐다는 예측이 아닙니다.</p>
        <p>OBJECTIVE 모형은 CONSENSUS와 같아 표에서 뺐습니다.</p>
      </Notes>
    </div>
  );
}
