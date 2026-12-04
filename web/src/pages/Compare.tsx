import { useTranslation, Link } from "../lib/i18n";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import KrChart from "../components/KrChart";
import RankChart from "../components/RankChart";
import Search from "../components/Search";
import { Loading, Notes, PageHead, Section } from "../components/ui";
import { useCompare, MAX_COMPARE } from "../lib/compare";
import { useData, useMany, type Meta, type Univ } from "../lib/data";
import { countryName, fmtPct } from "../lib/format";
import { AGENCY_FULL, AGENCY_LABEL, INTL_AGS, KR_AGS, KR_DEFAULT, SERIES } from "../lib/labels";
import { agencyBreaks } from "./University";

const PRESETS = [
  { ids: "r04h9pn542,r057zh3y96,r03cve4549", label: "서울대·도쿄대·칭화대" },
  { ids: "r05apxxy63,r04xysgw12,r04h9pn542", label: "KAIST·POSTECH·서울대" },
  { ids: "r01wjejq96,r047dqcg40,r04q78tk20", label: "연세대·고려대·성균관대" },
];

export default function Compare() {
  const { tr } = useTranslation();
  const [sp, setSp] = useSearchParams();
  const cmp = useCompare();
  const urlIds = sp.get("ids");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (urlIds) cmp.set(urlIds.split(",").filter(Boolean).slice(0, MAX_COMPARE));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlIds]);

  const ids = urlIds ? urlIds.split(",").filter(Boolean).slice(0, MAX_COMPARE) : cmp.ids;
  const setIds = (next: string[]) => {
    cmp.set(next);
    setSp(
      (cur) => {
        const n = new URLSearchParams(cur);
        if (next.length) n.set("ids", next.join(","));
        else n.delete("ids");
        return n;
      },
      { replace: true },
    );
  };

  const { data: meta } = useData<Meta>("meta.json");
  const { data: us, loading } = useMany<Univ>(ids.map((i) => `univ/${i}.json`));
  const list = us.filter(Boolean) as Univ[];
  const name = (u: Univ) => u.profile.ko ?? u.profile.en ?? u.profile.id;
  const color = (i: number) => SERIES[i % SERIES.length];

  const leidenData = useMemo(() => {
    if (!meta) return [];
    return meta.leiden.periods.map((p) => {
      const row: Record<string, string | number | null> = { p: p.slice(-4) };
      list.forEach((u) => {
        row[u.profile.id] = u.leiden["All sciences|frac"]?.[p]?.PPt10 ?? null;
      });
      return row;
    });
  }, [list, meta]);

  const gras = useMemo(() => {
    const ed = meta?.agency_editions.arwu_gras.at(-1);
    const subs = new Map<string, (string | null)[]>();
    list.forEach((u, i) => {
      for (const g of u.rankings.arwu_gras ?? []) {
        if (g.ed !== ed) continue;
        if (!subs.has(g.sub!)) subs.set(g.sub!, list.map(() => null));
        subs.get(g.sub!)![i] = g.r;
      }
    });
    return { ed, rows: [...subs.entries()].sort((a, b) => b[1].filter(Boolean).length - a[1].filter(Boolean).length) };
  }, [list, meta]);

  if (!meta) return <Loading />;

  const CMP_AGS = [...INTL_AGS, ...KR_AGS].filter(
    (ag) => meta.agency_editions[ag]?.length && (!(KR_AGS as readonly string[]).includes(ag) || list.some((u) => u.profile.country === "KR")),
  );
  const krUnivs = list.filter((u) => Object.keys(u.kr ?? {}).length);

  return (
    <div>
      <PageHead
        title={tr("대학 비교")}
        meta={<span className="num">{tr("최대 {0}곳 나란히 비교", MAX_COMPARE)}</span>}
        right={
          ids.length > 0 ? (
            <button
              type="button"
              className="h-8 px-3 rounded-md border border-line-strong/80 bg-white text-[12.5px] font-medium text-ink-soft hover:text-ink hover:border-ink-muted transition-colors"
              onClick={() => {
                const u = new URL(location.href);
                u.hash = `#/compare?ids=${ids.join(",")}`;
                navigator.clipboard?.writeText(u.toString());
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
            >
              {tr(copied ? "복사됨" : "비교 링크 복사")}
            </button>
          ) : undefined
        }
      />

      <div className="mt-4 flex flex-col md:flex-row gap-3 md:items-center">
        <div className="md:w-96">
          {ids.length < MAX_COMPARE ? (
            <Search
              onPick={(id) => !ids.includes(id) && setIds([...ids, id])}
              placeholder={tr("비교할 대학 추가")}
            />
          ) : (
            <p className="text-[12.5px] text-ink-muted">{tr("5곳까지 비교할 수 있다.")}</p>
          )}
        </div>
      </div>

      {list.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {list.map((u, i) => (
            <li
              key={u.profile.id}
              className="inline-flex items-center gap-2 rounded-full border border-line bg-white pl-3 pr-1.5 py-1 text-[13px]"
            >
              <span className="h-2 w-2 rounded-full shrink-0" style={{ background: color(i) }} />
              <Link to={`/u/${u.profile.id}`} className="font-medium text-ink hover:underline">
                {tr(name(u))}
              </Link>
              <span className="text-ink-muted text-[11px]">{tr(countryName(meta, u.profile.country))}</span>
              <button
                type="button"
                aria-label={tr("{0} 빼기", name(u))}
                className="h-5 w-5 rounded-full text-ink-muted hover:bg-muted hover:text-ink flex items-center justify-center"
                onClick={() => setIds(ids.filter((x) => x !== u.profile.id))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      {loading && ids.length > 0 && <Loading />}

      {ids.length === 0 && (
        <div className="mt-6 rounded-lg border border-line bg-subtle/60 p-6 text-center">
          <p className="text-[13.5px] text-ink-soft">
            {tr("비교할 대학을 검색해 추가하거나 추천 조합을 선택하세요.")}
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {PRESETS.map((p) => (
              <Link
                key={p.ids}
                to={`/compare?ids=${p.ids}`}
                className="rounded-md border border-line-strong/80 bg-white px-3 py-1.5 text-[12.5px] font-medium text-ink hover:border-ink transition-colors"
              >
                {tr(p.label)}
              </Link>
            ))}
          </div>
        </div>
      )}

      {list.length > 0 && (
        <>
          <Section title={tr("평가기관별 최신 순위")}>
            <div className="scroll-x">
              <table className="data min-w-[620px]">
                <thead>
                  <tr>
                    <th>{tr("대학")}</th>
                    {CMP_AGS.map((ag) => (
                      <th key={ag} className="text-right whitespace-nowrap">
                        {tr(AGENCY_LABEL[ag])} {meta.agency_editions[ag].at(-1)}
                      </th>
                    ))}
                    <th className="text-right whitespace-nowrap">{tr("라이덴 상위 10% 비율")}</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((u, i) => {
                    const l = u.leiden["All sciences|frac"]?.[meta.leiden.periods.at(-1)!];
                    return (
                      <tr key={u.profile.id}>
                        <td className="whitespace-nowrap font-medium text-ink">
                          <span className="inline-block h-2 w-2 rounded-full mr-2" style={{ background: color(i) }} />
                          <Link to={`/u/${u.profile.id}`} className="hover:text-accent hover:underline">
                            {tr(name(u))}
                          </Link>
                        </td>
                        {CMP_AGS.map((ag) => (
                          <td key={ag} className="num text-right">
                            {u.rankings[ag]?.find((x) => x.ed === meta.agency_editions[ag].at(-1))?.r ?? "–"}
                          </td>
                        ))}
                        <td className="num text-right font-medium">{l ? fmtPct(l.PPt10) : "–"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Notes>
              <p>
                {tr(
                  "평가기관 결과를 합치지 않는다. 라이덴은 순위가 아니라 {0} 논문의 지표값(분수 계산)이다.",
                  meta.leiden.periods.at(-1),
                )}
              </p>
            </Notes>
          </Section>

          {INTL_AGS.map(
            (ag) =>
              list.some((u) => u.rankings[ag]?.length) && (
                <Section key={ag} title={tr("{0} 순위 변화", AGENCY_FULL[ag])}>
                  <RankChart
                    title={tr("{0} 순위 비교", AGENCY_FULL[ag])}
                    breaks={agencyBreaks(meta, [ag], tr)}
                    xMin={meta.agency_editions[ag][0]}
                    xMax={meta.agency_editions[ag].at(-1)}
                    series={list
                      .map((u, i) => ({
                        key: u.profile.id,
                        label: name(u),
                        color: color(i),
                        points: (u.rankings[ag] ?? []).map((p) => ({ ed: p.ed, lo: p.lo, hi: p.hi, r: p.r })),
                      }))
                      .filter((s) => s.points.length)}
                  />
                </Section>
              ),
          )}

          {gras.rows.length > 0 && (
            <Section title={tr("ARWU 학문별 순위 ({0}년판)", gras.ed)}>
              <div className="scroll-x">
                <table className="data min-w-[520px]">
                  <thead>
                    <tr>
                      <th>{tr("학문")}</th>
                      {list.map((u, i) => (
                        <th key={u.profile.id} className="text-center">
                          <span className="inline-block h-2 w-2 rounded-full mr-1.5" style={{ background: color(i) }} />
                          {tr(name(u))}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {gras.rows.map(([s, rs]) => (
                      <tr key={s}>
                        <td className="whitespace-nowrap">{meta.gras_subjects[s]?.en}</td>
                        {rs.map((r, i) => (
                          <td key={i} className="num text-center">
                            {r ?? "–"}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          )}

          {list.some((u) => u.leiden["All sciences|frac"]) && (
            <Section title={tr("연구성과: 피인용 상위 10% 논문 비율 (라이덴)")}>
              <div className="h-[240px]">
                <ResponsiveContainer>
                  <LineChart data={leidenData} margin={{ top: 8, right: 12, bottom: 0, left: -6 }}>
                    <CartesianGrid vertical={false} stroke="var(--grid-subtle)" />
                    <XAxis dataKey="p" tick={{ fontSize: 11, fill: "var(--axis)" }} tickLine={false} axisLine={false} />
                    <YAxis
                      tickFormatter={(v) => `${Math.round(v * 100)}%`}
                      tick={{ fontSize: 11, fill: "var(--axis)" }}
                      tickLine={false}
                      axisLine={false}
                      width={44}
                      tickCount={4}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        border: "1px solid var(--border-subtle)",
                        borderRadius: "8px",
                        boxShadow: "var(--shadow-popover)",
                        fontSize: "12px",
                        padding: "6px 10px",
                      }}
                      formatter={(v: number, k: string) => [fmtPct(v), tr(name(list.find((u) => u.profile.id === k)!))]}
                      labelFormatter={(l) => tr("{0}–{1} 논문", Number(l) - 3, l)}
                    />
                    {list.map((u, i) => (
                      <Line
                        key={u.profile.id}
                        dataKey={u.profile.id}
                        stroke={color(i)}
                        strokeWidth={2}
                        dot={false}
                        connectNulls={false}
                        isAnimationActive={false}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <Notes>
                <p>
                  {tr(
                    "가로축은 4년 단위 논문 기간의 끝 해. 전체 분야, 분수 계산. 출처: CWTS Leiden Ranking Traditional Edition 2026 (CC BY 4.0).",
                  )}
                </p>
              </Notes>
            </Section>
          )}

          {krUnivs.length > 0 && (
            <Section
              title={tr("교육 여건·재정 (대학알리미)")}
              sub={krUnivs.length < list.length ? tr("국내 대학만 표시") : undefined}
            >
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {KR_DEFAULT.filter((k) => krUnivs.some((u) => u.kr[k])).map((k) => (
                  <KrChart
                    key={k}
                    metric={k}
                    years={meta.kr_years}
                    breaks={meta.kr_breaks[k] ?? []}
                    lines={krUnivs.map((u) => ({
                      key: u.profile.id,
                      label: name(u),
                      color: color(list.indexOf(u)),
                      values: u.kr[k] ?? {},
                    }))}
                  />
                ))}
              </div>
            </Section>
          )}
        </>
      )}
    </div>
  );
}
