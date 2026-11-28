import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from "recharts";
import { Empty, Loading, Notes, PageHead, Section, Select, Tabs } from "../components/ui";
import { useData, useMany, type Corr, type Meta, type RankRow, type SearchRow } from "../lib/data";
import { countryName } from "../lib/format";
import { AGENCY_LABEL } from "../lib/labels";

const GROUP: Record<string, { ko: string; color: string }> = {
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

function Weights({ meta }: { meta: Meta }) {
  const rows = SHOWN.map((k) => ({ k, a: meta.methodology[k] })).filter((x) => x.a?.weights);
  return (
    <>
      <div className="space-y-5">
        {rows.map(({ k, a }) => {
          const g: Record<string, number> = {};
          for (const it of a.weights!.items) g[it.group] = (g[it.group] ?? 0) + it.w;
          const parts = Object.entries(g).sort((x, y) => y[1] - x[1]);
          return (
            <figure key={k}>
              <figcaption className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
                <span className="font-bold text-navy text-[14px]">{a.name_ko}</span>
                <span className="text-[11px] text-ink-muted">{a.weights!.editions}</span>
              </figcaption>
              <div className="flex h-8 w-full gap-[2px]" role="img" aria-label={`${a.name_ko} 가중치: ${parts.map(([gk, w]) => `${GROUP[gk]?.ko} ${w}%`).join(", ")}`}>
                {parts.map(([gk, w]) => (
                  <div key={gk} className="h-full first:rounded-l last:rounded-r flex items-center justify-center text-[11px] text-white overflow-hidden"
                    style={{ width: `${w}%`, background: GROUP[gk]?.color }} title={`${GROUP[gk]?.ko} ${Math.round(w * 10) / 10}%`}>{w >= 8 ? `${Math.round(w)}%` : ""}</div>
                ))}
              </div>
              <details className="mt-1 text-[12px]"><summary className="text-ink-muted">＋ 지표 {a.weights!.items.length}개</summary>
                <table className="data mt-1 max-w-xl"><tbody>{a.weights!.items.map((it) => (
                  <tr key={it.key}><td><span className="inline-block h-2 w-2 rounded-sm mr-1.5" style={{ background: GROUP[it.group]?.color }} />{it.ko}</td><td className="text-ink-muted text-[11px]">{it.key}</td><td className="num text-right">{Math.round(it.w * 10) / 10}%</td></tr>
                ))}</tbody></table>
                {a.weights_note && <p className="text-ink-muted mt-1">{a.weights_note}</p>}
                {a.methodology_url && <a className="underline text-navy" href={a.methodology_url}>공식 방법론</a>}
              </details>
            </figure>
          );
        })}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink-soft">
        {Object.entries(GROUP).map(([k, g]) => <li key={k} className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: g.color }} />{g.ko}</li>)}
      </ul>
      <div className="mt-6 border-t border-ivory-line pt-4">
        <p className="font-bold text-navy text-[14px]">{meta.methodology.leiden.name_ko}</p>
        <p className="mt-1 text-[14px] text-ink-soft max-w-2xl">{meta.methodology.leiden.weights_note}</p>
      </div>
      <Notes>
        <p>가중치는 평가기관이 공식 방법론 페이지에 밝힌 값을 옮겼고, 지표를 성격별로 묶은 것은 이 서비스의 분류다. 각 기관의 지표를 같은 기준으로 다시 평가하지 않는다.</p>
        <p>ARWU 학문별 순위(GRAS)는 학문마다 가중치가 달라 한 막대로 그리지 않았다.</p>
      </Notes>
    </>
  );
}

