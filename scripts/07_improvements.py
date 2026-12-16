"""Compare the seven preregistered seat estimators, including leave-one-subject-out.

Run after 06_seats.py with PYTHONUTF8=1 uv run python scripts/07_improvements.py.
Only evaluation sees the seat labels. Each worker fits one environment and split.
"""

import importlib.util
import os
from concurrent.futures import ProcessPoolExecutor
from itertools import combinations
from pathlib import Path

import numpy as np
import pandas as pd

from seatcount.seats import (
    assemble_hands,
    block_candidates,
    block_relations,
    circular_mean_deg,
    describe_blocks,
    fit_shared_sigma_model,
    furniture_groups,
    grid_k,
    grid_k_free,
    heading_diff_deg,
)

OUTPUTS = Path(__file__).resolve().parents[1] / "outputs"
OUT = OUTPUTS / "07_improvements"
A_GRID = [i / 100 for i in range(20, 81, 2)]
B_GRID = [i / 1000 for i in range(0, 151, 5)]
I3_BASE = {"I3": "B0", "I1a+I3": "I1a", "I1b+I3": "I1b"}
ALL = "all"


def load_baseline():
    spec = importlib.util.spec_from_file_location(
        "seat_count", Path(__file__).with_name("06za_seat_count.py")
    )
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def prepare(points, cfg):
    groups = points.groupby("route")
    xy = {r: g[["px", "py"]].to_numpy() for r, g in groups}
    blocks = describe_blocks(xy)
    types = furniture_groups(blocks, block_relations(blocks)).set_index("route").seat_type
    inputs = {}
    for row in blocks.itertuples():
        r = row.route
        group = groups.get_group(r)
        centre = np.array([row.cx, row.cy])
        axis = np.array([row.ux, row.uy])
        inputs[r] = dict(
            x=(xy[r] - centre) @ axis,
            centre=centre,
            axis=axis,
            seat_type=types[r],
            pitch=cfg.pitch(types[r]),
            L_mean=group.L.mean(),
            heading_deg=circular_mean_deg(group.head_deg.to_numpy()),
        )
    return blocks.set_index("route"), inputs


def fit_methods(inputs, sigma_m, max_k):
    fits = {"B0": {}, "I1a": {}}
    for r, data in inputs.items():
        x, pitch = data["x"], data["pitch"]
        fits["B0"][r] = dict(grid_k(x, sigma_m, pitch, max_k), sigma=sigma_m)
        fits["I1a"][r] = grid_k_free(x, pitch, max_k, sigma0=sigma_m)

    models = {}
    for method, b_grid in (("I1b", B_GRID), ("I1c", [0.0])):
        model = fit_shared_sigma_model(inputs, A_GRID, b_grid, max_k)
        fits[method] = model.pop("routes")
        models[method] = model
    return fits, models


def assemble(inputs, fit, share_ratio, use_veto):
    res = {}
    for r, data in inputs.items():
        seats = block_candidates(data["centre"], data["axis"], fit[r]["k"], data["pitch"])
        res[r] = dict(seats=seats)

    def share(ra, rb):
        return share_ratio * min(inputs[ra]["pitch"], inputs[rb]["pitch"])

    def veto(ra, rb):
        return heading_diff_deg(inputs[ra]["heading_deg"], inputs[rb]["heading_deg"]) > 90

    return res, assemble_hands(res, share, veto=veto if use_veto else None)


def ground_truth(points):
    """Fix the eligible seats, their centroids and shared seats before any omissions."""
    centres = {}
    for r, g in points.groupby("route"):
        counts = g.seat.value_counts()
        seats = sorted(counts.index[counts >= 10]) or [counts.index[0]]
        centres[r] = {
            s: g.loc[g.seat == s, ["px", "py"]].to_numpy().mean(0) for s in seats
        }
    shared = {}
    for a, b in combinations(centres, 2):
        common = centres[a].keys() & centres[b].keys()
        if common:
            shared[a, b] = sorted(common)
    return centres, shared


def nearest_seat(candidate, centres):
    return min(centres, key=lambda seat: np.hypot(*(candidate - centres[seat])))


