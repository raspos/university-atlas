import { useTranslation, Link } from "../lib/i18n";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CompareButton, Delta, Empty, Loading, Notes, PageHead, SearchInput, Segmented, Select } from "../components/ui";
import { useData, type LeidenRow, type Meta, type RankRow, type SearchRow } from "../lib/data";
import { countryName, downloadText, fmtDec, fmtInt, fmtPct, toCSV } from "../lib/format";
import { AGENCY_FULL, AGENCY_LABEL, AGENCY_SOURCE_URL, FIELD_KO, GRAS_CAT_KO, LEIDEN_IND } from "../lib/labels";

const CONTINENT: readonly (readonly [string, string])[] = [
  ["", "전체 지역"],
  ["asia", "아시아"],
  ["europe", "유럽"],
  ["americas", "아메리카"],
  ["oceania", "오세아니아"],
  ["africa", "아프리카"],
];

function Change({ r }: { r: RankRow }) {
  const { tr } = useTranslation();
  if (r.m) return <span className="text-[11px] font-medium text-warn">{tr("방법 변경")}</span>;
  if (r.c == null) return <span className="text-ink-faint">–</span>;
  if (r.c === 0) return <span className="text-ink-faint num">0</span>;
  return <Delta value={r.c} />;
}

export default function Rankings() {
  const { tr } = useTranslation();
  const [sp, setSp] = useSearchParams();
  const { data: meta } = useData<Meta>("meta.json");
  const { data: search } = useData<SearchRow[]>("search.json");
  const names = useMemo(() => new Map((search ?? []).map((s) => [s[0], s])), [search]);

  const set = (k: string, v: string) => {
    const n = new URLSearchParams(sp);
    if (v) n.set(k, v);
    else n.delete(k);
    if (k !== "page") n.delete("page");
    setSp(n, { replace: true });
  };

  const a = sp.get("a") ?? "arwu";
  const [limit, setLimit] = useState(100);
  if (!meta) return <Loading />;

  const eds = a === "gras" ? meta.gras_subjects[sp.get("sub") ?? "AS0210"]?.editions ?? [] : meta.agency_editions[a] ?? [];
  const ed = Number(sp.get("ed") ?? eds.at(-1));
  const sub = sp.get("sub") ?? "AS0210";
  const field = sp.get("f") ?? "All sciences";
  const period = sp.get("p") ?? meta.leiden.periods.at(-1)!;
  const cnt = sp.get("cnt") ?? "frac";
  const ind = sp.get("ind") ?? "Pt10";

  const path =
    a === "leiden"
      ? `leiden/${meta.leiden.field_slugs[field]}/${cnt}/${period.replace("–", "-")}.json`
      : a === "gras"
        ? `rankings/arwu_gras/${sub}/${ed}.json`
        : `rankings/${a}/${ed}.json`;

  const subjOpts: [string, string][] = Object.entries(meta.gras_subjects)
    .sort((x, y) => x[1].cat_code.localeCompare(y[1].cat_code) || x[1].en.localeCompare(y[1].en))
    .map(([k, v]) => [k, `${tr(GRAS_CAT_KO[v.cat] ?? v.cat)} · ${v.en}`]);

  const agencies = (["arwu", "the", "gras", "cwur", "leiden", "joongang", "hankyung"] as const).filter(
    (k) => k === "gras" || meta.agency_editions[k]?.length,
  );

  return (
    <div>
      <PageHead
        title={tr("국내외 대학평가")}
        right={
          <Segmented
            value={a}
            onChange={(v) => {
              const n = new URLSearchParams();
              n.set("a", v);
              const lang = sp.get("lang");
              if (lang) n.set("lang", lang);
              setSp(n, { replace: true });
            }}
            ariaLabel={tr("평가")}
            items={agencies.map((k) => ({
              value: k,
              label: k === "gras" ? "ARWU 학문별" : AGENCY_LABEL[k] ?? k,
            }))}
          />
        }
      />

      <div className="mt-4 flex flex-wrap gap-2.5 items-end">
        {a === "gras" && (
          <Select label={tr("학문")} value={sub} onChange={(v) => set("sub", v)} options={subjOpts} className="max-w-[18rem]" />
        )}
        {a !== "leiden" && (
          <Select
            label={tr("평가 연도")}
            value={String(ed)}
            onChange={(v) => set("ed", v)}
            options={[...eds].reverse().map((e) => [String(e), tr("{0}년판", e)])}
          />
        )}
        {a === "leiden" && (
          <>
            <Select
              label={tr("분야")}
              value={field}
              onChange={(v) => set("f", v)}
              options={meta.leiden.fields.map((f) => [f, FIELD_KO[f] ?? f])}
            />
            <Select
              label={tr("논문 기간")}
              value={period}
              onChange={(v) => set("p", v)}
              options={[...meta.leiden.periods].reverse().map((p) => [p, p])}
            />
            <Select
              label={tr("계산 방식")}
              value={cnt}
              onChange={(v) => set("cnt", v)}
              options={[
                ["frac", "분수 계산"],
                ["full", "전체 계산"],
              ]}
            />
            <Select
              label={tr("정렬 지표")}
              value={ind}
              onChange={(v) => set("ind", v)}
              options={Object.entries(LEIDEN_IND).map(([k, v]) => [k, v.ko])}
            />
          </>
        )}
        {!["joongang", "hankyung"].includes(a) && (
          <Select label={tr("지역")} value={sp.get("cont") ?? ""} onChange={(v) => set("cont", v)} options={CONTINENT} />
        )}
        {!["joongang", "hankyung"].includes(a) && (
          <Select
            label={tr("나라")}
            value={sp.get("c") ?? ""}
            onChange={(v) => set("c", v)}
            options={[
              ["", "전체"],
              ...Object.entries(meta.countries)
                .sort((x, y) => x[1].ko.localeCompare(y[1].ko, "ko"))
                .map(([k, v]) => [k, v.ko] as [string, string]),
            ]}
          />
        )}
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-medium text-ink-muted">{tr("대학 이름")}</span>
          <SearchInput
            value={sp.get("q") ?? ""}
            onChange={(v) => set("q", v)}
            placeholder={tr("이름으로 거르기")}
            className="w-44"
          />
        </div>
      </div>

      <Table
        key={path}
        path={path}
        kind={a}
        meta={meta}
        names={names}
        ind={ind}
        limit={limit}
        setLimit={setLimit}
        cont={sp.get("cont") ?? ""}
        country={sp.get("c") ?? ""}
        q={sp.get("q") ?? ""}
        ed={ed}
        sub={sub}
        caption={
          a === "leiden"
            ? tr("{0} · {1} · {2} 계산", FIELD_KO[field], period, cnt === "frac" ? "분수" : "전체")
            : a === "gras"
              ? `${meta.gras_subjects[sub]?.en} ${ed}`
              : tr("{0}년판", ed)
        }
      />
    </div>
  );
}

