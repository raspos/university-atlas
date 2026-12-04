import { useTranslation, Link } from "../lib/i18n";
import { useMemo, useState } from "react";
import { Delta, Loading, Notes, PageHead } from "../components/ui";
import { DOMAIN_COLOR, DOMAIN_KO, displayAtlasScore, displayWeights, rankBy, type Model, type Ranking } from "../lib/atlas";
import { useData } from "../lib/data";

const SIM_DOMAINS = ["research", "education", "outcomes", "sustainability", "international", "value"];
const ROW = 42;

export default function Simulator({
  embedded = false,
  show = 30,
}: {
  embedded?: boolean;
  show?: number;
}) {
  const { tr } = useTranslation();
  const { data: R } = useData<Ranking>("atlas/ranking.json");
  const { data: M } = useData<Model>("atlas/model.json");
  const [preset, setPreset] = useState("atlas");
  const [w, setW] = useState<Record<string, number> | null>(null);

  const weights = useMemo(() => {
    if (w) return w;
    if (!R) return null;
    const p = R.presets.atlas.w;
    return Object.fromEntries(SIM_DOMAINS.map((d) => [d, (p[d] ?? 0) * 100]));
  }, [w, R]);

  const ranked = useMemo(
    () =>
      R && M && weights
        ? rankBy(R.univ, weights, Object.fromEntries(M.indicators.map((i) => [i.key, i.domain])))
        : [],
    [R, M, weights],
  );

  if (!R || !M || !weights) return <Loading />;

  const total = SIM_DOMAINS.reduce((a, d) => a + weights[d], 0) || 1;
  const shownWeights = displayWeights(weights);
  const pos = new Map(ranked.map((x, i) => [x.u.unit, i]));
  const shown = R.univ.filter((u) => (pos.get(u.unit) ?? 999) < show);

  const apply = (k: string) => {
    setPreset(k);
    const p = R.presets[k].w;
    setW(Object.fromEntries(SIM_DOMAINS.map((d) => [d, (p[d] ?? 0) * 100])));
  };

  const pr = R.presets[preset];
  const topScore = ranked[0]?.s ?? 80;
  const minScore = ranked[Math.min(show, ranked.length) - 1]?.s ?? 50;

  let biggestUp: { name: string; diff: number } | null = null;
  let biggestDown: { name: string; diff: number } | null = null;
  for (const row of ranked.slice(0, show)) {
    const diff = row.u.rank - row.rank;
    if (diff > 0 && (!biggestUp || diff > biggestUp.diff)) {
      biggestUp = { name: row.u.name, diff };
    }
    if (diff < 0 && (!biggestDown || diff < biggestDown.diff)) {
      biggestDown = { name: row.u.name, diff };
    }
  }

  return (
    <div>
      {!embedded && (
        <PageHead
          title={tr("나만의 평가")}
          meta={<span className="num">{tr("{0}개 대학 · 실시간 계산 · 연구용", R.n)}</span>}
        />
      )}

      <div className="mt-4 grid gap-8 lg:grid-cols-[336px_1fr]">
        <aside className="lg:sticky lg:top-20 self-start space-y-5">
          {/* Live 100% Weight Composition Bar */}
          <div>
            <div className="flex items-center justify-between text-[12px] mb-1.5">
              <span className="font-medium text-ink-soft">{tr("영역별 비중")}</span>
              <button
                type="button"
                className="text-[12px] text-ink-muted hover:text-ink underline"
                onClick={() => apply("atlas")}
              >
                {tr("기본값으로")}
              </button>
            </div>
            <div className="flex h-2.5 w-full rounded-full overflow-hidden bg-muted gap-px" role="img" aria-label={tr("영역별 비중")}>
              {SIM_DOMAINS.map((d) => {
                const pct = (100 * weights[d]) / total;
                if (pct <= 0) return null;
                return (
                  <div
                    key={d}
                    title={tr("{0} {1}%", DOMAIN_KO[d], pct.toFixed(1))}
                    style={{ width: `${pct}%`, background: DOMAIN_COLOR[d] }}
                    className="h-full transition-all duration-150"
                  />
                );
              })}
            </div>
          </div>

          {/* Sliders */}
          <div className="space-y-3.5">
            {SIM_DOMAINS.map((d) => {
              return (
                <label key={d} className="block">
                  <span className="flex items-center justify-between text-[13px] mb-1.5">
                    <span className="inline-flex items-center gap-2 text-ink">
                      <span className="h-2 w-2 rounded-[2px]" style={{ background: DOMAIN_COLOR[d] }} />
                      <span>{tr(DOMAIN_KO[d])}{d === "value" && ` (${tr("선택 지표")})`}</span>
                    </span>
                    <span className="num font-medium text-ink-soft">{shownWeights[d].toFixed(1)}%</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={0.01}
                    value={weights[d]}
                    aria-label={tr("{0} 가중치", DOMAIN_KO[d])}
                    onChange={(e) => {
                      setPreset("");
                      setW({ ...weights, [d]: Number(e.target.value) });
                    }}
                    className="atlas-range"
                  />
                </label>
              );
            })}
          </div>

          {/* Presets */}
          <div className="pt-2 border-t border-line">
            <p className="text-[11.5px] font-medium text-ink-muted mb-2">{tr("프리셋")}</p>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(R.presets).map(([k, p]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => apply(k)}
                  aria-pressed={preset === k}
                  className={`h-7 px-2.5 rounded-md border text-[12px] transition-colors ${
                    preset === k
                      ? "bg-ink text-white border-ink font-medium"
                      : "border-line-strong/80 bg-white text-ink-soft hover:text-ink hover:border-ink-muted"
                  }`}
                >
                  {tr(p.ko)}
                </button>
              ))}
            </div>
            {pr?.dropped && Object.keys(pr.dropped).length > 0 && (
              <p className="mt-2.5 text-[11.5px] text-warn leading-relaxed">
                {tr(
                  "이 기관 가중치 중 {0}는 ATLAS 자료에 없어 나머지 영역으로 나눴습니다. 기관의 공식 결과를 재현한 것이 아닌 모의 평가입니다.",
                  Object.entries(pr.dropped)
                    .map(([d, v]) =>
                      tr(
                        "{0} {1}%",
                        ({ reputation: "평판", awards: "수상", industry: "산학협력", size: "규모" } as Record<string, string>)[d] ?? d,
                        v.toFixed(0),
                      ),
                    )
                    .join(", "),
                )}
              </p>
            )}
            {pr?.note && <p className="mt-2 text-[11.5px] text-warn">{tr(pr.note)}</p>}
          </div>
        </aside>

        <section className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-[12.5px]">
            <span className="num text-ink-muted">
              {tr("상위 {0}개 대학 · 평가 대상 {1}곳", Math.min(show, ranked.length), ranked.length)}
            </span>
            {(biggestUp || biggestDown) && (
              <div className="flex flex-wrap items-center gap-3 text-[12px]">
                {biggestUp && (
                  <span className="inline-flex items-center gap-1 text-up font-medium">
                    <span className="num">▲{biggestUp.diff}</span>
                    <span className="text-ink-soft truncate max-w-[120px]">{tr(biggestUp.name)}</span>
                  </span>
                )}
                {biggestDown && (
                  <span className="inline-flex items-center gap-1 text-down font-medium">
                    <span className="num">▼{-biggestDown.diff}</span>
                    <span className="text-ink-soft truncate max-w-[120px]">{tr(biggestDown.name)}</span>
                  </span>
                )}
              </div>
            )}
          </div>

          {ranked.length === 0 ? (
            <p className="rounded-lg border border-line bg-subtle p-4 text-[13.5px] text-ink-soft" role="status">
              {tr("가중치를 한 영역 이상 올리면 평가 결과를 볼 수 있습니다.")}
            </p>
          ) : (
            <div className="border-t border-line">
              <div className="flex items-center gap-3 px-2 py-2 border-b border-line text-[11.5px] font-medium text-ink-muted">
                <span className="w-8 text-right">{tr("순위")}</span>
                <span className="flex-1">{tr("대학")}</span>
                <span className="w-28 text-right">{tr("점수")}</span>
                <span className="w-16 text-right">{tr("기본 대비")}</span>
              </div>
              <div className="relative" style={{ height: Math.min(show, ranked.length) * ROW }}>
                {shown.map((u) => {
                  const i = pos.get(u.unit)!;
                  const x = ranked[i];
                  const d = u.rank - x.rank;
                  const scorePct = Math.max(8, Math.min(100, (((x.s as number) - minScore + 5) / (topScore - minScore + 5 || 1)) * 100));
                  return (
                    <div
                      key={u.unit}
                      className="atlas-sim-row absolute left-0 right-0 flex items-center gap-3 px-2 border-b border-line bg-white hover:bg-subtle transition-colors"
                      style={{ top: i * ROW, height: ROW }}
                    >
                      <span className="num w-8 text-right text-[13.5px] font-semibold text-ink">{x.rank}</span>
                      <span className="flex-1 min-w-0 truncate text-[13.5px] font-medium text-ink">
                        {u.eid ? (
                          <Link className="hover:text-accent hover:underline" to={`/u/${u.eid}`}>
                            {tr(u.name)}
                          </Link>
                        ) : (
                          tr(u.name)
                        )}
                      </span>
                      <span className="w-28 flex items-center justify-end gap-2">
                        <span className="hidden sm:inline-block w-12 h-1.5 rounded-full bg-muted overflow-hidden">
                          <span className="block h-full rounded-full bg-accent/80" style={{ width: `${scorePct}%` }} />
                        </span>
                        <span className="num w-11 text-right text-[13px] font-medium text-ink">
                          {displayAtlasScore(x.s as number)}
                        </span>
                      </span>
                      <span className="w-16 text-right">
                        <Delta value={d} />
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <Notes>
            <p>
              {tr(
                "영역 Z평균을 정한 비율로 더해 순위를 매기고, 종합점수는 해당 평가 대상에서 평균 50·표준편차 10으로 맞춥니다. '등록금 대비 교육 투자'는 학생 1인당 교육비를 평균 등록금으로 나눈 값으로, 이 시뮬레이터에서만 쓰는 영역입니다.",
              )}
            </p>
            <p>{tr("평판조사·수상 실적은 자료가 없어 슬라이더가 없습니다.")}</p>
          </Notes>
        </section>
      </div>
    </div>
  );
}
