import { useEffect, useState } from "react";

const KEY = "ua-compare";
export const MAX_COMPARE = 5;

function read(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]").slice(0, MAX_COMPARE);
  } catch {
    return [];
  }
}
function write(ids: string[]) {
  localStorage.setItem(KEY, JSON.stringify(ids.slice(0, MAX_COMPARE)));
  window.dispatchEvent(new Event("ua-compare"));
}

export function useCompare() {
  const [ids, setIds] = useState<string[]>(read);
  useEffect(() => {
    const f = () => setIds(read());
    window.addEventListener("ua-compare", f);
    window.addEventListener("storage", f);
    return () => {
      window.removeEventListener("ua-compare", f);
      window.removeEventListener("storage", f);
    };
  }, []);
  return {
    ids,
    has: (id: string) => ids.includes(id),
    toggle: (id: string) => write(ids.includes(id) ? ids.filter((x) => x !== id) : ids.length >= MAX_COMPARE ? ids : [...ids, id]),
    set: (next: string[]) => write(next),
    full: ids.length >= MAX_COMPARE,
  };
}
