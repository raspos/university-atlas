import { useTranslation, Link, useNavigate } from "../lib/i18n";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import GapScatterChart from "../components/GapScatterChart";
import { Delta, Empty, Loading, Notes, PageHead, Section, Segmented, Select } from "../components/ui";
import { useData, useMany, type Corr, type Meta, type RankRow, type SearchRow } from "../lib/data";
import { countryName } from "../lib/format";
import { AGENCY_LABEL } from "../lib/labels";
import { GROUP_COLOR_HEX, GROUP_ORDER } from "../lib/tokens";

const GROUP: Record<string, { ko: string; color: string; kind: "obj" | "subj" }> = {
  research: { ko: "연구성과", color: GROUP_COLOR_HEX.research, kind: "obj" },
  education: { ko: "교육 여건·성과", color: GROUP_COLOR_HEX.education, kind: "obj" },
  employability: { ko: "졸업생 취업", color: GROUP_COLOR_HEX.employability, kind: "obj" },
  international: { ko: "국제화", color: GROUP_COLOR_HEX.international, kind: "obj" },
  industry: { ko: "산학협력", color: GROUP_COLOR_HEX.industry, kind: "obj" },
  sustainability: { ko: "지속가능성", color: GROUP_COLOR_HEX.sustainability, kind: "obj" },
  size: { ko: "규모 보정", color: GROUP_COLOR_HEX.size, kind: "obj" },
  reputation: { ko: "평판조사", color: GROUP_COLOR_HEX.reputation, kind: "subj" },
  faculty: { ko: "교수 수상", color: GROUP_COLOR_HEX.faculty, kind: "subj" },
};

const SHOWN = ["arwu", "the", "cwur", "joongang", "hankyung"];

