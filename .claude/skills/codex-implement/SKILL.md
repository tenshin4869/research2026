---
name: codex-implement
description: タスクの brief を Codex に渡して実装させるときに使う。dev-workflow の④から呼ばれる。難度クラスで Codex のモデルと effort が決まる。
---

# Codex に実装させる

```bash
node .claude/skills/codex-implement/scripts/codex-implement.mjs --brief <brief.md> --class <A|B|C> [--report <report.md>] [--cd <repo>] [--dry-run]
```

- 難度クラスとモデル：A = Sol/low、B = Astra/medium、C = Astra/high（`scripts/codex-lib.mjs` の `MODELS` で一元管理）。
- サンドボックスは workspace-write。Codex は brief の範囲だけを変更し、コミットしない（`~/.codex/AGENTS.md`）。
- 実装は数分〜数十分かかるので、Bash の `run_in_background` で実行し、完了通知を待つ。
- 終わったら report.md を読むが、**報告は信じず** `task-reviewer` と自分のテスト実行で確かめる。

## brief の書き方
```markdown
# Task <n>: <名前>（難度 B）
## 目的
## 受け入れ条件
- [ ] ...
## 受け入れテスト（編集禁止）
- tests/test_xxx.py::test_yyy
## 対象ファイル（これ以外は変更禁止）
- src/...
## 参照する文書
- docs/specs/<feature>.md の REQ-003
## 実行するコマンド
- pytest tests/test_xxx.py
```
計画全体や過去の経緯は渡さない。必要な情報だけを書く。
