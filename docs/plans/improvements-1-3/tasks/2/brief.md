# Task 2: 改良 1・3 の比較スクリプト（難度 C）

## 目的
事前登録 `research/preregistration.md` の比較（7 手法 × 2 環境、評価指標 1〜6、被験者 1 人抜き、判定基準）を行うスクリプト `scripts/07_improvements.py` を新しく作り、`reproduce.sh` から実行されるようにする。推定の部品は `src/seatcount/seats.py` にある（`grid_k`、`grid_k_free`、`fit_shared_sigma_model`、`circular_mean_deg`、`heading_diff_deg`、`assemble_hands(..., veto=...)`、`describe_blocks`、`block_relations`、`furniture_groups`、`block_candidates`）。**事前登録の数値・定義を変えない。** 迷ったら事前登録の文言に従い、報告に書く。

## 入力
- `outputs/06_seats/seat_points.csv`：trial_id, environment, route, seat, px, py, L, head_deg（`scripts/06_seats.py` の出力）。
- 被験者：`outputs/04_passage/sequences.csv` の subject を trial_id で結合する。
- 共通の設定は `scripts/06za_seat_count.py` の `CountConfig`（σ 0.5745、席間隔、伸び 1.12、max_k 3、share_ratio 0.5）を `importlib` で読み込んで使う（値を書き写さない）。

## 手法（事前登録の「比較手法」）
`B0`、`I1a`、`I1b`、`I1c`、`I3`、`I1a+I3`、`I1b+I3` の 7 つ。各環境で：
1. 経路ごとのブロック（`describe_blocks`）、席種（`block_relations` → `furniture_groups`）、主軸座標 xa ＝ (点 − 重心)·主軸。ここまでは全手法で共通（`06za_seat_count.run_env` と同じ）。
2. k と σ：
   - B0・I3：`grid_k(xa, CountConfig.sigma_m, pitch, max_k)`。
   - I1a（＋I3）：`grid_k_free(xa, pitch, max_k)`（σ の範囲 0.2〜1.5 m、初期値 0.5745）。
   - I1b（＋I3）：`fit_shared_sigma_model(blocks, a_grid, b_grid, max_k)`、`a_grid` ＝ 0.20〜0.80（0.02 刻み）、`b_grid` ＝ 0〜0.15（0.005 刻み）。`L_mean` はその経路の軌跡の L の平均、`pitch` は席種の間隔。
   - I1c：同じで `b_grid` ＝ [0.0]。
3. 候補：`block_candidates(重心, 主軸, k, pitch)`。
4. 共有：`assemble_hands(res, share)`、`share(ra, rb) ＝ share_ratio × min(pitch_a, pitch_b)`（06za と同じ）。`+I3` の手法では `veto(ra, rb) ＝ heading_diff_deg(到着の向き_ra, 到着の向き_rb) > 90`。経路の到着の向き ＝ その経路の軌跡の head_deg の `circular_mean_deg`。
5. 席数 ＝ `assemble_hands` の出力の seat_id の数。
- `+I3` の手法は、k と σ を対応する手法（B0、I1a、I1b）の結果から再利用してよい（k は拒否に依存しない）。

## 評価（正解は全員のデータで決めて固定する）
- 正解の席の集合（経路ごと）：全員のデータで、その経路の軌跡が 10 本以上の席（なければ最多の席）。正解の k ＝ その数。06za と同じ定義。
- 候補のラベル：候補ごとに、その経路の正解の席の重心（全員のデータ）で最も近い席。
- 主指標：k の正解数（2 環境で 10 経路中）、席数の絶対誤差 |席数 − 8| の 2 環境の合計。
- 共有（事前登録の評価指標 3）：
  - 正解の共有 ＝ 同じ環境で正解の席の集合が重なる 2 経路の組と、その席（全員のデータで固定）。
  - 推定された共有（`assemble_hands` で 2 経路の候補が同じ seat_id）を、経路の組が正解の共有の組なら「正しい」、そうでなければ「誤り」。
  - 取りこぼし ＝ 推定されなかった正解の共有。理由：2 経路の**端の候補**（index 0 と k−1）のどちらかに、その席のラベルが付いた候補がなければ `candidate_missing`、両方にあれば `not_shared`。
  - 既存方式の評価（06za の `run_env` と同じ：候補ラベルが同じなら正しい共有、同じラベルの端どうしで共有されなかったものが取りこぼし）も `legacy_*` 列として出す。
