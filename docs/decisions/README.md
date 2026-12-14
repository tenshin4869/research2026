# 決定記録

1 決定 1 ファイル（`D-001-<english-slug>.md`）。作成は `node .claude/skills/pivot/scripts/new-decision.mjs --title "..." --slug ...`。

```yaml
---
id: D-001
status: active        # proposed / active / superseded / rejected
date: YYYY-MM-DD
supersedes: []
superseded_by: null
---
```

- 本文は「決定」「理由」「却下した代替案」だけを短く書く。
- 決定の本文は書き換えない。方針が変わったら新しい決定を作り、古いものの status を変える。
- 有力だったが採らなかった案も `status: rejected` で残す（`ideate` の照合に使う）。
