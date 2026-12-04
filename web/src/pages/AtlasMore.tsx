import { useTranslation, Link, useNavigate } from "../lib/i18n";
import { useMemo, useState } from "react";
import GapScatterChart from "../components/GapScatterChart";
import StabilityRangeBar from "../components/StabilityRangeBar";
import { Empty, Loading, Notes, PageHead, SearchInput, Section, Segmented, Select } from "../components/ui";
import { DOMAINS, DOMAIN_COLOR, DOMAIN_KO, MODEL_KO, type Gap, type Momentum, type Ranking } from "../lib/atlas";
import { useData } from "../lib/data";
import { AGENCY_FULL } from "../lib/labels";

function useUnits() {
  const { data: R } = useData<Ranking>("atlas/ranking.json");
  const by = useMemo(() => new Map((R?.univ ?? []).map((u) => [u.unit, u])), [R]);
  return { R, by };
}

const Name = ({ u }: { u?: { eid: string | null; name: string } }) => {
  const { tr } = useTranslation();
  if (!u) return <>–</>;
  return u.eid ? (
    <Link className="text-ink hover:text-accent hover:underline" to={`/u/${u.eid}`}>
      {tr(u.name)}
    </Link>
  ) : (
    <span>{tr(u.name)}</span>
  );
};

