#!/usr/bin/env bash
# 初期検証（理想環境：始点・初期方向が既知）の結果を再生成する。
# 必要：uv、data/20260917_実験データ/（実験データ。git には入れていない）
# 使い方：bash reproduce.sh [run_id]   → research/evidence/<run_id>/ に結果の表を保存
set -euo pipefail
export PYTHONUTF8=1   # Windows（cp932）で記号を print すると落ちるため
cd "$(dirname "$0")"
RUN_ID="${1:-R-$(date +%Y%m%d-%H%M%S)}"
uv sync -q
uv run pytest -q
rm -rf outputs/cache   # PDR から計算し直す
for s in 03_anchors 04_passage 05_classify 06_seats 06za_seat_count 11_seat_count_results 07_improvements; do
  echo "== $s"; uv run python "scripts/$s.py" > /dev/null
done
EV="research/evidence/$RUN_ID"; mkdir -p "$EV"
cp outputs/11_results/table_*.csv outputs/06_seats/seat_count_final/{routes,shares,summary}.csv "$EV/"
mkdir -p "$EV/improvements"
cp outputs/07_improvements/*.csv "$EV/improvements/"
git rev-parse HEAD > "$EV/commit.txt"
git status --porcelain -- src scripts pyproject.toml uv.lock > "$EV/dirty.txt"
echo "saved: $EV"; cat "$EV/table_counts.csv"
