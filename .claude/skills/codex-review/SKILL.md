---
name: codex-review
description: 計画・仕様・事前登録・論文草稿などの文書、またはコードの差分を、Codex（GPT）に読み取り専用で独立レビューさせるときに使う。Claude が書いたものを別ファミリーのモデルに批判させたいとき。
---

# Codex による独立レビュー

```bash
# 文書（計画、仕様、事前登録、草稿）
node .claude/skills/codex-review/scripts/codex-review.mjs --target <file> --lens adversarial,feasibility [--deep]
# コード差分
node .claude/skills/codex-review/scripts/codex-review.mjs --base <ref> --lens correctness,security [--deep]
```

- 観点（lens）：adversarial / feasibility / correctness / security / spec / research。複数指定すると並列に実行する。
- 既定は Astra/medium。`--deep` で Astra/high（難度 C、投稿前、重要なセキュリティ変更のみ）。
- 結果は `.harness/tmp/reviews/*.md`。Codex には自分のメモや過去の議論を渡さない（独立性を保つ）。
- 指摘の採否は Claude が決め、ledger に Ruling として記録する。複数の観点が同じ問題を指摘したら重大度を上げる。

## 公式プラグインとの関係
`openai/codex-plugin-cc` を入れている場合は `/codex:review`、`/codex:adversarial-review` も使える。どちらを使ってもよいが、review gate（Stop フックで毎回レビュー）は使用量を急速に消費するので有効にしない。
