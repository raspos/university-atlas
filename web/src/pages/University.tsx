import { useTranslation, type Translator, Link } from "../lib/i18n";
import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import KrChart from "../components/KrChart";
import AtlasDNA from "../components/AtlasDNA";
import RankChart, { type RankSeries } from "../components/RankChart";
import { CompareButton, Empty, Loading, Notes, Section, Tabs } from "../components/ui";
import { useData, type Meta, type RankItem, type Univ } from "../lib/data";
import { countryName, fmtInt, fmtPct } from "../lib/format";
import { AG_COLOR, INTL_AGS, KR_AGS, AGENCY_FULL, AGENCY_SOURCE_URL, FIELD_KO, GRAS_CAT_KO, KR_DEFAULT, KR_METRIC } from "../lib/labels";
export function agencyBreaks(meta: Meta, ags: string[], tr: Translator) {
    return ags.flatMap((ag) => meta.methodology[ag]?.changes.filter((c) => c.break).map((c) => ({ ed: c.edition, label: tr("{0} \uBC29\uBC95 \uBCC0\uACBD", AGENCY_LABEL_SHORT[ag]) })) ?? []);
}
const AGENCY_LABEL_SHORT: Record<string, string> = { arwu: "ARWU", cwur: "CWUR", the: "THE", joongang: "중앙", hankyung: "한경" };
function Latest({ label, item, sub, href, had }: {
    label: string;
    item?: RankItem;
    sub?: string;
    href?: string;
    had?: number;
}) {
    const { tr } = useTranslation();
    return (<div className="border-t-2 border-navy pt-2">
      <p className="text-[12px] text-ink-muted">{tr(label)}</p>
      {tr(item ? (<>
          <p className="num text-[26px] font-bold text-navy leading-tight">{tr(item.r)}<span className="text-[14px] font-normal">{tr("\uC704")}</span></p>
          <p className="text-[12px] text-ink-soft">{tr(item.ed)}{tr("\uB144\uD310")}{tr(sub ? tr(" \u00B7 {0}", sub) : "")}{tr(href && <> · <a className="underline" href={href}>{tr("\uC6D0\uBB38")}</a></>)}</p>
        </>) : <p className="text-[14px] text-ink-muted py-2">{tr(had ? tr("\uCD5C\uC2E0 \uD310 \uC21C\uC704\uAD8C \uBC16 (\uB9C8\uC9C0\uB9C9 \uC218\uB85D {0}\uB144\uD310)", had) : "수록 기록 없음")}</p>)}
    </div>);
}
export default function University() {
    const { tr } = useTranslation();
    const { id } = useParams();
    const { data: u, loading, error } = useData<Univ>(id ? `univ/${id}.json` : null);
    const { data: meta } = useData<Meta>("meta.json");
    const [view, setView] = useState<"chart" | "table">("chart");
    const [gTab, setGTab] = useState<"gras" | "leiden">("gras");
    const series = useMemo<RankSeries[]>(() => {
        if (!u)
            return [];
        return INTL_AGS.filter((ag) => u.rankings[ag]?.length).map((ag) => ({
            key: ag, label: AGENCY_FULL[ag], color: AG_COLOR[ag], points: u.rankings[ag].map((p) => ({ ed: p.ed, lo: p.lo, hi: p.hi, r: p.r })),
        }));
    }, [u]);
    const gras = useMemo(() => {
        if (!u?.rankings.arwu_gras || !meta)
            return null;
        const bySub: Record<string, RankItem[]> = {};
        for (const g of u.rankings.arwu_gras)
            (bySub[g.sub!] ??= []).push(g);
        const eds = [...new Set(u.rankings.arwu_gras.map((g) => g.ed))].sort();
        const subs = Object.keys(bySub).sort((a, b) => {
            const la = bySub[a].find((x) => x.ed === eds.at(-1))?.lo ?? 9999, lb = bySub[b].find((x) => x.ed === eds.at(-1))?.lo ?? 9999;
            return la - lb;
        });
        return { bySub, eds, subs };
    }, [u, meta]);
    if (loading)
        return <Loading />;
    if (error || !u || !meta)
        return <Empty>{tr("\uB300\uD559\uC744 \uCC3E\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4. ")}<Link className="underline" to="/universities">{tr("\uB300\uD559 \uB3C4\uAC10")}</Link></Empty>;
    const p = u.profile;
    const latest = (ag: string) => u.rankings[ag]?.at(-1);
    const latestEd = (ag: string) => meta.agency_editions[ag]?.at(-1);
    const lat = (ag: string) => { const l = latest(ag); return l && l.ed === latestEd(ag) ? l : undefined; };
    const lAll = u.leiden["All sciences|frac"];
    const lPeriods = lAll ? Object.keys(lAll) : [];
    const kr = u.kr ?? {};
    const krKeys = KR_DEFAULT.filter((k) => kr[k] && Object.keys(kr[k]).length);
    const krYears = meta.kr_years;
    // 타임라인(검증 가능한 항목만)
    const timeline: {
        y: number;
        t: string;
        src: string;
    }[] = [];
    if (p.founded)
        timeline.push({ y: p.founded, t: "\uC124\uB9BD \uC5F0\uB3C4", src: "ROR" });
    if (p.kr?.names) {
        const ys = Object.keys(p.kr.names).sort();
        timeline.push({ y: Number(ys[0]), t: tr("\uB300\uD559\uC54C\uB9AC\uBBF8 \uACF5\uC2DC \uC2DC\uC791 \u00B7 {0}", p.kr.names[ys[0]]), src: "대학알리미" });
        for (let i = 1; i < ys.length; i++) {
            if (p.kr.names[ys[i]] !== p.kr.names[ys[i - 1]])
                timeline.push({ y: Number(ys[i]), t: tr("\uACF5\uC2DC \uAD50\uBA85 \uBCC0\uACBD: {0} \u2192 {1}", p.kr.names[ys[i - 1]], p.kr.names[ys[i]]), src: "대학알리미" });
        }
    }
    const firsts = [...INTL_AGS, ...KR_AGS].map((ag) => ({ ag, f: u.rankings[ag]?.[0] })).filter((x) => x.f);
    for (const { ag, f } of firsts)
        timeline.push({ y: f!.ed, t: tr("{0} \uCCAB \uC218\uB85D ({1}\uC704)", AGENCY_FULL[ag], f!.r), src: AGENCY_FULL[ag] });
    for (const ag of [...INTL_AGS, ...KR_AGS]) {
        const best = [...(u.rankings[ag] ?? [])].filter((x) => x.lo && x.hi === x.lo).sort((a, b) => a.lo! - b.lo! || a.ed - b.ed)[0];
        if (best)
            timeline.push({ y: best.ed, t: tr("{0} \uCD5C\uACE0 \uC21C\uC704 {1}\uC704", AGENCY_FULL[ag], best.r), src: AGENCY_FULL[ag] });
    }
    for (const r of p.rel ?? [])
        if (r.type === "predecessor" || r.type === "successor")
            timeline.push({ y: 0, t: `${r.type === "predecessor" ? "전신" : "후신"}: ${r.label}`, src: "ROR" });
    timeline.sort((a, b) => (a.y || 9999) - (b.y || 9999));
    return (<div>
      <header className="pt-8 pb-6 border-b border-ivory-line">
        <p className="text-[12px] text-ink-muted">{tr(countryName(meta, p.country))}{tr(p.city ? tr(" \u00B7 {0}", p.city) : "")}{tr(p.kr?.region && p.country === "KR" ? tr(" \u00B7 {0}", p.kr.region) : "")}</p>
        <h1 className="mt-1 text-[28px] md:text-[36px] font-bold text-navy leading-tight">{tr(p.ko ?? p.en)}</h1>
        {tr(p.ko && p.en && <p className="serif text-[16px] text-ink-soft">{tr(p.en)}</p>)}
        <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-[13px]">
          {tr(p.founded && <div><dt className="inline text-ink-muted">{tr("\uC124\uB9BD ")}</dt><dd className="inline num">{tr("{0}\uB144", p.founded)}</dd></div>)}
          {tr(p.kr && <div><dt className="inline text-ink-muted">{tr("\uC720\uD615 ")}</dt><dd className="inline">{tr([p.kr.estab, p.kr.kind, p.kr.campus !== "본교" ? p.kr.campus : null].filter(Boolean).map(item => tr(item)).join(" · "))}</dd></div>)}
          {tr(p.kr?.status && p.kr.status !== "기존" && <div><dt className="inline text-ink-muted">{tr("\uC0C1\uD0DC ")}</dt><dd className="inline text-burgundy">{tr(p.kr.status)}</dd></div>)}
          {tr(p.website && <div><a className="underline text-navy" href={p.website} rel="noopener">{tr("\uACF5\uC2DD \uD648\uD398\uC774\uC9C0")}</a></div>)}
        </dl>
        <div className="mt-4 flex gap-2">
          <CompareButton id={p.id}/>
          <button className="h-9 px-3 rounded border border-ivory-line text-[13px] text-navy" onClick={() => navigator.clipboard?.writeText(location.href)}>{tr("\uB9C1\uD06C \uBCF5\uC0AC")}</button>
        </div>
      </header>

      {tr(p.country === "KR" && <AtlasDNA eid={p.id}/>)}

      <Section title={tr("\uAE30\uC874 \uB300\uD559\uD3C9\uAC00 \uACB0\uACFC")}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          {tr([...INTL_AGS, ...(p.country === "KR" ? KR_AGS : [])].filter((ag) => meta.agency_editions[ag]?.length).map((ag) => (<Latest key={ag} label={tr(AGENCY_FULL[ag])} item={lat(ag)} had={latest(ag)?.ed} href={AGENCY_SOURCE_URL[ag](latestEd(ag)!)}/>)))}
          <div className="border-t-2 border-navy pt-2">
            <p className="text-[12px] text-ink-muted">{tr("ARWU \uD559\uBB38\uBCC4 {0}", gras ? tr("{0}\uB144\uD310", gras.eds.at(-1)) : "")}</p>
            {tr(gras ? <>
              <p className="num text-[26px] font-bold text-navy leading-tight">{tr(gras.subs.filter((s) => gras.bySub[s].some((x) => x.ed === gras.eds.at(-1))).length)}<span className="text-[14px] font-normal">{tr("\uAC1C \uD559\uBB38")}</span></p>
              <p className="text-[12px] text-ink-soft">{tr("\uC21C\uC704\uC5D0 \uB4E0 \uD559\uBB38 \uC218")}</p>
            </> : <p className="text-[14px] text-ink-muted py-2">{tr("\uC21C\uC704\uC5D0 \uB4E0 \uD559\uBB38 \uC5C6\uC74C")}</p>)}
          </div>
          <div className="border-t-2 border-navy pt-2">
            <p className="text-[12px] text-ink-muted">{tr("\uB77C\uC774\uB374 \uB7AD\uD0B9 2026")}</p>
            {tr(lAll ? <>
              <p className="num text-[26px] font-bold text-navy leading-tight">{tr(fmtPct(lAll[lPeriods.at(-1)!].PPt10))}</p>
              <p className="text-[12px] text-ink-soft">{tr("\uD53C\uC778\uC6A9 \uC0C1\uC704 10% \uB17C\uBB38 \uBE44\uC728 \u00B7 {0}", lPeriods.at(-1))}</p>
            </> : <p className="text-[14px] text-ink-muted py-2">{tr("\uC218\uB85D \uC548 \uB428")}</p>)}
          </div>
        </div>
        <Notes><p>{tr("\uD3C9\uAC00\uAE30\uAD00 \uACB0\uACFC\uB294 \uAE30\uAD00\uB9C8\uB2E4 \uB530\uB85C \uC801\uACE0, \uC11C\uB85C \uD569\uCE58\uC9C0 \uC54A\uB294\uB2E4. '\uC218\uB85D \uAE30\uB85D \uC5C6\uC74C'\uC740 \uC774 \uC11C\uBE44\uC2A4\uAC00 \uADF8 \uD3C9\uAC00\uC5D0\uC11C \uC774 \uB300\uD559\uC744 \uCC3E\uC9C0 \uBABB\uD588\uB2E4\uB294 \uB73B\uC774\uB2E4. \uB300\uD559 \uC2DD\uBCC4\uC774 \uD655\uC815\uB418\uC9C0 \uC54A\uC544 \uB2E4\uB978 \uC774\uB984\uC73C\uB85C \uB530\uB85C \uC2E4\uB838\uC744 \uC218\uB3C4 \uC788\uB2E4.")}</p></Notes>
      </Section>

      {tr(series.length > 0 && (<Section title={tr("\uC21C\uC704\uC758 \uC5ED\uC0AC")} right={<Tabs value={view} onChange={setView} items={[["chart", "그래프"], ["table", "표"]]}/>}>
          {tr(view === "chart" ? (<>
              <RankChart title={tr("{0} \uC21C\uC704 \uC774\uB825", p.ko ?? p.en)} series={series} breaks={agencyBreaks(meta, series.map((s) => s.key), tr)} xMin={2003} xMax={meta.years.max}/>
              <div className="mt-2 flex flex-wrap gap-4 text-[12px] text-ink-soft">
                {tr(series.map((s) => <span key={s.key} className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: s.color }}/>{tr(s.label)}</span>))}
                <span className="inline-flex items-center gap-1.5"><span className="h-3 w-1.5 rounded bg-ink-muted/50"/>{tr("\uAD6C\uAC04\uC73C\uB85C \uBC1C\uD45C\uB41C \uC21C\uC704")}</span>
              </div>
            </>) : (<div className="scroll-x"><table className="data">
              <thead><tr><th>{tr("\uD310")}</th>{tr(series.map((s) => <th key={s.key} className="text-right">{tr(s.label)}</th>))}</tr></thead>
              <tbody>{tr([...new Set(series.flatMap((s) => s.points.map((x) => x.ed)))].sort((a, b) => b - a).map((ed) => (<tr key={ed}><td className="num">{tr(ed)}</td>{tr(series.map((s) => <td key={s.key} className="num text-right">{tr(s.points.find((x) => x.ed === ed)?.r ?? "–")}</td>))}</tr>)))}</tbody>
            </table></div>))}
          <Notes>
            <p>{tr("\uC138\uB85C\uCD95\uC740 \uB85C\uADF8 \uB208\uAE08\uC774\uACE0 \uC704\uB85C \uAC08\uC218\uB85D \uC21C\uC704\uAC00 \uB192\uB2E4. \uAD6C\uAC04\uC73C\uB85C \uBC1C\uD45C\uB41C \uC21C\uC704(\uC608: 101-150)\uB294 \uBC94\uC704 \uB9C9\uB300\uB85C \uADF8\uB838\uB2E4.")}</p>
            <p>{tr("\uC55E\uB4A4 \uD310 \uBAA8\uB450 \uAC1C\uBCC4 \uC21C\uC704\uC77C \uB54C\uB9CC \uC120\uC73C\uB85C \uC787\uB294\uB2E4. \uBE60\uC9C4 \uD310\uACFC \uC21C\uC704\uAD8C \uBC16\uC740 \uC787\uC9C0 \uC54A\uB294\uB2E4. \uC810\uC120 \uC138\uB85C\uC904\uC740 \uD3C9\uAC00 \uBC29\uBC95\uC774 \uBC14\uB010 \uD310\uC774\uB2E4.")}</p>
          </Notes>
        </Section>))}

      {tr((gras || Object.keys(u.leiden).length > 1) && (<Section title={tr("\uD559\uBB38\uBCC4 \uACBD\uC7C1\uB825")} right={<Tabs value={gTab} onChange={setGTab} items={[["gras", "ARWU 학문별"], ["leiden", "라이덴 분야별"]]}/>}>
          {tr(gTab === "gras" && gras ? (<div className="scroll-x">
              <table className="data min-w-[560px]">
                <thead><tr><th>{tr("\uD559\uBB38")}</th>{tr(gras.eds.map((e) => <th key={e} className="text-center num">{tr(String(e).slice(2))}</th>))}</tr></thead>
                <tbody>
                  {tr(gras.subs.map((s) => (<tr key={s}>
                      <td className="whitespace-nowrap"><span className="text-[11px] text-ink-muted mr-1">{tr(GRAS_CAT_KO[meta.gras_subjects[s]?.cat] ?? "")}</span>{tr(meta.gras_subjects[s]?.en)}</td>
                      {tr(gras.eds.map((e) => {
                        const x = gras.bySub[s].find((g) => g.ed === e);
                        const lo = x?.lo ?? null;
                        const bg = lo == null ? "transparent" : lo <= 10 ? "#1B2A4A" : lo <= 50 ? "#33456B" : lo <= 100 ? "#5D739E" : lo <= 200 ? "#8B9BBB" : lo <= 300 ? "#B9C3D7" : "#E3E7EF";
                        return <td key={e} className="text-center num text-[12px] p-0.5"><span className="block rounded py-1" style={{ background: bg, color: lo != null && lo <= 100 ? "#fff" : "var(--ink)" }} title={tr(x ? tr("{0}\uB144\uD310 {1}\uC704", e, x.r) : tr("{0}\uB144\uD310 \uC21C\uC704 \uC5C6\uC74C", e))}>{tr(x?.r ?? "")}</span></td>;
                    }))}
                    </tr>)))}
                </tbody>
              </table>
              {tr(lat("arwu") && <p className="mt-2 text-[12px] text-ink-soft">{tr("\uCC38\uACE0: \uAC19\uC740 \uD574 ARWU \uC885\uD569 {0}\uC704", lat("arwu")!.r)}</p>)}
            </div>) : gTab === "leiden" ? (<div className="scroll-x">
              <table className="data">
                <thead><tr><th>{tr("\uBD84\uC57C({0})", lPeriods.at(-1))}</th><th className="text-right">{tr("\uB17C\uBB38 \uC218")}</th><th className="text-right">{tr("\uC0C1\uC704 10% \uB17C\uBB38 \uC218")}</th><th className="text-right">{tr("\uC0C1\uC704 10% \uBE44\uC728")}</th><th className="text-right">{tr("95% \uC548\uC815 \uAD6C\uAC04")}</th></tr></thead>
                <tbody>{tr(meta.leiden.fields.map((f) => {
                    const s = u.leiden[`${f}|frac`];
                    const v = s?.[lPeriods.at(-1) ?? ""];
                    return v ? <tr key={f}><td>{tr(FIELD_KO[f])}</td><td className="num text-right">{tr(fmtInt(v.P))}</td><td className="num text-right">{tr(fmtInt(v.Pt10))}</td><td className="num text-right font-medium">{tr(fmtPct(v.PPt10))}</td><td className="num text-right text-ink-muted">{tr(fmtPct(v.PPt10lb))}–{tr(fmtPct(v.PPt10ub))}</td></tr> : null;
                }))}</tbody>
              </table>
            </div>) : <Empty>{tr("ARWU \uD559\uBB38\uBCC4 \uC21C\uC704\uC5D0 \uB4E0 \uD559\uBB38\uC774 \uC5C6\uB2E4.")}</Empty>)}
          <Notes>
            <p>{tr("ARWU \uD559\uBB38\uBCC4 \uC21C\uC704(GRAS)\uC640 \uB77C\uC774\uB374 \uBD84\uC57C\uB294 \uBD84\uB958\uAC00 \uB2E4\uB974\uB2E4. \uC11C\uB85C \uD569\uCE58\uC9C0 \uC54A\uB294\uB2E4.")}</p>
            <p>{tr("\uB77C\uC774\uB374 \uAC12\uC740 \uBD84\uC218 \uACC4\uC0B0. \uC548\uC815 \uAD6C\uAC04\uC774 \uB113\uC73C\uBA74 \uB300\uD559 \uAC04 \uCC28\uC774\uB97C \uD06C\uAC8C \uC77D\uC9C0 \uC54A\uB294 \uAC83\uC774 \uC88B\uB2E4.")}</p>
          </Notes>
        </Section>))}

      {tr(krKeys.length > 0 && (<Section title={tr("\uAD50\uC721\u00B7\uC5F0\uAD6C\u00B7\uC7AC\uC815 (\uB300\uD559\uC54C\uB9AC\uBBF8)")} sub={tr("4\uB144\uC81C \uB300\uD559 \uACF5\uC2DC. \uC5F0\uB3C4\uB294 \uACF5\uC2DC\uC5F0\uB3C4")}>
          <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {tr(krKeys.map((k) => (<KrChart key={k} metric={k} years={krYears} breaks={meta.kr_breaks[k] ?? []} lines={[{ key: k, label: p.ko ?? "", color: "var(--navy)", values: kr[k] }]}/>)))}
          </div>
          <Notes>
            <p>{tr("\uAE08\uC561\uC740 \uC6D0 \uB2E8\uC704\uB85C \uB9DE\uCDC4\uB2E4(2019\u00B72020\uB144 \uC774\uC804 \uD30C\uC77C\uC758 \uCC9C\uC6D0 \uB2E8\uC704\uB97C \uC6D0\uC73C\uB85C \uD658\uC0B0). \uBD84\uBAA8\uAC00 0\uC778 \uBE44\uC728\uACFC \uACF5\uC2DC\uB418\uC9C0 \uC54A\uC740 \uD574\uB294 \uBE44\uC6CC \uB454\uB2E4.")}</p>
            <p>{tr("\uC810\uC120\uC740 \uB300\uD559\uC54C\uB9AC\uBBF8\uAC00 \uC9C0\uD45C \uC0B0\uC815 \uBC29\uC2DD\uC744 \uBC14\uAFBC \uD574\uB2E4. \uADF8 \uC55E\uB4A4\uB97C \uBC14\uB85C \uBE44\uAD50\uD558\uC9C0 \uC54A\uB294\uB2E4.")}</p>
            <p>{tr("\uCD9C\uCC98: ")}<a className="underline" href="https://www.academyinfo.go.kr/main/main0830/main0830.do">{tr("\uB300\uD559\uC54C\uB9AC\uBBF8 \uACF5\uC2DC\uB370\uC774\uD130 \uCD94\uC774")}</a>{tr(" (\uACF5\uACF5\uB204\uB9AC \uC81C1\uC720\uD615). \uD559\uAD50\uCF54\uB4DC ")}{tr((p.kr?.codes ?? []).map(item => tr(item)).join(", "))}</p>
            {tr(Object.keys(KR_METRIC).filter((k) => kr[k] && !krKeys.includes(k)).length > 0 && <p>{tr("\uADF8 \uBC16\uC758 \uC9C0\uD45C: {0}", Object.keys(KR_METRIC).filter((k) => kr[k] && !krKeys.includes(k)).map((k) => KR_METRIC[k].ko).map(item => tr(item)).join(", "))}</p>)}
          </Notes>
        </Section>))}

      {tr(timeline.length > 0 && (<Section title={tr("\uB300\uD559\uC758 \uC5ED\uC0AC")}>
          <ol className="relative border-l-2 border-ivory-line ml-2">
            {tr(timeline.map((t, i) => (<li key={i} className="ml-4 pb-3">
                <span className="absolute -left-[5px] mt-1.5 h-2 w-2 rounded-full bg-gold"/>
                <span className="num text-[13px] font-bold text-navy mr-2">{tr(t.y || "")}</span>
                <span className="text-[14px]">{tr(t.t)}</span>
                <span className="ml-2 text-[11px] text-ink-muted">{tr(t.src)}</span>
              </li>)))}
          </ol>
        </Section>))}

      <Notes label={tr("\uC2DD\uBCC4 \uC815\uBCF4")}>
        {tr(p.ror && <p>ROR: <a className="underline" href={`https://ror.org/${p.ror}`}>{tr(p.ror)}</a></p>)}
        {tr(p.wikidata && <p>Wikidata: <a className="underline" href={`https://www.wikidata.org/wiki/${p.wikidata}`}>{tr(p.wikidata)}</a></p>)}
        {tr(p.kowiki && <p>{tr("\uD55C\uAD6D\uC5B4 \uC704\uD0A4\uBC31\uACFC: ")}<a className="underline" href={`https://ko.wikipedia.org/wiki/${encodeURIComponent(p.kowiki)}`}>{tr(p.kowiki)}</a></p>)}
        {tr(Object.entries(p.src_names).map(([s, n]) => <p key={s}>{tr("{0} \uD45C\uAE30: {1}", ({ arwu: "ARWU", cwur: "CWUR", leiden: "라이덴", academyinfo: "대학알리미" } as Record<string, string>)[s], n.map(item => tr(item)).join(" / "))}</p>))}
        {tr(p.unlinked && <p>{tr("\uACF5\uD1B5 \uC2DD\uBCC4\uC790(ROR)\uC640 \uC5F0\uACB0\uB418\uC9C0 \uC54A\uC740 \uAE30\uAD00\uC774\uB2E4. \uB2E4\uB978 \uD3C9\uAC00\uC758 \uAC19\uC740 \uB300\uD559\uACFC \uD569\uCCD0\uC9C0\uC9C0 \uC54A\uC558\uC744 \uC218 \uC788\uB2E4.")}</p>)}
      </Notes>
    </div>);
}
