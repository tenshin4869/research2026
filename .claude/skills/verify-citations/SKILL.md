---
name: verify-citations
description: 参考文献（.bib や Markdown の文献リスト）が実在するかを Crossref・arXiv・OpenAlex の API で確かめるとき、または OpenAlex で文献を検索するときに使う。
---

# 引用の実在確認と文献検索

```bash
node .claude/skills/verify-citations/scripts/verify-citations.mjs check refs.bib        # 表を出力。NG があれば終了コード 1
node .claude/skills/verify-citations/scripts/verify-citations.mjs check refs.md --json
node .claude/skills/verify-citations/scripts/verify-citations.mjs search "contrastive learning graph" --n 20 --from 2023
```

- DOI があれば Crossref、arXiv ID があれば arXiv、どちらもなければ OpenAlex のタイトル検索で照合する。
- 「実在」と「タイトル一致」の両方が OK のものだけを使う。NG は人が確認する。
- この結果は API の照合だけ。引用した主張を本当に支えているかは `citation-verifier` エージェントが確かめる。
