#!/usr/bin/env node
// PreToolUse (Edit|Write|MultiEdit|NotebookEdit): block writes to paths listed in .harness/config.json "protectedPaths".
// Each entry is a path prefix relative to the project root, e.g. "data/raw/", "tests/acceptance/".
import { relative, resolve } from 'node:path';
import { readInput, projectRoot, loadConfig, toPosix } from './lib.mjs';

const input = await readInput();
const root = projectRoot(input);
const cfg = loadConfig(root);
const list = (cfg && Array.isArray(cfg.protectedPaths)) ? cfg.protectedPaths : [];
if (!list.length) process.exit(0);
const target = input.tool_input?.file_path || input.tool_input?.notebook_path;
if (!target) process.exit(0);
const rel = toPosix(relative(root, resolve(root, target)));
const hit = list.find((p) => rel === toPosix(p).replace(/\/$/, '') || rel.startsWith(toPosix(p).replace(/\/?$/, '/')));
if (hit) {
  process.stderr.write(`ai-harness: ${rel} は保護されたパス（${hit}）です。変更が必要なら理由をユーザーに説明し、.harness/config.json の protectedPaths を人が変更してください。`);
  process.exit(2);
}
