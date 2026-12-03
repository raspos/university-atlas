import { useTranslation, Link } from "../lib/i18n";
import { useMemo, useState } from "react";
import { Loading, Notes, PageHead } from "../components/ui";
import { DOMAIN_COLOR, DOMAIN_KO, displayAtlasScore, rankBy, type Model, type Ranking } from "../lib/atlas";
import { useData } from "../lib/data";
const SIM_DOMAINS = ["research", "education", "outcomes", "sustainability", "international", "value"];
const ROW = 40;
export default function Simulator({ embedded = false, show = 30 }: {
    embedded?: boolean;
    show?: number;
}) {
    const { tr } = useTranslation();
    const { data: R } = useData<Ranking>("atlas/ranking.json");
    const { data: M } = useData<Model>("atlas/model.json");
    const [preset, setPreset] = useState("atlas");
    const [w, setW] = useState<Record<string, number> | null>(null);
    const weights = useMemo(() => {
        if (w)
            return w;
        if (!R)
            return null;
        const p = R.presets.atlas.w;
        return Object.fromEntries(SIM_DOMAINS.map((d) => [d, (p[d] ?? 0) * 100]));
    }, [w, R]);
    const ranked = useMemo(() => (R && M && weights ? rankBy(R.univ, weights, Object.fromEntries(M.indicators.map(i => [i.key, i.domain]))) : []), [R, M, weights]);
    if (!R || !M || !weights)
        return <Loading />;
    const total = SIM_DOMAINS.reduce((a, d) => a + weights[d], 0) || 1;
    const pos = new Map(ranked.map((x, i) => [x.u.unit, i]));
    const shown = R.univ.filter((u) => (pos.get(u.unit) ?? 999) < show);
    const apply = (k: string) => {
        setPreset(k);
        const p = R.presets[k].w;
        setW(Object.fromEntries(SIM_DOMAINS.map((d) => [d, (p[d] ?? 0) * 100])));
    };
    const pr = R.presets[preset];
    return (<div>
      {tr(!embedded && <PageHead kicker="ATLAS SIMULATOR" title={tr("\uB098\uB9CC\uC758 \uB300\uD559\uD3C9\uAC00")}>{tr("\uC601\uC5ED\uBCC4 \uAC00\uC911\uCE58\uB97C \uBC14\uAFB8\uBA74 \uC21C\uC704\uAC00 \uBC14\uB85C \uB2E4\uC2DC \uB9E4\uACA8\uC9D1\uB2C8\uB2E4. BETA \u00B7 \uC5F0\uAD6C\uC6A9 \uBAA8\uD615.")}</PageHead>)}
      <div className="mt-5 grid gap-8 lg:grid-cols-[320px_1fr]">
        <aside className="lg:sticky lg:top-20 self-start">
          <p className="text-[12px] text-ink-muted mb-2">{tr("\uD504\uB9AC\uC14B")}</p>
          <div className="flex flex-wrap gap-1.5">
            {tr(Object.entries(R.presets).map(([k, p]) => (<button key={k} onClick={() => apply(k)} aria-pressed={preset === k} className={`h-8 px-2.5 rounded border text-[12.5px] ${preset === k ? "bg-navy text-white border-navy" : "border-ivory-line text-ink-soft hover:border-navy"}`}>{tr(p.ko)}</button>)))}
          </div>
          {tr(pr?.dropped && Object.keys(pr.dropped).length > 0 && (<p className="mt-2 text-[12px] text-gold">{tr("\uC774 \uAE30\uAD00 \uAC00\uC911\uCE58 \uC911 {0}\uB294 ATLAS \uC790\uB8CC\uC5D0 \uC5C6\uC5B4 \uB098\uBA38\uC9C0 \uC601\uC5ED\uC73C\uB85C \uB098\uB234\uC2B5\uB2C8\uB2E4. \uAE30\uAD00\uC758 \uACF5\uC2DD \uACB0\uACFC\uB97C \uC7AC\uD604\uD55C \uAC83\uC774 \uC544\uB2CC \uBAA8\uC758 \uD3C9\uAC00\uC785\uB2C8\uB2E4.", Object.entries(pr.dropped).map(([d, v]) => tr("{0} {1}%", ({ reputation: "평판", awards: "수상", industry: "산학협력", size: "규모" } as Record<string, string>)[d] ?? d, v.toFixed(0))).map(item => tr(item)).join(", "))}</p>))}
          {tr(pr?.note && <p className="mt-2 text-[12px] text-gold">{tr(pr.note)}</p>)}
          <div className="mt-5 space-y-4">
            {tr(SIM_DOMAINS.map((d) => (<label key={d} className="block">
                <span className="flex justify-between text-[13px]"><span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: DOMAIN_COLOR[d] }}/>{tr(DOMAIN_KO[d])}</span>
                  <span className="num text-ink-soft">{tr(((100 * weights[d]) / total).toFixed(1))}%</span></span>
                <input type="range" min={0} max={100} step={0.01} value={weights[d]} aria-label={tr("{0} \uAC00\uC911\uCE58", DOMAIN_KO[d])} onChange={(e) => { setPreset(""); setW({ ...weights, [d]: Number(e.target.value) }); }} className="w-full accent-[#1B2A4A]"/>
              </label>)))}
          </div>
          <button className="mt-4 h-9 px-3 rounded border border-ivory-line text-[13px] text-navy" onClick={() => apply("atlas")}>{tr("\uAE30\uBCF8\uAC12\uC73C\uB85C")}</button>
        </aside>
        <section>
          <p className="text-[13px] text-ink-soft mb-2">{tr("\uC0C1\uC704 {0}\uAC1C \uB300\uD559 \u00B7 \uD3C9\uAC00 \uB300\uC0C1 {1}\uACF3", Math.min(show, ranked.length), ranked.length)}</p>
          {tr(ranked.length === 0 && <p className="rounded border border-ivory-line p-4 text-[14px] text-ink-soft" role="status">{tr("\uAC00\uC911\uCE58\uB97C \uD55C \uC601\uC5ED \uC774\uC0C1 \uC62C\uB9AC\uBA74 \uD3C9\uAC00 \uACB0\uACFC\uB97C \uBCFC \uC218 \uC788\uC2B5\uB2C8\uB2E4.")}</p>)}
          <div className="relative" style={{ height: ranked.length === 0 ? 0 : Math.min(show, ranked.length) * ROW }}>
            {tr(shown.map((u) => {
            const i = pos.get(u.unit)!;
            const x = ranked[i];
            const base = u.rank;
            const d = base - x.rank;
            return (<div key={u.unit} className="atlas-sim-row absolute left-0 right-0 flex items-center gap-3 px-2 border-b border-ivory-line bg-ivory" style={{ top: i * ROW, height: ROW }}>
                  <span className="num w-8 text-right font-bold text-navy">{tr(x.rank)}</span>
                  <span className="flex-1 min-w-0 truncate">{tr(u.eid ? <Link className="hover:underline" to={`/u/${u.eid}`}>{tr(u.name)}</Link> : u.name)}</span>
                  <span className="num w-14 text-right text-[13px]">{tr(displayAtlasScore(x.s as number))}</span>
                  <span className={`num w-12 text-right text-[12px] ${d > 0 ? "text-navy" : d < 0 ? "text-burgundy" : "text-ink-muted"}`}>{tr(d > 0 ? tr("\u25B2{0}", d) : d < 0 ? tr("\u25BC{0}", -d) : "–")}</span>
                </div>);
        }))}
          </div>
          <p className="mt-2 text-[12px] text-ink-muted">{tr("\uC624\uB978\uCABD \uD654\uC0B4\uD45C\uB294 ATLAS \uAE30\uBCF8 \uC21C\uC704 \uB300\uBE44 \uBCC0\uD654\uC785\uB2C8\uB2E4.")}</p>
          <Notes>
            <p>{tr("\uC601\uC5ED Z\uD3C9\uADE0\uC744 \uC815\uD55C \uBE44\uC728\uB85C \uB354\uD574 \uC21C\uC704\uB97C \uB9E4\uAE30\uACE0, \uC885\uD569\uC810\uC218\uB294 \uD574\uB2F9 \uD3C9\uAC00 \uB300\uC0C1\uC5D0\uC11C \uD3C9\uADE0 50\u00B7\uD45C\uC900\uD3B8\uCC28 10\uC73C\uB85C \uB9DE\uCDA5\uB2C8\uB2E4. '\uB4F1\uB85D\uAE08 \uB300\uBE44 \uAD50\uC721 \uD22C\uC790'\uB294 \uD559\uC0DD 1\uC778\uB2F9 \uAD50\uC721\uBE44\uB97C \uD3C9\uADE0 \uB4F1\uB85D\uAE08\uC73C\uB85C \uB098\uB208 \uAC12\uC73C\uB85C, \uC774 \uC2DC\uBBAC\uB808\uC774\uD130\uC5D0\uC11C\uB9CC \uC4F0\uB294 \uC601\uC5ED\uC785\uB2C8\uB2E4.")}</p>
            <p>{tr("\uD3C9\uD310\uC870\uC0AC\u00B7\uC218\uC0C1 \uC2E4\uC801\uC740 \uC790\uB8CC\uAC00 \uC5C6\uC5B4 \uC2AC\uB77C\uC774\uB354\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4.")}</p>
          </Notes>
        </section>
      </div>
    </div>);
}
