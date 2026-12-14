#!/usr/bin/env node
// Hand a brief to Codex for implementation.
// Usage: node codex-implement.mjs --brief <brief.md> [--class A|B|C] [--report <report.md>] [--cd <dir>] [--dry-run]
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { MODELS, parseArgs, platformArgs, runCodex, toPosix } from './codex-lib.mjs';

const a = parseArgs(process.argv.slice(2));
if (!a.brief) { console.error('usage: --brief <path> [--class A|B|C] [--report <path>] [--cd <dir>] [--dry-run]'); process.exit(2); }
const cd = resolve(a.cd || process.cwd());
const brief = resolve(cd, a.brief);
if (!existsSync(brief)) { console.error(`brief not found: ${brief}`); process.exit(2); }
const cls = String(a.class || 'B').toUpperCase();
if (!MODELS[cls]) { console.error(`unknown class: ${cls}`); process.exit(2); }
const [model, effort] = MODELS[cls];
const report = resolve(cd, a.report || `${dirname(brief)}/report.md`);
mkdirSync(dirname(report), { recursive: true });

const prompt = [
  'あなたは実装者です。~/.codex/AGENTS.md の「実装者としての規則」に従ってください。',
  `次の brief を読み、その範囲だけを実装してください: ${toPosix(brief)}`,
  '- brief の対象ファイル以外を変更しない。受け入れテストを編集しない。コミットしない。',
  '- 実装後、brief にあるテスト・ビルドのコマンドを実行する。',
  `- 最後に、変更点・実行したコマンドと結果・未解決の点を ${toPosix(report)} に書く。`,
].join('\n');

const args = ['exec', ...platformArgs(), '-m', model, '-c', `model_reasoning_effort=${effort}`, '-s', 'workspace-write', '-C', cd, '-o', `${report}.last.txt`];
if (a['dry-run']) { console.log(JSON.stringify({ args, prompt }, null, 2)); process.exit(0); }
console.error(`[codex-implement] class=${cls} model=${model} effort=${effort}`);
const r = await runCodex(args, prompt, { cwd: cd, label: 'codex-implement' });
if (r.code !== 0) { console.error(`[codex-implement] codex exited ${r.code}\n${r.stderr.slice(-2000)}`); process.exit(r.code || 1); }
if (!existsSync(report)) {
  console.error(`[codex-implement] report が書かれていません: ${toPosix(report)}
最後のメッセージ: ${toPosix(`${report}.last.txt`)} を確認してください（サンドボックスや権限の失敗の可能性）。`);
  process.exit(1);
}
console.log(JSON.stringify({ ok: true, class: cls, model, report: toPosix(report), lastMessage: toPosix(`${report}.last.txt`) }));