def label_routes(inputs, fit, res, centres):
    routes, labels = [], {}
    for r, data in inputs.items():
        cent = centres[r]
        labels[r] = [nearest_seat(c, cent) for c in res[r]["seats"]]
        routes.append(
            dict(
                route=r,
                seat_type=data["seat_type"],
                n=len(data["x"]),
                L_mean=data["L_mean"],
                heading_deg=data["heading_deg"],
                sigma=fit[r]["sigma"],
                k=fit[r]["k"],
                k_true=len(cent),
                true_seats="・".join(map(str, cent)),
                cand_labels="・".join(map(str, labels[r])),
            )
        )
    return routes, labels


def evaluate_sharing(out, labels, shared):
    # Both ground truth and assembly use the same sorted route order.
    ids = {(row.route, row.peak): row.seat_id for row in out.itertuples()}
    ends = {r: sorted({0, len(values) - 1}) for r, values in labels.items()}
    shares, pairs, wrong = [], set(), set()
    legacy_missed = 0
    for a, b in combinations(ends, 2):
        for i in ends[a]:
            for j in ends[b]:
                la, lb = labels[a][i], labels[b][j]
                if ids[a, i] != ids[b, j]:
                    legacy_missed += int(la == lb)
                    continue
                pairs.add((a, b))
                if (a, b) not in shared:
                    wrong.add((a, b))
                shares.append(
                    dict(
                        seat_id=ids[a, i], route_a=a, peak_a=i, seat_a=la,
                        route_b=b, peak_b=j, seat_b=lb,
                        correct=(a, b) in shared, legacy_correct=la == lb,
                    )
                )

    missed = []
    for (a, b), seats in shared.items():
        if (a, b) in pairs:
            continue
        for seat in seats:
            present = all(any(labels[r][j] == seat for j in ends[r]) for r in (a, b))
            missed.append(
                dict(
                    route_a=a, route_b=b, seat=seat,
                    reason="not_shared" if present else "candidate_missing",
                )
            )
    vetoes = [
        dict(v, false_veto=(v["route_a"], v["route_b"]) in shared)
        for v in out.attrs["vetoed"]
    ]
    return shares, missed, vetoes, legacy_missed, wrong


def summarize(routes, out, shares, missed, vetoes, legacy_missed, prevented):
    final = out.seat_id.nunique()
    correct = sum(s["correct"] for s in shares)
    return dict(
        k_sum=sum(row["k"] for row in routes),
        k_correct=sum(row["k"] == row["k_true"] for row in routes),
        final=final,
        abs_err=abs(final - 8),
        shares_correct=correct,
        shares_wrong=len(shares) - correct,
        missed_candidate=sum(m["reason"] == "candidate_missing" for m in missed),
        missed_judgment=sum(m["reason"] == "not_shared" for m in missed),
        legacy_shares=len(shares),
        legacy_shares_correct=sum(int(s["legacy_correct"]) for s in shares),
        legacy_missed=legacy_missed,
        vetoed=len(vetoes),
        vetoed_false=sum(v["false_veto"] for v in vetoes),
        prevented_wrong=prevented,
    )


def check_baseline(env, stats):
    fields = ("final", "k_correct", "legacy_shares", "legacy_shares_correct", "legacy_missed")
    expected = {1: (9, 3, 1, 0, 1), 2: (5, 3, 1, 0, 0)}[env]
    actual = tuple(stats[f] for f in fields)
    if actual != expected:
        raise ValueError(f"B0 env{env} {fields}: expected R-001 {expected}, got {actual}")


def sigma_comparison(env, points, inputs, fits):
    rows = []
    for (r, seat), group in points.groupby(["route", "seat"]):
        if len(group) < 10:
            continue
        xy = group[["px", "py"]].to_numpy()
        delta = xy - xy.mean(0)
        sd = np.std(delta @ inputs[r]["axis"])
        rms = np.sqrt((delta**2).sum(axis=1).mean() / 2)
        for method, fit in fits.items():
            rows.append(
                dict(
                    method=method, environment=env, route=r, seat=seat, n=len(group),
                    L_mean=inputs[r]["L_mean"], sigma=fit[r]["sigma"],
                    sd_1d=sd, rms_2d_div_sqrt2=rms,
                )
            )
    return rows


