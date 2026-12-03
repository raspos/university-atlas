import { useTranslation, Link } from "../lib/i18n";
import { DOMAINS, DOMAIN_KO, MODEL_KO, type AtlasUniv, type Model } from "../lib/atlas";
export type EvidenceTab = "score" | "domains" | "change";
export default function AtlasEvidence({ u, model, selected, tab, onTab, onClose }: {
    u: AtlasUniv;
    model: Model;
    selected: string;
    tab: EvidenceTab;
    onTab: (tab: EvidenceTab) => void;
    onClose: () => void;
}) {
    const { tr } = useTranslation();
    const selectedModel = model.models[selected];
    const indicatorWeight = (key: string, domain: string) => selectedModel.level === "indicator" ? selectedModel.weights[key]
        : selectedModel.weights[domain] / model.indicators.filter(i => i.domain === domain).length;
    return <div className="rounded border border-ivory-line bg-white p-3 md:p-5 text-left" role="region" aria-label={tr("{0} \uD3C9\uAC00 \uADFC\uAC70", u.name)}>
    <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-[16px] font-bold text-navy">{tr("{0} \u00B7 \uD3C9\uAC00 \uADFC\uAC70", u.name)}</h3><button onClick={onClose} className="px-2 py-1 text-[14px] underline">{tr("\uB2EB\uAE30")}</button></div>
    <div className="mt-3 flex flex-wrap gap-2" role="tablist" aria-label={tr("\uD3C9\uAC00 \uADFC\uAC70 \uC885\uB958")}>
      {tr(([["score", "종합점수"], ["domains", "평가 영역"], ["change", "전년 변화"]] as [
            EvidenceTab,
            string
        ][]).map(([key, label]) => <button key={key} role="tab" aria-selected={tab === key} onClick={() => onTab(key)} className={`rounded px-3 py-2 text-[14px] ${tab === key ? "bg-navy text-white" : "bg-ivory text-ink-soft"}`}>{tr(label)}</button>))}
    </div>
    {tr(tab === "change" ? <div className="mt-4 space-y-2 text-[14px] text-ink-soft">
      <p>{tr("{0}\uB144 CONSENSUS {1}\uC704 / {2}.", model.year, u.rank, u.prev_rank == null ? "전년 비교 자료 없음" : tr("{0}\uB144 {1}\uC704", model.year - 1, u.prev_rank))}</p>
      <p>{tr("\uC804\uB144 \uD3C9\uAC00 \uB300\uC0C1 {0}\uACF3. \uAC19\uC740 \uC9C0\uD45C\uC640 \uAE30\uC900\uC5F0\uB3C4 \uD45C\uC900\uD654 \uBAA8\uC218\uB85C \uB2E4\uC2DC \uACC4\uC0B0\uD588\uC2B5\uB2C8\uB2E4. \uB450 \uD574\uC758 \uB300\uC0C1\uC740 \uC790\uB8CC \uCDA9\uC871 \uC5EC\uBD80\uC5D0 \uB530\uB77C \uB2E4\uB97C \uC218 \uC788\uC2B5\uB2C8\uB2E4.", u.prev_n)}</p>
      <p>{tr("\uC810\uC218 \uCD94\uC774: {0}", Object.entries(u.history).map(([year, score]) => tr("{0}\uB144 {1}", year, score.toFixed(2))).map(item => tr(item)).join(" · "))}</p>
      <p>{tr("\uB2E4\uB978 \uBAA8\uD615\uC758 \uC804\uB144 \uC21C\uC704\uB294 \uC0B0\uCD9C\uD558\uC9C0 \uC54A\uC544 \uD45C\uC2DC\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uC7A5\uAE30 \uC0C1\uC2B9 \uC21C\uC704\uC5D0\uC11C\uB294 \uB450 \uC2DC\uC810 \uBAA8\uB450 \uC790\uB8CC\uAC00 \uC788\uB294 \uB300\uD559\uC758 \uC810\uC218 \uBCC0\uD654\uB97C \uBE44\uAD50\uD569\uB2C8\uB2E4.")}</p>
    </div> : <>
      <p className="mt-4 text-[14px] text-ink-soft">{tr("{0}\uB144 \uACF5\uC2DC \uAE30\uC900 \u00B7 {1} {2}\uC704 \u00B7 {3}\uC810. \uC885\uD569\uC810\uC218\uB294 \uBAA8\uD615\uBCC4 \uC804\uAD6D \uD3C9\uADE0 50\u00B7\uD45C\uC900\uD3B8\uCC28 10 \uAE30\uC900\uC785\uB2C8\uB2E4.", model.year, MODEL_KO[selected], u.model_ranks[selected], u.model_scores[selected].toFixed(2))}</p>
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">{tr(DOMAINS.map(d => <div key={d} className="rounded bg-ivory p-3"><p className="text-[13px] text-ink-soft">{tr(DOMAIN_KO[d])}</p><p className="num mt-1 text-[20px] font-bold text-navy">{tr(u.domains[d]?.toFixed(2))}</p><p className="text-[12px] text-ink-muted">{tr(selectedModel.level === "domain" ? tr("\uC801\uC6A9 \uAC00\uC911\uCE58 {0}%", (100 * selectedModel.weights[d]).toFixed(2)) : "지표별 가중치 적용")}</p></div>))}</div>
      <p className="mt-3 text-[13px] text-ink-soft">{tr("\uC601\uC5ED \uC810\uC218 = \uC601\uC5ED \uB0B4 \uC9C0\uD45C Z\uD3C9\uADE0 \u00D7 10 + 50. CONSENSUS\uB294 \uC601\uC5ED Z\uC758 \uAC00\uC911\uD569\uC744 \uB2E4\uC2DC \uD45C\uC900\uD654\uD569\uB2C8\uB2E4. PCA\u00B7ENTROPY\uB294 \uC9C0\uD45C\uBCC4 \uAC00\uC911\uCE58\uB97C \uC0AC\uC6A9\uD569\uB2C8\uB2E4.")}</p>
      <details className="mt-4" open={tab === "domains"}><summary className="text-[14px] font-medium text-navy">{tr("\uC6D0\uCC9C \uC9C0\uD45C {0}\uAC1C\uC640 \uD45C\uC900\uD654 \uAC12", model.indicators.length)}</summary>
        <div className="scroll-x mt-2"><table className="data min-w-[660px]"><thead><tr><th>{tr("\uC9C0\uD45C")}</th><th>{tr("\uAC12")}</th><th>{tr("\uB2E8\uC704")}</th><th>Z</th><th>{tr("\uC801\uC6A9 \uAC00\uC911\uCE58")}</th><th>{tr("\uCD9C\uCC98")}</th></tr></thead><tbody>{tr(model.indicators.map(i => <tr key={i.key}><td>{tr(i.ko)}</td><td className="num">{tr(u.values[i.key]?.toLocaleString("ko-KR", { maximumFractionDigits: 4 }))}</td><td>{tr(i.unit)}</td><td className="num">{tr(u.z[i.key].toFixed(3))}</td><td className="num">{tr((100 * indicatorWeight(i.key, i.domain)).toFixed(3))}%</td><td>{tr(i.key.startsWith("oa_") ? "OpenAlex" : "대학알리미")}</td></tr>))}</tbody></table></div>
      </details>
    </>)}
    <p className="mt-4 text-[13px] text-ink-soft"><Link className="underline" to="/method">{tr("\uACC4\uC0B0\uC2DD\u00B7\uCD9C\uCC98\u00B7\uB370\uC774\uD130 \uBC84\uC804 \uBCF4\uAE30")}</Link>{tr(u.eid && <> · <Link className="underline" to={`/u/${u.eid}`}>{tr("\uB300\uD559 \uC804\uCCB4 \uD504\uB85C\uD544")}</Link></>)}</p>
  </div>;
}
