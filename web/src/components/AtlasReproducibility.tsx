import { useTranslation, translate, Link } from "../lib/i18n";
import { useState } from "react";
import { Loading, Notes, SearchInput, Section, Select } from "./ui";
import { useData } from "../lib/data";
import { MODEL_KO, type Indicator } from "../lib/atlas";

type Coverage = {
  year: number;
  indicators: Indicator[];
  universities: {
    unit: string;
    name: string;
    available: number;
    required: number;
    coverage: number;
    evaluated: boolean;
    reason: string | null;
    missing: string[];
    ror: string | null;
    oa_works: number | null;
  }[];
};

type Versions = {
  status: string;
  model_version: string;
  algorithm_sha256: string;
  snapshot_date: string;
  evaluation_year: number;
  candidate_universities: number;
  evaluated_universities: number;
  required_indicators: number;
  openalex_collected_at: string;
  openalex_gate: { coverage: number };
  publication_windows: Record<string, number[]>;
  sources: { id: string; name: string; path: string; sha256: string; url: string | null; license: string }[];
  models: Record<string, { n: number; complete_cases_pct: number; candidate_coverage_pct: number; same_as: string | null }>;
  formulas: Record<string, string>;
  limits: string[];
  runtime?: Record<string, string>;
  numeric_storage?: string;
};

