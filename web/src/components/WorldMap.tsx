import { useTranslation } from "../lib/i18n";
import { useMemo, useState } from "react";
import { geoEqualEarth, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import world from "world-atlas/countries-110m.json";
import type { Meta } from "../lib/data";
import { MAP_RAMP } from "../lib/tokens";

export default function WorldMap({
  values,
  meta,
  unit,
}: {
  values: Record<string, number>;
  meta: Meta;
  unit: string;
}) {
  const { tr } = useTranslation();
  const [hover, setHover] = useState<{ iso: string; xRatio: number; y: number } | null>(null);

  const geo = useMemo(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const topo = world as any;
    return feature(topo, topo.objects.countries) as unknown as {
      features: { id: string; geometry: unknown }[];
    };
  }, []);

  const byM49 = useMemo(() => {
    const m: Record<string, string> = {};
    for (const [iso, c] of Object.entries(meta.countries)) {
      const code = (c as { m49?: string }).m49;
      if (code) m[String(Number(code))] = iso;
    }
    return m;
  }, [meta]);

  const W = 960;
  const H = 460;
  const proj = geoEqualEarth().fitSize([W, H], geo as never);
  const path = geoPath(proj);
  const max = Math.max(1, ...Object.values(values));
  const step = (v: number) =>
    v <= 0
      ? null
      : MAP_RAMP[Math.min(MAP_RAMP.length - 1, Math.floor((Math.sqrt(v) / Math.sqrt(max)) * (MAP_RAMP.length - 0.01)))];

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto block"
        role="img"
        aria-label={tr("나라별 대학 수 지도")}
        onMouseLeave={() => setHover(null)}
      >
        {geo.features.map((f, fi) => {
          const iso = byM49[String(Number(f.id))];
          const v = iso ? values[iso] ?? 0 : 0;
          const fill = step(v) ?? "#F1F5F9";
          return (
            <path
              key={`${f.id}-${fi}`}
              d={path(f as never) ?? ""}
              fill={fill}
              stroke="#FFFFFF"
              strokeWidth={0.7}
              onMouseMove={(e) => {
                if (!iso) return;
                const rect = e.currentTarget.ownerSVGElement?.getBoundingClientRect();
                const xRatio = rect ? (e.clientX - rect.left) / rect.width : 0.5;
                const y = rect ? e.clientY - rect.top : e.nativeEvent.offsetY;
                setHover({ iso, xRatio, y });
              }}
            />
          );
        })}
      </svg>

      {hover && (
        <div
          className="pointer-events-none absolute z-20 rounded-md border border-line bg-white px-2.5 py-1.5 text-[12px] shadow-[var(--shadow-popover)] whitespace-nowrap"
          style={{
            left: `clamp(8px, calc(${(hover.xRatio * 100).toFixed(1)}% + 10px), calc(100% - 140px))`,
            top: Math.max(8, hover.y - 20),
          }}
        >
          <span className="font-semibold text-ink">{tr(meta.countries[hover.iso]?.ko ?? hover.iso)}</span>{" "}
          <span className="num text-ink-soft">
            {(values[hover.iso] ?? 0).toLocaleString("ko-KR")}
            {tr(unit)}
          </span>
        </div>
      )}

      <div className="mt-2.5 flex items-center gap-2 text-[11.5px] text-ink-muted">
        <span>{tr("적음")}</span>
        <div className="flex gap-0.5">
          {MAP_RAMP.map((c) => (
            <span key={c} className="inline-block h-2 w-5 first:rounded-l last:rounded-r" style={{ background: c }} />
          ))}
        </div>
        <span className="num">{tr("최대 {0}{1}", max.toLocaleString("ko-KR"), unit)}</span>
      </div>
    </div>
  );
}