function Timeline({ meta }: { meta: Meta }) {
  const items = Object.entries(meta.methodology)
    .filter(([k]) => ["arwu", "cwur", "leiden", "the", "joongang", "hankyung"].includes(k))
    .flatMap(([k, a]) => a.changes.map((c) => ({ ...c, ag: k, name: a.name_ko }))).sort((a, b) => a.edition - b.edition);
  return (
    <ol className="relative border-l-2 border-ivory-line ml-2">
      {items.map((c, i) => (
        <li key={i} className="ml-4 pb-4">
          <span className={`absolute -left-[6px] mt-1.5 h-2.5 w-2.5 rounded-full ${c.break ? "bg-gold" : "bg-ivory-line"}`} />
          <p className="text-[13px]"><b className="num text-navy">{c.edition}</b> <span className="text-ink-muted">{c.name}</span>{c.break && <span className="ml-1 text-[11px] text-gold">시계열 단절</span>}</p>
          <p className="text-[14px]">{c.ko}</p>
        </li>
      ))}
    </ol>
  );
}

function SameUniv({ meta }: { meta: Meta }) {
  const { data: corr } = useData<Corr[]>("analysis/rank_correlation.json");
  const { data: search } = useData<SearchRow[]>("search.json");
  const [ed, setEd] = useState<string | null>(null);
  const [pair, setPair] = useState("arwu|the");
  const names = useMemo(() => new Map((search ?? []).map((s) => [s[0], s])), [search]);
  if (!corr || !search) return <Loading />;
  const pairs = [...new Set(corr.map((x) => x.pair.join("|")))];
  const pk = pairs.includes(pair) ? pair : pairs[0];
  const cs = corr.filter((x) => x.pair.join("|") === pk);
  if (!cs.length) return <Empty>비교할 공통 표본이 없다.</Empty>;
  const c = cs.find((x) => String(x.edition) === ed) ?? cs.at(-1)!;
  const [A1, A2] = c.pair.map((x) => AGENCY_LABEL[x]);
  const pts = c.pts.map(([id, a, b]) => ({ id, a, b, kr: names.get(id)?.[3] === "KR", name: names.get(id)?.[1] ?? names.get(id)?.[2] ?? id, iso: names.get(id)?.[3] ?? null }));
  const gaps = [...pts].sort((x, y) => Math.abs(Math.log(y.b / y.a)) - Math.abs(Math.log(x.b / x.a))).slice(0, 10);
  return (
    <>
      <div className="flex flex-wrap items-end gap-3 mb-3">
        <Select label="비교" value={pk} onChange={(v) => { setPair(v); setEd(null); }} options={pairs.map((k) => [k, k.split("|").map((x) => AGENCY_LABEL[x]).join(" · ")] as [string, string])} />
        <Select label="판" value={String(c.edition)} onChange={setEd} options={[...cs].reverse().map((x) => [String(x.edition), `${x.edition}년판`])} />
        <p className="text-[15px]">스피어만 순위 상관 <b className="num text-navy text-[22px]">{c.rho}</b> <span className="text-[12px] text-ink-muted">공통 {c.n}개 대학</span></p>
      </div>
      <div className="h-[360px]"><ResponsiveContainer>
        <ScatterChart margin={{ top: 10, right: 16, bottom: 18, left: 4 }}>
          <CartesianGrid stroke="var(--grid)" />
          <XAxis type="number" dataKey="a" name={A1} reversed scale="log" domain={[1, "auto"]} allowDataOverflow tick={{ fontSize: 11, fill: "var(--ink-muted)" }} label={{ value: `${A1} 순위`, position: "insideBottom", offset: -10, fontSize: 12, fill: "var(--ink-soft)" }} />
          <YAxis type="number" dataKey="b" name={A2} reversed scale="log" domain={[1, "auto"]} allowDataOverflow tick={{ fontSize: 11, fill: "var(--ink-muted)" }} width={44} label={{ value: `${A2} 순위`, angle: -90, position: "insideLeft", fontSize: 12, fill: "var(--ink-soft)" }} />
          <ZAxis range={[46, 46]} />
          <Tooltip cursor={false} content={({ payload }) => payload?.[0] ? (
            <div className="rounded border border-ivory-line bg-white px-2 py-1 text-[12px] shadow-sm"><b>{(payload[0].payload as { name: string }).name}</b><br />{A1} {(payload[0].payload as { a: number }).a}위 · {A2} {(payload[0].payload as { b: number }).b}위</div>) : null} />
          <Scatter data={pts.filter((p) => !p.kr)} fill="var(--s1)" fillOpacity={0.7} />
          <Scatter data={pts.filter((p) => p.kr)} fill="var(--burgundy)" />
        </ScatterChart>
      </ResponsiveContainer></div>
      <p className="text-[12px] text-ink-soft"><span className="inline-block h-2.5 w-2.5 rounded-full mr-1 align-middle" style={{ background: "var(--s1)" }} />대학 <span className="inline-block h-2.5 w-2.5 rounded-full ml-3 mr-1 align-middle" style={{ background: "var(--burgundy)" }} />한국 대학 · 오른쪽 위로 갈수록 두 평가 모두 높다</p>
      <h3 className="mt-6 font-bold text-navy text-[15px]">두 평가의 순위 차이가 큰 대학</h3>
      <div className="scroll-x"><table className="data mt-2 min-w-[480px]">
        <thead><tr><th>대학</th><th>나라</th><th className="text-right">{A1}</th><th className="text-right">{A2}</th></tr></thead>
        <tbody>{gaps.map((p) => <tr key={p.id}><td><Link className="hover:underline" to={`/u/${p.id}`}>{p.name}</Link></td><td>{countryName(meta, p.iso)}</td><td className="num text-right">{p.a}</td><td className="num text-right">{p.b}</td></tr>)}</tbody>
      </table></div>
      <Notes>
        <p>같은 판 연도에 두 평가 모두에서 개별 순위(구간이 아닌 순위)를 받은 대학만 쓴다. 구간 순위는 순서를 정할 수 없어 뺐다. 두 축 모두 로그 눈금.</p>
        <p>차이는 두 순위의 비(로그)로 정렬했다. 어느 평가가 맞는지를 뜻하지 않는다. 두 평가는 지표와 가중치가 다르다.</p>
      </Notes>
    </>
  );
}