export default function AtlasReproducibility() {
  const { tr } = useTranslation();
  const { data: C, error: coverageError } = useData<Coverage>("atlas/coverage.json");
  const { data: V, error: versionError } = useData<Versions>("atlas/reproducibility.json");
  const { data: identities } = useData<{ unit:string; eid:string }[]>("atlas21/identity.json");
  const ids = new Map((identities ?? []).map(i=>[i.unit,i.eid]));
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [tableOpen, setTableOpen] = useState(false);

  if (coverageError || versionError) {
    return (
      <p className="py-5 text-[13.5px] text-down" role="status">
        {tr("데이터 충족률·버전 정보를 불러오지 못했습니다. 새로고침 후 다시 확인해주세요.")}
      </p>
    );
  }
  if (!C || !V) return <Loading />;

  const rows = C.universities
    .filter(
      (u) =>
        (!query ||
          [u.name, translate("en", u.name)].some((name) =>
            name.toLocaleLowerCase().includes(query.toLocaleLowerCase()),
          )) &&
        (!status || u.evaluated === (status === "included")),
    )
    .sort((a, b) => a.name.localeCompare(b.name, "ko"));

  const indicatorNames = Object.fromEntries(C.indicators.map((i) => [i.key, i.ko]));
  const evalPct = (100 * V.evaluated_universities) / (V.candidate_universities || 1);
  const showTable = tableOpen || Boolean(query || status);

  return (
    <Section
      title={tr("데이터 충족률·재현성")}
      id="reproducibility"
      sub={
        <span className="num">
          {V.model_version} · {V.snapshot_date} · {tr("연구용")} · {tr("보존된 193개 후보 기준 · 공식 2025 모집단은 베타에서 별도 공개")}
        </span>
      }
    >
      {/* Visual Coverage Bar */}
      <div className="rounded-lg border border-line bg-subtle/60 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-[13px] mb-2">
          <span className="font-medium text-ink">
            {tr("평가 포함 {0} / {1}개 대학", V.evaluated_universities, V.candidate_universities)}
            <span className="num ml-1.5 text-accent">({evalPct.toFixed(1)}%)</span>
          </span>
          <span className="num text-[12px] text-ink-muted">
            {tr("핵심 지표 {0}/{1}개 충족", V.required_indicators, V.required_indicators)}
          </span>
        </div>
        <div className="flex h-2.5 w-full rounded-full overflow-hidden bg-line">
          <div className="h-full bg-accent" style={{ width: `${evalPct}%` }} />
        </div>
        <div className="mt-2 flex flex-wrap justify-between gap-2 text-[12px] text-ink-muted">
          <span>
            <span className="inline-block h-2 w-2 rounded-full bg-accent mr-1.5" />
            {tr("포함 {0}곳", V.evaluated_universities)}
          </span>
          <span>
            <span className="inline-block h-2 w-2 rounded-full bg-line-strong mr-1.5" />
            {tr("제외 {0}곳", V.candidate_universities - V.evaluated_universities)}
          </span>
        </div>
      </div>

      {/* Collapsible University Coverage Lookup */}
      <div className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            aria-expanded={showTable}
            onClick={() => setTableOpen((v) => !v)}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line-strong/80 bg-white px-3 text-[12.5px] font-medium text-ink hover:border-ink-muted transition-colors"
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 12 12"
              fill="none"
              aria-hidden="true"
              className={`transition-transform duration-150 ${showTable ? "rotate-90" : ""}`}
            >
              <path d="M4.5 2.5L8 6L4.5 9.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>{tr("대학별 자료 확인")}</span>
            <span className="num text-ink-muted">({rows.length})</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <SearchInput value={query} onChange={setQuery} placeholder={tr("대학 검색")} className="w-44" />
            <Select
              label={tr("평가 대상 여부")}
              hideLabel
              value={status}
              onChange={setStatus}
              options={[
                ["", "전체"],
                ["included", "포함"],
                ["excluded", "제외"],
              ]}
            />
          </div>
        </div>

        {showTable && (
          <div className="mt-3">
            <p className="mb-2 text-[12px] text-ink-muted">
              {tr(
                "{0}곳 · 피인용 50편 미만은 비율 지표를 계산하지 않습니다. 논문 수가 0인 관측과 ROR·집계 미확보를 구분합니다.",
                rows.length,
              )}
            </p>
            <div className="scroll-x rounded-lg border border-line bg-white max-h-[460px]">
              <table className="data min-w-[740px]" id="coverage-table">
                <thead className="sticky top-0 z-10 bg-white">
                  <tr>
                    <th>{tr("대학")}</th>
                    <th className="text-right">{tr("핵심 지표")}</th>
                    <th className="text-right">{tr("충족률")}</th>
                    <th>{tr("대상")}</th>
                    <th className="text-right">{tr("최근 논문")}</th>
                    <th>{tr("미확보·제외 사유")}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((u) => (
                    <tr key={u.unit}>
                      <td className="whitespace-nowrap font-medium text-ink">{ids.get(u.unit) ? <Link className="underline" to={`/u/${ids.get(u.unit)}`}>{tr(u.name)}</Link> : tr(u.name)}</td>
                      <td className="num text-right text-ink-soft">
                        {u.available}/{u.required}
                      </td>
                      <td className="num text-right text-ink-soft">{u.coverage.toFixed(1)}%</td>
                      <td className="whitespace-nowrap">
                        <span
                          className={`inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${
                            u.evaluated ? "bg-up-soft text-up" : "bg-muted text-ink-muted"
                          }`}
                        >
                          {tr(u.evaluated ? "포함" : "제외")}
                        </span>
                      </td>
                      <td className="num text-right whitespace-nowrap text-ink-soft">
                        {u.oa_works != null
                          ? tr("{0}편", u.oa_works.toLocaleString())
                          : !u.ror
                            ? tr("ROR 미연결")
                            : tr("집계 미확보")}
                      </td>
                      <td className="text-[12.5px] text-ink-soft">
                        <span>{tr(u.reason ?? "필수 자료 충족")}</span>
                        {u.missing.length > 0 && (
                          <details className="mt-1">
                            <summary className="text-[11.5px] text-ink-muted underline">
                              {tr("미확보 지표 {0}개", u.missing.length)}
                            </summary>
                            <p className="mt-0.5 text-[11.5px] text-ink-muted">
                              {u.missing.map((k) => tr(indicatorNames[k])).join(" · ")}
                            </p>
                          </details>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Collapsible Model Coverage & Formulas */}
      <Notes label={tr("모형별 평가 대상과 충족률")}>
        <div className="scroll-x mt-2">
          <table className="data min-w-[500px]">
            <thead>
              <tr>
                <th>{tr("모형")}</th>
                <th className="text-right">{tr("평가 대학")}</th>
                <th className="text-right">{tr("포함 대학 지표 충족률")}</th>
                <th className="text-right">{tr("전체 후보 대비")}</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(V.models).map(([key, item]) => (
                <tr key={key}>
                  <td>
                    {tr(MODEL_KO[key])}
                    {item.same_as && tr(" (CONSENSUS와 동일)")}
                  </td>
                  <td className="num text-right">{item.n}</td>
                  <td className="num text-right">{item.complete_cases_pct}%</td>
                  <td className="num text-right">{item.candidate_coverage_pct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Notes>

      <Notes label={tr("계산식과 원천 데이터 버전")}>
        <div className="space-y-2.5 pt-1">
          {Object.entries(V.formulas).map(([key, formula]) => (
            <p key={key}>{tr(formula)}</p>
          ))}
          <p>
            {tr(
              "OpenAlex 수집 시각(UTC): {0} · 논문 기간 {1}.",
              V.openalex_collected_at,
              Object.keys(V.publication_windows).join(", "),
            )}
          </p>
          <p>
            {tr("알고리즘 SHA-256 ")}
            <code className="break-all text-[12px] text-ink">{V.algorithm_sha256}</code>
          </p>
          {V.numeric_storage && <p>{tr(V.numeric_storage)}</p>}
          {V.runtime && (
            <p>
              {tr(
                "재현 환경: {0}",
                Object.entries(V.runtime)
                  .map(([name, version]) => `${name} ${version}`)
                  .join(" · "),
              )}
            </p>
          )}
          <div className="grid gap-2 sm:grid-cols-2">
            {V.sources.map((source) => (
              <div key={source.id} className="rounded-md border border-line bg-white p-2.5 text-[12px]">
                <p className="font-medium text-ink">
                  {source.url ? (
                    <a className="underline" href={source.url}>
                      {tr(source.name)}
                    </a>
                  ) : (
                    tr(source.name)
                  )}
                </p>
                <p className="text-ink-soft">{tr(source.license).replace(/DataBrew/g, "databrew")}</p>
                <p className="break-all text-ink-muted mt-0.5">{source.path}</p>
                <code className="break-all text-[11px] text-ink-faint">SHA-256 {source.sha256}</code>
              </div>
            ))}
          </div>
          <ul className="list-disc pl-4 space-y-1">
            {V.limits.map((limit) => (
              <li key={limit}>{tr(limit)}</li>
            ))}
          </ul>
          <p className="flex flex-wrap gap-4 pt-1">
            <a href="./data/atlas/reproducibility.json" download className="underline text-ink">
              {tr("버전·출처 JSON")}
            </a>
            <a href="./data/atlas/coverage.json" download className="underline text-ink">
              {tr("대학별 충족률 JSON")}
            </a>
            <a href="./data/atlas/model.json" download className="underline text-ink">
              {tr("모형·표준화 모수 JSON")}
            </a>
          </p>
        </div>
      </Notes>
    </Section>
  );
}
