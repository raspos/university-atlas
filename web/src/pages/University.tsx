import { useTranslation, type Translator, Link } from "../lib/i18n";
import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import KrChart from "../components/KrChart";
import AtlasDNA from "../components/AtlasDNA";
import RankChart, { type RankSeries } from "../components/RankChart";
import { CompareButton, Empty, Loading, Notes, SearchInput, Section, Segmented } from "../components/ui";
import { useData, type Meta, type RankItem, type Univ } from "../lib/data";
import { countryName, fmtInt, fmtPct } from "../lib/format";
import { AG_COLOR, INTL_AGS, KR_AGS, AGENCY_FULL, AGENCY_SOURCE_URL, FIELD_KO, GRAS_CAT_KO, KR_DEFAULT, KR_METRIC } from "../lib/labels";
import { MAP_RAMP } from "../lib/tokens";

export function agencyBreaks(meta: Meta, ags: string[], tr: Translator) {
  return ags.flatMap(
    (ag) =>
      meta.methodology[ag]?.changes
        .filter((c) => c.break)
        .map((c) => ({ ed: c.edition, label: tr("{0} 방법 변경", AGENCY_LABEL_SHORT[ag]) })) ?? [],
  );
}

const AGENCY_LABEL_SHORT: Record<string, string> = {
  arwu: "ARWU",
  cwur: "CWUR",
  the: "THE",
  joongang: "중앙",
  hankyung: "한경",
};

function Latest({
  label,
  item,
  sub,
  href,
  had,
}: {
  label: string;
  item?: RankItem;
  sub?: string;
  href?: string;
  had?: number;
}) {
  const { tr } = useTranslation();
  return (
    <div className="border-t-2 border-ink pt-2.5">
      <p className="text-[11.5px] font-medium text-ink-muted truncate">{tr(label)}</p>
      {item ? (
        <>
          <p className="num text-[24px] font-semibold tracking-[-0.02em] text-ink leading-tight mt-0.5">
            {item.r}
            <span className="text-[13px] font-normal text-ink-muted ml-0.5">{tr("위")}</span>
          </p>
          <p className="text-[11.5px] text-ink-soft mt-0.5">
            <span className="num">{tr("{0}년판", item.ed)}</span>
            {sub && <span> · {tr(sub)}</span>}
            {href && (
              <>
                {" "}
                ·{" "}
                <a className="underline hover:text-ink" href={href}>
                  {tr("원문")}
                </a>
              </>
            )}
          </p>
        </>
      ) : (
        <p className="text-[13px] text-ink-faint py-1.5">
          {had ? tr("최신 판 순위권 밖 (마지막 수록 {0}년판)", had) : tr("수록 기록 없음")}
        </p>
      )}
    </div>
  );
}