function Table({
  path,
  kind,
  meta,
  names,
  ind,
  limit,
  setLimit,
  cont,
  country,
  q,
  ed,
  sub,
  caption,
}: {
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
    if (!data) return [];
    const nq = q.trim().toLowerCase().replace(/\s/g, "");
    let r = data.filter((x) => {
      const n = names.get(x.id);
      const iso = n?.[3] ?? null;
      if (country && iso !== country) return false;
      if (cont && meta.countries[iso ?? ""]?.continent !== cont) return false;
      if (nq && !`${n?.[1] ?? ""}${n?.[2] ?? ""}${(n?.[5] ?? []).join("")}`.toLowerCase().replace(/\s/g, "").includes(nq)) {
        return false;
      }
      return true;
    });
    if (kind === "leiden") {
      r = [...r].sort(
        (x, y) => ((y as LeidenRow)[ind as keyof LeidenRow] as number) - ((x as LeidenRow)[ind as keyof LeidenRow] as number),
      );
    }
    return r;
  }, [data, names, country, cont, q, kind, ind, meta]);

  if (loading) return <Loading />;
  if (error || !data) return <Empty>{tr("이 조합의 자료가 없습니다.")}</Empty>;

  const src = kind === "leiden" ? "leiden" : kind === "gras" ? "arwu_gras" : kind;
  const hasScore = kind !== "leiden" && (data as RankRow[]).some((r) => r.s != null);
  const name = (id: string) => {
    const n = names.get(id);
    return { ko: n?.[1] ?? n?.[2] ?? id, en: n?.[1] ? n?.[2] : null, iso: n?.[3] ?? null };
  };
  const fmt = (k: string, v: number) =>
    LEIDEN_IND[k]?.fmt === "pct" ? fmtPct(v) : LEIDEN_IND[k]?.fmt === "dec" ? fmtDec(v) : fmtInt(v);

  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
        <p className="text-[12.5px] text-ink-soft">
          <b className="font-semibold text-ink">{caption}</b> · <span className="num">{rows.length.toLocaleString()}</span>
          {tr("개 대학")}
        </p>
        {kind === "leiden" && (
          <button
            type="button"
            className="text-[12px] underline text-ink-soft hover:text-ink"
            onClick={() =>
              downloadText(
                `leiden-${caption}.csv`,
                toCSV([
                  ["university", "country", ...Object.keys(LEIDEN_IND), "source"],
                  ...rows.map((r) => {
                    const n = name(r.id);
                    return [
                      n.en ?? n.ko,
                      n.iso,
                      ...Object.keys(LEIDEN_IND).map((k) => (r as LeidenRow)[k as keyof LeidenRow] as number),
                      "CWTS Leiden Ranking Traditional Edition 2026, CC BY 4.0",
                    ];
                  }),
                ]),
              )
            }
          >
            {tr("CSV 내려받기")}
          </button>
        )}
      </div>

      <div className="scroll-x border-t border-line">
        <table className="data min-w-[640px]">
          <thead>
            <tr>
              {kind !== "leiden" && <th className="w-20">{tr("순위")}</th>}
              <th>{tr("대학")}</th>
              <th>{tr("나라")}</th>
              {kind === "leiden" ? (
                <>
                  <th className={`text-right ${ind === "Pt10" ? "text-ink font-semibold" : ""}`}>{tr(LEIDEN_IND.Pt10.ko)}</th>
                  <th className={`text-right ${ind === "PPt10" ? "text-ink font-semibold" : ""}`}>{tr(LEIDEN_IND.PPt10.ko)}</th>
                  <th className={`text-right ${ind === "P" ? "text-ink font-semibold" : ""}`}>{tr(LEIDEN_IND.P.ko)}</th>
                  {!["Pt10", "PPt10", "P"].includes(ind) && (
                    <th className="text-right text-ink font-semibold">{tr(LEIDEN_IND[ind].ko)}</th>
                  )}
                </>
              ) : (
                <>
                  {hasScore && <th className="text-right">{tr("점수")}</th>}
                  <th className="text-right">{tr("전년")}</th>
                  <th className="text-right">{tr("변동")}</th>
                </>
              )}
              <th className="w-16">
                <span className="sr-only">{tr("비교")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, limit).map((r) => {
              const n = name(r.id);
              return (
                <tr key={r.id + ((r as RankRow).r ?? "")}>
                  {kind !== "leiden" && <td className="num font-semibold text-ink">{(r as RankRow).r}</td>}
                  <td>
                    <Link to={`/u/${r.id}`} className="font-medium text-ink hover:text-accent hover:underline">
                      {tr(n.ko)}
                    </Link>
                    {n.en && <span className="block text-[11.5px] text-ink-muted">{n.en}</span>}
                  </td>
                  <td className="text-ink-soft whitespace-nowrap">{tr(countryName(meta, n.iso))}</td>
                  {kind === "leiden" ? (
                    <>
                      <td className="num text-right">{fmtInt((r as LeidenRow).Pt10)}</td>
                      <td className="num text-right">{fmtPct((r as LeidenRow).PPt10)}</td>
                      <td className="num text-right">{fmtInt((r as LeidenRow).P)}</td>
                      {!["Pt10", "PPt10", "P"].includes(ind) && (
                        <td className="num text-right">{fmt(ind, (r as LeidenRow)[ind as keyof LeidenRow] as number)}</td>
                      )}
                    </>
                  ) : (
                    <>
                      {hasScore && <td className="num text-right">{(r as RankRow).s ?? "–"}</td>}
                      <td className="num text-right text-ink-muted">{(r as RankRow).p ?? "–"}</td>
                      <td className="text-right">
                        <Change r={r as RankRow} />
                      </td>
                    </>
                  )}
                  <td className="text-right">
                    <CompareButton id={r.id} small />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {rows.length > limit && (
        <button
          type="button"
          className="mt-3 w-full h-9 rounded-md border border-line bg-subtle/60 text-[13px] font-medium text-ink-soft hover:text-ink hover:bg-muted transition-colors"
          onClick={() => setLimit(limit + 200)}
        >
          {tr("더 보기 ({0}개 남음)", (rows.length - limit).toLocaleString())}
        </button>
      )}
      {rows.length === 0 && <Empty>{tr("조건에 맞는 대학이 없습니다.")}</Empty>}

      <Notes>
        {kind === "leiden" ? (
          <>
            <p>{tr("라이덴 랭킹은 종합점수·순위를 내지 않는다. 표는 고른 지표값이 큰 순서로 늘어놓았을 뿐이다.")}</p>
            <p>{tr(meta.methodology.leiden.counting_note)}</p>
            <p>
              {tr("출처: CWTS Leiden Ranking Traditional Edition 2026 (CC BY 4.0). ")}
              <a className="underline" href={AGENCY_SOURCE_URL.leiden(2026)}>
                {tr("공식 화면")}
              </a>
            </p>
          </>
        ) : (
          <>
            <p>{tr("순위·점수는 평가기관 발표값이다. 구간(예: 101-150)은 발표 그대로 적고 한 숫자로 바꾸지 않는다.")}</p>
            <p>
              {tr("출처: ")}
              <a className="underline" href={AGENCY_SOURCE_URL[kind === "gras" ? "arwu_gras" : kind](ed)}>
                {tr("{0} 공식 화면", AGENCY_FULL[src])}
              </a>
              {kind === "gras" ? ` (${sub})` : ""}
            </p>
          </>
        )}
      </Notes>
    </div>
  );
}
