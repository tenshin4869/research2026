---
name: fresh-review
description: 方針転換の後や週に 1 回、現在の文書に古い前提や矛盾が残っていないかを、過去の会話を知らない新しい目で点検するときに使う。
---

# 新しい目での点検

1. 機械的な点検：`node .claude/skills/check-stale-refs/scripts/check-stale-refs.mjs .`
2. `Agent` ツールで新しいサブエージェント（model: sonnet）を起動し、**次のファイルのパスだけ**を渡す：`docs/CURRENT.md`、有効な決定（`status: active`）、`docs/specs/` と `docs/plans/` の進行中のもの、`AGENTS.md`。`archive/` と `journal/` は渡さない。
3. 依頼内容：
   - 目的と合わない計画やタスク
   - 文書どうしの矛盾（spec と plan、CURRENT と決定）
   - 有効な決定に書かれていない前提に依存している記述
   - 「以前は」「やめた」など、現在形でない記述
4. 報告を受けたら、直すべきものを直し、必要なら `pivot` を使う。
