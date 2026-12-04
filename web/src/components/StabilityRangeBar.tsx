import { useState } from "react";
import { useTranslation } from "../lib/i18n";

export default function StabilityRangeBar({
  rank,
  p5,
  p95,
  modelRanks,
  highlightModel,
  maxRank,
}: {
  rank: number;
  p5: number;
  p95: number;
  modelRanks?: Record<string, number>;
  highlightModel?: string;
  maxRank: number;
}) {
  const { tr } = useTranslation();
  const [hover, setHover] = useState(false);

  const W = 200;
  const H = 20;
  const pad = 6;
  const span = Math.max(1, maxRank - 1);
  const x = (r: number) => pad + ((Math.max(1, Math.min(maxRank, r)) - 1) / span) * (W - pad * 2);

  const bandX1 = x(p5);
  const bandX2 = x(p95);
  const bandW = Math.max(4, bandX2 - bandX1);
  const highlightRank = highlightModel && modelRanks ? modelRanks[highlightModel] : null;

  return (
    <div
      className="relative inline-flex items-center w-full"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-5 overflow-visible"
        role="img"
        aria-label={tr("기본 {0}위, 90% 범위 {1}–{2}위", rank, p5, p95)}
      >
        <line x1={pad} x2={W - pad} y1={H / 2} y2={H / 2} stroke="var(--border-subtle)" strokeWidth={1.5} />
        <rect
          x={bandX1}
          y={H / 2 - 3.5}
          width={bandW}
          height={7}
          rx={3.5}
          fill="var(--accent)"
          fillOpacity={0.22}
          stroke="var(--accent)"
          strokeOpacity={0.5}
          strokeWidth={0.8}
        />
        <circle cx={x(rank)} cy={H / 2} r={3.5} fill="var(--ink)" stroke="#FFFFFF" strokeWidth={1} />
        {highlightRank != null && (
          <circle
            cx={x(highlightRank)}
            cy={H / 2}
            r={3.5}
            fill="var(--delta-warn)"
            stroke="#FFFFFF"
            strokeWidth={1}
          />
        )}
      </svg>

      {hover && modelRanks && (
        <div className="pointer-events-none absolute left-0 bottom-6 z-20 w-44 rounded-lg border border-line bg-white p-2.5 text-[11.5px] shadow-[var(--shadow-popover)]">
          <div className="flex justify-between font-medium text-ink mb-1">
            <span>{tr("가중치 중앙 90% 범위")}</span>
            <span className="num">
              {p5}–{p95}
            </span>
          </div>
          <div className="space-y-0.5 text-ink-soft num border-t border-line pt-1">
            <div className="flex justify-between">
              <span>CONSENSUS</span>
              <span className="font-medium text-ink">{modelRanks.consensus}</span>
            </div>
            <div className="flex justify-between">
              <span>EQUAL</span>
              <span>{modelRanks.equal}</span>
            </div>
            <div className="flex justify-between">
              <span>PCA</span>
              <span>{modelRanks.pca}</span>
            </div>
            <div className="flex justify-between">
              <span>ENTROPY</span>
              <span>{modelRanks.entropy}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
