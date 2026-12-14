#!/usr/bin/env node
// Offline self-test for the ai-harness hooks and scripts installed in this project.
// Usage: node .harness/selftest.mjs [--online]   (adapted from ai-harness scripts/selftest.mjs; see .harness/UPSTREAM.md)
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const H = (f) => join(repo, '.claude', 'hooks', f);
const S = (...p) => join(repo, '.claude', 'skills', ...p);
const online = process.argv.includes('--online');
let pass = 0, fail = 0;
const t = (name, fn) => { try { fn(); pass++; console.log(`ok   ${name}`); } catch (e) { fail++; console.log(`FAIL ${name}\n     ${String(e.message || e).split('\n').join('\n     ')}`); } };
const assert = (c, m) => { if (!c) throw new Error(m); };
const run = (file, args = [], input = '', cwd = repo) => spawnSync(process.execPath, [file, ...args], { input, cwd, encoding: 'utf8' });

const proj = mkdtempSync(join(tmpdir(), 'harness-selftest-'));
// Minimal project skeleton (the template files the tests rely on).
for (const f of ['AGENTS.md', 'docs/CURRENT.md', '.harness/config.json']) cpSync(join(repo, f), join(proj, f), { recursive: true });
execFileSync('git', ['init', '-q', '-b', 'main'], { cwd: proj });
execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-q', '--allow-empty', '-m', 'init'], { cwd: proj });
const hookIn = (o) => JSON.stringify({ cwd: proj, ...o });

t('session-start injects CURRENT.md', () => {
  const r = run(H('session-start.mjs'), [], hookIn({ source: 'startup' }));
  assert(r.status === 0, r.stderr);
  const j = JSON.parse(r.stdout);
  assert(j.hookSpecificOutput.additionalContext.includes('CURRENT'), 'no CURRENT in context');
});
t('session-start silent without CURRENT.md', () => {
  const r = run(H('session-start.mjs'), [], JSON.stringify({ cwd: tmpdir() }));
  assert(r.status === 0 && r.stdout === '', 'expected silence');
});
t('guard-paths blocks protected path', () => {
  writeFileSync(join(proj, '.harness', 'config.json'), JSON.stringify({ verify: [], protectedPaths: ['data/raw/'] }));
  const r = run(H('guard-paths.mjs'), [], hookIn({ tool_input: { file_path: join(proj, 'data', 'raw', 'x.csv') } }));
  assert(r.status === 2, `status ${r.status}`);
  const ok = run(H('guard-paths.mjs'), [], hookIn({ tool_input: { file_path: join(proj, 'src', 'a.py') } }));
  assert(ok.status === 0, `allowed path blocked: ${ok.status}`);
});
t('stop-verify fails on failing command and skips when clean/active', () => {
  writeFileSync(join(proj, '.harness', 'config.json'), JSON.stringify({ verify: ['node -e "process.exit(3)"'] }));
  writeFileSync(join(proj, 'changed.txt'), 'x');
  assert(run(H('stop-verify.mjs'), [], hookIn({})).status === 2, 'should fail');
  assert(run(H('stop-verify.mjs'), [], hookIn({ stop_hook_active: true })).status === 0, 'should skip when active');
  mkdirSync(join(proj, '.harness', 'tmp'), { recursive: true });
  writeFileSync(join(proj, '.harness', 'tmp', 'verify-paused'), 'T2 未実装');
  assert(run(H('stop-verify.mjs'), [], hookIn({})).status === 0, 'should skip when paused');
  rmSync(join(proj, '.harness', 'tmp', 'verify-paused'));
  writeFileSync(join(proj, '.harness', 'config.json'), JSON.stringify({ verify: ['node -e "process.exit(0)"'] }));
  assert(run(H('stop-verify.mjs'), [], hookIn({})).status === 0, 'should pass');
});
t('pre-compact writes journal snapshot', () => {
  const r = run(H('pre-compact.mjs'), [], hookIn({ trigger: 'auto' }));
  assert(r.status === 0, r.stderr);
  const day = new Date().toLocaleDateString('sv-SE');
  assert(existsSync(join(proj, 'journal', `${day}.md`)), 'journal not written');
});
t('snapshot --stdin appends handoff text', () => {
  const r = run(S('handoff', 'scripts', 'snapshot.mjs'), [proj, '--note', 'test', '--stdin'], '### 次の一手\n- X');
  assert(r.status === 0, r.stderr);
  assert(readFileSync(r.stdout.trim(), 'utf8').includes('### 次の一手'), 'stdin text missing');
});
t('new-decision + check-stale-refs detect superseded IDs', () => {
  const nd = S('pivot', 'scripts', 'new-decision.mjs');
  const a = run(nd, ['--title', 'first', '--slug', 'first', '--dir', proj]); assert(a.status === 0, a.stderr);
  const b = run(nd, ['--title', 'second', '--slug', 'second', '--supersedes', 'D-001', '--dir', proj]); assert(b.status === 0, b.stderr);
  assert(/status: superseded/.test(readFileSync(join(proj, 'docs', 'decisions', 'D-001-first.md'), 'utf8')), 'D-001 not superseded');
  writeFileSync(join(proj, 'docs', 'CURRENT.md'), '# CURRENT\n## 有効な決定\nD-001\n');
  const c = run(S('check-stale-refs', 'scripts', 'check-stale-refs.mjs'), [proj]);
  assert(c.status === 1 && c.stdout.includes('D-001'), `expected detection: ${c.stdout}`);
  writeFileSync(join(proj, 'docs', 'CURRENT.md'), '# CURRENT\n## 有効な決定\nD-002\n');
  const d = run(S('check-stale-refs', 'scripts', 'check-stale-refs.mjs'), [proj]);
  assert(d.status === 0, d.stdout);
});
t('codex-implement --dry-run builds args', () => {
  mkdirSync(join(proj, 'docs', 'plans', 'f', 'tasks', '1'), { recursive: true });
  writeFileSync(join(proj, 'docs', 'plans', 'f', 'tasks', '1', 'brief.md'), '# brief');
  const r = run(S('codex-implement', 'scripts', 'codex-implement.mjs'), ['--brief', 'docs/plans/f/tasks/1/brief.md', '--class', 'C', '--cd', proj, '--dry-run']);
  assert(r.status === 0, r.stderr);
  const j = JSON.parse(r.stdout);
  assert(j.args.includes('gpt-6.3-astra') && j.args.includes('model_reasoning_effort=high') && j.args.includes('workspace-write'), JSON.stringify(j.args));
});
t('codex-review --dry-run', () => {
  const r = run(S('codex-review', 'scripts', 'codex-review.mjs'), ['--target', 'AGENTS.md', '--lens', 'adversarial,feasibility', '--cd', proj, '--dry-run']);
  assert(r.status === 0, r.stderr);
  assert(JSON.parse(r.stdout).lenses.length === 2, r.stdout);
});
if (online) t('verify-citations (online)', () => {
  const f = join(proj, 'refs.md');
  writeFileSync(f, '- Vaswani et al. "Attention Is All You Need" arXiv:1706.03762\n- "A Paper That Does Not Exist At All Zzqx" 10.9999/fake.123\n');
  const r = run(S('verify-citations', 'scripts', 'verify-citations.mjs'), ['check', f, '--json']);
  const j = JSON.parse(r.stdout);
  assert(j[0].exists && j[0].titleMatch, 'real paper not verified');
  assert(!j[1].exists, 'fake paper passed');
});

rmSync(proj, { recursive: true, force: true });
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
