#!/usr/bin/env node
// Create the next decision record and mark the ones it replaces as superseded.
// Usage: node new-decision.mjs --title "短い名前" [--slug short-name] [--supersedes D-004,D-007] [--status active|proposed|rejected] [--dir .]
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const argv = process.argv.slice(2);
const o = { dir: '.', status: 'active', supersedes: [] };
for (let i = 0; i < argv.length; i++) {
  const k = argv[i].replace(/^--/, ''); const v = argv[++i];
  o[k] = k === 'supersedes' ? v.split(',').map((s) => s.trim()).filter(Boolean) : v;
}
if (!o.title) { console.error('usage: --title <title> [--slug s] [--supersedes D-001,D-002] [--status active]'); process.exit(2); }
const dir = join(o.dir, 'docs', 'decisions');
mkdirSync(dir, { recursive: true });
const files = readdirSync(dir).filter((f) => /^D-\d+/.test(f));
const next = Math.max(0, ...files.map((f) => parseInt(f.slice(2), 10))) + 1;
const id = `D-${String(next).padStart(3, '0')}`;
const slug = (o.slug || o.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'decision';
const today = new Date().toLocaleDateString('sv-SE');
const file = join(dir, `${id}-${slug}.md`);
writeFileSync(file, `---\nid: ${id}\nstatus: ${o.status}\ndate: ${today}\nsupersedes: [${o.supersedes.join(', ')}]\nsuperseded_by: null\n---\n\n# ${id} ${o.title}\n\n## 決定\n\n## 理由\n\n## 却下した代替案\n- \n`);
const updated = [];
for (const old of o.supersedes) {
  const f = files.find((x) => x.startsWith(`${old}-`) || x === `${old}.md`);
  if (!f) { console.error(`warning: ${old} not found`); continue; }
  const p = join(dir, f);
  const t = readFileSync(p, 'utf8').replace(/^status:\s*\S+/m, 'status: superseded').replace(/^superseded_by:\s*\S+/m, `superseded_by: ${id}`);
  writeFileSync(p, t); updated.push(old);
}
console.log(JSON.stringify({ created: file.replace(/\\/g, '/'), id, superseded: updated }));
