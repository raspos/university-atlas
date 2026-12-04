import { useTranslation, Link, NavLink, LocaleProvider, LanguageSwitch } from "./lib/i18n";
import { useEffect, useRef, useState } from "react";
import { HashRouter, Route, Routes, useLocation } from "react-router-dom";
import Home from "./pages/Home";
import Rankings from "./pages/Rankings";
import Universities from "./pages/Universities";
import University from "./pages/University";
import Compare from "./pages/Compare";
import History from "./pages/History";
import Methodology from "./pages/Methodology";
import AtlasHome from "./pages/AtlasHome";
import Simulator from "./pages/Simulator";
import AtlasBeta from "./pages/AtlasBeta";
import Momentum21 from "./pages/Momentum21";
import AtlasMethod from "./pages/AtlasMethod";
import { GapPage, StabilityPage } from "./pages/AtlasMore";
import { useCompare } from "./lib/compare";
import { useData, type Meta } from "./lib/data";

const MENU: readonly (readonly [string, string])[] = [
  ["/", "경쟁력 순위"],
  ["/momentum", "상승 순위"],
  ["/simulator", "나만의 평가"],
  ["/gap", "평가 비교"],
  ["/stability", "신뢰도"],
  ["/method", "평가 방법"],
];

const ARCHIVE: readonly (readonly [string, string])[] = [
  ["/archive", "아카이브 홈"],
  ["/rankings", "국내외 대학평가"],
  ["/universities", "대학 도감"],
  ["/compare", "대학 비교"],
  ["/history", "순위의 역사"],
  ["/methodology", "평가기관 방법론"],
];

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function BrandMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
      <rect width="32" height="32" rx="7" fill="#0F172A" />
      <path d="M7 23.5h18" stroke="#64748B" strokeWidth="2" strokeLinecap="round" />
      <path d="M10.5 23.5V14m5.5 9.5V9m5.5 14.5V17" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="16" cy="8.5" r="2.2" fill="#2563EB" />
    </svg>
  );
}

