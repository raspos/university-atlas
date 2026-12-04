import { useTranslation } from "../lib/i18n";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fmtKr, krScaled } from "../lib/format";
import { KR_METRIC } from "../lib/labels";

export type KrLine = {
  key: string;
  label: string;
  color: string;
  values: Record<string, number>;
};

export default function KrChart({
  metric,
  lines,
  years,
  breaks = [],
  height = 148,
}: {
  metric: string;
  lines: KrLine[];
  years: number[];
  breaks?: { year: number; ko: string }[];
  height?: number;
}) {
  const { tr } = useTranslation();
  const m = KR_METRIC[metric];

  const data = years.map((y) => {
    const row: Record<string, number | null> = { y };
    for (const l of lines) {
      row[l.key] = l.values[String(y)] != null ? krScaled(metric, l.values[String(y)]) : null;
    }
    return row;
  });

  const last = [...years].reverse().find((y) => lines.some((l) => l.values[String(y)] != null));

  return (
    <figure className="rounded-lg border border-line bg-white p-3">
      <figcaption className="flex items-baseline justify-between gap-2 mb-1.5">
        <span className="text-[12.5px] font-medium text-ink-soft truncate">{tr(m?.ko ?? metric)}</span>
        {lines.length === 1 && last && (
          <span className="num text-[14px] font-semibold text-ink shrink-0">
            {tr(fmtKr(metric, lines[0].values[String(last)]))}
            <span className="text-ink-faint text-[11px] font-normal ml-1">{last}</span>
          </span>
        )}
      </figcaption>
      <div style={{ height }}>
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 6, right: 6, bottom: 0, left: -16 }}>
            <CartesianGrid vertical={false} stroke="var(--grid-subtle)" />
            <XAxis
              dataKey="y"
              tick={{ fontSize: 10, fill: "var(--axis)" }}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
              minTickGap={22}
            />
            <YAxis
              tick={{ fontSize: 10, fill: "var(--axis)" }}
              tickLine={false}
              axisLine={false}
              width={42}
              tickCount={3}
              tickFormatter={(v) =>
                Math.abs(v) >= 10000 ? tr("{0}만", (v / 10000).toFixed(0)) : v.toLocaleString("ko-KR")
              }
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#FFFFFF",
                border: "1px solid var(--border-subtle)",
                borderRadius: "8px",
                boxShadow: "var(--shadow-popover)",
                fontSize: "12px",
                padding: "6px 10px",
              }}
              formatter={(v: number, k: string) => [
                `${v.toLocaleString("ko-KR", { maximumFractionDigits: m?.digits ?? 0 })}${tr(m?.unit ?? "")}`,
                tr(lines.find((l) => l.key === k)?.label ?? k),
              ]}
              labelFormatter={(y) => tr("{0}년 공시", y)}
            />
            {breaks.map((b) => (
              <ReferenceLine key={b.year} x={b.year} stroke="var(--delta-warn)" strokeDasharray="3 3" strokeOpacity={0.65} />
            ))}
            {lines.map((l) => (
              <Line
                key={l.key}
                dataKey={l.key}
                stroke={l.color}
                strokeWidth={1.8}
                dot={{ r: 1.5, fill: l.color, strokeWidth: 0 }}
                activeDot={{ r: 3.5, stroke: "#fff", strokeWidth: 1.5 }}
                connectNulls={false}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      {breaks.length > 0 && (
        <p className="mt-1 text-[11px] text-warn">
          ┆ {breaks.map((b) => tr("{0}년 정의 변경", b.year)).join(" · ")}
        </p>
      )}
    </figure>
  );
}
