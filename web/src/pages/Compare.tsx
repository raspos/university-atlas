import { useTranslation, Link } from "../lib/i18n";
import { useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import KrChart from "../components/KrChart";
import RankChart from "../components/RankChart";
import Search from "../components/Search";
import { Empty, Loading, Notes, PageHead, Section } from "../components/ui";
import { useCompare, MAX_COMPARE } from "../lib/compare";
import { useData, useMany, type Meta, type Univ } from "../lib/data";
import { countryName, fmtPct } from "../lib/format";
import { AGENCY_FULL, AGENCY_LABEL, INTL_AGS, KR_AGS, KR_DEFAULT, SERIES } from "../lib/labels";
import { agencyBreaks } from "./University";
export default function Compare() {
    const { tr } = useTranslation();
    const [sp, setSp] = useSearchParams();
    const cmp = useCompare();
    const urlIds = sp.get("ids");
    useEffect(() => {
        if (urlIds)
            cmp.set(urlIds.split(",").filter(Boolean).slice(0, MAX_COMPARE));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [urlIds]);
    const ids = urlIds ? urlIds.split(",").filter(Boolean).slice(0, MAX_COMPARE) : cmp.ids;
    const setIds = (next: string[]) => { cmp.set(next); setSp(next.length ? { ids: next.map(item => tr(item)).join(",") } : {}, { replace: true }); };
    const { data: meta } = useData<Meta>("meta.json");
    const { data: us, loading } = useMany<Univ>(ids.map((i) => `univ/${i}.json`));
    const list = us.filter(Boolean) as Univ[];
    const name = (u: Univ) => u.profile.ko ?? u.profile.en ?? u.profile.id;
    const color = (i: number) => SERIES[i % SERIES.length];
    const leidenData = useMemo(() => {
        if (!meta)
            return [];
        return meta.leiden.periods.map((p) => {
            const row: Record<string, string | number | null> = { p: p.slice(-4) };
            list.forEach((u) => { row[u.profile.id] = u.leiden["All sciences|frac"]?.[p]?.PPt10 ?? null; });
            return row;
        });
    }, [list, meta]);
    const gras = useMemo(() => {
        const ed = meta?.agency_editions.arwu_gras.at(-1);
        const subs = new Map<string, (string | null)[]>();
        list.forEach((u, i) => {
            for (const g of u.rankings.arwu_gras ?? []) {
                if (g.ed !== ed)
                    continue;
                if (!subs.has(g.sub!))
                    subs.set(g.sub!, list.map(() => null));
                subs.get(g.sub!)![i] = g.r;
            }
        });
        return { ed, rows: [...subs.entries()].sort((a, b) => b[1].filter(Boolean).length - a[1].filter(Boolean).length) };
    }, [list, meta]);
    if (!meta)
        return <Loading />;
    const CMP_AGS = [...INTL_AGS, ...KR_AGS].filter((ag) => meta.agency_editions[ag]?.length && (!(KR_AGS as readonly string[]).includes(ag) || list.some((u) => u.profile.country === "KR")));
    const krUnivs = list.filter((u) => Object.keys(u.kr ?? {}).length);
    return (<div>
      <PageHead kicker="COMPARE" title={tr("\uB300\uD559 \uBE44\uAD50")}>{tr("\uCD5C\uB300 5\uAC1C \uB300\uD559\uC744 \uD3C9\uAC00\uAE30\uAD00\uBCC4\uB85C \uB098\uB780\uD788 \uBCF8\uB2E4.")}</PageHead>
      <div className="mt-5 flex flex-col md:flex-row gap-3 md:items-center">
        <div className="md:w-96">{tr(ids.length < MAX_COMPARE ? <Search onPick={(id) => !ids.includes(id) && setIds([...ids, id])} placeholder={tr("\uBE44\uAD50\uD560 \uB300\uD559 \uCD94\uAC00")}/> : <p className="text-[13px] text-ink-muted">{tr("5\uACF3\uAE4C\uC9C0 \uBE44\uAD50\uD560 \uC218 \uC788\uB2E4.")}</p>)}</div>
        {tr(ids.length > 0 && <button className="h-10 px-3 rounded border border-ivory-line text-[13px] text-navy md:ml-auto" onClick={() => { const u = new URL(location.href); u.hash = `#/compare?ids=${ids.map(item => tr(item)).join(",")}`; navigator.clipboard?.writeText(u.toString()); }}>{tr("\uBE44\uAD50 \uB9C1\uD06C \uBCF5\uC0AC")}</button>)}
      </div>
      <ul className="mt-4 flex flex-wrap gap-2">
        {tr(list.map((u, i) => (<li key={u.profile.id} className="inline-flex items-center gap-2 rounded-full border border-ivory-line bg-white pl-3 pr-1 py-1 text-[13px]">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: color(i) }}/>
            <Link to={`/u/${u.profile.id}`} className="hover:underline">{tr(name(u))}</Link>
            <span className="text-ink-muted text-[11px]">{tr(countryName(meta, u.profile.country))}</span>
            <button aria-label={tr("{0} \uBE7C\uAE30", name(u))} className="h-6 w-6 rounded-full hover:bg-ivory" onClick={() => setIds(ids.filter((x) => x !== u.profile.id))}>×</button>
          </li>)))}
      </ul>
      {tr(loading && ids.length > 0 && <Loading />)}
      {tr(ids.length === 0 && <Empty>{tr("\uB300\uD559\uC744 \uAC80\uC0C9\uD574 \uCD94\uAC00\uD558\uAC70\uB098, \uB300\uD559\uD3C9\uAC00\u00B7\uB300\uD559 \uB3C4\uAC10\uC5D0\uC11C '+ \uBE44\uAD50'\uB97C \uB204\uB974\uC138\uC694. \uC608: ")}<Link className="underline" to="/compare?ids=r04h9pn542,r057zh3y96,r03cve4549">{tr("\uC11C\uC6B8\uB300\u00B7\uB3C4\uCFC4\uB300\u00B7\uCE6D\uD654\uB300")}</Link></Empty>)}

      {tr(list.length > 0 && (<>
          <Section title={tr("\uD3C9\uAC00\uAE30\uAD00\uBCC4 \uCD5C\uC2E0 \uC21C\uC704")}>
            <div className="scroll-x"><table className="data min-w-[620px]">
              <thead><tr><th>{tr("\uB300\uD559")}</th>{tr(CMP_AGS.map((ag) => <th key={ag} className="text-right whitespace-nowrap">{tr(AGENCY_LABEL[ag])} {tr(meta.agency_editions[ag].at(-1))}</th>))}<th className="text-right">{tr("\uB77C\uC774\uB374 \uC0C1\uC704 10% \uBE44\uC728")}</th></tr></thead>
              <tbody>{tr(list.map((u, i) => {
                const l = u.leiden["All sciences|frac"]?.[meta.leiden.periods.at(-1)!];
                return <tr key={u.profile.id}><td className="whitespace-nowrap"><span className="inline-block h-2 w-2 rounded-full mr-2" style={{ background: color(i) }}/>{tr(name(u))}</td>
                  {tr(CMP_AGS.map((ag) => <td key={ag} className="num text-right">{tr(u.rankings[ag]?.find((x) => x.ed === meta.agency_editions[ag].at(-1))?.r ?? "–")}</td>))}
                  <td className="num text-right">{tr(l ? fmtPct(l.PPt10) : "–")}</td></tr>;
            }))}</tbody>
            </table></div>
            <Notes><p>{tr("\uD3C9\uAC00\uAE30\uAD00 \uACB0\uACFC\uB97C \uD569\uCE58\uC9C0 \uC54A\uB294\uB2E4. \uB77C\uC774\uB374\uC740 \uC21C\uC704\uAC00 \uC544\uB2C8\uB77C {0} \uB17C\uBB38\uC758 \uC9C0\uD45C\uAC12(\uBD84\uC218 \uACC4\uC0B0)\uC774\uB2E4.", meta.leiden.periods.at(-1))}</p></Notes>
          </Section>

          {tr(INTL_AGS.map((ag) => list.some((u) => u.rankings[ag]?.length) && (<Section key={ag} title={tr("{0} \uC21C\uC704 \uBCC0\uD654", AGENCY_FULL[ag])}>
              <RankChart title={tr("{0} \uC21C\uC704 \uBE44\uAD50", AGENCY_FULL[ag])} breaks={agencyBreaks(meta, [ag], tr)} xMin={meta.agency_editions[ag][0]} xMax={meta.agency_editions[ag].at(-1)} series={list.map((u, i) => ({ key: u.profile.id, label: name(u), color: color(i), points: (u.rankings[ag] ?? []).map((p) => ({ ed: p.ed, lo: p.lo, hi: p.hi, r: p.r })) })).filter((s) => s.points.length)}/>
            </Section>)))}

          {tr(gras.rows.length > 0 && (<Section title={tr("ARWU \uD559\uBB38\uBCC4 \uC21C\uC704 ({0}\uB144\uD310)", gras.ed)}>
              <div className="scroll-x"><table className="data min-w-[520px]">
                <thead><tr><th>{tr("\uD559\uBB38")}</th>{tr(list.map((u, i) => <th key={u.profile.id} className="text-center"><span className="inline-block h-2 w-2 rounded-full mr-1" style={{ background: color(i) }}/>{tr(name(u))}</th>))}</tr></thead>
                <tbody>{tr(gras.rows.map(([s, rs]) => (<tr key={s}><td className="whitespace-nowrap">{tr(meta.gras_subjects[s]?.en)}</td>{tr(rs.map((r, i) => <td key={i} className="num text-center">{tr(r ?? "–")}</td>))}</tr>)))}</tbody>
              </table></div>
            </Section>))}

          {tr(list.some((u) => u.leiden["All sciences|frac"]) && (<Section title={tr("\uC5F0\uAD6C\uC131\uACFC: \uD53C\uC778\uC6A9 \uC0C1\uC704 10% \uB17C\uBB38 \uBE44\uC728 (\uB77C\uC774\uB374)")}>
              <div className="h-[260px]"><ResponsiveContainer>
                <LineChart data={leidenData} margin={{ top: 8, right: 12, bottom: 0, left: -6 }}>
                  <CartesianGrid vertical={false} stroke="var(--grid)"/>
                  <XAxis dataKey="p" tick={{ fontSize: 11, fill: "var(--ink-muted)" }} tickLine={false} axisLine={false}/>
                  <YAxis tickFormatter={(v) => tr("{0}%", Math.round(v * 100))} tick={{ fontSize: 11, fill: "var(--ink-muted)" }} tickLine={false} axisLine={false} width={44}/>
                  <Tooltip formatter={(v: number, k: string) => tr([fmtPct(v), name(list.find((u) => u.profile.id === k)!)])} labelFormatter={(l) => tr("{0}\u2013{1} \uB17C\uBB38", Number(l) - 3, l)}/>
                  {tr(list.map((u, i) => <Line key={u.profile.id} dataKey={u.profile.id} stroke={color(i)} strokeWidth={2} dot={false} connectNulls={false} isAnimationActive={false}/>))}
                </LineChart>
              </ResponsiveContainer></div>
              <Notes><p>{tr("\uAC00\uB85C\uCD95\uC740 4\uB144 \uB2E8\uC704 \uB17C\uBB38 \uAE30\uAC04\uC758 \uB05D \uD574. \uC804\uCCB4 \uBD84\uC57C, \uBD84\uC218 \uACC4\uC0B0. \uCD9C\uCC98: CWTS Leiden Ranking Traditional Edition 2026 (CC BY 4.0).")}</p></Notes>
            </Section>))}

          {tr(krUnivs.length > 0 && (<Section title={tr("\uAD50\uC721 \uC5EC\uAC74\u00B7\uC7AC\uC815 (\uB300\uD559\uC54C\uB9AC\uBBF8)")} sub={tr(krUnivs.length < list.length ? "국내 대학만 표시" : undefined)}>
              <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
                {tr(KR_DEFAULT.filter((k) => krUnivs.some((u) => u.kr[k])).map((k) => (<KrChart key={k} metric={k} years={meta.kr_years} breaks={meta.kr_breaks[k] ?? []} lines={krUnivs.map((u) => ({ key: u.profile.id, label: name(u), color: color(list.indexOf(u)), values: u.kr[k] ?? {} }))}/>)))}
              </div>
              <Notes><p>{tr("\uB098\uB77C\uB9C8\uB2E4 \uD1B5\uACC4 \uC815\uC758\uAC00 \uB2EC\uB77C \uD574\uC678 \uB300\uD559\uC758 \uACF5\uC2DC\uC790\uB8CC\uB294 \uB098\uB780\uD788 \uB193\uC9C0 \uC54A\uB294\uB2E4. \uB2E8\uC704\uAC00 \uB2E4\uB978 \uC9C0\uD45C\uB294 \uB530\uB85C \uADF8\uB838\uB2E4.")}</p></Notes>
            </Section>))}
        </>))}
    </div>);
}