function KoreaTable({ meta }: { meta: Meta }) {
  const AGS = ["joongang", "hankyung", "arwu", "the", "cwur"].filter((a) => meta.agency_editions[a]?.length);
  const eds = AGS.map((a) => meta.agency_editions[a].at(-1)!);
  const { data: tabs } = useMany<RankRow[]>(AGS.map((a, i) => `rankings/${a}/${eds[i]}.json`));
  const { data: search } = useData<SearchRow[]>("search.json");
  if (tabs.length < AGS.length || tabs.some((t) => !t) || !search) return <Loading />;
  const names = new Map(search.map((s) => [s[0], s]));
  const maps = (tabs as RankRow[][]).map((t) => new Map(t.map((r) => [r.id, r])));
  const ids = [...new Set([...(tabs[0] as RankRow[]), ...((tabs[1] as RankRow[]) ?? [])].map((r) => r.id))];
  ids.sort((x, y) => ((maps[0].get(x)?.lo ?? 999) - (maps[0].get(y)?.lo ?? 999)) || ((maps[1]?.get(x)?.lo ?? 999) - (maps[1]?.get(y)?.lo ?? 999)));
  return (
    <>
      <div className="scroll-x"><table className="data min-w-[640px]">
        <thead><tr><th>대학</th>{AGS.map((a, i) => <th key={a} className="text-right whitespace-nowrap">{AGENCY_LABEL[a]} {eds[i]}</th>)}</tr></thead>
        <tbody>{ids.slice(0, 40).map((id) => (
          <tr key={id}><td className="whitespace-nowrap"><Link className="hover:underline" to={`/u/${id}`}>{names.get(id)?.[1] ?? id}</Link></td>
            {maps.map((m, i) => <td key={i} className="num text-right">{m.get(id)?.r ?? "–"}</td>)}</tr>
        ))}</tbody>
      </table></div>
      <Notes>
        <p>중앙일보는 종합평가 상위 30위만, 한경은 상위 114위만 공개한다. KAIST·POSTECH 등은 중앙일보 종합평가 대상이 아니다. '–'는 그 평가의 공개 순위에 없다는 뜻이다.</p>
        <p>국내 평가는 국내 대학끼리의 순위, 국제 평가는 세계 순위라 숫자를 직접 비교하지 않는다. 순서가 얼마나 같은지만 본다.</p>
      </Notes>
    </>
  );
}

