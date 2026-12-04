import { useTranslation } from "../lib/i18n";
import { useMemo, useRef, useState, useEffect } from "react";

export type RankPoint = {
  ed: number;
  lo: number | null;
  hi: number | null;
  r: string;
};

export type RankSeries = {
  key: string;
  label: string;
  color: string;
  points: RankPoint[];
  dash?: boolean;
};

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(280);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(Math.max(260, el.getBoundingClientRect().width));
    const ro = new ResizeObserver((e) => setW(Math.max(260, e[0].contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

export default function RankChart({
  series,
  breaks = [],
  height = 300,
  xMin,
  xMax,
  title,
}: {
  series: RankSeries[];
  breaks?: { ed: number; label: string }[];
  height?: number;
  xMin?: number;
  xMax?: number;
  title: string;
}) {
  const { tr } = useTranslation();
  const [ref, W] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  const all = series.flatMap((s) => s.points);
  const eds = all.map((p) => p.ed);
  const x0 = xMin ?? Math.min(...eds);
  const x1 = xMax ?? Math.max(...eds);
  const maxRank = Math.max(10, ...all.map((p) => p.hi ?? p.lo ?? 1));
  const top = maxRank <= 100 ? 100 : maxRank <= 200 ? 200 : maxRank <= 500 ? 500 : maxRank <= 1000 ? 1000 : 2000;

  const showDirectEndLabels = W >= 540 && series.length <= 5;
  const M = { l: 42, r: showDirectEndLabels ? 86 : 14, t: 16, b: 26 };
  const iw = Math.max(120, W - M.l - M.r);
  const ih = Math.max(100, height - M.t - M.b);

  const x = (ed: number) => M.l + (x1 === x0 ? iw / 2 : ((ed - x0) / (x1 - x0)) * iw);
  const y = (r: number) => M.t + (Math.log(Math.max(1, r)) / Math.log(top)) * ih;

  const ticks = [1, 10, 50, 100, 200, 500, 1000, 2000].filter((t) => t <= top);
  const xticks = useMemo(() => {
    const span = x1 - x0;
    const step = span > 16 ? 5 : span > 8 ? 2 : 1;
    const out: number[] = [];
    for (let e = Math.ceil(x0 / step) * step; e <= x1; e += step) out.push(e);
    return out;
  }, [x0, x1]);

  if (!all.length) return null;

  const hovered = hover != null ? series.map((s) => ({ s, p: s.points.find((p) => p.ed === hover) })) : [];

  // Prevent overlapping end labels
  const endLabels: { key: string; label: string; color: string; yPos: number }[] = [];
  if (showDirectEndLabels) {
    const raw = series
      .map((s) => {
        const latest = [...s.points].filter((p) => p.lo != null).sort((a, b) => a.ed - b.ed).at(-1);
        if (!latest || latest.lo == null) return null;
        return { key: s.key, label: tr(s.label), color: s.color, yPos: y((latest.lo + (latest.hi ?? latest.lo)) / 2) };
      })
      .filter((item): item is NonNullable<typeof item> => item != null)
      .sort((a, b) => a.yPos - b.yPos);

    for (const item of raw) {
      const prev = endLabels.at(-1);
      const adjustedY = prev && item.yPos - prev.yPos < 13 ? prev.yPos + 13 : item.yPos;
      if (adjustedY <= M.t + ih) {
        endLabels.push({ ...item, yPos: adjustedY });
      }
    }
  }

  return (
    <div ref={ref} className="relative w-full min-w-0 select-none">
      <svg
        width={W}
        height={height}
        role="img"
        aria-label={tr(title)}
        className="block max-w-full"
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const bx = e.currentTarget.getBoundingClientRect().left;
          const ed = Math.round(x0 + ((e.clientX - bx - M.l) / iw) * (x1 - x0));
          setHover(ed >= x0 && ed <= x1 ? ed : null);
        }}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} stroke="var(--grid-subtle)" />
            <text x={M.l - 7} y={y(t) + 3.5} textAnchor="end" fontSize="11" fill="var(--axis)" className="num">
              {t}
            </text>
          </g>
        ))}

        {xticks.map((e) => (
          <text key={e} x={x(e)} y={height - 7} textAnchor="middle" fontSize="11" fill="var(--axis)" className="num">
            {e}
          </text>
        ))}

        {breaks
          .filter((b) => b.ed >= x0 && b.ed <= x1)
          .sort((a, b) => a.ed - b.ed)
          .map((b, i, arr) => {
            const near = i > 0 && x(b.ed) - x(arr[i - 1].ed) < 92;
            const bx = x(b.ed - 0.5);
            return (
              <g key={b.ed + b.label}>
                <line x1={bx} x2={bx} y1={M.t} y2={M.t + ih} stroke="var(--delta-warn)" strokeOpacity={0.55} strokeDasharray="3 3" />
                {!near && (
                  <text x={bx + 4} y={M.t + 10} fontSize="10" fontWeight="500" fill="var(--delta-warn)">
                    {tr(b.label)}
                  </text>
                )}
              </g>
            );
          })}

        {series.map((s) => {
          const pts = [...s.points].sort((a, b) => a.ed - b.ed);
          const segs: string[] = [];
          for (let i = 1; i < pts.length; i++) {
            const a = pts[i - 1];
            const b = pts[i];
            if (b.ed === a.ed + 1 && a.lo && b.lo && a.hi === a.lo && b.hi === b.lo) {
              segs.push(`M${x(a.ed)},${y(a.lo)}L${x(b.ed)},${y(b.lo)}`);
            }
          }
          return (
            <g key={s.key}>
              <path
                d={segs.join("")}
                fill="none"
                stroke={s.color}
                strokeWidth={2}
                strokeDasharray={s.dash ? "4 3" : undefined}
              />
              {pts.map((p) =>
                p.lo == null ? null : p.hi != null && p.hi !== p.lo ? (
                  <line
                    key={p.ed}
                    x1={x(p.ed)}
                    x2={x(p.ed)}
                    y1={y(p.lo)}
                    y2={y(p.hi)}
                    stroke={s.color}
                    strokeWidth={4.5}
                    strokeLinecap="round"
                    opacity={0.45}
                  />
                ) : (
                  <circle
                    key={p.ed}
                    cx={x(p.ed)}
                    cy={y(p.lo)}
                    r={hover === p.ed ? 4.5 : 3}
                    fill={s.color}
                    stroke="#FFFFFF"
                    strokeWidth={1.3}
                  />
                ),
              )}
            </g>
          );
        })}

        {endLabels.map((lbl) => (
          <text
            key={lbl.key}
            x={W - M.r + 7}
            y={lbl.yPos + 3.5}
            fontSize="11"
            fontWeight="500"
            fill={lbl.color}
            className="pointer-events-none"
          >
            {lbl.label.length > 10 ? lbl.label.slice(0, 9) + "…" : lbl.label}
          </text>
        ))}

        {hover != null && (
          <line
            x1={x(hover)}
            x2={x(hover)}
            y1={M.t}
            y2={M.t + ih}
            stroke="var(--ink-muted)"
            strokeOpacity={0.35}
          />
        )}
      </svg>

      {hover != null && hovered.some((h) => h.p) && (
        <div
          className="pointer-events-none absolute top-2 z-20 rounded-lg border border-line bg-white px-3 py-2 text-[12px] shadow-[var(--shadow-popover)] min-w-[168px]"
          style={{ left: Math.min(Math.max(x(hover) + 12, 8), W - 196) }}
        >
          <div className="font-semibold text-ink num mb-1">{tr("{0}년판", hover)}</div>
          <div className="space-y-0.5">
            {hovered.map(({ s, p }) => (
              <div key={s.key} className="flex items-center gap-2">
                <span className="inline-block h-2 w-2 rounded-full shrink-0" style={{ background: s.color }} />
                <span className="truncate max-w-[110px] text-ink-soft">{tr(s.label)}</span>
                <span className="ml-auto num font-medium text-ink">
                  {p ? tr("{0}위", p.r) : tr("순위 없음")}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
