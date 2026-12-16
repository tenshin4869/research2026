# 計画：改良 1（代表経路ごとの σ）と改良 3（向きによる共有の拒否）

日付：2026-12-14／状態：実行中
仕様：`research/preregistration.md`（ユーザー承認済み 2026-12-14）。この計画は事前登録を実装に移すだけで、数値・比較・判定基準は変えない。

## タスク
| # | 内容 | 難度 | 対象ファイル | 受け入れ |
|---|---|---|---|---|
| 1 | 推定の部品：σ を自由にした EM と k の選択（I1a）、環境で共通の σ(L) モデルの格子探索（I1b・I1c）、向きの補助関数、歩行距離 L、`assemble_hands` の拒否（I3）。`06_seats.py` で席点の表に L と到着の向きを追加 | C | `src/seatcount/seats.py`、`scripts/06_seats.py` | `tests/test_improvements.py`（Claude が作成、編集禁止）、既存テスト全件、ruff |
| 2 | 比較スクリプト：7 手法 × 2 環境、正解を固定した評価（k、席数、推定と独立な共有の正解、取りこぼしの理由、既存方式の評価）、被験者 1 人抜き、σ の比較、判定基準の真偽表、図。`reproduce.sh` に追加 | C | `scripts/07_improvements.py`（新規）、`reproduce.sh` | B0 が R-001 の数値を再現すること（スクリプト内の検査で落とす）、ruff、実行して出力ができること |

直列に行う（2 は 1 の関数を使う）。

## 受け入れ条件（全体）
- `uv run pytest -q` 全件成功、`uv run ruff check src scripts tests` 成功。
- `bash reproduce.sh <run_id>` で R-001 と同じ表が出て、さらに `outputs/07_improvements/` の結果が `research/evidence/<run_id>/` に保存される。
- 正解ラベル（席番号）は推定の関数に渡さない。評価にだけ使う。

## 実行と記録
- 実装後、Claude が run を実行し、`research/experiment-log.md` に記録、事前登録の基準で判定してユーザーに報告する。
- コミットはユーザーが行う（Claude は区切りで提案する）。
