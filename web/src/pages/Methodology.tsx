import { useTranslation, Link } from "../lib/i18n";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from "recharts";
import { Empty, Loading, Notes, PageHead, Section, Select, Tabs } from "../components/ui";
import { useData, useMany, type Corr, type Meta, type RankRow, type SearchRow } from "../lib/data";
import { countryName } from "../lib/format";
import { AGENCY_LABEL } from "../lib/labels";
const GROUP: Record<string, {
    ko: string;
    color: string;
}> = {
    research: { ko: "연구성과", color: "var(--s1)" },
    reputation: { ko: "평판조사", color: "var(--s2)" },
    education: { ko: "교육 여건·성과", color: "var(--s3)" },
    faculty: { ko: "교수 수상", color: "var(--s4)" },
    employability: { ko: "졸업생 취업", color: "var(--s5)" },
    international: { ko: "국제화", color: "var(--s6)" },
    industry: { ko: "산학협력", color: "var(--s7)" },
    size: { ko: "규모 보정", color: "var(--s8)" },
    sustainability: { ko: "지속가능성", color: "#8B8579" },
};
const SHOWN = ["arwu", "the", "cwur", "joongang", "hankyung"];
function Weights({ meta }: {
    meta: Meta;
}) {
    const { tr } = useTranslation();
    const rows = SHOWN.map((k) => ({ k, a: meta.methodology[k] })).filter((x) => x.a?.weights);
    return (<>
      <div className="space-y-5">
        {tr(rows.map(({ k, a }) => {
            const g: Record<string, number> = {};
            for (const it of a.weights!.items)
                g[it.group] = (g[it.group] ?? 0) + it.w;
            const parts = Object.entries(g).sort((x, y) => y[1] - x[1]);
            return (<figure key={k}>
              <figcaption className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
                <span className="font-bold text-navy text-[14px]">{tr(a.name_ko)}</span>
                <span className="text-[11px] text-ink-muted">{tr(a.weights!.editions)}</span>
              </figcaption>
              <div className="flex h-8 w-full gap-[2px]" role="img" aria-label={tr("{0} \uAC00\uC911\uCE58: {1}", a.name_ko, parts.map(([gk, w]) => tr("{0} {1}%", GROUP[gk]?.ko, w)).map(item => tr(item)).join(", "))}>
                {tr(parts.map(([gk, w]) => (<div key={gk} className="h-full first:rounded-l last:rounded-r flex items-center justify-center text-[11px] text-white overflow-hidden" style={{ width: `${w}%`, background: GROUP[gk]?.color }} title={tr(tr("{0} {1}%", GROUP[gk]?.ko, Math.round(w * 10) / 10))}>{tr(w >= 8 ? tr("{0}%", Math.round(w)) : "")}</div>)))}
              </div>
              <details className="mt-1 text-[12px]"><summary className="text-ink-muted">{tr("\uFF0B \uC9C0\uD45C {0}\uAC1C", a.weights!.items.length)}</summary>
                <table className="data mt-1 max-w-xl"><tbody>{tr(a.weights!.items.map((it) => (<tr key={it.key}><td><span className="inline-block h-2 w-2 rounded-sm mr-1.5" style={{ background: GROUP[it.group]?.color }}/>{tr(it.ko)}</td><td className="text-ink-muted text-[11px]">{tr(it.key)}</td><td className="num text-right">{tr(Math.round(it.w * 10) / 10)}%</td></tr>)))}</tbody></table>
                {tr(a.weights_note && <p className="text-ink-muted mt-1">{tr(a.weights_note)}</p>)}
                {tr(a.methodology_url && <a className="underline text-navy" href={a.methodology_url}>{tr("\uACF5\uC2DD \uBC29\uBC95\uB860")}</a>)}
              </details>
            </figure>);
        }))}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink-soft">
        {tr(Object.entries(GROUP).map(([k, g]) => <li key={k} className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: g.color }}/>{tr(g.ko)}</li>))}
      </ul>
      <div className="mt-6 border-t border-ivory-line pt-4">
        <p className="font-bold text-navy text-[14px]">{tr(meta.methodology.leiden.name_ko)}</p>
        <p className="mt-1 text-[14px] text-ink-soft max-w-2xl">{tr(meta.methodology.leiden.weights_note)}</p>
      </div>
      <Notes>
        <p>{tr("\uAC00\uC911\uCE58\uB294 \uD3C9\uAC00\uAE30\uAD00\uC774 \uACF5\uC2DD \uBC29\uBC95\uB860 \uD398\uC774\uC9C0\uC5D0 \uBC1D\uD78C \uAC12\uC744 \uC62E\uACBC\uACE0, \uC9C0\uD45C\uB97C \uC131\uACA9\uBCC4\uB85C \uBB36\uC740 \uAC83\uC740 \uC774 \uC11C\uBE44\uC2A4\uC758 \uBD84\uB958\uB2E4. \uAC01 \uAE30\uAD00\uC758 \uC9C0\uD45C\uB97C \uAC19\uC740 \uAE30\uC900\uC73C\uB85C \uB2E4\uC2DC \uD3C9\uAC00\uD558\uC9C0 \uC54A\uB294\uB2E4.")}</p>
        <p>{tr("ARWU \uD559\uBB38\uBCC4 \uC21C\uC704(GRAS)\uB294 \uD559\uBB38\uB9C8\uB2E4 \uAC00\uC911\uCE58\uAC00 \uB2EC\uB77C \uD55C \uB9C9\uB300\uB85C \uADF8\uB9AC\uC9C0 \uC54A\uC558\uB2E4.")}</p>
      </Notes>
    </>);
}
function Timeline({ meta }: {
    meta: Meta;
}) {
    const { tr } = useTranslation();
    const items = Object.entries(meta.methodology)
        .filter(([k]) => ["arwu", "cwur", "leiden", "the", "joongang", "hankyung"].includes(k))
        .flatMap(([k, a]) => a.changes.map((c) => ({ ...c, ag: k, name: a.name_ko }))).sort((a, b) => a.edition - b.edition);
    return (<ol className="relative border-l-2 border-ivory-line ml-2">
      {tr(items.map((c, i) => (<li key={i} className="ml-4 pb-4">
          <span className={`absolute -left-[6px] mt-1.5 h-2.5 w-2.5 rounded-full ${c.break ? "bg-gold" : "bg-ivory-line"}`}/>
          <p className="text-[13px]"><b className="num text-navy">{tr(c.edition)}</b> <span className="text-ink-muted">{tr(c.name)}</span>{tr(c.break && <span className="ml-1 text-[11px] text-gold">{tr("\uC2DC\uACC4\uC5F4 \uB2E8\uC808")}</span>)}</p>
          <p className="text-[14px]">{tr(c.ko)}</p>
        </li>)))}
    </ol>);
}
function SameUniv({ meta }: {
    meta: Meta;
}) {
    const { tr } = useTranslation();
    const { data: corr } = useData<Corr[]>("analysis/rank_correlation.json");
    const { data: search } = useData<SearchRow[]>("search.json");
    const [ed, setEd] = useState<string | null>(null);
    const [pair, setPair] = useState("arwu|the");
    const names = useMemo(() => new Map((search ?? []).map((s) => [s[0], s])), [search]);
    if (!corr || !search)
        return <Loading />;
    const pairs = [...new Set(corr.map((x) => x.pair.map(item => tr(item)).join("|")))];
    const pk = pairs.includes(pair) ? pair : pairs[0];
    const cs = corr.filter((x) => x.pair.map(item => tr(item)).join("|") === pk);
    if (!cs.length)
        return <Empty>{tr("\uBE44\uAD50\uD560 \uACF5\uD1B5 \uD45C\uBCF8\uC774 \uC5C6\uB2E4.")}</Empty>;
    const c = cs.find((x) => String(x.edition) === ed) ?? cs.at(-1)!;
    const [A1, A2] = c.pair.map((x) => AGENCY_LABEL[x]);
    const pts = c.pts.map(([id, a, b]) => ({ id, a, b, kr: names.get(id)?.[3] === "KR", name: names.get(id)?.[1] ?? names.get(id)?.[2] ?? id, iso: names.get(id)?.[3] ?? null }));
    const gaps = [...pts].sort((x, y) => Math.abs(Math.log(y.b / y.a)) - Math.abs(Math.log(x.b / x.a))).slice(0, 10);
    return (<>
      <div className="flex flex-wrap items-end gap-3 mb-3">
        <Select label={tr("\uBE44\uAD50")} value={pk} onChange={(v) => { setPair(v); setEd(null); }} options={pairs.map((k) => [k, k.split("|").map((x) => AGENCY_LABEL[x]).map(item => tr(item)).join(" · ")] as [
            string,
            string
        ])}/>
        <Select label={tr("\uD310")} value={String(c.edition)} onChange={setEd} options={[...cs].reverse().map((x) => [String(x.edition), tr("{0}\uB144\uD310", x.edition)])}/>
        <p className="text-[15px]">{tr("\uC2A4\uD53C\uC5B4\uB9CC \uC21C\uC704 \uC0C1\uAD00 ")}<b className="num text-navy text-[22px]">{tr(c.rho)}</b> <span className="text-[12px] text-ink-muted">{tr("\uACF5\uD1B5 {0}\uAC1C \uB300\uD559", c.n)}</span></p>
      </div>
      <div className="h-[360px]"><ResponsiveContainer>
        <ScatterChart margin={{ top: 10, right: 16, bottom: 18, left: 4 }}>
          <CartesianGrid stroke="var(--grid)"/>
          <XAxis type="number" dataKey="a" name={tr(A1)} reversed scale="log" domain={[1, "auto"]} allowDataOverflow tick={{ fontSize: 11, fill: "var(--ink-muted)" }} label={tr({ value: tr("{0} \uC21C\uC704", A1), position: "insideBottom", offset: -10, fontSize: 12, fill: "var(--ink-soft)" })}/>
          <YAxis type="number" dataKey="b" name={tr(A2)} reversed scale="log" domain={[1, "auto"]} allowDataOverflow tick={{ fontSize: 11, fill: "var(--ink-muted)" }} width={44} label={tr({ value: tr("{0} \uC21C\uC704", A2), angle: -90, position: "insideLeft", fontSize: 12, fill: "var(--ink-soft)" })}/>
          <ZAxis range={[46, 46]}/>
          <Tooltip cursor={false} content={({ payload }) => payload?.[0] ? (<div className="rounded border border-ivory-line bg-white px-2 py-1 text-[12px] shadow-sm"><b>{tr((payload[0].payload as {
                name: string;
            }).name)}</b><br />{tr(A1)} {tr((payload[0].payload as {
                a: number;
            }).a)}{tr("\uC704 \u00B7 ")}{tr(A2)} {tr((payload[0].payload as {
                b: number;
            }).b)}{tr("\uC704")}</div>) : null}/>
          <Scatter data={pts.filter((p) => !p.kr)} fill="var(--s1)" fillOpacity={0.7}/>
          <Scatter data={pts.filter((p) => p.kr)} fill="var(--burgundy)"/>
        </ScatterChart>
      </ResponsiveContainer></div>
      <p className="text-[12px] text-ink-soft"><span className="inline-block h-2.5 w-2.5 rounded-full mr-1 align-middle" style={{ background: "var(--s1)" }}/>{tr("\uB300\uD559 ")}<span className="inline-block h-2.5 w-2.5 rounded-full ml-3 mr-1 align-middle" style={{ background: "var(--burgundy)" }}/>{tr("\uD55C\uAD6D \uB300\uD559 \u00B7 \uC624\uB978\uCABD \uC704\uB85C \uAC08\uC218\uB85D \uB450 \uD3C9\uAC00 \uBAA8\uB450 \uB192\uB2E4")}</p>
      <h3 className="mt-6 font-bold text-navy text-[15px]">{tr("\uB450 \uD3C9\uAC00\uC758 \uC21C\uC704 \uCC28\uC774\uAC00 \uD070 \uB300\uD559")}</h3>
      <div className="scroll-x"><table className="data mt-2 min-w-[480px]">
        <thead><tr><th>{tr("\uB300\uD559")}</th><th>{tr("\uB098\uB77C")}</th><th className="text-right">{tr(A1)}</th><th className="text-right">{tr(A2)}</th></tr></thead>
        <tbody>{tr(gaps.map((p) => <tr key={p.id}><td><Link className="hover:underline" to={`/u/${p.id}`}>{tr(p.name)}</Link></td><td>{tr(countryName(meta, p.iso))}</td><td className="num text-right">{tr(p.a)}</td><td className="num text-right">{tr(p.b)}</td></tr>))}</tbody>
      </table></div>
      <Notes>
        <p>{tr("\uAC19\uC740 \uD310 \uC5F0\uB3C4\uC5D0 \uB450 \uD3C9\uAC00 \uBAA8\uB450\uC5D0\uC11C \uAC1C\uBCC4 \uC21C\uC704(\uAD6C\uAC04\uC774 \uC544\uB2CC \uC21C\uC704)\uB97C \uBC1B\uC740 \uB300\uD559\uB9CC \uC4F4\uB2E4. \uAD6C\uAC04 \uC21C\uC704\uB294 \uC21C\uC11C\uB97C \uC815\uD560 \uC218 \uC5C6\uC5B4 \uBE90\uB2E4. \uB450 \uCD95 \uBAA8\uB450 \uB85C\uADF8 \uB208\uAE08.")}</p>
        <p>{tr("\uCC28\uC774\uB294 \uB450 \uC21C\uC704\uC758 \uBE44(\uB85C\uADF8)\uB85C \uC815\uB82C\uD588\uB2E4. \uC5B4\uB290 \uD3C9\uAC00\uAC00 \uB9DE\uB294\uC9C0\uB97C \uB73B\uD558\uC9C0 \uC54A\uB294\uB2E4. \uB450 \uD3C9\uAC00\uB294 \uC9C0\uD45C\uC640 \uAC00\uC911\uCE58\uAC00 \uB2E4\uB974\uB2E4.")}</p>
      </Notes>
    </>);
}
function KoreaTable({ meta }: {
    meta: Meta;
}) {
    const { tr } = useTranslation();
    const AGS = ["joongang", "hankyung", "arwu", "the", "cwur"].filter((a) => meta.agency_editions[a]?.length);
    const eds = AGS.map((a) => meta.agency_editions[a].at(-1)!);
    const { data: tabs } = useMany<RankRow[]>(AGS.map((a, i) => `rankings/${a}/${eds[i]}.json`));
    const { data: search } = useData<SearchRow[]>("search.json");
    if (tabs.length < AGS.length || tabs.some((t) => !t) || !search)
        return <Loading />;
    const names = new Map(search.map((s) => [s[0], s]));
    const maps = (tabs as RankRow[][]).map((t) => new Map(t.map((r) => [r.id, r])));
    const ids = [...new Set([...(tabs[0] as RankRow[]), ...((tabs[1] as RankRow[]) ?? [])].map((r) => r.id))];
    ids.sort((x, y) => ((maps[0].get(x)?.lo ?? 999) - (maps[0].get(y)?.lo ?? 999)) || ((maps[1]?.get(x)?.lo ?? 999) - (maps[1]?.get(y)?.lo ?? 999)));
    return (<>
      <div className="scroll-x"><table className="data min-w-[640px]">
        <thead><tr><th>{tr("\uB300\uD559")}</th>{tr(AGS.map((a, i) => <th key={a} className="text-right whitespace-nowrap">{tr(AGENCY_LABEL[a])} {tr(eds[i])}</th>))}</tr></thead>
        <tbody>{tr(ids.slice(0, 40).map((id) => (<tr key={id}><td className="whitespace-nowrap"><Link className="hover:underline" to={`/u/${id}`}>{tr(names.get(id)?.[1] ?? id)}</Link></td>
            {tr(maps.map((m, i) => <td key={i} className="num text-right">{tr(m.get(id)?.r ?? "–")}</td>))}</tr>)))}</tbody>
      </table></div>
      <Notes>
        <p>{tr("\uC911\uC559\uC77C\uBCF4\uB294 \uC885\uD569\uD3C9\uAC00 \uC0C1\uC704 30\uC704\uB9CC, \uD55C\uACBD\uC740 \uC0C1\uC704 114\uC704\uB9CC \uACF5\uAC1C\uD55C\uB2E4. KAIST\u00B7POSTECH \uB4F1\uC740 \uC911\uC559\uC77C\uBCF4 \uC885\uD569\uD3C9\uAC00 \uB300\uC0C1\uC774 \uC544\uB2C8\uB2E4. '\u2013'\uB294 \uADF8 \uD3C9\uAC00\uC758 \uACF5\uAC1C \uC21C\uC704\uC5D0 \uC5C6\uB2E4\uB294 \uB73B\uC774\uB2E4.")}</p>
        <p>{tr("\uAD6D\uB0B4 \uD3C9\uAC00\uB294 \uAD6D\uB0B4 \uB300\uD559\uB07C\uB9AC\uC758 \uC21C\uC704, \uAD6D\uC81C \uD3C9\uAC00\uB294 \uC138\uACC4 \uC21C\uC704\uB77C \uC22B\uC790\uB97C \uC9C1\uC811 \uBE44\uAD50\uD558\uC9C0 \uC54A\uB294\uB2E4. \uC21C\uC11C\uAC00 \uC5BC\uB9C8\uB098 \uAC19\uC740\uC9C0\uB9CC \uBCF8\uB2E4.")}</p>
      </Notes>
    </>);
}
function BreakEffect({ meta }: {
    meta: Meta;
}) {
    const { tr } = useTranslation();
    const brks = meta.methodology.cwur.changes.filter((c) => c.break).map((c) => c.edition);
    const [ed, setEd] = useState(String(brks.at(-1)));
    const { data: tabs } = useMany<RankRow[]>([`rankings/cwur/${Number(ed) - 1}.json`, `rankings/cwur/${ed}.json`]);
    const { data: search } = useData<SearchRow[]>("search.json");
    if (!tabs[0] || !tabs[1] || !search)
        return <Loading />;
    const names = new Map(search.map((s) => [s[0], s]));
    const prev = new Map(tabs[0].filter((r) => r.lo && r.hi === r.lo).map((r) => [r.id, r.lo!]));
    const moves = tabs[1].filter((r) => r.lo && r.hi === r.lo && prev.has(r.id) && prev.get(r.id)! <= 500)
        .map((r) => ({ id: r.id, a: prev.get(r.id)!, b: r.lo!, d: prev.get(r.id)! - r.lo! })).sort((x, y) => Math.abs(y.d) - Math.abs(x.d)).slice(0, 12);
    return (<>
      <Select label={tr("CWUR \uBC29\uBC95\uB860\uC774 \uBC14\uB010 \uD310")} value={ed} onChange={setEd} options={brks.map((b) => [String(b), `${b - 1} → ${b}`])}/>
      <p className="mt-2 text-[13px] text-ink-soft">{tr(meta.methodology.cwur.changes.find((c) => String(c.edition) === ed)?.ko)}</p>
      <div className="scroll-x"><table className="data mt-3 min-w-[480px]">
        <thead><tr><th>{tr("\uB300\uD559")}</th><th>{tr("\uB098\uB77C")}</th><th className="text-right">{tr(Number(ed) - 1)}</th><th className="text-right">{tr(ed)}</th><th className="text-right">{tr("\uCC28\uC774")}</th></tr></thead>
        <tbody>{tr(moves.map((m) => <tr key={m.id}><td><Link className="hover:underline" to={`/u/${m.id}`}>{tr(names.get(m.id)?.[1] ?? names.get(m.id)?.[2])}</Link></td><td>{tr(countryName(meta, names.get(m.id)?.[3] ?? null))}</td>
          <td className="num text-right">{tr(m.a)}</td><td className="num text-right">{tr(m.b)}</td><td className={`num text-right ${m.d > 0 ? "text-navy" : "text-burgundy"}`}>{tr(m.d > 0 ? tr("\u25B2{0}", m.d) : tr("\u25BC{0}", -m.d))}</td></tr>))}</tbody>
      </table></div>
      <Notes><p>{tr("\uBC29\uBC95\uB860\uC774 \uBC14\uB010 \uD574\uC758 \uD070 \uBCC0\uB3D9\uC774 \uB300\uD559\uC758 \uC2E4\uC81C \uBCC0\uD654 \uB54C\uBB38\uC778\uC9C0, \uD3C9\uAC00 \uBC29\uBC95 \uBCC0\uACBD \uB54C\uBB38\uC778\uC9C0\uB294 \uC774 \uC790\uB8CC\uB9CC\uC73C\uB85C \uAC00\uB97C \uC218 \uC5C6\uB2E4. \uC9C1\uC804 \uD310 500\uC704 \uC548\uC774\uC5C8\uB358 \uB300\uD559\uB9CC \uBE44\uAD50\uD588\uB2E4.")}</p></Notes>
    </>);
}
export default function Methodology() {
    const { tr } = useTranslation();
    const [sp, setSp] = useSearchParams();
    const tab = sp.get("tab") ?? "weights";
    const { data: meta } = useData<Meta>("meta.json");
    return (<div>
      <PageHead kicker="METHODOLOGY" title={tr("\uD3C9\uAC00\uC758 \uD574\uBD80")}>{tr("\uD3C9\uAC00\uAE30\uAD00\uB9C8\uB2E4 \uBB34\uC5C7\uC744 \uC5BC\uB9C8\uB098 \uC7AC\uB294\uC9C0\uAC00 \uB2E4\uB974\uACE0, \uADF8\uB798\uC11C \uAC19\uC740 \uB300\uD559\uC758 \uC21C\uC704\uB3C4 \uB2EC\uB77C\uC9C4\uB2E4.")}</PageHead>
      <div className="mt-4"><Tabs value={tab} onChange={(t) => setSp({ tab: t }, { replace: true })} items={[["weights", "지표와 가중치"], ["compare", "같은 대학, 다른 평가"], ["changes", "방법론 변경의 역사"]]}/></div>
      {tr(!meta ? <Loading /> : tab === "weights" ? (<Section title={tr("\uD3C9\uAC00\uAE30\uAD00\uBCC4 \uC9C0\uD45C \uAC00\uC911\uCE58")}><Weights meta={meta}/></Section>) : tab === "compare" ? (<>
          <Section title={tr("\uD3C9\uAC00\uAE30\uAD00 \uC0AC\uC774\uC758 \uC21C\uC704 \uC0C1\uAD00")}><SameUniv meta={meta}/></Section>
          <Section title={tr("\uD55C\uAD6D \uB300\uD559, \uAD6D\uB0B4 \uD3C9\uAC00\uC640 \uAD6D\uC81C \uD3C9\uAC00")}><KoreaTable meta={meta}/></Section>
        </>) : (<>
          <Section title={tr("\uBC29\uBC95\uB860 \uBCC0\uACBD \uC5F0\uD45C")}><Timeline meta={meta}/></Section>
          <Section title={tr("\uBC29\uBC95\uB860\uC774 \uBC14\uB010 \uD574\uC5D0 \uC21C\uC704\uAC00 \uD06C\uAC8C \uC6C0\uC9C1\uC778 \uB300\uD559 (CWUR)")}><BreakEffect meta={meta}/></Section>
        </>))}
    </div>);
}
