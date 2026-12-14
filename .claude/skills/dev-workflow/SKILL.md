---
name: dev-workflow
description: 機能追加・改修・バグ修正など 3 ステップ以上の開発作業を、仕様 → 計画 → Codex 実装 → Claude レビュー → 振り返り → PR の流れで進めるときに使う。
---

# 開発の流れ（Claude が司令塔、Codex が実装）

成果物はすべて `docs/` 以下のファイルで受け渡す。会話の記憶に頼らない。

## ① 仕様（本体・Opus）
- ユーザーに質問して要件を固め、`docs/specs/<feature>.md` に書く。要件には `REQ-xxx` の ID を振る。
- 書く内容：目的、要件、受け入れ条件（検証できる形）、対象外、未決事項。
- **ユーザーの承認を得るまで②に進まない。** 小さなバグ修正なら spec は数行でよい。

## ② 計画（本体 + explorer、難度 C なら architect）
- `explorer` に調査させ、結果を `docs/plans/<feature>/explore.md` に書かせる。
- `docs/plans/<feature>/plan.md` にタスクを書く。各タスクに：
  - 入力・出力、受け入れ条件、受け入れテスト（あれば先に書く）、対象ファイル
  - **難度クラス**：A（小さく明確）/ B（通常）/ C（設計変更・並行処理・セキュリティ・性能・研究の核心）
- `docs/plans/<feature>/ledger.md` を作り、判断を「Ruling: 〜（理由）」として記録していく。

## ③ 計画レビュー（Codex）
- `node .claude/skills/codex-review/scripts/codex-review.mjs --target docs/plans/<feature>/plan.md --lens adversarial,feasibility`（C を含むなら `--deep`）
- 指摘ごとに採否を ledger に Ruling として記録し、plan を直す。

## ④ タスクごとのループ（直列。実装者を並列にしない）
0. 後のタスクの受け入れテストは赤のままなので、Stop フックの検証を一時停止する：`.harness/tmp/verify-paused` に理由を 1 行書く（例：「T2〜T6 未実装」）。**⑤の前に必ず消す。**
1. 基準コミットを記録する（`git rev-parse HEAD` を ledger へ）。
2. `docs/plans/<feature>/tasks/<n>/brief.md` を書く。**計画全体ではなく、そのタスクに必要なことだけ**を書く：目的、受け入れ条件、受け入れテスト、対象ファイル、参照すべき文書、実行すべきテストコマンド。
3. Codex に実装させる（長くかかるので Bash の background で実行）：
   `node .claude/skills/codex-implement/scripts/codex-implement.mjs --brief docs/plans/<feature>/tasks/<n>/brief.md --class <A|B|C>`
4. `task-reviewer` に brief・基準コミット・report.md を渡してレビューさせる（review.md）。
5. 不合格なら：指摘を brief に追記して再実装（最大 2 回）→ 3 回目は 1 つ上のクラス（A なら `--class B`、B なら `--class C`）→ それでも駄目なら**計画を書き直す**（ledger に理由）。
6. 合格したら、テストを自分で実行して確かめてからコミットする（コミットは Claude だけが行う）。

## ⑤ 最終レビュー
- `.harness/tmp/verify-paused` を消し、全テストが通ることを確かめてから始める。
- `final-reviewer`（Opus）にブランチ全体を見せる。認証・入力・秘密情報・依存に触れていれば `security-reviewer` も。
- 指摘はまとめて 1 つの brief にし、Codex に 1 回で直させる。

## ⑥ 振り返り（compound）
- 繰り返し出た指摘を昇格させる：例外を許さない規則 → フックか linter、手順 → スキル、プロジェクトの事実 → AGENTS.md。
- `docs/CURRENT.md` を書き直す（`handoff` スキル）。

## ⑦ PR
- PR を作る。マージは人が行う。

## 使用量の目安
- 本体の Opus は計画と判断に使い、探索とタスクレビューは sonnet のサブエージェントに任せる。
- Codex は A を Sol、B と C を Astra（B は medium、C は high）。小さく明確な作業まで Astra にしない（使用量を難所に残す）。