def sigma_figure(comparison):
    import matplotlib.pyplot as plt

    fig, axes = plt.subplots(1, 2, figsize=(12, 5), sharey=True)
    for ax, (env, data) in zip(axes, comparison.groupby("environment"), strict=True):
        truth = data[data.method == "B0"]
        ax.scatter(truth.L_mean, truth.sd_1d, color="black", marker="x", label="正解席別・主軸")
        ax.scatter(
            truth.L_mean, truth.rms_2d_div_sqrt2, edgecolors="gray", facecolors="none",
            label="正解席別・2次元 RMS / √2",
        )
        for method, marker in (("I1a", "^"), ("I1b", "s"), ("I1c", "D")):
            routes = data[data.method == method].drop_duplicates("route").sort_values("L_mean")
            ax.plot(routes.L_mean, routes.sigma, marker=marker, label=method, lw=1)
        ax.set(title=f"環境 {env}", xlabel="経路の平均歩行距離 L (m)", ylim=(0, None))
        ax.grid(alpha=0.25)
    axes[0].set_ylabel("σ と正解席ごとの散らばり (m)")
    axes[1].legend(fontsize=9)
    fig.tight_layout()
    fig.savefig(OUT / "sigma_compare.png", dpi=150)
    plt.close(fig)


def judge(summary, loso, means, models):
    """Compare two-environment totals. LOSO averages are means of paired totals."""
    totals = summary.groupby("method")[["k_correct", "abs_err"]].sum()
    k, err, stability = totals.k_correct, totals.abs_err, means.k_correct
    result = {}
    eligible = []
    # max keeps the first on a tie, so iterate from fewest to most parameters.
    for method in ("I1c", "I1b", "I1a"):
        conditions = dict(
            k_better=k[method] > k["B0"],
            error_no_worse=err[method] <= err["B0"],
            loso_no_worse=stability[method] >= stability["B0"],
        )
        passed = all(conditions.values())
        result.update({f"{method}_{key}": value for key, value in conditions.items()})
        result[f"{method}_passed"] = passed
        if passed:
            eligible.append(method)
    result["I1_selected"] = max(eligible, key=stability.get, default="B0")

    full = models[(models.method == "I1b") & (models.subject == ALL)]
    for row in full.itertuples():
        result[f"L_b_env{row.environment}"] = row.b
    # Require positive slopes in both full-data environments.
    positive = (full.b > 0).all()
    gains = dict(
        k=k["I1b"] - k["I1c"],
        error=err["I1c"] - err["I1b"],
        loso=stability["I1b"] - stability["I1c"],
    )
    result["L_b_positive"] = positive
    for metric, gain in gains.items():
        result[f"L_{metric}_gain"] = gain
    result["L_effect"] = positive and min(gains.values()) >= 0 and max(gains.values()) > 0

    combined = pd.concat([summary, loso], ignore_index=True)
    for name in ("vetoed", "vetoed_false", "prevented_wrong"):
        result[f"I3_{name}"] = combined[name].sum()
    for method, base in I3_BASE.items():
        result[f"{method}_error_change"] = err[method] - err[base]
    worse = sum(err[m] > err[base] for m, base in I3_BASE.items())
    result["I3_worse_conditions"] = worse
    if result["I3_vetoed_false"] or worse:
        result["I3_decision"] = "不採用"
    elif result["I3_prevented_wrong"]:
        result["I3_decision"] = "採用"
    else:
        result["I3_decision"] = "保留（効果未検証）"
    return pd.DataFrame([result])