function Header() {
  const { tr } = useTranslation();
  const [open, setOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const { pathname } = useLocation();
  const cmp = useCompare();
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOpen(false);
    setArchiveOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!archiveOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setArchiveOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setArchiveOpen(false);
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [archiveOpen]);

  const inArchive = ARCHIVE.some(([to]) => pathname.startsWith(to)) || pathname.startsWith("/u/");

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur-md">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 flex items-center h-14 gap-3">
        <Link to="/" className="flex items-center gap-2 shrink-0" aria-label={tr("대학의 좌표 홈")}>
          <BrandMark />
          <span className="text-[15px] font-semibold tracking-[-0.02em] text-ink">{tr("대학의 좌표")}</span>
        </Link>

        <nav className="hidden lg:flex ml-4 gap-0.5 items-center" aria-label={tr("주 메뉴")}>
          {MENU.map(([to, ko]) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                `whitespace-nowrap px-2.5 py-1.5 text-[13.5px] rounded-md transition-colors ${
                  isActive
                    ? "bg-muted text-ink font-medium"
                    : "text-ink-soft hover:text-ink hover:bg-subtle"
                }`
              }
            >
              {tr(ko)}
            </NavLink>
          ))}

          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              aria-expanded={archiveOpen}
              aria-haspopup="menu"
              onClick={() => setArchiveOpen((v) => !v)}
              className={`inline-flex items-center gap-1 whitespace-nowrap px-2.5 py-1.5 text-[13.5px] rounded-md transition-colors ${
                inArchive
                  ? "bg-muted text-ink font-medium"
                  : "text-ink-soft hover:text-ink hover:bg-subtle"
              }`}
            >
              <span>{tr("아카이브")}</span>
              {cmp.ids.length > 0 && (
                <span className="num inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent-soft px-1 text-[10.5px] font-medium text-accent">
                  {cmp.ids.length}
                </span>
              )}
              <svg
                width="12"
                height="12"
                viewBox="0 0 12 12"
                fill="none"
                aria-hidden="true"
                className={`transition-transform duration-150 ${archiveOpen ? "rotate-180" : ""}`}
              >
                <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            {archiveOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-1.5 w-48 rounded-lg border border-line bg-white py-1 shadow-[var(--shadow-popover)]"
              >
                {ARCHIVE.map(([to, ko]) => (
                  <NavLink
                    key={to}
                    to={to}
                    role="menuitem"
                    onClick={() => setArchiveOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between px-3 py-1.5 text-[13px] transition-colors ${
                        isActive ? "bg-subtle font-medium text-ink" : "text-ink-soft hover:bg-subtle hover:text-ink"
                      }`
                    }
                  >
                    <span>{tr(ko)}</span>
                    {to === "/compare" && cmp.ids.length > 0 && (
                      <span className="num text-[11px] font-medium text-accent">{cmp.ids.length}</span>
                    )}
                  </NavLink>
                ))}
              </div>
            )}
          </div>
        </nav>

        <div className="ml-auto flex items-center gap-2 shrink-0">
          <a
            href="https://databrew.co.kr/"
            className="hidden lg:inline-block px-2 py-1 text-[12px] text-ink-muted hover:text-ink transition-colors"
          >
            databrew
          </a>
          <LanguageSwitch />
          <button
            type="button"
            className="lg:hidden inline-flex h-8 px-2.5 items-center gap-1 rounded-md border border-line text-[12.5px] font-medium text-ink-soft hover:text-ink"
            aria-expanded={open}
            aria-controls="mnav"
            onClick={() => setOpen((v) => !v)}
          >
            <span>{tr(open ? "닫기" : "메뉴")}</span>
          </button>
        </div>
      </div>

      {open && (
        <nav
          id="mnav"
          className="lg:hidden border-t border-line bg-white max-h-[80vh] overflow-auto px-4 py-2"
          aria-label={tr("주 메뉴")}
        >
          <div className="space-y-0.5">
            {MENU.map(([to, ko]) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                className={({ isActive }) =>
                  `block rounded-md px-3 py-2 text-[14px] ${
                    isActive ? "bg-muted font-medium text-ink" : "text-ink-soft hover:bg-subtle"
                  }`
                }
              >
                {tr(ko)}
              </NavLink>
            ))}
          </div>
          <p className="mt-3 mb-1 px-3 text-[11px] font-medium text-ink-faint">{tr("아카이브")}</p>
          <div className="space-y-0.5">
            {ARCHIVE.map(([to, ko]) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-md px-3 py-2 text-[13.5px] ${
                    isActive ? "bg-muted font-medium text-ink" : "text-ink-soft hover:bg-subtle"
                  }`
                }
              >
                <span>{tr(ko)}</span>
                {to === "/compare" && cmp.ids.length > 0 && (
                  <span className="num text-[11.5px] font-medium text-accent">{cmp.ids.length}</span>
                )}
              </NavLink>
            ))}
          </div>
          <div className="mt-2 pt-2 border-t border-line px-3 pb-1">
            <a href="https://databrew.co.kr/" className="text-[12.5px] text-ink-muted hover:text-ink">
              databrew
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}

