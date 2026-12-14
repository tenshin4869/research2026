#!/usr/bin/env node
// Find references to superseded/rejected decisions (or given IDs) in active documents.
// Usage: node check-stale-refs.mjs [projectDir] [--ids D-004,REQ-007] [--all]
//   default scope: CURRENT.md, AGENTS.md, CLAUDE.md, problem.md, docs/specs, docs/plans, research/*.md
//   --all: scan every text file except archive/, journal/, docs/decisions/, .git, node_modules
// Exit 1 when stale references are found. Lines containing 廃止/superseded/rejected/却下 are ignored.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const argv = process.argv.slice(2);
const opt = { ids: null, all: false, dir: '.' };
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '--ids') opt.ids = argv[++i].split(',').map((s) => s.trim());
  else if (argv[i] === '--all') opt.all = true;
  else opt.dir = argv[i];
}
const root = opt.dir;
const rel = (p) => relative(root, p).replace(/\\/g, '/');
const SKIP = new Set(['.git', 'node_modules', 'archive', 'journal', '.harness', 'dist', 'build', '.venv', '__pycache__']);
const TEXT = /\.(md|txt|json|ya?ml|toml|py|js|mjs|cjs|ts|tsx|jsx|tex|bib|rs|go|java|c|h|cpp|hpp|sh|ps1|ipynb)$/i;

function walk(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, acc); else if (TEXT.test(name)) acc.push(p);
  }
  return acc;
}

function decisions() {
  const dir = join(root, 'docs', 'decisions');
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => {
    const t = readFileSync(join(dir, f), 'utf8');
    const id = (t.match(/^id:\s*(\S+)/m) || [])[1];
    const status = (t.match(/^status:\s*(\S+)/m) || [])[1];
    const by = (t.match(/^superseded_by:\s*(\S+)/m) || [])[1];
    return { id, status, by, file: f };
  }).filter((d) => d.id);
}

const decs = decisions();
const stale = opt.ids || decs.filter((d) => ['superseded', 'rejected'].includes(d.status)).map((d) => d.id);
if (!stale.length) { console.log('check-stale-refs: no superseded/rejected IDs to check'); process.exit(0); }

let files;
if (opt.all) files = walk(root).filter((p) => !rel(p).startsWith('docs/decisions/'));
else {
  files = ['docs/CURRENT.md', 'AGENTS.md', 'CLAUDE.md', 'problem.md'].map((f) => join(root, f)).filter(existsSync);
  for (const d of ['docs/specs', 'docs/plans']) files.push(...walk(join(root, d)));
  if (existsSync(join(root, 'research'))) files.push(...readdirSync(join(root, 'research')).filter((f) => /\.(md|json)$/.test(f)).map((f) => join(root, 'research', f)));
}

const ignoreLine = /廃止|superseded|rejected|却下|置き換え/i;
const hits = [];
for (const f of files) {
  readFileSync(f, 'utf8').split(/\r?\n/).forEach((line, i) => {
    if (ignoreLine.test(line)) return;
    for (const id of stale) if (new RegExp(`\\b${id.replace(/[-]/g, '\\-')}\\b`).test(line)) hits.push({ file: rel(f), line: i + 1, id, text: line.trim().slice(0, 160) });
  });
}
const archiveLinks = [];
for (const f of files) readFileSync(f, 'utf8').split(/\r?\n/).forEach((line, i) => { if (/\]\((\.\.?\/)*archive\//.test(line) && !ignoreLine.test(line)) archiveLinks.push({ file: rel(f), line: i + 1, text: line.trim().slice(0, 160) }); });

if (!hits.length && !archiveLinks.length) { console.log(`check-stale-refs: OK (${files.length} files, checked ${stale.join(', ')})`); process.exit(0); }
for (const h of hits) {
  const d = decs.find((x) => x.id === h.id);
  console.log(`${h.file}:${h.line}  ${h.id}${d && d.by && d.by !== 'null' ? ` -> ${d.by}` : ''}  ${h.text}`);
}
for (const h of archiveLinks) console.log(`${h.file}:${h.line}  link into archive/  ${h.text}`);
console.log(`check-stale-refs: ${hits.length + archiveLinks.length} stale reference(s)`);
process.exit(1);
