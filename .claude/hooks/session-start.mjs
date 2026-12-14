#!/usr/bin/env node
// SessionStart (startup|resume|clear|compact): inject docs/CURRENT.md and the list of active decisions.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { readInput, projectRoot } from './lib.mjs';

const MAX = 8000;
const input = await readInput();
const root = projectRoot(input);
const cur = join(root, 'docs', 'CURRENT.md');
if (!existsSync(cur)) process.exit(0);

let text = readFileSync(cur, 'utf8');
if (text.length > MAX) text = text.slice(0, MAX) + '\n…（CURRENT.md が長すぎます。handoff で 60 行以内に書き直してください）';

const decDir = join(root, 'docs', 'decisions');
let active = [];
if (existsSync(decDir)) {
  for (const f of readdirSync(decDir).filter((x) => /^D-\d+.*\.md$/.test(x))) {
    const t = readFileSync(join(decDir, f), 'utf8');
    if (/^status:\s*active/m.test(t)) active.push(`- ${(t.match(/^#\s+(.+)$/m) || [, f])[1]}  (docs/decisions/${f})`);
  }
}

const context = [
  '# ai-harness: 現在地（docs/CURRENT.md）',
  text.trim(),
  active.length ? `\n# 有効な決定（status: active）\n${active.join('\n')}` : '',
  '\n# 文脈の規則',
  '- 現在の方針は上の CURRENT.md・有効な決定・進行中の spec/plan だけから判断する。archive/ と journal/ はユーザーが求めたときだけ読む。',
  `- このセッションの開始理由: ${input.source || 'startup'}。段階が変わったら handoff スキルで引き継いでから新しいセッションにする。`,
].filter(Boolean).join('\n');

process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: context } }));
