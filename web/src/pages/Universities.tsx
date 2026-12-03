import { useTranslation, Link } from "../lib/i18n";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Search from "../components/Search";
import { CompareButton, Loading, PageHead, Select } from "../components/ui";
import { useData, type Meta, type SearchRow } from "../lib/data";
import { countryName } from "../lib/format";
export default function Universities() {
    const { tr } = useTranslation();
    const { data: meta } = useData<Meta>("meta.json");
    const { data: rows } = useData<SearchRow[]>("search.json");
    const [sp, setSp] = useSearchParams();
    const c = sp.get("c") ?? "KR";
    const [limit, setLimit] = useState(120);
    const counts = useMemo(() => {
        const m: Record<string, number> = {};
        for (const r of rows ?? [])
            if (r[3])
                m[r[3]] = (m[r[3]] ?? 0) + 1;
        return m;
    }, [rows]);
    const list = useMemo(() => (rows ?? []).filter((r) => !c || r[3] === c).sort((a, b) => b[8] - a[8] || b[7] - a[7] || (a[1] ?? a[2] ?? "").localeCompare(b[1] ?? b[2] ?? "", "ko")), [rows, c]);
    if (!meta || !rows)
        return <Loading />;
    return (<div>
      <PageHead kicker="UNIVERSITIES" title={tr("\uB300\uD559 \uB3C4\uAC10")}>{tr("\uB300\uD559\uB9C8\uB2E4 \uD3C9\uAC00 \uACB0\uACFC, \uC5F0\uAD6C \uC9C0\uD45C, \uACF5\uC2DC\uC790\uB8CC\uB97C \uD55C \uD398\uC774\uC9C0\uC5D0 \uBAA8\uC558\uB2E4.")}</PageHead>
      <div className="mt-5 max-w-xl"><Search /></div>
      <div className="mt-6 flex items-end gap-3">
        <Select label={tr("\uB098\uB77C")} value={c} onChange={(v) => { setSp(v ? { c: v } : {}, { replace: true }); setLimit(120); }} options={[["", tr("\uC804\uCCB4 ({0})", rows.length.toLocaleString())], ...Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([k, n]) => [k, `${tr(countryName(meta, k))} (${n})`] as [
                string,
                string
            ])]}/>
      </div>
      <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6">
        {tr(list.slice(0, limit).map((r) => (<li key={r[0]} className="min-w-0 flex items-center gap-2 border-b border-ivory-line py-2">
            <Link to={`/u/${r[0]}`} className="min-w-0 flex-1">
              <span className="block truncate font-medium text-navy hover:underline">{tr(r[1] ?? r[2])}</span>
              <span className="block truncate text-[12px] text-ink-muted">{tr(r[1] && r[2] ? r[2] : tr(countryName(meta, r[3])))}{tr(r[4] ? tr(" \u00B7 {0}", r[4]) : "")}</span>
            </Link>
            <CompareButton id={r[0]} small/>
          </li>)))}
      </ul>
      {tr(list.length > limit && <button className="mt-4 w-full h-10 rounded border border-ivory-line text-[14px] text-navy" onClick={() => setLimit(limit + 300)}>{tr("\uB354 \uBCF4\uAE30 ({0}\uACF3 \uB0A8\uC74C)", (list.length - limit).toLocaleString())}</button>)}
    </div>);
}
