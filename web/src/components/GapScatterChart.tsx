import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "../lib/i18n";

export type ScatterDatum = {
  id: string;
  eid?: string | null;
  name: string;
  x: number;
  y: number;
  xLabel?: string;
  yLabel?: string;
  diff?: number;
  primary?: boolean;
};

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(280);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(Math.max(260, el.getBoundingClientRect().width));
    const ro = new ResizeObserver((entries) => {
      setW(Math.max(260, entries[0].contentRect.width));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

export default function GapScatterChart({
  points,
  xAxisLabel,
  yAxisLabel,
  mode,
  xTitle,
  yTitle,
  legendPrimary,
  legendSecondary,
  primaryColor = "var(--accent)",
  secondaryColor = "var(--gold)",
  height = 360,
  onPick,
  ariaLabel,
}: {
  points: ScatterDatum[];
  xAxisLabel: string;
  yAxisLabel: string;
  mode: "linear" | "log";
  xTitle?: string;
  yTitle?: string;
  legendPrimary: string;
  legendSecondary: string;
  primaryColor?: string;
  secondaryColor?: string;
  height?: number;
  onPick?: (eid: string) => void;
  ariaLabel: string;
}) {
  const { tr } = useTranslation();
  const [ref, W] = useWidth<HTMLDivElement>();
  const [hoverId, setHoverId] = useState<string | null>(null);

  const maxVal = useMemo(() => {
    const rawMax = Math.max(10, ...points.flatMap((p) => [p.x, p.y]));
    if (mode === "linear") return Math.ceil(rawMax);
    if (rawMax <= 100) return 100;
    if (rawMax <= 200) return 200;
    if (rawMax <= 500) return 500;
    if (rawMax <= 1000) return 1000;
    return 2000;
  }, [points, mode]);

  const M = { l: 48, r: 22, t: 24, b: 42 };
  const iw = Math.max(120, W - M.l - M.r);
  const ih = Math.max(120, height - M.t - M.b);

  const px = (v: number) => {
    const clamped = Math.max(1, Math.min(maxVal, v));
    if (mode === "log") {
      const denom = Math.log(maxVal) || 1;
      return M.l + (1 - Math.log(clamped) / denom) * iw;
    }
    const denom = maxVal - 1 || 1;
    return M.l + ((maxVal - clamped) / denom) * iw;
  };

  const py = (v: number) => {
    const clamped = Math.max(1, Math.min(maxVal, v));
    if (mode === "log") {
      const denom = Math.log(maxVal) || 1;
      return M.t + (Math.log(clamped) / denom) * ih;
    }
    const denom = maxVal - 1 || 1;
    return M.t + ((clamped - 1) / denom) * ih;
  };

  const ticks = useMemo(() => {
    if (mode === "log") {
      return [1, 10, 50, 100, 200, 500, 1000, 2000].filter((t) => t <= maxVal);
    }
    const step = maxVal <= 35 ? 10 : maxVal <= 70 ? 20 : 25;
    const out = [1];
    for (let v = step; v <= maxVal - Math.max(12, Math.round(maxVal * 0.14)); v += step) out.push(v);
    out.push(maxVal);
    return out;
  }, [mode, maxVal]);

  const projected = useMemo(
    () => points.map((p) => ({ ...p, cx: px(p.x), cy: py(p.y) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [points, W, height, mode, maxVal],
  );

  // Direct labels with greedy bounding-box collision avoidance
  const labeledIds = useMemo(() => {
    if (W < 360 || projected.length === 0) return new Set<string>();
    const candidates: typeof projected = [];
    if (mode === "linear") {
      const byTop = [...projected].sort((a, b) => a.y - b.y).slice(0, 2);
      const byPosGap = [...projected].sort((a, b) => (b.y - b.x) - (a.y - a.x));
      const posOutliers = [...projected].sort((a, b) => (a.y - a.x) - (b.y - b.x)).slice(0, 4);
      const negOutliers = byPosGap.slice(0, 4);
      candidates.push(...byTop, ...posOutliers, ...negOutliers);
    } else {
      const primaryOnes = projected.filter((p) => p.primary).sort((a, b) => a.x + a.y - (b.x + b.y)).slice(0, 5);
      const topGlobal = [...projected].sort((a, b) => a.x + a.y - (b.x + b.y)).slice(0, 2);
      candidates.push(...primaryOnes, ...topGlobal);
    }

    const seen = new Set<string>();
    const boxes: { x1: number; y1: number; x2: number; y2: number }[] = [];
    const chosen = new Set<string>();
    for (const p of candidates) {
      if (seen.has(p.id)) continue;
      seen.add(p.id);
      const text = tr(p.name);
      const w = Math.min(110, text.length * 6.5 + 12);
      const h = 15;
      const rightSide = p.cx + w + 8 <= W - M.r;
      const x1 = rightSide ? p.cx + 7 : p.cx - w - 7;
      const x2 = x1 + w;
      const y1 = p.cy - 9;
      const y2 = y1 + h;
      if (x1 < M.l || x2 > W - 4 || y1 < M.t || y2 > M.t + ih) continue;
      const overlaps = boxes.some((b) => !(x2 < b.x1 || x1 > b.x2 || y2 < b.y1 || y1 > b.y2));
      if (!overlaps) {
        boxes.push({ x1, y1, x2, y2 });
        chosen.add(p.id);
      }
    }
    return chosen;
  }, [projected, W, ih, M.l, M.r, M.t, mode, tr]);

  const hovered = hoverId ? projected.find((p) => p.id === hoverId) ?? null : null;

  const findNearest = (clientX: number, clientY: number, rect: DOMRect) => {
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    let bestId: string | null = null;
    let bestDist = 26 * 26;
    for (const p of projected) {
      const dx = p.cx - mx;
      const dy = p.cy - my;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDist) {
        bestDist = d2;
        bestId = p.id;
      }
    }
    setHoverId(bestId);
  };

  if (!points.length) return null;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-ink-soft">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: primaryColor }} />
            <span>{tr(legendPrimary)}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: secondaryColor }} />
            <span>{tr(legendSecondary)}</span>
          </span>
        </div>
        <span className="text-[11.5px] text-ink-muted">{tr("오른쪽 위로 갈수록 높은 순위")}</span>
      </div>

      <div ref={ref} className="relative w-full min-w-0 select-none">
        <svg
          width={W}
          height={height}
          role="img"
          aria-label={tr(ariaLabel)}
          className="overflow-visible block max-w-full"
          onMouseLeave={() => setHoverId(null)}
          onMouseMove={(e) => findNearest(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect())}
          onClick={() => {
            if (hovered?.eid && onPick) onPick(hovered.eid);
          }}
        >
          {/* Subtle superiority corner fills in linear gap mode */}
          {mode === "linear" && (
            <>
              <polygon
                points={`${M.l},${M.t} ${M.l + iw},${M.t} ${M.l},${M.t + ih}`}
                fill="var(--delta-up)"
                fillOpacity={0.025}
              />
              <polygon
                points={`${M.l + iw},${M.t} ${M.l + iw},${M.t + ih} ${M.l},${M.t + ih}`}
                fill="var(--delta-down)"
                fillOpacity={0.025}
              />
              <text x={M.l + 8} y={M.t + 14} fontSize="11" fontWeight="500" fill="var(--delta-up)" fillOpacity={0.85}>
                {tr("ATLAS 순위 우위")}
              </text>
              <text
                x={M.l + iw - 8}
                y={M.t + ih - 8}
                textAnchor="end"
                fontSize="11"
                fontWeight="500"
                fill="var(--delta-down)"
                fillOpacity={0.85}
              >
                {tr("기존 평가 우위")}
              </text>
            </>
          )}

          {/* Grid lines and tick labels */}
          {ticks.map((t) => (
            <g key={t}>
              <line x1={M.l} x2={M.l + iw} y1={py(t)} y2={py(t)} stroke="var(--grid-subtle)" />
              <line x1={px(t)} x2={px(t)} y1={M.t} y2={M.t + ih} stroke="var(--grid-subtle)" />
              <text
                x={M.l - 8}
                y={py(t) + 3.5}
                textAnchor="end"
                fontSize="11"
                fill="var(--axis)"
                className="num"
              >
                {t}
              </text>
              <text
                x={px(t)}
                y={M.t + ih + 16}
                textAnchor="middle"
                fontSize="11"
                fill="var(--axis)"
                className="num"
              >
                {t}
              </text>
            </g>
          ))}

          {/* Outer hairline frame */}
          <rect x={M.l} y={M.t} width={iw} height={ih} fill="none" stroke="var(--border-subtle)" />

          {/* Diagonal equality line (1,1) -> (maxVal,maxVal) */}
          <line
            x1={px(maxVal)}
            y1={py(maxVal)}
            x2={px(1)}
            y2={py(1)}
            stroke="var(--ink-faint)"
            strokeDasharray="4 4"
            strokeWidth={1.2}
          />

          {/* Axis Titles */}
          <text
            x={M.l + iw / 2}
            y={height - 4}
            textAnchor="middle"
            fontSize="11.5"
            fontWeight="500"
            fill="var(--ink-soft)"
          >
            {tr(xAxisLabel)}
          </text>
          <text
            x={14}
            y={M.t + ih / 2}
            textAnchor="middle"
            fontSize="11.5"
            fontWeight="500"
            fill="var(--ink-soft)"
            transform={`rotate(-90, 14, ${M.t + ih / 2})`}
          >
            {tr(yAxisLabel)}
          </text>

          {/* Secondary dots first, primary dots on top */}
          {projected
            .filter((p) => !p.primary)
            .map((p) => {
              const isHover = hovered?.id === p.id;
              return (
                <circle
                  key={p.id}
                  cx={p.cx}
                  cy={p.cy}
                  r={isHover ? 5.5 : 3.8}
                  fill={secondaryColor}
                  fillOpacity={isHover ? 1 : 0.72}
                  stroke="#FFFFFF"
                  strokeWidth={isHover ? 1.5 : 1}
                  className={p.eid && onPick ? "cursor-pointer" : undefined}
                />
              );
            })}
          {projected
            .filter((p) => p.primary)
            .map((p) => {
              const isHover = hovered?.id === p.id;
              return (
                <circle
                  key={p.id}
                  cx={p.cx}
                  cy={p.cy}
                  r={isHover ? 6 : 4.3}
                  fill={primaryColor}
                  fillOpacity={isHover ? 1 : 0.9}
                  stroke="#FFFFFF"
                  strokeWidth={isHover ? 1.6 : 1.1}
                  className={p.eid && onPick ? "cursor-pointer" : undefined}
                />
              );
            })}

          {/* Direct Labels */}
          {projected
            .filter((p) => labeledIds.has(p.id) && hovered?.id !== p.id)
            .map((p) => {
              const label = tr(p.name);
              const alignRight = p.cx + Math.min(110, label.length * 6.5 + 12) <= W - M.r;
              return (
                <text
                  key={`lbl-${p.id}`}
                  x={alignRight ? p.cx + 7 : p.cx - 7}
                  y={p.cy + 3.5}
                  textAnchor={alignRight ? "start" : "end"}
                  fontSize="10.5"
                  fontWeight="500"
                  fill="var(--ink-soft)"
                  className="pointer-events-none"
                >
                  {label}
                </text>
              );
            })}

          {/* Hover Crosshair & Ring */}
          {hovered && (
            <g className="pointer-events-none">
              <line
                x1={hovered.cx}
                x2={hovered.cx}
                y1={M.t}
                y2={M.t + ih}
                stroke="var(--ink-muted)"
                strokeOpacity={0.35}
                strokeDasharray="2 2"
              />
              <line
                x1={M.l}
                x2={M.l + iw}
                y1={hovered.cy}
                y2={hovered.cy}
                stroke="var(--ink-muted)"
                strokeOpacity={0.35}
                strokeDasharray="2 2"
              />
              <circle
                cx={hovered.cx}
                cy={hovered.cy}
                r={8}
                fill="none"
                stroke="var(--ink)"
                strokeOpacity={0.25}
                strokeWidth={1.5}
              />
            </g>
          )}
        </svg>

        {/* Tooltip */}
        {hovered && (
          <div
            className="pointer-events-none absolute z-20 rounded-lg border border-line bg-white px-3 py-2 text-[12px] shadow-[var(--shadow-popover)] min-w-[170px]"
            style={{
              left: Math.min(Math.max(hovered.cx + 12, 8), W - 196),
              top: Math.min(Math.max(hovered.cy - 28, 8), height - 84),
            }}
          >
            <div className="font-semibold text-ink truncate max-w-[200px]">{tr(hovered.name)}</div>
            <div className="mt-1 space-y-0.5 text-ink-soft num">
              <div className="flex justify-between gap-3">
                <span>{tr(xTitle ?? xAxisLabel)}</span>
                <span className="font-medium text-ink">{tr(hovered.xLabel ?? String(hovered.x))}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span>{tr(yTitle ?? yAxisLabel)}</span>
                <span className="font-medium text-ink">{tr(hovered.yLabel ?? String(hovered.y))}</span>
              </div>
              {hovered.diff != null && (
                <div className="flex justify-between gap-3 pt-0.5 border-t border-line">
                  <span>{tr("순위 차이")}</span>
                  <span
                    className={`font-semibold ${
                      hovered.diff > 0 ? "text-up" : hovered.diff < 0 ? "text-down" : "text-ink-muted"
                    }`}
                  >
                    {hovered.diff > 0 ? `+${hovered.diff}` : hovered.diff}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
