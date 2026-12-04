import { useTranslation, Link } from "../lib/i18n";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import RankChart from "../components/RankChart";
import WorldMap from "../components/WorldMap";
import { Empty, Legend, Loading, Notes, PageHead, Section, Segmented, Select } from "../components/ui";
import { useData, useMany, type CountryCounts, type KrAgg, type Meta, type RankRow, type Univ } from "../lib/data";
import { countryName, fmtKr, krScaled } from "../lib/format";
import { AGENCY_FULL, COUNTRY_COLOR, KR_METRIC, OTHER_COLOR, SERIES } from "../lib/labels";
import { agencyBreaks } from "./University";

type Tab = "power" | "asia" | "korea" | "numbers";

const ASIA = ["CN", "JP", "KR", "HK", "TW", "SG"];
const ASIA_COLOR: Record<string, string> = {
  CN: "var(--s2)",
  JP: "var(--s4)",
  KR: "var(--s7)",
  HK: "var(--s8)",
  TW: "var(--s5)",
  SG: "var(--s3)",
};
const POWER = ["US", "CN", "GB", "DE", "JP", "KR", "FR", "AU"];

function CountLines({
  cc,
  ag,
  n,
  countries,
  colors,
  meta,
  title,
}: {
  cc: CountryCounts;
  ag: string;
  n: number;
  countries: string[];
  colors: Record<string, string>;
  meta: Meta;
  title: string;
}) {
  const { tr } = useTranslation();
  const eds = Object.keys(cc.agencies[ag])
    .map(Number)
    .sort((a, b) => a - b)
    .filter((e) => cc.agencies[ag][String(e)].by_n[String(n)]);

  const data = eds.map((e) => {
    const d = cc.agencies[ag][String(e)].by_n[String(n)];
    const str = Object.values(d.straddle).reduce((a, b) => a + b, 0);
    return { ed: e, ...Object.fromEntries(countries.map((c) => [c, str ? null : d.in[c] ?? 0])), _str: str };
  });

  const brk = meta.methodology[ag]?.changes.filter((c) => c.break).map((c) => c.edition) ?? [];
  if (!data.length) return <Empty>{tr("{0}는 {1}위까지 발표한 판이 없다.", AGENCY_FULL[ag], n)}</Empty>;

  return (
    <figure aria-label={tr(title)}>
      <div className="h-[290px]">
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 10, right: 16, bottom: 0, left: -10 }}>
            <CartesianGrid vertical={false} stroke="var(--grid-subtle)" />
            <XAxis dataKey="ed" tick={{ fontSize: 11, fill: "var(--axis)" }} tickLine={false} axisLine={false} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--axis)" }} tickLine={false} axisLine={false} width={40} tickCount={4} />
            <Tooltip
              contentStyle={{
                backgroundColor: "#FFFFFF",
                border: "1px solid var(--border-subtle)",
                borderRadius: "8px",
                boxShadow: "var(--shadow-popover)",
                fontSize: "12px",
                padding: "6px 10px",
              }}
              formatter={(v, k) => [v == null ? tr("집계 불가") : tr("{0}곳", v), tr(countryName(meta, String(k)))]}
              labelFormatter={(e) => tr("{0}년판", e)}
              itemSorter={(i) => -((i.value as number) ?? 0)}
            />
            {brk.map((b) => (
              <ReferenceLine key={b} x={b} stroke="var(--delta-warn)" strokeDasharray="3 3" strokeOpacity={0.65} />
            ))}
            {countries.map((c) => (
              <Line
                key={c}
                dataKey={c}
                stroke={colors[c] ?? OTHER_COLOR}
                strokeWidth={c === "KR" ? 2.8 : 1.8}
                dot={{ r: 2, fill: colors[c] ?? OTHER_COLOR, strokeWidth: 0 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2.5">
        <Legend items={countries.map((c) => ({ label: tr(countryName(meta, c)), color: colors[c] ?? OTHER_COLOR }))} />
      </div>
      {data.some((d) => d._str) && (
        <p className="mt-1.5 text-[11px] text-ink-muted">
          {tr(
            "발표 구간이 {0}위에 걸친 판은 {1}위 안 대학 수를 정할 수 없어 비웠다: {2}",
            n,
            n,
            data
              .filter((d) => d._str)
              .map((d) => tr("{0}년", d.ed))
              .join(", "),
          )}
        </p>
      )}
      {brk.length > 0 && <p className="text-[11px] text-warn">{tr("┆ 점선: 평가 방법이 바뀐 판")}</p>}
    </figure>
  );
}

function Power({ meta, cc }: { meta: Meta; cc: CountryCounts }) {
  const { tr } = useTranslation();
  const [ag, setAg] = useState("arwu");
  const [n, setN] = useState(100);
  const eds = meta.agency_editions[ag];
  const [ed, setEd] = useState(eds.at(-1)!);
  const [play, setPlay] = useState(false);

  useEffect(() => {
    setEd(meta.agency_editions[ag].at(-1)!);
  }, [ag, meta]);

  useEffect(() => {
    if (!play) return;
    const t = setInterval(
      () =>
        setEd((e) => {
          const i = eds.indexOf(e);
          if (i >= eds.length - 1) {
            setPlay(false);
            return e;
          }
          return eds[i + 1];
        }),
      900,
    );
    return () => clearInterval(t);
  }, [play, eds]);

  const mapN = cc.agencies[ag][String(ed)]?.by_n[String(n)];
  const L = cc.leiden_pt10;
  const lData = L.periods.map((p) => ({
    p: p.slice(-4),
    ...Object.fromEntries(POWER.map((c) => [c, +((100 * (L.data[p].by_country[c] ?? 0)) / L.data[p].total_Pt10).toFixed(1)])),
  }));

  return (
    <>
      <Section
        title={tr("세계 상위권 대학은 어느 나라에 있나")}
        right={
          <div className="flex gap-2 items-end">
            <Select
              label={tr("평가")}
              hideLabel
              value={ag}
              onChange={setAg}
              options={(
                [
                  ["arwu", "ARWU"],
                  ["the", "THE"],
                  ["cwur", "CWUR"],
                ] as const
              ).filter(([k]) => meta.agency_editions[k]?.length)}
            />
            <Select
              label={tr("기준")}
              hideLabel
              value={String(n)}
              onChange={(v) => setN(Number(v))}
              options={cc.thresholds.map((t) => [String(t), tr("{0}위 안", t)])}
            />
          </div>
        }
      >
        <CountLines
          cc={cc}
          ag={ag}
          n={n}
          countries={POWER}
          colors={COUNTRY_COLOR}
          meta={meta}
          title={tr("{0} {1}위 안 나라별 대학 수", AGENCY_FULL[ag], n)}
        />
        <Notes>
          <p>
            {tr(
              "평가기관마다 따로 센다. 순위 상한이 기준 이하인 대학만 '{0}위 안'으로 본다(구간 101-150은 150위 안에만 든다).",
              n,
            )}
          </p>
        </Notes>
      </Section>

      <Section
        title={tr("세계 지도")}
        sub={
          <span className="num">
            {tr("{0}년판 {1} {2}위 안 대학 수", ed, AGENCY_FULL[ag], n)}
          </span>
        }
        right={
          <div className="flex gap-2 items-center">
            <Select
              label={tr("판")}
              hideLabel
              value={String(ed)}
              onChange={(v) => {
                setPlay(false);
                setEd(Number(v));
              }}
              options={[...eds].reverse().map((e) => [String(e), tr("{0}년판", e)])}
            />
            <button
              type="button"
              className="h-8 px-3 rounded-md border border-line-strong/80 bg-white text-[12.5px] font-medium text-ink hover:border-ink"
              onClick={() => {
                if (!play && ed === eds.at(-1)) setEd(eds[0]);
                setPlay(!play);
              }}
              aria-pressed={play}
            >
              {tr(play ? "멈춤" : "▶ 연도 재생")}
            </button>
          </div>
        }
      >
        {mapN && Object.keys(mapN.straddle).length === 0 ? (
          <WorldMap values={mapN.in} meta={meta} unit="곳" />
        ) : (
          <Empty>
            {mapN
              ? tr("이 판은 발표 구간이 {0}위에 걸쳐 {1}위 안 대학 수를 정할 수 없다.", n, n)
              : tr("이 판은 {0}위까지 발표하지 않았다.", n)}
          </Empty>
        )}
        {mapN && Object.keys(mapN.straddle).length === 0 && (
          <Notes label={tr("표로 보기")}>
            <table className="data mt-1 max-w-md">
              <tbody>
                {Object.entries(mapN.in)
                  .sort((a, b) => b[1] - a[1])
                  .map(([c, v]) => (
                    <tr key={c}>
                      <td>{tr(countryName(meta, c))}</td>
                      <td className="num text-right font-medium">{v}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </Notes>
        )}
      </Section>

      <Section
        title={tr("피인용 상위 10% 논문의 나라별 비중 (라이덴)")}
        sub={tr("라이덴 랭킹 2026 수록 대학 합계 중 비중, 분수 계산")}
      >
        <div className="h-[270px]">
          <ResponsiveContainer>
            <LineChart data={lData} margin={{ top: 10, right: 16, bottom: 0, left: -10 }}>
              <CartesianGrid vertical={false} stroke="var(--grid-subtle)" />
              <XAxis dataKey="p" tick={{ fontSize: 11, fill: "var(--axis)" }} tickLine={false} axisLine={false} />
              <YAxis tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: "var(--axis)" }} tickLine={false} axisLine={false} width={40} tickCount={4} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  border: "1px solid var(--border-subtle)",
                  borderRadius: "8px",
                  boxShadow: "var(--shadow-popover)",
                  fontSize: "12px",
                  padding: "6px 10px",
                }}
                formatter={(v: number, k: string) => [`${v}%`, tr(countryName(meta, k))]}
                labelFormatter={(l) => tr("{0}–{1} 논문", Number(l) - 3, l)}
                itemSorter={(i) => -(i.value as number)}
              />
              {POWER.map((c) => (
                <Line
                  key={c}
                  dataKey={c}
                  stroke={COUNTRY_COLOR[c]}
                  strokeWidth={c === "KR" ? 2.8 : 1.8}
                  dot={false}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-2.5">
          <Legend items={POWER.map((c) => ({ label: tr(countryName(meta, c)), color: COUNTRY_COLOR[c] }))} />
        </div>
        <Notes>
          <p>
            {tr(
              "라이덴 랭킹은 순위가 아니라 지표값이다. 여기 비중은 라이덴이 수록한 {0}개 대학의 합계를 분모로 한다.",
              L.data[L.periods.at(-1)!].n_univ.toLocaleString(),
            )}
          </p>
        </Notes>
      </Section>
    </>
  );
}

function useFlagships(meta: Meta, countries: string[], per = 2) {
  const ed = meta.agency_editions.arwu.at(-1);
  const { data: table } = useData<RankRow[]>(`rankings/arwu/${ed}.json`);
  const { data: search } = useData<[string, string | null, string | null, string | null][]>("search.json");
  return useMemo(() => {
    if (!table || !search) return [];
    const iso = new Map(search.map((s) => [s[0], s[3]]));
    const out: string[] = [];
    for (const c of countries) out.push(...table.filter((r) => iso.get(r.id) === c).slice(0, per).map((r) => r.id));
    return out;
  }, [table, search, countries, per]);
}

function EntryExit({ meta, countries, n }: { meta: Meta; countries: string[]; n: number }) {
  const { tr } = useTranslation();
  const eds = meta.agency_editions.arwu;
  const [a, setA] = useState(String(eds.find((e) => e >= 2012) ?? eds[0]));
  const [b, setB] = useState(String(eds.at(-1)));
  const { data: tabs } = useMany<RankRow[]>([`rankings/arwu/${a}.json`, `rankings/arwu/${b}.json`]);
  const { data: search } = useData<[string, string | null, string | null, string | null][]>("search.json");

  if (!tabs[0] || !tabs[1] || !search) return <Loading />;

  const iso = new Map(search.map((s) => [s[0], s]));
  const inTop = (t: RankRow[]) => new Set(t.filter((r) => (r.hi ?? r.lo ?? 1e9) <= n).map((r) => r.id));
  const A = inTop(tabs[0]);
  const B = inTop(tabs[1]);

  return (
    <div>
      <div className="flex gap-2 items-end mb-3">
        <Select label={tr("비교 시작")} value={a} onChange={setA} options={eds.map((e) => [String(e), tr("{0}년판", e)])} />
        <Select label={tr("비교 끝")} value={b} onChange={setB} options={eds.map((e) => [String(e), tr("{0}년판", e)])} />
      </div>
      <div className="scroll-x">
        <table className="data min-w-[560px]">
          <thead>
            <tr>
              <th>{tr("나라")}</th>
              <th className="text-right">{a}</th>
              <th className="text-right">{b}</th>
              <th>{tr("새로 든 대학")}</th>
              <th>{tr("빠진 대학")}</th>
            </tr>
          </thead>
          <tbody>
            {countries.map((c) => {
              const ins = [...B].filter((i) => !A.has(i) && iso.get(i)?.[3] === c);
              const outs = [...A].filter((i) => !B.has(i) && iso.get(i)?.[3] === c);
              const nm = (i: string) => tr(iso.get(i)?.[1] ?? iso.get(i)?.[2] ?? i);
              return (
                <tr key={c}>
                  <td className="whitespace-nowrap font-medium">{tr(countryName(meta, c))}</td>
                  <td className="num text-right">{[...A].filter((i) => iso.get(i)?.[3] === c).length}</td>
                  <td className="num text-right font-semibold">{[...B].filter((i) => iso.get(i)?.[3] === c).length}</td>
                  <td className="text-[12px]">
                    {ins.length ? (
                      <>
                        <span className="num font-medium text-up">{tr("{0}곳", ins.length)}</span>{" "}
                        <span className="text-ink-muted">
                          {ins.slice(0, 4).map(nm).join(", ")}
                          {ins.length > 4 ? " …" : ""}
                        </span>
                      </>
                    ) : (
                      "–"
                    )}
                  </td>
                  <td className="text-[12px]">
                    {outs.length ? (
                      <>
                        <span className="num font-medium text-down">{tr("{0}곳", outs.length)}</span>{" "}
                        <span className="text-ink-muted">
                          {outs.slice(0, 4).map(nm).join(", ")}
                          {outs.length > 4 ? " …" : ""}
                        </span>
                      </>
                    ) : (
                      "–"
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Asia({ meta, cc }: { meta: Meta; cc: CountryCounts }) {
  const { tr } = useTranslation();
  const [n, setN] = useState(200);
  const ids = useFlagships(meta, ASIA, 2);
  const { data: us } = useMany<Univ>(ids.map((i) => `univ/${i}.json`));
  const list = us.filter(Boolean) as Univ[];

  return (
    <>
      <Section
        title={tr("아시아 6개 나라의 상위권 대학 수 (ARWU)")}
        right={
          <Select
            label={tr("기준")}
            hideLabel
            value={String(n)}
            onChange={(v) => setN(Number(v))}
            options={[
              ["100", "100위 안"],
              ["200", "200위 안"],
              ["500", "500위 안"],
            ]}
          />
        }
      >
        <CountLines
          cc={cc}
          ag="arwu"
          n={n}
          countries={ASIA}
          colors={ASIA_COLOR}
          meta={meta}
          title={tr("ARWU {0}위 안 아시아 대학 수", n)}
        />
      </Section>

      <Section
        title={tr("나라별 대표 대학의 순위 (ARWU)")}
        sub={tr("{0}년판 기준 나라별 상위 2곳", meta.agency_editions.arwu.at(-1))}
      >
        {list.length ? (
          <>
            <RankChart
              title={tr("아시아 주요 대학 ARWU 순위")}
              breaks={agencyBreaks(meta, ["arwu"], tr)}
              xMin={2003}
              xMax={meta.years.max}
              height={340}
              series={list.map((u) => ({
                key: u.profile.id,
                label: u.profile.ko ?? u.profile.en ?? "",
                color: ASIA_COLOR[u.profile.country ?? ""] ?? OTHER_COLOR,
                dash: list.filter((x) => x.profile.country === u.profile.country).indexOf(u) === 1,
                points: (u.rankings.arwu ?? []).map((p) => ({ ed: p.ed, lo: p.lo, hi: p.hi, r: p.r })),
              }))}
            />
            <div className="mt-2.5">
              <Legend
                items={list.map((u, i) => ({
                  label: u.profile.ko ?? u.profile.en ?? "",
                  color: ASIA_COLOR[u.profile.country ?? ""] ?? OTHER_COLOR,
                  dash: list.slice(0, i).some((x) => x.profile.country === u.profile.country),
                }))}
              />
            </div>
          </>
        ) : (
          <Loading />
        )}
      </Section>

      <Section title={tr("새로 든 대학, 빠진 대학 (ARWU 500위 안)")}>
        <EntryExit meta={meta} countries={ASIA} n={500} />
      </Section>
    </>
  );
}

function Korea({ meta }: { meta: Meta }) {
  const { tr } = useTranslation();
  const [ag, setAg] = useState("arwu");
  const ed = meta.agency_editions[ag].at(-1);
  const { data: table } = useData<RankRow[]>(`rankings/${ag}/${ed}.json`);
  const { data: search } = useData<[string, string | null, string | null, string | null][]>("search.json");

  const ids = useMemo(() => {
    if (!table || !search) return [];
    const iso = new Map(search.map((s) => [s[0], s[3]]));
    return table.filter((r) => iso.get(r.id) === "KR").map((r) => r.id);
  }, [table, search]);

  const { data: us } = useMany<Univ>(ids.map((i) => `univ/${i}.json`));
  const list = us.filter(Boolean) as Univ[];
  const [pick, setPick] = useState<string[] | null>(null);
  const chosen = pick ?? list.slice(0, 5).map((u) => u.profile.id);

  const groups = useMemo(() => {
    const eds = meta.agency_editions[ag];
    return eds.map((e) => {
      const row: Record<string, number> = { ed: e, 수도권: 0, 비수도권: 0, 국공립: 0, 사립: 0 };
      for (const u of list) {
        const x = u.rankings[ag]?.find((r) => r.ed === e);
        if (!x || (x.hi ?? x.lo ?? 1e9) > 500) continue;
        if (u.profile.kr?.capital) row[u.profile.kr.capital] = (row[u.profile.kr.capital] ?? 0) + 1;
        if (u.profile.kr?.estab) row[u.profile.kr.estab] = (row[u.profile.kr.estab] ?? 0) + 1;
      }
      return row;
    });
  }, [list, meta, ag]);

  return (
    <>
      <Section
        title={tr("한국 대학의 순위 변화")}
        sub={tr("{0}년판 {1} · 최대 5곳", ed, AGENCY_FULL[ag])}
        right={
          <Select
            label={tr("평가")}
            hideLabel
            value={ag}
            onChange={(v) => {
              setAg(v);
              setPick(null);
            }}
            options={(
              [
                ["arwu", "ARWU"],
                ["the", "THE"],
                ["cwur", "CWUR"],
              ] as const
            ).filter(([k]) => meta.agency_editions[k]?.length)}
          />
        }
      >
        <div className="flex flex-wrap gap-1.5 mb-3">
          {list.map((u) => {
            const on = chosen.includes(u.profile.id);
            return (
              <button
                key={u.profile.id}
                type="button"
                aria-pressed={on}
                disabled={!on && chosen.length >= 5}
                onClick={() => setPick(on ? chosen.filter((x) => x !== u.profile.id) : [...chosen, u.profile.id])}
                className={`h-7 px-2.5 rounded-md border text-[12px] transition-colors ${
                  on
                    ? "bg-ink text-white border-ink font-medium"
                    : "border-line-strong/80 bg-white text-ink-soft hover:text-ink disabled:opacity-40"
                }`}
              >
                {tr(u.profile.ko ?? u.profile.en)}
              </button>
            );
          })}
        </div>

        {list.length ? (
          <>
            <RankChart
              title={tr("한국 대학 순위")}
              breaks={agencyBreaks(meta, [ag], tr)}
              xMin={meta.agency_editions[ag][0]}
              xMax={meta.years.max}
              height={340}
              series={list
                .filter((u) => chosen.includes(u.profile.id))
                .map((u) => ({
                  key: u.profile.id,
                  label: u.profile.ko ?? "",
                  color: SERIES[chosen.indexOf(u.profile.id)],
                  points: (u.rankings[ag] ?? []).map((p) => ({ ed: p.ed, lo: p.lo, hi: p.hi, r: p.r })),
                }))}
            />
            <div className="mt-2.5">
              <Legend
                items={chosen.map((cid, i) => ({
                  label: list.find((u) => u.profile.id === cid)?.profile.ko ?? cid,
                  color: SERIES[i],
                }))}
              />
            </div>
          </>
        ) : (
          <Loading />
        )}
      </Section>

      <Section title={tr("유형별 500위 안 한국 대학 수")} sub={tr(AGENCY_FULL[ag])}>
        <div className="grid md:grid-cols-2 gap-6">
          {[
            ["수도권", "비수도권"],
            ["국공립", "사립"],
          ].map((pair) => (
            <div key={pair[0]}>
              <div className="h-[220px]">
                <ResponsiveContainer>
                  <LineChart data={groups} margin={{ top: 10, right: 12, bottom: 0, left: -18 }}>
                    <CartesianGrid vertical={false} stroke="var(--grid-subtle)" />
                    <XAxis dataKey="ed" tick={{ fontSize: 11, fill: "var(--axis)" }} tickLine={false} axisLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--axis)" }} tickLine={false} axisLine={false} width={40} tickCount={4} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        border: "1px solid var(--border-subtle)",
                        borderRadius: "8px",
                        boxShadow: "var(--shadow-popover)",
                        fontSize: "12px",
                        padding: "6px 10px",
                      }}
                      formatter={(v: number, k: string) => [tr("{0}곳", v), tr(k)]}
                      labelFormatter={(e) => tr("{0}년판", e)}
                    />
                    <Line dataKey={pair[0]} stroke="var(--s1)" strokeWidth={2} dot={{ r: 2, fill: "var(--s1)", strokeWidth: 0 }} isAnimationActive={false} />
                    <Line dataKey={pair[1]} stroke="var(--s4)" strokeWidth={2} dot={{ r: 2, fill: "var(--s4)", strokeWidth: 0 }} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <Legend
                items={[
                  { label: pair[0], color: "var(--s1)" },
                  { label: pair[1], color: "var(--s4)" },
                ]}
              />
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}

function Numbers({ meta }: { meta: Meta }) {
  const { tr } = useTranslation();
  const { data: agg } = useData<KrAgg>("korea/aggregate.json");
  const [key, setKey] = useState("foreign");
  const [g, setG] = useState("capital");
  const [stat, setStat] = useState<"median" | "sum">("median");

  if (!agg) return <Loading />;

  const m = KR_METRIC[key];
  const hasSum = Object.values(agg[key]?.["전체"] ?? {}).some((x) => x.sum != null);
  const st = stat === "sum" && hasSum ? "sum" : "median";
  const groups = g === "all" ? ["전체"] : g === "capital" ? ["수도권", "비수도권"] : ["국공립", "사립"];
  const years = meta.kr_years;
  const data = years.map((y) => ({
    y,
    ...Object.fromEntries(
      groups.map((gr) => {
        const v = agg[key]?.[gr]?.[String(y)];
        return [gr, v ? krScaled(key, v[st]!) : null];
      }),
    ),
  }));

  const brk = meta.kr_breaks[key] ?? [];
  const opts = Object.entries(KR_METRIC)
    .filter(([k]) => agg[k])
    .map(([k, v]) => [k, v.ko] as [string, string]);
  const last = [...years].reverse().find((y) => agg[key]?.["전체"]?.[String(y)]);
  const first = years.find((y) => agg[key]?.["전체"]?.[String(y)] && !brk.some((b) => b.year > y));
  const f0 = first ? agg[key]["전체"][String(first)] : null;
  const f1 = last ? agg[key]["전체"][String(last)] : null;

  return (
    <Section
      title={tr("숫자로 읽는 한국 대학 (대학알리미)")}
      right={
        <div className="flex flex-wrap gap-2 items-end">
          <Select label={tr("지표")} hideLabel value={key} onChange={setKey} options={opts} />
          <Select
            label={tr("나눠 보기")}
            hideLabel
            value={g}
            onChange={setG}
            options={[
              ["all", "전체"],
              ["capital", "수도권·비수도권"],
              ["estab", "국공립·사립"],
            ]}
          />
          {hasSum && (
            <Select
              label={tr("값")}
              hideLabel
              value={st}
              onChange={(v) => setStat(v as "median" | "sum")}
              options={[
                ["median", "대학별 중앙값"],
                ["sum", "합계"],
              ]}
            />
          )}
        </div>
      }
    >
      {f0 && f1 && first !== last && (
        <p className="mb-3 text-[14px] text-ink">
          <b className="font-semibold">{tr(m.ko)}</b> {tr(st === "sum" ? "합계" : "중앙값")}:{" "}
          <span className="num text-ink-soft">{tr(fmtKr(key, f0[st]!))}</span>({first}) →{" "}
          <b className="num text-ink">{tr(fmtKr(key, f1[st]!))}</b>({last})
          {brk.length > 0 && (
            <span className="text-[12px] text-warn ml-1.5">{tr("· 정의가 바뀐 {0}년 이후 기준", brk.at(-1)!.year)}</span>
          )}
        </p>
      )}
      <div className="h-[290px]">
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 10, right: 16, bottom: 0, left: -4 }}>
            <CartesianGrid vertical={false} stroke="var(--grid-subtle)" />
            <XAxis dataKey="y" tick={{ fontSize: 11, fill: "var(--axis)" }} tickLine={false} axisLine={false} />
            <YAxis
              tick={{ fontSize: 11, fill: "var(--axis)" }}
              tickLine={false}
              axisLine={false}
              width={52}
              tickCount={4}
              tickFormatter={(v) => (Math.abs(v) >= 10000 ? tr("{0}만", (v / 10000).toFixed(0)) : v.toLocaleString("ko-KR"))}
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
              formatter={(v: number, k: string) => [
                `${v.toLocaleString("ko-KR", { maximumFractionDigits: m.digits ?? 0 })}${tr(m.unit)}`,
                tr(k),
              ]}
              labelFormatter={(y) => tr("{0}년 공시", y)}
            />
            {brk.map((b) => (
              <ReferenceLine key={b.year} x={b.year} stroke="var(--delta-warn)" strokeDasharray="3 3" strokeOpacity={0.65} />
            ))}
            {groups.map((gr, i) => (
              <Line
                key={gr}
                dataKey={gr}
                stroke={i === 0 ? "var(--s1)" : "var(--s4)"}
                strokeWidth={2}
                dot={{ r: 2, fill: i === 0 ? "var(--s1)" : "var(--s4)", strokeWidth: 0 }}
                connectNulls={false}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      {groups.length > 1 && (
        <div className="mt-2.5">
          <Legend items={groups.map((gr, i) => ({ label: tr(gr), color: i === 0 ? "var(--s1)" : "var(--s4)" }))} />
        </div>
      )}
      {brk.length > 0 && (
        <ul className="mt-2 text-[11.5px] text-warn">
          {brk.map((b) => (
            <li key={b.year}>{tr("┆ {0}년: {1}", b.year, b.ko)}</li>
          ))}
        </ul>
      )}
      <Notes>
        <p>
          {tr("4년제 대학(본교·분교) 공시값. 출처: ")}
          <a className="underline" href="https://www.academyinfo.go.kr/main/main0830/main0830.do">
            {tr("대학알리미 공시데이터 추이")}
          </a>
          {tr(" (공공누리 제1유형)")}
        </p>
      </Notes>
    </Section>
  );
}

export default function History() {
  const { tr } = useTranslation();
  const [sp, setSp] = useSearchParams();
  const tab = (sp.get("tab") as Tab) ?? "power";
  const { data: meta } = useData<Meta>("meta.json");
  const { data: cc } = useData<CountryCounts>("history/country_counts.json");

  return (
    <div>
      <PageHead
        title={tr("순위의 역사")}
        right={
          <Segmented
            value={tab}
            onChange={(t) =>
              setSp(
                (cur) => {
                  const n = new URLSearchParams(cur);
                  n.set("tab", t);
                  return n;
                },
                { replace: true },
              )
            }
            ariaLabel={tr("역사 탭")}
            items={[
              { value: "power", label: "세계 대학의 권력 이동" },
              { value: "asia", label: "아시아 대학의 경쟁" },
              { value: "korea", label: "한국 대학의 역사" },
              { value: "numbers", label: "숫자로 읽는 한국 대학" },
            ]}
          />
        }
      />

      {!meta || !cc ? (
        <Loading />
      ) : tab === "power" ? (
        <Power meta={meta} cc={cc} />
      ) : tab === "asia" ? (
        <Asia meta={meta} cc={cc} />
      ) : tab === "korea" ? (
        <Korea meta={meta} />
      ) : (
        <Numbers meta={meta} />
      )}

      <p className="mt-6 text-[12.5px]">
        <Link className="underline text-ink-soft hover:text-ink" to="/methodology">
          {tr("평가기관마다 순위가 다른 이유 →")}
        </Link>
      </p>
    </div>
  );
}
