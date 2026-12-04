"""Frozen-population 2.1 model experiments. Outputs are comparative BETA data.

No official model is selected or changed by running this module.
"""
from collections import Counter
from pathlib import Path
import itertools
import json
import math
import numpy as np
from scipy import stats
from sklearn.cluster import AgglomerativeClustering, KMeans
from sklearn.decomposition import PCA
from sklearn.metrics import adjusted_rand_score, silhouette_score
from .atlas21_data import Dataset, YEARS, read
from .atlas21_math import competition_ranks, correlate, domains, entropy_details, independent_vif, normalize_column, normalized_weights, pca_details, reconstruct_z, standard_score, weight_simulation
from .atlas21_sources import raw_foreign, registered_students

VERSION = "2.1.0-beta.1"
SEED = 20261204


def native(value):
    if isinstance(value, np.ndarray):
        return native(value.tolist())
    if isinstance(value, (np.integer, np.floating, np.bool_)):
        return native(value.item())
    if isinstance(value, float) and not math.isfinite(value):
        return None
    if isinstance(value, dict):
        return {str(key): native(item) for key, item in value.items()}
    if isinstance(value, (list, tuple)):
        return [native(item) for item in value]
    return value


def save(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(native(value), ensure_ascii=False, allow_nan=False, separators=(",", ":")), encoding="utf-8")


def agency_prior(root, domain_keys):
    mapping = read(root / "data/manual/atlas_weight_map.json")
    all_domains = list(mapping["domains"])
    per_agency = {}
    for name, agency in mapping["agencies"].items():
        total = sum(item[2] for item in agency["items"])
        per_agency[name] = {domain: sum(item[2] for item in agency["items"] if item[1] == domain) / total for domain in all_domains}
    prior = {domain: sum(agency[domain] for agency in per_agency.values()) / len(per_agency) for domain in all_domains}
    return prior, per_agency


def cluster_analysis(matrix, univ):
    candidates, selected = [], None
    for k in range(2, 9):
        model = KMeans(n_clusters=k, n_init=20, random_state=SEED).fit(matrix)
        silhouette = silhouette_score(matrix, model.labels_)
        candidates.append({"k": k, "silhouette": silhouette, "counts": np.bincount(model.labels_, minlength=k)})
        if k == 4:
            selected = model
    labels = selected.labels_
    repeated = [KMeans(n_clusters=4, n_init=20, random_state=seed).fit_predict(matrix) for seed in range(30)]
    stability = [adjusted_rand_score(a, b) for a, b in itertools.combinations(repeated, 2)]
    hierarchical = AgglomerativeClustering(n_clusters=4, linkage="ward").fit_predict(matrix)
    keep = np.all(np.abs(stats.zscore(matrix, axis=0)) <= 3, axis=1)
    trimmed = KMeans(n_clusters=4, n_init=20, random_state=SEED).fit_predict(matrix[keep])
    centroids = selected.cluster_centers_
    distance = np.linalg.norm(centroids[:, None, :] - centroids[None, :, :], axis=-1)
    projected = PCA(n_components=2, svd_solver="full").fit_transform(matrix)
    return {"status": "exploratory", "reason": "Moderate separation is not a natural or ordinal classification of universities.",
            "silhouette_by_k": candidates, "k": 4, "centroids": centroids, "centroid_distances": distance,
            "seed_stability": {"seeds": list(range(30)), "n_init": 20, "min_ari": min(stability), "median_ari": np.median(stability)},
            "ward_comparison": {"ari": adjusted_rand_score(labels, hierarchical), "silhouette": silhouette_score(matrix, hierarchical), "counts": np.bincount(hierarchical)},
            "outlier_sensitivity": {"retained_n": int(keep.sum()), "rule": "all domain |Z| <= 3", "ari": adjusted_rand_score(labels[keep], trimmed)},
            "points": [{"unit": u["unit"], "cluster": int(labels[i]), "pc1": projected[i, 0], "pc2": projected[i, 1]} for i, u in enumerate(univ)]}


def historical_z(rows, specs, model):
    matrix = np.array([[row["values"][spec["key"]] for spec in specs] for row in rows], dtype=float)
    z = np.empty_like(matrix)
    medians = {key: float(np.median([row["values"][key] for row in rows])) for key in model["money_medians"]}
    for j, spec in enumerate(specs):
        key = spec["key"]
        values = matrix[:, j].copy()
        if key in medians:
            values /= medians[key]
        if spec["log"]:
            values = np.log1p(np.maximum(values, 0) * (100 if key == "foreign_ratio" else 1))
        params = model["transform_params"][key]
        z[:, j] = spec["dir"] * (np.clip(values, params["lo"], params["hi"]) - params["mu"]) / params["sd"]
    return z, medians


