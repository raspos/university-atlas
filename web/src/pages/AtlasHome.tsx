import { useTranslation, translate, Link } from "../lib/i18n";
import { Fragment, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import DomainBars, { DomainLegend } from "../components/DomainBars";
import AtlasEvidence, { type EvidenceTab } from "../components/AtlasEvidence";
import { Empty, Loading, Notes, Section, Select } from "../components/ui";
import { MODEL_KO, isPublic, typeOf, type Model, type Ranking, type Gap } from "../lib/atlas";
import { useData } from "../lib/data";
import Simulator from "./Simulator";
function Change({ cur, prev }: {
    cur: number;
    prev: number | null;
}) {
    const { tr } = useTranslation();
    if (prev == null)
        return <span className="text-[12px] text-ink-muted">{tr("\uC2E0\uADDC")}</span>;
    const delta = prev - cur;
    return <span className={`num ${delta > 0 ? "text-navy" : delta < 0 ? "text-burgundy" : "text-ink-muted"}`}>{tr(delta > 0 ? tr("\u25B2{0}", delta) : delta < 0 ? tr("\u25BC{0}", -delta) : "–")}</span>;
}
const GAP_NAMES: Record<string, string> = { hankyung_2025: "INUE·한경 2025", joongang_2026: "중앙일보 2026", joongang_2025: "중앙일보 2025", the_2026: "THE 2026", arwu_2026: "ARWU 2026", cwur_2026: "CWUR 2026" };
const UNIVERSITY_TYPES = [
    { key: "", value: "", label: "전체 대학" },
    { key: "general", value: "일반", label: "종합·일반대학" },
    { key: "science", value: "과학기술 특성화", label: "과학기술 특성화" },
    { key: "branch", value: "분교", label: "분교" },
];
export default function AtlasHome() {
    const { tr } = useTranslation();
    const { data: R } = useData<Ranking>("atlas/ranking.json");
    const { data: M } = useData<Model>("atlas/model.json");
    const { data: G } = useData<Gap>("atlas/gap.json");
    const [model, setModel] = useState("consensus");
    const [estab, setEstab] = useState("");
    const [cap, setCap] = useState("");
    const [params, setParams] = useSearchParams();
    const selectedType = UNIVERSITY_TYPES.find(type => type.key === params.get("type")) ?? UNIVERSITY_TYPES[0];
    const kind = selectedType.value;
    const selectType = (key: string) => {
        setParams(current => {
            const next = new URLSearchParams(current);
            if (key)
                next.set("type", key);
            else
                next.delete("type");
            return next;
        }, { replace: true });
        setEvidence(null);
        setLimit(100);
    };
    const [region, setRegion] = useState("");
    const [q, setQ] = useState("");
    const [limit, setLimit] = useState(100);
    const [evidence, setEvidence] = useState<{
        unit: string;
        tab: EvidenceTab;
    } | null>(null);
    const [gapKey, setGapKey] = useState("hankyung_2025");
    const [compare, setCompare] = useState("equal");
    const typeRows = useMemo(() => {
        const ordered = (R?.univ ?? []).filter(u => !kind || typeOf(u) === kind)
            .map(u => ({ u, r: u.model_ranks[model], s: u.model_scores[model] })).sort((a, b) => a.r - b.r);
        let previous: number | null = null, typeRank = 0;
        return ordered.map((row, index) => {
            if (row.r !== previous)
                typeRank = index + 1;
            previous = row.r;
            return { ...row, typeRank };
        });
    }, [R, model, kind]);
    const rows = useMemo(() => typeRows.filter(({ u }) => (!estab || (estab === "pub" ? isPublic(u) : !isPublic(u))) && (!cap || u.capital === cap) && (!region || u.region === region) && (!q || [u.name, translate("en", u.name)].some(name => name.toLocaleLowerCase().replace(/\s/g, "").includes(q.toLocaleLowerCase().replace(/\s/g, ""))))), [typeRows, estab, cap, region, q, tr]);
    if (!R || !M)
        return <Loading />;
    const regions = [...new Set(R.univ.map(u => u.region))].sort((a, b) => a.localeCompare(b, "ko"));
    const by = new Map(R.univ.map(u => [u.unit, u]));
    const growth = R.univ.filter(u => u.history[String(R.year - 1)] != null).map(u => ({ u, delta: u.history[String(R.year)] - u.history[String(R.year - 1)] })).sort((a, b) => b.delta - a.delta);
    const gap = G?.[gapKey];
    const differences = [...(gap?.rows ?? [])].sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff)).slice(0, 5);
    const models = ["consensus", "equal", "pca", "entropy"];
    const sensitive = R.univ.filter(u => u.rank <= 100).map(u => ({ u, min: Math.min(...models.map(k => u.model_ranks[k])), max: Math.max(...models.map(k => u.model_ranks[k])) })).sort((a, b) => (b.max - b.min) - (a.max - a.min)).slice(0, 5);
    const open = (unit: string, tab: EvidenceTab) => setEvidence(current => current?.unit === unit && current.tab === tab ? null : { unit, tab });
    return <div>
    <header className="pt-6 pb-5 md:pt-9 border-b border-navy/15">
      <div className="flex flex-wrap items-center gap-3"><p className="serif text-[13px] tracking-[0.16em] text-burgundy">UNIVERSITY ATLAS · {tr(R.year)}</p><span className="rounded border border-burgundy/30 px-2 py-0.5 text-[12px] font-medium text-burgundy">{tr("BETA \u00B7 \uC5F0\uAD6C\uC6A9")}</span></div>
      <h1 className="mt-2 text-[28px] md:text-[40px] font-bold text-navy leading-tight break-keep">{tr(kind ? tr("{0} \uACBD\uC7C1\uB825 \uC21C\uC704", selectedType.label) : "대한민국 대학 경쟁력 TOP 100")}</h1>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[14px] text-ink-soft"><span>{tr("\uD3C9\uAC00 ")}<b className="num text-navy">{tr(R.n)}</b>{tr("\uACF3")}</span><span><b className="num text-navy">{tr(M.indicators.length)}</b>{tr("\uAC1C \uC9C0\uD45C \u00B7 5\uAC1C \uC601\uC5ED")}</span><span>{tr("\uACF5\uC2DC \uAE30\uC900 {0}\uB144", R.year)}</span><Link to="/method" className="underline">{tr("\uD3C9\uAC00 \uBC29\uBC95")}</Link></div>
      <p className="mt-2 text-[13px] text-ink-muted">{tr("\uB2E4\uC12F \uAC1C\uC758 \uD3C9\uAC00\uCCB4\uACC4, \uC0C8\uB85C\uC6B4 \uB300\uD559 \uC21C\uC704. \uACF5\uC2DD \uC21C\uC704 \uD655\uC815 \uC804\uC758 \uC5F0\uAD6C\uC6A9 \uBAA8\uD615\uC785\uB2C8\uB2E4.")}</p>
    </header>
    <section id="ranking" className="py-5" aria-label={tr("ATLAS INDEX \uC21C\uC704")}>
      <div className="mb-4" role="group" aria-label={tr("\uB300\uD559 \uC720\uD615")}>
        <p className="mb-2 text-[14px] font-medium text-navy">{tr("\uB300\uD559 \uC720\uD615\uBCC4 \uBCF4\uAE30")}</p>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">{tr(UNIVERSITY_TYPES.map(type => {
            const count = R.univ.filter(u => !type.value || typeOf(u) === type.value).length;
            return <button key={type.key} type="button" aria-pressed={selectedType.key === type.key} onClick={() => selectType(type.key)} className={`rounded border px-3 py-2.5 text-[14px] text-left transition-colors ${selectedType.key === type.key ? "border-navy bg-navy text-white" : "border-ivory-line bg-white text-navy hover:border-navy/40"}`}>
            {tr(type.label)}<span className="num ml-2 text-[12px] opacity-75">{tr("{0}\uACF3", count)}</span>
          </button>;
        }))}</div>
        <p className="mt-2 text-[12px] text-ink-muted">{tr("\uACFC\uD559\uAE30\uC220 \uD2B9\uC131\uD654\u00B7\uBD84\uAD50\uB97C \uAD6C\uBD84\uD55C \uC720\uD615\uC785\uB2C8\uB2E4. \uC720\uD615\uC744 \uACE0\uB974\uBA74 \uD574\uB2F9 \uC720\uD615 \uC548\uC758 \uC21C\uC704\uB97C \uBCF4\uC5EC\uC8FC\uBA70 \uC810\uC218\uB294 \uC804\uCCB4 {0}\uACF3 \uAE30\uC900\uC73C\uB85C \uC720\uC9C0\uD569\uB2C8\uB2E4.", R.n)}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 max-w-xl"><Select label={tr("\uD3C9\uAC00\uBAA8\uD615")} value={model} onChange={v => { setModel(v); setEvidence(null); }} options={Object.keys(M.models).filter(k => k !== "consensus_size").map(k => [k, MODEL_KO[k]])}/>
        <label className="flex min-w-0 flex-col gap-1 text-[12px] text-ink-muted">{tr("\uB300\uD559 \uC774\uB984")}<input value={q} onChange={e => setQ(e.target.value)} placeholder={tr("\uC774\uB984\uC73C\uB85C \uAC70\uB974\uAE30")} className="h-9 min-w-0 rounded border border-ivory-line bg-white px-2 text-[14px] text-ink"/></label></div>
      <details className="mt-3 text-[14px] text-ink-soft"><summary className="inline-block py-1 text-navy">{tr("\uC124\uB9BD\u00B7\uC9C0\uC5ED \uD544\uD130")}</summary><div className="mt-2 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
        <Select label={tr("\uC124\uB9BD")} value={estab} onChange={setEstab} options={[["", "전체"], ["pub", "국공립"], ["priv", "사립"]]}/>
        <Select label={tr("\uC18C\uC7AC\uC9C0")} value={cap} onChange={setCap} options={[["", "전체"], ["수도권", "수도권"], ["비수도권", "비수도권"]]}/>
        <Select label={tr("\uC9C0\uC5ED")} value={region} onChange={setRegion} options={[["", "전체"], ...regions.map(r => [r, r] as [
                string,
                string
            ])]}/>
      </div></details>
      <div className="mt-3 flex flex-wrap justify-between gap-2 text-[12px] text-ink-muted"><p>{tr("{0} \u00B7 {1} \u00B7 {2} / {3}\uACF3 \uD45C\uC2DC", MODEL_KO[model], selectedType.label, Math.min(rows.length, limit), rows.length)}</p><p>{tr("\uC810\uC218\u00B7\uC601\uC5ED\u00B7\uBCC0\uD654\uB97C \uB204\uB974\uBA74 \uADFC\uAC70\uB97C \uBCFC \uC218 \uC788\uC2B5\uB2C8\uB2E4.")}</p></div>
      {tr((kind || estab || cap || region || q) && <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12px] text-ink-muted"><p>{tr(kind ? tr("\uC720\uD615 \uB0B4 \uC21C\uC704\uB294 {0} {1}\uACF3 \uAE30\uC900\uC785\uB2C8\uB2E4. \uCD94\uAC00 \uD544\uD130\uB85C \uAC78\uB7EC\uB3C4 \uC21C\uC704\uB294 \uC720\uC9C0\uB418\uBA70, \uC804\uB144 \uBCC0\uD654\uB294 \uC804\uCCB4 \uB300\uD559 \uC21C\uC704 \uAE30\uC900\uC785\uB2C8\uB2E4.", selectedType.label, typeRows.length) : "선택한 조건으로 전체 대학 순위를 걸러 보고 있습니다.")}</p><button className="shrink-0 py-1 text-navy underline" onClick={() => { selectType(""); setEstab(""); setCap(""); setRegion(""); setQ(""); }}>{tr("\uC870\uAC74 \uCD08\uAE30\uD654")}</button></div>)}
      <div className="mt-2 max-h-[620px] overflow-auto rounded border border-ivory-line" tabIndex={0} role="region" aria-label={tr("\uB300\uD559 \uC21C\uC704\uD45C \uC2A4\uD06C\uB864")}><table id="atlas-ranking-table" className="data atlas-ranking-table">
        <caption className="sr-only">{tr("ATLAS INDEX {0} \uACBD\uC7C1\uB825 \uC21C\uC704", selectedType.label)}</caption>
        <thead className="sticky top-0 z-10 bg-ivory"><tr><th className="w-14">{tr(kind ? "유형 내" : "순위")}</th><th>{tr("\uB300\uD559")}</th><th className="w-14 md:w-20">{tr("\uC810\uC218")}</th><th className="w-14 md:w-20">{tr("\uC804\uB144")}</th><th className="hidden md:table-cell w-[170px]">{tr("\uC601\uC5ED")}</th><th className="hidden lg:table-cell w-36">{tr("\uC720\uD615")}</th></tr></thead>
        <tbody>{tr(rows.slice(0, limit).map(({ u, r, s, typeRank }) => <Fragment key={u.unit}>
          <tr data-unit={u.unit}><td className="num font-bold text-navy">{tr(kind ? typeRank : r)}</td><td><div>{tr(u.eid ? <Link to={`/u/${u.eid}`} className="font-medium hover:underline">{tr(u.name)}</Link> : <b>{tr(u.name)}</b>)}</div><span className="block text-[12px] text-ink-muted">{tr(kind && <>{tr("\uC804\uCCB4 {0}\uC704 \u00B7 ", r)}</>)}{tr(u.region)} · {tr(u.estab)}</span>
            <button className="md:hidden mt-1 text-[12px] text-ink-soft underline" aria-label={tr("{0} \uC601\uC5ED \uADFC\uAC70", u.name)} aria-expanded={evidence?.unit === u.unit && evidence.tab === "domains"} onClick={() => open(u.unit, "domains")}>{tr("\uC601\uC5ED \uBCF4\uAE30")}</button></td>
            <td><button className="num py-2 font-medium text-navy underline decoration-navy/25" aria-label={tr("{0} \uC810\uC218 \uADFC\uAC70", u.name)} aria-expanded={evidence?.unit === u.unit && evidence.tab === "score"} onClick={() => open(u.unit, "score")}>{tr(s.toFixed(1))}</button></td>
            <td>{tr(model === "consensus" || model === "objective" ? <button className="py-2 text-[13px]" aria-label={tr("{0} \uC804\uB144 \uBCC0\uD654 \uADFC\uAC70", u.name)} aria-expanded={evidence?.unit === u.unit && evidence.tab === "change"} onClick={() => open(u.unit, "change")}><Change cur={u.rank} prev={u.prev_rank}/></button> : <span className="text-ink-muted">–</span>)}</td>
            <td className="hidden md:table-cell"><button className="py-2" aria-label={tr("{0} \uC601\uC5ED \uADFC\uAC70", u.name)} onClick={() => open(u.unit, "domains")}><DomainBars d={u.domains} compact/></button></td><td className="hidden lg:table-cell text-ink-soft">{tr(typeOf(u))}</td>
          </tr>
          {tr(evidence?.unit === u.unit && <tr><td colSpan={6}><AtlasEvidence u={u} model={M} selected={model} tab={evidence.tab} onTab={tab => setEvidence({ unit: u.unit, tab })} onClose={() => setEvidence(null)}/></td></tr>)}
        </Fragment>))}</tbody>
      </table>{tr(rows.length === 0 && <Empty>{tr("\uC870\uAC74\uC5D0 \uB9DE\uB294 \uB300\uD559\uC774 \uC5C6\uC2B5\uB2C8\uB2E4.")}</Empty>)}</div>
      {tr(rows.length > limit && <button className="mt-3 w-full rounded border border-ivory-line py-2.5 text-[14px] text-navy" onClick={() => setLimit(R.n)}>{tr("\uC804\uCCB4 {0}\uACF3 \uBCF4\uAE30", rows.length)}</button>)}
      <div className="mt-3 hidden md:block"><DomainLegend /></div><Notes><p>{tr(M.models[model].desc)}</p><p>{tr("\uD3C9\uD310\u00B7\uC218\uC0C1\uC740 \uC6D0\uC790\uB8CC\uAC00 \uC5C6\uC5B4 \uC81C\uC678\uD588\uC2B5\uB2C8\uB2E4. \uD575\uC2EC \uC9C0\uD45C\uAC00 \uC5C6\uAC70\uB098 \uC815\uC6D0\uB0B4 \uC7AC\uD559\uC0DD {0}\uBA85 \uBBF8\uB9CC\uC778 {1}\uACF3\uC758 \uC0AC\uC720\uC640 \uB300\uD559\uBCC4 \uB370\uC774\uD130 \uCDA9\uC871\uB960\uC740 \uD3C9\uAC00 \uBC29\uBC95\uC5D0\uC11C \uACF5\uAC1C\uD569\uB2C8\uB2E4.", M.min_students, M.n_excluded)}</p></Notes>
    </section>
    <Section id="year-momentum" title={tr("{0}\uB144 \uACBD\uC7C1\uB825\uC774 \uAC00\uC7A5 \uB9CE\uC774 \uC624\uB978 \uB300\uD559", R.year)} sub={tr("{0}\u2192{1}\uB144 \uACF5\uC2DC \u00B7 \uC591\uB144 \uC790\uB8CC {2}\uACF3 \u00B7 \uAE30\uC900\uC5F0\uB3C4 \uC810\uC218 \uBCC0\uD654", R.year - 1, R.year, growth.length)} right={<Link className="text-[14px] underline text-navy" to="/momentum">{tr("3\u00B75\u00B710\uB144 \uC0C1\uC2B9 \uC21C\uC704")}</Link>}>
      <ol className="grid gap-x-8 md:grid-cols-2">{tr(growth.slice(0, 6).map(({ u, delta }) => <li key={u.unit} className="flex items-center justify-between gap-3 border-b border-ivory-line py-3 text-[15px]"><span>{tr(u.eid ? <Link className="hover:underline" to={`/u/${u.eid}`}>{tr(u.name)}</Link> : u.name)}</span><span className="num shrink-0 font-bold text-navy">{tr(delta > 0 ? "+" : "")}{tr(delta.toFixed(2))}<span className="ml-1 text-[12px] font-normal">{tr("\uC810")}</span></span></li>))}</ol>
    </Section>
    <Section id="ranking-gap" title={tr("\uAE30\uC874 \uB300\uD559\uD3C9\uAC00\uC640 \uC21C\uC704\uAC00 \uD06C\uAC8C \uB2E4\uB978 \uB300\uD559")} right={<Link to="/gap" className="text-[14px] underline text-navy">{tr("\uC804\uCCB4 \uD3C9\uAC00 \uBE44\uAD50")}</Link>}>
      {tr(G && <Select label={tr("\uBA54\uC778 \uBE44\uAD50 \uD3C9\uAC00")} value={gapKey} onChange={setGapKey} options={Object.keys(G).map(k => [k, GAP_NAMES[k] ?? k])}/>)}
      {tr(gap && <><p className="mt-3 text-[13px] text-ink-soft">{tr("\uACF5\uD1B5 \uD55C\uAD6D \uB300\uD559 {0}\uACF3 \uC548\uC758 \uC21C\uC11C \u00B7 \uC591\uC218\uBA74 ATLAS\uAC00 \uB354 \uC55E \u00B7 Spearman {1}", gap.n, gap.spearman)}</p><div className="mt-3 grid gap-x-8 md:grid-cols-2">{tr(differences.map(p => <div key={p.unit} className="flex justify-between gap-3 border-b border-ivory-line py-3 text-[14px]"><span>{tr(by.get(p.unit)?.name)}<span className="block mt-1 text-[12px] text-ink-muted">{tr("\uAE30\uC874 {0}\uBC88\uC9F8 \u00B7 ATLAS {1}\uBC88\uC9F8", p.agency_order, p.atlas_order)}</span></span><b className={`num shrink-0 ${p.diff > 0 ? "text-navy" : "text-burgundy"}`}>{tr(p.diff > 0 ? "+" : "")}{tr(p.diff)}</b></div>))}</div><Notes><p>{tr("\uC21C\uC11C \uCC28\uC774\uB294 \uACE0\uD3C9\uAC00\u00B7\uC800\uD3C9\uAC00\uB098 \uD3C9\uD310 \uD6A8\uACFC\uC758 \uC99D\uAC70\uAC00 \uC544\uB2D9\uB2C8\uB2E4. \uB450 \uD3C9\uAC00\uC758 \uC9C0\uD45C\u00B7\uD45C\uBCF8\u00B7\uBC29\uBC95 \uCC28\uC774\uB97C \uD568\uAED8 \uC0B4\uD3B4\uBD10\uC57C \uD569\uB2C8\uB2E4.")}</p></Notes></>)}
    </Section>
    <Section id="weight-changes" title={tr("\uAC00\uC911\uCE58\uC5D0 \uB530\uB77C \uB300\uD559 \uC21C\uC704\uB294 \uC5BC\uB9C8\uB098 \uBC14\uB014\uAE4C")} sub={tr("\uAE30\uBCF8 \uBAA8\uD615 TOP 100 \uC911 \uB124 \uBAA8\uD615 \uC0AC\uC774 \uC21C\uC704 \uD3ED\uC774 \uD070 \uB300\uD559")} right={<Select label={tr("\uC21C\uC704 \uBCC0\uD654 \uBE44\uAD50\uBAA8\uD615")} value={compare} onChange={setCompare} options={models.filter(k => k !== "consensus").map(k => [k, MODEL_KO[k]])}/>}>
      <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">{tr(sensitive.map(({ u, min, max }) => <div key={u.unit}><div className="flex justify-between gap-3 text-[14px]"><b className="font-medium">{tr(u.name)}</b><span className="num shrink-0">{tr(u.rank)}{tr("\uC704 \u2192 ")}<b className="text-burgundy">{tr("{0}\uC704", u.model_ranks[compare])}</b></span></div>
        <svg className="mt-2 w-full h-6" viewBox="0 0 300 24" role="img" aria-label={tr("{0} \uB124 \uBAA8\uD615 \uCD5C\uACE0 {1}\uC704, \uCD5C\uC800 {2}\uC704, {3} {4}\uC704", u.name, min, max, MODEL_KO[compare], u.model_ranks[compare])}><line x1={5} x2={295} y1={12} y2={12} stroke="var(--grid)" strokeWidth={2}/><line x1={5 + 290 * (min - 1) / (R.n - 1)} x2={5 + 290 * (max - 1) / (R.n - 1)} y1={12} y2={12} stroke="var(--navy)" strokeWidth={5} strokeLinecap="round"/><circle cx={5 + 290 * (u.model_ranks[compare] - 1) / (R.n - 1)} cy={12} r={5} fill="var(--burgundy)"/></svg><p className="text-[12px] text-ink-muted">{tr("\uB124 \uBAA8\uD615 {0}\u2013{1}\uC704 \u00B7 \uC120 \uC804\uCCB4 \uBC94\uC704 1\u2013{2}\uC704", min, max, R.n)}</p></div>))}</div>
      <p className="mt-4 text-[13px]"><Link to="/stability" className="underline text-navy">{tr("\uAC00\uC911\uCE58 1\uB9CC \uBC88 \uD754\uB4E4\uAE30\uC758 \uC21C\uC704 \uBC94\uC704 \uBCF4\uAE30")}</Link></p>
    </Section>
    <Section id="my-ranking" title={tr("\uB098\uB9CC\uC758 \uB300\uD559\uD3C9\uAC00 \uC2DC\uBBAC\uB808\uC774\uD130")} sub={tr("\uAC00\uC911\uCE58\uB97C \uC6C0\uC9C1\uC5EC \uB0B4 \uAE30\uC900\uC758 TOP 10\uC744 \uD655\uC778\uD558\uC138\uC694")} right={<Link className="text-[14px] underline text-navy" to="/simulator">{tr("TOP 30 \uC804\uCCB4 \uB3C4\uAD6C")}</Link>}><Simulator embedded show={10}/></Section>
  </div>;
}
