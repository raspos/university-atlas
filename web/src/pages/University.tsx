import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import KrChart from "../components/KrChart";
import AtlasDNA from "../components/AtlasDNA";
import RankChart, { type RankSeries } from "../components/RankChart";
import { CompareButton, Empty, Loading, Notes, Section, Tabs } from "../components/ui";
import { useData, type Meta, type RankItem, type Univ } from "../lib/data";
import { countryName, fmtInt, fmtPct } from "../lib/format";
import { AG_COLOR, INTL_AGS, KR_AGS, AGENCY_FULL, AGENCY_SOURCE_URL, FIELD_KO, GRAS_CAT_KO, KR_DEFAULT, KR_METRIC } from "../lib/labels";


export function agencyBreaks(meta: Meta, ags: string[]) {
  return ags.flatMap((ag) => meta.methodology[ag]?.changes.filter((c) => c.break).map((c) => ({ ed: c.edition, label: `${AGENCY_LABEL_SHORT[ag]} 방법 변경` })) ?? []);
}
const AGENCY_LABEL_SHORT: Record<string, string> = { arwu: "ARWU", cwur: "CWUR", the: "THE", joongang: "중앙", hankyung: "한경" };

function Latest({ label, item, sub, href, had }: { label: string; item?: RankItem; sub?: string; href?: string; had?: number }) {
  return (
    <div className="border-t-2 border-navy pt-2">
      <p className="text-[12px] text-ink-muted">{label}</p>
      {item ? (
        <>
          <p className="num text-[26px] font-bold text-navy leading-tight">{item.r}<span className="text-[14px] font-normal">위</span></p>
          <p className="text-[12px] text-ink-soft">{item.ed}년판{sub ? ` · ${sub}` : ""}{href && <> · <a className="underline" href={href}>원문</a></>}</p>
        </>
      ) : <p className="text-[14px] text-ink-muted py-2">{had ? `최신 판 순위권 밖 (마지막 수록 ${had}년판)` : "수록 기록 없음"}</p>}
    </div>
  );
}

