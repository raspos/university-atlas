// ATLAS DNA — 대학 프로필 상단: 순위·영역 레이더·강점/약점·유사 대학·장기 추이
import { Link } from "react-router-dom";
import { CartesianGrid, Line, LineChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DOMAINS, DOMAIN_KO, MODEL_KO, type Ranking } from "../lib/atlas";
import { useData } from "../lib/data";
import { Notes, Section } from "./ui";

export default function AtlasDNA({ eid }: { eid: string }) {
  const { data: R } = useData<Ranking>("atlas/ranking.json");
  if (!R) return null;
  const u = R.univ.find((x) => x.eid === eid);
  if (!u) return null;
  const by = new Map(R.univ.map((x) => [x.unit, x]));
  const radar = DOMAINS.map((d) => ({ d: DOMAIN_KO[d], v: u.domains[d] ?? 50, avg: 50 }));
  const sorted = [...DOMAINS].sort((a, b) => (u.domains[b] ?? 0) - (u.domains[a] ?? 0));
  const hist = Object.entries(u.history).map(([y, s]) => ({ y: Number(y), s })).sort((a, b) => a.y - b.y);
  const cl = R.clusters.find((c) => c.id === u.cluster);
  return (
    <Section title="ATLAS DNA" sub={`ATLAS INDEX ${R.year} · ${R.n}개 대학 평가 · BETA 연구용`}>
      <div className="grid gap-6 md:grid-cols-[220px_1fr_1fr]">
        <div>
          <p className="text-[12px] text-ink-muted">경쟁력 순위</p>
          <p className="num text-[44px] font-bold text-navy leading-none">{u.rank}<span className="text-[16px] font-normal">위</span></p>
          <p className="mt-1 text-[13px] text-ink-soft">점수 <b className="num">{u.score.toFixed(1)}</b> (전국 평균 50)</p>
          {u.prev_rank != null && <p className="text-[13px] text-ink-soft">전년 {u.prev_rank}위</p>}
          {cl && <p className="mt-3 text-[13px]"><span className="text-ink-muted">유형</span> {cl.label}</p>}
          <p className="mt-3 text-[12px] text-ink-muted">모형별 순위</p>
          <ul className="text-[13px]">{["consensus", "equal", "pca", "entropy"].map((m) => <li key={m} className="flex justify-between"><span>{MODEL_KO[m]}</span><span className="num">{u.model_ranks[m]}위</span></li>)}</ul>
          <p className="mt-1 text-[12px] text-ink-muted">가중치 흔들기 90% 범위 <span className="num">{u.mc.p5}–{u.mc.p95}위</span></p>
        </div>
        <div className="h-[260px]">
          <ResponsiveContainer>
            <RadarChart data={radar} outerRadius="72%">
              <PolarGrid stroke="var(--grid)" />
              <PolarAngleAxis dataKey="d" tick={{ fontSize: 11, fill: "var(--ink-soft)" }} />
              <PolarRadiusAxis domain={[20, 80]} tick={false} axisLine={false} />
              <Radar dataKey="avg" stroke="var(--ink-muted)" fill="none" strokeDasharray="3 3" isAnimationActive={false} />
              <Radar dataKey="v" stroke="var(--navy)" fill="var(--navy)" fillOpacity={0.18} strokeWidth={2} isAnimationActive={false} />
              <Tooltip formatter={(v: number, k: string) => [v.toFixed(1), k === "avg" ? "전국 평균" : u.name]} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
        <div>
          <p className="text-[12px] text-ink-muted">강점</p>
          <p className="text-[15px] font-medium text-navy">{sorted.slice(0, 2).map((d) => `${DOMAIN_KO[d]} ${u.domains[d]?.toFixed(0)}`).join(" · ")}</p>
          <p className="mt-2 text-[12px] text-ink-muted">약점</p>
          <p className="text-[15px] font-medium text-burgundy">{sorted.slice(-2).reverse().map((d) => `${DOMAIN_KO[d]} ${u.domains[d]?.toFixed(0)}`).join(" · ")}</p>
          <p className="mt-3 text-[12px] text-ink-muted">구성이 비슷한 대학</p>
          <ul className="text-[14px]">{u.similar.map((s) => { const x = by.get(s); return x ? <li key={s} className="flex justify-between border-b border-ivory-line py-1">{x.eid ? <Link className="hover:underline" to={`/u/${x.eid}`}>{x.name}</Link> : x.name}<span className="num text-ink-muted">{x.rank}위</span></li> : null; })}</ul>
        </div>
      </div>
      {hist.length > 1 && (
        <div className="mt-5 h-[160px]">
          <ResponsiveContainer>
            <LineChart data={hist} margin={{ top: 8, right: 12, bottom: 0, left: -16 }}>
              <CartesianGrid vertical={false} stroke="var(--grid)" />
              <XAxis dataKey="y" tick={{ fontSize: 11, fill: "var(--ink-muted)" }} tickLine={false} axisLine={false} />
              <YAxis domain={["dataMin - 3", "dataMax + 3"]} tick={{ fontSize: 11, fill: "var(--ink-muted)" }} tickLine={false} axisLine={false} width={40} tickFormatter={(v) => Number(v).toFixed(0)} />
              <Tooltip formatter={(v: number) => [v.toFixed(1), "ATLAS 점수"]} labelFormatter={(y) => `${y}년 공시`} />
              <Line dataKey="s" stroke="var(--navy)" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      <Notes>
        <p>영역 점수는 전국 평균 50, 표준편차 10 기준입니다(점선 = 전국 평균). 장기 추이는 {R.year}년 기준의 표준화 방식으로 과거 공시를 다시 계산한 점수입니다. <Link className="underline" to="/method">평가 방법</Link></p>
      </Notes>
    </Section>
  );
}
