import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CompareButton, Empty, Loading, Notes, PageHead, Select } from "../components/ui";
import { useData, type LeidenRow, type Meta, type RankRow, type SearchRow } from "../lib/data";
import { countryName, downloadText, fmtDec, fmtInt, fmtPct, toCSV } from "../lib/format";
import { AGENCY_FULL, AGENCY_SOURCE_URL, FIELD_KO, GRAS_CAT_KO, LEIDEN_IND } from "../lib/labels";

const CONTINENT: [string, string][] = [["", "전체 지역"], ["asia", "아시아"], ["europe", "유럽"], ["americas", "아메리카"], ["oceania", "오세아니아"], ["africa", "아프리카"]];

function Change({ r }: { r: RankRow }) {
  if (r.m) return <span className="text-[11px] text-gold">방법 변경</span>;
  if (r.c == null) return <span className="text-ink-muted">–</span>;
  if (r.c === 0) return <span className="text-ink-muted num">0</span>;
  return <span className={`num ${r.c > 0 ? "text-navy" : "text-burgundy"}`}>{r.c > 0 ? `▲${r.c}` : `▼${-r.c}`}</span>;
}

export default function Rankings() {
  const [sp, setSp] = useSearchParams();
  const { data: meta } = useData<Meta>("meta.json");
  const { data: search } = useData<SearchRow[]>("search.json");
  const names = useMemo(() => new Map((search ?? []).map((s) => [s[0], s])), [search]);
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); if (k !== "page") n.delete("page"); setSp(n, { replace: true }); };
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
  const path = a === "leiden"
    ? `leiden/${meta.leiden.field_slugs[field]}/${cnt}/${period.replace("–", "-")}.json`
    : a === "gras" ? `rankings/arwu_gras/${sub}/${ed}.json` : `rankings/${a}/${ed}.json`;

  const subjOpts: [string, string][] = Object.entries(meta.gras_subjects)
    .sort((x, y) => x[1].cat_code.localeCompare(y[1].cat_code) || x[1].en.localeCompare(y[1].en))
    .map(([k, v]) => [k, `${GRAS_CAT_KO[v.cat] ?? v.cat} · ${v.en}`]);

  return (
    <div>
      <PageHead kicker="RANKINGS" title="대학평가">평가기관이 발표한 결과를 기관별로 그대로 본다.</PageHead>
      <div className="mt-5 flex flex-wrap gap-3 items-end">
        <Select label="평가" value={a} onChange={(v) => { const n = new URLSearchParams(); n.set("a", v); setSp(n, { replace: true }); }}
          options={[["arwu", AGENCY_FULL.arwu], ["the", AGENCY_FULL.the], ["gras", AGENCY_FULL.arwu_gras], ["cwur", AGENCY_FULL.cwur], ["leiden", AGENCY_FULL.leiden], ["joongang", AGENCY_FULL.joongang], ["hankyung", AGENCY_FULL.hankyung]].filter(([k]) => k === "gras" || meta.agency_editions[k]?.length) as [string, string][]} />
        {a === "gras" && <Select label="학문" value={sub} onChange={(v) => set("sub", v)} options={subjOpts} className="max-w-[18rem]" />}
        {a !== "leiden" && <Select label="평가 연도" value={String(ed)} onChange={(v) => set("ed", v)} options={[...eds].reverse().map((e) => [String(e), `${e}년판`])} />}
        {a === "leiden" && (
          <>
            <Select label="분야" value={field} onChange={(v) => set("f", v)} options={meta.leiden.fields.map((f) => [f, FIELD_KO[f] ?? f])} />
            <Select label="논문 기간" value={period} onChange={(v) => set("p", v)} options={[...meta.leiden.periods].reverse().map((p) => [p, p])} />
            <Select label="계산 방식" value={cnt} onChange={(v) => set("cnt", v)} options={[["frac", "분수 계산"], ["full", "전체 계산"]]} />
            <Select label="정렬 지표" value={ind} onChange={(v) => set("ind", v)} options={Object.entries(LEIDEN_IND).map(([k, v]) => [k, v.ko])} />
          </>
        )}
        {!["joongang", "hankyung"].includes(a) && <Select label="지역" value={sp.get("cont") ?? ""} onChange={(v) => set("cont", v)} options={CONTINENT} />}
        {!["joongang", "hankyung"].includes(a) && <Select label="나라" value={sp.get("c") ?? ""} onChange={(v) => set("c", v)}
          options={[["", "전체"], ...Object.entries(meta.countries).sort((x, y) => x[1].ko.localeCompare(y[1].ko, "ko")).map(([k, v]) => [k, v.ko] as [string, string])]} />}
        <label className="inline-flex flex-col gap-1 text-[12px] text-ink-muted">대학 이름
          <input value={sp.get("q") ?? ""} onChange={(e) => set("q", e.target.value)} placeholder="이름으로 거르기"
            className="h-9 rounded border border-ivory-line bg-white px-2 text-[14px] w-44" />
        </label>
      </div>
      <Table key={path} path={path} kind={a} meta={meta} names={names} ind={ind} limit={limit} setLimit={setLimit}
        cont={sp.get("cont") ?? ""} country={sp.get("c") ?? ""} q={sp.get("q") ?? ""} ed={ed} sub={sub}
        caption={a === "leiden" ? `${FIELD_KO[field]} · ${period} · ${cnt === "frac" ? "분수" : "전체"} 계산` : a === "gras" ? `${meta.gras_subjects[sub]?.en} ${ed}` : `${ed}년판`} />
    </div>
  );
}

