import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Search from "../components/Search";
import { CompareButton, Loading, PageHead, Select } from "../components/ui";
import { useData, type Meta, type SearchRow } from "../lib/data";
import { countryName } from "../lib/format";

export default function Universities() {
  const { data: meta } = useData<Meta>("meta.json");
  const { data: rows } = useData<SearchRow[]>("search.json");
  const [sp, setSp] = useSearchParams();
  const c = sp.get("c") ?? "KR";
  const [limit, setLimit] = useState(120);
  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const r of rows ?? []) if (r[3]) m[r[3]] = (m[r[3]] ?? 0) + 1;
    return m;
  }, [rows]);
  const list = useMemo(() => (rows ?? []).filter((r) => !c || r[3] === c).sort((a, b) => b[8] - a[8] || b[7] - a[7] || (a[1] ?? a[2] ?? "").localeCompare(b[1] ?? b[2] ?? "", "ko")), [rows, c]);
  if (!meta || !rows) return <Loading />;
  return (
    <div>
      <PageHead kicker="UNIVERSITIES" title="대학 도감">대학마다 평가 결과, 연구 지표, 공시자료를 한 페이지에 모았다.</PageHead>
      <div className="mt-5 max-w-xl"><Search /></div>
      <div className="mt-6 flex items-end gap-3">
        <Select label="나라" value={c} onChange={(v) => { setSp(v ? { c: v } : {}, { replace: true }); setLimit(120); }}
          options={[["", `전체 (${rows.length.toLocaleString()})`], ...Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([k, n]) => [k, `${countryName(meta, k)} (${n})`] as [string, string])]} />
      </div>
      <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6">
        {list.slice(0, limit).map((r) => (
          <li key={r[0]} className="min-w-0 flex items-center gap-2 border-b border-ivory-line py-2">
            <Link to={`/u/${r[0]}`} className="min-w-0 flex-1">
              <span className="block truncate font-medium text-navy hover:underline">{r[1] ?? r[2]}</span>
              <span className="block truncate text-[12px] text-ink-muted">{r[1] && r[2] ? r[2] : countryName(meta, r[3])}{r[4] ? ` · ${r[4]}` : ""}</span>
            </Link>
            <CompareButton id={r[0]} small />
          </li>
        ))}
      </ul>
      {list.length > limit && <button className="mt-4 w-full h-10 rounded border border-ivory-line text-[14px] text-navy" onClick={() => setLimit(limit + 300)}>더 보기 ({(list.length - limit).toLocaleString()}곳 남음)</button>}
    </div>
  );
}
