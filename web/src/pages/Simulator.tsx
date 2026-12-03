import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Loading, Notes, PageHead } from "../components/ui";
import { DOMAIN_COLOR, DOMAIN_KO, rankBy, type Ranking } from "../lib/atlas";
import { useData } from "../lib/data";

const SIM_DOMAINS = ["research", "education", "outcomes", "sustainability", "international", "value"];
const ROW = 40;
const SHOW = 30;

export default function Simulator() {
  const { data: R } = useData<Ranking>("atlas/ranking.json");
  const [preset, setPreset] = useState("atlas");
  const [w, setW] = useState<Record<string, number> | null>(null);
  const weights = useMemo(() => {
    if (w) return w;
    if (!R) return null;
    const p = R.presets.atlas.w;
    return Object.fromEntries(SIM_DOMAINS.map((d) => [d, Math.round((p[d] ?? 0) * 100)]));
  }, [w, R]);
  const ranked = useMemo(() => (R && weights ? rankBy(R.univ, weights) : []), [R, weights]);
  if (!R || !weights) return <Loading />;
  const total = SIM_DOMAINS.reduce((a, d) => a + weights[d], 0) || 1;
  const pos = new Map(ranked.map((x, i) => [x.u.unit, i]));
  const shown = R.univ.filter((u) => (pos.get(u.unit) ?? 999) < SHOW);
  const apply = (k: string) => {
    setPreset(k);
    const p = R.presets[k].w;
    setW(Object.fromEntries(SIM_DOMAINS.map((d) => [d, Math.round((p[d] ?? 0) * 100)])));
  };
  const pr = R.presets[preset];
  return (
    <div>
      <PageHead kicker="ATLAS SIMULATOR" title="나만의 대학평가">영역별 가중치를 바꾸면 순위가 바로 다시 매겨집니다.</PageHead>
      <div className="mt-5 grid gap-8 lg:grid-cols-[320px_1fr]">
        <aside className="lg:sticky lg:top-20 self-start">
          <p className="text-[12px] text-ink-muted mb-2">프리셋</p>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(R.presets).map(([k, p]) => (
              <button key={k} onClick={() => apply(k)} aria-pressed={preset === k}
                className={`h-8 px-2.5 rounded border text-[12.5px] ${preset === k ? "bg-navy text-white border-navy" : "border-ivory-line text-ink-soft hover:border-navy"}`}>{p.ko}</button>
            ))}
          </div>
          {pr?.dropped && Object.keys(pr.dropped).length > 0 && (
            <p className="mt-2 text-[12px] text-gold">이 기관 가중치 중 {Object.entries(pr.dropped).map(([d, v]) => `${({ reputation: "평판", awards: "수상", industry: "산학협력", size: "규모" } as Record<string, string>)[d] ?? d} ${v.toFixed(0)}%`).join(", ")}는 ATLAS 자료에 없어 나머지 영역으로 나눴습니다. 기관의 공식 결과를 재현한 것이 아닌 모의 평가입니다.</p>
          )}
          {pr?.note && <p className="mt-2 text-[12px] text-gold">{pr.note}</p>}
          <div className="mt-5 space-y-4">
            {SIM_DOMAINS.map((d) => (
              <label key={d} className="block">
                <span className="flex justify-between text-[13px]"><span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: DOMAIN_COLOR[d] }} />{DOMAIN_KO[d]}</span>
                  <span className="num text-ink-soft">{Math.round((100 * weights[d]) / total)}%</span></span>
                <input type="range" min={0} max={100} value={weights[d]} aria-label={`${DOMAIN_KO[d]} 가중치`}
                  onChange={(e) => { setPreset(""); setW({ ...weights, [d]: Number(e.target.value) }); }} className="w-full accent-[#1B2A4A]" />
              </label>
            ))}
          </div>
          <button className="mt-4 h-9 px-3 rounded border border-ivory-line text-[13px] text-navy" onClick={() => apply("atlas")}>기본값으로</button>
        </aside>
        <section>
          <p className="text-[13px] text-ink-soft mb-2">상위 {SHOW}개 대학 · 평가 대상 {ranked.length}곳</p>
          <div className="relative" style={{ height: SHOW * ROW }}>
            {shown.map((u) => {
              const i = pos.get(u.unit)!;
              const x = ranked[i];
              const base = u.rank;
              const d = base - x.rank;
              return (
                <div key={u.unit} className="absolute left-0 right-0 flex items-center gap-3 px-2 border-b border-ivory-line bg-ivory"
                  style={{ top: i * ROW, height: ROW, transition: "top 500ms cubic-bezier(.2,.8,.2,1)" }}>
                  <span className="num w-8 text-right font-bold text-navy">{x.rank}</span>
                  <span className="flex-1 min-w-0 truncate">{u.eid ? <Link className="hover:underline" to={`/u/${u.eid}`}>{u.name}</Link> : u.name}</span>
                  <span className="num w-14 text-right text-[13px]">{(x.s as number).toFixed(1)}</span>
                  <span className={`num w-12 text-right text-[12px] ${d > 0 ? "text-navy" : d < 0 ? "text-burgundy" : "text-ink-muted"}`}>{d > 0 ? `▲${d}` : d < 0 ? `▼${-d}` : "–"}</span>
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-[12px] text-ink-muted">오른쪽 화살표는 ATLAS 기본 순위 대비 변화입니다.</p>
          <Notes>
            <p>각 영역 점수(전국 평균 50)를 정한 비율로 더해 순위를 매깁니다. '등록금 대비 교육 투자'는 학생 1인당 교육비를 평균 등록금으로 나눈 값으로, 이 시뮬레이터에서만 쓰는 영역입니다.</p>
            <p>평판조사·수상 실적은 자료가 없어 슬라이더가 없습니다.</p>
          </Notes>
        </section>
      </div>
    </div>
  );
}
