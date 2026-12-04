import { useTranslation, Link } from "../lib/i18n";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Search from "../components/Search";
import { CompareButton, Loading, PageHead, Segmented, Select } from "../components/ui";
import { useData, type Meta, type SearchRow } from "../lib/data";
import { countryName } from "../lib/format";

const QUICK_COUNTRIES = ["KR", "US", "CN", "JP", "GB", "DE", ""] as const;

export default function Universities() {
  const { tr } = useTranslation();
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

  const list = useMemo(
    () =>
      (rows ?? [])
        .filter((r) => !c || r[3] === c)
        .sort((a, b) => b[8] - a[8] || b[7] - a[7] || (a[1] ?? a[2] ?? "").localeCompare(b[1] ?? b[2] ?? "", "ko")),
    [rows, c],
  );

  if (!meta || !rows) return <Loading />;

  const selectCountry = (v: string) => {
    setSp(
      (cur) => {
        const n = new URLSearchParams(cur);
        if (v) n.set("c", v);
        else n.delete("c");
        return n;
      },
      { replace: true },
    );
    setLimit(120);
  };

  return (
    <div>
      <PageHead
        title={tr("대학 도감")}
        meta={<span className="num">{tr("{0}개 대학 · {1}개 국가·지역", rows.length.toLocaleString(), Object.keys(counts).length)}</span>}
      />

      <div className="mt-4 flex flex-col gap-3">
        <div className="max-w-xl">
          <Search />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Segmented
            value={QUICK_COUNTRIES.includes(c as (typeof QUICK_COUNTRIES)[number]) ? c : "__other__"}
            onChange={(v) => {
              if (v !== "__other__") selectCountry(v);
            }}
            ariaLabel={tr("주요 국가")}
            items={[
              ...QUICK_COUNTRIES.map((iso) => ({
                value: iso,
                label: iso ? countryName(meta, iso) : "전체",
                count: iso ? counts[iso] : rows.length.toLocaleString(),
              })),
            ]}
          />
          <Select
            label={tr("나라")}
            hideLabel
            value={c}
            onChange={selectCountry}
            options={[
              ["", tr("전체 ({0})", rows.length.toLocaleString())],
              ...Object.entries(counts)
                .sort((a, b) => b[1] - a[1])
                .map(([k, n]) => [k, `${tr(countryName(meta, k))} (${n})`] as [string, string]),
            ]}
          />
        </div>
      </div>

      <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 border-t border-line">
        {list.slice(0, limit).map((r) => (
          <li key={r[0]} className="min-w-0 flex items-center gap-2 border-b border-line py-2.5">
            <Link to={`/u/${r[0]}`} className="min-w-0 flex-1 group">
              <span className="block truncate font-medium text-[13.5px] text-ink group-hover:text-accent group-hover:underline">
                {tr(r[1] ?? r[2])}
              </span>
              <span className="block truncate text-[11.5px] text-ink-muted">
                {r[1] && r[2] ? r[2] : tr(countryName(meta, r[3]))}
                {r[4] && tr(" · {0}", r[4])}
              </span>
            </Link>
            <CompareButton id={r[0]} small />
          </li>
        ))}
      </ul>

      {list.length > limit && (
        <button
          type="button"
          className="mt-4 w-full h-9 rounded-md border border-line bg-subtle/60 text-[13px] font-medium text-ink-soft hover:text-ink hover:bg-muted transition-colors"
          onClick={() => setLimit(limit + 300)}
        >
          {tr("더 보기 ({0}곳 남음)", (list.length - limit).toLocaleString())}
        </button>
      )}
    </div>
  );
}
