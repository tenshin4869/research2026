---
name: pivot
description: 研究や開発の方針・仮説・目的・アーキテクチャ・要件が変わったときに、過去の計画や設計を整理して新しい方針に切り替える。ユーザーが /pivot で明示的に呼ぶ。
disable-model-invocation: true
---

# 方針転換（pivot）

## 規模を判定する
| 規模 | 例 | やること |
|---|---|---|
| 小 | タスクの順序、実装方法 | plan を直接直し、ledger に Ruling を記録。ここで終わり |
| 中 | 要件の追加・変更 | 下の 1, 2, 4, 5 |
| 大 | 目的・仮説・アーキテクチャの変更 | 下の全手順 |

## 手順
1. **決定を記録**：ユーザーと変更内容を確認し、
   `node .claude/skills/pivot/scripts/new-decision.mjs --title "<名前>" --slug <english-slug> --supersedes D-xxx`
   作られたファイルに「決定・理由・却下した代替案」を書く。古い決定は自動で `superseded` になる。
2. **影響分析**：
   `node .claude/skills/check-stale-refs/scripts/check-stale-refs.mjs . --ids <廃止したID,...> --all`
   影響を受ける spec・計画・コード・claims.json の一覧をユーザーに示す。
3. **アーカイブ**：廃止した spec・計画・アイデアを `git mv` で `archive/<日付>-<名前>/` に移し、各ファイルの先頭に
   `> 廃止：D-xxx により置き換え。参照しないこと。` と書く。
4. **現在地を書き直す**：`docs/CURRENT.md` をゼロから書き直す（`handoff` の形式）。
5. **計画は作り直す**：古い plan に継ぎ足さず、現在の spec から新しい plan を作る。
6. **研究の場合**：`research/preregistration.md` の変更履歴に記録し、影響を受ける主張を `research/claims.json` で `"valid": false` にする。
7. **記憶の掃除**：Claude の自動メモリ、`tasks/lessons.md`、AGENTS.md から、廃止した方針を前提にした記述を消す。
8. **確認**：`check-stale-refs.mjs .`（既定の範囲）が OK になること。
9. ユーザーに `/clear` して新しいセッションで再計画するよう伝える。

すべて git に残るので、元に戻すのも簡単。迷ったら消さずに archive に移す。
