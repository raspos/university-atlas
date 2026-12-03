import { useState } from "react";
import { Loading, Section, Select } from "./ui";
import { useData } from "../lib/data";
import { MODEL_KO, type Indicator } from "../lib/atlas";

type Coverage = { year: number; indicators: Indicator[]; universities: { unit: string; name: string; available: number; required: number; coverage: number; evaluated: boolean; reason: string | null; missing: string[]; ror: string | null; oa_works: number | null }[] };
type Versions = { status: string; model_version: string; algorithm_sha256: string; snapshot_date: string; evaluation_year: number; candidate_universities: number; evaluated_universities: number; required_indicators: number; openalex_collected_at: string; openalex_gate: { coverage: number }; publication_windows: Record<string, number[]>;
  sources: { id: string; name: string; path: string; sha256: string; url: string | null; license: string }[];
  models: Record<string, { n: number; complete_cases_pct: number; candidate_coverage_pct: number; same_as: string | null }>;
  formulas: Record<string, string>; limits: string[]; runtime?: Record<string, string>; numeric_storage?: string };

export default function AtlasReproducibility() {
  const { data: C, error: coverageError } = useData<Coverage>("atlas/coverage.json");
  const { data: V, error: versionError } = useData<Versions>("atlas/reproducibility.json");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  if (coverageError || versionError) return <p className="py-5 text-[14px] text-burgundy" role="status">데이터 충족률·버전 정보를 불러오지 못했습니다. 새로고침 후 다시 확인해주세요.</p>;
  if (!C || !V) return <Loading />;
  const rows = C.universities.filter(u => (!query || u.name.includes(query)) && (!status || u.evaluated === (status === "included"))).sort((a, b) => a.name.localeCompare(b.name, "ko"));
  const indicatorNames = Object.fromEntries(C.indicators.map(i => [i.key, i.ko]));
  return <Section title="데이터 충족률·버전·재현성" id="reproducibility">
    <p className="text-[14px] text-ink-soft"><b className="text-burgundy">BETA · 연구용</b> · {V.model_version} · 스냅샷 {V.snapshot_date} · {V.evaluation_year}년 공시 기준</p>
    <p className="mt-2 text-[14px]">일반대학 평가 단위 {V.candidate_universities}곳 중 {V.evaluated_universities}곳 평가. 포함 대학은 모두 핵심 지표 {V.required_indicators}/{V.required_indicators}개를 확보했습니다. 지표 충족률 100%여도 재학생 규모 등 대상 선정 기준에 따라 제외될 수 있습니다.</p>
    <details className="mt-4" open><summary className="text-[15px] font-bold text-navy">대학별 자료 확인</summary>
      <div className="mt-3 flex flex-wrap gap-3"><label className="flex flex-col gap-1 text-[12px] text-ink-muted">충족률 대학 검색<input className="h-9 w-48 rounded border border-ivory-line bg-white px-2 text-[14px] text-ink" value={query} onChange={e => setQuery(e.target.value)} placeholder="대학 이름" /></label><Select label="평가 대상 여부" value={status} onChange={setStatus} options={[["", "전체"], ["included", "포함"], ["excluded", "제외"]]} /></div>
      <p className="mt-2 text-[12px] text-ink-muted">{rows.length}곳 · 피인용 50편 미만은 비율 지표를 계산하지 않습니다. 논문 수가 0인 관측과 ROR·집계 미확보를 구분합니다.</p>
      <div className="scroll-x mt-3 max-h-[450px]"><table className="data min-w-[760px]" id="coverage-table"><thead><tr><th>대학</th><th>핵심 지표</th><th>충족률</th><th>대상</th><th>최근 논문</th><th>미확보·제외 사유</th></tr></thead><tbody>{rows.map(u => <tr key={u.unit}><td className="whitespace-nowrap">{u.name}</td><td className="num">{u.available}/{u.required}</td><td className="num">{u.coverage.toFixed(1)}%</td><td>{u.evaluated ? "포함" : "제외"}</td><td>{u.oa_works != null ? `${u.oa_works.toLocaleString()}편` : !u.ror ? "ROR 미연결" : "집계 미확보"}</td><td className="text-[13px]">{u.reason ?? "필수 자료 충족"}{u.missing.length > 0 && <details className="mt-1"><summary className="underline">미확보 지표 {u.missing.length}개</summary><p>{u.missing.map(k => indicatorNames[k]).join(" · ")}</p></details>}</td></tr>)}</tbody></table></div>
    </details>
    <details className="mt-5"><summary className="text-[15px] font-bold text-navy">모형별 평가 대상과 충족률</summary><div className="scroll-x mt-2"><table className="data min-w-[520px]"><thead><tr><th>모형</th><th>평가 대학</th><th>포함 대학 지표 충족률</th><th>전체 후보 대비</th></tr></thead><tbody>{Object.entries(V.models).map(([key, item]) => <tr key={key}><td>{MODEL_KO[key]}{item.same_as && " (CONSENSUS와 동일)"}</td><td>{item.n}</td><td>{item.complete_cases_pct}%</td><td>{item.candidate_coverage_pct}%</td></tr>)}</tbody></table></div><p className="mt-2 text-[13px] text-ink-soft">전체 후보 대비 비율은 {V.candidate_universities}곳이 분모입니다. 피인용 적용 게이트 {(100 * V.openalex_gate.coverage).toFixed(1)}%는 다른 핵심 지표를 모두 충족한 대학이 분모여서 서로 다른 값입니다.</p></details>
    <details className="mt-5"><summary className="text-[15px] font-bold text-navy">계산식과 원천 데이터 버전</summary>
      <div className="mt-3 space-y-3 text-[14px] text-ink-soft">{Object.entries(V.formulas).map(([key, formula]) => <p key={key}>{formula}</p>)}<p>지표별 평균·표준편차·윈저라이징 경계·금액 중앙값은 model.json의 transform_params·money_medians에 기록합니다.</p><p>OpenAlex 수집 시각(UTC): {V.openalex_collected_at} · 논문 기간 {Object.keys(V.publication_windows).join(", ")}.</p>
        <p>알고리즘 SHA-256 <code className="break-all text-[13px]">{V.algorithm_sha256}</code></p>
        {V.numeric_storage && <p>{V.numeric_storage}</p>}{V.runtime && <p>재현 환경: {Object.entries(V.runtime).map(([name, version]) => `${name} ${version}`).join(" · ")}</p>}
        {V.sources.map(source => <div key={source.id} className="rounded border border-ivory-line p-3"><p className="font-medium text-navy">{source.url ? <a className="underline" href={source.url}>{source.name}</a> : source.name}</p><p>{source.license}</p><p className="break-all text-[13px]">재현 파일: {source.path}</p><code className="break-all text-[12px]">SHA-256 {source.sha256}</code></div>)}
        <ul className="list-disc pl-4 space-y-1">{V.limits.map(limit => <li key={limit}>{limit}</li>)}</ul>
        <p className="flex flex-wrap gap-3"><a href="./data/atlas/reproducibility.json" download className="underline">버전·출처 JSON</a><a href="./data/atlas/coverage.json" download className="underline">대학별 충족률 JSON</a><a href="./data/atlas/model.json" download className="underline">모형·표준화 모수 JSON</a></p>
      </div>
    </details>
  </Section>;
}
