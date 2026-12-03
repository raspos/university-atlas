import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import DomainBars, { DomainLegend } from "../components/DomainBars";
import Search from "../components/Search";
import { Loading, Notes, Select, Stat } from "../components/ui";
import { MODEL_KO, isPublic, typeOf, type Model, type Ranking } from "../lib/atlas";
import { useData } from "../lib/data";

function Change({ cur, prev }: { cur: number; prev: number | null }) {
  if (prev == null) return <span className="text-[11px] text-ink-muted">신규</span>;
  const d = prev - cur;
  if (d === 0) return <span className="num text-ink-muted">–</span>;
  return <span className={`num ${d > 0 ? "text-navy" : "text-burgundy"}`}>{d > 0 ? `▲${d}` : `▼${-d}`}</span>;
}

export default function AtlasHome() {
  const { data: R } = useData<Ranking>("atlas/ranking.json");
  const { data: M } = useData<Model>("atlas/model.json");
  const [model, setModel] = useState("consensus");
  const [estab, setEstab] = useState("");
  const [cap, setCap] = useState("");
  const [kind, setKind] = useState("");
  const [region, setRegion] = useState("");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(50);

  const rows = useMemo(() => {
    if (!R) return [];
    return R.univ
      .map((u) => ({ u, r: u.model_ranks[model], s: u.model_scores[model] }))
      .filter(({ u }) => (!estab || (estab === "pub" ? isPublic(u) : !isPublic(u))) && (!cap || u.capital === cap) && (!kind || typeOf(u) === kind)
        && (!region || u.region === region) && (!q || u.name.replace(/\s/g, "").includes(q.replace(/\s/g, ""))))
      .sort((a, b) => a.r - b.r);
  }, [R, model, estab, cap, kind, region, q]);

  if (!R || !M) return <Loading />;
  const regions = [...new Set(R.univ.map((u) => u.region))].sort((a, b) => a.localeCompare(b, "ko"));
  return (
    <div>
      <section className="pt-10 md:pt-14 pb-6">
        <p className="serif text-[13px] tracking-[0.2em] text-burgundy">UNIVERSITY ATLAS · ATLAS INDEX {R.year}</p>
        <h1 className="mt-2 text-[30px] md:text-[44px] font-bold text-navy leading-tight">대한민국 대학 경쟁력 순위</h1>
        <p className="mt-3 text-[16px] text-ink-soft max-w-2xl">대학알리미 공시와 논문 데이터로 다시 잰 {R.n}개 대학의 경쟁력. 5개 대학평가의 지표 구성을 통합한 DataBrew 평가모형입니다.</p>
        <div className="mt-6 max-w-xl"><Search placeholder="대학 찾기 (예: 부산대, 카이스트)" /></div>
        <div className="mt-7 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl">
          <Stat value={String(R.n)} label="평가 대학" />
          <Stat value={String(M.indicators.length)} label="평가 지표" />
          <Stat value="5" label="평가 영역" />
          <Stat value={`${Object.keys(M.models).filter((m) => m !== "consensus_size").length}`} label="비교 모형" />
        </div>
      </section>

      <section className="py-6 border-t border-navy/15">
        <div className="flex flex-wrap gap-3 items-end">
          <Select label="평가모형" value={model} onChange={setModel} options={Object.keys(M.models).filter((m) => m !== "consensus_size").map((m) => [m, MODEL_KO[m]])} />
          <Select label="설립" value={estab} onChange={setEstab} options={[["", "전체"], ["pub", "국공립"], ["priv", "사립"]]} />
          <Select label="소재지" value={cap} onChange={setCap} options={[["", "전체"], ["수도권", "수도권"], ["비수도권", "비수도권"]]} />
          <Select label="지역" value={region} onChange={setRegion} options={[["", "전체"], ...regions.map((r) => [r, r] as [string, string])]} />
          <Select label="유형" value={kind} onChange={setKind} options={[["", "전체"], ["일반", "종합·일반대학"], ["과학기술 특성화", "과학기술 특성화"], ["분교", "분교"]]} />
          <label className="inline-flex flex-col gap-1 text-[12px] text-ink-muted">대학 이름
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="이름으로 거르기" className="h-9 rounded border border-ivory-line bg-white px-2 text-[14px] w-40" />
          </label>
        </div>
        <p className="mt-3 text-[12px] text-ink-muted">{M.models[model].desc}</p>
        <div className="mt-4 scroll-x">
          <table className="data min-w-[680px]">
            <thead><tr><th className="w-14">순위</th><th className="w-16 text-right">전년</th><th>대학</th><th className="text-right">점수</th><th className="w-[170px]">영역별 점수</th><th className="hidden md:table-cell">유형</th></tr></thead>
            <tbody>
              {rows.slice(0, limit).map(({ u, r, s }) => (
                <tr key={u.unit}>
                  <td className="num font-bold text-navy text-[16px]">{r}</td>
                  <td className="text-right">{model === "consensus" || model === "objective" ? <Change cur={u.rank} prev={u.prev_rank} /> : <span className="text-ink-muted">–</span>}</td>
                  <td>
                    {u.eid ? <Link to={`/u/${u.eid}`} className="font-medium hover:underline">{u.name}</Link> : <span className="font-medium">{u.name}</span>}
                    <span className="block text-[12px] text-ink-muted">{u.region} · {u.estab}{u.med ? " · 의대" : ""}</span>
                  </td>
                  <td className="num text-right font-medium">{s.toFixed(1)}</td>
                  <td><DomainBars d={u.domains} compact /></td>
                  <td className="hidden md:table-cell text-[12px] text-ink-soft">{typeOf(u)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length > limit && <button className="mt-4 w-full h-10 rounded border border-ivory-line text-[14px] text-navy" onClick={() => setLimit(limit + 100)}>더 보기 ({rows.length - limit}곳 남음)</button>}
        <div className="mt-3"><DomainLegend /></div>
        <Notes>
          <p>점수는 전국 평균 50, 표준편차 10으로 맞춘 값입니다. 순위는 지표마다 같은 방식으로 표준화한 뒤 영역 점수를 가중합해 매겼습니다. 기존 평가기관의 순위는 계산에 쓰지 않았습니다.</p>
          <p>평판조사·수상 실적은 원자료가 없어 넣지 않았고, 대신 다른 지표로 메우지도 않았습니다. 그래서 OBJECTIVE 모형은 CONSENSUS와 같습니다.</p>
          <p>핵심 지표가 하나라도 없는 대학과 재학생 {M.min_students}명 미만 대학 {M.n_excluded}곳은 평가에서 뺐습니다. <Link className="underline" to="/method#excluded">제외 사유 보기</Link></p>
          <p>전년 순위는 같은 모형·같은 표준화 기준으로 다시 계산한 {R.year - 1}년 공시 기준 순위입니다.</p>
        </Notes>
      </section>
    </div>
  );
}
