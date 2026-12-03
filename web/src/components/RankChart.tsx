import { useTranslation } from "../lib/i18n";
// 순위 이력 차트. 1위가 위. 로그 눈금. 구간 순위는 범위 막대로, 결측 판은 잇지 않는다.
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
    const [w, setW] = useState(640);
    useEffect(() => {
        if (!ref.current)
            return;
        const ro = new ResizeObserver((e) => setW(Math.max(280, e[0].contentRect.width)));
        ro.observe(ref.current);
        return () => ro.disconnect();
    }, []);
    return [ref, w] as const;
}
export default function RankChart({ series, breaks = [], height = 300, xMin, xMax, title }: {
    series: RankSeries[];
    breaks?: {
        ed: number;
        label: string;
    }[];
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
    const x0 = xMin ?? Math.min(...eds), x1 = xMax ?? Math.max(...eds);
    const maxRank = Math.max(10, ...all.map((p) => p.hi ?? p.lo ?? 1));
    const top = maxRank <= 100 ? 100 : maxRank <= 200 ? 200 : maxRank <= 500 ? 500 : maxRank <= 1000 ? 1000 : 2000;
    const M = { l: 44, r: 14, t: 14, b: 26 };
    const iw = W - M.l - M.r, ih = height - M.t - M.b;
    const x = (ed: number) => M.l + (x1 === x0 ? iw / 2 : ((ed - x0) / (x1 - x0)) * iw);
    const y = (r: number) => M.t + (Math.log(r) / Math.log(top)) * ih;
    const ticks = [1, 10, 50, 100, 200, 500, 1000, 2000].filter((t) => t <= top);
    const xticks = useMemo(() => {
        const span = x1 - x0;
        const step = span > 16 ? 5 : span > 8 ? 2 : 1;
        const out: number[] = [];
        for (let e = Math.ceil(x0 / step) * step; e <= x1; e += step)
            out.push(e);
        return out;
    }, [x0, x1]);
    if (!all.length)
        return null;
    const hovered = hover != null ? series.map((s) => ({ s, p: s.points.find((p) => p.ed === hover) })) : [];
    return (<div ref={ref} className="relative">
      <svg width={W} height={height} role="img" aria-label={tr(title)} onMouseLeave={() => setHover(null)} onMouseMove={(e) => {
            const bx = e.currentTarget.getBoundingClientRect().left;
            const ed = Math.round(x0 + ((e.clientX - bx - M.l) / iw) * (x1 - x0));
            setHover(ed >= x0 && ed <= x1 ? ed : null);
        }}>
        {tr(ticks.map((t) => (<g key={t}>
            <line x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} stroke="var(--grid)"/>
            <text x={M.l - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill="var(--ink-muted)" className="num">{tr("{0}\uC704", t)}</text>
          </g>)))}
        {tr(xticks.map((e) => (<text key={e} x={x(e)} y={height - 8} textAnchor="middle" fontSize="11" fill="var(--ink-muted)" className="num">{tr(e)}</text>)))}
        {tr(breaks.filter((b) => b.ed >= x0 && b.ed <= x1).sort((a, b) => a.ed - b.ed).map((b, i, arr) => {
            // 앞 표시와 너무 가까우면 글자는 빼고 선만 남긴다(좁은 화면 겹침 방지)
            const near = i > 0 && x(b.ed) - x(arr[i - 1].ed) < 90;
            return (<g key={b.ed + b.label}>
              <line x1={x(b.ed - 0.5)} x2={x(b.ed - 0.5)} y1={M.t} y2={M.t + ih} stroke="var(--gold)" strokeDasharray="3 3"/>
              {tr(!near && <text x={x(b.ed - 0.5) + 3} y={M.t + 10} fontSize="10" fill="var(--gold)">{tr(b.label)}</text>)}
            </g>);
        }))}
        {tr(series.map((s) => {
            const pts = [...s.points].sort((a, b) => a.ed - b.ed);
            const segs: string[] = [];
            for (let i = 1; i < pts.length; i++) {
                const a = pts[i - 1], b = pts[i];
                if (b.ed === a.ed + 1 && a.lo && b.lo && a.hi === a.lo && b.hi === b.lo)
                    segs.push(`M${x(a.ed)},${y(a.lo)}L${x(b.ed)},${y(b.lo)}`);
            }
            return (<g key={s.key}>
              <path d={segs.map(item => tr(item)).join("")} fill="none" stroke={s.color} strokeWidth={2} strokeDasharray={s.dash ? "4 3" : undefined}/>
              {tr(pts.map((p) => p.lo == null ? null : p.hi != null && p.hi !== p.lo ? (<line key={p.ed} x1={x(p.ed)} x2={x(p.ed)} y1={y(p.lo)} y2={y(p.hi)} stroke={s.color} strokeWidth={5} strokeLinecap="round" opacity={0.55}/>) : (<circle key={p.ed} cx={x(p.ed)} cy={y(p.lo)} r={3.5} fill={s.color} stroke="var(--surface)" strokeWidth={1.5}/>)))}
            </g>);
        }))}
        {tr(hover != null && <line x1={x(hover)} x2={x(hover)} y1={M.t} y2={M.t + ih} stroke="var(--ink-muted)" strokeOpacity={0.4}/>)}
      </svg>
      {tr(hover != null && hovered.some((h) => h.p) && (<div className="pointer-events-none absolute top-2 z-10 rounded border border-ivory-line bg-white/95 px-3 py-2 text-[12px] shadow-sm" style={{ left: Math.min(Math.max(x(hover) + 10, 0), W - 190) }}>
          <div className="font-bold text-navy num">{tr("{0}\uB144\uD310", hover)}</div>
          {tr(hovered.map(({ s, p }) => (<div key={s.key} className="flex items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full" style={{ background: s.color }}/>
              <span className="truncate max-w-[120px]">{tr(s.label)}</span>
              <span className="ml-auto num">{tr(p ? tr("{0}\uC704", p.r) : "순위 없음")}</span>
            </div>)))}
        </div>))}
    </div>);
}