def main(directory=None):
    root = Path(__file__).resolve().parents[2]
    release = Path(directory) / "atlas" if directory else root / "web/public/data/atlas"
    target = release.parent / "atlas21"
    target.mkdir(parents=True, exist_ok=True)
    ranking, model = read(release / "ranking.json"), read(release / "model.json")
    coverage = read(release / "coverage.json")
    univ, specs, domain_keys = ranking["univ"], model["indicators"], ranking["domains"]
    keys = [spec["key"] for spec in specs]
    matrix, z = reconstruct_z(univ, model)
    domain = domains(z, specs, domain_keys)
    dataset = Dataset(root)
    registered, foreign_source = registered_students(root), raw_foreign(root)
    events = read(root / "data/manual/institution_events.json")
    prior, per_agency = agency_prior(root, domain_keys)
    base_weights = np.array([model["models"]["consensus"]["weights"][key] for key in domain_keys])
    constrained = normalized_weights(np.array([prior[key] for key in domain_keys]))
    constrained[0] = prior["research"]
    constrained[1:] = normalized_weights(constrained[1:]) * (1 - constrained[0])
    pca = pca_details(z)
    entropy, entropy_values = entropy_details(z)
    models = {
        "consensus": {"name": "CONSENSUS", "weights": base_weights, "level": "domain", "formula": "Existing available-domain proportional redistribution"},
        "constrained": {"name": "CONSTRAINED CONSENSUS", "weights": constrained, "level": "domain", "formula": "Keep original five-agency research share; redistribute remainder proportionally across available non-research domains"},
        "equal": {"name": "EQUAL", "weights": np.full(5, 0.2), "level": "domain", "formula": "Five equal domain weights"},
        "pca": {"name": "PCA", "weights": pca["weights"], "level": "indicator", "formula": "Eigenvalue-weighted squared eigenvectors, eigenvalues > 1"},
        "entropy": {"name": "ENTROPY", "weights": entropy, "level": "indicator", "formula": "Normalized information content of min-max-shifted Z scores"},
        "balanced": {"name": "BALANCED", "weights": np.array([0.3, 0.3, 0.3, 0.05, 0.05]), "level": "domain", "formula": "Normative sensitivity scenario: research/education/outcomes 30% each, sustainability/internationalization 5% each"},
        "pca1_squared": {"name": "PC1 SQUARED", "weights": pca["pc1_squared_weights"], "level": "indicator", "formula": "Single-component squared eigenvectors; diagnostic only"},
    }
    for spec in models.values():
        values = (domain if spec["level"] == "domain" else z) @ spec["weights"]
        spec.update({"raw": values, "scores": standard_score(values), "ranks": competition_ranks(values), "sd": values.std()})
        spec["effective_indicator_weights"] = np.array([spec["weights"][j] if spec["level"] == "indicator" else spec["weights"][domain_keys.index(indicator["domain"])] / sum(item["domain"] == indicator["domain"] for item in specs) for j, indicator in enumerate(specs)])
    baseline = models["consensus"]
    spectrum = []
    for research in np.arange(0.2, 0.600001, 0.05):
        weights = base_weights.copy()
        weights[0] = research
        weights[1:] = normalized_weights(base_weights[1:]) * (1 - research)
        values = domain @ weights
        spectrum.append({"research": research, "weights": dict(zip(domain_keys, weights)), "ranks": competition_ranks(values), "scores": standard_score(values), **correlate(baseline["raw"], values)})
    half = base_weights.copy();half[0] *= 0.5;half = normalized_weights(half)
    research_half = {"weights": dict(zip(domain_keys, half)), **correlate(baseline["raw"], domain @ half)}
    vif = independent_vif(z)
    drop_sensitivity = []
    for remove in [["edu_spend"], ["res_ext_pf"], ["res_int_pf"], ["oa_pptop1"], ["dom_pf"], ["foreign_ratio"], ["growth5"]]:
        remaining = [i for i, item in enumerate(specs) if item["key"] not in remove]
        used_domains = [d for d in domain_keys if any(specs[j]["domain"] == d for j in remaining)]
        alternate_domain = domains(z[:, remaining], [specs[i] for i in remaining], used_domains)
        weights = normalized_weights([base_weights[domain_keys.index(d)] for d in used_domains])
        values = alternate_domain @ weights
        drop_sensitivity.append({"removed": remove, "domains": used_domains, **correlate(baseline["raw"], values)})
    international_rows, degree_values = [], []
    for i, u in enumerate(univ):
        values = dataset.unit_values(u["unit"], 2025)
        member_rows = [registered.get((code, 2025), {}) for code in u["members"]]
        registered_n = sum((row.get("registered_in") or 0) + (row.get("registered_out") or 0) for row in member_rows)
        degree = values.get("foreign_degree")
        share = 100 * degree / registered_n if degree is not None and registered_n else None
        degree_values.append(share)
        international_rows.append({"unit": u["unit"], "name": u["name"], "all_foreign": values["foreign"], "degree_foreign": degree,
                                   "enrolled_denominator": values["students_total"], "registered_denominator": registered_n,
                                   "legacy_ratio": values["foreign_ratio"], "degree_registered_ratio": share,
                                   "degree_enrolled_ratio": values["foreign_degree_ratio"],
                                   "source_rows": [foreign_source.get((code, 2025)) for code in u["members"]],
                                   "registered_source_rows": member_rows})
    degree_values = np.array(degree_values, dtype=float)
    degree_complete = np.isfinite(degree_values)
    degree_z = np.full(len(univ), np.nan)
    degree_z[degree_complete], degree_params = normalize_column(degree_values[degree_complete] * 100, log=True)
    degree_domain = domain.copy();degree_domain[:, -1] = degree_z
    no_int_weights = normalized_weights(base_weights[:-1])
    no_int = domain[:, :-1] @ no_int_weights
    international = {"rows": international_rows, "degree_available": int(degree_complete.sum()), "degree_transform": degree_params,
                     "legacy_max": international_rows[int(np.argmax(matrix[:, keys.index("foreign_ratio")]))],
                     "no_international": {**correlate(baseline["raw"], no_int), "ranks": competition_ranks(no_int)},
                     "degree": {"population": [u["unit"] for i, u in enumerate(univ) if degree_complete[i]],
                                **correlate(baseline["raw"][degree_complete], (degree_domain @ base_weights)[degree_complete]),
                                "ranks": competition_ranks((degree_domain @ base_weights)[degree_complete])},
                     "unavailable": ["foreign full-time faculty", "international student retention", "international student graduation outcomes"]}
    leiden = read(root / "data/clean/leiden_2026.json")
    collaboration = {row["ror"]: row["PP_int_collab"] for row in leiden["rows"] if row["field"] == "All sciences" and row["frac"] == 0 and row["period"].replace("–", "-") == "2021-2024"}
    matched = [i for i, u in enumerate(univ) if degree_complete[i] and dataset.ror_of.get(u["unit"]) in collaboration]
    if matched:
        collaboration_z, _ = normalize_column([100*collaboration[dataset.ror_of[univ[i]["unit"]]] for i in matched])
        mixed_domain = degree_domain[matched].copy()
        mixed_domain[:, -1] = (degree_z[matched] + collaboration_z) / 2
        values = mixed_domain @ base_weights
        international["multiple_indicators"] = {"n": len(matched), "population": [univ[i]["unit"] for i in matched], "ranks": competition_ranks(values),
                                                "method": "Equal mean of degree-student and international-coauthorship Z; complete matched sample only", **correlate(baseline["raw"][matched], values)}
    raw_rows = [dataset.unit_values(u["unit"], 2025) for u in univ]
    totals = np.log1p(np.array([[row["papers_sci"], row["research_ext"], row["students"]] for row in raw_rows]))
    total_z = stats.zscore(totals, axis=0).mean(axis=1)
    mixed = 0.5 * stats.zscore(baseline["raw"]) + 0.5 * stats.zscore(total_z)
    design = np.column_stack([np.ones(len(univ)), np.log1p([row["students"] for row in raw_rows]), np.log1p([row["faculty"] for row in raw_rows])])
    residual = baseline["raw"] - design @ np.linalg.lstsq(design, baseline["raw"], rcond=None)[0]
    size = {"total_only": {"ranks": competition_ranks(total_z), **correlate(baseline["raw"], total_z)},
            "mixed_50_50": {"ranks": competition_ranks(mixed), **correlate(baseline["raw"], mixed)},
            "size_residual_diagnostic": {"ranks": competition_ranks(residual), **correlate(baseline["raw"], residual), "warning": "In-sample residualization removes size association by construction; it does not prove or correct structural bias."},
            "unavailable": ["discipline composition", "graduate-student share", "official research/teaching institutional mission classification"]}
    mc_weights, mc_ranks, mc = weight_simulation(domain, constrained)
    comparisons = [{"a": a, "b": b, **correlate(models[a]["raw"], models[b]["raw"])} for a, b in itertools.combinations(models, 2)]
    types = {"science": [i for i, u in enumerate(univ) if u["special"]], "branch": [i for i, u in enumerate(univ) if not u["special"] and u["campus"] == "분교"], "general": [i for i, u in enumerate(univ) if not u["special"] and u["campus"] != "분교"]}
    groups = {**types, **{f"region:{region}": [i for i,u in enumerate(univ) if u["region"] == region] for region in {u["region"] for u in univ}},
              **{f"capital:{area}":[i for i,u in enumerate(univ) if u["capital"]==area] for area in ["수도권","비수도권"]}}
    group_shifts = {name: {"n": len(indices), "models": {key: {"mean_score": float(spec["scores"][indices].mean()), "median_rank": float(np.median(spec["ranks"][indices])), "mean_rank_change": float((baseline["ranks"][indices]-spec["ranks"][indices]).mean())} for key,spec in models.items()}} for name,indices in groups.items()}
    leave_agency_out = []
    for agency in per_agency:
        average = np.mean([[value[d] for d in domain_keys] for name,value in per_agency.items() if name!=agency],axis=0)
        weights = normalized_weights(average)
        values = domain @ weights
        leave_agency_out.append({"excluded_agency":agency,"weights":dict(zip(domain_keys,weights)),**correlate(baseline["raw"],values)})
    all_ranks = np.column_stack([models[key]["ranks"] for key in ["consensus","constrained","equal","pca","entropy","balanced"]])
    public_models = {key:{"name":spec["name"],"level":spec["level"],"formula":spec["formula"],"weights":dict(zip(domain_keys if spec["level"]=="domain" else keys,spec["weights"]))} for key,spec in models.items()}
    records=[]
    for i,u in enumerate(univ):
        records.append({"unit":u["unit"],"eid":u["eid"],"name":u["name"],"type":"science" if u["special"] else "branch" if u["campus"]=="분교" else "general","region":u["region"],"capital":u["capital"],"students":u["students"],"med":u["med"],
                        "model_ranks":{key:int(spec["ranks"][i]) for key,spec in models.items()},"model_scores":{key:float(spec["scores"][i]) for key,spec in models.items()},
                        "best":int(all_ranks[i].min()),"worst":int(all_ranks[i].max()),"mean_rank":float(all_ranks[i].mean()),"range":int(np.ptp(all_ranks[i])),
                        "mc":{key:value[i] for key,value in mc.items()},"research_spectrum":[{"research":row["research"],"rank":row["ranks"][i]} for row in spectrum]})
    pca_output={"keys":keys,"eigenvalues":pca["eigenvalues"],"explained":pca["explained"],"cumulative":np.cumsum(pca["explained"]),"retained":pca["retained"],"eigenvectors":pca["eigenvectors"],"correlation_loadings":pca["correlation_loadings"],"weights":pca["weights"],"pc1_squared_weights":pca["pc1_squared_weights"],"sign_rule":"Eigenvector sign chosen so coefficient sum is nonnegative; sign has no intrinsic quality meaning.","formula":"sum(lambda_c/sum(lambda_retained) * eigenvector_jc^2)"}
    result={"version":VERSION,"status":"beta","official_model_changed":False,"baseline_version":"2.0.0-beta.2","year":2025,"n":len(univ),"population_policy":"Frozen set of 153 baseline universities; diagnostics do not constitute approval of their historical comparability.","seed":SEED,
            "domain_keys":domain_keys,"indicators":specs,"models":public_models,"universities":records,"comparisons":comparisons,"research_spectrum":spectrum,"research_half":research_half,"agency_prior":prior,"agency_leave_one_out":leave_agency_out,"group_shifts":group_shifts,
            "statistics":{"pearson_raw":np.corrcoef(matrix,rowvar=False),"pearson_transformed":np.corrcoef(z,rowvar=False),"spearman":stats.spearmanr(z).statistic,"vif":dict(zip(keys,vif)),"indicator_deletion":drop_sensitivity},
            "pca":pca_output,"entropy":{"keys":keys,"entropy":entropy_values,"weights":entropy},"international":international,"size":size,"clustering":cluster_analysis(domain,univ),
            "simulation":{"distribution":"Dirichlet","center":dict(zip(domain_keys,constrained)),"concentration":100,"draws":10000,"seed":SEED,"constraints":"all weights > 0, sum 1; no post-draw outcome-based rejection","percentiles":"empirical inverse CDF, 5th and 95th","interpretation":"Sensitivity under this chosen weight distribution, not a confidence interval or forecast."}}
    save(target/'analysis.json',result)
    save(root/'data/review/atlas21_identity.json',dataset.identity_inventory(coverage,ranking))
    save(root/'data/review/atlas21_input_provenance.json',{"money_policy_differences":dataset.money_policy_differences,"observation_conflicts":dataset.conflicts,"events":events})
    save(target/'input_matrix.json',{"units":[u['unit'] for u in univ],"keys":keys,"raw":matrix,"z":z,"domains":domain,"source":"2.0 frozen public values, independently transformed"})
    print(json.dumps({"models":list(models),"n":len(univ),"degree_available":int(degree_complete.sum()),"leiden_matched":len(matched),"research_half_max_shift":research_half['max_rank_shift'],"cluster_silhouette":[{"k":row['k'],"silhouette":row['silhouette']} for row in result['clustering']['silhouette_by_k']]},ensure_ascii=False),flush=True)


if __name__ == "__main__":
    import argparse
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data",type=Path)
    main(parser.parse_args().data)