export default function University() {
  const { id } = useParams();
  const { data: u, loading, error } = useData<Univ>(id ? `univ/${id}.json` : null);
  const { data: meta } = useData<Meta>("meta.json");
  const [view, setView] = useState<"chart" | "table">("chart");
  const [gTab, setGTab] = useState<"gras" | "leiden">("gras");

  const series = useMemo<RankSeries[]>(() => {
    if (!u) return [];
    return INTL_AGS.filter((ag) => u.rankings[ag]?.length).map((ag) => ({
      key: ag, label: AGENCY_FULL[ag], color: AG_COLOR[ag], points: u.rankings[ag].map((p) => ({ ed: p.ed, lo: p.lo, hi: p.hi, r: p.r })),
    }));
  }, [u]);

  const gras = useMemo(() => {
    if (!u?.rankings.arwu_gras || !meta) return null;
    const bySub: Record<string, RankItem[]> = {};
    for (const g of u.rankings.arwu_gras) (bySub[g.sub!] ??= []).push(g);
    const eds = [...new Set(u.rankings.arwu_gras.map((g) => g.ed))].sort();
    const subs = Object.keys(bySub).sort((a, b) => {
      const la = bySub[a].find((x) => x.ed === eds.at(-1))?.lo ?? 9999, lb = bySub[b].find((x) => x.ed === eds.at(-1))?.lo ?? 9999;
      return la - lb;
    });
    return { bySub, eds, subs };
  }, [u, meta]);

  if (loading) return <Loading />;
  if (error || !u || !meta) return <Empty>대학을 찾지 못했습니다. <Link className="underline" to="/universities">대학 도감</Link></Empty>;
  const p = u.profile;
  const latest = (ag: string) => u.rankings[ag]?.at(-1);
  const latestEd = (ag: string) => meta.agency_editions[ag]?.at(-1);
  const lat = (ag: string) => { const l = latest(ag); return l && l.ed === latestEd(ag) ? l : undefined; };
  const lAll = u.leiden["All sciences|frac"];
  const lPeriods = lAll ? Object.keys(lAll) : [];
  const kr = u.kr ?? {};
  const krKeys = KR_DEFAULT.filter((k) => kr[k] && Object.keys(kr[k]).length);
  const krYears = meta.kr_years;

  // 타임라인(검증 가능한 항목만)
  const timeline: { y: number; t: string; src: string }[] = [];
  if (p.founded) timeline.push({ y: p.founded, t: "설립", src: "ROR" });
  if (p.kr?.names) {
    const ys = Object.keys(p.kr.names).sort();
    timeline.push({ y: Number(ys[0]), t: `대학알리미 공시 시작 · ${p.kr.names[ys[0]]}`, src: "대학알리미" });
    for (let i = 1; i < ys.length; i++) {
      if (p.kr.names[ys[i]] !== p.kr.names[ys[i - 1]]) timeline.push({ y: Number(ys[i]), t: `공시 교명 변경: ${p.kr.names[ys[i - 1]]} → ${p.kr.names[ys[i]]}`, src: "대학알리미" });
    }
  }
  const firsts = [...INTL_AGS, ...KR_AGS].map((ag) => ({ ag, f: u.rankings[ag]?.[0] })).filter((x) => x.f);
  for (const { ag, f } of firsts) timeline.push({ y: f!.ed, t: `${AGENCY_FULL[ag]} 첫 수록 (${f!.r}위)`, src: AGENCY_FULL[ag] });
  for (const ag of [...INTL_AGS, ...KR_AGS]) {
    const best = [...(u.rankings[ag] ?? [])].filter((x) => x.lo && x.hi === x.lo).sort((a, b) => a.lo! - b.lo! || a.ed - b.ed)[0];
    if (best) timeline.push({ y: best.ed, t: `${AGENCY_FULL[ag]} 최고 순위 ${best.r}위`, src: AGENCY_FULL[ag] });
  }
  for (const r of p.rel ?? []) if (r.type === "predecessor" || r.type === "successor") timeline.push({ y: 0, t: `${r.type === "predecessor" ? "전신" : "후신"}: ${r.label}`, src: "ROR" });
  timeline.sort((a, b) => (a.y || 9999) - (b.y || 9999));

  return (
    <div>
      <header className="pt-8 pb-6 border-b border-ivory-line">
        <p className="text-[12px] text-ink-muted">{countryName(meta, p.country)}{p.city ? ` · ${p.city}` : ""}{p.kr?.region && p.country === "KR" ? ` · ${p.kr.region}` : ""}</p>
        <h1 className="mt-1 text-[28px] md:text-[36px] font-bold text-navy leading-tight">{p.ko ?? p.en}</h1>
        {p.ko && p.en && <p className="serif text-[16px] text-ink-soft">{p.en}</p>}
        <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-[13px]">
          {p.founded && <div><dt className="inline text-ink-muted">설립 </dt><dd className="inline num">{p.founded}년</dd></div>}
          {p.kr && <div><dt className="inline text-ink-muted">유형 </dt><dd className="inline">{[p.kr.estab, p.kr.kind, p.kr.campus !== "본교" ? p.kr.campus : null].filter(Boolean).join(" · ")}</dd></div>}
          {p.kr?.status && p.kr.status !== "기존" && <div><dt className="inline text-ink-muted">상태 </dt><dd className="inline text-burgundy">{p.kr.status}</dd></div>}
          {p.website && <div><a className="underline text-navy" href={p.website} rel="noopener">공식 홈페이지</a></div>}
        </dl>
        <div className="mt-4 flex gap-2">
          <CompareButton id={p.id} />
          <button className="h-9 px-3 rounded border border-ivory-line text-[13px] text-navy" onClick={() => navigator.clipboard?.writeText(location.href)}>링크 복사</button>
        </div>
      </header>

      {p.country === "KR" && <AtlasDNA eid={p.id} />}

      <Section title="기존 대학평가 결과">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          {[...INTL_AGS, ...(p.country === "KR" ? KR_AGS : [])].filter((ag) => meta.agency_editions[ag]?.length).map((ag) => (
            <Latest key={ag} label={AGENCY_FULL[ag]} item={lat(ag)} had={latest(ag)?.ed} href={AGENCY_SOURCE_URL[ag](latestEd(ag)!)} />
          ))}
          <div className="border-t-2 border-navy pt-2">
            <p className="text-[12px] text-ink-muted">ARWU 학문별 {gras ? `${gras.eds.at(-1)}년판` : ""}</p>
            {gras ? <>
              <p className="num text-[26px] font-bold text-navy leading-tight">{gras.subs.filter((s) => gras.bySub[s].some((x) => x.ed === gras.eds.at(-1))).length}<span className="text-[14px] font-normal">개 학문</span></p>
              <p className="text-[12px] text-ink-soft">순위에 든 학문 수</p>
            </> : <p className="text-[14px] text-ink-muted py-2">순위에 든 학문 없음</p>}
          </div>
          <div className="border-t-2 border-navy pt-2">
            <p className="text-[12px] text-ink-muted">라이덴 랭킹 2026</p>
            {lAll ? <>
              <p className="num text-[26px] font-bold text-navy leading-tight">{fmtPct(lAll[lPeriods.at(-1)!].PPt10)}</p>
              <p className="text-[12px] text-ink-soft">피인용 상위 10% 논문 비율 · {lPeriods.at(-1)}</p>
            </> : <p className="text-[14px] text-ink-muted py-2">수록 안 됨</p>}
          </div>
        </div>
        <Notes><p>평가기관 결과는 기관마다 따로 적고, 서로 합치지 않는다. '수록 기록 없음'은 이 서비스가 그 평가에서 이 대학을 찾지 못했다는 뜻이다. 대학 식별이 확정되지 않아 다른 이름으로 따로 실렸을 수도 있다.</p></Notes>
      </Section>

      {series.length > 0 && (
        <Section title="순위의 역사" right={<Tabs value={view} onChange={setView} items={[["chart", "그래프"], ["table", "표"]]} />}>
          {view === "chart" ? (
            <>
              <RankChart title={`${p.ko ?? p.en} 순위 이력`} series={series} breaks={agencyBreaks(meta, series.map((s) => s.key))} xMin={2003} xMax={meta.years.max} />
              <div className="mt-2 flex flex-wrap gap-4 text-[12px] text-ink-soft">
                {series.map((s) => <span key={s.key} className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: s.color }} />{s.label}</span>)}
                <span className="inline-flex items-center gap-1.5"><span className="h-3 w-1.5 rounded bg-ink-muted/50" />구간으로 발표된 순위</span>
              </div>
            </>
          ) : (
            <div className="scroll-x"><table className="data">
              <thead><tr><th>판</th>{series.map((s) => <th key={s.key} className="text-right">{s.label}</th>)}</tr></thead>
              <tbody>{[...new Set(series.flatMap((s) => s.points.map((x) => x.ed)))].sort((a, b) => b - a).map((ed) => (
                <tr key={ed}><td className="num">{ed}</td>{series.map((s) => <td key={s.key} className="num text-right">{s.points.find((x) => x.ed === ed)?.r ?? "–"}</td>)}</tr>
              ))}</tbody>
            </table></div>
          )}
          <Notes>
            <p>세로축은 로그 눈금이고 위로 갈수록 순위가 높다. 구간으로 발표된 순위(예: 101-150)는 범위 막대로 그렸다.</p>
            <p>앞뒤 판 모두 개별 순위일 때만 선으로 잇는다. 빠진 판과 순위권 밖은 잇지 않는다. 점선 세로줄은 평가 방법이 바뀐 판이다.</p>
          </Notes>
        </Section>
      )}

      {(gras || Object.keys(u.leiden).length > 1) && (
        <Section title="학문별 경쟁력" right={<Tabs value={gTab} onChange={setGTab} items={[["gras", "ARWU 학문별"], ["leiden", "라이덴 분야별"]]} />}>
          {gTab === "gras" && gras ? (
            <div className="scroll-x">
              <table className="data min-w-[560px]">
                <thead><tr><th>학문</th>{gras.eds.map((e) => <th key={e} className="text-center num">{String(e).slice(2)}</th>)}</tr></thead>
                <tbody>
                  {gras.subs.map((s) => (
                    <tr key={s}>
                      <td className="whitespace-nowrap"><span className="text-[11px] text-ink-muted mr-1">{GRAS_CAT_KO[meta.gras_subjects[s]?.cat] ?? ""}</span>{meta.gras_subjects[s]?.en}</td>
                      {gras.eds.map((e) => {
                        const x = gras.bySub[s].find((g) => g.ed === e);
                        const lo = x?.lo ?? null;
                        const bg = lo == null ? "transparent" : lo <= 10 ? "#1B2A4A" : lo <= 50 ? "#33456B" : lo <= 100 ? "#5D739E" : lo <= 200 ? "#8B9BBB" : lo <= 300 ? "#B9C3D7" : "#E3E7EF";
                        return <td key={e} className="text-center num text-[12px] p-0.5"><span className="block rounded py-1" style={{ background: bg, color: lo != null && lo <= 100 ? "#fff" : "var(--ink)" }} title={x ? `${e}년판 ${x.r}위` : `${e}년판 순위 없음`}>{x?.r ?? ""}</span></td>;
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
              {lat("arwu") && <p className="mt-2 text-[12px] text-ink-soft">참고: 같은 해 ARWU 종합 {lat("arwu")!.r}위</p>}
            </div>
          ) : gTab === "leiden" ? (
            <div className="scroll-x">
              <table className="data">
                <thead><tr><th>분야({lPeriods.at(-1)})</th><th className="text-right">논문 수</th><th className="text-right">상위 10% 논문 수</th><th className="text-right">상위 10% 비율</th><th className="text-right">95% 안정 구간</th></tr></thead>
                <tbody>{meta.leiden.fields.map((f) => {
                  const s = u.leiden[`${f}|frac`]; const v = s?.[lPeriods.at(-1) ?? ""];
                  return v ? <tr key={f}><td>{FIELD_KO[f]}</td><td className="num text-right">{fmtInt(v.P)}</td><td className="num text-right">{fmtInt(v.Pt10)}</td><td className="num text-right font-medium">{fmtPct(v.PPt10)}</td><td className="num text-right text-ink-muted">{fmtPct(v.PPt10lb)}–{fmtPct(v.PPt10ub)}</td></tr> : null;
                })}</tbody>
              </table>
            </div>
          ) : <Empty>ARWU 학문별 순위에 든 학문이 없다.</Empty>}
          <Notes>
            <p>ARWU 학문별 순위(GRAS)와 라이덴 분야는 분류가 다르다. 서로 합치지 않는다.</p>
            <p>라이덴 값은 분수 계산. 안정 구간이 넓으면 대학 간 차이를 크게 읽지 않는 것이 좋다.</p>
          </Notes>
        </Section>
      )}

      {krKeys.length > 0 && (
        <Section title="교육·연구·재정 (대학알리미)" sub="4년제 대학 공시. 연도는 공시연도">
          <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {krKeys.map((k) => (
              <KrChart key={k} metric={k} years={krYears} breaks={meta.kr_breaks[k] ?? []}
                lines={[{ key: k, label: p.ko ?? "", color: "var(--navy)", values: kr[k] }]} />
            ))}
          </div>
          <Notes>
            <p>금액은 원 단위로 맞췄다(2019·2020년 이전 파일의 천원 단위를 원으로 환산). 분모가 0인 비율과 공시되지 않은 해는 비워 둔다.</p>
            <p>점선은 대학알리미가 지표 산정 방식을 바꾼 해다. 그 앞뒤를 바로 비교하지 않는다.</p>
            <p>출처: <a className="underline" href="https://www.academyinfo.go.kr/main/main0830/main0830.do">대학알리미 공시데이터 추이</a> (공공누리 제1유형). 학교코드 {p.kr?.codes.join(", ")}</p>
            {Object.keys(KR_METRIC).filter((k) => kr[k] && !krKeys.includes(k)).length > 0 && <p>그 밖의 지표: {Object.keys(KR_METRIC).filter((k) => kr[k] && !krKeys.includes(k)).map((k) => KR_METRIC[k].ko).join(", ")}</p>}
          </Notes>
        </Section>
      )}

      {timeline.length > 0 && (
        <Section title="대학의 역사">
          <ol className="relative border-l-2 border-ivory-line ml-2">
            {timeline.map((t, i) => (
              <li key={i} className="ml-4 pb-3">
                <span className="absolute -left-[5px] mt-1.5 h-2 w-2 rounded-full bg-gold" />
                <span className="num text-[13px] font-bold text-navy mr-2">{t.y || ""}</span>
                <span className="text-[14px]">{t.t}</span>
                <span className="ml-2 text-[11px] text-ink-muted">{t.src}</span>
              </li>
            ))}
          </ol>
        </Section>
      )}

      <Notes label="식별 정보">
        {p.ror && <p>ROR: <a className="underline" href={`https://ror.org/${p.ror}`}>{p.ror}</a></p>}
        {p.wikidata && <p>Wikidata: <a className="underline" href={`https://www.wikidata.org/wiki/${p.wikidata}`}>{p.wikidata}</a></p>}
        {p.kowiki && <p>한국어 위키백과: <a className="underline" href={`https://ko.wikipedia.org/wiki/${encodeURIComponent(p.kowiki)}`}>{p.kowiki}</a></p>}
        {Object.entries(p.src_names).map(([s, n]) => <p key={s}>{({ arwu: "ARWU", cwur: "CWUR", leiden: "라이덴", academyinfo: "대학알리미" } as Record<string, string>)[s]} 표기: {n.join(" / ")}</p>)}
        {p.unlinked && <p>공통 식별자(ROR)와 연결되지 않은 기관이다. 다른 평가의 같은 대학과 합쳐지지 않았을 수 있다.</p>}
      </Notes>
    </div>
  );
}
