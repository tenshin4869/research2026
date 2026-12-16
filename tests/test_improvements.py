"""Acceptance tests for improvements I1 (per-route sigma) and I3 (heading veto).
Preregistration: research/preregistration.md. Do not edit (implementer)."""

import numpy as np
import pandas as pd


def _rows(centres, sigma, n, seed):
    rng = np.random.default_rng(seed)
    return np.concatenate([rng.normal(c, sigma, n) for c in centres])


# --- I1a: sigma free per route ---------------------------------------------------------------


def test_fit_grid_clouds_free_recovers_sigma():
    from seatcount.seats import fit_grid_clouds_free

    x = _rows([0.0], 0.6, 2000, 0)
    ll, centres, shares, sigma = fit_grid_clouds_free(x, 1, pitch=1.0)
    assert abs(sigma - 0.6) < 0.03
    assert abs(centres[0]) < 0.05
    assert np.isfinite(ll)


def test_fit_grid_clouds_free_respects_bounds():
    from seatcount.seats import fit_grid_clouds_free

    x = _rows([0.0], 0.05, 500, 1)  # much narrower than the lower bound
    _, _, _, sigma = fit_grid_clouds_free(x, 1, pitch=1.0, sigma_bounds=(0.2, 1.5))
    assert sigma == 0.2


def test_grid_k_free_finds_two_separated_seats():
    from seatcount.seats import grid_k_free

    x = _rows([-0.75, 0.75], 0.35, 300, 2)
    r = grid_k_free(x, pitch=1.5, max_k=3)
    assert r["k"] == 2
    assert abs(r["sigma"] - 0.35) < 0.05
    assert len(r["bic"]) == 3
    # BIC counts the free sigma: -2 logL + (k + 1) ln n
    from seatcount.seats import fit_grid_clouds_free

    ll1 = fit_grid_clouds_free(x, 1, 1.5)[0]
    assert np.isclose(r["bic"][0], -2 * ll1 + 2 * np.log(len(x)))


def test_grid_k_free_single_seat():
    from seatcount.seats import grid_k_free

    assert grid_k_free(_rows([0.0], 0.5, 300, 3), pitch=0.672, max_k=3)["k"] == 1


# --- I1b / I1c: shared sigma model over the routes of one environment -------------------------


def _blocks(a, b, Ls, n=400, seed=10):
    return {
        f"r{i}": dict(
            x=_rows([0.0], np.sqrt(a**2 + (b * L) ** 2), n, seed + i), L_mean=L, pitch=1.0
        )
        for i, L in enumerate(Ls)
    }


A_GRID = np.round(np.arange(0.20, 0.80 + 1e-9, 0.02), 2)
B_GRID = np.round(np.arange(0.0, 0.15 + 1e-9, 0.005), 3)


def test_shared_sigma_model_recovers_distance_growth():
    from seatcount.seats import fit_shared_sigma_model

    blocks = _blocks(0.4, 0.08, [2.0, 4.0, 6.0, 8.0])
    r = fit_shared_sigma_model(blocks, A_GRID, B_GRID, max_k=3)
    assert abs(r["b"] - 0.08) <= 0.03
    assert abs(r["a"] - 0.4) <= 0.1
    assert set(r["routes"]) == set(blocks)
    for name, v in r["routes"].items():
        assert v["k"] == 1
        assert np.isclose(v["sigma"], np.sqrt(r["a"] ** 2 + (r["b"] * blocks[name]["L_mean"]) ** 2))
    assert r["a_at_edge"] is False and r["b_at_edge"] is False


def test_shared_sigma_model_b_fixed_zero_and_penalty():
    from seatcount.seats import fit_shared_sigma_model, grid_k

    blocks = _blocks(0.5, 0.0, [2.0, 5.0], seed=20)
    r = fit_shared_sigma_model(blocks, A_GRID, np.array([0.0]), max_k=3)
    assert r["b"] == 0.0
    assert abs(r["a"] - 0.5) <= 0.06
    # total BIC = sum of each route's minimum grid_k BIC + (number of free grid params) ln N
    n_total = sum(len(v["x"]) for v in blocks.values())
    s = sum(grid_k(v["x"], r["a"], v["pitch"], 3)["bic"].min() for v in blocks.values())
    assert np.isclose(r["total_bic"], s + 1 * np.log(n_total))


def test_shared_sigma_model_reports_edge():
    from seatcount.seats import fit_shared_sigma_model

    blocks = _blocks(1.2, 0.0, [3.0, 4.0], seed=30)  # sigma beyond the a grid
    r = fit_shared_sigma_model(blocks, A_GRID, B_GRID, max_k=1)
    assert r["a_at_edge"] is True or r["b_at_edge"] is True


# --- I3: heading helpers and veto ------------------------------------------------------------


def test_heading_helpers():
    from seatcount.seats import circular_mean_deg, heading_diff_deg

    assert abs(abs(circular_mean_deg([170.0, -170.0])) - 180.0) < 1e-6
    assert np.isclose(circular_mean_deg([80.0, 100.0]), 90.0)
    assert np.isclose(heading_diff_deg(170.0, -170.0), 20.0)
    assert np.isclose(heading_diff_deg(-90.0, 90.0), 180.0)
    assert np.isclose(heading_diff_deg(10.0, 50.0), 40.0)


def test_arrival_heading_and_walked_from_last_pin():
    from seatcount.seats import arrival_heading_deg, walked_from_last_pin

    # straight east 3 m, then north 2 m (0.5 m steps)
    xy = np.array([[0.5 * i, 0.0] for i in range(7)] + [[3.0, 0.5 * j] for j in range(1, 5)])
    walked = np.concatenate([[0.0], np.cumsum(np.hypot(*np.diff(xy, axis=0).T))])
    assert np.isclose(arrival_heading_deg(xy, walked, window_m=1.0), 90.0)
    steps = pd.DataFrame(
        dict(t=np.arange(len(xy), dtype=float), x=xy[:, 0], y=xy[:, 1],
             length_m=np.concatenate([[0.0], np.full(len(xy) - 1, 0.5)]))
    )
    # pins: (t, raw, target); the last pin is not used for the seat point
    pins = [(2.0, 1 + 0j, 1 + 0j), (6.5, 3 + 0j, 3 + 0j)]
    assert np.isclose(walked_from_last_pin(steps, pins), 5.0 - 1.0)  # from t=2 (1.0 m walked)
    assert np.isclose(walked_from_last_pin(steps, pins[:1]), 5.0)  # no used pin: from the start


def test_assemble_hands_veto_before_confirmation():
    from seatcount.seats import assemble_hands

    one = {"seats": np.array([[0.0, 0.0]])}
    res = {"A": one, "B": {"seats": np.array([[0.1, 0.0]])}, "C": {"seats": np.array([[0.2, 0.0]])}}
    # without veto: the closest pair A-B is shared first; B and A are then used, so C stays alone
    base = assemble_hands(res, share_dist_m=0.5)
    assert base.seat_id.nunique() < 3
    assert base.attrs["vetoed"] == []
    # veto A-B before confirmation: A-C may still be shared
    out = assemble_hands(res, 0.5, veto=lambda ra, rb: {ra, rb} == {"A", "B"})
    sid = dict(zip(out.route, out.seat_id, strict=True))
    assert sid["A"] != sid["B"]
    assert len(out.attrs["vetoed"]) == 1
    v = out.attrs["vetoed"][0]
    assert {v["route_a"], v["route_b"]} == {"A", "B"}
    # no veto function = previous behaviour
    assert assemble_hands(res, 0.5, veto=None).seat_id.tolist() == base.seat_id.tolist()
