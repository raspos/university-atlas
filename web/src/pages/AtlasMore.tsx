import { useTranslation, Link } from "../lib/i18n";
// ATLAS MOMENTUM · GAP · STABILITY
import { useMemo, useState } from "react";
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
const Name = ({ u }: {
    u?: {
        eid: string | null;
        name: string;
    };
}) => {
    const { tr } = useTranslation();
    return (u ? (u.eid ? <Link className="hover:underline" to={`/u/${u.eid}`}>{tr(u.name)}</Link> : <>{tr(u.name)}</>) : <>–</>);
};
export function MomentumPage() {
    const { tr } = useTranslation();
    const { R, by } = useUnits();
    const { data: M } = useData<Momentum>("atlas/momentum.json");
    const [span, setSpan] = useState("5");
    const [dom, setDom] = useState("all");
    if (!R || !M)
        return <Loading />;
    const m = M[span];
    if (!m)
        return <Empty>{tr("\uC790\uB8CC\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4.")}</Empty>;
    const val = (x: (typeof m.rows)[number]) => (dom === "all" ? x.d_score : x.d_domain[dom]);
    const sorted = [...m.rows].sort((a, b) => val(b) - val(a));
    const List = ({ rows, up }: {
        rows: typeof sorted;
        up: boolean;
    }) => (<ol className="divide-y divide-ivory-line">
      {tr(rows.map((x, i) => {
            const u = by.get(x.unit);
            const v = val(x);
            return (<li key={x.unit} className="flex items-center gap-3 py-1.5 text-[14px]">
            <span className="num w-6 text-ink-muted text-right">{tr(i + 1)}</span>
            <span className="flex-1 min-w-0 truncate"><Name u={u}/></span>
            <span className="relative w-28 h-3 bg-ivory-dark rounded-sm overflow-hidden" aria-hidden>
              <span className="absolute top-0 bottom-0 left-0" style={{ width: `${Math.min(100, Math.abs(v) * 6)}%`, background: up ? "var(--navy)" : "var(--burgundy)" }}/>
            </span>
            <span className={`num w-14 text-right ${up ? "text-navy" : "text-burgundy"}`}>{tr(v > 0 ? "+" : "")}{tr(v.toFixed(1))}</span>
          </li>);
        }))}
    </ol>);
    return (<div>
      <PageHead kicker="ATLAS MOMENTUM" title={tr("\uB300\uD559 \uACBD\uC7C1\uB825 \uC0C1\uC2B9 \uC21C\uC704")}>{tr("\uAC19\uC740 \uC9C0\uD45C\u00B7\uAC19\uC740 \uAE30\uC900\uC73C\uB85C \uACFC\uAC70 \uACF5\uC2DC\uB97C \uB2E4\uC2DC \uACC4\uC0B0\uD574, \uACBD\uC7C1\uB825\uC774 \uC624\uB974\uAC70\uB098 \uB0B4\uB9B0 \uC18D\uB3C4\uB97C \uBD05\uB2C8\uB2E4.")}</PageHead>
      <div className="mt-4 flex flex-wrap gap-3 items-end">
        <Tabs value={span} onChange={setSpan} items={[["3", "최근 3년"], ["5", "최근 5년"], ["10", "최근 10년"]]}/>
        <Select label={tr("\uC601\uC5ED")} value={dom} onChange={setDom} options={[["all", "종합"], ...DOMAINS.map((d) => [d, DOMAIN_KO[d]] as [
                string,
                string
            ])]}/>
      </div>
      <p className="mt-3 text-[13px] text-ink-soft">{tr("{0}\uB144 \uACF5\uC2DC \u2192 {1}\uB144 \uACF5\uC2DC \u00B7 \uB450 \uD574 \uBAA8\uB450 \uD3C9\uAC00\uB41C {2}\uAC1C \uB300\uD559", m.from, m.to, m.n)}</p>
      <div className="mt-4 grid grid-cols-1 gap-8 md:grid-cols-2">
        <Section title={tr("\uACBD\uC7C1\uB825\uC774 \uAC00\uC7A5 \uB9CE\uC774 \uC624\uB978 \uB300\uD559")}><List rows={sorted.slice(0, 20)} up/></Section>
        <Section title={tr("\uACBD\uC7C1\uB825\uC774 \uAC00\uC7A5 \uB9CE\uC774 \uB0B4\uB9B0 \uB300\uD559")}><List rows={sorted.slice(-20).reverse()} up={false}/></Section>
      </div>
      <Notes>
        <p>{tr("\uAC12\uC740 \uC810\uC218 \uBCC0\uD654(\uC804\uAD6D \uD3C9\uADE0 50\u00B7\uD45C\uC900\uD3B8\uCC28 10 \uAE30\uC900 \uC810\uC218 \uB2E8\uC704)\uC785\uB2C8\uB2E4. {0}\uB144\uC758 \uD45C\uC900\uD654 \uAE30\uC900(\uD3C9\uADE0\u00B7\uD45C\uC900\uD3B8\uCC28\u00B7\uC708\uC800\uB77C\uC774\uC9D5 \uACBD\uACC4)\uC744 \uACFC\uAC70 \uC5F0\uB3C4\uC5D0 \uADF8\uB300\uB85C \uC801\uC6A9\uD588\uACE0, \uAE08\uC561 \uC9C0\uD45C\uB294 \uADF8\uD574 \uC804\uAD6D \uC911\uC559\uAC12 \uB300\uBE44 \uAC12\uC73C\uB85C \uBC14\uAFD4 \uBB3C\uAC00\u00B7\uBA85\uBAA9 \uC0C1\uC2B9 \uD6A8\uACFC\uB97C \uC9C0\uC6E0\uC2B5\uB2C8\uB2E4.", m.to)}</p>
        <p>{tr("\uB17C\uBB38 \uD53C\uC778\uC6A9 \uC9C0\uD45C\uB97C \uD3EC\uD568\uD558\uB294 \uD3C9\uAC00\uC5D0\uC11C\uB294 \uAC01 \uC2DC\uC810\uC758 4\uB144 \uB17C\uBB38 \uAE30\uAC04(\uC608: {0}\uB144 \uACF5\uC2DC \u2194 {1}\u2013{2}\uB144 \uB17C\uBB38)\uC744 \uC0AC\uC6A9\uD569\uB2C8\uB2E4. \uCDE8\uC5C5\uB960\u00B7\uC678\uAD6D\uC778 \uD559\uC0DD \uB4F1\uC740 \uB300\uD559\uC54C\uB9AC\uBBF8 \uC815\uC758\uAC00 \uBC14\uB010 2013\uB144 \uC774\uD6C4 \uC790\uB8CC\uB9CC \uC4F0\uBBC0\uB85C 10\uB144 \uBE44\uAD50({3}\uB144~)\uC5D0\uB3C4 \uAC19\uC740 \uC815\uC758\uC785\uB2C8\uB2E4.", m.from, m.from - 4, m.from - 1, m.to === 2025 ? "2015" : "")}</p>
        <p>{tr("\uC21C\uC704 \uBCC0\uD654\uAC00 \uC544\uB2C8\uB77C \uC810\uC218 \uBCC0\uD654\uC785\uB2C8\uB2E4. \uB2E4\uB978 \uB300\uD559\uC774 \uD568\uAED8 \uC624\uB974\uBA74 \uC21C\uC704\uB294 \uADF8\uB300\uB85C\uC77C \uC218 \uC788\uC2B5\uB2C8\uB2E4.")}</p>
      </Notes>
    </div>);
}
const AG = [["hankyung_2025", "INUE·한경 2025"], ["joongang_2026", "중앙일보 2026"], ["joongang_2025", "중앙일보 2025"], ["the_2026", "THE 2026"], ["arwu_2026", "ARWU 2026"], ["cwur_2026", "CWUR 2026"]] as const;
export function GapPage() {
    const { tr } = useTranslation();
    const { R, by } = useUnits();
    const { data: G } = useData<Gap>("atlas/gap.json");
    const [k, setK] = useState("hankyung_2025");
    if (!R || !G)
        return <Loading />;
    const g = G[k];
    if (!g)
        return <Empty>{tr("\uBE44\uAD50\uD560 \uACF5\uD1B5 \uB300\uD559\uC774 \uC5C6\uC2B5\uB2C8\uB2E4.")}</Empty>;
    const pts = g.rows.map((r) => ({ ...r, name: by.get(r.unit)?.name ?? r.unit, cap: by.get(r.unit)?.capital }));
    const up = [...pts].sort((a, b) => b.diff - a.diff).slice(0, 12);
    const down = [...pts].sort((a, b) => a.diff - b.diff).slice(0, 12);
    const capGap = ["수도권", "비수도권"].map((c) => {
        const xs = pts.filter((p) => p.cap === c);
        return { c, n: xs.length, mean: xs.length ? xs.reduce((a, p) => a + p.diff, 0) / xs.length : 0 };
    });
    return (<div>
      <PageHead kicker="ATLAS GAP" title={tr("\uB300\uD559 \uC11C\uC5F4\uC758 \uC7AC\uBC1C\uACAC")}>{tr("\uAE30\uC874 \uB300\uD559\uD3C9\uAC00\uC640 ATLAS INDEX\uC758 \uC21C\uC11C\uAC00 \uC5BC\uB9C8\uB098 \uB2E4\uB978\uC9C0 \uBD05\uB2C8\uB2E4.")}</PageHead>
      <div className="mt-4 flex flex-wrap items-end gap-4">
        <Select label={tr("\uBE44\uAD50\uD560 \uD3C9\uAC00")} value={k} onChange={setK} options={AG.filter(([x]) => G[x]).map(([x, l]) => [x, l])}/>
        <p className="text-[15px]">{tr("\uC2A4\uD53C\uC5B4\uB9CC \uC21C\uC704 \uC0C1\uAD00 ")}<b className="num text-navy text-[22px]">{tr(g.spearman)}</b> <span className="text-[12px] text-ink-muted">{tr("\uACF5\uD1B5 {0}\uAC1C \uB300\uD559 \u00B7 \uCF04\uB2EC {1}", g.n, g.kendall)}</span></p>
      </div>
      <Section title={tr("\uB450 \uD3C9\uAC00\uC758 \uC21C\uC11C \uBE44\uAD50")}>
        <div className="h-[380px]"><ResponsiveContainer>
          <ScatterChart margin={{ top: 10, right: 16, bottom: 20, left: 4 }}>
            <CartesianGrid stroke="var(--grid)"/>
            <XAxis type="number" dataKey="agency_order" reversed domain={[1, "dataMax"]} tick={{ fontSize: 11, fill: "var(--ink-muted)" }} label={tr({ value: tr("{0} \uC548 \uD55C\uAD6D \uB300\uD559 \uC21C\uC11C", AGENCY_FULL[g.agency]), position: "insideBottom", offset: -10, fontSize: 12 })}/>
            <YAxis type="number" dataKey="atlas_order" reversed domain={[1, "dataMax"]} tick={{ fontSize: 11, fill: "var(--ink-muted)" }} width={40} label={tr({ value: "ATLAS 순서", angle: -90, position: "insideLeft", fontSize: 12 })}/>
            <ZAxis range={[44, 44]}/>
            <ReferenceLine segment={[{ x: 1, y: 1 }, { x: g.n, y: g.n }]} stroke="var(--ink-muted)" strokeDasharray="4 4"/>
            <Tooltip cursor={false} content={({ payload }) => payload?.[0] ? (() => { const p = payload[0].payload as (typeof pts)[number]; return <div className="rounded border border-ivory-line bg-white px-2 py-1 text-[12px] shadow-sm"><b>{tr(p.name)}</b><br />{tr(AGENCY_FULL[g.agency])} {tr(p.agency_rank)}{tr("\uC704(\uD55C\uAD6D \uB0B4 ")}{tr(p.agency_order)}{tr("\uBC88\uC9F8) \u00B7 ATLAS ")}{tr(p.atlas_order)}{tr("\uBC88\uC9F8")}</div>; })() : null}/>
            <Scatter data={pts.filter((p) => p.cap === "수도권")} fill="var(--s1)"/>
            <Scatter data={pts.filter((p) => p.cap !== "수도권")} fill="var(--s2)"/>
          </ScatterChart>
        </ResponsiveContainer></div>
        <p className="text-[12px] text-ink-soft"><span className="inline-block h-2.5 w-2.5 rounded-full mr-1 align-middle" style={{ background: "var(--s1)" }}/>{tr("\uC218\uB3C4\uAD8C ")}<span className="inline-block h-2.5 w-2.5 rounded-full ml-3 mr-1 align-middle" style={{ background: "var(--s2)" }}/>{tr("\uBE44\uC218\uB3C4\uAD8C \u00B7 \uC810\uC120 \uC704\uCABD\uC740 ATLAS \uC21C\uC11C\uAC00 \uB354 \uC55E\uC120 \uB300\uD559")}</p>
        <p className="mt-2 text-[13px]">{tr("\uD3C9\uADE0 \uC21C\uC11C \uCC28\uC774(+\uBA74 ATLAS\uAC00 \uB354 \uC55E): {0}", capGap.map((c) => tr("{0} {1}{2}({3}\uACF3)", c.c, c.mean > 0 ? "+" : "", c.mean.toFixed(1), c.n)).map(item => tr(item)).join(" · "))}</p>
      </Section>
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        {tr([{ t: "ATLAS에서 더 앞선 대학", rows: up }, { t: "ATLAS에서 더 뒤인 대학", rows: down }].map(({ t, rows }) => (<Section key={t} title={tr(t)}>
            <div className="scroll-x"><table className="data"><thead><tr><th>{tr("\uB300\uD559")}</th><th className="text-right">{tr("\uAE30\uC874(\uD55C\uAD6D \uB0B4)")}</th><th className="text-right">ATLAS</th><th className="text-right">{tr("\uCC28\uC774")}</th></tr></thead>
              <tbody>{tr(rows.map((p) => <tr key={p.unit}><td><Name u={by.get(p.unit)}/></td><td className="num text-right">{tr(p.agency_order)}</td><td className="num text-right">{tr(p.atlas_order)}</td><td className={`num text-right ${p.diff > 0 ? "text-navy" : "text-burgundy"}`}>{tr(p.diff > 0 ? "+" : "")}{tr(p.diff)}</td></tr>))}</tbody></table></div>
          </Section>)))}
      </div>
      <Notes>
        <p>{tr("\uB450 \uD3C9\uAC00\uC5D0 \uBAA8\uB450 \uC788\uB294 \uD55C\uAD6D \uB300\uD559\uB9CC \uB0A8\uACA8 \uAC01 \uD3C9\uAC00 \uC548\uC5D0\uC11C\uC758 \uC21C\uC11C\uB97C \uB2E4\uC2DC \uB9E4\uACA8 \uBE44\uAD50\uD588\uC2B5\uB2C8\uB2E4. \uC138\uACC4 \uD3C9\uAC00\uB294 \uC138\uACC4 \uC21C\uC704\uB97C \uD55C\uAD6D \uB300\uD559\uB07C\uB9AC\uC758 \uC21C\uC11C\uB85C \uBC14\uAFBC \uAC12\uC785\uB2C8\uB2E4.")}</p>
        <p>{tr("\uC21C\uC11C\uAC00 \uB2E4\uB974\uB2E4\uACE0 \uD574\uC11C \uC5B4\uB290 \uCABD\uC774 \uB300\uD559\uC744 \uB192\uAC8C \uD639\uC740 \uB0AE\uAC8C \uD3C9\uAC00\uD588\uB2E4\uACE0 \uBCFC \uC218\uB294 \uC5C6\uC2B5\uB2C8\uB2E4. \uAE30\uC874 \uD3C9\uAC00\uB294 \uD3C9\uD310\uC870\uC0AC\u00B7\uC218\uC0C1 \uC2E4\uC801\u00B7\uAE30\uAD00 \uC81C\uCD9C \uC790\uB8CC \uB4F1 ATLAS\uC5D0 \uC5C6\uB294 \uC790\uB8CC\uB97C \uC4F0\uACE0, \uD3C9\uAC00 \uB300\uC0C1 \uB300\uD559\uB3C4 \uB2E4\uB985\uB2C8\uB2E4.")}</p>
      </Notes>
    </div>);
}
export function StabilityPage() {
    const { tr } = useTranslation();
    const { R } = useUnits();
    const [n, setN] = useState(40);
    if (!R)
        return <Loading />;
    const models = ["consensus", "equal", "pca", "entropy"];
    const rows = R.univ.slice(0, n).map((u) => {
        const rs = models.map((m) => u.model_ranks[m]);
        return { u, min: Math.min(...rs), max: Math.max(...rs), mean: rs.reduce((a, b) => a + b, 0) / rs.length };
    });
    const stable = [...R.univ].filter((u) => u.rank <= 50).sort((a, b) => (a.mc.p95 - a.mc.p5) - (b.mc.p95 - b.mc.p5)).slice(0, 10);
    const sensitive = [...R.univ].filter((u) => u.rank <= 50).sort((a, b) => (b.mc.p95 - b.mc.p5) - (a.mc.p95 - a.mc.p5)).slice(0, 10);
    const W = 120;
    return (<div>
      <PageHead kicker="ATLAS STABILITY" title={tr("\uB300\uD559 \uACBD\uC7C1\uB825\uC758 \uC2E0\uB8B0\uB3C4")}>{tr("\uAC00\uC911\uCE58\uC640 \uD3C9\uAC00 \uBC29\uC2DD\uC744 \uBC14\uAFD4\uB3C4 \uC21C\uC704\uAC00 \uC5BC\uB9C8\uB098 \uC720\uC9C0\uB418\uB294\uC9C0 \uBD05\uB2C8\uB2E4.")}</PageHead>
      <Section title={tr("\uBAA8\uD615\uBCC4 \uC21C\uC704\uC640 \uAC00\uC911\uCE58 \uD754\uB4E4\uAE30 \uACB0\uACFC")} right={<Select label={tr("\uB300\uC0C1")} value={String(n)} onChange={(v) => setN(Number(v))} options={[["20", "상위 20"], ["40", "상위 40"], ["80", "상위 80"]]}/>}>
        <div className="scroll-x"><table className="data min-w-[760px]">
          <thead><tr><th>ATLAS</th><th>{tr("\uB300\uD559")}</th>{tr(models.map((m) => <th key={m} className="text-right">{tr(MODEL_KO[m])}</th>))}<th className="text-right">{tr("\uBAA8\uD615 \uCD5C\uACE0\u2013\uCD5C\uC800")}</th><th className="text-right">{tr("\uD3C9\uADE0 \uC21C\uC704")}</th><th className="text-right">{tr("\uBCC0\uB3D9\uD3ED")}</th><th>{tr("\uAC00\uC911\uCE58 \uD754\uB4E4\uAE30 90% \uBC94\uC704")}</th><th className="text-right">{tr("10\uC704 \uC548")}</th><th className="text-right">{tr("20\uC704 \uC548")}</th><th className="text-right">{tr("50\uC704 \uC548")}</th></tr></thead>
          <tbody>{tr(rows.map(({ u, min, max, mean }) => (<tr key={u.unit}>
              <td className="num font-bold text-navy">{tr(u.rank)}</td>
              <td className="whitespace-nowrap"><Name u={u}/></td>
              {tr(models.map((m) => <td key={m} className="num text-right">{tr(u.model_ranks[m])}</td>))}
              <td className="num text-right">{tr(min)}–{tr(max)}</td><td className="num text-right">{tr(mean.toFixed(1))}</td><td className="num text-right">{tr(max - min)}</td>
              <td>
                <svg width={W} height="14" aria-label={tr("{0}\uC704\uC5D0\uC11C {1}\uC704", u.mc.p5, u.mc.p95)}>
                  <line x1="0" x2={W} y1="7" y2="7" stroke="var(--grid)"/>
                  <line x1={(u.mc.p5 / (n + 20)) * W} x2={(Math.min(u.mc.p95, n + 20) / (n + 20)) * W} y1="7" y2="7" stroke="var(--navy)" strokeWidth="4" strokeLinecap="round"/>
                </svg>
                <span className="num text-[11px] text-ink-muted ml-1">{tr(u.mc.p5)}–{tr(u.mc.p95)}</span>
              </td>
              <td className="num text-right">{tr(Math.round(u.mc.top10 * 100))}%</td>
              <td className="num text-right">{tr(Math.round(u.mc.top20 * 100))}%</td>
              <td className="num text-right">{tr(Math.round(u.mc.top50 * 100))}%</td>
            </tr>)))}</tbody>
        </table></div>
      </Section>
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <Section title={tr("\uAC00\uC911\uCE58\uAC00 \uBC14\uB00C\uC5B4\uB3C4 \uC548\uC815\uC801\uC778 \uB300\uD559 (\uC0C1\uC704 50 \uC548)")}>
          <ul>{tr(stable.map((u) => <li key={u.unit} className="flex justify-between border-b border-ivory-line py-1.5 text-[14px]"><Name u={u}/><span className="num text-ink-soft">{tr("{0}\u2013{1}\uC704", u.mc.p5, u.mc.p95)}</span></li>))}</ul>
        </Section>
        <Section title={tr("\uAC00\uC911\uCE58\uC5D0 \uBBFC\uAC10\uD55C \uB300\uD559 (\uC0C1\uC704 50 \uC548)")}>
          <ul>{tr(sensitive.map((u) => <li key={u.unit} className="flex justify-between border-b border-ivory-line py-1.5 text-[14px]"><Name u={u}/><span className="num text-ink-soft">{tr("{0}\u2013{1}\uC704", u.mc.p5, u.mc.p95)}</span></li>))}</ul>
        </Section>
      </div>
      <Notes>
        <p>{tr("'\uAC00\uC911\uCE58 \uD754\uB4E4\uAE30'\uB294 CONSENSUS \uAC00\uC911\uCE58\uB97C \uC911\uC2EC\uC73C\uB85C \uD55C \uB514\uB9AC\uD074\uB808 \uBD84\uD3EC\uC5D0\uC11C \uAC00\uC911\uCE58 \uC870\uD569\uC744 1\uB9CC \uBC88 \uBF51\uC544 \uC21C\uC704\uB97C \uB2E4\uC2DC \uB9E4\uAE34 \uACB0\uACFC\uC785\uB2C8\uB2E4(\uC2DC\uB4DC \uACE0\uC815). 90% \uBC94\uC704\uC640 \uC9C4\uC785 \uBE44\uC728\uC740 \uADF8\uB807\uAC8C \uC815\uD55C \uAC00\uC911\uCE58 \uBD84\uD3EC \uC544\uB798\uC5D0\uC11C\uC758 \uBAA8\uD615 \uBBFC\uAC10\uB3C4\uC774\uBA70, \uB300\uD559 \uACBD\uC7C1\uB825\uC774 \uC2E4\uC81C\uB85C \uADF8 \uD655\uB960\uB85C \uBC14\uB010\uB2E4\uB294 \uC608\uCE21\uC774 \uC544\uB2D9\uB2C8\uB2E4.")}</p>
        <p>{tr("OBJECTIVE \uBAA8\uD615\uC740 CONSENSUS\uC640 \uAC19\uC544 \uD45C\uC5D0\uC11C \uBE90\uC2B5\uB2C8\uB2E4.")}</p>
      </Notes>
    </div>);
}
