@AGENTS.md
@.claude/harness-global.md

# Claude 固有
- ハーネス（ai-harness）はこのリポジトリ内に取り込んである（`.harness/UPSTREAM.md`）。クラウドのセッションでも `~/.claude` に頼らずに動くよう、スキル・エージェント・フックはすべて `.claude/` 以下にある。
- フックやスキルのスクリプトを変えたら `node .harness/selftest.mjs` を実行する。
