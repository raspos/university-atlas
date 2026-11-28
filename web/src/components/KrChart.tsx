// 대학알리미 지표 작은 그림. 정의가 바뀐 해는 점선으로 표시하고, 빈 해는 잇지 않는다.
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fmtKr, krScaled } from "../lib/format";
import { KR_METRIC } from "../lib/labels";

export type KrLine = { key: string; label: string; color: string; values: Record<string, number> };

export default function KrChart({ metric, lines, years, breaks = [], height = 150 }: {
  metric: string; lines: KrLine[]; years: number[]; breaks?: { year: number; ko: string }[]; height?: number;
}) {
  const m = KR_METRIC[metric];
  const data = years.map((y) => {
    const row: Record<string, number | null> = { y };
    for (const l of lines) row[l.key] = l.values[String(y)] != null ? krScaled(metric, l.values[String(y)]) : null;
    return row;
  });
  const last = [...years].reverse().find((y) => lines.some((l) => l.values[String(y)] != null));
  return (
    <figure>
      <figcaption className="flex items-baseline justify-between gap-2">
        <span className="text-[13px] font-medium text-navy">{m?.ko ?? metric}</span>
        {lines.length === 1 && last && <span className="num text-[13px] text-ink">{fmtKr(metric, lines[0].values[String(last)])}<span className="text-ink-muted text-[11px]"> ({last})</span></span>}
      </figcaption>
      <div style={{ height }}>
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 8, right: 6, bottom: 0, left: -14 }}>
            <CartesianGrid vertical={false} stroke="var(--grid)" />
            <XAxis dataKey="y" tick={{ fontSize: 10, fill: "var(--ink-muted)" }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={18} />
            <YAxis tick={{ fontSize: 10, fill: "var(--ink-muted)" }} tickLine={false} axisLine={false} width={42}
              tickFormatter={(v) => (Math.abs(v) >= 10000 ? `${(v / 10000).toFixed(0)}만` : v.toLocaleString("ko-KR"))} />
            <Tooltip formatter={(v: number, k: string) => [`${v.toLocaleString("ko-KR", { maximumFractionDigits: m?.digits ?? 0 })}${m?.unit ?? ""}`, lines.find((l) => l.key === k)?.label ?? k]}
              labelFormatter={(y) => `${y}년 공시`} />
            {breaks.map((b) => <ReferenceLine key={b.year} x={b.year} stroke="var(--gold)" strokeDasharray="3 3" />)}
            {lines.map((l) => <Line key={l.key} dataKey={l.key} stroke={l.color} strokeWidth={2} dot={{ r: 2 }} connectNulls={false} isAnimationActive={false} />)}
          </LineChart>
        </ResponsiveContainer>
      </div>
      {breaks.length > 0 && <p className="text-[11px] text-gold">┆ {breaks.map((b) => `${b.year}년 정의 변경`).join(" · ")}</p>}
    </figure>
  );
}
