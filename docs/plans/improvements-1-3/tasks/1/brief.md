# Task 1: 席数推定の部品（σ の推定、σ(L) モデル、向き、共有の拒否）（難度 C）

## 目的
事前登録 `research/preregistration.md`（「比較手法」の I1a・I1b・I1c・I3 の詳細）の推定部分を、`src/seatcount/seats.py` の関数として実装する。あわせて `scripts/06_seats.py` の出力 `seat_points.csv` に、軌跡ごとの歩行距離 L と到着の向きの列を足す。比較スクリプト（別タスク）はこれらの関数を使う。

## 実装する関数（`src/seatcount/seats.py`）
既存の関数・既存の挙動は変えない（`assemble_hands` は引数を 1 つ足すだけで、省略時は従来と同じ結果）。

1. `fit_grid_clouds_free(x, k, pitch, sigma_bounds=(0.2, 1.5), sigma0=0.5745, n_iter=300, tol=1e-9)` → `(loglik, centres (k,), shares (k,), sigma)`
   - 既存の `fit_grid_clouds` と同じ等間隔の k 個の正規分布で、σ も EM で推定する。M ステップの σ² ＝ Σ_i Σ_j r_ij (x_i − c − off_j)² / n を `sigma_bounds` に切り詰める。
   - 初期値：c ＝ 平均、混合比は等しく、σ ＝ `sigma0`（境界内に切り詰める）。k ＝ 1 でも σ は推定する（1 回の更新で閉じた形になる）。収束判定は既存と同じ（対数尤度の増加が tol 未満）。
2. `grid_k_free(x, pitch, max_k, sigma_bounds=(0.2, 1.5), sigma0=0.5745)` → `dict(k, centres, shares, sigma, bic)`
   - k ＝ 1..max_k で 1 を当て、BIC ＝ −2 logL ＋ (k ＋ 1) ln n が最小の k。`bic` は長さ max_k の配列。
3. `fit_shared_sigma_model(blocks, a_grid, b_grid, max_k)` → `dict(a, b, total_bic, routes, a_at_edge, b_at_edge)`
   - `blocks`：経路名 → `dict(x=主軸座標の 1 次元配列, L_mean=float, pitch=float)`。
   - 各 (a, b) で、各経路 r は σ_r ＝ √(a² ＋ (b·L_mean_r)²) を固定して既存の `grid_k(x, σ_r, pitch, max_k)` で k を選ぶ。環境全体の BIC ＝ Σ_r min(grid_k の bic) ＋ p ln N。N ＝ 全経路の点の数の合計、p ＝ 自由な格子パラメータの数（`len(b_grid) == 1` なら 1、そうでなければ 2）。
   - 最小の (a, b) を返す。同点なら a、b の小さい方。`routes`：経路名 → `dict(k, sigma, centres, shares, bic)`（最良の (a, b) での `grid_k` の結果と σ_r）。
   - `a_at_edge`／`b_at_edge`：最良の a（b）が格子の最小値か最大値に一致したら True（`b_grid` が 1 点だけなら `b_at_edge` は False）。Python の bool で返す。
   - 計算量に注意：格子は最大 31 × 31、経路 5 本程度、これを 18 回以上呼ぶ。同じ σ_r の `grid_k` を重複して計算しない程度の工夫はしてよいが、結果は上の定義どおりにする。
4. `circular_mean_deg(deg)` → 度の円周平均（−180〜180）。`heading_diff_deg(a, b)` → 2 つの向きの差の絶対値（0〜180 度）。
5. `arrival_heading_deg(xy, walked, window_m=1.0)` → 終点の手前 `window_m` の向き（度、+x から反時計回り）。`j = searchsorted(walked, walked[-1] - window_m)`、`d = xy[-1] - xy[min(j, len(xy) - 2)]`、`atan2(d_y, d_x)`。`walked` は各点までの歩行距離（先頭 0）。
6. `walked_from_last_pin(steps, pins)` → float。席点の補正に使う最後の補正点（`pins[:-1]` の最後、なければ歩き始め＝`steps.t` の最初）から、`steps` の最後までの歩行距離。歩行距離は `steps.length_m` の累積和（先頭行は 0）を時刻 `steps.t` で線形補間したもの。`pins` は `seat_point` と同じ時刻順の (t, raw, target)。
7. `assemble_hands(res, share_dist_m, veto=None)`：`veto(route_a, route_b) -> bool` が True の候補の組は、距離の短い順に共有を確定する**前に**候補から除く（確定後に取り消すのではない）。除いた候補を `df.attrs["vetoed"]` に `dict(route_a, peak_a, route_b, peak_b, dist)` のリストで入れる（`veto` が None なら空リスト）。それ以外の挙動・戻り値の列は変えない。

## `scripts/06_seats.py` の変更
- `seat_points.csv` に列 `L`（`walked_from_last_pin` の値）と `head_deg`（`arrival_heading_deg` の値、window 1.0 m）を足す。到着の向きは、席点と同じ補正（`align_points(..., pins[:-1], AnchorConfig())`）を軌跡全体（`steps.iloc[: end_step_index + 2]`）に適用した座標で求める。`walked` はその `steps` の `length_m` の累積和。
- 既存の列と値（px, py など）は変えない。図も変えない。

## 受け入れ条件
- [ ] `tests/test_improvements.py` の全テストが通る。
- [ ] 既存のテストがすべて通る（`uv run pytest -q`）。
- [ ] `uv run ruff check src scripts tests` が通る。
- [ ] 正解の配置（`seatcount.layout` の SEATS など）や席ラベルを、これらの関数で使わない。

## 受け入れテスト（編集禁止）
- `tests/test_improvements.py`

## 対象ファイル（これ以外は変更禁止）
- `src/seatcount/seats.py`
- `scripts/06_seats.py`

## 参照する文書
- `research/preregistration.md` の「比較手法」（I1a・I1b・I1c・I3 の詳細）
- 既存の `seats.fit_grid_clouds`、`seats.grid_k`、`seats.assemble_hands`、`seats.seat_point`、`anchors.align_points`

## 実行するコマンド
- `uv run pytest -q`
- `uv run ruff check src scripts tests`
- 実験データ（`data/`）があれば `PYTHONUTF8=1 uv run python scripts/06_seats.py` で `outputs/06_seats/seat_points.csv` に L と head_deg が出ることを確かめる（`outputs/` のファイルは変更してよい）。

## 報告
`docs/plans/improvements-1-3/tasks/1/report.md` に、変更したファイルと要点、実行したコマンドと結果、判断に迷った点を書く。