function Footer() {
  const { tr } = useTranslation();
  const { data: meta } = useData<Meta>("meta.json");
  return (
    <footer className="mt-12 border-t border-line bg-subtle/60">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-6 text-[12px] text-ink-muted">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-semibold text-ink">{tr("대학의 좌표")}</span>
            <span>·</span>
            <a href="https://databrew.co.kr/" className="hover:text-ink transition-colors">
              databrew EDUCATION
            </a>
            {meta && (
              <>
                <span>·</span>
                <span className="num">{tr("자료 수집 {0}", meta.collected_at)}</span>
              </>
            )}
            <span>·</span>
            <span>{tr("연구용 모형")}</span>
          </div>
          <Link to="/method" className="text-ink-soft hover:text-ink underline">
            {tr("평가 방법")}
          </Link>
        </div>

        <details className="group mt-3">
          <summary className="inline-flex items-center gap-1.5 text-ink-muted hover:text-ink transition-colors select-none">
            <svg
              width="11"
              height="11"
              viewBox="0 0 12 12"
              fill="none"
              aria-hidden="true"
              className="transition-transform duration-150 group-open:rotate-90"
            >
              <path d="M4.5 2.5L8 6L4.5 9.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>{tr("자료 출처")}</span>
          </summary>
          <ul className="mt-2 space-y-1 pl-3.5 border-l border-line leading-relaxed text-ink-soft">
            <li>
              {tr(
                "ATLAS INDEX: databrew가 공개 데이터를 바탕으로 산출한 자체 평가입니다. 적용 지표와 출처는 평가 방법에서 공개합니다. 기존 평가기관의 순위는 점수 계산에 쓰지 않았습니다.",
              )}
            </li>
            <li>
              ARWU·GRAS: ShanghaiRanking Consultancy (
              <a className="underline" href="https://www.shanghairanking.com/">
                shanghairanking.com
              </a>
              ) · THE (
              <a className="underline" href="https://www.timeshighereducation.com/">
                timeshighereducation.com
              </a>
              ) · CWUR (
              <a className="underline" href="https://cwur.org/">
                cwur.org
              </a>
              )
            </li>
            <li>{tr("중앙일보 대학평가 · INUE·한경 대학평가(기사 공개 표)")}</li>
            <li>
              CWTS Leiden Ranking Traditional Edition 2026, CC BY 4.0 (
              <a className="underline" href="https://doi.org/10.5281/zenodo.23597012">
                doi:10.5281/zenodo.23597012
              </a>
              )
            </li>
            <li>
              {tr("대학알리미 공시데이터 추이, 공공누리 제1유형 (")}
              <a className="underline" href="https://www.academyinfo.go.kr/main/main0830/main0830.do">
                academyinfo.go.kr
              </a>
              ) · OpenAlex, CC0 (
              <a className="underline" href="https://openalex.org/">
                openalex.org
              </a>
              )
            </li>
            <li>
              {tr("대학 식별: ROR, CC0 (")}
              <a className="underline" href="https://ror.org/">
                ror.org
              </a>
              {tr(") · 한국어 이름 일부: Wikidata, CC0")}
            </li>
          </ul>
        </details>
      </div>
    </footer>
  );
}

function Layout() {
  const { tr } = useTranslation();
  return (
    <div className="min-h-screen flex flex-col overflow-x-clip bg-canvas text-ink">
      <ScrollTop />
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-2">
        {tr("본문 바로가기")}
      </a>
      <Header />
      <main id="main" className="flex-1 min-w-0 w-full mx-auto max-w-[1200px] px-4 sm:px-6">
        <Routes>
          <Route path="/" element={<AtlasHome />} />
          <Route path="/momentum" element={<Momentum21 />} />
          <Route path="/simulator" element={<Simulator />} />
          <Route path="/gap" element={<GapPage />} />
          <Route path="/stability" element={<StabilityPage />} />
          <Route path="/method/beta" element={<AtlasBeta />} />
          <Route path="/method" element={<AtlasMethod />} />
          <Route path="/archive" element={<Home />} />
          <Route path="/rankings" element={<Rankings />} />
          <Route path="/universities" element={<Universities />} />
          <Route path="/u/:id" element={<University />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="/history" element={<History />} />
          <Route path="/methodology" element={<Methodology />} />
          <Route
            path="*"
            element={
              <div className="py-20 text-center">
                <p className="text-ink-muted text-[14px]">{tr("없는 페이지입니다.")}</p>
                <Link to="/" className="mt-2 inline-block text-[13px] underline text-ink">
                  {tr("처음으로")}
                </Link>
              </div>
            }
          />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <LocaleProvider>
        <Layout />
      </LocaleProvider>
    </HashRouter>
  );
}
