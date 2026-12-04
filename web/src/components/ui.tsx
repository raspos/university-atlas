import { useTranslation } from "../lib/i18n";
import type { ReactNode } from "react";
import { useCompare } from "../lib/compare";

export function PageHead({
  title,
  meta,
  right,
  children,
}: {
  kicker?: string;
  title: string;
  meta?: ReactNode;
  right?: ReactNode;
  children?: ReactNode;
}) {
  const { tr } = useTranslation();
  return (
    <header className="pt-5 pb-4 border-b border-line">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h1 className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.02em] text-ink leading-tight break-keep">
            {tr(title)}
          </h1>
          {meta && (
            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-ink-muted">
              {meta}
            </div>
          )}
        </div>
        {right && <div className="flex flex-wrap items-center gap-2 shrink-0">{right}</div>}
      </div>
      {children && <div className="mt-2 text-[13.5px] text-ink-soft max-w-2xl">{tr(children)}</div>}
    </header>
  );
}

export function Section({
  title,
  sub,
  children,
  right,
  id,
  className = "",
}: {
  title: string;
  sub?: ReactNode;
  children: ReactNode;
  right?: ReactNode;
  id?: string;
  className?: string;
}) {
  const { tr } = useTranslation();
  return (
    <section id={id} className={`min-w-0 py-6 border-b border-line last:border-0 ${className}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 mb-4">
        <div className="min-w-0 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          <h2 className="text-[15px] sm:text-[16px] font-semibold tracking-[-0.015em] text-ink leading-snug">
            {tr(title)}
          </h2>
          {sub && <p className="text-[12.5px] text-ink-muted">{tr(sub)}</p>}
        </div>
        {right && <div className="flex flex-wrap items-center gap-2 shrink-0">{right}</div>}
      </div>
      {children}
    </section>
  );
}

export function Tabs<T extends string>({
  value,
  onChange,
  items,
}: {
  value: T;
  onChange: (v: T) => void;
  items: readonly (readonly [T, string])[];
}) {
  const { tr } = useTranslation();
  return (
    <div
      role="tablist"
      className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-line [-webkit-overflow-scrolling:touch]"
    >
      {items.map(([k, label]) => {
        const active = value === k;
        return (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(k)}
            className={`relative shrink-0 px-3 py-2 text-[13px] transition-colors whitespace-nowrap ${
              active
                ? "text-ink font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-ink"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            {tr(label)}
          </button>
        );
      })}
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  items,
  ariaLabel,
  className = "",
}: {
  value: T;
  onChange: (v: T) => void;
  items: readonly { value: T; label: string; count?: number | string }[];
  ariaLabel?: string;
  className?: string;
}) {
  const { tr } = useTranslation();
  return (
    <div
      role="group"
      aria-label={ariaLabel ? tr(ariaLabel) : undefined}
      className={`inline-flex max-w-full overflow-x-auto overflow-y-hidden rounded-lg border border-line bg-subtle p-0.5 [-webkit-overflow-scrolling:touch] ${className}`}
    >
      {items.map((item) => {
        const active = value === item.value;
        return (
          <button
            key={item.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(item.value)}
            className={`shrink-0 inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[12.5px] whitespace-nowrap transition-colors ${
              active
                ? "bg-white text-ink font-medium shadow-[0_1px_2px_rgba(15,23,42,0.06)]"
                : "text-ink-soft hover:text-ink"
            }`}
          >
            <span>{tr(item.label)}</span>
            {item.count != null && (
              <span className={`num text-[11px] ${active ? "text-ink-muted" : "text-ink-faint"}`}>
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function Select({
  label,
  value,
  onChange,
  options,
  className = "",
  hideLabel = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly (readonly [string, string])[];
  className?: string;
  hideLabel?: boolean;
}) {
  const { tr } = useTranslation();
  return (
    <label className={`inline-flex min-w-0 max-w-full flex-col gap-1 text-[11px] font-medium text-ink-muted ${className}`}>
      {!hideLabel && <span>{tr(label)}</span>}
      <select
        aria-label={tr(label)}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 rounded-md border border-line-strong/80 bg-white px-2.5 text-[13px] font-normal text-ink min-w-[6.5rem] max-w-full hover:border-ink-muted/70 focus:border-accent focus:outline-none transition-colors"
      >
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {tr(l)}
          </option>
        ))}
      </select>
    </label>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder,
  ariaLabel,
  className = "",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  ariaLabel?: string;
  className?: string;
}) {
  const { tr } = useTranslation();
  const label = tr(ariaLabel ?? placeholder);
  return (
    <div className={`relative min-w-0 ${className}`}>
      <svg
        width="14"
        height="14"
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-faint"
      >
        <circle cx="7" cy="7" r="4.8" stroke="currentColor" strokeWidth="1.5" />
        <path d="M10.8 10.8L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        value={value}
        aria-label={label}
        placeholder={tr(placeholder)}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 w-full rounded-md border border-line-strong/80 bg-white pl-8 pr-7 text-[13px] text-ink placeholder:text-ink-faint hover:border-ink-muted/70 focus:border-accent focus:outline-none transition-colors"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label={tr("검색어 지우기")}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded text-ink-faint hover:bg-muted hover:text-ink"
        >
          <svg width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden="true">
            <path d="M2.5 2.5L9.5 9.5M9.5 2.5L2.5 9.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      )}
    </div>
  );
}

export function Delta({
  value,
  isNew = false,
}: {
  value: number | null;
  isNew?: boolean;
}) {
  const { tr } = useTranslation();
  if (isNew) {
    return <span className="text-[11.5px] font-medium text-ink-muted">{tr("신규")}</span>;
  }
  if (value == null) {
    return <span className="text-[12px] text-ink-faint">N/A</span>;
  }
  if (value > 0) {
    return <span className="num text-[12.5px] font-medium text-up">{tr("▲{0}", value)}</span>;
  }
  if (value < 0) {
    return <span className="num text-[12.5px] font-medium text-down">{tr("▼{0}", -value)}</span>;
  }
  return <span className="num text-[12px] text-ink-faint">0</span>;
}

export function Loading() {
  const { tr } = useTranslation();
  return (
    <p className="py-10 text-center text-ink-muted text-[13px]" role="status">
      {tr("불러오는 중…")}
    </p>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  const { tr } = useTranslation();
  return <p className="py-8 text-center text-ink-muted text-[13px]">{tr(children)}</p>;
}

export function Notes({
  children,
  label = "기준과 출처",
  defaultOpen = false,
}: {
  children: ReactNode;
  label?: string;
  defaultOpen?: boolean;
}) {
  const { tr } = useTranslation();
  return (
    <details className="group mt-3 text-[12.5px] text-ink-soft" open={defaultOpen}>
      <summary className="inline-flex items-center gap-1.5 text-ink-muted hover:text-ink transition-colors select-none">
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          aria-hidden="true"
          className="transition-transform duration-150 group-open:rotate-90"
        >
          <path d="M4.5 2.5L8 6L4.5 9.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span>{tr(label)}</span>
      </summary>
      <div className="mt-2 pl-3.5 border-l border-line space-y-1.5 leading-relaxed text-ink-soft">
        {children}
      </div>
    </details>
  );
}

export function CompareButton({ id, small }: { id: string; small?: boolean }) {
  const { tr } = useTranslation();
  const c = useCompare();
  const on = c.has(id);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        c.toggle(id);
      }}
      disabled={!on && c.full}
      aria-pressed={on}
      title={tr(on ? "비교에서 빼기" : c.full ? "비교는 5곳까지" : "비교에 추가")}
      className={`${
        small ? "h-7 px-2 text-[11.5px]" : "h-8 px-3 text-[12.5px]"
      } rounded-md border font-medium whitespace-nowrap transition-colors ${
        on
          ? "bg-ink text-white border-ink"
          : "border-line-strong/80 bg-white text-ink-soft hover:text-ink hover:border-ink-muted disabled:opacity-40"
      }`}
    >
      {tr(on ? "비교 중" : "+ 비교")}
    </button>
  );
}

export function Stat({ value, label }: { value: string; label: string }) {
  const { tr } = useTranslation();
  return (
    <div>
      <div className="num text-[24px] sm:text-[28px] font-semibold tracking-[-0.02em] text-ink leading-none">
        {tr(value)}
      </div>
      <div className="mt-1.5 text-[12px] text-ink-muted">{tr(label)}</div>
    </div>
  );
}

export function Legend({
  items,
}: {
  items: { label: string; color: string; dash?: boolean }[];
}) {
  const { tr } = useTranslation();
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink-soft">
      {items.map((i) => (
        <li key={i.label} className="inline-flex items-center gap-1.5">
          <svg width="16" height="8" aria-hidden="true">
            <line
              x1="1"
              y1="4"
              x2="15"
              y2="4"
              stroke={i.color}
              strokeWidth="2.2"
              strokeDasharray={i.dash ? "3 2" : undefined}
              strokeLinecap="round"
            />
          </svg>
          {tr(i.label)}
        </li>
      ))}
    </ul>
  );
}
