import { useTranslation } from "../lib/i18n";
import { DOMAINS, DOMAIN_COLOR, DOMAIN_KO } from "../lib/atlas";

export default function DomainBars({
  d,
  compact,
}: {
  d: Record<string, number | null>;
  compact?: boolean;
}) {
  const { tr } = useTranslation();
  const label = DOMAINS.map((k) => tr("{0} {1}", DOMAIN_KO[k], d[k]?.toFixed(0) ?? "–")).join(", ");
  return (
    <div
      className={`grid grid-cols-5 gap-1 ${compact ? "w-[144px]" : "w-full"}`}
      role="img"
      aria-label={label}
    >
      {DOMAINS.map((k) => {
        const v = d[k] ?? 50;
        const h = Math.max(4, Math.min(100, ((v - 20) / 60) * 100));
        return (
          <div
            key={k}
            className="relative h-6 rounded-[3px] bg-muted overflow-hidden"
            title={tr("{0} {1}", DOMAIN_KO[k], v.toFixed(1))}
          >
            <div
              className="absolute bottom-0 left-0 right-0 rounded-t-[2px]"
              style={{ height: `${h}%`, background: DOMAIN_COLOR[k], opacity: 0.9 }}
            />
            <div
              className="pointer-events-none absolute left-0 right-0 border-t border-white/85"
              style={{ bottom: "50%" }}
            />
          </div>
        );
      })}
    </div>
  );
}

export function DomainLegend() {
  const { tr } = useTranslation();
  return (
    <ul className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11.5px] text-ink-soft">
      {DOMAINS.map((k) => (
        <li key={k} className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-[2px]" style={{ background: DOMAIN_COLOR[k] }} />
          <span>{tr(DOMAIN_KO[k])}</span>
        </li>
      ))}
      <li className="text-ink-faint">· {tr("중앙선 = 전국 평균 50")}</li>
    </ul>
  );
}
