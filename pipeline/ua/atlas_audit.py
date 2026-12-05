"""ATLAS AUDIT: independently reconstruct released numerical claims.

Public-only checks run in CI. --raw adds local source and identity checks.
No source fetching, score mutation or deployment is performed by this module.
"""
import argparse
from collections import Counter
from pathlib import Path
import json
import numpy as np
from .audit_core import Audit
from .atlas21_math import competition_ranks, domains, entropy_details, independent_vif, pca_details, reconstruct_z, standard_score


def load(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def audit_release(directory, *, root=None, raw=False):
    directory = Path(directory)
    ranking = load(directory / "atlas/ranking.json")
    model = load(directory / "atlas/model.json")
    versions = load(directory / "atlas/reproducibility.json")
    coverage = load(directory / "atlas/coverage.json")
    excluded = load(directory / "atlas/excluded.json")
    audit = Audit(versions["model_version"])
    univ = ranking["univ"]
    evidence = ["web/public/data/atlas/ranking.json", "web/public/data/atlas/model.json"]
    audit.equal("population.evaluated", ranking["n"], len(univ), evidence=evidence)
    audit.equal("population.candidates", len(coverage["universities"]), len(univ) + len(excluded), evidence=["web/public/data/atlas/coverage.json"])
    audit.equal("identity.unique_units", len(univ), len({u["unit"] for u in univ}), evidence=evidence)
    audit.equal("identity.unique_eids", len([u for u in univ if u.get("eid")]), len({u["eid"] for u in univ if u.get("eid")}), evidence=evidence)
    matrix, z = reconstruct_z(univ, model)
    keys = [i["key"] for i in model["indicators"]]
    domain_keys = ranking["domains"]
    domain = domains(z, model["indicators"], domain_keys)
    for row, u in enumerate(univ):
        audit.add("input.complete", np.isfinite(matrix[row]).all().item(), target=u["unit"], expected=len(keys), actual=int(np.isfinite(matrix[row]).sum()), evidence=evidence)
        for j, key in enumerate(keys):
            audit.close("standardization.z", float(z[row, j]), u["z"][key], target=u["unit"], field=key, evidence=evidence)
        for j, key in enumerate(domain_keys):
            audit.close("domain.score", float(50 + 10 * domain[row, j]), u["domains"][key], tolerance=0.00500001, target=u["unit"], field=key, evidence=evidence)
    score_vectors = {}
    for name, spec in model["models"].items():
        weights = spec["weights"]
        audit.close("weights.total", 1.0, sum(weights.values()), field=name, evidence=evidence)
        audit.add("weights.nonnegative", all(v >= 0 and np.isfinite(v) for v in weights.values()), field=name, expected=True, actual=all(v >= 0 for v in weights.values()), evidence=evidence)
        if spec["level"] == "indicator":
            values = z @ np.array([weights[key] for key in keys])
        else:
            values = np.zeros(len(univ))
            for key, weight in weights.items():
                values += weight * (np.array([u["size_z"] for u in univ]) if key == "size" else domain[:, domain_keys.index(key)])
        score_vectors[name] = values
        ranks, scores = competition_ranks(values), standard_score(values)
        for i, u in enumerate(univ):
            audit.equal("model.rank", int(ranks[i]), u["model_ranks"][name], target=u["unit"], field=name, evidence=evidence)
            audit.close("model.score", float(scores[i]), u["model_scores"][name], tolerance=0.00500001, target=u["unit"], field=name, evidence=evidence)
    for name, values in score_vectors.items():
        for other, other_values in score_vectors.items():
            if name >= other:
                continue
            duplicate = np.allclose(values, other_values, rtol=0, atol=1e-12)
            audit.add("model.distinct", not duplicate, field=f"{name}/{other}", expected="distinct numerical model", actual="identical" if duplicate else "distinct", warning=True, evidence=evidence,
                      reason="A duplicate model must be removed, not differentiated by arbitrary weights.")
    pca = pca_details(z)
    entropy, _ = entropy_details(z)
    vif = independent_vif(z)
    for j, key in enumerate(keys):
        audit.close("pca.weight", float(pca["weights"][j]), model["weights"]["pca"][key], target=key, evidence=evidence)
        audit.close("entropy.weight", float(entropy[j]), model["weights"]["entropy"][key], target=key, evidence=evidence)
        audit.close("multicollinearity.vif", float(vif[j]), model["indicators"][j]["vif"], tolerance=0.00050001, target=key, evidence=evidence)
    clusters = ranking["clusters"]
    audit.equal("clusters.population", len(univ), sum(c["n"] for c in clusters), evidence=evidence)
    for cluster in clusters:
        members = [i for i, u in enumerate(univ) if u["cluster"] == cluster["id"]]
        audit.equal("clusters.count", len(members), cluster["n"], target=cluster["id"], evidence=evidence)
        for j, key in enumerate(domain_keys):
            audit.close("clusters.centroid", float(domain[members, j].mean()), cluster["centroid"][key], tolerance=0.00050001, target=cluster["id"], field=key, evidence=evidence)
        audit.add("clusters.nonordinal_label", not any(word in cluster["label"] for word in ["상위권", "중위권", "하위권"]), target=cluster["id"], expected="feature-based exploratory label", actual=cluster["label"], warning=True, evidence=evidence)
    for u in univ:
        mc = u["mc"]
        audit.add("sensitivity.ordered_range", mc["best"] <= mc["p5"] <= mc["median"] <= mc["p95"] <= mc["worst"], target=u["unit"], expected=True, actual=[mc[k] for k in ["best", "p5", "median", "p95", "worst"]], evidence=evidence)
        audit.add("sensitivity.nested_top_shares", 0 <= mc["top10"] <= mc["top20"] <= mc["top50"] <= 1, target=u["unit"], expected=True, actual=[mc[k] for k in ["top10", "top20", "top50"]], evidence=evidence)
    for candidate in coverage["universities"]:
        audit.equal("missing.coverage_count", candidate["required"], candidate["available"] + len(candidate["missing"]), target=candidate["unit"], evidence=["web/public/data/atlas/coverage.json"])
        if candidate["evaluated"]:
            audit.equal("missing.complete_case", 0, len(candidate["missing"]), target=candidate["unit"], evidence=["web/public/data/atlas/coverage.json"])
    beta_dir=directory/'atlas21'
    if (beta_dir/'history.json').exists():
        history=load(beta_dir/'history.json')
        for name,periods in history['models'].items():
            for period,sample in periods.items():
                rows=sample['rows']
                audit.equal('history.common_count',sample['n'],len(rows),field=f'{name}/{period}')
                if not rows:continue
                current=competition_ranks(np.array([r['current_score'] for r in rows]))
                past=competition_ranks(np.array([r['past_score'] for r in rows]))
                for i,r in enumerate(rows):
                    kw={'target':r['unit'],'field':f'{name}/{period}','evidence':['atlas21/history.json']}
                    audit.close('history.score_change',r['current_score']-r['past_score'],r['d_score'],**kw)
                    audit.close('history.indicator_contributions',r['d_score'],sum(r['contributions'].values()),**kw)
                    audit.close('history.domain_contributions',r['d_score'],sum(r['domain_contributions'].values()),**kw)
                    audit.equal('history.common_rank_change',int(past[i]-current[i]),r['d_rank'],**kw)
                    broken=any(e['unit']==r['unit'] and e['time_series']=='break' and sample['from']<int(e['date'][:4])<=sample['to'] for e in history['events'])
                    audit.equal('history.lineage_comparable',False,broken,**kw)
    if (beta_dir/'analysis.json').exists():
        beta=load(beta_dir/'analysis.json')
        six=['consensus','constrained','equal','pca','entropy','balanced']
        for u in beta['universities']:
            rr=[u['model_ranks'][k] for k in six]
            audit.equal('beta.model_range',max(rr)-min(rr),u['range'],target=u['unit'])
        audit.add('limits.construct_validity',False,warning=True,expected='Independent evidence of educational construct validity',actual='Not established by arithmetic reproduction',reason='PCA variation, shared financial accounts, limited internationalization proxy, frozen roster and weight assumptions need substantive interpretation.',evidence=['atlas21/analysis.json'])
    if (beta_dir/'quality.json').exists():
        quality=load(beta_dir/'quality.json')
        audit.equal('source.workbook_cells','PASS',quality['source_cells']['status'],evidence=['atlas21/quality.json'])
        audit.equal('source.advancement_totals','PASS',quality['advancement']['status'],evidence=['atlas21/quality.json'])
        audit.add('limits.source_definitions',False,warning=True,expected='Certified historical definitions and legal roster',actual=quality['unverified'],evidence=['atlas21/quality.json'])
    if (beta_dir/'source_review.json').exists():
        from .atlas21_review_audit import audit_source_review
        audit_source_review(audit,load(beta_dir/'source_review.json'),ranking)
    raw_summary = None
    if raw:
        from .atlas21_data import Dataset
        dataset = Dataset(root)
        included, rejected = dataset.population(ranking["year"], keys)
        expected_units = {u["unit"] for u in univ}
        actual_units = {row["unit"] for row in included}
        audit.equal("source.included_units", sorted(expected_units), sorted(actual_units), evidence=["data/clean/academyinfo_values.json", "data/raw/openalex/kr_counts.json"])
        by_unit = {row["unit"]: row for row in included}
        for u in univ:
            values = by_unit.get(u["unit"], {}).get("values", {})
            for key in keys:
                expected = values.get(key)
                if expected is None:
                    audit.add("source.indicator", False, target=u["unit"], field=key, expected="observed source value", actual=u["values"][key], evidence=["data/clean/academyinfo_values.json"])
                else:
                    audit.close("source.indicator", expected, u["values"][key], tolerance=max(1e-8, abs(expected)*1e-12), target=u["unit"], field=key, evidence=["data/clean/academyinfo_values.json", "data/raw/openalex/kr_counts.json"])
        inventory = dataset.identity_inventory(coverage, ranking)
        audit.equal("identity.candidate_inventory", len(coverage["universities"]), len(inventory), evidence=["data/clean/academyinfo_schools.json", "data/clean/links.json"])
        for item in inventory:
            for code in item["school_codes"]:
                audit.add("identity.school_code", code in dataset.schools, target=item["unit"], field=code, expected=True, actual=code in dataset.schools, evidence=["data/clean/academyinfo_schools.json"])
            audit.add("identity.ror_exists", item["ror"] is None or item["ror"] in dataset.rors, target=item["unit"], expected=True, actual=item["ror"], evidence=["data/clean/ror.json", "data/clean/links.json"])
        raw_summary = {"included": len(included), "excluded": len(rejected), "identity_inventory": inventory,
                       "conflicts": dataset.conflicts, "money_policy_differences": dataset.money_policy_differences}
    return audit, raw_summary


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", type=Path)
    parser.add_argument("--raw", action="store_true")
    parser.add_argument("--output", type=Path)
    args = parser.parse_args(argv)
    root = Path(__file__).resolve().parents[2]
    directory = args.data or root / "web/public/data"
    output = args.output or root / "data/review/atlas_audit.json"
    audit, raw = audit_release(directory, root=root, raw=args.raw)
    audit.save(output)
    if raw is not None:
        output.with_name(output.stem + "_sources.json").write_text(json.dumps(raw, ensure_ascii=False, allow_nan=False, indent=2), encoding="utf-8")
    result = audit.result()
    print(json.dumps({"status": result["status"], "counts": result["counts"], "report": str(output)}, ensure_ascii=False), flush=True)
    return 1 if result["counts"]["FAIL"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