def run_split(baseline, env, subject, points, truth, blocks, inputs, fitted, tables):
    fits, models = fitted
    centres, shared = truth
    full = subject == ALL
    for method, model in models.items():
        tables["sigma_model"].append(
            dict(method=method, environment=env, subject=subject, **model)
        )
    if full:
        tables["sigma_compare"].extend(sigma_comparison(env, points, inputs, fits))

    wrong_pairs = {}
    for method in [*fits, *I3_BASE]:
        base = I3_BASE.get(method, method)
        fit = fits[base]
        res, out = assemble(inputs, fit, baseline.CFG.share_ratio, method in I3_BASE)
        routes, labels = label_routes(inputs, fit, res, centres)
        shares, missed, vetoes, legacy_missed, wrong = evaluate_sharing(out, labels, shared)
        wrong_pairs[method] = wrong
        prevented = len(wrong_pairs[base] - wrong)
        stats = summarize(routes, out, shares, missed, vetoes, legacy_missed, prevented)
        key = dict(method=method, environment=env)
        for name, details in (("shares", shares), ("missed", missed), ("vetoes", vetoes)):
            tables[name].extend(dict(**key, subject=subject, **row) for row in details)
        if not full:
            tables["loso"].append(dict(subject=subject, **key, **stats))
            continue
        if method == "B0":
            check_baseline(env, stats)
        tables["summary"].append(dict(**key, **stats))
        tables["routes"].extend(dict(**key, **row) for row in routes)
        baseline.topview_figure(
            env, points, pd.DataFrame(routes), pd.DataFrame(shares), out, res, blocks,
            OUT / f"{method}_env{env}.png",
        )


def save_results(tables):
    frames = {name: pd.DataFrame(rows) for name, rows in tables.items()}
    # Even when no candidate is rejected, emit a readable table with its schema.
    if frames["vetoes"].empty:
        frames["vetoes"] = pd.DataFrame(
            columns=[
                "method", "environment", "subject", "route_a", "peak_a", "route_b", "peak_b",
                "dist", "false_veto",
            ]
        )
    loso = frames["loso"]
    metrics = list(frames["summary"].columns.drop(["method", "environment"]))
    totals = loso.groupby(["subject", "method"])[metrics].sum()
    means = totals.groupby("method").mean()
    frames["criteria"] = judge(frames["summary"], loso, means, frames["sigma_model"])
    frames["loso"] = pd.concat(
        [loso, means.reset_index().assign(subject="mean", environment="sum")],
        ignore_index=True,
    )
    for name, frame in frames.items():
        frame.to_csv(OUT / f"{name}.csv", index=False, encoding="utf-8-sig")
    sigma_figure(frames["sigma_compare"])
    print(frames["summary"].to_string(index=False))
    print(frames["criteria"].T.to_string(header=False))


def main():
    import matplotlib

    matplotlib.use("Agg")
    baseline = load_baseline()
    baseline.configure_style()
    cfg = baseline.CFG
    points = pd.read_csv(OUTPUTS / "06_seats" / "seat_points.csv")
    subjects = pd.read_csv(
        OUTPUTS / "04_passage" / "sequences.csv", usecols=["trial_id", "subject"],
        dtype={"subject": str},
    )
    points = points.merge(subjects, on="trial_id", how="left", validate="one_to_one")
    if points.subject.isna().any() or points.subject.nunique() != 9:
        raise ValueError("Expected a subject for each trial and nine subjects in total")
    environments = {env: g for env, g in points.groupby("environment")}
    if set(environments) != {1, 2}:
        raise ValueError("Expected environments 1 and 2")
    truth = {env: ground_truth(g) for env, g in environments.items()}
    OUT.mkdir(parents=True, exist_ok=True)
    names = (
        "summary", "routes", "shares", "missed", "vetoes", "loso", "sigma_model", "sigma_compare",
    )
    tables = {name: [] for name in names}
    jobs = []
    with ProcessPoolExecutor(max_workers=min(20, os.cpu_count() or 1)) as pool:
        for subject in [ALL, *sorted(points.subject.unique())]:
            for env, g in environments.items():
                subset = g.loc[g.subject != subject, ["route", "px", "py", "L", "head_deg"]]
                blocks, inputs = prepare(subset, cfg)
                future = pool.submit(fit_methods, inputs, cfg.sigma_m, cfg.max_k)
                jobs.append((env, subject, blocks, inputs, future))
        # Collect in submission order regardless of the number of workers.
        for env, subject, blocks, inputs, future in jobs:
            run_split(
                baseline, env, subject, environments[env], truth[env], blocks, inputs,
                future.result(), tables,
            )
    save_results(tables)


if __name__ == "__main__":
    main()
