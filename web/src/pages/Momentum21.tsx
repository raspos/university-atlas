import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation, Link } from "../lib/i18n";
import { useData } from "../lib/data";
import { DOMAINS, DOMAIN_KO, type Ranking, type Model } from "../lib/atlas";
import type { History21 } from "../lib/atlas21";
import { Loading, Notes, PageHead, Select } from "../components/ui";

export default function Momentum21() {
  const { tr, lang } = useTranslation();
  const { data: H } = useData<History21>("atlas21/history.json");
  const { data: R } = useData<Ranking>("atlas/ranking.json");
  const { data: M } = useData<Model>("atlas/model.json");
  const [params, setParams] = useSearchParams();
  const span = ["1","3","5","10"].includes(params.get("span") ?? "") ? params.get("span")! : "1";
  const [model,setModel] = useState(params.get("model")==="degree"?"degree":"consensus"), [order,setOrder] = useState("score_up"), [domain,setDomain] = useState("all");
  if (!H || !R || !M) return <Loading />;
  const period = H.models[model][span], by = new Map(R.univ.map(u => [u.unit,u]));
  const rankOrder = order.startsWith("rank"), descending = order.endsWith("up");
  const value = (row: typeof period.rows[number]) => rankOrder ? row.d_rank : domain === "all" ? row.d_score : row.d_domain[domain];
  const rows = [...period.rows].sort((a,b) => (descending ? 1 : -1)*(value(b)-value(a)));
  const t = (ko:string,en:string) => lang === "en" ? en : ko;
  return <div>
    <PageHead title={tr("상승 순위")} meta={`${period.from} → ${period.to} · ${period.n} ${t("개 비교 가능 대학","comparable universities")}`} />
    <div className="flex flex-wrap gap-3 py-4 border-b border-line">
      <Select label={tr("비교 기간")} value={span} onChange={value => setParams(p => { const next=new URLSearchParams(p);next.set("span",value);return next; })} options={[1,3,5,10].map(n => [String(n), t(`${n}년`,`${n} year${n>1?"s":""}`)])} />
      <Select label={tr("평가모형")} value={model} onChange={setModel} options={["consensus","equal","pca","entropy","degree"].map(k => [k,M.models[k]?.ko ?? t("학위과정생 대안 · 베타","Degree-student variant · beta")])} />
      <Select label={t("정렬 기준","Sort by")} value={order} onChange={setOrder} options={[["score_up",t("점수 상승","Score gain")],["rank_up",t("순위 상승","Rank gain")],["score_down",t("점수 하락","Score decline")],["rank_down",t("순위 하락","Rank decline")]]} />
      <Select label={tr("영역")} value={domain} onChange={setDomain} options={[["all",tr("종합")],...DOMAINS.map(d => [d,tr(DOMAIN_KO[d])] as [string,string])]} />
    </div>
    <Notes><p>{t("순위 변화는 같은 비교 가능 대학 집단에서 계산합니다. 전체 평가 대상 수는 현재 ","Rank changes use the same comparable sample. Entire populations: current ")}{period.n_current} / {t("과거 ","past ")}{period.n_past}. {t("자료 누락·최소 학생 수 미달·통합 전후 단절은 제외합니다.","Missing data, enrollment below the threshold and merger breaks are excluded.")}</p>
    <p>{t("2025년 지표 변환과 가중치를 고정했습니다. 금액은 각 연도 중앙값 대비 값이며 CPI로 보정한 실질 성장률이 아닙니다. 지표 정의의 장기 불변성이 모두 인증된 것은 아닙니다.","2025 transforms and weights are fixed. Amounts are relative to each year's median, not CPI-deflated growth. Long-run invariance of every indicator definition remains unverified.")}</p></Notes>
    <div className="scroll-x"><table className="data min-w-[760px]"><thead><tr>{[tr("대학"),t("과거→현재 점수","Past → current score"),t("점수 변화","Score change"),t("동일 표본 순위","Common-sample rank"),t("순위 변화","Rank change"),t("최대 기여 지표","Largest score contribution")].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>
      {rows.map(row => { const u=by.get(row.unit)!; const driver=Object.entries(row.contributions).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]))[0]; return <tr key={row.unit}>
        <td><Link to={`/u/${u.eid}`}>{tr(u.name)}</Link></td><td className="num">{row.past_score.toFixed(2)} → {row.current_score.toFixed(2)}</td><td className="num">{(domain === "all" ? row.d_score : row.d_domain[domain]).toFixed(2)} {t("점","points")}</td>
        <td className="num">{row.past_common_rank} → {row.current_common_rank}<span className="block text-xs text-ink-muted">{t("전체","Global")}: {row.past_rank} → {row.current_rank}</span></td><td className="num">{row.d_rank>0?"+":""}{row.d_rank}</td><td>{tr(M.indicators.find(i=>i.key===driver[0])?.ko ?? driver[0])} {driver[1]>0?"+":""}{driver[1].toFixed(2)}
          <details className="mt-1 text-xs"><summary>{t("기여도 전체 보기","All contributions")}</summary>{Object.entries(row.contributions).map(([k,v])=><div key={k}>{tr(M.indicators.find(i=>i.key===k)?.ko ?? k)}: {v.toFixed(3)}</div>)}</details></td>
      </tr>; })}
    </tbody></table></div>
    <details className="py-4"><summary>{t("비교 제외 사유","Comparison exclusions")} ({period.excluded.length})</summary><ul className="mt-2 text-sm">{period.excluded.map(r=><li key={r.unit}>{tr(by.get(r.unit)?.name)} · {tr(r.reason === "lineage_break" ? "통합에 따른 시계열 단절" : r.reason === "minimum_students" ? "평가 기준 신규 충족" : "전년 필수 지표 누락")}</li>)}</ul></details>
  </div>;
}