- I3（評価指標 6）：拒否した候補の数（`attrs["vetoed"]`）、そのうち経路の組が正解の共有の組だった数（誤った拒否）、防いだ誤った共有の数（対応する I3 なしの手法で確定した「誤り」の共有のうち、I3 ありで確定しなかった経路の組の数）。
- 被験者 1 人抜き（評価指標 4）：9 人それぞれについて、その被験者の軌跡を両環境から除いて、上の 1〜5（I1b・I1c は a, b の推定し直しを含む）をやり直す。正解（k、共有、候補のラベル用の重心）は全員のデータのものを使う。手法ごとに、k の正解数（2 環境の合計）と絶対誤差（2 環境の合計）の 9 回の平均。I3 の誤った拒否もここで数える。
- σ の比較（評価指標 5）：手法（B0、I1a、I1b、I1c）・環境・経路ごとの推定 σ と、正解の席ごとの、その経路の主軸に射影した 1 次元の標準偏差（10 本以上の席のみ）、参考の 2 次元の値（重心からの距離の RMS ÷ √2）。
- 判定基準：事前登録の「成功・失敗の判定基準」をそのまま計算して `criteria.csv` に出す（各案の 3 条件の真偽、満たすか、採用案、L の効果の判定とその 3 指標の比較、I3 の 3 段階の判定とその根拠の数）。

## 検査（満たさなければ例外で止める）
- 全員のデータの B0 が R-001 と一致すること：環境 1 の席数 9・環境 2 の席数 5、k の正解数 3 と 3、既存方式の共有 1 と 1（どちらも正しい共有 0）、既存方式の取りこぼし 1 と 0。

## 出力（`outputs/07_improvements/`、git の対象外）
- `summary.csv`（手法 × 環境：k_sum、k_correct、final、abs_err、shares_correct、shares_wrong、missed_candidate、missed_judgment、legacy_shares、legacy_shares_correct、legacy_missed、vetoed、vetoed_false、prevented_wrong）
- `routes.csv`（手法 × 環境 × 経路：seat_type、n、L_mean、heading_deg、sigma、k、k_true、true_seats、cand_labels）
- `shares.csv`、`missed.csv`、`vetoes.csv`、`loso.csv`（被験者 × 手法 × 環境、および平均）、`sigma_model.csv`（I1b・I1c、環境、全員／抜いた被験者、a、b、端かどうか、total_bic）、`sigma_compare.csv`、`criteria.csv`
- 図：手法 × 環境の上面図（06za の `topview_figure` を `importlib` で再利用してよい）、各経路の推定 σ と L_mean の図（I1a、I1b、I1c と、正解から求めた散らばり）。
- 標準出力に summary と criteria を表示する。

## 性能
- 全体（7 手法、全員と 9 回の 1 人抜き）が手元の PC でおおむね 10 分以内に終わること。`+I3` の手法での k・σ の再利用、同じ入力の `fit_shared_sigma_model` の結果の再利用をする。
- 実測：実データの環境 1 で I1b の `fit_shared_sigma_model` 1 回に約 275 秒（大半は既存の `fit_grid_clouds` 内の `scipy.special.logsumexp`）。I1b は 2 環境 ×（全員＋9 回）＝ 20 回必要なので、**(環境, 全員／抜いた被験者) の単位で `concurrent.futures.ProcessPoolExecutor` により並列化する**（この PC は 28 コア。`max_workers` は `min(20, os.cpu_count())` 程度）。結果は並列化の有無で変わらないこと（決定的）。`seats.py` の既存関数は変更しない（対象ファイル外）。
- Windows では `ProcessPoolExecutor` に渡す関数はモジュールの最上位に定義し、`if __name__ == "__main__":` の下から起動する。

## `reproduce.sh` の変更
- 実行するスクリプトの並びの最後に `07_improvements` を足す。
- `outputs/07_improvements/*.csv` を `$EV/improvements/` にコピーする。既存の保存物と出力の表示は変えない。

## 受け入れ条件
- [ ] `PYTHONUTF8=1 uv run python scripts/07_improvements.py` が成功し、上の出力がすべてできる（B0 の検査を通る）。
- [ ] `uv run pytest -q` と `uv run ruff check src scripts tests` が通る。
- [ ] 正解の席ラベル・正解の配置（`seatcount.layout`）を推定（k、σ、a・b、共有、拒否）に使っていない。評価と図にだけ使う。
- [ ] 手法の数値（格子、90°、σ の範囲など）が事前登録と一致する。

## 対象ファイル（これ以外は変更禁止）
- `scripts/07_improvements.py`（新規）
- `reproduce.sh`

## 参照する文書
- `research/preregistration.md`（全体。特に「比較手法」「評価指標」「成功・失敗の判定基準」）
- `scripts/06za_seat_count.py`（`run_env`、`topview_figure`、`CountConfig`）
- `src/seatcount/seats.py`

## 実行するコマンド
- `PYTHONUTF8=1 uv run python scripts/06_seats.py`（L・head_deg の列がなければ先に）
- `PYTHONUTF8=1 uv run python scripts/07_improvements.py`
- `uv run pytest -q`、`uv run ruff check src scripts tests`

## 報告
`docs/plans/improvements-1-3/tasks/2/report.md` に、変更したファイルと要点、実行したコマンドと結果（所要時間を含む）、判断に迷った点を書く。**結果の数値（各手法の席数など）の解釈は書かなくてよい。**
