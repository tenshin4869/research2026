# AGENTS.md — research2026（修士研究）

<!-- 100〜200 行以内の「目次」。コードを読めば分かることは書かない。 -->

## 概要
修士研究のリポジトリ。テーマは未確定（`research/question.md` で固める）。
運用は ai-harness（Claude が司令塔・レビュアー、Codex が実装者）に従う。取り込み元と対応表は `.harness/UPSTREAM.md`。

## コマンド
- セットアップ：Node.js 20 以上（フックとスクリプト用）。研究用の言語環境は決まり次第ここに書く。
- テスト：`node .harness/selftest.mjs`（ハーネスの自己テスト。研究コードのテストは決まり次第追加）
- 型チェック / lint：未定
- ビルド：なし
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
- 結果を見た後で分析条件を変えたら `research/preregistration.md` に理由と日時を残す。
