import { useTranslation, translate } from "../lib/i18n";
import { useState } from "react";
import { Loading, Section, Select } from "./ui";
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
    openalex_gate: {
        coverage: number;
    };
    publication_windows: Record<string, number[]>;
    sources: {
        id: string;
        name: string;
        path: string;
        sha256: string;
        url: string | null;
        license: string;
    }[];
    models: Record<string, {
        n: number;
        complete_cases_pct: number;
        candidate_coverage_pct: number;
        same_as: string | null;
    }>;
    formulas: Record<string, string>;
    limits: string[];
    runtime?: Record<string, string>;
    numeric_storage?: string;
};
export default function AtlasReproducibility() {
    const { tr } = useTranslation();
    const { data: C, error: coverageError } = useData<Coverage>("atlas/coverage.json");
    const { data: V, error: versionError } = useData<Versions>("atlas/reproducibility.json");
    const [query, setQuery] = useState("");
    const [status, setStatus] = useState("");
    if (coverageError || versionError)
        return <p className="py-5 text-[14px] text-burgundy" role="status">{tr("\uB370\uC774\uD130 \uCDA9\uC871\uB960\u00B7\uBC84\uC804 \uC815\uBCF4\uB97C \uBD88\uB7EC\uC624\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4. \uC0C8\uB85C\uACE0\uCE68 \uD6C4 \uB2E4\uC2DC \uD655\uC778\uD574\uC8FC\uC138\uC694.")}</p>;
    if (!C || !V)
        return <Loading />;
    const rows = C.universities.filter(u => (!query || [u.name, translate("en", u.name)].some(name => name.toLocaleLowerCase().includes(query.toLocaleLowerCase()))) && (!status || u.evaluated === (status === "included"))).sort((a, b) => a.name.localeCompare(b.name, "ko"));
    const indicatorNames = Object.fromEntries(C.indicators.map(i => [i.key, i.ko]));
    return <Section title={tr("\uB370\uC774\uD130 \uCDA9\uC871\uB960\u00B7\uBC84\uC804\u00B7\uC7AC\uD604\uC131")} id="reproducibility">
    <p className="text-[14px] text-ink-soft"><b className="text-burgundy">{tr("BETA \u00B7 \uC5F0\uAD6C\uC6A9")}</b> · {tr(V.model_version)}{tr(" \u00B7 \uC2A4\uB0C5\uC0F7 ")}{tr(V.snapshot_date)} · {tr(V.evaluation_year)}{tr("\uB144 \uACF5\uC2DC \uAE30\uC900")}</p>
    <p className="mt-2 text-[14px]">{tr("\uC77C\uBC18\uB300\uD559 \uD3C9\uAC00 \uB2E8\uC704 {0}\uACF3 \uC911 {1}\uACF3 \uD3C9\uAC00. \uD3EC\uD568 \uB300\uD559\uC740 \uBAA8\uB450 \uD575\uC2EC \uC9C0\uD45C {2}/{3}\uAC1C\uB97C \uD655\uBCF4\uD588\uC2B5\uB2C8\uB2E4. \uC9C0\uD45C \uCDA9\uC871\uB960 100%\uC5EC\uB3C4 \uC7AC\uD559\uC0DD \uADDC\uBAA8 \uB4F1 \uB300\uC0C1 \uC120\uC815 \uAE30\uC900\uC5D0 \uB530\uB77C \uC81C\uC678\uB420 \uC218 \uC788\uC2B5\uB2C8\uB2E4.", V.candidate_universities, V.evaluated_universities, V.required_indicators, V.required_indicators)}</p>
    <details className="mt-4" open><summary className="text-[15px] font-bold text-navy">{tr("\uB300\uD559\uBCC4 \uC790\uB8CC \uD655\uC778")}</summary>
      <div className="mt-3 flex flex-wrap gap-3"><label className="flex flex-col gap-1 text-[12px] text-ink-muted">{tr("\uCDA9\uC871\uB960 \uB300\uD559 \uAC80\uC0C9")}<input className="h-9 w-48 rounded border border-ivory-line bg-white px-2 text-[14px] text-ink" value={query} onChange={e => setQuery(e.target.value)} placeholder={tr("\uB300\uD559 \uC774\uB984")}/></label><Select label={tr("\uD3C9\uAC00 \uB300\uC0C1 \uC5EC\uBD80")} value={status} onChange={setStatus} options={[["", "전체"], ["included", "포함"], ["excluded", "제외"]]}/></div>
      <p className="mt-2 text-[12px] text-ink-muted">{tr("{0}\uACF3 \u00B7 \uD53C\uC778\uC6A9 50\uD3B8 \uBBF8\uB9CC\uC740 \uBE44\uC728 \uC9C0\uD45C\uB97C \uACC4\uC0B0\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uB17C\uBB38 \uC218\uAC00 0\uC778 \uAD00\uCE21\uACFC ROR\u00B7\uC9D1\uACC4 \uBBF8\uD655\uBCF4\uB97C \uAD6C\uBD84\uD569\uB2C8\uB2E4.", rows.length)}</p>
      <div className="scroll-x mt-3 max-h-[450px]"><table className="data min-w-[760px]" id="coverage-table"><thead><tr><th>{tr("\uB300\uD559")}</th><th>{tr("\uD575\uC2EC \uC9C0\uD45C")}</th><th>{tr("\uCDA9\uC871\uB960")}</th><th>{tr("\uB300\uC0C1")}</th><th>{tr("\uCD5C\uADFC \uB17C\uBB38")}</th><th>{tr("\uBBF8\uD655\uBCF4\u00B7\uC81C\uC678 \uC0AC\uC720")}</th></tr></thead><tbody>{tr(rows.map(u => <tr key={u.unit}><td className="whitespace-nowrap">{tr(u.name)}</td><td className="num">{tr(u.available)}/{tr(u.required)}</td><td className="num">{tr(u.coverage.toFixed(1))}%</td><td>{tr(u.evaluated ? "포함" : "제외")}</td><td>{tr(u.oa_works != null ? tr("{0}\uD3B8", u.oa_works.toLocaleString()) : !u.ror ? "ROR 미연결" : "집계 미확보")}</td><td className="text-[13px]">{tr(u.reason ?? "필수 자료 충족")}{tr(u.missing.length > 0 && <details className="mt-1"><summary className="underline">{tr("\uBBF8\uD655\uBCF4 \uC9C0\uD45C {0}\uAC1C", u.missing.length)}</summary><p>{tr(u.missing.map(k => indicatorNames[k]).map(item => tr(item)).join(" · "))}</p></details>)}</td></tr>))}</tbody></table></div>
    </details>
    <details className="mt-5"><summary className="text-[15px] font-bold text-navy">{tr("\uBAA8\uD615\uBCC4 \uD3C9\uAC00 \uB300\uC0C1\uACFC \uCDA9\uC871\uB960")}</summary><div className="scroll-x mt-2"><table className="data min-w-[520px]"><thead><tr><th>{tr("\uBAA8\uD615")}</th><th>{tr("\uD3C9\uAC00 \uB300\uD559")}</th><th>{tr("\uD3EC\uD568 \uB300\uD559 \uC9C0\uD45C \uCDA9\uC871\uB960")}</th><th>{tr("\uC804\uCCB4 \uD6C4\uBCF4 \uB300\uBE44")}</th></tr></thead><tbody>{tr(Object.entries(V.models).map(([key, item]) => <tr key={key}><td>{tr(MODEL_KO[key])}{tr(item.same_as && " (CONSENSUS와 동일)")}</td><td>{tr(item.n)}</td><td>{tr(item.complete_cases_pct)}%</td><td>{tr(item.candidate_coverage_pct)}%</td></tr>))}</tbody></table></div><p className="mt-2 text-[13px] text-ink-soft">{tr("\uC804\uCCB4 \uD6C4\uBCF4 \uB300\uBE44 \uBE44\uC728\uC740 {0}\uACF3\uC774 \uBD84\uBAA8\uC785\uB2C8\uB2E4. \uD53C\uC778\uC6A9 \uC801\uC6A9 \uAC8C\uC774\uD2B8 {1}%\uB294 \uB2E4\uB978 \uD575\uC2EC \uC9C0\uD45C\uB97C \uBAA8\uB450 \uCDA9\uC871\uD55C \uB300\uD559\uC774 \uBD84\uBAA8\uC5EC\uC11C \uC11C\uB85C \uB2E4\uB978 \uAC12\uC785\uB2C8\uB2E4.", V.candidate_universities, (100 * V.openalex_gate.coverage).toFixed(1))}</p></details>
    <details className="mt-5"><summary className="text-[15px] font-bold text-navy">{tr("\uACC4\uC0B0\uC2DD\uACFC \uC6D0\uCC9C \uB370\uC774\uD130 \uBC84\uC804")}</summary>
      <div className="mt-3 space-y-3 text-[14px] text-ink-soft">{tr(Object.entries(V.formulas).map(([key, formula]) => <p key={key}>{tr(formula)}</p>))}<p>{tr("\uC9C0\uD45C\uBCC4 \uD3C9\uADE0\u00B7\uD45C\uC900\uD3B8\uCC28\u00B7\uC708\uC800\uB77C\uC774\uC9D5 \uACBD\uACC4\u00B7\uAE08\uC561 \uC911\uC559\uAC12\uC740 model.json\uC758 transform_params\u00B7money_medians\uC5D0 \uAE30\uB85D\uD569\uB2C8\uB2E4.")}</p><p>{tr("OpenAlex \uC218\uC9D1 \uC2DC\uAC01(UTC): {0} \u00B7 \uB17C\uBB38 \uAE30\uAC04 {1}.", V.openalex_collected_at, Object.keys(V.publication_windows).map(item => tr(item)).join(", "))}</p>
        <p>{tr("\uC54C\uACE0\uB9AC\uC998 SHA-256 ")}<code className="break-all text-[13px]">{tr(V.algorithm_sha256)}</code></p>
        {tr(V.numeric_storage && <p>{tr(V.numeric_storage)}</p>)}{tr(V.runtime && <p>{tr("\uC7AC\uD604 \uD658\uACBD: {0}", Object.entries(V.runtime).map(([name, version]) => tr("{0} {1}", name, version)).map(item => tr(item)).join(" · "))}</p>)}
        {tr(V.sources.map(source => <div key={source.id} className="rounded border border-ivory-line p-3"><p className="font-medium text-navy">{tr(source.url ? <a className="underline" href={source.url}>{tr(source.name)}</a> : source.name)}</p><p>{tr(source.license)}</p><p className="break-all text-[13px]">{tr("\uC7AC\uD604 \uD30C\uC77C: {0}", source.path)}</p><code className="break-all text-[12px]">SHA-256 {tr(source.sha256)}</code></div>))}
        <ul className="list-disc pl-4 space-y-1">{tr(V.limits.map(limit => <li key={limit}>{tr(limit)}</li>))}</ul>
        <p className="flex flex-wrap gap-3"><a href="./data/atlas/reproducibility.json" download className="underline">{tr("\uBC84\uC804\u00B7\uCD9C\uCC98 JSON")}</a><a href="./data/atlas/coverage.json" download className="underline">{tr("\uB300\uD559\uBCC4 \uCDA9\uC871\uB960 JSON")}</a><a href="./data/atlas/model.json" download className="underline">{tr("\uBAA8\uD615\u00B7\uD45C\uC900\uD654 \uBAA8\uC218 JSON")}</a></p>
      </div>
    </details>
  </Section>;
}
