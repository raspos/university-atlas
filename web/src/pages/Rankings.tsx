import { useTranslation, Link } from "../lib/i18n";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CompareButton, Empty, Loading, Notes, PageHead, Select } from "../components/ui";
import { useData, type LeidenRow, type Meta, type RankRow, type SearchRow } from "../lib/data";
import { countryName, downloadText, fmtDec, fmtInt, fmtPct, toCSV } from "../lib/format";
import { AGENCY_FULL, AGENCY_SOURCE_URL, FIELD_KO, GRAS_CAT_KO, LEIDEN_IND } from "../lib/labels";
const CONTINENT: [
    string,
    string
][] = [["", "전체 지역"], ["asia", "아시아"], ["europe", "유럽"], ["americas", "아메리카"], ["oceania", "오세아니아"], ["africa", "아프리카"]];
function Change({ r }: {
    r: RankRow;
}) {
    const { tr } = useTranslation();
    if (r.m)
        return <span className="text-[11px] text-gold">{tr("\uBC29\uBC95 \uBCC0\uACBD")}</span>;
    if (r.c == null)
        return <span className="text-ink-muted">–</span>;
    if (r.c === 0)
        return <span className="text-ink-muted num">0</span>;
    return <span className={`num ${r.c > 0 ? "text-navy" : "text-burgundy"}`}>{tr(r.c > 0 ? tr("\u25B2{0}", r.c) : tr("\u25BC{0}", -r.c))}</span>;
}
export default function Rankings() {
    const { tr } = useTranslation();
    const [sp, setSp] = useSearchParams();
    const { data: meta } = useData<Meta>("meta.json");
    const { data: search } = useData<SearchRow[]>("search.json");
    const names = useMemo(() => new Map((search ?? []).map((s) => [s[0], s])), [search]);
    const set = (k: string, v: string) => {
        const n = new URLSearchParams(sp);
        if (v)
            n.set(k, v);
        else
            n.delete(k);
        if (k !== "page")
            n.delete("page");
        setSp(n, { replace: true });
    };
    const a = sp.get("a") ?? "arwu";
    const [limit, setLimit] = useState(100);
    if (!meta)
        return <Loading />;
    const eds = a === "gras" ? meta.gras_subjects[sp.get("sub") ?? "AS0210"]?.editions ?? [] : meta.agency_editions[a] ?? [];
    const ed = Number(sp.get("ed") ?? eds.at(-1));
    const sub = sp.get("sub") ?? "AS0210";
    const field = sp.get("f") ?? "All sciences";
    const period = sp.get("p") ?? meta.leiden.periods.at(-1)!;
    const cnt = sp.get("cnt") ?? "frac";
    const ind = sp.get("ind") ?? "Pt10";
    const path = a === "leiden"
        ? `leiden/${meta.leiden.field_slugs[field]}/${cnt}/${period.replace("–", "-")}.json`
        : a === "gras" ? `rankings/arwu_gras/${sub}/${ed}.json` : `rankings/${a}/${ed}.json`;
    const subjOpts: [
        string,
        string
    ][] = Object.entries(meta.gras_subjects)
        .sort((x, y) => x[1].cat_code.localeCompare(y[1].cat_code) || x[1].en.localeCompare(y[1].en))
        .map(([k, v]) => [k, `${GRAS_CAT_KO[v.cat] ?? v.cat} · ${v.en}`]);
    return (<div>
      <PageHead kicker="RANKINGS" title={tr("\uB300\uD559\uD3C9\uAC00")}>{tr("\uD3C9\uAC00\uAE30\uAD00\uC774 \uBC1C\uD45C\uD55C \uACB0\uACFC\uB97C \uAE30\uAD00\uBCC4\uB85C \uADF8\uB300\uB85C \uBCF8\uB2E4.")}</PageHead>
      <div className="mt-5 flex flex-wrap gap-3 items-end">
        <Select label={tr("\uD3C9\uAC00")} value={a} onChange={(v) => { const n = new URLSearchParams(); n.set("a", v); setSp(n, { replace: true }); }} options={[["arwu", AGENCY_FULL.arwu], ["the", AGENCY_FULL.the], ["gras", AGENCY_FULL.arwu_gras], ["cwur", AGENCY_FULL.cwur], ["leiden", AGENCY_FULL.leiden], ["joongang", AGENCY_FULL.joongang], ["hankyung", AGENCY_FULL.hankyung]].filter(([k]) => k === "gras" || meta.agency_editions[k]?.length) as [
            string,
            string
        ][]}/>
        {tr(a === "gras" && <Select label={tr("\uD559\uBB38")} value={sub} onChange={(v) => set("sub", v)} options={subjOpts} className="max-w-[18rem]"/>)}
        {tr(a !== "leiden" && <Select label={tr("\uD3C9\uAC00 \uC5F0\uB3C4")} value={String(ed)} onChange={(v) => set("ed", v)} options={[...eds].reverse().map((e) => [String(e), tr("{0}\uB144\uD310", e)])}/>)}
        {tr(a === "leiden" && (<>
            <Select label={tr("\uBD84\uC57C")} value={field} onChange={(v) => set("f", v)} options={meta.leiden.fields.map((f) => [f, FIELD_KO[f] ?? f])}/>
            <Select label={tr("\uB17C\uBB38 \uAE30\uAC04")} value={period} onChange={(v) => set("p", v)} options={[...meta.leiden.periods].reverse().map((p) => [p, p])}/>
            <Select label={tr("\uACC4\uC0B0 \uBC29\uC2DD")} value={cnt} onChange={(v) => set("cnt", v)} options={[["frac", "분수 계산"], ["full", "전체 계산"]]}/>
            <Select label={tr("\uC815\uB82C \uC9C0\uD45C")} value={ind} onChange={(v) => set("ind", v)} options={Object.entries(LEIDEN_IND).map(([k, v]) => [k, v.ko])}/>
          </>))}
        {tr(!["joongang", "hankyung"].includes(a) && <Select label={tr("\uC9C0\uC5ED")} value={sp.get("cont") ?? ""} onChange={(v) => set("cont", v)} options={CONTINENT}/>)}
        {tr(!["joongang", "hankyung"].includes(a) && <Select label={tr("\uB098\uB77C")} value={sp.get("c") ?? ""} onChange={(v) => set("c", v)} options={[["", "전체"], ...Object.entries(meta.countries).sort((x, y) => x[1].ko.localeCompare(y[1].ko, "ko")).map(([k, v]) => [k, v.ko] as [
                    string,
                    string
                ])]}/>)}
        <label className="inline-flex flex-col gap-1 text-[12px] text-ink-muted">{tr("\uB300\uD559 \uC774\uB984")}<input value={sp.get("q") ?? ""} onChange={(e) => set("q", e.target.value)} placeholder={tr("\uC774\uB984\uC73C\uB85C \uAC70\uB974\uAE30")} className="h-9 rounded border border-ivory-line bg-white px-2 text-[14px] w-44"/>
        </label>
      </div>
      <Table key={path} path={path} kind={a} meta={meta} names={names} ind={ind} limit={limit} setLimit={setLimit} cont={sp.get("cont") ?? ""} country={sp.get("c") ?? ""} q={sp.get("q") ?? ""} ed={ed} sub={tr(sub)} caption={a === "leiden" ? tr("{0} \u00B7 {1} \u00B7 {2} \uACC4\uC0B0", FIELD_KO[field], period, cnt === "frac" ? "분수" : "전체") : a === "gras" ? `${meta.gras_subjects[sub]?.en} ${ed}` : tr("{0}\uB144\uD310", ed)}/>
    </div>);
}
function Table({ path, kind, meta, names, ind, limit, setLimit, cont, country, q, ed, sub, caption }: {
    path: string;
    kind: string;
    meta: Meta;
    names: Map<string, SearchRow>;
    ind: string;
    limit: number;
    setLimit: (n: number) => void;
    cont: string;
    country: string;
    q: string;
    ed: number;
    sub: string;
    caption: string;
}) {
    const { tr } = useTranslation();
    const { data, loading, error } = useData<(RankRow | LeidenRow)[]>(path);
    const rows = useMemo(() => {
        if (!data)
            return [];
        const nq = q.trim().toLowerCase().replace(/\s/g, "");
        let r = data.filter((x) => {
            const n = names.get(x.id);
            const iso = n?.[3] ?? null;
            if (country && iso !== country)
                return false;
            if (cont && meta.countries[iso ?? ""]?.continent !== cont)
                return false;
            if (nq && !`${n?.[1] ?? ""}${n?.[2] ?? ""}${(n?.[5] ?? []).map(item => tr(item)).join("")}`.toLowerCase().replace(/\s/g, "").includes(nq))
                return false;
            return true;
        });
        if (kind === "leiden")
            r = [...r].sort((x, y) => ((y as LeidenRow)[ind as keyof LeidenRow] as number) - ((x as LeidenRow)[ind as keyof LeidenRow] as number));
        return r;
    }, [data, names, country, cont, q, kind, ind, meta]);
    if (loading)
        return <Loading />;
    if (error || !data)
        return <Empty>{tr("\uC774 \uC870\uD569\uC758 \uC790\uB8CC\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4.")}</Empty>;
    const src = kind === "leiden" ? "leiden" : kind === "gras" ? "arwu_gras" : kind;
    const hasScore = kind !== "leiden" && (data as RankRow[]).some((r) => r.s != null);
    const name = (id: string) => { const n = names.get(id); return { ko: n?.[1] ?? n?.[2] ?? id, en: n?.[1] ? n?.[2] : null, iso: n?.[3] ?? null }; };
    const fmt = (k: string, v: number) => (LEIDEN_IND[k]?.fmt === "pct" ? fmtPct(v) : LEIDEN_IND[k]?.fmt === "dec" ? fmtDec(v) : fmtInt(v));
    return (<div className="mt-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
        <p className="text-[13px] text-ink-soft"><b className="text-navy">{tr(caption)}</b> · <span className="num">{tr(rows.length.toLocaleString())}</span>{tr("\uAC1C \uB300\uD559")}</p>
        {tr(kind === "leiden" && (<button className="text-[12px] underline text-navy" onClick={() => downloadText(`leiden-${caption}.csv`, toCSV(tr([
                ["university", "country", ...Object.keys(LEIDEN_IND), "source"],
                ...rows.map((r) => { const n = name(r.id); return [n.en ?? n.ko, n.iso, ...Object.keys(LEIDEN_IND).map((k) => (r as LeidenRow)[k as keyof LeidenRow] as number), "CWTS Leiden Ranking Traditional Edition 2026, CC BY 4.0"]; }),
            ])))}>{tr("CSV \uB0B4\uB824\uBC1B\uAE30")}</button>))}
      </div>
      <div className="scroll-x">
        <table className="data min-w-[640px]">
          <thead>
            <tr>
              {tr(kind !== "leiden" && <th className="w-20">{tr("\uC21C\uC704")}</th>)}
              <th>{tr("\uB300\uD559")}</th>
              <th>{tr("\uB098\uB77C")}</th>
              {tr(kind === "leiden" ? (<>
                  <th className={`text-right ${ind === "Pt10" ? "text-navy" : ""}`}>{tr(LEIDEN_IND.Pt10.ko)}</th>
                  <th className={`text-right ${ind === "PPt10" ? "text-navy" : ""}`}>{tr(LEIDEN_IND.PPt10.ko)}</th>
                  <th className={`text-right ${ind === "P" ? "text-navy" : ""}`}>{tr(LEIDEN_IND.P.ko)}</th>
                  {tr(!["Pt10", "PPt10", "P"].includes(ind) && <th className="text-right text-navy">{tr(LEIDEN_IND[ind].ko)}</th>)}
                </>) : (<>
                  {tr(hasScore && <th className="text-right">{tr("\uC810\uC218")}</th>)}
                  <th className="text-right">{tr("\uC804\uB144")}</th>
                  <th className="text-right">{tr("\uBCC0\uB3D9")}</th>
                </>))}
              <th className="w-16"><span className="sr-only">{tr("\uBE44\uAD50")}</span></th>
            </tr>
          </thead>
          <tbody>
            {tr(rows.slice(0, limit).map((r) => {
            const n = name(r.id);
            return (<tr key={r.id + ((r as RankRow).r ?? "")}>
                  {tr(kind !== "leiden" && <td className="num font-medium text-navy">{tr((r as RankRow).r)}</td>)}
                  <td>
                    <Link to={`/u/${r.id}`} className="hover:underline font-medium">{tr(n.ko)}</Link>
                    {tr(n.en && <span className="block text-[12px] text-ink-muted">{tr(n.en)}</span>)}
                  </td>
                  <td className="text-ink-soft whitespace-nowrap">{tr(countryName(meta, n.iso))}</td>
                  {tr(kind === "leiden" ? (<>
                      <td className="num text-right">{tr(fmtInt((r as LeidenRow).Pt10))}</td>
                      <td className="num text-right">{tr(fmtPct((r as LeidenRow).PPt10))}</td>
                      <td className="num text-right">{tr(fmtInt((r as LeidenRow).P))}</td>
                      {tr(!["Pt10", "PPt10", "P"].includes(ind) && <td className="num text-right">{tr(fmt(ind, (r as LeidenRow)[ind as keyof LeidenRow] as number))}</td>)}
                    </>) : (<>
                      {tr(hasScore && <td className="num text-right">{tr((r as RankRow).s ?? "–")}</td>)}
                      <td className="num text-right text-ink-soft">{tr((r as RankRow).p ?? "–")}</td>
                      <td className="text-right"><Change r={r as RankRow}/></td>
                    </>))}
                  <td className="text-right"><CompareButton id={r.id} small/></td>
                </tr>);
        }))}
          </tbody>
        </table>
      </div>
      {tr(rows.length > limit && <button className="mt-4 w-full h-10 rounded border border-ivory-line text-[14px] text-navy" onClick={() => setLimit(limit + 200)}>{tr("\uB354 \uBCF4\uAE30 ({0}\uAC1C \uB0A8\uC74C)", (rows.length - limit).toLocaleString())}</button>)}
      {tr(rows.length === 0 && <Empty>{tr("\uC870\uAC74\uC5D0 \uB9DE\uB294 \uB300\uD559\uC774 \uC5C6\uC2B5\uB2C8\uB2E4.")}</Empty>)}
      <Notes>
        {tr(kind === "leiden" ? (<>
            <p>{tr("\uB77C\uC774\uB374 \uB7AD\uD0B9\uC740 \uC885\uD569\uC810\uC218\u00B7\uC21C\uC704\uB97C \uB0B4\uC9C0 \uC54A\uB294\uB2E4. \uD45C\uB294 \uACE0\uB978 \uC9C0\uD45C\uAC12\uC774 \uD070 \uC21C\uC11C\uB85C \uB298\uC5B4\uB193\uC558\uC744 \uBFD0\uC774\uB2E4.")}</p>
            <p>{tr(meta.methodology.leiden.counting_note)}</p>
            <p>{tr("\uCD9C\uCC98: CWTS Leiden Ranking Traditional Edition 2026 (CC BY 4.0). ")}<a className="underline" href={AGENCY_SOURCE_URL.leiden(2026)}>{tr("\uACF5\uC2DD \uD654\uBA74")}</a></p>
          </>) : (<>
            <p>{tr("\uC21C\uC704\u00B7\uC810\uC218\uB294 \uD3C9\uAC00\uAE30\uAD00 \uBC1C\uD45C\uAC12\uC774\uB2E4. \uAD6C\uAC04(\uC608: 101-150)\uC740 \uBC1C\uD45C \uADF8\uB300\uB85C \uC801\uACE0 \uD55C \uC22B\uC790\uB85C \uBC14\uAFB8\uC9C0 \uC54A\uB294\uB2E4.")}</p>
            <p>{tr("\uBCC0\uB3D9\uC740 \uBC14\uB85C \uC55E \uD310\uACFC \uBE44\uAD50\uD574 \uB450 \uD574 \uBAA8\uB450 \uAC1C\uBCC4 \uC21C\uC704\uC77C \uB54C\uB9CC \uC801\uB294\uB2E4. \uBC29\uBC95\uB860\uC774 \uBC14\uB010 \uD310\uC5D0\uB294 '\uBC29\uBC95 \uBCC0\uACBD'\uC73C\uB85C \uD45C\uC2DC\uD558\uACE0 \uACC4\uC0B0\uD558\uC9C0 \uC54A\uB294\uB2E4.")}</p>
            <p>{tr("\uCD9C\uCC98: ")}<a className="underline" href={AGENCY_SOURCE_URL[kind === "gras" ? "arwu_gras" : kind](ed)}>{tr("{0} \uACF5\uC2DD \uD654\uBA74", AGENCY_FULL[src])}</a>{tr(kind === "gras" ? tr(" ({0})", sub) : "")}</p>
          </>))}
      </Notes>
    </div>);
}
