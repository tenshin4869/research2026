#!/usr/bin/env node
// PreCompact: before the conversation is summarized, append a git snapshot to journal/ so state survives compaction.
// After compaction, SessionStart(source=compact) re-injects docs/CURRENT.md.
import { existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readInput, projectRoot } from './lib.mjs';

const input = await readInput();
const root = projectRoot(input);
if (!existsSync(join(root, 'docs', 'CURRENT.md'))) process.exit(0);
const here = dirname(fileURLToPath(import.meta.url));
const snapshot = resolve(here, '..', 'skills', 'handoff', 'scripts', 'snapshot.mjs');
try {
  execFileSync(process.execPath, [snapshot, root, '--note', `pre-compact (${input.trigger || 'auto'})`], { stdio: 'ignore' });
} catch { /* never block compaction */ }
process.stdout.write(JSON.stringify({ systemMessage: 'ai-harness: 圧縮前に journal/ へスナップショットを保存しました。区切りがよければ handoff して新しいセッションにするほうが品質を保てます。' }));
