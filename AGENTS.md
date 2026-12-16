# AGENTS.md — research2026（修士研究）

<!-- 100〜200 行以内の「目次」。コードを読めば分かることは書かない。 -->

## 概要
修士研究のリポジトリ。スマートフォンの PDR 歩行軌跡だけから、利用場所の配置と席数を推定する（`research/question.md`）。
コード（`src/seatcount/`、`scripts/`、`tests/`）は `tenshin4869/pdr_track_veiw`（2378b6f）から必要な部分だけを取り込んだもの（`docs/plans/import-existing-code/plan.md`）。
運用は ai-harness（Claude が司令塔・レビュアー、Codex が実装者）に従う。取り込み元と対応表は `.harness/UPSTREAM.md`。

## コマンド
- セットアップ：`uv sync`（Python 3.12）。フックとスクリプト用に Node.js 20 以上。
- テスト：`uv run pytest -q`（研究コード）、`node .harness/selftest.mjs`（ハーネス）
- lint：`uv run ruff check src scripts tests`
- 初期検証の再現：`bash reproduce.sh <run_id>`（結果の表を `research/evidence/<run_id>/` に保存）
- 実験データ：`data/20260917_実験データ/`（git に入れない。`.harness/config.json` で編集禁止）
- 古い参照の点検：`node .claude/skills/check-stale-refs/scripts/check-stale-refs.mjs .`

## 目次
- 現在地：`docs/CURRENT.md`
- 決定記録：`docs/decisions/`（`status: active` のものだけが有効）
- 仕様：`docs/specs/`、計画：`docs/plans/`
- 研究：`research/`（問い `question.md`、事前登録 `preregistration.md`、実験ログ `experiment-log.md`、主張台帳 `claims.json`、証拠 `evidence/`）
- アイデア出し用の課題設定：`problem.md`
- ハーネス：スキル `.claude/skills/`、サブエージェント `.claude/agents/`、フック `.claude/hooks/`、設定 `.harness/config.json`

## 規則
- `archive/` と `journal/` は過去の記録。ユーザーが求めたときだけ読む。
- 実装者（Codex）は brief の対象ファイル以外を変更しない。受け入れテストを編集しない。コミットしない。
- 論文の結果の図・表はスクリプトで生成する。画像生成モデルでデータの図を作らない。
- 参考文献の実在確認はスクリプト（`verify-citations`）で行う。
- `src/seatcount/layout.py` の正解の配置（SEATS など）は評価と図にだけ使う。推定のコードに渡さない。
- 記録の `Location.csv`（GPS）は、ユーザーの判断なしに読まない。
- コミットと push はユーザーが行う。Claude は区切りでコミットを提案するだけで、実行しない（`.claude/settings.json` で拒否）。
- 結果を見た後で分析条件を変えたら `research/preregistration.md` に理由と日時を残す。
