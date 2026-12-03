import { Link } from "react-router-dom";
import AtlasReproducibility from "../components/AtlasReproducibility";
import { Loading, Notes, PageHead, Section } from "../components/ui";
import { DOMAIN_KO, MODEL_KO, type Excluded, type Model, type Ranking } from "../lib/atlas";
import { useData } from "../lib/data";
import { AGENCY_LABEL } from "../lib/labels";

const ALL_DOM_KO: Record<string, string> = { ...DOMAIN_KO, reputation: "평판조사", awards: "교수·동문 수상", size: "규모 보정", industry: "산학협력" };
const f = (x: number, d = 1) => x.toLocaleString("ko-KR", { maximumFractionDigits: d, minimumFractionDigits: d });

export default function AtlasMethod() {
  const { data: M } = useData<Model>("atlas/model.json");
  const { data: R } = useData<Ranking>("atlas/ranking.json");
  const { data: E } = useData<Excluded>("atlas/excluded.json");
  if (!M || !R || !E) return <Loading />;
  const doms = Object.keys(M.weights.initial);
  const pc1 = M.pca.components[0];
  return (
    <div>
      <PageHead kicker="ATLAS METHOD" title="ATLAS INDEX는 이렇게 만들었다">{R.year}년 공시 기준 {M.n_evaluated}개 대학, {M.indicators.length}개 지표, 5개 영역.</PageHead>

      <AtlasReproducibility />

      <Section title="1. 가중치: 5개 평가기관의 지표 구성을 통합">
        <div className="scroll-x"><table className="data min-w-[640px]">
          <thead><tr><th>평가 영역</th><th className="text-right">초기값(대분류)</th><th className="text-right">세부 지표 재분류</th>{Object.keys(M.weights.per_agency).map((a) => <th key={a} className="text-right">{AGENCY_LABEL[a]}</th>)}<th className="text-right">ATLAS 적용</th></tr></thead>
          <tbody>{doms.map((d) => (
            <tr key={d}><td>{ALL_DOM_KO[d]}</td><td className="num text-right">{f(M.weights.initial[d], 2)}%</td><td className="num text-right">{f(M.weights.reclassified_all[d] ?? 0, 2)}%</td>
              {Object.values(M.weights.per_agency).map((w, i) => <td key={i} className="num text-right text-ink-soft">{f(w[d] ?? 0)}</td>)}
              <td className="num text-right font-medium">{M.weights.consensus_available[d] != null ? `${f(100 * M.weights.consensus_available[d], 1)}%` : "–"}</td></tr>
          ))}</tbody>
        </table></div>
        <Notes>
          <p>초기값은 각 기관이 발표한 대분류를 기준으로 낸 값입니다. 세부 지표를 하나씩 다시 분류하면(예: 한경 '연구성과' 안의 평판도 8%와 산학협력 10%, 중앙일보 '교수연구' 안의 산학협력 20점) 연구성과 비중이 줄고 평판·산학협력 비중이 늘어납니다. 기관마다 합계를 100으로 맞춘 뒤 5개 기관에 같은 비중(1/5)을 주었습니다.</p>
          <p>ATLAS 적용 열은 자료를 확보한 5개 영역만 남겨 합이 100%가 되도록 다시 나눈 값입니다. 평판조사·수상·산학협력은 자료가 없거나 대학마다 공시 여부가 달라 넣지 않았고, 다른 지표로 대신하지 않았습니다.</p>
        </Notes>
      </Section>

      <Section title="2. 지표">
        <div className="scroll-x"><table className="data min-w-[820px]">
          <thead><tr><th>영역</th><th>지표</th><th className="text-right">중앙값</th><th className="text-right">최소–최대</th><th className="text-right">왜도</th><th className="text-right">극단값</th><th>변환</th><th className="text-right">VIF</th></tr></thead>
          <tbody>{M.indicators.map((x) => (
            <tr key={x.key}><td className="text-[12px] text-ink-soft whitespace-nowrap">{DOMAIN_KO[x.domain]}</td><td>{x.ko}{x.dir < 0 && <span className="text-[11px] text-ink-muted"> (낮을수록 좋음)</span>}</td>
              <td className="num text-right">{f(x.desc.median, 2)}</td><td className="num text-right text-ink-soft">{f(x.desc.min, 1)}–{f(x.desc.max, 1)}</td>
              <td className="num text-right">{f(x.desc.skew, 2)}</td><td className="num text-right">{x.desc.outliers_iqr}</td>
              <td className="text-[12px]">{x.log ? "로그 · " : ""}상하위 1% 윈저라이징 · Z</td><td className={`num text-right ${x.vif > 5 ? "text-burgundy" : ""}`}>{f(x.vif, 1)}</td></tr>
          ))}</tbody>
        </table></div>
        <h3 className="mt-5 font-bold text-navy text-[15px]">쓰지 않은 지표</h3>
        <ul className="mt-2 text-[14px] space-y-1">{M.excluded_indicators.map((x) => <li key={x.name}><b>{x.name}</b> — <span className="text-ink-soft">{x.reason}</span></li>)}</ul>
        {M.high_corr_pairs.length > 0 && <p className="mt-3 text-[13px] text-ink-soft">스피어만 상관 0.8 이상인 지표 쌍: {M.high_corr_pairs.map(([a, b, r]) => `${M.indicators.find((i) => i.key === a)?.ko} · ${M.indicators.find((i) => i.key === b)?.ko} (${r})`).join(", ")}</p>}
        <Notes>
          <p>지표는 높을수록 좋은 방향으로 맞춘 뒤, 치우친 금액·논문 지표는 로그로 바꾸고 상하위 1%를 경계값으로 눌러(윈저라이징) Z점수로 표준화했습니다. 금액 지표는 그해 전국 중앙값 대비 값입니다. 영역 점수는 영역 안 지표 Z점수의 평균입니다. 극단값은 사분위범위 3배 밖의 대학 수입니다.</p>
          <p>{M.openalex.used ? <>피인용 지표는 OpenAlex의 분야·연도 정규화 피인용 백분위로 센 상위 10%·1% 논문 비율이며, 최근 4년 논문(예: {R.year}년 평가 ↔ {R.year - 4}–{R.year - 1}년 논문) 50편 이상인 대학만 계산했습니다.</> : <>OpenAlex 피인용 지표는 수집 충족률 {f(100 * M.openalex.coverage, 0)}%로 포함 기준(90%)에 못 미쳐 이번 점수에서 제외했습니다. 부분 수집값은 0으로 채우지 않습니다.</>}</p>
        </Notes>
      </Section>

      <Section title="3. 표준화 방식과 모형 비교">
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="font-bold text-navy text-[15px] mb-2">표준화 방식을 바꾸면</h3>
            <table className="data"><thead><tr><th>방식</th><th className="text-right">스피어만</th><th className="text-right">켄달</th><th className="text-right">최대 순위 이동</th></tr></thead>
              <tbody>{Object.entries(M.normalization).map(([k, v]) => <tr key={k}><td>{k}</td><td className="num text-right">{v.spearman}</td><td className="num text-right">{v.kendall}</td><td className="num text-right">{v.max_rank_shift}</td></tr>)}</tbody></table>
          </div>
          <div>
            <h3 className="font-bold text-navy text-[15px] mb-2">모형끼리의 순위 상관</h3>
            <table className="data"><thead><tr><th>모형</th><th className="text-right">스피어만</th><th className="text-right">켄달</th></tr></thead>
              <tbody>{M.model_corr.filter((c) => c.a !== "objective" && c.b !== "objective").map((c) => <tr key={c.a + c.b}><td className="text-[13px]">{MODEL_KO[c.a]} · {MODEL_KO[c.b]}</td><td className="num text-right">{c.spearman}</td><td className="num text-right">{c.kendall}</td></tr>)}</tbody></table>
          </div>
        </div>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="font-bold text-navy text-[15px] mb-2">PCA·엔트로피 가중치(통계적 가중치)</h3>
            <table className="data"><thead><tr><th>지표</th><th className="text-right">PCA</th><th className="text-right">엔트로피</th><th className="text-right">PC1 적재량</th></tr></thead>
              <tbody>{M.indicators.map((x) => <tr key={x.key}><td className="text-[13px]">{x.ko}</td><td className="num text-right">{f(100 * M.weights.pca[x.key])}%</td><td className="num text-right">{f(100 * M.weights.entropy[x.key])}%</td><td className="num text-right">{pc1.loadings[x.key]}</td></tr>)}</tbody></table>
            <p className="mt-2 text-[12px] text-ink-soft">고윳값 1 초과 주성분 {M.pca.kept.length}개, 첫 주성분 설명력 {f(100 * pc1.explained)}%{M.pca.pc1_mixed_signs ? ". 첫 주성분 적재량에 음수가 섞여 있어 하나의 '경쟁력' 축으로 해석하기 어렵습니다" : ""}. 통계적 가중치는 지표의 분산 구조를 반영할 뿐 교육적 중요도를 뜻하지 않습니다.</p>
          </div>
          <div>
            <h3 className="font-bold text-navy text-[15px] mb-2">민감도: 영역 가중치를 절반·1.5배로</h3>
            <table className="data"><thead><tr><th>영역</th><th className="text-right">배율</th><th className="text-right">스피어만</th><th className="text-right">평균 이동</th><th className="text-right">최대 이동</th></tr></thead>
              <tbody>{M.sensitivity.map((s) => <tr key={s.domain + s.factor}><td className="text-[13px]">{DOMAIN_KO[s.domain]}</td><td className="num text-right">×{s.factor}</td><td className="num text-right">{s.spearman}</td><td className="num text-right">{s.mean_abs_shift}</td><td className="num text-right">{s.max_shift}</td></tr>)}</tbody></table>
          </div>
        </div>
        <Notes>
          <p>규모 보정: 기본 모형은 1인당 지표만 써서 규모 효과를 지표 안에서 처리합니다. 비교용으로 규모(총 논문·총 연구비·재학생 수)를 독립 영역으로 둔 모형도 계산했습니다({MODEL_KO.consensus} 대비 스피어만 {M.model_corr.find((c) => c.a === "consensus" && c.b === "consensus_size")?.spearman}).</p>
        </Notes>
      </Section>

      <Section title="4. 대학 유형(군집)과 구조 요인">
        <p className="text-[14px] text-ink-soft mb-3">영역 점수로 k-평균 군집 분석(k={M.clusters.k}, 실루엣 {M.clusters.silhouette[String(M.clusters.k)]}).</p>
        <div className="scroll-x"><table className="data min-w-[640px]"><thead><tr><th>유형</th><th className="text-right">대학 수</th>{["research", "education", "outcomes", "sustainability", "international"].map((d) => <th key={d} className="text-right">{DOMAIN_KO[d]}</th>)}</tr></thead>
          <tbody>{R.clusters.map((c) => <tr key={c.id}><td className="whitespace-nowrap">{c.label}</td><td className="num text-right">{c.n}</td>{Object.values(c.centroid).map((v, i) => <td key={i} className="num text-right">{f(50 + 10 * v)}</td>)}</tr>)}</tbody></table></div>
        <h3 className="mt-5 font-bold text-navy text-[15px] mb-2">구조 요인별 평균 점수</h3>
        <table className="data"><thead><tr><th>요인</th><th className="text-right">해당</th><th className="text-right">비해당</th><th className="text-right">평균 점수(해당/비해당)</th><th className="text-right">p값</th></tr></thead>
          <tbody>{M.structure.map((s) => <tr key={s.factor}><td>{s.factor}</td><td className="num text-right">{s.n_yes}</td><td className="num text-right">{s.n_no}</td><td className="num text-right">{f(s.mean_t_yes)} / {f(s.mean_t_no)}</td><td className="num text-right">{s.mannwhitney_p < 0.001 ? "<0.001" : f(s.mannwhitney_p, 3)}</td></tr>)}</tbody></table>
        <p className="mt-2 text-[12px] text-ink-soft">여섯 요인을 함께 넣은 회귀의 설명력 R² = {M.structure_reg.r2}. 의대 보유·규모 같은 구조가 점수와 함께 움직인다는 뜻이며, 원인이라는 뜻은 아닙니다.</p>
      </Section>

      <Section title="5. 평가에서 제외한 대학" id="excluded">
        <p className="text-[14px] text-ink-soft mb-2">일반대학(학교종류 '대학교') 중 {E.length}곳. 제2~4캠퍼스는 본교에 합쳐 평가했고, 분교는 따로 평가했습니다.</p>
        <div className="scroll-x"><table className="data min-w-[560px]"><thead><tr><th>대학</th><th>설립</th><th>사유</th></tr></thead>
          <tbody>{E.map((e) => <tr key={e.unit}><td className="whitespace-nowrap">{e.name}</td><td className="text-[12px]">{e.estab}</td><td className="text-[13px] text-ink-soft">{e.reason}</td></tr>)}</tbody></table></div>
        <p className="mt-3 text-[13px]"><Link className="underline text-navy" to="/stability">가중치를 바꿔도 순위가 유지되는지 보기 →</Link></p>
      </Section>
    </div>
  );
}
