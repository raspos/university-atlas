import AtlasSourceReview from "../components/AtlasSourceReview";
import { useState } from "react";
import { useTranslation, Link } from "../lib/i18n";
import { useData } from "../lib/data";
import { DOMAIN_KO, type Ranking } from "../lib/atlas";
import type { Analysis21, AuditSummary } from "../lib/atlas21";
import { Loading, Notes, PageHead, Section, Select, SearchInput } from "../components/ui";

type Candidate = { name: string; n: number; rows: { unit: string; name: string; rank: number; score: number; baseline_global_rank: number; baseline_common_rank: number }[] };
const COLORS=["#2563eb","#d97706","#0f766e","#9333ea"];
export default function AtlasBeta() {
  const { lang, tr }=useTranslation();
  const t=(ko:string,en:string)=>lang==="en"?en:ko;
  const { data:A }=useData<Analysis21>("atlas21/analysis.json");
  const { data:C }=useData<Candidate>("atlas21/candidate.json");
  const { data:Q }=useData<AuditSummary>("atlas21/audit_summary.json");
  const { data:R }=useData<Ranking>("atlas/ranking.json");
  const [model,setModel]=useState("constrained"),[research,setResearch]=useState(35),[q,setQ]=useState("");
  if(!A||!C||!Q||!R)return <Loading />;
  const formulaKo:Record<string,string>={consensus:"미확보 영역을 제외하고 가용 영역의 비중을 비례 재배분합니다.",constrained:"5개 기관의 원래 연구 비중을 유지하고 잔여 비중은 가용 비연구 영역에 비례 배분합니다.",equal:"다섯 영역에 각각 20%를 부여합니다.",pca:"고유값이 1보다 큰 성분의 설명분산으로 고유벡터 계수 제곱을 가중평균합니다.",entropy:"최솟값·최댓값으로 변환한 Z 점수의 정보량에 비례해 지표 가중치를 정합니다.",balanced:"연구·교육·학생성과에 각각 30%, 지속가능성·국제화에 각각 5%를 부여한 규범적 비교입니다."};
  const six=["consensus","constrained","equal","pca","entropy","balanced"];
  const spectrumRank=(u:typeof A.universities[number])=>u.research_spectrum.find(r=>Math.round(r.research*100)===research)!.rank;
  const shown=[...A.universities].filter(u=>!q||[u.name,tr(u.name)].some(n=>n.toLowerCase().includes(q.toLowerCase()))).sort((a,b)=>a.model_ranks[model]-b.model_ranks[model]);
  const lineUnits=[...A.universities].sort((a,b)=>b.range-a.range).slice(0,4);
  return <div>
    <PageHead title={t("2.1 모형 비교 · 베타","2.1 model review · beta")} meta={`${A.version} · ${A.n} ${t("개 대학 고정 표본","universities, fixed sample")}`} />
    <Notes><p>{t("현재 공개 CONSENSUS 점수와 순위를 보존한 별도 비교입니다. 공식 모형 변경은 분석 검토 후 확정합니다. PCA·ENTROPY는 교육적 중요도를 추정하지 않는 통계적 비교 모형입니다.","This separate beta preserves published CONSENSUS scores and ranks. An official methodology change requires review. PCA and ENTROPY describe statistical variation, not educational importance.")}</p></Notes>
    <AtlasSourceReview />
    <Section title="ATLAS AUDIT" sub={`${Q.model_version} · ${Q.executed_at.slice(0,10)}`}>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">{Object.entries(Q.counts).map(([k,v])=><div key={k}>{k}<strong className="block num text-xl">{v.toLocaleString()}</strong></div>)}<div>{t("포함률","Coverage")}<strong className="block num text-xl">{(Q.candidate_coverage*100).toFixed(1)}%</strong></div></div>
      <p className="text-sm mt-3">{t("원자료 셀 대조","Source-cell checks")}: {Q.source_status} · {Q.source_cells.toLocaleString()}. {t("계산 검증 통과는 평가의 절대적 타당성 인증이 아닙니다.","Passing numerical checks does not establish absolute validity of the evaluation.")}</p>
      <div className="flex flex-wrap gap-3 mt-3 text-sm underline">{["A_INTEGRATED_AUDIT","B_STATISTICAL_ANALYSIS","C_MOMENTUM","D_DATA_QUALITY","E_INSIGHTS","F_DEVELOPMENT"].map((key,i)=><a key={key} href={`${import.meta.env.BASE_URL}data/atlas21/reports/${key}.md`} download>{["A. 통합 검수","B. 통계 분석","C. 변화 분석","D. 데이터 품질","E. 기사 인사이트","F. 개발·배포"].map((s,j)=>j===i?t(s,["A. Audit","B. Statistics","C. Momentum","D. Data quality","E. Insights","F. Development"][j]):"").join("")}</a>)}</div>
      <p className="mt-2 text-xs text-ink-muted">{t("보고서 본문은 한국어이며 원자료·분석 JSON은 영문 키를 사용합니다.","Report narratives are in Korean; reproducible analysis JSON uses English keys.")}</p>
    </Section>
    <Section title={t("여섯 모형 · 전국 TOP 30","Six models · national top 30")}>
      <div className="flex flex-wrap gap-3 mb-4"><Select label={tr("평가모형")} value={model} onChange={setModel} options={six.map(k=>[k,A.models[k].name])} /><SearchInput value={q} onChange={setQ} placeholder={tr("대학 이름 검색")} /></div>
      <p className="text-sm mb-3">{lang==="ko"?formulaKo[model]:A.models[model].formula}</p>
      <div className="flex flex-wrap gap-3 text-xs mb-4">{Object.entries(A.models[model].weights).map(([k,v])=><span key={k}>{tr(DOMAIN_KO[k]??k)} {(v*100).toFixed(2)}%</span>)}</div>
      <div className="scroll-x"><table className="data min-w-[950px]"><thead><tr><th>{tr("대학")}</th>{six.map(k=><th key={k}>{A.models[k].name.replace("CONSTRAINED CONSENSUS","CONSTRAINED")}</th>)}<th>{t("최고–최저 (6개)","Best–worst (6)")}</th><th>{t("평균 순위","Mean rank")}</th><th>{t("6모형 TOP10/20/50 비율","Share of 6 models: top10/20/50")}</th></tr></thead><tbody>{shown.slice(0,q?153:30).map(u=><tr key={u.unit}><td><Link to={`/u/${u.eid}`}>{tr(u.name)}</Link><div className="num text-xs">{u.model_scores[model].toFixed(2)}</div></td>{six.map(k=><td className="num" key={k}>{u.model_ranks[k]}</td>)}<td className="num">{u.best}–{u.worst}</td><td>{u.mean_rank.toFixed(1)}</td><td>{[10,20,50].map(n=>(100*six.filter(k=>u.model_ranks[k]<=n).length/6).toFixed(1)+"%").join(" / ")}</td></tr>)}</tbody></table></div>
      <details className="mt-4 text-sm"><summary>{t("모형 간 순위 상관","Rank correlations")}</summary><div className="scroll-x"><table className="data"><thead><tr><th>Models</th><th>Spearman</th><th>Kendall</th></tr></thead><tbody>{A.comparisons.filter(x=>six.includes(x.a)&&six.includes(x.b)).map(x=><tr key={x.a+x.b}><td>{x.a} / {x.b}</td><td>{x.spearman.toFixed(4)}</td><td>{x.kendall.toFixed(4)}</td></tr>)}</tbody></table></div></details>
    </Section>
    <Section title={t("종합 순위로 놓치기 쉬운 특성","Features beyond the composite rank")}>
      <div className="grid gap-6 md:grid-cols-3">{[
        {name:t("연구 대비 교육 여건","Education relative to research"),score:(u:Ranking['univ'][number])=>(u.domains.education??50)-(u.domains.research??50)},
        {name:t("교육 여건 대비 학생성과","Student outcomes relative to education"),score:(u:Ranking['univ'][number])=>(u.domains.outcomes??50)-(u.domains.education??50)},
        {name:t("등록금 대비 교육 투자","Education spending / tuition"),score:(u:Ranking['univ'][number])=>u.value_return??0},
      ].map(group=><div key={group.name}><h3 className="font-medium text-sm mb-2">{group.name}</h3><ol className="text-sm divide-y divide-line">{[...R.univ].sort((a,b)=>group.score(b)-group.score(a)).slice(0,5).map(u=><li key={u.unit} className="py-2 flex justify-between gap-2"><Link to={`/u/${u.eid}`}>{tr(u.name)}</Link><span className="num">{group.score(u).toFixed(2)}</span></li>)}</ol></div>)}</div>
      <Notes><p>{t("앞의 두 값은 50+10×영역 Z 척도의 차이, 마지막은 교육비/등록금 비율입니다. 효율성·인과관계·실제 교육의 질을 증명하지 않습니다. 교육비에는 연구 관련 회계가 포함될 수 있습니다.","The first two values are differences on the 50+10×domain-Z scale; the third is expenditure divided by tuition. They do not establish efficiency, causality or educational quality. Education spending can include research-related accounts.")}</p></Notes>
    </Section>
    <Section title={t("연구 비중에 따라 달라지는 순위","Ranks as research weight changes")}>
      <label className="block text-sm">{t("연구성과 가중치","Research weight")}: <strong className="num">{research}%</strong><input className="atlas-range block my-3 w-full" aria-label={t("연구성과 비중","Research share")} type="range" min="20" max="60" step="5" value={research} onChange={e=>setResearch(Number(e.target.value))}/></label>
      <p className="text-xs text-ink-muted">{t("다른 4개 영역은 현재 CONSENSUS의 상대 비중을 유지합니다. 아래 선은 여섯 모형 간 차이가 큰 4곳입니다.","The other four domains retain their current CONSENSUS proportions. Lines show four universities with the widest differences across the six models.")}</p>
      <svg viewBox="0 0 640 280" className="w-full max-w-3xl" role="img" aria-label={t("연구 비중별 순위 선 그래프","Rank trajectories by research share")}>
        {[1,50,100,153].map(n=><g key={n}><path d={`M40 ${20+n*1.4} H610`} stroke="#e2e8f0"/><text x="2" y={24+n*1.4} fontSize="11">{n}</text></g>)}
        {lineUnits.map((u,j)=><polyline key={u.unit} fill="none" stroke={COLORS[j]} strokeWidth="2" points={u.research_spectrum.map((x,i)=>`${40+i*71.25},${20+x.rank*1.4}`).join(" ")}><title>{tr(u.name)}</title></polyline>)}
        {[20,40,60].map((n,i)=><text key={n} x={40+i*285} y="265" fontSize="12">{n}%</text>)}
      </svg>
      <div className="flex flex-wrap gap-3 text-xs">{lineUnits.map((u,i)=><span key={u.unit} style={{color:COLORS[i]}}>{tr(u.name)}</span>)}</div>
      <details className="mt-4" open><summary className="text-sm">{t("선택한 비중의 전체 대학 순위","All universities at the selected weight")}</summary><div className="scroll-x max-h-96 overflow-y-auto"><table className="data"><thead><tr><th>{tr("순위")}</th><th>{tr("대학")}</th><th>{t("기본 → 대안","Baseline → alternative")}</th><th>{t("특정 변화량","Specific change")}</th></tr></thead><tbody>{[...A.universities].sort((a,b)=>spectrumRank(a)-spectrumRank(b)).map(u=><tr key={u.unit}><td>{spectrumRank(u)}</td><td>{tr(u.name)}</td><td>{u.model_ranks.consensus} → {spectrumRank(u)}</td><td>{u.model_ranks.consensus-spectrumRank(u)}</td></tr>)}</tbody></table></div></details>
    </Section>
    <Section title={t("가중치 민감도 · 중앙 90% 범위","Weight sensitivity · central 90% range")}>
      <p className="text-sm mb-3">Dirichlet · concentration 100 · 10,000 draws · seed 20261204 · CONSTRAINED center. {t("설정한 분포의 민감도이며 신뢰구간·미래 예측이 아닙니다.","Sensitivity under a chosen distribution, not a confidence interval or forecast.")}</p>
      <div className="scroll-x max-h-96 overflow-y-auto"><table className="data min-w-[680px]"><thead><tr>{[tr("대학"),t("기본","Baseline"),t("중앙값","Median"),"P5–P95",t("시뮬레이션 최고–최저","Simulation best–worst"),"TOP10 / 20 / 50"].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{[...A.universities].sort((a,b)=>(b.mc.p95-b.mc.p5)-(a.mc.p95-a.mc.p5)).map(u=><tr key={u.unit}><td>{tr(u.name)}</td><td>{u.model_ranks.consensus}</td><td>{u.mc.median}</td><td>{u.mc.p5}–{u.mc.p95}</td><td>{u.mc.best}–{u.mc.worst}</td><td>{[u.mc.top10,u.mc.top20,u.mc.top50].map(v=>(100*v).toFixed(1)+"%").join(" / ")}</td></tr>)}</tbody></table></div>
    </Section>
    <Section title={t("통계 검토와 재현 자료","Statistical diagnostics and reproducibility")}>
      <details className="py-2"><summary>VIF · Pearson / Spearman</summary><p className="text-sm my-2">{t("VIF는 중복 정보의 진단이며 높은 값만으로 지표를 제거하지 않습니다.","VIF diagnoses shared information; a high value alone does not justify deletion.")}</p><div className="scroll-x"><table className="data"><thead><tr><th>Indicator</th><th>VIF</th>{A.pca.keys.map(k=><th key={k} className="text-[10px]">{k}</th>)}</tr></thead><tbody>{A.pca.keys.map((k,i)=><tr key={k}><th>{k}</th><td>{A.statistics.vif[k].toFixed(2)}</td>{A.statistics.spearman[i].map((v,j)=><td title={`Spearman ${v.toFixed(4)}; Pearson ${A.statistics.pearson_transformed[i][j].toFixed(4)}`} key={j} style={{background:`rgba(${v>0?"37,99,235":"217,119,6"},${Math.abs(v)*0.35})`}} className="num text-[10px]">{v.toFixed(2)}</td>)}</tr>)}</tbody></table></div></details>
      <details className="py-2"><summary>PCA · {t("고유값·설명분산·공식","Eigenvalues, variance and formula")}</summary><p className="my-2 text-sm">wⱼ = Σc [λc / Σretained λ] × vⱼc² · λc &gt; 1 · {A.pca.retained.length} PCs. {t("고유벡터 계수 v와 상관 적재량 v√λ를 구분합니다. 부호는 임의적입니다.","Eigenvector coefficients v differ from correlation loadings v√λ. Signs are arbitrary.")}</p><table className="data"><thead><tr><th>PC</th><th>Eigenvalue</th><th>Variance</th><th>Cumulative</th></tr></thead><tbody>{A.pca.eigenvalues.map((v,i)=><tr key={i}><td>{i+1}{A.pca.retained.includes(i)?" *":""}</td><td>{v.toFixed(4)}</td><td>{(100*A.pca.explained[i]).toFixed(2)}%</td><td>{(100*A.pca.cumulative[i]).toFixed(2)}%</td></tr>)}</tbody></table></details>
      <details className="py-2"><summary>{t("군집은 탐색적 분류","Clusters are exploratory")}</summary><p className="text-sm my-2">{A.clustering.silhouette_by_k.map(x=>`k=${x.k}: ${x.silhouette.toFixed(3)}`).join(" · ")}. {t("k=4는 최댓값이 아닙니다. 서열 라벨을 사용하지 않습니다.","k=4 does not maximize silhouette. Labels do not imply rank.")} Seed ARI min/median {A.clustering.seed_stability.min_ari.toFixed(3)} / {A.clustering.seed_stability.median_ari.toFixed(3)}.</p><svg viewBox="0 0 600 320" className="w-full max-w-2xl" role="img" aria-label="Clusters in principal component space"><path d="M20 160 H580 M300 20 V300" stroke="#cbd5e1"/>{A.clustering.points.map(p=><circle key={p.unit} cx={300+p.pc1*24} cy={160-p.pc2*26} r="3.5" fill={COLORS[p.cluster]} opacity=".7"><title>{tr(A.universities.find(u=>u.unit===p.unit)?.name)} · PC1 {p.pc1.toFixed(2)} / PC2 {p.pc2.toFixed(2)}</title></circle>)}</svg></details>
      <div className="flex flex-wrap gap-4 text-sm underline mt-4">{["analysis","input_matrix","history","quality","candidate","missing_sensitivity","audit_summary"].map(k=><a key={k} href={`${import.meta.env.BASE_URL}data/atlas21/${k}.json`} download>{k}.json</a>)}</div>
    </Section>
    <Section title={t("보존된 153개교 표본의 비교 후보","Preserved candidates on the 153-university sample")}>
      <p className="text-sm mb-3">{t("CONSTRAINED를 기본 비교 후보로 추천합니다. 원래 연구 비중을 유지하고 나머지 4개 영역에 잔여 비중을 비례 배분합니다. 학위과정생 비율과 통합 이력 제한을 결합한 엄격 후보는 ","CONSTRAINED is the primary candidate for review: preserve the original research share and allocate the remainder proportionally to the other four domains. The stricter candidate combines degree-student share and lineage restrictions: ")}{C.n}{t("곳입니다. 현재 전체 153곳 순위와 직접 혼동하지 마세요."," universities. Its ranks are distinct from the published 153-university ranking.")}</p>
      <p className="text-sm mb-3">{t("학위과정생 자료는 153곳, 국제 공동연구 결합은 50곳에서 확보했습니다. 외국인 교수·유학생 학업 유지·졸업 성과와 학문계열 보정은 미확보입니다. 단일 유학생 비율은 국제 교육의 질을 증명하지 않습니다.","Degree-student data cover 153 universities; the coauthorship combination covers 50. Foreign faculty, retention, graduation outcomes and discipline adjustment remain unavailable. Student share alone does not establish international educational quality.")}</p>
      <details><summary>{t("엄격 후보 TOP 30","Strict candidate top 30")} ({C.n})</summary><table className="data"><thead><tr><th>{tr("대학")}</th><th>{tr("순위")}</th><th>{t("기존 전체 / 동일 표본","Baseline global / common sample")}</th></tr></thead><tbody>{[...C.rows].sort((a,b)=>a.rank-b.rank).slice(0,30).map(r=><tr key={r.unit}><td>{tr(r.name)}</td><td>{r.rank}</td><td>{r.baseline_global_rank} / {r.baseline_common_rank}</td></tr>)}</tbody></table></details>
      <Link to="/method" className="inline-block underline text-sm mt-4">{tr("평가 방법")} →</Link>
    </Section>
  </div>;
}
