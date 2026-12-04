import { createContext, isValidElement, useContext, useEffect, useMemo, type ReactNode } from "react";
import { Link as RouterLink, NavLink as RouterNavLink, parsePath, useLocation, useNavigate as useRouterNavigate, type LinkProps, type NavLinkProps, type NavigateOptions, type To } from "react-router-dom";
import english from "./en.json";

export type Language = "ko" | "en";
const catalog: Record<string, string> = english;
export type Translator = <T>(value: T, ...args: unknown[]) => T;

function englishText(value: string): string {
  const source = value.trim();
  if (!source) return value;
  const translated = catalog[source];
  if (translated !== undefined) return value.slice(0, value.indexOf(source)) + translated + value.slice(value.indexOf(source) + source.length);
  // Formatted disclosure units retain their original numerical scale.
  return value.replace(/([\d,.]+)만원$/u, "$1 × KRW 10,000")
    .replace(/([\d,.]+)억원$/u, "$1 × KRW 100m")
    .replace(/([\d,.]+)명$/u, "$1 people")
    .replace(/([\d,.]+)편$/u, "$1 papers")
    .replace(/([\d,.]+)위$/u, "$1");
}

export function translate<T>(language: Language, value: T, ...args: unknown[]): T {
  if (typeof value === "string") {
    const message = language === "en" ? englishText(value) : value;
    return (args.length ? message.replace(/\{(\d+)\}/g, (_, index: string) => {
      const arg = args[Number(index)];
      return arg == null ? "" : String(translate(language, arg));
    }) : message) as T;
  }
  if (Array.isArray(value)) return value.map(item => translate(language, item)) as T;
  if (value && typeof value === "object" && !isValidElement(value) && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, translate(language, item)])) as T;
  }
  return value;
}

const LocaleContext = createContext<{ lang: Language; tr: Translator }>({ lang: "ko", tr: value => value });
export function useTranslation() { return useContext(LocaleContext); }

export function LocaleProvider({ children }: { children: ReactNode }) {
  const { search } = useLocation();
  const lang: Language = new URLSearchParams(search).get("lang") === "en" ? "en" : "ko";
  const value = useMemo(() => ({ lang, tr: (<T,>(text: T, ...args: unknown[]) => translate(lang, text, ...args)) as Translator }), [lang]);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = lang === "en" ? "University Atlas | Korean University Competitiveness" : "대학의 좌표 | UNIVERSITY ATLAS";
    const description = document.querySelector('meta[name="description"]');
    description?.setAttribute("content", lang === "en" ? "Explore 153 Korean universities with 18 indicators, five domains, transparent models, a weight simulator and six ranking archives. Research beta by databrew." : "대한민국 대학 153곳의 경쟁력을 5개 영역·18개 지표로 살펴보는 ATLAS INDEX 2.0. 가중치 시뮬레이터와 기존 대학평가 6종 아카이브.");
  }, [lang]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function localizedTo(to: To, lang: Language): To {
  const parsed = typeof to === "string" ? parsePath(to) : { ...to };
  const params = new URLSearchParams(parsed.search);
  if (lang === "en") params.set("lang", "en"); else params.delete("lang");
  return { ...parsed, search: params.size ? "?" + params.toString() : "" };
}
export function Link({ to, ...props }: LinkProps) {
  const { lang } = useTranslation();
  return <RouterLink {...props} to={localizedTo(to, lang)} />;
}
export function NavLink({ to, ...props }: NavLinkProps) {
  const { lang } = useTranslation();
  return <RouterNavLink {...props} to={localizedTo(to, lang)} />;
}
export function useNavigate() {
  const navigate = useRouterNavigate();
  const { lang } = useTranslation();
  return (to: To | number, options?: NavigateOptions) => typeof to === "number" ? navigate(to) : navigate(localizedTo(to, lang), options);
}
export function LanguageSwitch() {
  const { lang } = useTranslation();
  const location = useLocation();
  const next = lang === "en" ? "ko" : "en";
  return (
    <RouterLink
      to={localizedTo(location, next)}
      lang={next}
      hrefLang={next}
      aria-label={lang === "en" ? "Switch to Korean" : "Switch to English"}
      className="shrink-0 inline-flex h-8 items-center rounded-md border border-line px-2.5 text-[12px] font-medium text-ink-soft hover:text-ink hover:border-line-strong transition-colors"
    >
      {lang === "en" ? "한국어" : "EN"}
    </RouterLink>
  );
}