function Table({ path, kind, meta, names, ind, limit, setLimit, cont, country, q, ed, sub, caption }: {
  path: string; kind: string; meta: Meta; names: Map<string, SearchRow>; ind: string; limit: number; setLimit: (n: number) => void;
  cont: string; country: string; q: string; ed: number; sub: string; caption: string;
}) {
  const { data, loading, error } = useData<(RankRow | LeidenRow)[]>(path);
  const rows = useMemo(() => {
    if (!data) return [];
    const nq = q.trim().toLowerCase().replace(/\s/g, "");
    let r = data.filter((x) => {
      const n = names.get(x.id);
      const iso = n?.[3] ?? null;
      if (country && iso !== country) return false;
      if (cont && meta.countries[iso ?? ""]?.continent !== cont) return false;
      if (nq && !`${n?.[1] ?? ""}${n?.[2] ?? ""}${(n?.[5] ?? []).join("")}`.toLowerCase().replace(/\s/g, "").includes(nq)) return false;
      return true;
    });
    if (kind === "leiden") r = [...r].sort((x, y) => ((y as LeidenRow)[ind as keyof LeidenRow] as number) - ((x as LeidenRow)[ind as keyof LeidenRow] as number));
    return r;
  }, [data, names, country, cont, q, kind, ind, meta]);

  if (loading) return <Loading />;
  if (error || !data) return <Empty>이 조합의 자료가 없습니다.</Empty>;
  const src = kind === "leiden" ? "leiden" : kind === "gras" ? "arwu_gras" : kind;
  const hasScore = kind !== "leiden" && (data as RankRow[]).some((r) => r.s != null);
  const name = (id: string) => { const n = names.get(id); return { ko: n?.[1] ?? n?.[2] ?? id, en: n?.[1] ? n?.[2] : null, iso: n?.[3] ?? null }; };
  const fmt = (k: string, v: number) => (LEIDEN_IND[k]?.fmt === "pct" ? fmtPct(v) : LEIDEN_IND[k]?.fmt === "dec" ? fmtDec(v) : fmtInt(v));

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
        <p className="text-[13px] text-ink-soft"><b className="text-navy">{caption}</b> · <span className="num">{rows.length.toLocaleString()}</span>개 대학</p>
        {kind === "leiden" && (
          <button className="text-[12px] underline text-navy" onClick={() => downloadText(`leiden-${caption}.csv`, toCSV([
            ["university", "country", ...Object.keys(LEIDEN_IND), "source"],
            ...rows.map((r) => { const n = name(r.id); return [n.en ?? n.ko, n.iso, ...Object.keys(LEIDEN_IND).map((k) => (r as LeidenRow)[k as keyof LeidenRow] as number), "CWTS Leiden Ranking Traditional Edition 2026, CC BY 4.0"]; }),
          ]))}>CSV 내려받기</button>
        )}
      </div>
      <div className="scroll-x">
        <table className="data min-w-[640px]">
          <thead>
            <tr>
              {kind !== "leiden" && <th className="w-20">순위</th>}
              <th>대학</th>
              <th>나라</th>
              {kind === "leiden" ? (
                <>
                  <th className={`text-right ${ind === "Pt10" ? "text-navy" : ""}`}>{LEIDEN_IND.Pt10.ko}</th>
                  <th className={`text-right ${ind === "PPt10" ? "text-navy" : ""}`}>{LEIDEN_IND.PPt10.ko}</th>
                  <th className={`text-right ${ind === "P" ? "text-navy" : ""}`}>{LEIDEN_IND.P.ko}</th>
                  {!["Pt10", "PPt10", "P"].includes(ind) && <th className="text-right text-navy">{LEIDEN_IND[ind].ko}</th>}
                </>
              ) : (
                <>
                  {hasScore && <th className="text-right">점수</th>}
                  <th className="text-right">전년</th>
                  <th className="text-right">변동</th>
                </>
              )}
              <th className="w-16"><span className="sr-only">비교</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, limit).map((r) => {
              const n = name(r.id);
              return (
                <tr key={r.id + ((r as RankRow).r ?? "")}>
                  {kind !== "leiden" && <td className="num font-medium text-navy">{(r as RankRow).r}</td>}
                  <td>
                    <Link to={`/u/${r.id}`} className="hover:underline font-medium">{n.ko}</Link>
                    {n.en && <span className="block text-[12px] text-ink-muted">{n.en}</span>}
                  </td>
                  <td className="text-ink-soft whitespace-nowrap">{countryName(meta, n.iso)}</td>
                  {kind === "leiden" ? (
                    <>
                      <td className="num text-right">{fmtInt((r as LeidenRow).Pt10)}</td>
                      <td className="num text-right">{fmtPct((r as LeidenRow).PPt10)}</td>
                      <td className="num text-right">{fmtInt((r as LeidenRow).P)}</td>
                      {!["Pt10", "PPt10", "P"].includes(ind) && <td className="num text-right">{fmt(ind, (r as LeidenRow)[ind as keyof LeidenRow] as number)}</td>}
                    </>
                  ) : (
                    <>
                      {hasScore && <td className="num text-right">{(r as RankRow).s ?? "–"}</td>}
                      <td className="num text-right text-ink-soft">{(r as RankRow).p ?? "–"}</td>
                      <td className="text-right"><Change r={r as RankRow} /></td>
                    </>
                  )}
                  <td className="text-right"><CompareButton id={r.id} small /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {rows.length > limit && <button className="mt-4 w-full h-10 rounded border border-ivory-line text-[14px] text-navy" onClick={() => setLimit(limit + 200)}>더 보기 ({(rows.length - limit).toLocaleString()}개 남음)</button>}
      {rows.length === 0 && <Empty>조건에 맞는 대학이 없습니다.</Empty>}
      <Notes>
        {kind === "leiden" ? (
          <>
            <p>라이덴 랭킹은 종합점수·순위를 내지 않는다. 표는 고른 지표값이 큰 순서로 늘어놓았을 뿐이다.</p>
            <p>{meta.methodology.leiden.counting_note}</p>
            <p>출처: CWTS Leiden Ranking Traditional Edition 2026 (CC BY 4.0). <a className="underline" href={AGENCY_SOURCE_URL.leiden(2026)}>공식 화면</a></p>
          </>
        ) : (
          <>
            <p>순위·점수는 평가기관 발표값이다. 구간(예: 101-150)은 발표 그대로 적고 한 숫자로 바꾸지 않는다.</p>
            <p>변동은 바로 앞 판과 비교해 두 해 모두 개별 순위일 때만 적는다. 방법론이 바뀐 판에는 '방법 변경'으로 표시하고 계산하지 않는다.</p>
            <p>출처: <a className="underline" href={AGENCY_SOURCE_URL[kind === "gras" ? "arwu_gras" : kind](ed)}>{AGENCY_FULL[src]} 공식 화면</a>{kind === "gras" ? ` (${sub})` : ""}</p>
          </>
        )}
      </Notes>
    </div>
  );
}
