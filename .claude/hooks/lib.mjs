import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export async function readInput() {
  let raw = '';
  for await (const chunk of process.stdin) raw += chunk;
  try { return JSON.parse(raw || '{}'); } catch { return {}; }
}

export function projectRoot(input) {
  return input.cwd || process.env.CLAUDE_PROJECT_DIR || process.cwd();
}

export function loadConfig(root) {
  const p = join(root, '.harness', 'config.json');
  if (!existsSync(p)) return null;
  try { return JSON.parse(readFileSync(p, 'utf8')); } catch (e) { return { _error: String(e) }; }
}

export const toPosix = (p) => String(p || '').replace(/\\/g, '/');
