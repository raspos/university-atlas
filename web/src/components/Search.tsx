import { useTranslation, useNavigate } from "../lib/i18n";
import { useEffect, useMemo, useRef, useState } from "react";
import { useData, type Meta, type SearchRow } from "../lib/data";
import { countryName, searchUnivs } from "../lib/format";
export default function Search({ big, onPick, placeholder }: {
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
    useEffect(() => { setSel(0); }, [q]);
    useEffect(() => {
        const f = (e: MouseEvent) => {
            if (box.current && !box.current.contains(e.target as Node))
                setOpen(false);
        };
        document.addEventListener("mousedown", f);
        return () => document.removeEventListener("mousedown", f);
    }, []);
    const pick = (id: string) => {
        setOpen(false);
        setQ("");
        if (onPick)
            onPick(id);
        else
            nav(`/u/${id}`);
    };
    return (<div ref={box} className="relative w-full">
      <input type="search" value={q} role="combobox" aria-expanded={open && hits.length > 0} aria-controls="search-list" aria-label={tr("\uB300\uD559 \uAC80\uC0C9")} placeholder={tr(placeholder ?? "대학 이름·약칭·나라 (예: 서울대, SNU, 도쿄대, 중국)")} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
                setSel((s) => Math.min(s + 1, hits.length - 1));
                e.preventDefault();
            }
            if (e.key === "ArrowUp") {
                setSel((s) => Math.max(s - 1, 0));
                e.preventDefault();
            }
            if (e.key === "Enter" && hits[sel])
                pick(hits[sel][0]);
            if (e.key === "Escape")
                setOpen(false);
        }} className={`w-full rounded border border-navy/30 bg-white text-ink placeholder:text-ink-muted ${big ? "h-14 px-5 text-[17px]" : "h-10 px-3 text-[15px]"}`}/>
      {tr(open && q && (<ul id="search-list" role="listbox" className="absolute z-30 mt-1 w-full max-h-[60vh] overflow-auto rounded border border-ivory-line bg-white shadow-lg">
          {tr(!rows && <li className="px-4 py-3 text-sm text-ink-muted">{tr("\uC0C9\uC778 \uBD88\uB7EC\uC624\uB294 \uC911\u2026")}</li>)}
          {tr(rows && hits.length === 0 && <li className="px-4 py-3 text-sm text-ink-muted">{tr("\uCC3E\uB294 \uB300\uD559\uC774 \uC5C6\uC2B5\uB2C8\uB2E4")}</li>)}
          {tr(hits.map((h, i) => (<li key={h[0]} role="option" aria-selected={i === sel}>
              <button onMouseEnter={() => setSel(i)} onClick={() => pick(h[0])} className={`w-full text-left px-4 py-2.5 flex items-baseline gap-3 ${i === sel ? "bg-ivory" : ""}`}>
                <span className="min-w-0">
                  <span className="block font-medium text-navy truncate">{tr(h[1] ?? h[2])}</span>
                  {tr(h[1] && h[2] && <span className="block text-[12px] text-ink-muted truncate">{tr(h[2])}</span>)}
                </span>
                <span className="ml-auto shrink-0 text-[12px] text-ink-soft">{tr(countryName(meta, h[3]))}{tr(h[4] ? tr(" \u00B7 {0}", h[4]) : "")}</span>
              </button>
            </li>)))}
        </ul>))}
    </div>);
}
