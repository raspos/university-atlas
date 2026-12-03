import { useTranslation, Link, NavLink, LocaleProvider, LanguageSwitch } from "./lib/i18n";
import { useEffect, useState } from "react";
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
import AtlasMethod from "./pages/AtlasMethod";
import { GapPage, MomentumPage, StabilityPage } from "./pages/AtlasMore";
import { useCompare } from "./lib/compare";
import { useData, type Meta } from "./lib/data";
// ATLAS INDEX 가 중심, 기존 평가 아카이브는 참고·검증 자료로 뒤에 둔다
const MENU: [
    string,
    string,
    string
][] = [
    ["/", "경쟁력 순위", "ATLAS RANKING"],
    ["/momentum", "상승 순위", "MOMENTUM"],
    ["/simulator", "나만의 평가", "SIMULATOR"],
    ["/gap", "평가 비교", "GAP"],
    ["/stability", "신뢰도", "STABILITY"],
    ["/method", "평가 방법", "METHOD"],
];
const ARCHIVE: [
    string,
    string,
    string
][] = [
    ["/archive", "아카이브 홈", "ARCHIVE"],
    ["/rankings", "국내외 대학평가", "RANKINGS"],
    ["/universities", "대학 도감", "UNIVERSITIES"],
    ["/compare", "대학 비교", "COMPARE"],
    ["/history", "순위의 역사", "HISTORY"],
    ["/methodology", "평가기관 방법론", "METHODOLOGY"],
];
function ScrollTop() {
    const { pathname } = useLocation();
    useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
    return null;
}
function Header() {
    const { tr } = useTranslation();
    const [open, setOpen] = useState(false);
    const { pathname } = useLocation();
    const cmp = useCompare();
    useEffect(() => { setOpen(false); }, [pathname]);
    const inArchive = ARCHIVE.some(([to]) => pathname.startsWith(to)) || pathname.startsWith("/u/");
    return (<header className="border-b border-navy/15 bg-ivory/95 backdrop-blur sticky top-0 z-40">
      <div className="mx-auto max-w-6xl px-4 flex items-center h-14 gap-2 sm:gap-3">
        <Link to="/" className="flex items-baseline gap-2 shrink-0" aria-label={tr("\uB300\uD559\uC758 \uC88C\uD45C \uD648")}>
          <span className="text-[18px] font-bold text-navy">{tr("\uB300\uD559\uC758 \uC88C\uD45C")}</span>
          <span className="serif text-[12px] tracking-[0.12em] text-burgundy hidden sm:inline brand-translation">UNIVERSITY ATLAS</span>
        </Link>
        {tr(!inArchive && <span className="text-[11px] font-medium text-burgundy border border-burgundy/25 rounded px-1.5 py-0.5">BETA</span>)}
        <nav className="hidden lg:flex ml-auto gap-0.5 items-center" aria-label={tr("\uC8FC \uBA54\uB274")}>
          {tr(MENU.map(([to, ko]) => (<NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => `whitespace-nowrap px-2.5 py-1.5 text-[14px] rounded ${isActive ? "text-navy font-bold bg-navy-soft" : "text-ink-soft hover:text-navy"}`}>{tr(ko)}</NavLink>)))}
          <details className="relative">
            <summary className={`whitespace-nowrap px-2.5 py-1.5 text-[14px] rounded ${inArchive ? "text-navy font-bold bg-navy-soft" : "text-ink-soft hover:text-navy"}`}>{tr("\uC544\uCE74\uC774\uBE0C \u25BE")}</summary>
            <div className="absolute right-0 mt-1 w-48 rounded border border-ivory-line bg-white shadow-lg py-1">
              {tr(ARCHIVE.map(([to, ko]) => (<NavLink key={to} to={to} className="block px-3 py-2 text-[14px] hover:bg-ivory">{tr(ko)}{tr(to === "/compare" && cmp.ids.length > 0 && <span className="ml-1 num text-[11px] text-burgundy">{tr(cmp.ids.length)}</span>)}</NavLink>)))}
            </div>
          </details>
        </nav>
        <a href="https://databrew.co.kr/" className="hidden lg:block text-[12px] text-ink-muted hover:text-navy shrink-0">databrew</a>
        <LanguageSwitch />
        <button className="lg:hidden ml-auto h-9 px-3 rounded border border-ivory-line text-[14px]" aria-expanded={open} aria-controls="mnav" onClick={() => setOpen(!open)}>{tr("\uBA54\uB274")}</button>
      </div>
      {tr(open && (<nav id="mnav" className="lg:hidden border-t border-ivory-line bg-ivory max-h-[80vh] overflow-auto" aria-label={tr("\uC8FC \uBA54\uB274")}>
          {tr(MENU.map(([to, ko, en]) => (<NavLink key={to} to={to} end={to === "/"} className="flex items-baseline justify-between px-4 py-3 border-b border-ivory-line">
              <span className="text-[16px] text-navy font-medium">{tr(ko)}</span>
              <span className="serif text-[11px] tracking-[0.12em] text-ink-muted">{tr(en)}</span>
            </NavLink>)))}
          <p className="px-4 pt-3 pb-1 text-[11px] tracking-[0.12em] text-ink-muted">{tr("\uC544\uCE74\uC774\uBE0C")}</p>
          {tr(ARCHIVE.map(([to, ko, en]) => (<NavLink key={to} to={to} className="flex items-baseline justify-between px-4 py-2.5 border-b border-ivory-line">
              <span className="text-[15px] text-ink">{tr(ko)}{tr(to === "/compare" && cmp.ids.length > 0 && <span className="ml-1 num text-[12px] text-burgundy">{tr(cmp.ids.length)}</span>)}</span>
              <span className="serif text-[10px] tracking-[0.12em] text-ink-muted">{tr(en)}</span>
            </NavLink>)))}
          <a href="https://databrew.co.kr/" className="block px-4 py-3 text-[13px] text-ink-muted">databrew</a>
        </nav>))}
    </header>);
}
function Footer() {
    const { tr } = useTranslation();
    const { data: meta } = useData<Meta>("meta.json");
    return (<footer className="mt-16 border-t border-navy/15 bg-ivory-dark/50">
      <div className="mx-auto max-w-6xl px-4 py-8 text-[12.5px] text-ink-soft grid gap-4 md:grid-cols-[1fr_auto]">
        <div>
          <p className="font-bold text-navy">{tr("\uB300\uD559\uC758 \uC88C\uD45C ")}<span className="brand-translation serif font-normal text-burgundy tracking-[0.1em] text-[11px]">UNIVERSITY ATLAS</span></p>
          <p className="mt-1">databrew EDUCATION{tr(meta ? tr(" \u00B7 \uC790\uB8CC \uC218\uC9D1 {0}", meta.collected_at) : "")}</p>
          <details className="mt-3">
            <summary className="text-ink-muted hover:text-navy">{tr("\uFF0B \uC790\uB8CC \uCD9C\uCC98")}</summary>
            <ul className="mt-2 space-y-1 pl-4 border-l-2 border-ivory-line">
              <li>{tr("ATLAS INDEX: DataBrew\uAC00 \uACF5\uAC1C \uB370\uC774\uD130\uB97C \uBC14\uD0D5\uC73C\uB85C \uC0B0\uCD9C\uD55C \uC790\uCCB4 \uD3C9\uAC00\uC785\uB2C8\uB2E4. \uC801\uC6A9 \uC9C0\uD45C\uC640 \uCD9C\uCC98\uB294 \uD3C9\uAC00 \uBC29\uBC95\uC5D0\uC11C \uACF5\uAC1C\uD569\uB2C8\uB2E4. \uAE30\uC874 \uD3C9\uAC00\uAE30\uAD00\uC758 \uC21C\uC704\uB294 \uC810\uC218 \uACC4\uC0B0\uC5D0 \uC4F0\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4.")}</li>
              <li>ARWU·GRAS: ShanghaiRanking Consultancy (<a className="underline" href="https://www.shanghairanking.com/">shanghairanking.com</a>) · THE (<a className="underline" href="https://www.timeshighereducation.com/">timeshighereducation.com</a>) · CWUR (<a className="underline" href="https://cwur.org/">cwur.org</a>)</li>
              <li>{tr("\uC911\uC559\uC77C\uBCF4 \uB300\uD559\uD3C9\uAC00 \u00B7 INUE\u00B7\uD55C\uACBD \uB300\uD559\uD3C9\uAC00(\uAE30\uC0AC \uACF5\uAC1C \uD45C)")}</li>
              <li>CWTS Leiden Ranking Traditional Edition 2026, CC BY 4.0 (<a className="underline" href="https://doi.org/10.5281/zenodo.23597012">doi:10.5281/zenodo.23597012</a>)</li>
              <li>{tr("\uB300\uD559\uC54C\uB9AC\uBBF8 \uACF5\uC2DC\uB370\uC774\uD130 \uCD94\uC774, \uACF5\uACF5\uB204\uB9AC \uC81C1\uC720\uD615 (")}<a className="underline" href="https://www.academyinfo.go.kr/main/main0830/main0830.do">academyinfo.go.kr</a>) · OpenAlex, CC0 (<a className="underline" href="https://openalex.org/">openalex.org</a>)</li>
              <li>{tr("\uB300\uD559 \uC2DD\uBCC4: ROR, CC0 (")}<a className="underline" href="https://ror.org/">ror.org</a>{tr(") \u00B7 \uD55C\uAD6D\uC5B4 \uC774\uB984 \uC77C\uBD80: Wikidata, CC0")}</li>
            </ul>
          </details>
        </div>
      </div>
    </footer>);
}
function Layout() {
    const { tr } = useTranslation();
    return (<>
      <ScrollTop />
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-2">{tr("\uBCF8\uBB38 \uBC14\uB85C\uAC00\uAE30")}</a>
      <Header />
      <main id="main" className="mx-auto max-w-6xl px-4">
        <Routes>
          <Route path="/" element={<AtlasHome />}/>
          <Route path="/momentum" element={<MomentumPage />}/>
          <Route path="/simulator" element={<Simulator />}/>
          <Route path="/gap" element={<GapPage />}/>
          <Route path="/stability" element={<StabilityPage />}/>
          <Route path="/method" element={<AtlasMethod />}/>
          <Route path="/archive" element={<Home />}/>
          <Route path="/rankings" element={<Rankings />}/>
          <Route path="/universities" element={<Universities />}/>
          <Route path="/u/:id" element={<University />}/>
          <Route path="/compare" element={<Compare />}/>
          <Route path="/history" element={<History />}/>
          <Route path="/methodology" element={<Methodology />}/>
          <Route path="*" element={<div className="py-20 text-center"><p className="text-ink-muted">{tr("\uC5C6\uB294 \uD398\uC774\uC9C0\uC785\uB2C8\uB2E4.")}</p><Link to="/" className="underline text-navy">{tr("\uCC98\uC74C\uC73C\uB85C")}</Link></div>}/>
        </Routes>
      </main>
      <Footer />
    </>);
}
export default function App() { return <HashRouter><LocaleProvider><Layout /></LocaleProvider></HashRouter>; }
