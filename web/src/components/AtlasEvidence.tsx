import { useTranslation, Link } from "../lib/i18n";
import { DOMAINS, DOMAIN_COLOR, DOMAIN_KO, MODEL_KO, type AtlasUniv, type Model } from "../lib/atlas";
import { formatAtlasIndicator } from "../lib/format";
import { Notes, Segmented } from "./ui";

export type EvidenceTab = "score" | "domains" | "change";

export default function AtlasEvidence({
  u,
  model,
  selected,
  tab,
  onTab,
  onClose,
}: {
  u: AtlasUniv;
  model: Model;
  selected: string;
  tab: EvidenceTab;
  onTab: (tab: EvidenceTab) => void;
  onClose: () => void;
}) {
  const { tr } = useTranslation();
  const selectedModel = model.models[selected];
  const indicatorWeight = (key: string, domain: string) =>
    selectedModel.level === "indicator"
      ? selectedModel.weights[key]
      : selectedModel.weights[domain] / model.indicators.filter((i) => i.domain === domain).length;

  const lastBreak = Math.max(0, ...(u.series_breaks ?? []).map(e => Number(e.date.slice(0,4))));
  const hist = Object.entries(u.history)
    .filter(([year]) => Number(year) >= lastBreak)
    .map(([y, s]) => ({ y: Number(y), s }))
    .sort((a, b) => a.y - b.y);

  const histMin = hist.length ? Math.min(...hist.map((p) => p.s)) - 2 : 40;
  const histMax = hist.length ? Math.max(...hist.map((p) => p.s)) + 2 : 90;

  return (
    <div
      className="rounded-lg border border-line bg-subtle/80 p-3.5 sm:p-5 text-left my-1"
      role="region"
      aria-label={tr("{0} 평가 근거", u.name)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line">
        <div className="flex flex-wrap items-baseline gap-2 min-w-0">
          <h3 className="text-[14.5px] font-semibold text-ink truncate">{tr(u.name)}</h3>
          <span className="num text-[12.5px] text-ink-muted">
            {MODEL_KO[selected]} · {tr("{0}위", u.model_ranks[selected])} · {u.model_scores[selected].toFixed(1)}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Segmented
            value={tab}
            onChange={onTab}
            ariaLabel={tr("평가 근거 종류")}
            items={[
              { value: "score", label: "영역 요약" },
              { value: "domains", label: "지표 18개" },
              { value: "change", label: "추이" },
            ]}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={tr("닫기")}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-line bg-white text-ink-muted hover:text-ink hover:border-line-strong"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <path d="M2.5 2.5L9.5 9.5M9.5 2.5L2.5 9.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>

      {!!u.series_breaks?.length && <p className="mt-3 text-[12px] text-warn">{tr("통합에 따른 시계열 단절")} · {u.series_breaks.map(e => e.date).join(", ")}</p>}
      {tab === "score" && (
        <div className="mt-3.5 space-y-2.5">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {DOMAINS.map((d) => {
              const score = u.domains[d] ?? 50;
              const pct = Math.max(4, Math.min(100, ((score - 20) / 60) * 100));
              return (
                <div key={d} className="rounded-md border border-line bg-white p-2.5">
                  <div className="flex items-center justify-between gap-1 text-[12px] text-ink-soft">
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <span className="h-2 w-2 rounded-[2px] shrink-0" style={{ background: DOMAIN_COLOR[d] }} />
                      <span className="truncate">{tr(DOMAIN_KO[d])}</span>
                    </span>
                    <span className="num text-[11px] text-ink-faint shrink-0">
                      {selectedModel.level === "domain"
                        ? `${(100 * selectedModel.weights[d]).toFixed(0)}%`
                        : "—"}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between gap-2">
                    <span className="num text-[18px] font-semibold text-ink">{score.toFixed(1)}</span>
                    <span className="num text-[11px] text-ink-muted">
                      {score >= 50 ? `+${(score - 50).toFixed(1)}` : (score - 50).toFixed(1)}
                    </span>
                  </div>
                  <div className="relative mt-1.5 h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="absolute inset-y-0 left-0 rounded-full"
                      style={{ width: `${pct}%`, background: DOMAIN_COLOR[d] }}
                    />
                    <div className="absolute inset-y-0 left-1/2 w-px bg-ink/25" />
                  </div>
                </div>
              );
            })}
          </div>
          <Notes>
            <p>
              {tr("영역 점수는 영역 내 지표 Z 평균 × 10 + 50입니다. 영역 자체의 표준편차가 10인 것은 아닙니다.")}{" "}
              {selectedModel.level === "indicator" && tr("PCA·ENTROPY는 지표별 가중치를 직접 적용합니다.")}
            </p>
          </Notes>
        </div>
      )}

      {tab === "domains" && (
        <div className="mt-3.5">
          <div className="scroll-x rounded-md border border-line bg-white">
            <table className="data min-w-[660px]">
              <thead>
                <tr>
                  <th>{tr("지표")}</th>
                  <th className="text-right">{tr("값")}</th>
                  <th>{tr("단위")}</th>
                  <th className="text-right w-40">{tr("표준화 Z")}</th>
                  <th className="text-right">{tr("가중치")}</th>
                  <th>{tr("출처")}</th>
                </tr>
              </thead>
              <tbody>
                {model.indicators.map((i) => {
                  const z = u.z[i.key];
                  const zPct = Math.min(50, (Math.abs(z) / 3) * 50);
                  return (
                    <tr key={i.key}>
                      <td>
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="h-2 w-2 rounded-[2px] shrink-0"
                            style={{ background: DOMAIN_COLOR[i.domain] }}
                          />
                          <span className="text-ink">{tr(i.ko)}</span>
                        </span>
                      </td>
                      <td className="num text-right font-medium text-ink">
                        <span title={`${u.values[i.key]} ${i.unit}`}>{formatAtlasIndicator(i.key,u.values[i.key],i.unit).value}</span>
                      </td>
                      <td className="text-[12px] text-ink-muted">{tr(formatAtlasIndicator(i.key,u.values[i.key],i.unit).unit)}</td>
                      <td className="text-right">
                        <div className="inline-flex items-center justify-end gap-2 w-full">
                          <div className="relative h-2 w-20 rounded-full bg-muted overflow-hidden">
                            <div className="absolute inset-y-0 left-1/2 w-px bg-line-strong" />
                            <div
                              className="absolute inset-y-0 rounded-full"
                              style={{
                                left: z >= 0 ? "50%" : `${50 - zPct}%`,
                                width: `${zPct}%`,
                                background: z >= 0 ? "var(--accent)" : "var(--delta-down)",
                              }}
                            />
                          </div>
                          <span className={`num w-11 text-right text-[12.5px] font-medium ${z >= 0 ? "text-ink" : "text-down"}`}>
                            {z > 0 ? `+${z.toFixed(2)}` : z.toFixed(2)}
                          </span>
                        </div>
                      </td>
                      <td className="num text-right text-ink-soft">
                        {(100 * indicatorWeight(i.key, i.domain)).toFixed(2)}%
                      </td>
                      <td className="text-[12px] text-ink-muted">
                        {i.key.startsWith("oa_") ? "OpenAlex" : tr("대학알리미")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "change" && (
        <div className="mt-3.5 space-y-3">
          <div className="flex flex-wrap items-center gap-4 text-[13px]">
            <span className="text-ink-soft">
              {model.year} {MODEL_KO[selected]} <b className="num text-ink">{tr("{0}위", u.model_ranks[selected])}</b>
            </span>
            <span className="text-ink-faint">·</span>
            <span className="text-ink-soft">
              {u.previous?.[selected]?.rank != null ? tr("{0}년 {1}위", model.year - 1, u.previous[selected].rank) : tr("전년 비교 자료 없음")}
            </span>
            <span className="text-ink-faint">·</span>
            <span className="num text-ink-muted">{tr("90% 가중치 범위 {0}–{1}위", u.mc.p5, u.mc.p95)}</span>
          </div>

          {hist.length > 1 && (<p className="text-xs text-ink-muted">{tr("아래 점수 추이는 CONSENSUS 기준입니다.")}</p>)}
          {hist.length > 1 && (
            <div className="rounded-md border border-line bg-white p-3">
              <svg viewBox="0 0 420 96" className="w-full max-w-[460px] h-24 overflow-visible" role="img" aria-label={tr("{0} 점수 추이", u.name)}>
                {(() => {
                  const padX = 28;
                  const padY = 18;
                  const spanX = 420 - padX * 2;
                  const spanY = 96 - padY * 2;
                  const x = (i: number) => padX + (hist.length === 1 ? spanX / 2 : (i / (hist.length - 1)) * spanX);
                  const y = (s: number) => padY + ((histMax - s) / (histMax - histMin || 1)) * spanY;
                  const pathD = hist.map((pt, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(pt.s)}`).join(" ");
                  return (
                    <>
                      <path d={pathD} fill="none" stroke="var(--accent)" strokeWidth={2} />
                      {hist.map((pt, i) => (
                        <g key={pt.y}>
                          <circle cx={x(i)} cy={y(pt.s)} r={3.5} fill="var(--accent)" stroke="#FFFFFF" strokeWidth={1.5} />
                          <text x={x(i)} y={y(pt.s) - 7} textAnchor="middle" fontSize="10.5" fontWeight="600" fill="var(--ink)" className="num">
                            {pt.s.toFixed(1)}
                          </text>
                          <text x={x(i)} y={90} textAnchor="middle" fontSize="10" fill="var(--ink-muted)" className="num">
                            {pt.y}
                          </text>
                        </g>
                      ))}
                    </>
                  );
                })()}
              </svg>
            </div>
          )}

          <Notes>
            {u.previous?.[selected]?.reason && <p>{tr(u.previous[selected].reason === "lineage_break" ? "통합에 따른 시계열 단절" : u.previous[selected].newly_eligible ? "평가 기준 신규 충족" : "전년 필수 지표 누락")} · {(u.previous[selected].missing ?? []).map(k => tr(model.indicators.find(i=>i.key===k)?.ko ?? k)).join(", ")}</p>}
            <p>
              {tr(
                "전년 평가 대상 {0}곳. 기준연도 표준화 모수를 과거 연도에 동일 적용해 점수 추이를 계산했습니다.",
                u.prev_n,
              )}
            </p>
          </Notes>
        </div>
      )}

      <div className="mt-3 pt-2.5 border-t border-line flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
        <div className="flex flex-wrap gap-4">
          <Link className="text-ink-soft hover:text-ink underline" to="/method">
            {tr("평가 방법")}
          </Link>
          {u.eid && (
            <Link className="font-medium text-accent hover:text-accent-hover underline" to={`/u/${u.eid}`}>
              {tr("대학 전체 프로필")} →
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
