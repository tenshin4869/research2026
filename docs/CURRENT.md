# CURRENT（現在地）

更新：2026-12-14

## 目的
修士研究を ai-harness の流れ（`research-workflow`）で進める。今は研究を始める前の環境準備の段階。

## 有効な決定
- D-001 ai-harness をプロジェクト内に取り込む

## 進行中
- 環境準備：ハーネスの取り込みは完了（`node .harness/selftest.mjs` が 9 件すべて成功）。

## 次の一手
- 研究テーマを決め、`research/question.md` に研究課題と仮説を書く（research-workflow ①）。
- 研究で使う言語・ライブラリを決め、`AGENTS.md` のコマンド欄と `.harness/config.json` の `verify` に追加する。
- 文献調査に向けて、クラウド環境のネットワークで api.openalex.org、api.crossref.org、export.arxiv.org を許可するか決める。

## 未解決の問い
- 研究テーマ。
- Codex を使う工程を手元の機械で行うか（クラウドには Codex CLI がなく、OpenAI の API にも届かない）。
