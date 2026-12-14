---
name: check-stale-refs
description: 廃止・却下した決定の ID や archive/ へのリンクが、現在有効な文書やコードに残っていないかを機械的に調べるときに使う。方針転換の後、PR の前に実行する。
---

# 廃止した参照の検出

```bash
node .claude/skills/check-stale-refs/scripts/check-stale-refs.mjs [projectDir]              # 有効な文書だけ
node .claude/skills/check-stale-refs/scripts/check-stale-refs.mjs . --ids D-004,REQ-007 --all # 指定 ID をコード含め全体から
```

- `docs/decisions/` の frontmatter で `status: superseded | rejected` の ID を集め、`CURRENT.md`、`AGENTS.md`、`CLAUDE.md`、`problem.md`、`docs/specs/`、`docs/plans/`、`research/*.md|json` から探す。
- 同じ行に「廃止」「superseded」「却下」「置き換え」があれば意図的な言及として無視する。
- 見つかれば終了コード 1。
