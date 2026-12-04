import { useTranslation, useNavigate } from "../lib/i18n";
import { useEffect, useMemo, useRef, useState } from "react";
import { useData, type Meta, type SearchRow } from "../lib/data";
import { countryName, searchUnivs } from "../lib/format";

export default function Search({
  big,
  onPick,
  placeholder,
}: {
  big?: boolean;
  onPick?: (id: string) => void;
  placeholder?: string;
}) {
  const { tr } = useTranslation();
  const { data: rows } = useData<SearchRow[]>("search.json");
  const { data: meta } = useData<Meta>("meta.json");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(0);
  const nav = useNavigate();
  const box = useRef<HTMLDivElement>(null);
  const hits = useMemo(() => (rows ? searchUnivs(rows, meta, q) : []), [rows, meta, q]);

  useEffect(() => {
    setSel(0);
  }, [q]);

  useEffect(() => {
    const f = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", f);
    return () => document.removeEventListener("mousedown", f);
  }, []);

  const pick = (id: string) => {
    setOpen(false);
    setQ("");
    if (onPick) onPick(id);
    else nav(`/u/${id}`);
  };

  return (
    <div ref={box} className="relative w-full">
      <div className="relative">
        <svg
          width="15"
          height="15"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint"
        >
          <circle cx="7" cy="7" r="4.8" stroke="currentColor" strokeWidth="1.5" />
          <path d="M10.8 10.8L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <input
          type="search"
          value={q}
          role="combobox"
          aria-expanded={open && hits.length > 0}
          aria-controls="search-list"
          aria-label={tr("대학 검색")}
          placeholder={tr(placeholder ?? "대학 이름·약칭·국가 검색 (예: 서울대, SNU, 도쿄대)")}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              setSel((s) => Math.min(s + 1, hits.length - 1));
              e.preventDefault();
            }
            if (e.key === "ArrowUp") {
              setSel((s) => Math.max(s - 1, 0));
              e.preventDefault();
            }
            if (e.key === "Enter" && hits[sel]) pick(hits[sel][0]);
            if (e.key === "Escape") setOpen(false);
          }}
          className={`w-full rounded-lg border border-line-strong bg-white text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none transition-colors ${
            big ? "h-11 pl-10 pr-9 text-[15px]" : "h-9 pl-9 pr-8 text-[13.5px]"
          }`}
        />
        {q && (
          <button
            type="button"
            onClick={() => {
              setQ("");
              setOpen(false);
            }}
            aria-label={tr("검색어 지우기")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded text-ink-faint hover:bg-muted hover:text-ink"
          >
            <svg width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <path d="M2.5 2.5L9.5 9.5M9.5 2.5L2.5 9.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        )}
      </div>

      {open && q && (
        <ul
          id="search-list"
          role="listbox"
          className="absolute z-30 mt-1.5 w-full max-h-[60vh] overflow-auto rounded-lg border border-line bg-white py-1 shadow-[var(--shadow-popover)]"
        >
          {!rows && <li className="px-3.5 py-2.5 text-[13px] text-ink-muted">{tr("색인 불러오는 중…")}</li>}
          {rows && hits.length === 0 && (
            <li className="px-3.5 py-2.5 text-[13px] text-ink-muted">{tr("찾는 대학이 없습니다")}</li>
          )}
          {hits.map((h, i) => (
            <li key={h[0]} role="option" aria-selected={i === sel}>
              <button
                type="button"
                onMouseEnter={() => setSel(i)}
                onClick={() => pick(h[0])}
                className={`w-full text-left px-3.5 py-2 flex items-baseline gap-3 transition-colors ${
                  i === sel ? "bg-subtle" : ""
                }`}
              >
                <span className="min-w-0">
                  <span className="block font-medium text-[13.5px] text-ink truncate">{tr(h[1] ?? h[2])}</span>
                  {h[1] && h[2] && <span className="block text-[11.5px] text-ink-muted truncate">{tr(h[2])}</span>}
                </span>
                <span className="ml-auto shrink-0 text-[11.5px] text-ink-muted">
                  {tr(countryName(meta, h[3]))}
                  {h[4] ? tr(" · {0}", h[4]) : ""}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