export function MomentumPage() {
  const { tr } = useTranslation();
  const { R, by } = useUnits();
  const { data: M } = useData<Momentum>("atlas/momentum.json");
  const [span, setSpan] = useState("5");
  const [dom, setDom] = useState("all");

  if (!R || !M) return <Loading />;
  const m = M[span];
  if (!m) return <Empty>{tr("자료가 없습니다.")}</Empty>;

  const val = (x: (typeof m.rows)[number]) => (dom === "all" ? x.d_score : x.d_domain[dom]);
  const sorted = [...m.rows].sort((a, b) => val(b) - val(a));
  const upCount = sorted.filter((r) => val(r) > 0).length;
  const downCount = sorted.filter((r) => val(r) < 0).length;
  const topGain = sorted[0];
  const topDrop = sorted.at(-1);
  const maxAbs = Math.max(1, ...sorted.slice(0, 20).map((r) => Math.abs(val(r))), ...sorted.slice(-20).map((r) => Math.abs(val(r))));

  const topDriver = (x: (typeof m.rows)[number], up: boolean) => {
    if (dom !== "all") return null;
    const entries = DOMAINS.map((d) => [d, x.d_domain[d] ?? 0] as const);
    entries.sort((a, b) => (up ? b[1] - a[1] : a[1] - b[1]));
    return entries[0];
  };

  const List = ({ rows, up }: { rows: typeof sorted; up: boolean }) => (
    <ol className="divide-y divide-line">
      {rows.map((x, i) => {
        const u = by.get(x.unit);
        const v = val(x);
        const drv = topDriver(x, up);
        const barPct = Math.min(100, (Math.abs(v) / maxAbs) * 100);
        return (
          <li key={x.unit} className="flex items-center gap-2.5 py-2 text-[13.5px]">
            <span className="num w-5 text-ink-faint text-right text-[12px]">{i + 1}</span>
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline gap-1.5">
                <span className="truncate font-medium">
                  <Name u={u} />
                </span>
                {u && <span className="num text-[11px] text-ink-faint shrink-0">#{u.rank}</span>}
              </div>
              {drv && (
                <div className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-ink-muted">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: DOMAIN_COLOR[drv[0]] }} />
                  <span>{tr(DOMAIN_KO[drv[0]])}</span>
                  <span className="num">
                    {drv[1] > 0 ? `+${drv[1].toFixed(1)}` : drv[1].toFixed(1)}
                  </span>
                </div>
              )}
            </div>
            <span className="w-20 sm:w-24 h-1.5 rounded-full bg-muted overflow-hidden shrink-0" aria-hidden="true">
              <span
                className={`block h-full rounded-full ${up ? "bg-up" : "bg-down"}`}
                style={{ width: `${barPct}%` }}
              />
            </span>
            <span className={`num w-14 text-right font-semibold shrink-0 ${up ? "text-up" : "text-down"}`}>
              {v > 0 ? `+${v.toFixed(1)}` : v.toFixed(1)}
            </span>
          </li>
        );
      })}
    </ol>
  );

  return (
    <div>
      <PageHead
        title={tr("상승 순위")}
        meta={
          <span className="num">
            {m.from} → {m.to} · {tr("{0}개 대학", m.n)}
          </span>
        }
        right={
          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              value={span}
              onChange={setSpan}
              ariaLabel={tr("비교 기간")}
              items={[
                { value: "3", label: "3년" },
                { value: "5", label: "5년" },
                { value: "10", label: "10년" },
              ]}
            />
            <Select
              label={tr("영역")}
              hideLabel
              value={dom}
              onChange={setDom}
              options={[["all", "종합"], ...DOMAINS.map((d) => [d, DOMAIN_KO[d]] as [string, string])]}
            />
          </div>
        }
      />

      {/* Compact 4-metric Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-b border-line">
        <div>
          <div className="text-[11.5px] text-ink-muted">{tr("상승 대학")}</div>
          <div className="num mt-0.5 text-[18px] font-semibold text-up">{tr("{0}곳", upCount)}</div>
        </div>
        <div>
          <div className="text-[11.5px] text-ink-muted">{tr("하락 대학")}</div>
          <div className="num mt-0.5 text-[18px] font-semibold text-down">{tr("{0}곳", downCount)}</div>
        </div>
        {topGain && (
          <div className="min-w-0">
            <div className="text-[11.5px] text-ink-muted">{tr("최대 상승")}</div>
            <div className="mt-0.5 flex items-baseline gap-1.5 truncate">
              <span className="num text-[16px] font-semibold text-up">+{val(topGain).toFixed(1)}</span>
              <span className="text-[12.5px] text-ink-soft truncate">{tr(by.get(topGain.unit)?.name)}</span>
            </div>
          </div>
        )}
        {topDrop && (
          <div className="min-w-0">
            <div className="text-[11.5px] text-ink-muted">{tr("최대 하락")}</div>
            <div className="mt-0.5 flex items-baseline gap-1.5 truncate">
              <span className="num text-[16px] font-semibold text-down">{val(topDrop).toFixed(1)}</span>
              <span className="text-[12.5px] text-ink-soft truncate">{tr(by.get(topDrop.unit)?.name)}</span>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 py-6 border-b border-line">
        <section className="min-w-0">
          <h2 className="text-[15px] font-semibold text-ink mb-3">{tr("상승 TOP 20")}</h2>
          <List rows={sorted.slice(0, 20)} up />
        </section>
        <section className="min-w-0">
          <h2 className="text-[15px] font-semibold text-ink mb-3">{tr("하락 TOP 20")}</h2>
          <List rows={sorted.slice(-20).reverse()} up={false} />
        </section>
      </div>

      <Notes>
        <p>
          {tr(
            "값은 점수 변화(전국 평균 50·표준편차 10 기준 점수 단위)입니다. {0}년의 표준화 기준(평균·표준편차·윈저라이징 경계)을 과거 연도에 그대로 적용했고, 금액 지표는 그해 전국 중앙값 대비 값으로 바꿔 물가·명목 상승 효과를 지웠습니다.",
            m.to,
          )}
        </p>
        <p>
          {tr(
            "논문 피인용 지표를 포함하는 평가에서는 각 시점의 4년 논문 기간(예: {0}년 공시 ↔ {1}–{2}년 논문)을 사용합니다. 취업률·외국인 학생 등은 대학알리미 정의가 바뀐 2013년 이후 자료만 쓰므로 10년 비교({3}년~)에도 같은 정의입니다.",
            m.from,
            m.from - 4,
            m.from - 1,
            m.to === 2025 ? "2015" : "",
          )}
        </p>
      </Notes>
    </div>
  );
}

const AG = [
  ["hankyung_2025", "INUE·한경 2025"],
  ["joongang_2026", "중앙일보 2026"],
  ["joongang_2025", "중앙일보 2025"],
  ["the_2026", "THE 2026"],
  ["arwu_2026", "ARWU 2026"],
  ["cwur_2026", "CWUR 2026"],
] as const;

export function GapPage() {
  const { tr } = useTranslation();
  const { R, by } = useUnits();
  const { data: G } = useData<Gap>("atlas/gap.json");
  const [k, setK] = useState("hankyung_2025");
  const nav = useNavigate();

  if (!R || !G) return <Loading />;
  const g = G[k];
  if (!g) return <Empty>{tr("비교할 공통 대학이 없습니다.")}</Empty>;

  const pts = g.rows.map((r) => {
    const u = by.get(r.unit);
    return {
      ...r,
      eid: u?.eid ?? null,
      name: u?.name ?? r.unit,
      cap: u?.capital,
    };
  });

  const up = [...pts].sort((a, b) => b.diff - a.diff).slice(0, 12);
  const down = [...pts].sort((a, b) => a.diff - b.diff).slice(0, 12);
  const capGap = ["수도권", "비수도권"].map((c) => {
    const xs = pts.filter((p) => p.cap === c);
    return { c, n: xs.length, mean: xs.length ? xs.reduce((a, p) => a + p.diff, 0) / xs.length : 0 };
  });

  const maxDiff = Math.max(1, ...up.map((p) => Math.abs(p.diff)), ...down.map((p) => Math.abs(p.diff)));

  return (
    <div>
      <PageHead
        title={tr("평가 비교")}
        meta={<span className="num">{tr("공통 {0}개 대학", g.n)}</span>}
        right={
          <Select
            label={tr("비교 평가")}
            hideLabel
            value={k}
            onChange={setK}
            options={AG.filter(([x]) => G[x]).map(([x, l]) => [x, l])}
          />
        }
      />

      {/* Metric Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-b border-line">
        <div>
          <div className="text-[11.5px] text-ink-muted">Spearman ρ</div>
          <div className="num mt-0.5 text-[20px] font-semibold text-ink">{g.spearman}</div>
        </div>
        <div>
          <div className="text-[11.5px] text-ink-muted">Kendall τ</div>
          <div className="num mt-0.5 text-[20px] font-semibold text-ink">{g.kendall}</div>
        </div>
        {capGap.map((cg) => (
          <div key={cg.c}>
            <div className="text-[11.5px] text-ink-muted">
              {tr(cg.c)} ({cg.n})
            </div>
            <div className={`num mt-0.5 text-[18px] font-semibold ${cg.mean > 0 ? "text-up" : cg.mean < 0 ? "text-down" : "text-ink"}`}>
              {cg.mean > 0 ? `+${cg.mean.toFixed(1)}` : cg.mean.toFixed(1)}
            </div>
          </div>
        ))}
      </div>

      <Section title={tr("순위 분포 비교")} sub={tr("{0} · ATLAS 순서", AGENCY_FULL[g.agency])}>
        <GapScatterChart
          mode="linear"
          height={380}
          xAxisLabel={tr("{0} 안 한국 대학 순서", AGENCY_FULL[g.agency])}
          yAxisLabel={tr("ATLAS 순서")}
          xTitle={tr(AGENCY_FULL[g.agency])}
          yTitle="ATLAS"
          legendPrimary={tr("수도권")}
          legendSecondary={tr("비수도권")}
          primaryColor="var(--accent)"
          secondaryColor="var(--gold)"
          ariaLabel={tr("두 평가의 순서 비교")}
          onPick={(eid) => nav(`/u/${eid}`)}
          points={pts.map((p) => ({
            id: p.unit,
            eid: p.eid,
            name: p.name,
            x: p.agency_order,
            y: p.atlas_order,
            xLabel: `${p.agency_rank} (#${p.agency_order})`,
            yLabel: `#${p.atlas_order}`,
            diff: p.diff,
            primary: p.cap === "수도권",
          }))}
        />
      </Section>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 py-6 border-b border-line">
        {[
          { t: "ATLAS에서 더 앞선 대학", rows: up, positive: true },
          { t: "ATLAS에서 더 뒤인 대학", rows: down, positive: false },
        ].map(({ t, rows, positive }) => (
          <section key={t} className="min-w-0">
            <h2 className="text-[15px] font-semibold text-ink mb-3">{tr(t)}</h2>
            <div className="divide-y divide-line">
              {rows.map((p) => (
                <div key={p.unit} className="flex items-center gap-3 py-2 text-[13.5px]">
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">
                      <Name u={by.get(p.unit)} />
                    </div>
                    <div className="num text-[11.5px] text-ink-muted">
                      {tr("기존 {0} → ATLAS {1}", p.agency_order, p.atlas_order)}
                    </div>
                  </div>
                  <span className="w-20 h-1.5 rounded-full bg-muted overflow-hidden shrink-0" aria-hidden="true">
                    <span
                      className={`block h-full rounded-full ${positive ? "bg-up" : "bg-down"}`}
                      style={{ width: `${Math.min(100, (Math.abs(p.diff) / maxDiff) * 100)}%` }}
                    />
                  </span>
                  <span className={`num w-10 text-right font-semibold shrink-0 ${positive ? "text-up" : "text-down"}`}>
                    {p.diff > 0 ? `+${p.diff}` : p.diff}
                  </span>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      <Notes>
        <p>
          {tr(
            "두 평가에 모두 있는 한국 대학만 남겨 각 평가 안에서의 순서를 다시 매겨 비교했습니다. 세계 평가는 세계 순위를 한국 대학끼리의 순서로 바꾼 값입니다.",
          )}
        </p>
        <p>
          {tr(
            "순서가 다르다고 해서 어느 쪽이 대학을 높게 혹은 낮게 평가했다고 볼 수는 없습니다. 기존 평가는 평판조사·수상 실적·기관 제출 자료 등 ATLAS에 없는 자료를 쓰고, 평가 대상 대학도 다릅니다.",
          )}
        </p>
      </Notes>
    </div>
  );
}

export function StabilityPage() {
  const { tr } = useTranslation();
  const { R } = useUnits();
  const [n, setN] = useState("40");
  const [sortBy, setSortBy] = useState("rank");
  const [q, setQ] = useState("");
  const [showModels, setShowModels] = useState(false);

  if (!R) return <Loading />;

  const models = ["consensus", "equal", "pca", "entropy"];
  const nNum = Number(n);

  const baseRows = R.univ.slice(0, nNum).map((u) => {
    const rs = models.map((m) => u.model_ranks[m]);
    return {
      u,
      min: Math.min(...rs),
      max: Math.max(...rs),
      spread: Math.max(...rs) - Math.min(...rs),
      mcSpread: u.mc.p95 - u.mc.p5,
      mean: rs.reduce((a, b) => a + b, 0) / rs.length,
    };
  });

  const rows = baseRows
    .filter((r) => !q || r.u.name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) =>
      sortBy === "spread"
        ? b.mcSpread - a.mcSpread || b.spread - a.spread
        : sortBy === "stable"
          ? a.mcSpread - b.mcSpread || a.spread - b.spread
          : a.u.rank - b.u.rank,
    );

  const stable = [...R.univ]
    .filter((u) => u.rank <= 50)
    .sort((a, b) => a.mc.p95 - a.mc.p5 - (b.mc.p95 - b.mc.p5))
    .slice(0, 6);
  const sensitive = [...R.univ]
    .filter((u) => u.rank <= 50)
    .sort((a, b) => b.mc.p95 - b.mc.p5 - (a.mc.p95 - a.mc.p5))
    .slice(0, 6);

  return (
    <div>
      <PageHead
        title={tr("신뢰도")}
        meta={<span className="num">{tr("4개 모형 · 10,000회 가중치 시뮬레이션")}</span>}
        right={
          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              value={n}
              onChange={setN}
              ariaLabel={tr("대상")}
              items={[
                { value: "20", label: "상위 20" },
                { value: "40", label: "상위 40" },
                { value: "80", label: "상위 80" },
              ]}
            />
            <Select
              label={tr("정렬")}
              hideLabel
              value={sortBy}
              onChange={setSortBy}
              options={[
                ["rank", "ATLAS 순"],
                ["spread", "변동폭 큰 순"],
                ["stable", "안정적인 순"],
              ]}
            />
            <SearchInput value={q} onChange={setQ} placeholder={tr("대학 검색")} className="w-36" />
          </div>
        }
      />

      {/* Top 50 Visual Highlights */}
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 py-5 border-b border-line">
        <section>
          <h2 className="text-[14.5px] font-semibold text-ink mb-2.5">
            {tr("가중치가 바뀌어도 안정적인 대학 (상위 50 안)")}
          </h2>
          <div className="divide-y divide-line">
            {stable.map((u) => (
              <div key={u.unit} className="grid grid-cols-[1fr_110px_54px] items-center gap-3 py-1.5 text-[13px]">
                <span className="truncate font-medium">
                  <Name u={u} />
                </span>
                <StabilityRangeBar rank={u.rank} p5={u.mc.p5} p95={u.mc.p95} maxRank={60} />
                <span className="num text-right text-ink-soft">
                  {u.mc.p5}–{u.mc.p95}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-[14.5px] font-semibold text-ink mb-2.5">
            {tr("가중치에 민감한 대학 (상위 50 안)")}
          </h2>
          <div className="divide-y divide-line">
            {sensitive.map((u) => (
              <div key={u.unit} className="grid grid-cols-[1fr_110px_54px] items-center gap-3 py-1.5 text-[13px]">
                <span className="truncate font-medium">
                  <Name u={u} />
                </span>
                <StabilityRangeBar rank={u.rank} p5={u.mc.p5} p95={u.mc.p95} maxRank={80} />
                <span className="num text-right text-warn font-medium">
                  {u.mc.p5}–{u.mc.p95}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Main Stability Table */}
      <Section
        title={tr("순위 신뢰 구간")}
        sub={tr("파란 막대: 90% 범위 · 점: CONSENSUS")}
        right={
          <button
            type="button"
            onClick={() => setShowModels((v) => !v)}
            className={`h-8 px-2.5 rounded-md border text-[12px] transition-colors ${
              showModels
                ? "border-ink bg-muted text-ink font-medium"
                : "border-line-strong/80 bg-white text-ink-soft hover:text-ink"
            }`}
          >
            {tr(showModels ? "모형별 순위 숨기기" : "모형별 순위 보기")}
          </button>
        }
      >
        <div className="scroll-x">
          <table className="data min-w-[680px]">
            <thead>
              <tr>
                <th className="w-12">ATLAS</th>
                <th>{tr("대학")}</th>
                <th className="w-52">{tr("가중치 흔들기 90% 범위")}</th>
                <th className="text-right">{tr("모형 범위")}</th>
                <th className="text-right">{tr("변동폭")}</th>
                {showModels &&
                  models.map((m) => (
                    <th key={m} className="text-right">
                      {MODEL_KO[m]}
                    </th>
                  ))}
                <th className="text-right">{tr("10위 안")}</th>
                <th className="text-right">{tr("20위 안")}</th>
                <th className="text-right">{tr("50위 안")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ u, min, max, spread }) => (
                <tr key={u.unit}>
                  <td className="num font-semibold text-ink">{u.rank}</td>
                  <td className="whitespace-nowrap font-medium">
                    <Name u={u} />
                  </td>
                  <td>
                    <div className="flex items-center gap-2.5">
                      <div className="w-28 shrink-0">
                        <StabilityRangeBar
                          rank={u.rank}
                          p5={u.mc.p5}
                          p95={u.mc.p95}
                          modelRanks={u.model_ranks}
                          maxRank={nNum + 20}
                        />
                      </div>
                      <span className="num text-[12px] text-ink-soft whitespace-nowrap">
                        {u.mc.p5}–{u.mc.p95}
                      </span>
                    </div>
                  </td>
                  <td className="num text-right text-ink-soft">
                    {min}–{max}
                  </td>
                  <td className="num text-right">
                    <span className={spread >= 10 ? "font-medium text-warn" : "text-ink-soft"}>{spread}</span>
                  </td>
                  {showModels &&
                    models.map((m) => (
                      <td key={m} className="num text-right text-ink-soft">
                        {u.model_ranks[m]}
                      </td>
                    ))}
                  {[u.mc.top10, u.mc.top20, u.mc.top50].map((prob, idx) => {
                    const pct = Math.round(prob * 100);
                    return (
                      <td key={idx} className="num text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <span className="hidden sm:inline-block w-8 h-1 rounded-full bg-muted overflow-hidden">
                            <span className="block h-full bg-accent/75" style={{ width: `${pct}%` }} />
                          </span>
                          <span className={pct > 0 ? "text-ink" : "text-ink-faint"}>{pct}%</span>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Notes>
        <p>
          {tr(
            "'가중치 흔들기'는 CONSENSUS 가중치를 중심으로 한 디리클레 분포에서 가중치 조합을 1만 번 뽑아 순위를 다시 매긴 결과입니다(시드 고정). 90% 범위와 진입 비율은 그렇게 정한 가중치 분포 아래에서의 모형 민감도이며, 대학 경쟁력이 실제로 그 확률로 바뀐다는 예측이 아닙니다.",
          )}
        </p>
      </Notes>
    </div>
  );
}
