import { DOMAINS, DOMAIN_KO, MODEL_KO, type AtlasUniv, type Model } from "../lib/atlas";
import { Link } from "react-router-dom";

export type EvidenceTab = "score" | "domains" | "change";

export default function AtlasEvidence({ u, model, selected, tab, onTab, onClose }: {
  u: AtlasUniv; model: Model; selected: string; tab: EvidenceTab;
  onTab: (tab: EvidenceTab) => void; onClose: () => void;
}) {
  const selectedModel = model.models[selected];
  const indicatorWeight = (key: string, domain: string) => selectedModel.level === "indicator" ? selectedModel.weights[key]
    : selectedModel.weights[domain] / model.indicators.filter(i => i.domain === domain).length;
  return <div className="rounded border border-ivory-line bg-white p-3 md:p-5 text-left" role="region" aria-label={`${u.name} 평가 근거`}>
    <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-[16px] font-bold text-navy">{u.name} · 평가 근거</h3><button onClick={onClose} className="px-2 py-1 text-[14px] underline">닫기</button></div>
    <div className="mt-3 flex flex-wrap gap-2" role="tablist" aria-label="평가 근거 종류">
      {([["score", "종합점수"], ["domains", "평가 영역"], ["change", "전년 변화"]] as [EvidenceTab, string][]).map(([key, label]) => <button key={key} role="tab" aria-selected={tab === key} onClick={() => onTab(key)} className={`rounded px-3 py-2 text-[14px] ${tab === key ? "bg-navy text-white" : "bg-ivory text-ink-soft"}`}>{label}</button>)}
    </div>
    {tab === "change" ? <div className="mt-4 space-y-2 text-[14px] text-ink-soft">
      <p>{model.year}년 CONSENSUS {u.rank}위 / {u.prev_rank == null ? "전년 비교 자료 없음" : `${model.year - 1}년 ${u.prev_rank}위`}.</p>
      <p>전년 평가 대상 {u.prev_n}곳. 같은 지표와 기준연도 표준화 모수로 다시 계산했습니다. 두 해의 대상은 자료 충족 여부에 따라 다를 수 있습니다.</p>
      <p>점수 추이: {Object.entries(u.history).map(([year, score]) => `${year}년 ${score.toFixed(2)}`).join(" · ")}</p>
      <p>다른 모형의 전년 순위는 산출하지 않아 표시하지 않습니다. 장기 상승 순위에서는 두 시점 모두 자료가 있는 대학의 점수 변화를 비교합니다.</p>
    </div> : <>
      <p className="mt-4 text-[14px] text-ink-soft">{model.year}년 공시 기준 · {MODEL_KO[selected]} {u.model_ranks[selected]}위 · {u.model_scores[selected].toFixed(2)}점. 종합점수는 모형별 전국 평균 50·표준편차 10 기준입니다.</p>
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">{DOMAINS.map(d => <div key={d} className="rounded bg-ivory p-3"><p className="text-[13px] text-ink-soft">{DOMAIN_KO[d]}</p><p className="num mt-1 text-[20px] font-bold text-navy">{u.domains[d]?.toFixed(2)}</p><p className="text-[12px] text-ink-muted">{selectedModel.level === "domain" ? `적용 가중치 ${(100 * selectedModel.weights[d]).toFixed(2)}%` : "지표별 가중치 적용"}</p></div>)}</div>
      <p className="mt-3 text-[13px] text-ink-soft">영역 점수 = 영역 내 지표 Z평균 × 10 + 50. CONSENSUS는 영역 Z의 가중합을 다시 표준화합니다. PCA·ENTROPY는 지표별 가중치를 사용합니다.</p>
      <details className="mt-4" open={tab === "domains"}><summary className="text-[14px] font-medium text-navy">원천 지표 {model.indicators.length}개와 표준화 값</summary>
        <div className="scroll-x mt-2"><table className="data min-w-[660px]"><thead><tr><th>지표</th><th>값</th><th>단위</th><th>Z</th><th>적용 가중치</th><th>출처</th></tr></thead><tbody>{model.indicators.map(i => <tr key={i.key}><td>{i.ko}</td><td className="num">{u.values[i.key]?.toLocaleString("ko-KR", { maximumFractionDigits: 4 })}</td><td>{i.unit}</td><td className="num">{u.z[i.key].toFixed(3)}</td><td className="num">{(100 * indicatorWeight(i.key, i.domain)).toFixed(3)}%</td><td>{i.key.startsWith("oa_") ? "OpenAlex" : "대학알리미"}</td></tr>)}</tbody></table></div>
      </details>
    </>}
    <p className="mt-4 text-[13px] text-ink-soft"><Link className="underline" to="/method">계산식·출처·데이터 버전 보기</Link>{u.eid && <> · <Link className="underline" to={`/u/${u.eid}`}>대학 전체 프로필</Link></>}</p>
  </div>;
}
