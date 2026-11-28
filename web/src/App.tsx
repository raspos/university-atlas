import { useEffect, useState } from "react";
import { HashRouter, Link, NavLink, Route, Routes, useLocation } from "react-router-dom";
import Home from "./pages/Home";
import Rankings from "./pages/Rankings";
import Universities from "./pages/Universities";
import University from "./pages/University";
import Compare from "./pages/Compare";
import History from "./pages/History";
import Methodology from "./pages/Methodology";
import { useCompare } from "./lib/compare";
import { useData, type Meta } from "./lib/data";

const MENU: [string, string, string][] = [
  ["/rankings", "대학평가", "RANKINGS"],
  ["/universities", "대학 도감", "UNIVERSITIES"],
  ["/compare", "대학 비교", "COMPARE"],
  ["/history", "순위의 역사", "HISTORY"],
  ["/methodology", "평가의 해부", "METHODOLOGY"],
];

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function Header() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const cmp = useCompare();
  useEffect(() => { setOpen(false); }, [pathname]);
  return (
    <header className="border-b border-navy/15 bg-ivory/95 backdrop-blur sticky top-0 z-40">
      <div className="mx-auto max-w-6xl px-4 flex items-center h-14 gap-4">
        <Link to="/" className="flex items-baseline gap-2 shrink-0" aria-label="대학의 좌표 홈">
          <span className="text-[18px] font-bold text-navy">대학의 좌표</span>
          <span className="serif text-[12px] tracking-[0.12em] text-burgundy hidden sm:inline">UNIVERSITY ATLAS</span>
        </Link>
        <nav className="hidden lg:flex ml-auto gap-1" aria-label="주 메뉴">
          {MENU.map(([to, ko]) => (
            <NavLink key={to} to={to} className={({ isActive }) => `whitespace-nowrap px-3 py-1.5 text-[14px] rounded ${isActive ? "text-navy font-bold bg-navy-soft" : "text-ink-soft hover:text-navy"}`}>
              {ko}{to === "/compare" && cmp.ids.length > 0 && <span className="ml-1 num text-[11px] text-burgundy">{cmp.ids.length}</span>}
            </NavLink>
          ))}
        </nav>
        <a href="https://raspos.github.io/databrew/" className="hidden lg:block text-[12px] text-ink-muted hover:text-navy shrink-0">databrew</a>
        <button className="lg:hidden ml-auto h-9 px-3 rounded border border-ivory-line text-[14px]" aria-expanded={open} aria-controls="mnav" onClick={() => setOpen(!open)}>
          메뉴
        </button>
      </div>
      {open && (
        <nav id="mnav" className="lg:hidden border-t border-ivory-line bg-ivory" aria-label="주 메뉴">
          {MENU.map(([to, ko, en]) => (
            <NavLink key={to} to={to} className="flex items-baseline justify-between px-4 py-3 border-b border-ivory-line">
              <span className="text-[16px] text-navy font-medium">{ko}{to === "/compare" && cmp.ids.length > 0 && <span className="ml-1 num text-[12px] text-burgundy">{cmp.ids.length}</span>}</span>
              <span className="serif text-[11px] tracking-[0.12em] text-ink-muted">{en}</span>
            </NavLink>
          ))}
          <a href="https://raspos.github.io/databrew/" className="block px-4 py-3 text-[13px] text-ink-muted">databrew</a>
        </nav>
      )}
    </header>
  );
}

function Footer() {
  const { data: meta } = useData<Meta>("meta.json");
  return (
    <footer className="mt-16 border-t border-navy/15 bg-ivory-dark/50">
      <div className="mx-auto max-w-6xl px-4 py-8 text-[12.5px] text-ink-soft grid gap-4 md:grid-cols-[1fr_auto]">
        <div>
          <p className="font-bold text-navy">대학의 좌표 <span className="serif font-normal text-burgundy tracking-[0.1em] text-[11px]">UNIVERSITY ATLAS</span></p>
          <p className="mt-1">databrew EDUCATION{meta ? ` · 자료 수집 ${meta.collected_at}` : ""}</p>
          <details className="mt-3">
            <summary className="text-ink-muted hover:text-navy">＋ 자료 출처</summary>
            <ul className="mt-2 space-y-1 pl-4 border-l-2 border-ivory-line">
              <li>ARWU·GRAS: ShanghaiRanking Consultancy (<a className="underline" href="https://www.shanghairanking.com/">shanghairanking.com</a>)</li>
              <li>CWUR: Center for World University Rankings (<a className="underline" href="https://cwur.org/">cwur.org</a>)</li>
              <li>CWTS Leiden Ranking Traditional Edition 2026, CC BY 4.0 (<a className="underline" href="https://doi.org/10.5281/zenodo.23597012">doi:10.5281/zenodo.23597012</a>)</li>
              <li>대학알리미 공시데이터 추이, 공공누리 제1유형 (<a className="underline" href="https://www.academyinfo.go.kr/main/main0830/main0830.do">academyinfo.go.kr</a>)</li>
              <li>대학 식별: ROR, CC0 (<a className="underline" href="https://ror.org/">ror.org</a>) · 한국어 이름 일부: Wikidata, CC0</li>
              <li>순위와 점수는 각 평가기관의 발표값이다. 이 서비스는 평가기관 결과를 합치거나 새 순위를 만들지 않는다.</li>
            </ul>
          </details>
        </div>
      </div>
    </footer>
  );
}

export default function App() {
  return (
    <HashRouter>
      <ScrollTop />
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-2">본문 바로가기</a>
      <Header />
      <main id="main" className="mx-auto max-w-6xl px-4">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/rankings" element={<Rankings />} />
          <Route path="/universities" element={<Universities />} />
          <Route path="/u/:id" element={<University />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="/history" element={<History />} />
          <Route path="/methodology" element={<Methodology />} />
          <Route path="*" element={<div className="py-20 text-center"><p className="text-ink-muted">없는 페이지입니다.</p><Link to="/" className="underline text-navy">처음으로</Link></div>} />
        </Routes>
      </main>
      <Footer />
    </HashRouter>
  );
}
