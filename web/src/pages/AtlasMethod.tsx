import { useTranslation, Link } from "../lib/i18n";
import AtlasReproducibility from "../components/AtlasReproducibility";
import { Loading, Notes, PageHead, Section } from "../components/ui";
import { DOMAIN_COLOR, DOMAIN_KO, MODEL_KO, type Excluded, type Model, type Ranking } from "../lib/atlas";
import { useData } from "../lib/data";
import { AGENCY_LABEL } from "../lib/labels";
import { GROUP_COLOR_HEX, METHOD_DOMAIN_ORDER } from "../lib/tokens";

const ALL_DOM_KO: Record<string, string> = {
  ...DOMAIN_KO,
  reputation: "평판조사",
  awards: "교수·동문 수상",
  size: "복합 1인당 학술성과(기존 분류)",
  industry: "산학협력",
};

const f = (x: number, d = 1) => x.toLocaleString("ko-KR", { maximumFractionDigits: d, minimumFractionDigits: d });

export default function AtlasMethod() {
  const { tr } = useTranslation();
  const { data: M } = useData<Model>("atlas/model.json");
  const { data: R } = useData<Ranking>("atlas/ranking.json");
  const { data: E } = useData<Excluded>("atlas/excluded.json");

  if (!M || !R || !E) return <Loading />;

  const doms = METHOD_DOMAIN_ORDER.filter((d) => M.weights.initial[d] != null || M.weights.reclassified_all[d] != null);
  const pc1 = M.pca.components[0];

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div>
      <PageHead
        title={tr("평가 방법")}
        meta={
          <span className="num">
            {tr("{0}년 공시 · {1}개 대학 · {2}개 지표 · 5개 영역 · 연구용", R.year, M.n_evaluated, M.indicators.length)}
          </span>
        }
        right={
          <div className="flex flex-wrap gap-1.5">
            {[
              ["reproducibility", "충족률"],
              ["weights-method", "가중치"],
              ["indicators-method", "지표 18개"],
              ["models-method", "모형·민감도"],
              ["clusters-method", "유형·구조"],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => scrollTo(id)}
                className="h-7 px-2.5 rounded-md border border-line bg-subtle text-[12px] text-ink-soft hover:text-ink hover:border-line-strong transition-colors"
              >
                {tr(label)}
              </button>
            ))}
          </div>
        }
      />

      <p className="py-4 text-sm"><Link className="underline text-accent" to="/method/beta">{tr("2.1 모형 비교·검수 결과 보기")} →</Link></p>
      <Notes><p>{tr("지역 표기는 수집 당시 행정구역 기준입니다. 전남광주는 2026년 통합 이후 원자료 라벨이며, 2025년 당시 통계 경계와 다를 수 있습니다.")}</p><p>{tr("기관 방법론의 공통 영역 재분류에는 해석이 들어갑니다. ARWU의 PCP는 복합 1인당 학술성과이고, CWUR의 동문 취업성과는 현재 졸업생 취업률과 다른 개념입니다. 세부 재분류 검토는 베타 보고서에 공개합니다.")}</p></Notes>
      <Notes><p>{tr("아래 가중치 표는 보존된 기본 모형의 기록입니다. size 키의 ARWU PCP는 복합 1인당 학술성과이며, 총량 추가 변형이 PCP를 재현하는 것은 아닙니다. 최신 원문 배점 검증과 분류는 2.1 베타에서 확인할 수 있습니다.")}</p></Notes>
      <AtlasReproducibility />

      <Section
        id="weights-method"
        title={tr("1. 가중치 통합")}
        sub={tr("5개 평가기관 세부 지표 재분류")}
      >
        {/* Visual Comparison Bar */}
        <div className="mb-5 space-y-2.5 rounded-lg border border-line bg-subtle/50 p-4">
          {[
            {
              label: tr("5개 기관 재분류"),
              items: doms.map((d) => ({ key: d, w: M.weights.reclassified_all[d] ?? 0 })),
            },
            {
              label: tr("ATLAS 적용 (가용 5개 영역)"),
              items: doms.map((d) => ({
                key: d,
                w: M.weights.consensus_available[d] != null ? 100 * M.weights.consensus_available[d] : 0,
              })),
            },
          ].map((row) => (
            <div key={row.label}>
              <div className="text-[12px] font-medium text-ink-soft mb-1">{row.label}</div>
              <div className="flex h-6 w-full gap-0.5 rounded-md overflow-hidden">
                {row.items
                  .filter((it) => it.w > 0)
                  .map((it) => (
                    <div
                      key={it.key}
                      title={`${tr(ALL_DOM_KO[it.key])} ${f(it.w, 1)}%`}
                      style={{ width: `${it.w}%`, background: GROUP_COLOR_HEX[it.key] ?? "#64748B" }}
                      className="h-full flex items-center justify-center text-[11px] font-medium text-white num overflow-hidden"
                    >
                      {it.w >= 8 ? `${Math.round(it.w)}%` : ""}
                    </div>
                  ))}
              </div>
            </div>
          ))}
          <ul className="pt-1 flex flex-wrap gap-x-3.5 gap-y-1 text-[11.5px] text-ink-soft">
            {doms.map((d) => (
              <li key={d} className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-[2px]" style={{ background: GROUP_COLOR_HEX[d] ?? "#64748B" }} />
                <span>{tr(ALL_DOM_KO[d])}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="scroll-x">
          <table className="data min-w-[640px]">
            <thead>
              <tr>
                <th>{tr("평가 영역")}</th>
                <th className="text-right">{tr("초기값(대분류)")}</th>
                <th className="text-right">{tr("세부 지표 재분류")}</th>
                {Object.keys(M.weights.per_agency).map((a) => (
                  <th key={a} className="text-right">
                    {tr(AGENCY_LABEL[a])}
                  </th>
                ))}
                <th className="text-right">{tr("ATLAS 적용")}</th>
              </tr>
            </thead>
            <tbody>
              {doms.map((d) => (
                <tr key={d}>
                  <td className="whitespace-nowrap">
                    <span className="inline-flex items-center gap-2">
                      <span className="h-2 w-2 rounded-[2px]" style={{ background: GROUP_COLOR_HEX[d] ?? "#64748B" }} />
                      <span>{tr(ALL_DOM_KO[d])}</span>
                    </span>
                  </td>
                  <td className="num text-right">{f(M.weights.initial[d] ?? 0, 2)}%</td>
                  <td className="num text-right">{f(M.weights.reclassified_all[d] ?? 0, 2)}%</td>
                  {Object.values(M.weights.per_agency).map((w, i) => (
                    <td key={i} className="num text-right text-ink-soft">
                      {f(w[d] ?? 0)}
                    </td>
                  ))}
                  <td className="num text-right font-semibold text-ink">
                    {M.weights.consensus_available[d] != null ? `${f(100 * M.weights.consensus_available[d], 1)}%` : "–"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Notes>
          <p>
            {tr(
              "초기값은 각 기관이 발표한 대분류를 기준으로 낸 값입니다. 세부 지표를 하나씩 다시 분류하면(예: 한경 '연구성과' 안의 평판도 8%와 산학협력 10%, 중앙일보 '교수연구' 안의 산학협력 20점) 연구성과 비중이 줄고 평판·산학협력 비중이 늘어납니다. 기관마다 합계를 100으로 맞춘 뒤 5개 기관에 같은 비중(1/5)을 주었습니다.",
            )}
          </p>
          <p>
            {tr(
              "ATLAS 적용 열은 자료를 확보한 5개 영역만 남겨 합이 100%가 되도록 다시 나눈 값입니다. 평판조사·수상·산학협력은 자료가 없거나 대학마다 공시 여부가 달라 넣지 않았고, 다른 지표로 대신하지 않았습니다.",
            )}
          </p>
        </Notes>
      </Section>

      <Section id="indicators-method" title={tr("2. 지표 18개")}>
        <div className="scroll-x">
          <table className="data min-w-[780px]">
            <thead>
              <tr>
                <th>{tr("영역")}</th>
                <th>{tr("지표")}</th>
                <th className="text-right">{tr("중앙값")}</th>
                <th className="text-right">{tr("최소–최대")}</th>
                <th className="text-right">{tr("왜도")}</th>
                <th className="text-right">{tr("극단값")}</th>
                <th>{tr("변환")}</th>
                <th className="text-right">VIF</th>
              </tr>
            </thead>
            <tbody>
              {M.indicators.map((x) => (
                <tr key={x.key}>
                  <td className="text-[12px] text-ink-soft whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-[2px]" style={{ background: DOMAIN_COLOR[x.domain] }} />
                      <span>{tr(DOMAIN_KO[x.domain])}</span>
                    </span>
                  </td>
                  <td>
                    {tr(x.ko)}
                    {x.dir < 0 && <span className="text-[11px] text-ink-muted">{tr(" (낮을수록 좋음)")}</span>}
                  </td>
                  <td className="num text-right">{f(x.desc.median, 2)}</td>
                  <td className="num text-right text-ink-soft">
                    {f(x.desc.min, 1)}–{f(x.desc.max, 1)}
                  </td>
                  <td className="num text-right">{f(x.desc.skew, 2)}</td>
                  <td className="num text-right">{x.desc.outliers_iqr}</td>
                  <td className="text-[12px] text-ink-soft">
                    {tr("{0}상하위 1% 윈저라이징 · Z", x.log ? "로그 · " : "")}
                  </td>
                  <td className={`num text-right ${x.vif > 5 ? "font-semibold text-down" : "text-ink-soft"}`}>
                    {f(x.vif, 1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Notes label={tr("쓰지 않은 지표 ({0}개) 및 고상관 쌍", M.excluded_indicators.length)}>
          <ul className="space-y-1">
            {M.excluded_indicators.map((x) => (
              <li key={x.name}>
                <b className="text-ink">{tr(x.name)}</b> — {tr(x.reason)}
              </li>
            ))}
          </ul>
          {M.high_corr_pairs.length > 0 && (
            <p className="pt-1">
              {tr(
                "스피어만 상관 0.8 이상인 지표 쌍: {0}",
                M.high_corr_pairs
                  .map(([a, b, r]) =>
                    tr(
                      "{0} · {1} ({2})",
                      M.indicators.find((i) => i.key === a)?.ko,
                      M.indicators.find((i) => i.key === b)?.ko,
                      r,
                    ),
                  )
                  .join(", "),
              )}
            </p>
          )}
          <p>
            {tr(
              "지표는 높을수록 좋은 방향으로 맞춘 뒤, 치우친 금액·논문 지표는 로그로 바꾸고 상하위 1%를 경계값으로 눌러(윈저라이징) Z점수로 표준화했습니다. 금액 지표는 그해 전국 중앙값 대비 값입니다. 영역 점수는 영역 안 지표 Z점수의 평균입니다. 극단값은 사분위범위 3배 밖의 대학 수입니다.",
            )}
          </p>
        </Notes>
      </Section>

      <Section id="models-method" title={tr("3. 표준화·모형 비교·민감도")}>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <h3 className="font-semibold text-ink text-[14px] mb-2">{tr("표준화 방식 비교")}</h3>
            <div className="scroll-x">
              <table className="data">
                <thead>
                  <tr>
                    <th>{tr("방식")}</th>
                    <th className="text-right">{tr("스피어만")}</th>
                    <th className="text-right">{tr("켄달")}</th>
                    <th className="text-right">{tr("최대 이동")}</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(M.normalization).map(([k, v]) => (
                    <tr key={k}>
                      <td>{tr(k)}</td>
                      <td className="num text-right font-medium">{v.spearman}</td>
                      <td className="num text-right text-ink-soft">{v.kendall}</td>
                      <td className="num text-right text-ink-soft">{v.max_rank_shift}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-ink text-[14px] mb-2">{tr("모형 간 순위 상관")}</h3>
            <div className="scroll-x">
              <table className="data">
                <thead>
                  <tr>
                    <th>{tr("모형")}</th>
                    <th className="text-right">{tr("스피어만")}</th>
                    <th className="text-right">{tr("켄달")}</th>
                  </tr>
                </thead>
                <tbody>
                  {M.model_corr
                    .filter((c) => c.a !== "objective" && c.b !== "objective")
                    .map((c) => (
                      <tr key={c.a + c.b}>
                        <td className="text-[13px]">
                          {tr(MODEL_KO[c.a])} · {tr(MODEL_KO[c.b])}
                        </td>
                        <td className="num text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <span className="hidden sm:inline-block w-14 h-1.5 rounded-full bg-muted overflow-hidden">
                              <span className="block h-full bg-accent/80" style={{ width: `${c.spearman * 100}%` }} />
                            </span>
                            <span className="font-medium">{c.spearman}</span>
                          </div>
                        </td>
                        <td className="num text-right text-ink-soft">{c.kendall}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <h3 className="font-semibold text-ink text-[14px] mb-2">{tr("PCA·엔트로피 지표 가중치")}</h3>
            <div className="scroll-x">
              <table className="data">
                <thead>
                  <tr>
                    <th>{tr("지표")}</th>
                    <th className="text-right">PCA</th>
                    <th className="text-right">{tr("엔트로피")}</th>
                    <th className="text-right">{tr("PC1 적재량")}</th>
                  </tr>
                </thead>
                <tbody>
                  {M.indicators.map((x) => (
                    <tr key={x.key}>
                      <td className="text-[13px]">{tr(x.ko)}</td>
                      <td className="num text-right">{f(100 * M.weights.pca[x.key])}%</td>
                      <td className="num text-right">{f(100 * M.weights.entropy[x.key])}%</td>
                      <td className={`num text-right ${pc1.loadings[x.key] < 0 ? "text-down" : "text-ink-soft"}`}>
                        {pc1.loadings[x.key]}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-ink text-[14px] mb-2">{tr("민감도: 영역 가중치 ×0.5 · ×1.5")}</h3>
            <div className="scroll-x">
              <table className="data">
                <thead>
                  <tr>
                    <th>{tr("영역")}</th>
                    <th className="text-right">{tr("배율")}</th>
                    <th className="text-right">{tr("스피어만")}</th>
                    <th className="text-right">{tr("평균 이동")}</th>
                    <th className="text-right">{tr("최대 이동")}</th>
                  </tr>
                </thead>
                <tbody>
                  {M.sensitivity.map((s) => (
                    <tr key={s.domain + s.factor}>
                      <td className="text-[13px]">{tr(DOMAIN_KO[s.domain])}</td>
                      <td className="num text-right">×{s.factor}</td>
                      <td className="num text-right">{s.spearman}</td>
                      <td className="num text-right">{s.mean_abs_shift}</td>
                      <td className="num text-right">{s.max_shift}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <Notes>
          <p>
            {tr(
              "고윳값 1 초과 주성분 {0}개, 첫 주성분 설명력 {1}%{2}. 통계적 가중치는 지표의 분산 구조를 반영할 뿐 교육적 중요도를 뜻하지 않습니다.",
              M.pca.kept.length,
              f(100 * pc1.explained),
              M.pca.pc1_mixed_signs ? ". 첫 주성분 적재량에 음수가 섞여 있어 하나의 '경쟁력' 축으로 해석하기 어렵습니다" : "",
            )}
          </p>
        </Notes>
      </Section>

      <Section
        id="clusters-method"
        title={tr("4. 대학 유형(군집)과 구조 요인")}
        sub={tr("k={0} · 실루엣 {1}", M.clusters.k, M.clusters.silhouette[String(M.clusters.k)])}
      >
        <div className="scroll-x">
          <table className="data min-w-[640px]">
            <thead>
              <tr>
                <th>{tr("유형")}</th>
                <th className="text-right">{tr("대학 수")}</th>
                {["research", "education", "outcomes", "sustainability", "international"].map((d) => (
                  <th key={d} className="text-right">
                    {tr(DOMAIN_KO[d])}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {R.clusters.map((c) => (
                <tr key={c.id}>
                  <td className="whitespace-nowrap font-medium">{tr(c.label)}</td>
                  <td className="num text-right">{c.n}</td>
                  {Object.values(c.centroid).map((v, i) => {
                    const score = 50 + 10 * v;
                    return (
                      <td
                        key={i}
                        className={`num text-right font-medium ${
                          score >= 55 ? "text-up" : score <= 45 ? "text-down" : "text-ink-soft"
                        }`}
                      >
                        {f(score)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 className="mt-6 font-semibold text-ink text-[14px] mb-2">
          {tr("구조 요인별 평균 점수")} <span className="num font-normal text-ink-muted ml-1">R² = {M.structure_reg.r2}</span>
        </h3>
        <div className="scroll-x">
          <table className="data">
            <thead>
              <tr>
                <th>{tr("요인")}</th>
                <th className="text-right">{tr("해당")}</th>
                <th className="text-right">{tr("비해당")}</th>
                <th className="text-right">{tr("평균 점수(해당/비해당)")}</th>
                <th className="text-right">{tr("p값")}</th>
              </tr>
            </thead>
            <tbody>
              {M.structure.map((s) => (
                <tr key={s.factor}>
                  <td>{tr(s.factor)}</td>
                  <td className="num text-right">{s.n_yes}</td>
                  <td className="num text-right">{s.n_no}</td>
                  <td className="num text-right">
                    <b className="text-ink">{f(s.mean_t_yes)}</b> / <span className="text-ink-muted">{f(s.mean_t_no)}</span>
                  </td>
                  <td className="num text-right text-ink-soft">
                    {s.mannwhitney_p < 0.001 ? "<0.001" : f(s.mannwhitney_p, 3)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section
        title={tr("5. 평가 제외 대학 ({0}곳)", E.length)}
        id="excluded"
        right={
          <Link className="text-[12.5px] text-ink-soft hover:text-ink underline" to="/stability">
            {tr("신뢰도 보기")} →
          </Link>
        }
      >
        <Notes label={tr("제외 대학 {0}곳 목록", E.length)}>
          <div className="scroll-x pt-1">
            <table className="data min-w-[520px]">
              <thead>
                <tr>
                  <th>{tr("대학")}</th>
                  <th>{tr("설립")}</th>
                  <th>{tr("사유")}</th>
                </tr>
              </thead>
              <tbody>
                {E.map((e) => (
                  <tr key={e.unit}>
                    <td className="whitespace-nowrap font-medium text-ink">{tr(e.name)}</td>
                    <td className="text-[12px] whitespace-nowrap">{tr(e.estab)}</td>
                    <td className="text-[12.5px] text-ink-soft">{tr(e.reason)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Notes>
      </Section>
    </div>
  );
}
