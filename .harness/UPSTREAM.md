# ai-harness の取り込み記録

- 取り込み元：https://github.com/tenshin4869/ai-harness
- コミット：ea96b67（Move difficulty B and plan reviews to GPT-6.3 Astra (D-005)）
- 取り込み日：2026-12-14
- ライセンス：MIT（`.harness/LICENSE-ai-harness`）

## 方式：プロジェクト内に取り込む

上流の `install.ps1` は `~/.claude`・`~/.agents`・`~/.codex` にグローバルに入れる方式だが、このリポジトリはクラウドの使い捨てコンテナでも作業するため、
ハーネス一式をリポジトリの中に置き、clone しただけで動くようにした。

| 上流 | このリポジトリ |
|---|---|
| `template/`（`-Research` 付き） | リポジトリ直下にそのまま展開 |
| `global/skills/` | `.claude/skills/` |
| `global/claude/agents/` | `.claude/agents/` |
| `global/claude/hooks/` | `.claude/hooks/` |
| `global/claude/settings.hooks.json` | `.claude/settings.json` の `hooks`（`${HARNESS_DIR}` → `$CLAUDE_PROJECT_DIR`） |
| `global/claude/CLAUDE.md` | `.claude/harness-global.md`（`CLAUDE.md` から `@` で取り込む） |
| `global/codex/AGENTS.md`, `config.example.toml` | `.harness/codex/`（Codex を使う機械で `~/.codex/` に置く） |
| `scripts/selftest.mjs` | `.harness/selftest.mjs`（パスを合わせ、`merge-settings` のテストを除いた） |

## 上流から変えた箇所（これだけ）
1. `.claude/skills/**/SKILL.md`：`~/.agents/skills/` → `.claude/skills/`（プロジェクト直下から実行する前提）
2. `.claude/hooks/pre-compact.mjs`：snapshot.mjs への相対パス（`../../skills` → `../skills`）
3. `AGENTS.md`・`CLAUDE.md`・`.harness/config.json`・`docs/CURRENT.md`：雛形の空欄を埋めた

上流を更新したら、上の対応表に従ってコピーし直し、変更箇所 1〜2 を当て直してから `node .harness/selftest.mjs` を実行する。

## Codex について
`codex-implement` / `codex-review` は Codex CLI（`npm i -g @openai/codex` と `codex login`）が必要。
クラウドのセッションでは Codex CLI が入っておらず、ネットワーク上も OpenAI の API に届かないため、Codex を使う工程は手元の機械で行う。
