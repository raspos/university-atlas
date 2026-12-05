import { useTranslation, translate, Link } from "../lib/i18n";
import { Fragment, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import DomainBars, { DomainLegend } from "../components/DomainBars";
import AtlasEvidence, { type EvidenceTab } from "../components/AtlasEvidence";
import StabilityRangeBar from "../components/StabilityRangeBar";
import { Delta, Empty, Loading, Notes, SearchInput, Section, Segmented, Select } from "../components/ui";
import { DOMAINS, DOMAIN_KO, MODEL_KO, isPublic, typeOf, type Model, type Ranking, type Gap } from "../lib/atlas";
import { useData } from "../lib/data";
import Simulator from "./Simulator";

const GAP_NAMES: Record<string, string> = {
  hankyung_2025: "INUE·한경 2025",
  joongang_2026: "중앙일보 2026",
  joongang_2025: "중앙일보 2025",
  the_2026: "THE 2026",
  arwu_2026: "ARWU 2026",
  cwur_2026: "CWUR 2026",
};

const UNIVERSITY_TYPES = [
  { key: "", value: "", label: "전체", fullLabel: "전체 대학" },
  { key: "general", value: "일반", label: "일반대학", fullLabel: "종합·일반대학" },
  { key: "science", value: "과학기술 특성화", label: "과기특성화", fullLabel: "과학기술 특성화" },
  { key: "branch", value: "분교", label: "분교", fullLabel: "분교" },
];

export default function AtlasHome() {
  const { tr } = useTranslation();
  const { data: R } = useData<Ranking>("atlas/ranking.json");
  const { data: M } = useData<Model>("atlas/model.json");
  const { data: G } = useData<Gap>("atlas/gap.json");

  const [domain, setDomain] = useState("all");
  const [model, setModel] = useState("consensus");
  const [estab, setEstab] = useState("");
  const [cap, setCap] = useState("");
  const [region, setRegion] = useState("");
  const [q, setQ] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [limit, setLimit] = useState(50);
  const [params, setParams] = useSearchParams();
  const [evidence, setEvidence] = useState<{ unit: string; tab: EvidenceTab } | null>(null);
  const [gapKey, setGapKey] = useState("hankyung_2025");
  const [compare, setCompare] = useState("equal");

  const selectedType = UNIVERSITY_TYPES.find((t) => t.key === params.get("type")) ?? UNIVERSITY_TYPES[0];
  const kind = selectedType.value;

  const selectType = (key: string) => {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (key) next.set("type", key);
        else next.delete("type");
        return next;
      },
      { replace: true },
    );
    setEvidence(null);
    setLimit(50);
  };

  const typeRows = useMemo(() => {
    const domainScore = (u: Ranking["univ"][number]) => {
      const z = (M?.indicators ?? []).filter(i=>i.domain===domain).map(i=>u.z[i.key]);
      return 50+10*z.reduce((s,v)=>s+v,0)/(z.length||1);
    };
    const national = (R?.univ ?? []).map(u=>({u, s:domain==="all"?u.model_scores[model]:domainScore(u)})).sort((a,b)=>b.s-a.s);
    const ranks = new Map<string,number>();let last:number|null=null,rank=0;
    national.forEach(({u,s},i)=>{const v=Math.round(s*1e9);if(v!==last)rank=i+1;last=v;ranks.set(u.unit,rank);});
    const ordered = (R?.univ ?? [])
      .filter((u) => !kind || typeOf(u) === kind)
      .map((u) => ({ u, r: domain==="all" ? u.model_ranks[model] : ranks.get(u.unit)!, s: domain==="all" ? u.model_scores[model] : domainScore(u) }))
      .sort((a, b) => a.r - b.r);
    let previous: number | null = null;
    let typeRank = 0;
    return ordered.map((row, index) => {
      if (row.r !== previous) typeRank = index + 1;
      previous = row.r;
      return { ...row, typeRank };
    });
  }, [R, M, model, kind, domain]);

  const rows = useMemo(
    () =>
      typeRows.filter(
        ({ u }) =>
          (!estab || (estab === "pub" ? isPublic(u) : !isPublic(u))) &&
          (!cap || u.capital === cap) &&
          (!region || u.region === region) &&
          (!q ||
            [u.name, translate("en", u.name), ...(u.aliases ?? [])].some((name) =>
              name.toLocaleLowerCase().replace(/\s/g, "").includes(q.toLocaleLowerCase().replace(/\s/g, "")),
            )),
      ),
    [typeRows, estab, cap, region, q],
  );

  if (!R || !M) return <Loading />;

  const regions = [...new Set(R.univ.map((u) => u.region))].sort((a, b) => a.localeCompare(b, "ko"));
  const by = new Map(R.univ.map((u) => [u.unit, u]));
  const growth = R.univ
    .filter((u) => u.history[String(R.year - 1)] != null)
    .map((u) => ({ u, delta: u.history[String(R.year)] - u.history[String(R.year - 1)] }))
    .sort((a, b) => b.delta - a.delta);
  const maxGrowth = Math.max(1, ...(growth.slice(0, 6).map((g) => Math.abs(g.delta))));

  const gap = G?.[gapKey];
  const differences = [...(gap?.rows ?? [])].sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff)).slice(0, 5);
  const maxGapDiff = Math.max(1, ...differences.map((d) => Math.abs(d.diff)));

  const models = ["consensus", "equal", "pca", "entropy"];
  const sensitive = R.univ
    .filter((u) => u.rank <= 100)
    .map((u) => ({
      u,
      min: Math.min(...models.map((k) => u.model_ranks[k])),
      max: Math.max(...models.map((k) => u.model_ranks[k])),
    }))
    .sort((a, b) => b.max - b.min - (a.max - a.min))
    .slice(0, 6);

  const openEvidence = (unit: string, tab: EvidenceTab) =>
    setEvidence((current) => (current?.unit === unit && current.tab === tab ? null : { unit, tab }));

  const activeFilterCount = [estab, cap, region].filter(Boolean).length;
  const hasAnyFilter = Boolean(kind || estab || cap || region || q);
  const effectiveLimit = hasAnyFilter ? R.n : limit;

  const typeItems = UNIVERSITY_TYPES.map((t) => ({
    value: t.key,
    label: t.label,
    count: R.univ.filter((u) => !t.value || typeOf(u) === t.value).length,
  }));

  return (
    <div>
      {/* Compact Data-First Header */}
      <header className="pt-5 pb-3 border-b border-line">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.02em] text-ink leading-tight">
              {kind ? tr("{0} 경쟁력 순위", selectedType.fullLabel) : tr("대한민국 대학 경쟁력")}
            </h1>
            <p className="text-[12.5px] text-ink-muted num">
              {R.year} · {tr("{0}개 대학", R.n)} · {tr("{0}개 지표", M.indicators.length)} · {tr("연구용 모형")}
            </p>
          </div>
          <Link to="/method" className="text-[12.5px] text-ink-soft hover:text-ink underline shrink-0">
            {tr("평가 방법")} →
          </Link>
        </div>
      </header>

      <p className="mt-2 text-xs text-ink-muted">{tr("대학 유형은 교육부 2025년 4월 1일의 법적 분교 구분을 적용합니다.")}</p>
      <p className="mt-1 text-xs text-ink-muted">{tr("기존 153곳의 기본 점수·순위를 보존한 표입니다.")} <Link className="underline" to="/method/beta">{tr("공식 2025 모집단 189곳의 새 베타 비교")} →</Link></p>
      {/* Immediate Ranking Section */}
      <section id="ranking" className="pt-3 pb-6 border-b border-line" aria-label={tr("ATLAS INDEX 순위")}>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <Segmented
            value={selectedType.key}
            onChange={selectType}
            items={typeItems}
            ariaLabel={tr("대학 유형")}
          />

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <SearchInput
              value={q}
              onChange={setQ}
              placeholder={tr("대학 이름 검색")}
              className="flex-1 sm:w-48"
            />
            <Select
              label={tr("평가모형")}
              hideLabel
              value={model}
              onChange={(v) => {
                setModel(v);
                setEvidence(null);
              }}
              options={Object.keys(M.models)
                .filter((k) => k !== "consensus_size" && k !== "objective")
                .map((k) => [k, MODEL_KO[k]])}
            />
            <Select label={tr("평가 영역")} hideLabel value={domain} onChange={setDomain} options={[["all",tr("종합")],...DOMAINS.map(d=>[d,tr(DOMAIN_KO[d])] as [string,string])]} />
            <button
              type="button"
              aria-expanded={showFilters}
              onClick={() => setShowFilters((v) => !v)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-[12.5px] transition-colors ${
                showFilters || activeFilterCount > 0
                  ? "border-ink bg-muted text-ink font-medium"
                  : "border-line-strong/80 bg-white text-ink-soft hover:text-ink"
              }`}
            >
              <span>{tr("필터")}</span>
              {activeFilterCount > 0 && (
                <span className="num inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-ink text-white text-[10.5px] px-1">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {(showFilters || activeFilterCount > 0) && (
          <div className="mt-2.5 flex flex-wrap items-end gap-3 rounded-lg border border-line bg-subtle p-3">
            <Select
              label={tr("설립")}
              value={estab}
              onChange={setEstab}
              options={[
                ["", "전체"],
                ["pub", "국공립"],
                ["priv", "사립"],
              ]}
            />
            <Select
              label={tr("소재지")}
              value={cap}
              onChange={setCap}
              options={[
                ["", "전체"],
                ["수도권", "수도권"],
                ["비수도권", "비수도권"],
              ]}
            />
            <Select
              label={tr("지역")}
              value={region}
              onChange={setRegion}
              options={[["", "전체"], ...regions.map((r) => [r, r] as [string, string])]}
            />
            {hasAnyFilter && (
              <button
                type="button"
                className="h-8 px-2.5 text-[12.5px] text-ink-soft hover:text-ink underline ml-auto"
                onClick={() => {
                  selectType("");
                  setEstab("");
                  setCap("");
                  setRegion("");
                  setQ("");
                }}
              >
                {tr("초기화")}
              </button>
            )}
          </div>
        )}

        <div className="mt-3 mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[12px] text-ink-muted">
          <div className="flex items-center gap-2">
            <span className="num">
              {domain==="all" ? MODEL_KO[model] : tr(DOMAIN_KO[domain])} · {Math.min(rows.length, effectiveLimit)} / {rows.length}
            </span>
            {hasAnyFilter && !showFilters && (
              <button
                type="button"
                className="text-ink-soft hover:text-ink underline"
                onClick={() => {
                  selectType("");
                  setEstab("");
                  setCap("");
                  setRegion("");
                  setQ("");
                }}
              >
                {tr("초기화")}
              </button>
            )}
          </div>
          <div className="hidden md:block">
            <DomainLegend />
          </div>
        </div>

        <div className="border-t border-line">
          <table id="atlas-ranking-table" className="data atlas-ranking-table">
            <caption className="sr-only">
              {tr("ATLAS INDEX {0} 경쟁력 순위", selectedType.fullLabel)}
            </caption>
            <thead className="sticky top-14 z-10 bg-white/95 backdrop-blur-sm">
              <tr>
                <th className="w-12 sm:w-14">{tr(kind ? "유형 내" : "순위")}</th>
                <th>{tr("대학")}</th>
                <th className="w-20 sm:w-28">{tr("점수")}</th>
                <th className="w-12 sm:w-16 text-right">{tr("전년")}</th>
                <th className="hidden md:table-cell w-[160px]">{tr("영역")}</th>
                <th className="hidden lg:table-cell w-28">{tr("유형")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, effectiveLimit).map(({ u, r, s, typeRank }) => {
                const scorePct = Math.max(4, Math.min(100, ((s - 20) / 70) * 100));
                const isEvOpen = evidence?.unit === u.unit;
                return (
                  <Fragment key={u.unit}>
                    <tr data-unit={u.unit} className={isEvOpen ? "bg-subtle" : undefined}>
                      <td className="num font-semibold text-ink">{kind ? typeRank : r}</td>
                      <td>
                        <div className="flex items-baseline gap-2 min-w-0">
                          {u.eid ? (
                            <Link to={`/u/${u.eid}`} className="font-medium text-ink hover:text-accent hover:underline truncate">
                              {tr(u.name)}
                            </Link>
                          ) : (
                            <span className="font-medium text-ink truncate">{tr(u.name)}</span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 text-[11.5px] text-ink-muted">
                          {kind && <span className="num">{tr("전체 {0}위", r)} ·</span>}
                          <span>
                            {tr(u.region)} · {tr(u.estab)}
                          </span>
                          <button
                            type="button"
                            className="md:hidden text-ink-soft hover:text-ink underline"
                            aria-label={tr("{0} 영역 근거", u.name)}
                            aria-expanded={isEvOpen && evidence.tab === "domains"}
                            onClick={() => openEvidence(u.unit, "domains")}
                          >
                            {tr("근거")}
                          </button>
                        </div>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="group/sc inline-flex items-center gap-2 py-1 text-left"
                          aria-label={tr("{0} 점수 근거", u.name)}
                          aria-expanded={isEvOpen && evidence.tab === "score"}
                          onClick={() => openEvidence(u.unit, domain==="all" ? "score" : "domains")}
                        >
                          <span className="num font-medium text-ink group-hover/sc:text-accent underline decoration-line-strong underline-offset-4">
                            <span title={s.toFixed(2)}>{s.toFixed(1)}</span>
                          </span>
                          <span className="hidden sm:inline-block h-1.5 w-11 rounded-full bg-muted overflow-hidden">
                            <span
                              className="block h-full rounded-full bg-accent/80"
                              style={{ width: `${scorePct}%` }}
                            />
                          </span>
                        </button>
                      </td>
                      <td className="text-right">
                        <button type="button" className="py-1 px-1 rounded hover:bg-muted" onClick={() => openEvidence(u.unit, "change")}
                          title={domain!=="all" ? tr("영역별 전년 순위는 미산출입니다.") : u.previous?.[model]?.reason ? tr(u.previous[model].reason === "lineage_break" ? "통합에 따른 시계열 단절" : u.previous[model].newly_eligible ? "평가 기준 신규 충족" : "전년 필수 지표 누락") : tr("전체 평가 대상 기준 순위 변화")}>
                          <Delta value={domain==="all" ? u.previous?.[model]?.delta ?? null : null} isNew={domain==="all" && (u.previous?.[model]?.newly_eligible ?? false)} />
                        </button>
                      </td>
                      <td className="hidden md:table-cell">
                        <button
                          type="button"
                          className="py-1 rounded hover:opacity-90 transition-opacity"
                          aria-label={tr("{0} 영역 근거", u.name)}
                          onClick={() => openEvidence(u.unit, "domains")}
                        >
                          <DomainBars d={u.domains} compact />
                        </button>
                      </td>
                      <td className="hidden lg:table-cell text-[12px] text-ink-muted">{tr(typeOf(u))}</td>
                    </tr>
                    {isEvOpen && evidence && (
                      <tr>
                        <td colSpan={6} className="!p-0 border-b border-line">
                          <AtlasEvidence
                            u={u}
                            model={M}
                            selected={model}
                            tab={evidence.tab}
                            onTab={(tab) => setEvidence({ unit: u.unit, tab })}
                            onClose={() => setEvidence(null)}
                          />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
          {rows.length === 0 && <Empty>{tr("조건에 맞는 대학이 없습니다.")}</Empty>}
        </div>

        {rows.length > effectiveLimit && (
          <button
            type="button"
            className="mt-3 w-full h-9 rounded-md border border-line bg-subtle/60 text-[13px] font-medium text-ink-soft hover:text-ink hover:bg-muted transition-colors"
            onClick={() => setLimit(R.n)}
          >
            {tr("전체 {0}곳 보기", rows.length)}
          </button>
        )}

        <Notes>
          <p>{tr(M.models[model].desc)}</p>
          <p>
            {tr(
              "평판·수상은 원자료가 없어 제외했습니다. 핵심 지표가 없거나 정원내 재학생 {0}명 미만인 {1}곳의 사유와 대학별 데이터 충족률은 평가 방법에서 공개합니다.",
              M.min_students,
              M.n_excluded,
            )}
          </p>
        </Notes>
      </section>

      {/* Analytical Highlights Grid: Momentum & Agency Gap */}
      <div className="grid gap-8 md:grid-cols-2 border-b border-line py-6">
        <section id="year-momentum" className="min-w-0">
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <div className="flex items-baseline gap-2">
              <h2 className="text-[15px] font-semibold text-ink">{tr("{0} 점수 상승", R.year)}</h2>
              <span className="text-[12px] text-ink-muted num">{R.year - 1}→{R.year}</span>
            </div>
            <Link className="text-[12.5px] text-ink-soft hover:text-ink underline shrink-0" to="/momentum?span=1">
              {tr("상승 순위")} →
            </Link>
          </div>
          <ol className="divide-y divide-line">
            {growth.slice(0, 6).map(({ u, delta }) => (
              <li key={u.unit} className="flex items-center gap-3 py-2 text-[13.5px]">
                <span className="min-w-0 flex-1 truncate">
                  {u.eid ? (
                    <Link className="text-ink hover:text-accent hover:underline" to={`/u/${u.eid}`}>
                      {tr(u.name)}
                    </Link>
                  ) : (
                    tr(u.name)
                  )}
                </span>
                <span className="w-20 h-1.5 rounded-full bg-muted overflow-hidden shrink-0" aria-hidden="true">
                  <span
                    className="block h-full rounded-full bg-up"
                    style={{ width: `${Math.min(100, (Math.abs(delta) / maxGrowth) * 100)}%` }}
                  />
                </span>
                <span className="num w-14 text-right font-semibold text-up shrink-0">
                  +{delta.toFixed(2)}
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section id="ranking-gap" className="min-w-0">
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-[15px] font-semibold text-ink shrink-0">{tr("기존 평가와 차이")}</h2>
              {G && (
                <Select
                  label={tr("비교 평가")}
                  hideLabel
                  value={gapKey}
                  onChange={setGapKey}
                  options={Object.keys(G).map((k) => [k, GAP_NAMES[k] ?? k])}
                />
              )}
            </div>
            <Link to="/gap" className="text-[12.5px] text-ink-soft hover:text-ink underline shrink-0">
              {tr("평가 비교")} →
            </Link>
          </div>
          {gap && (
            <>
              <div className="mb-2 flex items-center gap-3 text-[12px] text-ink-muted num">
                <span>{tr("공통 {0}곳", gap.n)}</span>
                <span>·</span>
                <span>Spearman ρ {gap.spearman}</span>
              </div>
              <div className="divide-y divide-line">
                {differences.map((p) => {
                  const u = by.get(p.unit);
                  return (
                    <div key={p.unit} className="flex items-center gap-3 py-2 text-[13.5px]">
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-ink">
                          {u?.eid ? (
                            <Link to={`/u/${u.eid}`} className="hover:text-accent hover:underline">
                              {tr(u.name)}
                            </Link>
                          ) : (
                            tr(u?.name)
                          )}
                        </div>
                        <div className="num text-[11.5px] text-ink-muted">
                          {tr("기존 {0} → ATLAS {1}", p.agency_order, p.atlas_order)}
                        </div>
                      </div>
                      <span className="w-16 h-1.5 rounded-full bg-muted overflow-hidden shrink-0" aria-hidden="true">
                        <span
                          className={`block h-full rounded-full ${p.diff > 0 ? "bg-up" : "bg-down"}`}
                          style={{ width: `${Math.min(100, (Math.abs(p.diff) / maxGapDiff) * 100)}%` }}
                        />
                      </span>
                      <span
                        className={`num w-10 text-right font-semibold shrink-0 ${
                          p.diff > 0 ? "text-up" : "text-down"
                        }`}
                      >
                        {p.diff > 0 ? `+${p.diff}` : p.diff}
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </div>

      {/* Model Sensitivity Preview */}
      <Section
        id="weight-changes"
        title={tr("가중치 민감도")}
        sub={tr("TOP 100 중 모형 간 변동폭 상위")}
        right={
          <div className="flex items-center gap-3">
            <Select
              label={tr("비교 모형")}
              hideLabel
              value={compare}
              onChange={setCompare}
              options={models.filter((k) => k !== "consensus").map((k) => [k, MODEL_KO[k]])}
            />
            <Link to="/stability" className="text-[12.5px] text-ink-soft hover:text-ink underline shrink-0">
              {tr("신뢰도")} →
            </Link>
          </div>
        }
      >
        <div className="grid gap-x-8 gap-y-4 md:grid-cols-2 lg:grid-cols-3">
          {sensitive.map(({ u, min, max }) => (
            <div key={u.unit} className="rounded-lg border border-line bg-white p-3">
              <div className="flex items-baseline justify-between gap-2 text-[13.5px]">
                <span className="font-medium text-ink truncate">{tr(u.name)}</span>
                <span className="num text-[12.5px] shrink-0 text-ink-soft">
                  {u.rank} → <b className="text-warn">{u.model_ranks[compare]}</b>
                </span>
              </div>
              <div className="mt-2">
                <StabilityRangeBar
                  rank={u.rank}
                  p5={min}
                  p95={max}
                  modelRanks={u.model_ranks}
                  highlightModel={compare}
                  maxRank={R.n}
                />
              </div>
              <div className="mt-1 flex justify-between text-[11px] text-ink-muted num">
                <span>{tr("4개 모형 {0}–{1}위", min, max)}</span>
                <span>{tr("폭 {0}", max - min)}</span>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* Embedded Weight Simulator */}
      <Section
        id="my-ranking"
        title={tr("나만의 평가")}
        right={
          <Link className="text-[12.5px] text-ink-soft hover:text-ink underline" to="/simulator">
            {tr("TOP 30 전체 도구")} →
          </Link>
        }
      >
        <Simulator embedded show={10} />
      </Section>
    </div>
  );
}
