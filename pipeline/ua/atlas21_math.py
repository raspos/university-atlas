"""Independent, explicit numerical definitions for the 2.1 audit and beta."""
import numpy as np
from scipy import stats


def competition_ranks(scores):
    values = np.around(np.asarray(scores, dtype=float), 9)
    if not np.isfinite(values).all():
        raise ValueError("A ranking cannot contain missing or non-finite scores")
    return stats.rankdata(-values, method="min").astype(int)


def standard_score(raw, reference=None):
    raw = np.asarray(raw, dtype=float)
    ref = raw if reference is None else np.asarray(reference, dtype=float)
    sd = ref.std(ddof=0)
    return 50 + 10 * (raw - ref.mean()) / sd if sd else np.full(raw.shape, 50.0)


def reconstruct_z(universities, model):
    specs = model["indicators"]
    matrix = np.array([[u["values"][i["key"]] for i in specs] for u in universities], dtype=float)
    output = np.empty_like(matrix)
    for j, indicator in enumerate(specs):
        key = indicator["key"]
        values = matrix[:, j].copy()
        if key in model["money_medians"]:
            values /= model["money_medians"][key]
        if indicator["log"]:
            values = np.log1p(np.maximum(values, 0) * (100 if key == "foreign_ratio" else 1))
        params = model["transform_params"][key]
        values = np.maximum(params["lo"], np.minimum(params["hi"], values))
        output[:, j] = indicator["dir"] * (values - params["mu"]) / params["sd"]
    return matrix, output


def normalize_column(values, *, direction=1, log=False, reference=None):
    values = np.asarray(values, dtype=float)
    if log:
        values = np.log1p(np.maximum(values, 0))
    ref = values if reference is None else np.asarray(reference, dtype=float)
    low, high = np.quantile(ref, [0.01, 0.99])
    clipped_ref = np.clip(ref, low, high)
    sd = clipped_ref.std(ddof=0)
    normalized = direction * (np.clip(values, low, high) - clipped_ref.mean()) / sd if sd else np.zeros_like(values)
    return normalized, {"lo": float(low), "hi": float(high), "mu": float(clipped_ref.mean()), "sd": float(sd), "log": log, "direction": direction}


def domains(z, specs, domain_keys):
    return np.column_stack([np.mean(z[:, [j for j, item in enumerate(specs) if item["domain"] == domain]], axis=1) for domain in domain_keys])


def pca_details(z):
    correlation = np.corrcoef(z, rowvar=False)
    eigenvalues, eigenvectors = np.linalg.eigh(correlation)
    order = np.argsort(eigenvalues)[::-1]
    eigenvalues, eigenvectors = eigenvalues[order], eigenvectors[:, order]
    for column in range(eigenvectors.shape[1]):
        if eigenvectors[:, column].sum() < 0:
            eigenvectors[:, column] *= -1
    retained = np.flatnonzero(eigenvalues > 1)
    if not len(retained):
        retained = np.array([0])
    weights = eigenvectors[:, retained] ** 2 @ (eigenvalues[retained] / eigenvalues[retained].sum())
    weights /= weights.sum()
    return {"correlation": correlation, "eigenvalues": eigenvalues, "eigenvectors": eigenvectors,
            "correlation_loadings": eigenvectors * np.sqrt(np.maximum(eigenvalues, 0)),
            "explained": eigenvalues / eigenvalues.sum(), "retained": retained, "weights": weights,
            "pc1_squared_weights": eigenvectors[:, 0] ** 2 / np.square(eigenvectors[:, 0]).sum()}


def entropy_details(z):
    scaled = (z - z.min(axis=0)) / (z.max(axis=0) - z.min(axis=0) + 1e-12) + 1e-9
    proportions = scaled / scaled.sum(axis=0)
    entropy = -np.sum(proportions * np.log(proportions), axis=0) / np.log(len(z))
    information = 1 - entropy
    return information / information.sum(), entropy


def independent_vif(z):
    """Regress each indicator on the others; do not reuse inverse-correlation output."""
    result = []
    for j in range(z.shape[1]):
        y = z[:, j]
        design = np.column_stack([np.ones(len(z)), np.delete(z, j, axis=1)])
        fitted = design @ np.linalg.lstsq(design, y, rcond=None)[0]
        residual_variance = np.square(y - fitted).sum()
        total_variance = np.square(y - y.mean()).sum()
        result.append(total_variance / residual_variance if residual_variance else float("inf"))
    return np.asarray(result)


def normalized_weights(values):
    values = np.asarray(values, dtype=float)
    if not np.isfinite(values).all() or (values < 0).any() or values.sum() <= 0:
        raise ValueError("Weights must be finite, nonnegative and nonzero")
    return values / values.sum()


def correlate(a, b):
    return {"spearman": float(stats.spearmanr(a, b).statistic), "kendall": float(stats.kendalltau(a, b).statistic),
            "max_rank_shift": int(np.abs(competition_ranks(a) - competition_ranks(b)).max())}


def weight_simulation(domain_matrix, center, seed=20261204, draws=10000, concentration=100):
    rng = np.random.default_rng(seed)
    weights = rng.dirichlet(normalized_weights(center) * concentration, size=draws)
    values = np.around(weights @ domain_matrix.T, 9)
    ranks = stats.rankdata(-values, method="min", axis=1).astype(int)
    summary = {"median": np.median(ranks, axis=0), "p5": np.quantile(ranks, 0.05, axis=0, method="inverted_cdf"),
               "p95": np.quantile(ranks, 0.95, axis=0, method="inverted_cdf"), "best": ranks.min(axis=0),
               "worst": ranks.max(axis=0), "top10": (ranks <= 10).mean(axis=0),
               "top20": (ranks <= 20).mean(axis=0), "top50": (ranks <= 50).mean(axis=0)}
    return weights, ranks, summary
