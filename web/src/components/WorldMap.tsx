import { useTranslation } from "../lib/i18n";
// 나라별 값 단계구분도(순차 색: 한 색상, 옅음→짙음). 지도에 없는 작은 지역(홍콩 등)은 아래 표로 본다.
import { useMemo, useState } from "react";
import { geoEqualEarth, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import world from "world-atlas/countries-110m.json";
import type { Meta } from "../lib/data";
const RAMP = ["#E3E7EF", "#B9C3D7", "#8B9BBB", "#5D739E", "#33456B", "#1B2A4A"];
export default function WorldMap({ values, meta, unit }: {
    values: Record<string, number>;
    meta: Meta;
    unit: string;
}) {
    const { tr } = useTranslation();
    const [hover, setHover] = useState<{
        iso: string;
        x: number;
        y: number;
    } | null>(null);
    const geo = useMemo(() => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const topo = world as any;
        return feature(topo, topo.objects.countries) as unknown as {
            features: {
                id: string;
                geometry: unknown;
            }[];
        };
    }, []);
    const byM49 = useMemo(() => {
        const m: Record<string, string> = {};
        for (const [iso, c] of Object.entries(meta.countries)) {
            const code = (c as {
                m49?: string;
            }).m49;
            if (code)
                m[String(Number(code))] = iso;
        }
        return m;
    }, [meta]);
    const W = 960, H = 470;
    const proj = geoEqualEarth().fitSize([W, H], geo as never);
    const path = geoPath(proj);
    const max = Math.max(1, ...Object.values(values));
    const step = (v: number) => (v <= 0 ? null : RAMP[Math.min(RAMP.length - 1, 1 + Math.floor((Math.sqrt(v) / Math.sqrt(max)) * (RAMP.length - 1.001)))]);
    return (<div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={tr("\uB098\uB77C\uBCC4 \uB300\uD559 \uC218 \uC9C0\uB3C4")} onMouseLeave={() => setHover(null)}>
        {tr(geo.features.map((f, fi) => {
            const iso = byM49[String(Number(f.id))];
            const v = iso ? values[iso] ?? 0 : 0;
            const fill = step(v) ?? "#EDE8DC";
            return (<path key={`${f.id}-${fi}`} d={path(f as never) ?? ""} fill={fill} stroke="#F8F5EE" strokeWidth={0.6} onMouseMove={(e) => iso && setHover({ iso, x: e.nativeEvent.offsetX, y: e.nativeEvent.offsetY })}/>);
        }))}
      </svg>
      {tr(hover && (<div className="pointer-events-none absolute z-10 rounded border border-ivory-line bg-white px-2 py-1 text-[12px] shadow-sm" style={{ left: `calc(${(hover.x / W) * 100}% + 8px)`, top: hover.y }}>
          <b>{tr(meta.countries[hover.iso]?.ko ?? hover.iso)}</b> <span className="num">{tr((values[hover.iso] ?? 0).toLocaleString("ko-KR"))}{tr(unit)}</span>
        </div>))}
      <div className="mt-2 flex items-center gap-2 text-[11px] text-ink-muted">
        <span>{tr("\uC801\uC74C")}</span>
        {tr(RAMP.slice(1).map((c) => <span key={c} className="inline-block h-2.5 w-6" style={{ background: c }}/>))}
        <span>{tr("\uB9CE\uC74C(\uCD5C\uB300 {0}{1})", max.toLocaleString("ko-KR"), unit)}</span>
      </div>
    </div>);
}
