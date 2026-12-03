// 영역 점수(전국 평균 50) 작은 막대. 50을 기준선으로 위·아래를 같은 색 진하기로 보여준다.
import { DOMAINS, DOMAIN_COLOR, DOMAIN_KO } from "../lib/atlas";

export default function DomainBars({ d, compact }: { d: Record<string, number | null>; compact?: boolean }) {
  return (
    <div className={`grid grid-cols-5 gap-1 ${compact ? "w-[150px]" : "w-full"}`} role="img"
      aria-label={DOMAINS.map((k) => `${DOMAIN_KO[k]} ${d[k]?.toFixed(0) ?? "–"}`).join(", ")}>
      {DOMAINS.map((k) => {
        const v = d[k] ?? 50;
        const h = Math.max(2, Math.min(100, ((v - 20) / 60) * 100));
        return (
          <div key={k} className="relative h-6 bg-ivory-dark rounded-sm overflow-hidden" title={`${DOMAIN_KO[k]} ${v.toFixed(1)}`}>
            <div className="absolute bottom-0 left-0 right-0" style={{ height: `${h}%`, background: DOMAIN_COLOR[k], opacity: 0.85 }} />
            <div className="absolute left-0 right-0 border-t border-white/80" style={{ bottom: "50%" }} />
          </div>
        );
      })}
    </div>
  );
}

export function DomainLegend() {
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-ink-soft">
      {DOMAINS.map((k) => (
        <li key={k} className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: DOMAIN_COLOR[k] }} />{DOMAIN_KO[k]}</li>
      ))}
      <li className="text-ink-muted">막대 가운데 선 = 전국 평균(50)</li>
    </ul>
  );
}
