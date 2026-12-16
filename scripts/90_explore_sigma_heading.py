"""Exploratory: (1) per-seat spread vs walked distance L from the last used pin, (3) final
heading per seat. Development data, labels used -> NOT a confirmatory result (2026-12-14).

Usage: uv run python scripts/90_explore_sigma_heading.py .   (after reproduce.sh)
Notes: research/notes/2026-12-14-explore-improvements-1-3.md
"""

import sys
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.stats import spearmanr, wilcoxon

ROOT = Path(sys.argv[1])
sys.path.insert(0, str(ROOT / "src"))
from seatcount.anchors import AnchorConfig, align_points  # noqa: E402
from seatcount.experiment import cache_for_mode, pdr_cache  # noqa: E402

cache = cache_for_mode(
    pdr_cache(ROOT / "data" / "20260917_実験データ", ROOT / "outputs/cache/pdr.pkl"), "route8"
)
turns = pd.read_csv(ROOT / "outputs/03_anchors/route8/turns.csv", keep_default_na=False)
anchors = pd.read_csv(ROOT / "outputs/03_anchors/route8/anchors.csv")
pts = pd.read_csv(ROOT / "outputs/06_seats/seat_points.csv")
by_tid = dict(tuple(turns[turns.anchor_id != ""].sort_values("t_mid").groupby("trial_id")))
cfg = AnchorConfig()
rows = []
for r in pts.itertuples():
    c = {
        a.anchor_id: complex(a.x, a.y)
        for a in anchors[anchors.environment == r.environment].itertuples()
    }
    g = by_tid[r.trial_id]
    pins = [(x.t_mid, complex(x.x, x.y), c[x.anchor_id]) for x in g.itertuples()]
    tr = cache["trials"][r.trial_id]
    st = tr["steps"].iloc[: tr["end_step_index"] + 2]
    used = pins[:-1]
    xy = align_points(st.t.to_numpy(), st[["x", "y"]].to_numpy(), used, cfg)
    walked = np.concatenate([[0], np.cumsum(st.length_m.to_numpy()[1:])])
    t_pin = used[-1][0] if used else -np.inf
    L = walked[-1] - np.interp(max(t_pin, st.t.iloc[0]), st.t, walked)
    # final heading: direction of the last ~1.0 m of the corrected path
    j = int(np.searchsorted(walked, walked[-1] - 1.0))
    d = xy[-1] - xy[min(j, len(xy) - 2)]
    rows.append(
        dict(
            trial_id=r.trial_id,
            env=r.environment,
            route=r.route,
            seat=r.seat,
            px=r.px,
            py=r.py,
            L=L,
            head_deg=np.degrees(np.arctan2(d[1], d[0])),
        )
    )
df = pd.DataFrame(rows)
print("== (1) per (env, route, seat) with n>=10: spread sd (2D rms) and mean L from last used pin")
out = []
for (e, rt, s), m in df.groupby(["env", "route", "seat"]):
    if len(m) < 10:
        continue
    sd = float(np.sqrt(m[["px", "py"]].var().sum() / 2))
    out.append(
        dict(env=e, route=rt, seat=s, n=len(m), sd_m=round(sd, 3), L_mean=round(m.L.mean(), 2))
    )
o = pd.DataFrame(out)
print(o.to_string(index=False))
print("corr(sd, L) =", round(o[["sd_m", "L_mean"]].corr().iloc[0, 1], 3))
# within-group: residual distance from seat-route centroid vs own L
df["res"] = (
    df.groupby(["env", "route", "seat"])[["px", "py"]]
    .transform(lambda v: v - v.mean())
    .pow(2)
    .sum(axis=1)
    ** 0.5
)
big = df.groupby(["env", "route", "seat"]).trial_id.transform("size") >= 10
q = pd.qcut(df[big].L, 4)
print("residual rms by L quartile (within seat x route):")
print(
    df[big]
    .groupby(q, observed=True)
    .res.apply(lambda v: round(float(np.sqrt((v**2).mean() / 2)), 3))
    .to_string()
)
print("\n== (3) final heading (deg, circular mean / circular sd) per env, seat")


def circ(v):
    z = np.exp(1j * np.radians(v)).mean()
    return pd.Series(
        dict(
            mean=round(np.degrees(np.angle(z)), 1),
            csd=round(np.degrees(np.sqrt(-2 * np.log(abs(z)))), 1),
            n=len(v),
        )
    )


print(df.groupby(["env", "seat"]).head_deg.apply(circ).unstack().to_string())
print("\n per env, route, seat (n>=10):")
print(df[big].groupby(["env", "route", "seat"]).head_deg.apply(circ).unstack().to_string())

print("\n== (1b) within each (env, route, seat) group: rms residual, short-L half vs long-L half")

rr = []
for k, m in df[big].groupby(["env", "route", "seat"]):
    med = m.L.median()
    lo, hi = m[m.L <= med].res, m[m.L > med].res
    rho = spearmanr(m.L, m.res).statistic
    rr.append(
        dict(
            group=k,
            n=len(m),
            L_iqr=round(m.L.quantile(0.75) - m.L.quantile(0.25), 2),
            rms_short=round(float(np.sqrt((lo**2).mean() / 2)), 3),
            rms_long=round(float(np.sqrt((hi**2).mean() / 2)), 3),
            rho=round(rho, 2),
        )
    )
rr = pd.DataFrame(rr)
print(rr.to_string(index=False))
print(
    "groups long>short:",
    int((rr.rms_long > rr.rms_short).sum()),
    "/",
    len(rr),
    " median rho:",
    rr.rho.median(),
    " wilcoxon p (rho vs 0):",
    round(wilcoxon(rr.rho).pvalue, 4),
)
