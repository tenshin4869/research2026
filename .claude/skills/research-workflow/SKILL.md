---
name: research-workflow
description: 研究（文献調査、仮説、実験設計、実験の実装と実行、分析、論文執筆、再現）を進めるときに使う。結果の捏造や引用の誤りを防ぐ手順を含む。
---

# 研究の流れ

完了の定義：**`reproduce` スクリプトで、論文中のすべての数値と図が再生成できること**。エージェントの報告は証拠にしない。

## ① 問い（本体・Opus + 人）
- `research/question.md`：研究課題、仮説、貢献の見込み、評価基準。

## ② 文献
- ユーザーに Claude Research と ChatGPT Deep Research を並列で実行してもらい、結果を `research/lit/` に置く。
- `lit-scout` で API 検索とスクリーニング → `research/lit/candidates.md`。
- `citation-verifier` で全件の実在と主張との対応を確認 → `research/lit/citation-check.md`。**検証に通った文献だけを使う。**
- 片方の Deep Research だけが挙げた文献、両者で食い違う記述には印を付ける。

## ③ 事前登録（結果を見る前に固定）
- `research/preregistration.md`：データセットと分割、比較手法、評価指標、乱数種の数、分析方法、成功・失敗の判定基準。
- Codex の敵対的レビュー：`codex-review.mjs --target research/preregistration.md --lens adversarial,research --deep`
- **ユーザーの承認を得てから④へ。** 後から変える場合は、変更理由と日時を同じファイルの「変更履歴」に書く。

## ④ 実装
- `dev-workflow` の④で Codex に実験コードを書かせる。データの前処理と評価は特に難度 C 扱い。

## ⑤ 実行
- 実行ごとに `research/experiment-log.md` に run ID、コミット、設定、乱数種、ログのパス、結果ファイルを書く。
- 生の出力は `research/evidence/` に置く。

## ⑥ 分析
- 表と図は**スクリプトでのみ**生成する（matplotlib、TikZ など）。画像生成モデルでデータの図を作らない。
- `research/claims.json` に主張ごとに記録する：
  `{ "id": "C-001", "claim": "...", "code_ref": "path:line", "run_id": "...", "result_ref": "path", "reproduced": false }`
- `experiment-auditor`（Opus）と Codex の `--lens research` レビューで、**コードとログ**を監査する。

## ⑦ 執筆
- Claude が草稿を書く。数値は claims.json と結果ファイルからだけ引く。
- `paper-critic`（Opus）と Codex の敵対的レビュー（`--deep`）を並行して行う。
- 投稿前は任意で Gemini を第 3 レビュアーにする（`gemini -p` に草稿を渡す。D-003）。
- 参考文献は投稿前にもう一度 `verify-citations` で全件確認する。

## ⑧ 再現と最終承認
- `reproduce` スクリプトを新しい環境で実行し、claims.json の `reproduced` を更新する。
- ユーザーが最終確認する。

## 方針が変わったとき
- 仮説や方針が変わったら `pivot` スキルを使う。影響を受ける主張は claims.json で無効にし、事前登録の変更履歴に記録する。
