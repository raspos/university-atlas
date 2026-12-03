import { useTranslation } from "../lib/i18n";
// 대학알리미 지표 작은 그림. 정의가 바뀐 해는 점선으로 표시하고, 빈 해는 잇지 않는다.
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fmtKr, krScaled } from "../lib/format";
import { KR_METRIC } from "../lib/labels";
export type KrLine = {
    key: string;
    label: string;
    color: string;
    values: Record<string, number>;
};
export default function KrChart({ metric, lines, years, breaks = [], height = 150 }: {
    metric: string;
    lines: KrLine[];
    years: number[];
    breaks?: {
        year: number;
        ko: string;
    }[];
    height?: number;
}) {
    const { tr } = useTranslation();
    const m = KR_METRIC[metric];
    const data = years.map((y) => {
        const row: Record<string, number | null> = { y };
        for (const l of lines)
            row[l.key] = l.values[String(y)] != null ? krScaled(metric, l.values[String(y)]) : null;
        return row;
    });
    const last = [...years].reverse().find((y) => lines.some((l) => l.values[String(y)] != null));
    return (<figure>
      <figcaption className="flex items-baseline justify-between gap-2">
        <span className="text-[13px] font-medium text-navy">{tr(m?.ko ?? metric)}</span>
        {tr(lines.length === 1 && last && <span className="num text-[13px] text-ink">{tr(fmtKr(metric, lines[0].values[String(last)]))}<span className="text-ink-muted text-[11px]"> ({tr(last)})</span></span>)}
      </figcaption>
      <div style={{ height }}>
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 8, right: 6, bottom: 0, left: -14 }}>
            <CartesianGrid vertical={false} stroke="var(--grid)"/>
            <XAxis dataKey="y" tick={{ fontSize: 10, fill: "var(--ink-muted)" }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={18}/>
            <YAxis tick={{ fontSize: 10, fill: "var(--ink-muted)" }} tickLine={false} axisLine={false} width={42} tickFormatter={(v) => tr((Math.abs(v) >= 10000 ? tr("{0}\uB9CC", (v / 10000).toFixed(0)) : v.toLocaleString("ko-KR")))}/>
            <Tooltip formatter={(v: number, k: string) => tr([`${v.toLocaleString("ko-KR", { maximumFractionDigits: m?.digits ?? 0 })}${m?.unit ?? ""}`, lines.find((l) => l.key === k)?.label ?? k])} labelFormatter={(y) => tr("{0}\uB144 \uACF5\uC2DC", y)}/>
            {tr(breaks.map((b) => <ReferenceLine key={b.year} x={b.year} stroke="var(--gold)" strokeDasharray="3 3"/>))}
            {tr(lines.map((l) => <Line key={l.key} dataKey={l.key} stroke={l.color} strokeWidth={2} dot={{ r: 2 }} connectNulls={false} isAnimationActive={false}/>))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      {tr(breaks.length > 0 && <p className="text-[11px] text-gold">┆ {tr(breaks.map((b) => tr("{0}\uB144 \uC815\uC758 \uBCC0\uACBD", b.year)).map(item => tr(item)).join(" · "))}</p>)}
    </figure>);
}
