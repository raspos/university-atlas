import { Fragment, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import DomainBars, { DomainLegend } from "../components/DomainBars";
import AtlasEvidence, { type EvidenceTab } from "../components/AtlasEvidence";
import { Empty, Loading, Notes, Section, Select } from "../components/ui";
import { MODEL_KO, isPublic, typeOf, type Model, type Ranking, type Gap } from "../lib/atlas";
import { useData } from "../lib/data";
import Simulator from "./Simulator";

function Change({ cur, prev }: { cur: number; prev: number | null }) {
  if (prev == null) return <span className="text-[12px] text-ink-muted">신규</span>;
  const delta = prev - cur;
  return <span className={`num ${delta > 0 ? "text-navy" : delta < 0 ? "text-burgundy" : "text-ink-muted"}`}>{delta > 0 ? `▲${delta}` : delta < 0 ? `▼${-delta}` : "–"}</span>;
}
const GAP_NAMES: Record<string, string> = { hankyung_2025: "INUE·한경 2025", joongang_2026: "중앙일보 2026", joongang_2025: "중앙일보 2025", the_2026: "THE 2026", arwu_2026: "ARWU 2026", cwur_2026: "CWUR 2026" };

const UNIVERSITY_TYPES = [
  { key: "", value: "", label: "전체 대학" },
  { key: "general", value: "일반", label: "종합·일반대학" },
  { key: "science", value: "과학기술 특성화", label: "과학기술 특성화" },
  { key: "branch", value: "분교", label: "분교" },
];

export default function AtlasHome() {
  const { data: R } = useData<Ranking>("atlas/ranking.json");
  const { data: M } = useData<Model>("atlas/model.json");
  const { data: G } = useData<Gap>("atlas/gap.json");
  const [model, setModel] = useState("consensus");
  const [estab, setEstab] = useState("");
  const [cap, setCap] = useState("");
  const [params, setParams] = useSearchParams();
  const selectedType = UNIVERSITY_TYPES.find(type => type.key === params.get("type")) ?? UNIVERSITY_TYPES[0];
  const kind = selectedType.value;
  const selectType = (key: string) => {
    setParams(current => { const next = new URLSearchParams(current); if (key) next.set("type", key); else next.delete("type"); return next; }, { replace: true });
    setEvidence(null);
    setLimit(100);
  };
  const [region, setRegion] = useState("");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(100);
  const [evidence, setEvidence] = useState<{ unit: string; tab: EvidenceTab } | null>(null);
  const [gapKey, setGapKey] = useState("hankyung_2025");
  const [compare, setCompare] = useState("equal");
  const typeRows = useMemo(() => {
    const ordered = (R?.univ ?? []).filter(u => !kind || typeOf(u) === kind)
      .map(u => ({ u, r: u.model_ranks[model], s: u.model_scores[model] })).sort((a, b) => a.r - b.r);
    let previous: number | null = null, typeRank = 0;
    return ordered.map((row, index) => {
      if (row.r !== previous) typeRank = index + 1;
      previous = row.r;
      return { ...row, typeRank };
    });
  }, [R, model, kind]);
  const rows = useMemo(() => typeRows.filter(({ u }) => (!estab || (estab === "pub" ? isPublic(u) : !isPublic(u))) && (!cap || u.capital === cap) && (!region || u.region === region) && (!q || u.name.replace(/\s/g, "").includes(q.replace(/\s/g, "")))), [typeRows, estab, cap, region, q]);
  if (!R || !M) return <Loading />;
  const regions = [...new Set(R.univ.map(u => u.region))].sort((a, b) => a.localeCompare(b, "ko"));
  const by = new Map(R.univ.map(u => [u.unit, u]));
  const growth = R.univ.filter(u => u.history[String(R.year - 1)] != null).map(u => ({ u, delta: u.history[String(R.year)] - u.history[String(R.year - 1)] })).sort((a, b) => b.delta - a.delta);
  const gap = G?.[gapKey];
  const differences = [...(gap?.rows ?? [])].sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff)).slice(0, 5);
  const models = ["consensus", "equal", "pca", "entropy"];
  const sensitive = R.univ.filter(u => u.rank <= 100).map(u => ({ u, min: Math.min(...models.map(k => u.model_ranks[k])), max: Math.max(...models.map(k => u.model_ranks[k])) })).sort((a, b) => (b.max - b.min) - (a.max - a.min)).slice(0, 5);
  const open = (unit: string, tab: EvidenceTab) => setEvidence(current => current?.unit === unit && current.tab === tab ? null : { unit, tab });
  return <div>
    <header className="pt-6 pb-5 md:pt-9 border-b border-navy/15">
      <div className="flex flex-wrap items-center gap-3"><p className="serif text-[13px] tracking-[0.16em] text-burgundy">UNIVERSITY ATLAS · {R.year}</p><span className="rounded border border-burgundy/30 px-2 py-0.5 text-[12px] font-medium text-burgundy">BETA · 연구용</span></div>
      <h1 className="mt-2 text-[28px] md:text-[40px] font-bold text-navy leading-tight break-keep">{kind ? `${selectedType.label} 경쟁력 순위` : "대한민국 대학 경쟁력 TOP 100"}</h1>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[14px] text-ink-soft"><span>평가 <b className="num text-navy">{R.n}</b>곳</span><span><b className="num text-navy">{M.indicators.length}</b>개 지표 · 5개 영역</span><span>공시 기준 {R.year}년</span><Link to="/method" className="underline">평가 방법</Link></div>
      <p className="mt-2 text-[13px] text-ink-muted">다섯 개의 평가체계, 새로운 대학 순위. 공식 순위 확정 전의 연구용 모형입니다.</p>
    </header>
    <section id="ranking" className="py-5" aria-label="ATLAS INDEX 순위">
      <div className="mb-4" role="group" aria-label="대학 유형">
        <p className="mb-2 text-[14px] font-medium text-navy">대학 유형별 보기</p>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">{UNIVERSITY_TYPES.map(type => {
          const count = R.univ.filter(u => !type.value || typeOf(u) === type.value).length;
          return <button key={type.key} type="button" aria-pressed={selectedType.key === type.key} onClick={() => selectType(type.key)} className={`rounded border px-3 py-2.5 text-[14px] text-left transition-colors ${selectedType.key === type.key ? "border-navy bg-navy text-white" : "border-ivory-line bg-white text-navy hover:border-navy/40"}`}>
            {type.label}<span className="num ml-2 text-[12px] opacity-75">{count}곳</span>
          </button>;
        })}</div>
        <p className="mt-2 text-[12px] text-ink-muted">과학기술 특성화·분교를 구분한 유형입니다. 유형을 고르면 해당 유형 안의 순위를 보여주며 점수는 전체 {R.n}곳 기준으로 유지합니다.</p>
      </div>
      <div className="grid grid-cols-2 gap-3 max-w-xl"><Select label="평가모형" value={model} onChange={v => { setModel(v); setEvidence(null); }} options={Object.keys(M.models).filter(k => k !== "consensus_size").map(k => [k, MODEL_KO[k]])} />
        <label className="flex min-w-0 flex-col gap-1 text-[12px] text-ink-muted">대학 이름<input value={q} onChange={e => setQ(e.target.value)} placeholder="이름으로 거르기" className="h-9 min-w-0 rounded border border-ivory-line bg-white px-2 text-[14px] text-ink" /></label></div>
      <details className="mt-3 text-[14px] text-ink-soft"><summary className="inline-block py-1 text-navy">설립·지역 필터</summary><div className="mt-2 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
        <Select label="설립" value={estab} onChange={setEstab} options={[["", "전체"], ["pub", "국공립"], ["priv", "사립"]]} />
        <Select label="소재지" value={cap} onChange={setCap} options={[["", "전체"], ["수도권", "수도권"], ["비수도권", "비수도권"]]} />
        <Select label="지역" value={region} onChange={setRegion} options={[["", "전체"], ...regions.map(r => [r, r] as [string, string])]} />
      </div></details>
      <div className="mt-3 flex flex-wrap justify-between gap-2 text-[12px] text-ink-muted"><p>{MODEL_KO[model]} · {selectedType.label} · {Math.min(rows.length, limit)} / {rows.length}곳 표시</p><p>점수·영역·변화를 누르면 근거를 볼 수 있습니다.</p></div>
      {(kind || estab || cap || region || q) && <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12px] text-ink-muted"><p>{kind ? `유형 내 순위는 ${selectedType.label} ${typeRows.length}곳 기준입니다. 추가 필터로 걸러도 순위는 유지되며, 전년 변화는 전체 대학 순위 기준입니다.` : "선택한 조건으로 전체 대학 순위를 걸러 보고 있습니다."}</p><button className="shrink-0 py-1 text-navy underline" onClick={() => { selectType(""); setEstab(""); setCap(""); setRegion(""); setQ(""); }}>조건 초기화</button></div>}
      <div className="mt-2 max-h-[620px] overflow-auto rounded border border-ivory-line" tabIndex={0} role="region" aria-label="대학 순위표 스크롤"><table id="atlas-ranking-table" className="data atlas-ranking-table">
        <caption className="sr-only">ATLAS INDEX {selectedType.label} 경쟁력 순위</caption>
        <thead className="sticky top-0 z-10 bg-ivory"><tr><th className="w-14">{kind ? "유형 내" : "순위"}</th><th>대학</th><th className="w-14 md:w-20">점수</th><th className="w-14 md:w-20">전년</th><th className="hidden md:table-cell w-[170px]">영역</th><th className="hidden lg:table-cell w-36">유형</th></tr></thead>
        <tbody>{rows.slice(0, limit).map(({ u, r, s, typeRank }) => <Fragment key={u.unit}>
          <tr data-unit={u.unit}><td className="num font-bold text-navy">{kind ? typeRank : r}</td><td><div>{u.eid ? <Link to={`/u/${u.eid}`} className="font-medium hover:underline">{u.name}</Link> : <b>{u.name}</b>}</div><span className="block text-[12px] text-ink-muted">{kind && <>전체 {r}위 · </>}{u.region} · {u.estab}</span>
            <button className="md:hidden mt-1 text-[12px] text-ink-soft underline" aria-label={`${u.name} 영역 근거`} aria-expanded={evidence?.unit === u.unit && evidence.tab === "domains"} onClick={() => open(u.unit, "domains")}>영역 보기</button></td>
            <td><button className="num py-2 font-medium text-navy underline decoration-navy/25" aria-label={`${u.name} 점수 근거`} aria-expanded={evidence?.unit === u.unit && evidence.tab === "score"} onClick={() => open(u.unit, "score")}>{s.toFixed(1)}</button></td>
            <td>{model === "consensus" || model === "objective" ? <button className="py-2 text-[13px]" aria-label={`${u.name} 전년 변화 근거`} aria-expanded={evidence?.unit === u.unit && evidence.tab === "change"} onClick={() => open(u.unit, "change")}><Change cur={u.rank} prev={u.prev_rank} /></button> : <span className="text-ink-muted">–</span>}</td>
            <td className="hidden md:table-cell"><button className="py-2" aria-label={`${u.name} 영역 근거`} onClick={() => open(u.unit, "domains")}><DomainBars d={u.domains} compact /></button></td><td className="hidden lg:table-cell text-ink-soft">{typeOf(u)}</td>
          </tr>
          {evidence?.unit === u.unit && <tr><td colSpan={6}><AtlasEvidence u={u} model={M} selected={model} tab={evidence.tab} onTab={tab => setEvidence({ unit: u.unit, tab })} onClose={() => setEvidence(null)} /></td></tr>}
        </Fragment>)}</tbody>
      </table>{rows.length === 0 && <Empty>조건에 맞는 대학이 없습니다.</Empty>}</div>
      {rows.length > limit && <button className="mt-3 w-full rounded border border-ivory-line py-2.5 text-[14px] text-navy" onClick={() => setLimit(R.n)}>전체 {rows.length}곳 보기</button>}
      <div className="mt-3 hidden md:block"><DomainLegend /></div><Notes><p>{M.models[model].desc}</p><p>평판·수상은 원자료가 없어 제외했습니다. 핵심 지표가 없거나 정원내 재학생 {M.min_students}명 미만인 {M.n_excluded}곳의 사유와 대학별 데이터 충족률은 평가 방법에서 공개합니다.</p></Notes>
    </section>
    <Section id="year-momentum" title={`${R.year}년 경쟁력이 가장 많이 오른 대학`} sub={`${R.year - 1}→${R.year}년 공시 · 양년 자료 ${growth.length}곳 · 기준연도 점수 변화`} right={<Link className="text-[14px] underline text-navy" to="/momentum">3·5·10년 상승 순위</Link>}>
      <ol className="grid gap-x-8 md:grid-cols-2">{growth.slice(0, 6).map(({ u, delta }) => <li key={u.unit} className="flex items-center justify-between gap-3 border-b border-ivory-line py-3 text-[15px]"><span>{u.eid ? <Link className="hover:underline" to={`/u/${u.eid}`}>{u.name}</Link> : u.name}</span><span className="num shrink-0 font-bold text-navy">{delta > 0 ? "+" : ""}{delta.toFixed(2)}<span className="ml-1 text-[12px] font-normal">점</span></span></li>)}</ol>
    </Section>
    <Section id="ranking-gap" title="기존 대학평가와 순위가 크게 다른 대학" right={<Link to="/gap" className="text-[14px] underline text-navy">전체 평가 비교</Link>}>
      {G && <Select label="메인 비교 평가" value={gapKey} onChange={setGapKey} options={Object.keys(G).map(k => [k, GAP_NAMES[k] ?? k])} />}
      {gap && <><p className="mt-3 text-[13px] text-ink-soft">공통 한국 대학 {gap.n}곳 안의 순서 · 양수면 ATLAS가 더 앞 · Spearman {gap.spearman}</p><div className="mt-3 grid gap-x-8 md:grid-cols-2">{differences.map(p => <div key={p.unit} className="flex justify-between gap-3 border-b border-ivory-line py-3 text-[14px]"><span>{by.get(p.unit)?.name}<span className="block mt-1 text-[12px] text-ink-muted">기존 {p.agency_order}번째 · ATLAS {p.atlas_order}번째</span></span><b className={`num shrink-0 ${p.diff > 0 ? "text-navy" : "text-burgundy"}`}>{p.diff > 0 ? "+" : ""}{p.diff}</b></div>)}</div><Notes><p>순서 차이는 고평가·저평가나 평판 효과의 증거가 아닙니다. 두 평가의 지표·표본·방법 차이를 함께 살펴봐야 합니다.</p></Notes></>}
    </Section>
    <Section id="weight-changes" title="가중치에 따라 대학 순위는 얼마나 바뀔까" sub="기본 모형 TOP 100 중 네 모형 사이 순위 폭이 큰 대학" right={<Select label="순위 변화 비교모형" value={compare} onChange={setCompare} options={models.filter(k => k !== "consensus").map(k => [k, MODEL_KO[k]])} />}>
      <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">{sensitive.map(({ u, min, max }) => <div key={u.unit}><div className="flex justify-between gap-3 text-[14px]"><b className="font-medium">{u.name}</b><span className="num shrink-0">{u.rank}위 → <b className="text-burgundy">{u.model_ranks[compare]}위</b></span></div>
        <svg className="mt-2 w-full h-6" viewBox="0 0 300 24" role="img" aria-label={`${u.name} 네 모형 최고 ${min}위, 최저 ${max}위, ${MODEL_KO[compare]} ${u.model_ranks[compare]}위`}><line x1={5} x2={295} y1={12} y2={12} stroke="var(--grid)" strokeWidth={2} /><line x1={5 + 290 * (min - 1) / (R.n - 1)} x2={5 + 290 * (max - 1) / (R.n - 1)} y1={12} y2={12} stroke="var(--navy)" strokeWidth={5} strokeLinecap="round" /><circle cx={5 + 290 * (u.model_ranks[compare] - 1) / (R.n - 1)} cy={12} r={5} fill="var(--burgundy)" /></svg><p className="text-[12px] text-ink-muted">네 모형 {min}–{max}위 · 선 전체 범위 1–{R.n}위</p></div>)}</div>
      <p className="mt-4 text-[13px]"><Link to="/stability" className="underline text-navy">가중치 1만 번 흔들기의 순위 범위 보기</Link></p>
    </Section>
    <Section id="my-ranking" title="나만의 대학평가 시뮬레이터" sub="가중치를 움직여 내 기준의 TOP 10을 확인하세요" right={<Link className="text-[14px] underline text-navy" to="/simulator">TOP 30 전체 도구</Link>}><Simulator embedded show={10} /></Section>
  </div>;
}
