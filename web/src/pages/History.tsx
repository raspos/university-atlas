import { useTranslation, Link } from "../lib/i18n";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import RankChart from "../components/RankChart";
import WorldMap from "../components/WorldMap";
import { Empty, Legend, Loading, Notes, PageHead, Section, Select, Tabs } from "../components/ui";
import { useData, useMany, type CountryCounts, type KrAgg, type Meta, type RankRow, type Univ } from "../lib/data";
import { countryName, fmtKr, krScaled } from "../lib/format";
import { AGENCY_FULL, COUNTRY_COLOR, KR_METRIC, OTHER_COLOR, SERIES } from "../lib/labels";
import { agencyBreaks } from "./University";
type Tab = "power" | "asia" | "korea" | "numbers";
const ASIA = ["CN", "JP", "KR", "HK", "TW", "SG"];
const ASIA_COLOR: Record<string, string> = { CN: "var(--s8)", JP: "var(--s4)", KR: "var(--s7)", HK: "var(--s2)", TW: "var(--s5)", SG: "var(--s3)" };
const POWER = ["US", "CN", "GB", "DE", "JP", "KR", "FR", "AU"];
function CountLines({ cc, ag, n, countries, colors, meta, title }: {
    cc: CountryCounts;
    ag: string;
    n: number;
    countries: string[];
    colors: Record<string, string>;
    meta: Meta;
    title: string;
}) {
    const { tr } = useTranslation();
    const eds = Object.keys(cc.agencies[ag]).map(Number).sort((a, b) => a - b).filter((e) => cc.agencies[ag][String(e)].by_n[String(n)]);
    const data = eds.map((e) => {
        const d = cc.agencies[ag][String(e)].by_n[String(n)];
        const str = Object.values(d.straddle).reduce((a, b) => a + b, 0);
        // 구간이 기준선에 걸친 판은 대학 수를 정할 수 없어 점을 비운다(선이 끊긴다)
        return { ed: e, ...Object.fromEntries(countries.map((c) => [c, str ? null : d.in[c] ?? 0])), _str: str };
    });
    const brk = meta.methodology[ag]?.changes.filter((c) => c.break).map((c) => c.edition) ?? [];
    if (!data.length)
        return <Empty>{tr("{0}\uB294 {1}\uC704\uAE4C\uC9C0 \uBC1C\uD45C\uD55C \uD310\uC774 \uC5C6\uB2E4.", AGENCY_FULL[ag], n)}</Empty>;
    return (<figure aria-label={tr(title)}>
      <div className="h-[300px]"><ResponsiveContainer>
        <LineChart data={data} margin={{ top: 10, right: 16, bottom: 0, left: -10 }}>
          <CartesianGrid vertical={false} stroke="var(--grid)"/>
          <XAxis dataKey="ed" tick={{ fontSize: 11, fill: "var(--ink-muted)" }} tickLine={false} axisLine={false}/>
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--ink-muted)" }} tickLine={false} axisLine={false} width={40}/>
          <Tooltip formatter={(v, k) => tr([v == null ? "집계 불가" : tr("{0}\uACF3", v), tr(countryName(meta, String(k)))])} labelFormatter={(e) => tr("{0}\uB144\uD310", e)} itemSorter={(i) => -((i.value as number) ?? 0)}/>
          {tr(brk.map((b) => <ReferenceLine key={b} x={b} stroke="var(--gold)" strokeDasharray="3 3"/>))}
          {tr(countries.map((c) => <Line key={c} dataKey={c} stroke={colors[c] ?? OTHER_COLOR} strokeWidth={c === "KR" ? 3 : 2} dot={{ r: 2 }} isAnimationActive={false}/>))}
        </LineChart>
      </ResponsiveContainer></div>
      <div className="mt-2"><Legend items={countries.map((c) => ({ label: tr(countryName(meta, c)), color: colors[c] ?? OTHER_COLOR }))}/></div>
      {tr(data.some((d) => d._str) && <p className="mt-1 text-[11px] text-ink-muted">{tr("\uBC1C\uD45C \uAD6C\uAC04\uC774 {0}\uC704\uC5D0 \uAC78\uCE5C \uD310\uC740 {1}\uC704 \uC548 \uB300\uD559 \uC218\uB97C \uC815\uD560 \uC218 \uC5C6\uC5B4 \uBE44\uC6E0\uB2E4: {2}", n, n, data.filter((d) => d._str).map((d) => tr("{0}\uB144", d.ed)).map(item => tr(item)).join(", "))}</p>)}
      {tr(brk.length > 0 && <p className="text-[11px] text-gold">{tr("\u2506 \uC810\uC120: \uD3C9\uAC00 \uBC29\uBC95\uC774 \uBC14\uB010 \uD310")}</p>)}
    </figure>);
}
function Power({ meta, cc }: {
    meta: Meta;
    cc: CountryCounts;
}) {
    const { tr } = useTranslation();
    const [ag, setAg] = useState("arwu");
    const [n, setN] = useState(100);
    const eds = meta.agency_editions[ag];
    const [ed, setEd] = useState(eds.at(-1)!);
    const [play, setPlay] = useState(false);
    useEffect(() => { setEd(meta.agency_editions[ag].at(-1)!); }, [ag, meta]);
    useEffect(() => {
        if (!play)
            return;
        const t = setInterval(() => setEd((e) => {
            const i = eds.indexOf(e);
            if (i >= eds.length - 1) {
                setPlay(false);
                return e;
            }
            return eds[i + 1];
        }), 900);
        return () => clearInterval(t);
    }, [play, eds]);
    const mapN = cc.agencies[ag][String(ed)]?.by_n[String(n)];
    const L = cc.leiden_pt10;
    const lData = L.periods.map((p) => ({ p: p.slice(-4), ...Object.fromEntries(POWER.map((c) => [c, +(100 * (L.data[p].by_country[c] ?? 0) / L.data[p].total_Pt10).toFixed(1)])) }));
    return (<>
      <Section title={tr("\uC138\uACC4 \uC0C1\uC704\uAD8C \uB300\uD559\uC740 \uC5B4\uB290 \uB098\uB77C\uC5D0 \uC788\uB098")} right={<div className="flex gap-2 items-end">
          <Select label={tr("\uD3C9\uAC00")} value={ag} onChange={setAg} options={[["arwu", "ARWU"], ["the", "THE"], ["cwur", "CWUR"]].filter(([k]) => meta.agency_editions[k]?.length) as [
                string,
                string
            ][]}/>
          <Select label={tr("\uAE30\uC900")} value={String(n)} onChange={(v) => setN(Number(v))} options={cc.thresholds.map((t) => [String(t), tr("{0}\uC704 \uC548", t)])}/>
        </div>}>
        <CountLines cc={cc} ag={ag} n={n} countries={POWER} colors={COUNTRY_COLOR} meta={meta} title={tr("{0} {1}\uC704 \uC548 \uB098\uB77C\uBCC4 \uB300\uD559 \uC218", AGENCY_FULL[ag], n)}/>
        <Notes>
          <p>{tr("\uD3C9\uAC00\uAE30\uAD00\uB9C8\uB2E4 \uB530\uB85C \uC13C\uB2E4. \uC21C\uC704 \uC0C1\uD55C\uC774 \uAE30\uC900 \uC774\uD558\uC778 \uB300\uD559\uB9CC '{0}\uC704 \uC548'\uC73C\uB85C \uBCF8\uB2E4(\uAD6C\uAC04 101-150\uC740 150\uC704 \uC548\uC5D0\uB9CC \uB4E0\uB2E4).", n)}</p>
          <p>{tr("ARWU\uB294 2017\uB144\uD310\uBD80\uD130 800\uACF3, 2018\uB144\uD310\uBD80\uD130 1,000\uACF3\uC744 \uBC1C\uD45C\uD55C\uB2E4. CWUR\uC740 2014\uB144\uD310\uBD80\uD130 1,000\uACF3, 2019\uB144\uD310\uBD80\uD130 2,000\uACF3. THE\uB294 2011\uB144\uD310 200\uACF3\uC5D0\uC11C 2026\uB144\uD310 3,000\uACF3 \uB118\uAC8C \uB298\uC5C8\uB2E4. THE \uD310 \uC5F0\uB3C4\uB294 \uBC1C\uD45C \uB2E4\uC74C \uD574\uB2E4.")}</p>
        </Notes>
      </Section>
      <Section title={tr("\uC138\uACC4 \uC9C0\uB3C4")} right={<div className="flex gap-2 items-end">
          <Select label={tr("\uD310")} value={String(ed)} onChange={(v) => { setPlay(false); setEd(Number(v)); }} options={[...eds].reverse().map((e) => [String(e), tr("{0}\uB144\uD310", e)])}/>
          <button className="h-9 px-3 rounded border border-navy text-[13px] text-navy" onClick={() => {
                if (!play && ed === eds.at(-1))
                    setEd(eds[0]);
                setPlay(!play);
            }} aria-pressed={play}>{tr(play ? "멈춤" : "▶ 연도 재생")}</button>
        </div>}>
        <p className="mb-2 text-[14px] text-ink-soft"><b className="num text-navy">{tr(ed)}</b>{tr("\uB144\uD310 ")}{tr(AGENCY_FULL[ag])} {tr(n)}{tr("\uC704 \uC548 \uB300\uD559 \uC218")}</p>
        {tr(mapN && Object.keys(mapN.straddle).length === 0 ? <WorldMap values={mapN.in} meta={meta} unit="곳"/> : <Empty>{tr(mapN ? tr("\uC774 \uD310\uC740 \uBC1C\uD45C \uAD6C\uAC04\uC774 {0}\uC704\uC5D0 \uAC78\uCCD0 {1}\uC704 \uC548 \uB300\uD559 \uC218\uB97C \uC815\uD560 \uC218 \uC5C6\uB2E4.", n, n) : tr("\uC774 \uD310\uC740 {0}\uC704\uAE4C\uC9C0 \uBC1C\uD45C\uD558\uC9C0 \uC54A\uC558\uB2E4.", n))}</Empty>)}
        {tr(mapN && Object.keys(mapN.straddle).length === 0 && (<details className="mt-3 text-[13px]"><summary className="text-ink-muted">{tr("\uFF0B \uD45C\uB85C \uBCF4\uAE30")}</summary>
            <table className="data mt-2 max-w-md"><tbody>{tr(Object.entries(mapN.in).sort((a, b) => b[1] - a[1]).map(([c, v]) => <tr key={c}><td>{tr(countryName(meta, c))}</td><td className="num text-right">{tr(v)}</td></tr>))}</tbody></table>
          </details>))}
      </Section>
      <Section title={tr("\uD53C\uC778\uC6A9 \uC0C1\uC704 10% \uB17C\uBB38\uC758 \uB098\uB77C\uBCC4 \uBE44\uC911 (\uB77C\uC774\uB374)")} sub={tr("\uB77C\uC774\uB374 \uB7AD\uD0B9 2026 \uC218\uB85D \uB300\uD559 \uD569\uACC4 \uC911 \uBE44\uC911, \uBD84\uC218 \uACC4\uC0B0")}>
        <div className="h-[280px]"><ResponsiveContainer>
          <LineChart data={lData} margin={{ top: 10, right: 16, bottom: 0, left: -10 }}>
            <CartesianGrid vertical={false} stroke="var(--grid)"/>
            <XAxis dataKey="p" tick={{ fontSize: 11, fill: "var(--ink-muted)" }} tickLine={false} axisLine={false}/>
            <YAxis tickFormatter={(v) => tr("{0}%", v)} tick={{ fontSize: 11, fill: "var(--ink-muted)" }} tickLine={false} axisLine={false} width={40}/>
            <Tooltip formatter={(v: number, k: string) => tr([`${v}%`, tr(countryName(meta, k))])} labelFormatter={(l) => tr("{0}\u2013{1} \uB17C\uBB38", Number(l) - 3, l)} itemSorter={(i) => -(i.value as number)}/>
            {tr(POWER.map((c) => <Line key={c} dataKey={c} stroke={COUNTRY_COLOR[c]} strokeWidth={c === "KR" ? 3 : 2} dot={false} isAnimationActive={false}/>))}
          </LineChart>
        </ResponsiveContainer></div>
        <div className="mt-2"><Legend items={POWER.map((c) => ({ label: tr(countryName(meta, c)), color: COUNTRY_COLOR[c] }))}/></div>
        <Notes><p>{tr("\uB77C\uC774\uB374 \uB7AD\uD0B9\uC740 \uC21C\uC704\uAC00 \uC544\uB2C8\uB77C \uC9C0\uD45C\uAC12\uC774\uB2E4. \uC5EC\uAE30 \uBE44\uC911\uC740 \uB77C\uC774\uB374\uC774 \uC218\uB85D\uD55C {0}\uAC1C \uB300\uD559\uC758 \uD569\uACC4\uB97C \uBD84\uBAA8\uB85C \uD55C\uB2E4. \uC138\uACC4 \uC804\uCCB4 \uB17C\uBB38 \uC911 \uBE44\uC911\uC774 \uC544\uB2C8\uB2E4. \uAC00\uB85C\uCD95\uC740 4\uB144 \uB17C\uBB38 \uAE30\uAC04\uC758 \uB05D \uD574.", L.data[L.periods.at(-1)!].n_univ.toLocaleString())}</p></Notes>
      </Section>
    </>);
}
function useFlagships(meta: Meta, countries: string[], per = 2) {
    const ed = meta.agency_editions.arwu.at(-1);
    const { data: table } = useData<RankRow[]>(`rankings/arwu/${ed}.json`);
    const { data: search } = useData<[
        string,
        string | null,
        string | null,
        string | null
    ][]>("search.json");
    return useMemo(() => {
        if (!table || !search)
            return [];
        const iso = new Map(search.map((s) => [s[0], s[3]]));
        const out: string[] = [];
        for (const c of countries)
            out.push(...table.filter((r) => iso.get(r.id) === c).slice(0, per).map((r) => r.id));
        return out;
    }, [table, search, countries, per]);
}
function EntryExit({ meta, countries, n }: {
    meta: Meta;
    countries: string[];
    n: number;
}) {
    const { tr } = useTranslation();
    const eds = meta.agency_editions.arwu;
    const [a, setA] = useState(String(eds.find((e) => e >= 2012) ?? eds[0]));
    const [b, setB] = useState(String(eds.at(-1)));
    const { data: tabs } = useMany<RankRow[]>([`rankings/arwu/${a}.json`, `rankings/arwu/${b}.json`]);
    const { data: search } = useData<[
        string,
        string | null,
        string | null,
        string | null
    ][]>("search.json");
    if (!tabs[0] || !tabs[1] || !search)
        return <Loading />;
    const iso = new Map(search.map((s) => [s[0], s]));
    const inTop = (t: RankRow[]) => new Set(t.filter((r) => (r.hi ?? r.lo ?? 1e9) <= n).map((r) => r.id));
    const A = inTop(tabs[0]), B = inTop(tabs[1]);
    return (<div>
      <div className="flex gap-2 items-end mb-3">
        <Select label={tr("\uBE44\uAD50 \uC2DC\uC791")} value={a} onChange={setA} options={eds.map((e) => [String(e), tr("{0}\uB144\uD310", e)])}/>
        <Select label={tr("\uBE44\uAD50 \uB05D")} value={b} onChange={setB} options={eds.map((e) => [String(e), tr("{0}\uB144\uD310", e)])}/>
      </div>
      <div className="scroll-x"><table className="data min-w-[560px]">
        <thead><tr><th>{tr("\uB098\uB77C")}</th><th className="text-right">{tr(a)}</th><th className="text-right">{tr(b)}</th><th>{tr("\uC0C8\uB85C \uB4E0 \uB300\uD559")}</th><th>{tr("\uBE60\uC9C4 \uB300\uD559")}</th></tr></thead>
        <tbody>{tr(countries.map((c) => {
            const ins = [...B].filter((i) => !A.has(i) && iso.get(i)?.[3] === c), outs = [...A].filter((i) => !B.has(i) && iso.get(i)?.[3] === c);
            const nm = (i: string) => iso.get(i)?.[1] ?? iso.get(i)?.[2] ?? i;
            return <tr key={c}><td className="whitespace-nowrap">{tr(countryName(meta, c))}</td>
            <td className="num text-right">{tr([...A].filter((i) => iso.get(i)?.[3] === c).length)}</td>
            <td className="num text-right">{tr([...B].filter((i) => iso.get(i)?.[3] === c).length)}</td>
            <td className="text-[12px]">{tr(ins.length ? <>{tr(ins.length)}{tr("\uACF3 ")}<span className="text-ink-muted">{tr(ins.slice(0, 4).map(nm).map(item => tr(item)).join(", "))}{tr(ins.length > 4 ? " …" : "")}</span></> : "–")}</td>
            <td className="text-[12px]">{tr(outs.length ? <>{tr(outs.length)}{tr("\uACF3 ")}<span className="text-ink-muted">{tr(outs.slice(0, 4).map(nm).map(item => tr(item)).join(", "))}{tr(outs.length > 4 ? " …" : "")}</span></> : "–")}</td></tr>;
        }))}</tbody>
      </table></div>
      <p className="mt-1 text-[11px] text-ink-muted">{tr("ARWU {0}\uC704 \uC548(\uAD6C\uAC04 \uC0C1\uD55C \uAE30\uC900). \uB300\uD559 \uC2DD\uBCC4\uC774 \uD655\uC815\uB418\uC9C0 \uC54A\uC740 \uAE30\uAD00\uC740 \uBCC4\uAC1C \uB300\uD559\uC73C\uB85C \uC140 \uC218 \uC788\uB2E4.", n)}</p>
    </div>);
}
function Asia({ meta, cc }: {
    meta: Meta;
    cc: CountryCounts;
}) {
    const { tr } = useTranslation();
    const [n, setN] = useState(200);
    const ids = useFlagships(meta, ASIA, 2);
    const { data: us } = useMany<Univ>(ids.map((i) => `univ/${i}.json`));
    const list = us.filter(Boolean) as Univ[];
    return (<>
      <Section title={tr("\uC544\uC2DC\uC544 6\uAC1C \uB098\uB77C\uC758 \uC0C1\uC704\uAD8C \uB300\uD559 \uC218 (ARWU)")} right={<Select label={tr("\uAE30\uC900")} value={String(n)} onChange={(v) => setN(Number(v))} options={[["100", "100위 안"], ["200", "200위 안"], ["500", "500위 안"]]}/>}>
        <CountLines cc={cc} ag="arwu" n={n} countries={ASIA} colors={ASIA_COLOR} meta={meta} title={tr("ARWU {0}\uC704 \uC548 \uC544\uC2DC\uC544 \uB300\uD559 \uC218", n)}/>
      </Section>
      <Section title={tr("\uB098\uB77C\uBCC4 \uB300\uD45C \uB300\uD559\uC758 \uC21C\uC704 (ARWU)")} sub={tr("{0}\uB144\uD310 \uAE30\uC900 \uB098\uB77C\uBCC4 \uC0C1\uC704 2\uACF3", meta.agency_editions.arwu.at(-1))}>
        {tr(list.length ? <>
          <RankChart title={tr("\uC544\uC2DC\uC544 \uC8FC\uC694 \uB300\uD559 ARWU \uC21C\uC704")} breaks={agencyBreaks(meta, ["arwu"], tr)} xMin={2003} xMax={meta.years.max} height={340} series={list.map((u) => ({ key: u.profile.id, label: u.profile.ko ?? u.profile.en ?? "", color: ASIA_COLOR[u.profile.country ?? ""] ?? OTHER_COLOR,
                dash: list.filter((x) => x.profile.country === u.profile.country).indexOf(u) === 1,
                points: (u.rankings.arwu ?? []).map((p) => ({ ed: p.ed, lo: p.lo, hi: p.hi, r: p.r })) }))}/>
          <div className="mt-2"><Legend items={list.map((u, i) => ({ label: u.profile.ko ?? u.profile.en ?? "", color: ASIA_COLOR[u.profile.country ?? ""] ?? OTHER_COLOR, dash: list.slice(0, i).some((x) => x.profile.country === u.profile.country) }))}/></div>
        </> : <Loading />)}
      </Section>
      <Section title={tr("\uC0C8\uB85C \uB4E0 \uB300\uD559, \uBE60\uC9C4 \uB300\uD559 (ARWU 500\uC704 \uC548)")}>
        <EntryExit meta={meta} countries={ASIA} n={500}/>
      </Section>
    </>);
}
function Korea({ meta }: {
    meta: Meta;
}) {
    const { tr } = useTranslation();
    const [ag, setAg] = useState("arwu");
    const ed = meta.agency_editions[ag].at(-1);
    const { data: table } = useData<RankRow[]>(`rankings/${ag}/${ed}.json`);
    const { data: search } = useData<[
        string,
        string | null,
        string | null,
        string | null
    ][]>("search.json");
    const ids = useMemo(() => {
        if (!table || !search)
            return [];
        const iso = new Map(search.map((s) => [s[0], s[3]]));
        return table.filter((r) => iso.get(r.id) === "KR").map((r) => r.id);
    }, [table, search]);
    const { data: us } = useMany<Univ>(ids.map((i) => `univ/${i}.json`));
    const list = us.filter(Boolean) as Univ[];
    const [pick, setPick] = useState<string[] | null>(null);
    const chosen = pick ?? list.slice(0, 5).map((u) => u.profile.id);
    const groups = useMemo(() => {
        const eds = meta.agency_editions[ag];
        return eds.map((e) => {
            const row: Record<string, number> = { ed: e, 수도권: 0, 비수도권: 0, 국공립: 0, 사립: 0 };
            for (const u of list) {
                const x = u.rankings[ag]?.find((r) => r.ed === e);
                if (!x || (x.hi ?? x.lo ?? 1e9) > 500)
                    continue;
                if (u.profile.kr?.capital)
                    row[u.profile.kr.capital] = (row[u.profile.kr.capital] ?? 0) + 1;
                if (u.profile.kr?.estab)
                    row[u.profile.kr.estab] = (row[u.profile.kr.estab] ?? 0) + 1;
            }
            return row;
        });
    }, [list, meta, ag]);
    return (<>
      <Section title={tr("\uD55C\uAD6D \uB300\uD559\uC758 \uC21C\uC704 \uBCC0\uD654")} right={<Select label={tr("\uD3C9\uAC00")} value={ag} onChange={(v) => { setAg(v); setPick(null); }} options={[["arwu", "ARWU"], ["the", "THE"], ["cwur", "CWUR"]].filter(([k]) => meta.agency_editions[k]?.length) as [
                string,
                string
            ][]}/>}>
        <div className="flex flex-wrap gap-1.5 mb-3">
          {tr(list.map((u) => {
            const on = chosen.includes(u.profile.id);
            return <button key={u.profile.id} aria-pressed={on} disabled={!on && chosen.length >= 5} onClick={() => setPick(on ? chosen.filter((x) => x !== u.profile.id) : [...chosen, u.profile.id])} className={`h-7 px-2 rounded border text-[12px] ${on ? "bg-navy text-white border-navy" : "border-ivory-line text-ink-soft disabled:opacity-40"}`}>{tr(u.profile.ko ?? u.profile.en)}</button>;
        }))}
        </div>
        {tr(list.length ? (<>
            <RankChart title={tr("\uD55C\uAD6D \uB300\uD559 \uC21C\uC704")} breaks={agencyBreaks(meta, [ag], tr)} xMin={meta.agency_editions[ag][0]} xMax={meta.years.max} height={340} series={list.filter((u) => chosen.includes(u.profile.id)).map((u) => ({ key: u.profile.id, label: u.profile.ko ?? "", color: SERIES[chosen.indexOf(u.profile.id)], points: (u.rankings[ag] ?? []).map((p) => ({ ed: p.ed, lo: p.lo, hi: p.hi, r: p.r })) }))}/>
            <div className="mt-2"><Legend items={chosen.map((id, i) => ({ label: list.find((u) => u.profile.id === id)?.profile.ko ?? id, color: SERIES[i] }))}/></div>
          </>) : <Loading />)}
        <p className="mt-2 text-[12px] text-ink-muted">{tr("{0}\uB144\uD310 {1}\uC5D0 \uB4E0 \uD55C\uAD6D \uB300\uD559 {2}\uACF3 \uC911 \uCD5C\uB300 5\uACF3\uC744 \uACE0\uB978\uB2E4.", ed, AGENCY_FULL[ag], list.length)}</p>
      </Section>
      <Section title={tr("\uC720\uD615\uBCC4 500\uC704 \uC548 \uD55C\uAD6D \uB300\uD559 \uC218")} sub={tr(AGENCY_FULL[ag])}>
        <div className="grid md:grid-cols-2 gap-6">
          {tr([["수도권", "비수도권"], ["국공립", "사립"]].map((pair) => (<div key={pair[0]} className="h-[220px]"><ResponsiveContainer>
              <LineChart data={groups} margin={{ top: 10, right: 12, bottom: 0, left: -18 }}>
                <CartesianGrid vertical={false} stroke="var(--grid)"/>
                <XAxis dataKey="ed" tick={{ fontSize: 11, fill: "var(--ink-muted)" }} tickLine={false} axisLine={false}/>
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--ink-muted)" }} tickLine={false} axisLine={false} width={40}/>
                <Tooltip formatter={(v: number, k: string) => tr([tr("{0}\uACF3", v), k])} labelFormatter={(e) => tr("{0}\uB144\uD310", e)}/>
                <Line dataKey={pair[0]} stroke="var(--s1)" strokeWidth={2} dot={{ r: 2 }} isAnimationActive={false}/>
                <Line dataKey={pair[1]} stroke="var(--s2)" strokeWidth={2} dot={{ r: 2 }} isAnimationActive={false}/>
              </LineChart>
            </ResponsiveContainer>
            <Legend items={[{ label: pair[0], color: "var(--s1)" }, { label: pair[1], color: "var(--s2)" }]}/></div>)))}
        </div>
        <Notes><p>{tr("\uC720\uD615\uC740 \uB300\uD559\uC54C\uB9AC\uBBF8\uC758 \uD604\uC7AC \uBD84\uB958(\uC18C\uC7AC\uC9C0 \uC720\uD615\u00B7\uC124\uB9BD \uC720\uD615). \uCD5C\uC2E0 \uD310\uC5D0 \uB4E0 \uB300\uD559\uB9CC \uB530\uB77C\uAC00\uBBC0\uB85C, \uC608\uC804\uC5D0 \uB4E4\uC5C8\uB2E4\uAC00 \uBE60\uC9C4 \uB300\uD559\uC740 \uC138\uC9C0 \uC54A\uB294\uB2E4.")}</p><p>{tr("\uC885\uD569\uB300\uD559\u00B7\uD2B9\uC131\uD654\uB300\uD559 \uAD6C\uBD84\uC740 \uACF5\uC2DD \uBD84\uB958\uAC00 \uC5C6\uC5B4 \uB123\uC9C0 \uC54A\uC558\uB2E4.")}</p></Notes>
      </Section>
    </>);
}
function Numbers({ meta }: {
    meta: Meta;
}) {
    const { tr } = useTranslation();
    const { data: agg } = useData<KrAgg>("korea/aggregate.json");
    const [key, setKey] = useState("foreign");
    const [g, setG] = useState("capital");
    const [stat, setStat] = useState<"median" | "sum">("median");
    if (!agg)
        return <Loading />;
    const m = KR_METRIC[key];
    const hasSum = Object.values(agg[key]?.["전체"] ?? {}).some((x) => x.sum != null);
    const st = stat === "sum" && hasSum ? "sum" : "median";
    const groups = g === "all" ? ["전체"] : g === "capital" ? ["수도권", "비수도권"] : ["국공립", "사립"];
    const years = meta.kr_years;
    const data = years.map((y) => ({ y, ...Object.fromEntries(groups.map((gr) => { const v = agg[key]?.[gr]?.[String(y)]; return [gr, v ? krScaled(key, v[st]!) : null]; })) }));
    const brk = meta.kr_breaks[key] ?? [];
    const opts = Object.entries(KR_METRIC).filter(([k]) => agg[k]).map(([k, v]) => [k, v.ko] as [
        string,
        string
    ]);
    const last = [...years].reverse().find((y) => agg[key]?.["전체"]?.[String(y)]);
    const first = years.find((y) => agg[key]?.["전체"]?.[String(y)] && !brk.some((b) => b.year > y));
    const f0 = first ? agg[key]["전체"][String(first)] : null, f1 = last ? agg[key]["전체"][String(last)] : null;
    return (<Section title={tr("\uC22B\uC790\uB85C \uC77D\uB294 \uD55C\uAD6D \uB300\uD559 (\uB300\uD559\uC54C\uB9AC\uBBF8)")} right={<div className="flex flex-wrap gap-2 items-end">
        <Select label={tr("\uC9C0\uD45C")} value={key} onChange={setKey} options={opts}/>
        <Select label={tr("\uB098\uB220 \uBCF4\uAE30")} value={g} onChange={setG} options={[["all", "전체"], ["capital", "수도권·비수도권"], ["estab", "국공립·사립"]]}/>
        {tr(hasSum && <Select label={tr("\uAC12")} value={st} onChange={(v) => setStat(v as "median" | "sum")} options={[["median", "대학별 중앙값"], ["sum", "합계"]]}/>)}
      </div>}>
      {tr(f0 && f1 && first !== last && (<p className="mb-3 text-[15px] text-ink"><b className="text-navy">{tr(m.ko)}</b> {tr(st === "sum" ? "합계" : "중앙값")}: <span className="num">{tr(fmtKr(key, f0[st]!))}</span>({tr(first)}) → <b className="num text-navy">{tr(fmtKr(key, f1[st]!))}</b>({tr(last)})
          {tr(brk.length > 0 && <span className="text-[12px] text-gold">{tr(" \u00B7 \uC815\uC758\uAC00 \uBC14\uB010 {0}\uB144 \uC774\uD6C4 \uAE30\uC900", brk.at(-1)!.year)}</span>)}</p>))}
      <div className="h-[300px]"><ResponsiveContainer>
        <LineChart data={data} margin={{ top: 10, right: 16, bottom: 0, left: -4 }}>
          <CartesianGrid vertical={false} stroke="var(--grid)"/>
          <XAxis dataKey="y" tick={{ fontSize: 11, fill: "var(--ink-muted)" }} tickLine={false} axisLine={false}/>
          <YAxis tick={{ fontSize: 11, fill: "var(--ink-muted)" }} tickLine={false} axisLine={false} width={52} tickFormatter={(v) => tr((Math.abs(v) >= 10000 ? tr("{0}\uB9CC", (v / 10000).toFixed(0)) : v.toLocaleString("ko-KR")))}/>
          <Tooltip formatter={(v: number, k: string) => tr([`${v.toLocaleString("ko-KR", { maximumFractionDigits: m.digits ?? 0 })}${m.unit}`, k])} labelFormatter={(y) => tr("{0}\uB144 \uACF5\uC2DC", y)}/>
          {tr(brk.map((b) => <ReferenceLine key={b.year} x={b.year} stroke="var(--gold)" strokeDasharray="3 3"/>))}
          {tr(groups.map((gr, i) => <Line key={gr} dataKey={gr} stroke={i === 0 ? "var(--navy)" : "var(--s2)"} strokeWidth={2} dot={{ r: 2 }} connectNulls={false} isAnimationActive={false}/>))}
        </LineChart>
      </ResponsiveContainer></div>
      {tr(groups.length > 1 && <Legend items={groups.map((gr, i) => ({ label: gr, color: i === 0 ? "var(--navy)" : "var(--s2)" }))}/>)}
      {tr(brk.length > 0 && <ul className="mt-2 text-[12px] text-gold">{tr(brk.map((b) => <li key={b.year}>{tr("\u2506 {0}\uB144: {1}", b.year, b.ko)}</li>))}</ul>)}
      <Notes>
        <p>{tr("4\uB144\uC81C \uB300\uD559(\uBCF8\uAD50\u00B7\uBD84\uAD50) \uACF5\uC2DC\uAC12. \uADF8\uD574 \uAC12\uC744 \uACF5\uC2DC\uD55C \uB300\uD559\uB9CC \uACC4\uC0B0\uC5D0 \uB123\uC5C8\uB2E4. \uB300\uD559 \uC218\uAC00 \uD574\uB9C8\uB2E4 \uC870\uAE08\uC529 \uB2E4\uB974\uBBC0\uB85C \uD569\uACC4\uB294 \uB300\uD559 \uC218 \uBCC0\uD654\uC758 \uC601\uD5A5\uC744 \uBC1B\uB294\uB2E4.")}</p>
        <p>{tr("\uB450 \uC9C0\uD45C\uAC00 \uD568\uAED8 \uC6C0\uC9C1\uC5EC\uB3C4 \uD55C\uCABD\uC774 \uB2E4\uB978 \uCABD\uC758 \uC6D0\uC778\uC774\uB77C\uACE0 \uB2E8\uC815\uD560 \uC218 \uC5C6\uB2E4.")}</p>
        <p>{tr("\uCD9C\uCC98: ")}<a className="underline" href="https://www.academyinfo.go.kr/main/main0830/main0830.do">{tr("\uB300\uD559\uC54C\uB9AC\uBBF8 \uACF5\uC2DC\uB370\uC774\uD130 \uCD94\uC774")}</a>{tr(" (\uACF5\uACF5\uB204\uB9AC \uC81C1\uC720\uD615)")}</p>
      </Notes>
    </Section>);
}
export default function History() {
    const { tr } = useTranslation();
    const [sp, setSp] = useSearchParams();
    const tab = (sp.get("tab") as Tab) ?? "power";
    const { data: meta } = useData<Meta>("meta.json");
    const { data: cc } = useData<CountryCounts>("history/country_counts.json");
    return (<div>
      <PageHead kicker="HISTORY" title={tr("\uC21C\uC704\uC758 \uC5ED\uC0AC")}>{tr("\uC138\uACC4 \uB300\uD559 \uACBD\uC7C1\uC758 \uC9C0\uD615\uC774 20\uC5EC \uB144 \uB3D9\uC548 \uC5B4\uB5BB\uAC8C \uBC14\uB00C\uC5C8\uB294\uC9C0 \uD3C9\uAC00\uAE30\uAD00\uBCC4\uB85C \uB530\uB77C\uAC04\uB2E4.")}</PageHead>
      <div className="mt-4"><Tabs value={tab} onChange={(t) => setSp({ tab: t }, { replace: true })} items={[["power", "세계 대학의 권력 이동"], ["asia", "아시아 대학의 경쟁"], ["korea", "한국 대학의 역사"], ["numbers", "숫자로 읽는 한국 대학"]]}/></div>
      {tr(!meta || !cc ? <Loading /> : tab === "power" ? <Power meta={meta} cc={cc}/> : tab === "asia" ? <Asia meta={meta} cc={cc}/> : tab === "korea" ? <Korea meta={meta}/> : <Numbers meta={meta}/>)}
      <p className="mt-6 text-[13px]"><Link className="underline text-navy" to="/methodology">{tr("\uD3C9\uAC00\uAE30\uAD00\uB9C8\uB2E4 \uC21C\uC704\uAC00 \uB2E4\uB978 \uC774\uC720 \u2192")}</Link></p>
    </div>);
}