export default function University() {
  const { tr, lang } = useTranslation();
  const { id } = useParams();
  const { data: u, loading, error } = useData<Univ>(id ? `univ/${id}.json` : null);
  const { data: meta } = useData<Meta>("meta.json");
  const [view, setView] = useState<"chart" | "table">("chart");
  const [gTab, setGTab] = useState<"gras" | "leiden">("gras");
  const [grasQuery, setGrasQuery] = useState("");
  const [krGroup, setKrGroup] = useState("all");
  const [copied, setCopied] = useState(false);

  const series = useMemo<RankSeries[]>(() => {
    if (!u) return [];
    return INTL_AGS.filter((ag) => u.rankings[ag]?.length).map((ag) => ({
      key: ag,
      label: AGENCY_FULL[ag],
      color: AG_COLOR[ag],
      points: u.rankings[ag].map((p) => ({ ed: p.ed, lo: p.lo, hi: p.hi, r: p.r })),
    }));
  }, [u]);

  const gras = useMemo(() => {
    if (!u?.rankings.arwu_gras || !meta) return null;
    const bySub: Record<string, RankItem[]> = {};
    for (const g of u.rankings.arwu_gras) (bySub[g.sub!] ??= []).push(g);
    const eds = [...new Set(u.rankings.arwu_gras.map((g) => g.ed))].sort();
    const subs = Object.keys(bySub).sort((a, b) => {
      const la = bySub[a].find((x) => x.ed === eds.at(-1))?.lo ?? 9999;
      const lb = bySub[b].find((x) => x.ed === eds.at(-1))?.lo ?? 9999;
      return la - lb;
    });
    return { bySub, eds, subs };
  }, [u, meta]);

  if (loading) return <Loading />;
  if (error || !u || !meta) {
    return (
      <Empty>
        {tr("대학을 찾지 못했습니다. ")}
        <Link className="underline text-ink" to="/universities">
          {tr("대학 도감")}
        </Link>
      </Empty>
    );
  }

  const p = u.profile;
  const latest = (ag: string) => u.rankings[ag]?.at(-1);
  const latestEd = (ag: string) => meta.agency_editions[ag]?.at(-1);
  const lat = (ag: string) => {
    const l = latest(ag);
    return l && l.ed === latestEd(ag) ? l : undefined;
  };
  const lAll = u.leiden["All sciences|frac"];
  const lPeriods = lAll ? Object.keys(lAll) : [];
  const kr = u.kr ?? {};
  const krKeys = KR_DEFAULT.filter((k) => kr[k] && Object.keys(kr[k]).length);
  const filteredKrKeys = krKeys.filter((k) => krGroup === "all" || KR_METRIC[k]?.group === krGroup);
  const krGroups = ["all", ...new Set(krKeys.map((k) => KR_METRIC[k]?.group).filter(Boolean))];
  const krYears = meta.kr_years;

  const timeline: { y: number; t: string; src: string }[] = [];
  if (p.founded) timeline.push({ y: p.founded, t: "설립 연도", src: "ROR" });
  if (p.kr?.names) {
    const ys = Object.keys(p.kr.names).sort();
    timeline.push({ y: Number(ys[0]), t: tr("대학알리미 공시 시작 · {0}", p.kr.names[ys[0]]), src: "대학알리미" });
    for (let i = 1; i < ys.length; i++) {
      if (p.kr.names[ys[i]] !== p.kr.names[ys[i - 1]]) {
        timeline.push({
          y: Number(ys[i]),
          t: tr("공시 교명 변경: {0} → {1}", p.kr.names[ys[i - 1]], p.kr.names[ys[i]]),
          src: "대학알리미",
        });
      }
    }
  }
  const firsts = [...INTL_AGS, ...KR_AGS].map((ag) => ({ ag, f: u.rankings[ag]?.[0] })).filter((x) => x.f);
  for (const { ag, f } of firsts) {
    timeline.push({ y: f!.ed, t: tr("{0} 첫 수록 ({1}위)", AGENCY_FULL[ag], f!.r), src: AGENCY_FULL[ag] });
  }
  for (const ag of [...INTL_AGS, ...KR_AGS]) {
    const best = [...(u.rankings[ag] ?? [])]
      .filter((x) => x.lo && x.hi === x.lo)
      .sort((a, b) => a.lo! - b.lo! || a.ed - b.ed)[0];
    if (best) {
      timeline.push({ y: best.ed, t: tr("{0} 최고 순위 {1}위", AGENCY_FULL[ag], best.r), src: AGENCY_FULL[ag] });
    }
  }
  for (const r of p.rel ?? []) {
    if (r.type === "predecessor" || r.type === "successor") {
      timeline.push({ y: 0, t: `${r.type === "predecessor" ? "전신" : "후신"}: ${r.label}`, src: "ROR" });
    }
  }
  timeline.sort((a, b) => (a.y || 9999) - (b.y || 9999));

  const grasSubs = gras
    ? gras.subs.filter(
        (s) =>
          !grasQuery ||
          (meta.gras_subjects[s]?.en ?? "").toLowerCase().includes(grasQuery.toLowerCase()) ||
          tr(GRAS_CAT_KO[meta.gras_subjects[s]?.cat] ?? "").toLowerCase().includes(grasQuery.toLowerCase()),
      )
    : [];

  return (
    <div className="min-w-0">
      <header className="pt-5 pb-4 border-b border-line">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[12px] text-ink-muted">
              {tr(countryName(meta, p.country))}
              {p.city && !(p.country === "KR" && p.kr?.region) && tr(" · {0}", p.city)}
              {p.kr?.region && p.country === "KR" && tr(" · {0}", p.kr.region)}
              {p.founded && <span className="num"> · {tr("{0}년 설립", p.founded)}</span>}
              {p.kr &&
                ` · ${[p.kr.estab, p.kr.kind, p.kr.campus !== "본교" ? p.kr.campus : null]
                  .filter(Boolean)
                  .map((it) => tr(it))
                  .join(" · ")}`}
            </p>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-2.5">
              <h1 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-ink leading-tight">
                {tr(p.ko ?? p.en)}
              </h1>
              {lang === "ko" && p.ko && p.en && p.ko !== p.en && (
                <span className="text-[14px] text-ink-muted">{p.en}</span>
              )}
              {p.kr?.status && p.kr.status !== "기존" && (
                <span className="text-[12px] font-medium text-down">{tr(p.kr.status)}</span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <CompareButton id={p.id} />
            <button
              type="button"
              className="h-8 px-3 rounded-md border border-line-strong/80 bg-white text-[12.5px] font-medium text-ink-soft hover:text-ink hover:border-ink-muted transition-colors"
              onClick={() => {
                navigator.clipboard?.writeText(location.href);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
            >
              {tr(copied ? "복사됨" : "링크 복사")}
            </button>
            {p.website && (
              <a
                className="inline-flex h-8 items-center px-2.5 rounded-md border border-line text-[12.5px] text-ink-soft hover:text-ink hover:border-line-strong"
                href={p.website}
                rel="noopener"
              >
                {tr("공식 홈페이지")} ↗
              </a>
            )}
          </div>
        </div>
      </header>

      {p.country === "KR" && <AtlasDNA eid={p.id} />}

      <Section title={tr("기존 대학평가 결과")}>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5">
          {[...INTL_AGS, ...(p.country === "KR" ? KR_AGS : [])]
            .filter((ag) => meta.agency_editions[ag]?.length)
            .map((ag) => (
              <Latest
                key={ag}
                label={AGENCY_FULL[ag]}
                item={lat(ag)}
                had={latest(ag)?.ed}
                href={AGENCY_SOURCE_URL[ag](latestEd(ag)!)}
              />
            ))}
          <div className="border-t-2 border-ink pt-2.5">
            <p className="text-[11.5px] font-medium text-ink-muted">
              {tr("ARWU 학문별 {0}", gras ? tr("{0}년판", gras.eds.at(-1)) : "")}
            </p>
            {gras ? (
              <>
                <p className="num text-[24px] font-semibold text-ink leading-tight mt-0.5">
                  {gras.subs.filter((s) => gras.bySub[s].some((x) => x.ed === gras.eds.at(-1))).length}
                  <span className="text-[13px] font-normal text-ink-muted ml-0.5">{tr("개 학문")}</span>
                </p>
                <p className="text-[11.5px] text-ink-soft mt-0.5">{tr("순위에 든 학문 수")}</p>
              </>
            ) : (
              <p className="text-[13px] text-ink-faint py-1.5">{tr("순위에 든 학문 없음")}</p>
            )}
          </div>
          <div className="border-t-2 border-ink pt-2.5">
            <p className="text-[11.5px] font-medium text-ink-muted">{tr("라이덴 랭킹 2026")}</p>
            {lAll ? (
              <>
                <p className="num text-[24px] font-semibold text-ink leading-tight mt-0.5">
                  {fmtPct(lAll[lPeriods.at(-1)!].PPt10)}
                </p>
                <p className="text-[11.5px] text-ink-soft mt-0.5">
                  {tr("피인용 상위 10% 논문 비율 · {0}", lPeriods.at(-1))}
                </p>
              </>
            ) : (
              <p className="text-[13px] text-ink-faint py-1.5">{tr("수록 안 됨")}</p>
            )}
          </div>
        </div>
        <Notes>
          <p>
            {tr(
              "평가기관 결과는 기관마다 따로 적고, 서로 합치지 않는다. '수록 기록 없음'은 이 서비스가 그 평가에서 이 대학을 찾지 못했다는 뜻이다.",
            )}
          </p>
        </Notes>
      </Section>

      {series.length > 0 && (
        <Section
          title={tr("순위의 역사")}
          right={
            <Segmented
              value={view}
              onChange={setView}
              ariaLabel={tr("보기 방식")}
              items={[
                { value: "chart", label: "그래프" },
                { value: "table", label: "표" },
              ]}
            />
          }
        >
          {view === "chart" ? (
            <>
              <RankChart
                title={tr("{0} 순위 이력", p.ko ?? p.en)}
                series={series}
                breaks={agencyBreaks(meta, series.map((s) => s.key), tr)}
                xMin={2003}
                xMax={meta.years.max}
              />
              <div className="mt-2.5 flex flex-wrap gap-4 text-[12px] text-ink-soft">
                {series.map((s) => (
                  <span key={s.key} className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
                    {tr(s.label)}
                  </span>
                ))}
                <span className="inline-flex items-center gap-1.5 text-ink-muted">
                  <span className="h-3 w-1 rounded bg-ink-faint/60" />
                  {tr("구간으로 발표된 순위")}
                </span>
              </div>
            </>
          ) : (
            <div className="scroll-x">
              <table className="data">
                <thead>
                  <tr>
                    <th>{tr("판")}</th>
                    {series.map((s) => (
                      <th key={s.key} className="text-right">
                        {tr(s.label)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[...new Set(series.flatMap((s) => s.points.map((x) => x.ed)))]
                    .sort((a, b) => b - a)
                    .map((ed) => (
                      <tr key={ed}>
                        <td className="num font-medium">{ed}</td>
                        {series.map((s) => (
                          <td key={s.key} className="num text-right">
                            {s.points.find((x) => x.ed === ed)?.r ?? "–"}
                          </td>
                        ))}
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
          <Notes>
            <p>{tr("세로축은 로그 눈금이고 위로 갈수록 순위가 높다. 구간으로 발표된 순위(예: 101-150)는 범위 막대로 그렸다.")}</p>
          </Notes>
        </Section>
      )}

      {(gras || Object.keys(u.leiden).length > 1) && (
        <Section
          title={tr("학문별 경쟁력")}
          right={
            <div className="flex flex-wrap items-center gap-2">
              {gTab === "gras" && gras && gras.subs.length > 12 && (
                <SearchInput value={grasQuery} onChange={setGrasQuery} placeholder={tr("학문 검색")} className="w-36" />
              )}
              <Segmented
                value={gTab}
                onChange={setGTab}
                ariaLabel={tr("학문별 구분")}
                items={[
                  { value: "gras", label: "ARWU 학문별" },
                  { value: "leiden", label: "라이덴 분야별" },
                ]}
              />
            </div>
          }
        >
          {gTab === "gras" && gras ? (
            <div className="scroll-x">
              <table className="data min-w-[560px]">
                <thead>
                  <tr>
                    <th>{tr("학문")}</th>
                    {gras.eds.map((e) => (
                      <th key={e} className="text-center num">
                        {String(e).slice(2)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {grasSubs.map((s) => (
                    <tr key={s}>
                      <td className="whitespace-nowrap">
                        <span className="text-[11px] text-ink-muted mr-1.5">
                          {tr(GRAS_CAT_KO[meta.gras_subjects[s]?.cat] ?? "")}
                        </span>
                        <span className="font-medium text-ink">{meta.gras_subjects[s]?.en}</span>
                      </td>
                      {gras.eds.map((e) => {
                        const x = gras.bySub[s].find((g) => g.ed === e);
                        const lo = x?.lo ?? null;
                        const bg =
                          lo == null
                            ? "transparent"
                            : lo <= 10
                              ? MAP_RAMP[5]
                              : lo <= 50
                                ? MAP_RAMP[4]
                                : lo <= 100
                                  ? MAP_RAMP[3]
                                  : lo <= 200
                                    ? MAP_RAMP[2]
                                    : lo <= 300
                                      ? MAP_RAMP[1]
                                      : MAP_RAMP[0];
                        return (
                          <td key={e} className="text-center num text-[11.5px] p-0.5">
                            <span
                              className="block rounded py-1 font-medium"
                              style={{ background: bg, color: lo != null && lo <= 100 ? "#fff" : "var(--ink)" }}
                              title={x ? tr("{0}년판 {1}위", e, x.r) : tr("{0}년판 순위 없음", e)}
                            >
                              {x?.r ?? ""}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
              {lat("arwu") && (
                <p className="mt-2 text-[12px] text-ink-muted">{tr("참고: 같은 해 ARWU 종합 {0}위", lat("arwu")!.r)}</p>
              )}
            </div>
          ) : gTab === "leiden" ? (
            <div className="scroll-x">
              <table className="data">
                <thead>
                  <tr>
                    <th>{tr("분야({0})", lPeriods.at(-1))}</th>
                    <th className="text-right">{tr("논문 수")}</th>
                    <th className="text-right">{tr("상위 10% 논문 수")}</th>
                    <th className="text-right">{tr("상위 10% 비율")}</th>
                    <th className="text-right">{tr("95% 안정 구간")}</th>
                  </tr>
                </thead>
                <tbody>
                  {meta.leiden.fields.map((f) => {
                    const s = u.leiden[`${f}|frac`];
                    const v = s?.[lPeriods.at(-1) ?? ""];
                    return v ? (
                      <tr key={f}>
                        <td>{tr(FIELD_KO[f])}</td>
                        <td className="num text-right">{fmtInt(v.P)}</td>
                        <td className="num text-right">{fmtInt(v.Pt10)}</td>
                        <td className="num text-right font-semibold text-ink">{fmtPct(v.PPt10)}</td>
                        <td className="num text-right text-ink-muted">
                          {fmtPct(v.PPt10lb)}–{fmtPct(v.PPt10ub)}
                        </td>
                      </tr>
                    ) : null;
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>{tr("ARWU 학문별 순위에 든 학문이 없다.")}</Empty>
          )}
          <Notes>
            <p>{tr("ARWU 학문별 순위(GRAS)와 라이덴 분야는 분류가 다르다. 서로 합치지 않는다.")}</p>
          </Notes>
        </Section>
      )}

      {krKeys.length > 0 && (
        <Section
          title={tr("교육·연구·재정 (대학알리미)")}
          sub={tr("4년제 대학 공시")}
          right={
            krGroups.length > 2 ? (
              <Segmented
                value={krGroup}
                onChange={setKrGroup}
                ariaLabel={tr("공시 지표 분류")}
                items={krGroups.map((g) => ({ value: g, label: g === "all" ? "전체" : g }))}
              />
            ) : undefined
          }
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredKrKeys.map((k) => (
              <KrChart
                key={k}
                metric={k}
                years={krYears}
                breaks={meta.kr_breaks[k] ?? []}
                lines={[{ key: k, label: p.ko ?? "", color: "var(--accent)", values: kr[k] }]}
              />
            ))}
          </div>
          <Notes>
            <p>
              {tr("점선은 대학알리미가 지표 산정 방식을 바꾼 해다. 출처: ")}
              <a className="underline" href="https://www.academyinfo.go.kr/main/main0830/main0830.do">
                {tr("대학알리미 공시데이터 추이")}
              </a>
              {tr(" (공공누리 제1유형). 학교코드 ")}
              {(p.kr?.codes ?? []).join(", ")}
            </p>
          </Notes>
        </Section>
      )}

      {timeline.length > 0 && (
        <Section title={tr("대학의 역사")}>
          <ol className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2.5">
            {timeline.map((t, i) => (
              <li key={i} className="flex items-baseline gap-2.5 border-b border-line pb-2 text-[13px]">
                <span className="num w-11 shrink-0 font-semibold text-ink">{t.y || "—"}</span>
                <span className="flex-1 min-w-0 text-ink-soft">{tr(t.t)}</span>
                <span className="text-[11px] text-ink-faint shrink-0">{tr(t.src)}</span>
              </li>
            ))}
          </ol>
        </Section>
      )}

      <Notes label={tr("식별 정보")}>
        {p.ror && (
          <p>
            ROR:{" "}
            <a className="underline" href={`https://ror.org/${p.ror}`}>
              {p.ror}
            </a>
          </p>
        )}
        {p.wikidata && (
          <p>
            Wikidata:{" "}
            <a className="underline" href={`https://www.wikidata.org/wiki/${p.wikidata}`}>
              {p.wikidata}
            </a>
          </p>
        )}
        {p.kowiki && (
          <p>
            {tr("한국어 위키백과: ")}
            <a className="underline" href={`https://ko.wikipedia.org/wiki/${encodeURIComponent(p.kowiki)}`}>
              {p.kowiki}
            </a>
          </p>
        )}
        {Object.entries(p.src_names).map(([s, n]) => (
          <p key={s}>
            {tr(
              "{0} 표기: {1}",
              ({ arwu: "ARWU", cwur: "CWUR", leiden: "라이덴", academyinfo: "대학알리미" } as Record<string, string>)[s],
              n.join(" / "),
            )}
          </p>
        ))}
      </Notes>
    </div>
  );
}
