#!/usr/bin/env node
// Append a machine snapshot (git state) to journal/<date>.md. Used by the handoff skill and the PreCompact hook.
// Usage: node snapshot.mjs [projectDir] [--note "text"] [--stdin]   (--stdin: append the text read from stdin after the snapshot)
import { appendFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { execSync } from 'node:child_process';

const argv = process.argv.slice(2);
let dir = '.', note = '', useStdin = false;
for (let i = 0; i < argv.length; i++) { if (argv[i] === '--note') note = argv[++i]; else if (argv[i] === '--stdin') useStdin = true; else dir = argv[i]; }
let extra = '';
if (useStdin) { for await (const c of process.stdin) extra += c; }
const sh = (c) => { try { return execSync(c, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
const now = new Date();
const day = now.toLocaleDateString('sv-SE');
const jdir = join(dir, 'journal');
mkdirSync(jdir, { recursive: true });
const file = join(jdir, `${day}.md`);
const head = existsSync(file) ? '' : `# journal ${day}\n`;
const body = [
  `\n## ${now.toTimeString().slice(0, 5)} snapshot${note ? ` — ${note}` : ''}`,
  `- branch: ${sh('git branch --show-current') || '(none)'}  head: ${sh('git log -1 --format="%h %s"') || '(none)'}`,
  '- status:', '```', sh('git status --short') || '(clean)', '```',
].join('\n');
appendFileSync(file, head + body + '\n' + (extra.trim() ? `\n${extra.trim()}\n` : ''));
console.log(file.replace(/\\/g, '/'));