function Weights({ meta }: { meta: Meta }) {
  const { tr } = useTranslation();
  const [activeGroup, setActiveGroup] = useState<string | null>(null);
  const [hoverInfo, setHoverInfo] = useState<{ ag: string; gk: string; w: number } | null>(null);
  const rows = SHOWN.map((k) => ({ k, a: meta.methodology[k] })).filter((x) => x.a?.weights);

  return (
    <>
      {/* Unified Interactive Legend at Top */}
      <div className="mb-5 rounded-lg border border-line bg-subtle/60 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="text-[11.5px] font-medium text-ink-muted">
            {tr("영역 범례 (클릭하여 강조)")}
          </span>
          {activeGroup && (
            <button
              type="button"
              onClick={() => setActiveGroup(null)}
              className="text-[11.5px] text-ink-soft hover:text-ink underline"
            >
              {tr("강조 해제")}
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {GROUP_ORDER.map((gk) => {
            const g = GROUP[gk];
            const isActive = activeGroup === gk;
            const dimmed = activeGroup != null && !isActive;
            return (
              <button
                key={gk}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveGroup((cur) => (cur === gk ? null : gk))}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[12px] transition-all ${
                  isActive
                    ? "border-ink bg-white font-medium text-ink shadow-[0_1px_2px_rgba(15,23,42,0.06)]"
                    : dimmed
                      ? "border-transparent bg-transparent text-ink-faint opacity-50 hover:opacity-100"
                      : "border-line bg-white text-ink-soft hover:text-ink"
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-[2px] shrink-0" style={{ background: g.color }} />
                <span>{tr(g.ko)}</span>
                {g.kind === "subj" && (
                  <span className="text-[10px] text-ink-faint">·</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 5 Agency Stacked Weight Bars */}
      <div className="space-y-4">
        {rows.map(({ k, a }) => {
          const g: Record<string, number> = {};
          for (const it of a.weights!.items) g[it.group] = (g[it.group] ?? 0) + it.w;
          const parts = GROUP_ORDER.filter((gk) => (g[gk] ?? 0) > 0).map((gk) => [gk, g[gk]] as const);

          return (
            <figure key={k} className="relative">
              <figcaption className="flex flex-wrap items-baseline justify-between gap-2 mb-1.5">
                <span className="font-semibold text-ink text-[14px]">{tr(a.name_ko)}</span>
                <span className="text-[11.5px] text-ink-muted">{tr(a.weights!.editions)}</span>
              </figcaption>

              <div
                className="flex h-8 w-full gap-[2px] rounded-md overflow-hidden bg-muted"
                role="img"
                aria-label={tr(
                  "{0} 가중치: {1}",
                  a.name_ko,
                  parts.map(([gk, w]) => tr("{0} {1}%", GROUP[gk]?.ko, w)).join(", "),
                )}
              >
                {parts.map(([gk, w]) => {
                  const dimmed = activeGroup != null && activeGroup !== gk;
                  return (
                    <div
                      key={gk}
                      onMouseEnter={() => setHoverInfo({ ag: k, gk, w })}
                      onMouseLeave={() => setHoverInfo(null)}
                      onClick={() => setActiveGroup((cur) => (cur === gk ? null : gk))}
                      className={`h-full flex items-center justify-center text-[11px] font-medium text-white num overflow-hidden cursor-pointer transition-opacity ${
                        dimmed ? "opacity-20" : "opacity-95 hover:opacity-100"
                      }`}
                      style={{ width: `${w}%`, background: GROUP[gk]?.color }}
                      title={tr("{0} {1}%", GROUP[gk]?.ko, Math.round(w * 10) / 10)}
                    >
                      {w >= 8 ? `${Math.round(w)}%` : ""}
                    </div>
                  );
                })}
              </div>

              {hoverInfo?.ag === k && (
                <div className="pointer-events-none absolute right-0 top-0 rounded-md border border-line bg-white px-2.5 py-1 text-[11.5px] shadow-[var(--shadow-popover)]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                    <span className="h-2 w-2 rounded-[2px]" style={{ background: GROUP[hoverInfo.gk]?.color }} />
                    {tr(GROUP[hoverInfo.gk]?.ko)}
                    <span className="num text-ink-soft">{(Math.round(hoverInfo.w * 10) / 10)}%</span>
                  </span>
                </div>
              )}

              <details className="mt-1.5 text-[12px]">
                <summary className="text-ink-muted hover:text-ink">
                  {tr("＋ 지표 {0}개", a.weights!.items.length)}
                </summary>
                <table className="data mt-1.5 max-w-xl">
                  <tbody>
                    {a.weights!.items.map((it) => (
                      <tr key={it.key}>
                        <td>
                          <span
                            className="inline-block h-2 w-2 rounded-[2px] mr-2"
                            style={{ background: GROUP[it.group]?.color }}
                          />
                          {tr(it.ko)}
                        </td>
                        <td className="text-ink-muted text-[11px]">{it.key}</td>
                        <td className="num text-right font-medium">{Math.round(it.w * 10) / 10}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {a.weights_note && <p className="text-ink-muted mt-1.5">{tr(a.weights_note)}</p>}
                {a.methodology_url && (
                  <a className="inline-block mt-1 underline text-ink" href={a.methodology_url}>
                    {tr("공식 방법론")}
                  </a>
                )}
              </details>
            </figure>
          );
        })}
      </div>

      <div className="mt-6 border-t border-line pt-4">
        <p className="font-semibold text-ink text-[14px]">{tr(meta.methodology.leiden.name_ko)}</p>
        <p className="mt-1 text-[13px] text-ink-soft max-w-2xl">{tr(meta.methodology.leiden.weights_note)}</p>
      </div>

      <Notes>
        <p>
          {tr(
            "가중치는 평가기관이 공식 방법론 페이지에 밝힌 값을 옮겼고, 지표를 성격별로 묶은 것은 이 서비스의 분류다. 각 기관의 지표를 같은 기준으로 다시 평가하지 않는다.",
          )}
        </p>
        <p>{tr("ARWU 학문별 순위(GRAS)는 학문마다 가중치가 달라 한 막대로 그리지 않았다.")}</p>
      </Notes>
    </>
  );
}

function Timeline({ meta }: { meta: Meta }) {
  const { tr } = useTranslation();
  const items = Object.entries(meta.methodology)
    .filter(([k]) => ["arwu", "cwur", "leiden", "the", "joongang", "hankyung"].includes(k))
    .flatMap(([k, a]) => a.changes.map((c) => ({ ...c, ag: k, name: a.name_ko })))
    .sort((a, b) => a.edition - b.edition);

  return (
    <ol className="relative border-l border-line ml-2">
      {items.map((c, i) => (
        <li key={i} className="ml-4 pb-4">
          <span
            className={`absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full ${
              c.break ? "bg-warn" : "bg-line-strong"
            }`}
          />
          <p className="text-[13px] flex flex-wrap items-center gap-1.5">
            <b className="num text-ink">{c.edition}</b>
            <span className="text-ink-muted">{tr(c.name)}</span>
            {c.break && (
              <span className="rounded bg-warn-soft px-1.5 py-0.5 text-[10.5px] font-medium text-warn">
                {tr("시계열 단절")}
              </span>
            )}
          </p>
          <p className="mt-0.5 text-[13.5px] text-ink-soft">{tr(c.ko)}</p>
        </li>
      ))}
    </ol>
  );
}

function SameUniv({ meta }: { meta: Meta }) {
  const { tr } = useTranslation();
  const nav = useNavigate();
  const { data: corr } = useData<Corr[]>("analysis/rank_correlation.json");
  const { data: search } = useData<SearchRow[]>("search.json");
  const [ed, setEd] = useState<string | null>(null);
  const [pair, setPair] = useState("arwu|the");
  const names = useMemo(() => new Map((search ?? []).map((s) => [s[0], s])), [search]);

  if (!corr || !search) return <Loading />;

  const pairs = [...new Set(corr.map((x) => x.pair.join("|")))];
  const pk = pairs.includes(pair) ? pair : pairs[0];
  const cs = corr.filter((x) => x.pair.join("|") === pk);
  if (!cs.length) return <Empty>{tr("비교할 공통 표본이 없다.")}</Empty>;

  const c = cs.find((x) => String(x.edition) === ed) ?? cs.at(-1)!;
  const [A1, A2] = c.pair.map((x) => AGENCY_LABEL[x]);
  const pts = c.pts.map(([id, a, b]) => ({
    id,
    a,
    b,
    kr: names.get(id)?.[3] === "KR",
    name: names.get(id)?.[1] ?? names.get(id)?.[2] ?? id,
    iso: names.get(id)?.[3] ?? null,
  }));
  const gaps = [...pts]
    .sort((x, y) => Math.abs(Math.log(y.b / y.a)) - Math.abs(Math.log(x.b / x.a)))
    .slice(0, 10);

  return (
    <>
      <div className="flex flex-wrap items-end gap-3 mb-4">
        <Select
          label={tr("비교")}
          value={pk}
          onChange={(v) => {
            setPair(v);
            setEd(null);
          }}
          options={pairs.map((k) => [k, k.split("|").map((x) => tr(AGENCY_LABEL[x])).join(" · ")] as [string, string])}
        />
        <Select
          label={tr("판")}
          value={String(c.edition)}
          onChange={setEd}
          options={[...cs].reverse().map((x) => [String(x.edition), tr("{0}년판", x.edition)])}
        />
        <div className="text-[14px] text-ink-soft pb-1">
          {tr("스피어만 순위 상관 ")}
          <b className="num text-ink text-[18px] font-semibold">{c.rho}</b>{" "}
          <span className="text-[12px] text-ink-muted">{tr("공통 {0}개 대학", c.n)}</span>
        </div>
      </div>

      <GapScatterChart
        mode="log"
        height={360}
        xAxisLabel={tr("{0} 순위", A1)}
        yAxisLabel={tr("{0} 순위", A2)}
        xTitle={tr(A1)}
        yTitle={tr(A2)}
        legendPrimary={tr("한국 대학")}
        legendSecondary={tr("해외 대학")}
        primaryColor="var(--s2)"
        secondaryColor="#94A3B8"
        ariaLabel={tr("평가기관 사이의 순위 상관")}
        onPick={(eid) => nav(`/u/${eid}`)}
        points={pts.map((p) => ({
          id: p.id,
          eid: p.id,
          name: p.name,
          x: p.a,
          y: p.b,
          xLabel: tr("{0}위", p.a),
          yLabel: tr("{0}위", p.b),
          primary: p.kr,
        }))}
      />

      <h3 className="mt-6 font-semibold text-ink text-[14.5px]">{tr("두 평가의 순위 차이가 큰 대학")}</h3>
      <div className="scroll-x">
        <table className="data mt-2 min-w-[480px]">
          <thead>
            <tr>
              <th>{tr("대학")}</th>
              <th>{tr("나라")}</th>
              <th className="text-right">{tr(A1)}</th>
              <th className="text-right">{tr(A2)}</th>
            </tr>
          </thead>
          <tbody>
            {gaps.map((p) => (
              <tr key={p.id}>
                <td>
                  <Link className="font-medium text-ink hover:text-accent hover:underline" to={`/u/${p.id}`}>
                    {tr(p.name)}
                  </Link>
                </td>
                <td className="text-ink-muted">{tr(countryName(meta, p.iso))}</td>
                <td className="num text-right">{p.a}</td>
                <td className="num text-right">{p.b}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Notes>
        <p>
          {tr(
            "같은 판 연도에 두 평가 모두에서 개별 순위(구간이 아닌 순위)를 받은 대학만 쓴다. 구간 순위는 순서를 정할 수 없어 뺐다. 두 축 모두 로그 눈금.",
          )}
        </p>
      </Notes>
    </>
  );
}

function KoreaTable({ meta }: { meta: Meta }) {
  const { tr } = useTranslation();
  const AGS = ["joongang", "hankyung", "arwu", "the", "cwur"].filter((a) => meta.agency_editions[a]?.length);
  const eds = AGS.map((a) => meta.agency_editions[a].at(-1)!);
  const { data: tabs } = useMany<RankRow[]>(AGS.map((a, i) => `rankings/${a}/${eds[i]}.json`));
  const { data: search } = useData<SearchRow[]>("search.json");

  if (tabs.length < AGS.length || tabs.some((t) => !t) || !search) return <Loading />;

  const names = new Map(search.map((s) => [s[0], s]));
  const maps = (tabs as RankRow[][]).map((t) => new Map(t.map((r) => [r.id, r])));
  const ids = [...new Set([...(tabs[0] as RankRow[]), ...((tabs[1] as RankRow[]) ?? [])].map((r) => r.id))];
  ids.sort(
    (x, y) =>
      (maps[0].get(x)?.lo ?? 999) - (maps[0].get(y)?.lo ?? 999) ||
      (maps[1]?.get(x)?.lo ?? 999) - (maps[1]?.get(y)?.lo ?? 999),
  );

  return (
    <>
      <div className="scroll-x">
        <table className="data min-w-[640px]">
          <thead>
            <tr>
              <th>{tr("대학")}</th>
              {AGS.map((a, i) => (
                <th key={a} className="text-right whitespace-nowrap">
                  {tr(AGENCY_LABEL[a])} {eds[i]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ids.slice(0, 40).map((id) => (
              <tr key={id}>
                <td className="whitespace-nowrap">
                  <Link className="font-medium text-ink hover:text-accent hover:underline" to={`/u/${id}`}>
                    {tr(names.get(id)?.[1] ?? id)}
                  </Link>
                </td>
                {maps.map((m, i) => (
                  <td key={i} className="num text-right">
                    {m.get(id)?.r ?? "–"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Notes>
        <p>
          {tr(
            "중앙일보는 종합평가 상위 30위만, 한경은 상위 114위만 공개한다. KAIST·POSTECH 등은 중앙일보 종합평가 대상이 아니다.",
          )}
        </p>
      </Notes>
    </>
  );
}

function BreakEffect({ meta }: { meta: Meta }) {
  const { tr } = useTranslation();
  const brks = meta.methodology.cwur.changes.filter((c) => c.break).map((c) => c.edition);
  const [ed, setEd] = useState(String(brks.at(-1)));
  const { data: tabs } = useMany<RankRow[]>([`rankings/cwur/${Number(ed) - 1}.json`, `rankings/cwur/${ed}.json`]);
  const { data: search } = useData<SearchRow[]>("search.json");

  if (!tabs[0] || !tabs[1] || !search) return <Loading />;

  const names = new Map(search.map((s) => [s[0], s]));
  const prev = new Map(tabs[0].filter((r) => r.lo && r.hi === r.lo).map((r) => [r.id, r.lo!]));
  const moves = tabs[1]
    .filter((r) => r.lo && r.hi === r.lo && prev.has(r.id) && prev.get(r.id)! <= 500)
    .map((r) => ({ id: r.id, a: prev.get(r.id)!, b: r.lo!, d: prev.get(r.id)! - r.lo! }))
    .sort((x, y) => Math.abs(y.d) - Math.abs(x.d))
    .slice(0, 12);

  return (
    <>
      <Select
        label={tr("CWUR 방법론이 바뀐 판")}
        value={ed}
        onChange={setEd}
        options={brks.map((b) => [String(b), `${b - 1} → ${b}`])}
      />
      <p className="mt-2 text-[13px] text-ink-soft">
        {tr(meta.methodology.cwur.changes.find((c) => String(c.edition) === ed)?.ko)}
      </p>
      <div className="scroll-x">
        <table className="data mt-3 min-w-[480px]">
          <thead>
            <tr>
              <th>{tr("대학")}</th>
              <th>{tr("나라")}</th>
              <th className="text-right">{Number(ed) - 1}</th>
              <th className="text-right">{ed}</th>
              <th className="text-right">{tr("차이")}</th>
            </tr>
          </thead>
          <tbody>
            {moves.map((m) => (
              <tr key={m.id}>
                <td>
                  <Link className="font-medium text-ink hover:text-accent hover:underline" to={`/u/${m.id}`}>
                    {tr(names.get(m.id)?.[1] ?? names.get(m.id)?.[2])}
                  </Link>
                </td>
                <td className="text-ink-muted">{tr(countryName(meta, names.get(m.id)?.[3] ?? null))}</td>
                <td className="num text-right">{m.a}</td>
                <td className="num text-right">{m.b}</td>
                <td className="text-right">
                  <Delta value={m.d} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function Methodology() {
  const { tr } = useTranslation();
  const [sp, setSp] = useSearchParams();
  const tab = sp.get("tab") ?? "weights";
  const { data: meta } = useData<Meta>("meta.json");

  return (
    <div>
      <PageHead
        title={tr("평가기관 방법론")}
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
            ariaLabel={tr("방법론 탭")}
            items={[
              { value: "weights", label: "지표와 가중치" },
              { value: "compare", label: "같은 대학, 다른 평가" },
              { value: "changes", label: "방법론 변경의 역사" },
            ]}
          />
        }
      />

      {!meta ? (
        <Loading />
      ) : tab === "weights" ? (
        <Section title={tr("평가기관별 지표 가중치")}>
          <Weights meta={meta} />
        </Section>
      ) : tab === "compare" ? (
        <>
          <Section title={tr("평가기관 사이의 순위 상관")}>
            <SameUniv meta={meta} />
          </Section>
          <Section title={tr("한국 대학, 국내 평가와 국제 평가")}>
            <KoreaTable meta={meta} />
          </Section>
        </>
      ) : (
        <>
          <Section title={tr("방법론 변경 연표")}>
            <Timeline meta={meta} />
          </Section>
          <Section title={tr("방법론이 바뀐 해에 순위가 크게 움직인 대학 (CWUR)")}>
            <BreakEffect meta={meta} />
          </Section>
        </>
      )}
    </div>
  );
}
