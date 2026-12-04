import { useTranslation } from "../lib/i18n";
import type { ReactNode } from "react";
import { useCompare } from "../lib/compare";
export function PageHead({ kicker, title, children }: {
    kicker: string;
    title: string;
    children?: ReactNode;
}) {
    const { tr } = useTranslation();
    return (<header className="pt-7 pb-5 border-b border-ivory-line">
      <p className="text-[11px] tracking-[0.18em] text-burgundy font-medium">{tr(kicker)}</p>
      <h1 className="mt-1 text-[28px] md:text-[34px] font-bold text-navy leading-tight tracking-tight break-keep">{tr(title)}</h1>
      {tr(children && <div className="mt-3 text-ink-soft text-[15px] max-w-2xl">{tr(children)}</div>)}
    </header>);
}
export function Section({ title, sub, children, right, id }: {
    title: string;
    sub?: ReactNode;
    children: ReactNode;
    right?: ReactNode;
    id?: string;
}) {
    const { tr } = useTranslation();
    return (<section id={id} className="min-w-0 py-8 border-b border-ivory-line last:border-0">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
        <div>
          <h2 className="text-[19px] md:text-[21px] font-bold text-navy leading-snug">{tr(title)}</h2>
          {tr(sub && <p className="mt-1 text-[13px] text-ink-muted">{tr(sub)}</p>)}
        </div>
        {tr(right)}
      </div>
      {tr(children)}
    </section>);
}
export function Tabs<T extends string>({ value, onChange, items }: {
    value: T;
    onChange: (v: T) => void;
    items: [
        T,
        string
    ][];
}) {
    const { tr } = useTranslation();
    return (<div role="tablist" className="flex gap-1 scroll-x border-b border-ivory-line">
      {tr(items.map(([k, label]) => (<button key={k} role="tab" aria-selected={value === k} onClick={() => onChange(k)} className={`shrink-0 px-3 py-2 text-[14px] -mb-px border-b-2 ${value === k ? "border-burgundy text-navy font-bold" : "border-transparent text-ink-soft hover:text-navy"}`}>
          {tr(label)}
        </button>)))}
    </div>);
}
export function Select({ label, value, onChange, options, className = "" }: {
    label: string;
    value: string;
    onChange: (v: string) => void;
    options: [
        string,
        string
    ][];
    className?: string;
}) {
    const { tr } = useTranslation();
    return (<label className={`inline-flex min-w-0 max-w-full flex-col gap-1 text-[12px] text-ink-muted ${className}`}>
      {tr(label)}
      <select aria-label={tr(label)} value={value} onChange={(e) => onChange(e.target.value)} className="h-10 rounded-lg border border-ivory-line bg-white px-3 text-[14px] text-ink min-w-[7rem] max-w-full">
        {tr(options.map(([v, l]) => (<option key={v} value={v}>{tr(l)}</option>)))}
      </select>
    </label>);
}
export function Loading() {
    const { tr } = useTranslation();
    return <p className="py-10 text-center text-ink-muted text-sm" role="status">{tr("\uBD88\uB7EC\uC624\uB294 \uC911\u2026")}</p>;
}
export function Empty({ children }: {
    children: ReactNode;
}) {
    const { tr } = useTranslation();
    return <p className="py-8 text-center text-ink-muted text-sm">{tr(children)}</p>;
}
export function Notes({ children, label = "기준과 출처" }: {
    children: ReactNode;
    label?: string;
}) {
    const { tr } = useTranslation();
    return (<details className="mt-3 text-[12.5px] text-ink-soft">
      <summary className="inline-flex items-center gap-1.5 rounded-md border border-ivory-line bg-ivory px-2.5 py-1.5 text-ink-soft hover:text-navy">
        <span aria-hidden>＋</span> {tr(label)}
      </summary>
      <div className="mt-2 pl-4 border-l-2 border-ivory-line space-y-1 leading-relaxed">{tr(children)}</div>
    </details>);
}
export function CompareButton({ id, small }: {
    id: string;
    small?: boolean;
}) {
    const { tr } = useTranslation();
    const c = useCompare();
    const on = c.has(id);
    return (<button onClick={(e) => { e.preventDefault(); e.stopPropagation(); c.toggle(id); }} disabled={!on && c.full} aria-pressed={on} title={tr(on ? "비교에서 빼기" : c.full ? "비교는 5곳까지" : "비교에 추가")} className={`${small ? "h-7 px-2 text-[12px]" : "h-9 px-3 text-[13px]"} rounded border whitespace-nowrap ${on ? "bg-navy text-white border-navy" : "border-ivory-line text-navy hover:border-navy disabled:opacity-40"}`}>
      {tr(on ? "비교 중" : "+ 비교")}
    </button>);
}
export function Stat({ value, label }: {
    value: string;
    label: string;
}) {
    const { tr } = useTranslation();
    return (<div>
      <div className="num text-[26px] md:text-[30px] font-bold text-navy leading-none">{tr(value)}</div>
      <div className="mt-1 text-[12px] text-ink-muted">{tr(label)}</div>
    </div>);
}
export function Legend({ items }: {
    items: {
        label: string;
        color: string;
        dash?: boolean;
    }[];
}) {
    const { tr } = useTranslation();
    return (<ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink-soft">
      {tr(items.map((i) => (<li key={i.label} className="inline-flex items-center gap-1.5">
          <svg width="18" height="8" aria-hidden><line x1="1" y1="4" x2="17" y2="4" stroke={i.color} strokeWidth="2.5" strokeDasharray={i.dash ? "3 2" : undefined} strokeLinecap="round"/></svg>
          {tr(i.label)}
        </li>)))}
    </ul>);
}
