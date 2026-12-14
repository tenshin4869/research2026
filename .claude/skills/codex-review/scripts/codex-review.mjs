#!/usr/bin/env node
// Read-only Codex review, optionally several lenses in parallel.
// Plan/document review: node codex-review.mjs --target <file> [--lens adversarial,feasibility] [--deep] [--out <dir>]
// Code review:          node codex-review.mjs --base <ref> [--lens correctness,security] [--deep] [--out <dir>]
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { MODELS, parseArgs, platformArgs, runCodex, toPosix } from '../../codex-implement/scripts/codex-lib.mjs';

const a = parseArgs(process.argv.slice(2));
if (!a.target && !a.base) { console.error('usage: --target <file> | --base <ref>  [--lens l1,l2] [--deep] [--out dir] [--cd dir]'); process.exit(2); }
const cd = resolve(a.cd || process.cwd());
const [model, effort] = MODELS[a.deep ? 'review-deep' : 'review'];
const lenses = String(a.lens || (a.target ? 'adversarial' : 'correctness')).split(',').map((s) => s.trim()).filter(Boolean);
const outDir = resolve(cd, a.out || '.harness/tmp/reviews');
mkdirSync(outDir, { recursive: true });

const LENS = {
  adversarial: '前提・設計判断・計画の穴を突く。うまくいかない筋書き、見落とされた代替案、検証できない主張を探す。',
  feasibility: '実装可能性と見積もりの甘さ、依存関係の順序、受け入れ条件の検証可能性を確かめる。',
  correctness: 'バグ、境界条件、エラー処理、テストの不足を探す。',
  security: '入力検証、注入、認証・認可、秘密情報、危険な実行を探す。',
  spec: '仕様・brief の受け入れ条件との食い違いを探す。',
  research: '主張と証拠の対応、データ漏洩、評価指標の誤用、結果を見た後での条件選択を探す。',
};

const common = [
  'あなたは独立したレビュアーです。ファイルを変更しないでください。',
  '指摘ごとに [P0|P1|P2]、根拠（ファイルと行、または該当箇所の引用）、修正案を書く。スタイルの好みは指摘しない。',
  '確信のない指摘は「疑い」と明記する。指摘がなければ「指摘なし」と書く。',
];

const jobs = () => lenses.map((lens) => {
  const out = resolve(outDir, `${a.target ? 'doc' : 'code'}-${lens}.md`);
  const focus = LENS[lens] || lens;
  const prompt = [...common, `観点: ${focus}`,
    a.target ? `対象文書: ${toPosix(resolve(cd, a.target))}（必要なら参照先も読む）` : `対象: ${a.base} からの差分（git diff ${a.base}...HEAD と未コミットの変更）`].join('\n');
  const args = ['exec', ...platformArgs(), '-m', model, '-c', `model_reasoning_effort=${effort}`, '-s', 'read-only', '-C', cd, '--ephemeral', '-o', out];
  return runCodex(args, prompt, { cwd: cd, label: `review:${lens}`, quiet: true }).then((r) => ({ lens, out: toPosix(out), code: r.code, err: r.code ? r.stderr.slice(-800) : '' }));
});

if (a['dry-run']) { console.log(JSON.stringify({ model, effort, lenses, outDir: toPosix(outDir) })); process.exit(0); }
const results = await Promise.all(jobs());
writeFileSync(resolve(outDir, 'index.json'), JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
process.exit(results.every((r) => r.code === 0) ? 0 : 1);