function BreakEffect({ meta }: { meta: Meta }) {
  const brks = meta.methodology.cwur.changes.filter((c) => c.break).map((c) => c.edition);
  const [ed, setEd] = useState(String(brks.at(-1)));
  const { data: tabs } = useMany<RankRow[]>([`rankings/cwur/${Number(ed) - 1}.json`, `rankings/cwur/${ed}.json`]);
  const { data: search } = useData<SearchRow[]>("search.json");
  if (!tabs[0] || !tabs[1] || !search) return <Loading />;
  const names = new Map(search.map((s) => [s[0], s]));
  const prev = new Map(tabs[0].filter((r) => r.lo && r.hi === r.lo).map((r) => [r.id, r.lo!]));
  const moves = tabs[1].filter((r) => r.lo && r.hi === r.lo && prev.has(r.id) && prev.get(r.id)! <= 500)
    .map((r) => ({ id: r.id, a: prev.get(r.id)!, b: r.lo!, d: prev.get(r.id)! - r.lo! })).sort((x, y) => Math.abs(y.d) - Math.abs(x.d)).slice(0, 12);
  return (
    <>
      <Select label="CWUR 방법론이 바뀐 판" value={ed} onChange={setEd} options={brks.map((b) => [String(b), `${b - 1} → ${b}`])} />
      <p className="mt-2 text-[13px] text-ink-soft">{meta.methodology.cwur.changes.find((c) => String(c.edition) === ed)?.ko}</p>
      <div className="scroll-x"><table className="data mt-3 min-w-[480px]">
        <thead><tr><th>대학</th><th>나라</th><th className="text-right">{Number(ed) - 1}</th><th className="text-right">{ed}</th><th className="text-right">차이</th></tr></thead>
        <tbody>{moves.map((m) => <tr key={m.id}><td><Link className="hover:underline" to={`/u/${m.id}`}>{names.get(m.id)?.[1] ?? names.get(m.id)?.[2]}</Link></td><td>{countryName(meta, names.get(m.id)?.[3] ?? null)}</td>
          <td className="num text-right">{m.a}</td><td className="num text-right">{m.b}</td><td className={`num text-right ${m.d > 0 ? "text-navy" : "text-burgundy"}`}>{m.d > 0 ? `▲${m.d}` : `▼${-m.d}`}</td></tr>)}</tbody>
      </table></div>
      <Notes><p>방법론이 바뀐 해의 큰 변동이 대학의 실제 변화 때문인지, 평가 방법 변경 때문인지는 이 자료만으로 가를 수 없다. 직전 판 500위 안이었던 대학만 비교했다.</p></Notes>
    </>
  );
}

export default function Methodology() {
  const [sp, setSp] = useSearchParams();
  const tab = sp.get("tab") ?? "weights";
  const { data: meta } = useData<Meta>("meta.json");
  return (
    <div>
      <PageHead kicker="METHODOLOGY" title="평가의 해부">평가기관마다 무엇을 얼마나 재는지가 다르고, 그래서 같은 대학의 순위도 달라진다.</PageHead>
      <div className="mt-4"><Tabs value={tab} onChange={(t) => setSp({ tab: t }, { replace: true })}
        items={[["weights", "지표와 가중치"], ["compare", "같은 대학, 다른 평가"], ["changes", "방법론 변경의 역사"]]} /></div>
      {!meta ? <Loading /> : tab === "weights" ? (
        <Section title="평가기관별 지표 가중치"><Weights meta={meta} /></Section>
      ) : tab === "compare" ? (
        <>
          <Section title="평가기관 사이의 순위 상관"><SameUniv meta={meta} /></Section>
          <Section title="한국 대학, 국내 평가와 국제 평가"><KoreaTable meta={meta} /></Section>
        </>
      ) : (
        <>
          <Section title="방법론 변경 연표"><Timeline meta={meta} /></Section>
          <Section title="방법론이 바뀐 해에 순위가 크게 움직인 대학 (CWUR)"><BreakEffect meta={meta} /></Section>
        </>
      )}
    </div>
  );
}
