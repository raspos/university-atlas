import { useTranslation, Link } from "../lib/i18n";
import { CartesianGrid, Line, LineChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DOMAINS, DOMAIN_KO, MODEL_KO, type Ranking } from "../lib/atlas";
import { useData } from "../lib/data";
import { Notes, Section } from "./ui";
export default function AtlasDNA({ eid }: {
    eid: string;
}) {
    const { tr } = useTranslation();
    const { data: R } = useData<Ranking>("atlas/ranking.json");
    if (!R)
        return null;
    const u = R.univ.find((x) => x.eid === eid);
    if (!u)
        return null;
    const by = new Map(R.univ.map((x) => [x.unit, x]));
    const radar = DOMAINS.map((d) => ({ d: tr(DOMAIN_KO[d]), v: u.domains[d] ?? 50, avg: 50 }));
    const sorted = [...DOMAINS].sort((a, b) => (u.domains[b] ?? 0) - (u.domains[a] ?? 0));
    const hist = Object.entries(u.history).map(([y, s]) => ({ y: Number(y), s })).sort((a, b) => a.y - b.y);
    const cl = R.clusters.find((c) => c.id === u.cluster);
    return (<Section title={tr("ATLAS DNA")} sub={tr("ATLAS INDEX {0} \u00B7 {1}\uAC1C \uB300\uD559 \uD3C9\uAC00 \u00B7 BETA \uC5F0\uAD6C\uC6A9", R.year, R.n)}>
      <div className="grid gap-6 md:grid-cols-[220px_1fr_1fr]">
        <div>
          <p className="text-[12px] text-ink-muted">{tr("\uACBD\uC7C1\uB825 \uC21C\uC704")}</p>
          <p className="num text-[44px] font-bold text-navy leading-none">{tr(u.rank)}<span className="text-[16px] font-normal">{tr("\uC704")}</span></p>
          <p className="mt-1 text-[13px] text-ink-soft">{tr("\uC810\uC218 ")}<b className="num">{tr(u.score.toFixed(1))}</b>{tr(" (\uC804\uAD6D \uD3C9\uADE0 50)")}</p>
          {tr(u.prev_rank != null && <p className="text-[13px] text-ink-soft">{tr("\uC804\uB144 {0}\uC704", u.prev_rank)}</p>)}
          {tr(cl && <p className="mt-3 text-[13px]"><span className="text-ink-muted">{tr("\uC720\uD615")}</span> {tr(cl.label)}</p>)}
          <p className="mt-3 text-[12px] text-ink-muted">{tr("\uBAA8\uD615\uBCC4 \uC21C\uC704")}</p>
          <ul className="text-[13px]">{tr(["consensus", "equal", "pca", "entropy"].map((m) => <li key={m} className="flex justify-between"><span>{tr(MODEL_KO[m])}</span><span className="num">{tr("{0}\uC704", u.model_ranks[m])}</span></li>))}</ul>
          <p className="mt-1 text-[12px] text-ink-muted">{tr("\uAC00\uC911\uCE58 \uD754\uB4E4\uAE30 90% \uBC94\uC704 ")}<span className="num">{tr("{0}\u2013{1}\uC704", u.mc.p5, u.mc.p95)}</span></p>
        </div>
        <div className="h-[260px]">
          <ResponsiveContainer>
            <RadarChart data={radar} outerRadius="72%">
              <PolarGrid stroke="var(--grid)"/>
              <PolarAngleAxis dataKey="d" tick={{ fontSize: 11, fill: "var(--ink-soft)" }}/>
              <PolarRadiusAxis domain={[20, 80]} tick={false} axisLine={false}/>
              <Radar dataKey="avg" stroke="var(--ink-muted)" fill="none" strokeDasharray="3 3" isAnimationActive={false}/>
              <Radar dataKey="v" stroke="var(--navy)" fill="var(--navy)" fillOpacity={0.18} strokeWidth={2} isAnimationActive={false}/>
              <Tooltip formatter={(v: number, k: string) => tr([v.toFixed(1), k === "avg" ? "전국 평균" : u.name])}/>
            </RadarChart>
          </ResponsiveContainer>
        </div>
        <div>
          <p className="text-[12px] text-ink-muted">{tr("\uAC15\uC810")}</p>
          <p className="text-[15px] font-medium text-navy">{tr(sorted.slice(0, 2).map((d) => tr("{0} {1}", DOMAIN_KO[d], u.domains[d]?.toFixed(0))).map(item => tr(item)).join(" · "))}</p>
          <p className="mt-2 text-[12px] text-ink-muted">{tr("\uC57D\uC810")}</p>
          <p className="text-[15px] font-medium text-burgundy">{tr(sorted.slice(-2).reverse().map((d) => tr("{0} {1}", DOMAIN_KO[d], u.domains[d]?.toFixed(0))).map(item => tr(item)).join(" · "))}</p>
          <p className="mt-3 text-[12px] text-ink-muted">{tr("\uAD6C\uC131\uC774 \uBE44\uC2B7\uD55C \uB300\uD559")}</p>
          <ul className="text-[14px]">{tr(u.similar.map((s) => { const x = by.get(s); return x ? <li key={s} className="flex justify-between border-b border-ivory-line py-1">{tr(x.eid ? <Link className="hover:underline" to={`/u/${x.eid}`}>{tr(x.name)}</Link> : x.name)}<span className="num text-ink-muted">{tr("{0}\uC704", x.rank)}</span></li> : null; }))}</ul>
        </div>
      </div>
      {tr(hist.length > 1 && (<div className="mt-5 h-[160px]">
          <ResponsiveContainer>
            <LineChart data={hist} margin={{ top: 8, right: 12, bottom: 0, left: -16 }}>
              <CartesianGrid vertical={false} stroke="var(--grid)"/>
              <XAxis dataKey="y" tick={{ fontSize: 11, fill: "var(--ink-muted)" }} tickLine={false} axisLine={false}/>
              <YAxis domain={["dataMin - 3", "dataMax + 3"]} tick={{ fontSize: 11, fill: "var(--ink-muted)" }} tickLine={false} axisLine={false} width={40} tickFormatter={(v) => tr(Number(v).toFixed(0))}/>
              <Tooltip formatter={(v: number) => tr([v.toFixed(1), "ATLAS 점수"])} labelFormatter={(y) => tr("{0}\uB144 \uACF5\uC2DC", y)}/>
              <Line dataKey="s" stroke="var(--navy)" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false}/>
            </LineChart>
          </ResponsiveContainer>
        </div>))}
      <Notes>
        <p>{tr("\uC601\uC5ED \uC810\uC218\uB294 \uC804\uAD6D \uD3C9\uADE0 50, \uD45C\uC900\uD3B8\uCC28 10 \uAE30\uC900\uC785\uB2C8\uB2E4(\uC810\uC120 = \uC804\uAD6D \uD3C9\uADE0). \uC7A5\uAE30 \uCD94\uC774\uB294 ")}{tr(R.year)}{tr("\uB144 \uAE30\uC900\uC758 \uD45C\uC900\uD654 \uBC29\uC2DD\uC73C\uB85C \uACFC\uAC70 \uACF5\uC2DC\uB97C \uB2E4\uC2DC \uACC4\uC0B0\uD55C \uC810\uC218\uC785\uB2C8\uB2E4. ")}<Link className="underline" to="/method">{tr("\uD3C9\uAC00 \uBC29\uBC95")}</Link></p>
      </Notes>
    </Section>);
}
