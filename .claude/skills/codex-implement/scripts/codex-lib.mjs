// Shared helpers for invoking the Codex CLI from Node on Windows/macOS/Linux.
import { spawn } from 'node:child_process';

export const MODELS = {
  // Difficulty class -> [model, reasoning effort]. Change here only (D-005, GPT-6.3 generation).
  A: ['gpt-6.2-sol', 'low'],
  B: ['gpt-6.3-astra', 'medium'],
  C: ['gpt-6.3-astra', 'high'],
  review: ['gpt-6.3-astra', 'medium'],
  'review-deep': ['gpt-6.3-astra', 'high'],
};

// On Windows the desktop app may set [windows] sandbox = "elevated", which times out when the CLI is
// launched from another agent. Default to the unelevated restricted-token sandbox; override with
// HARNESS_CODEX_WIN_SANDBOX=elevated|unelevated|none (none = use config.toml as is).
export function platformArgs() {
  if (process.platform !== 'win32') return [];
  const mode = process.env.HARNESS_CODEX_WIN_SANDBOX || 'unelevated';
  return mode === 'none' ? [] : ['-c', `windows.sandbox=${mode}`];
}

export function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) out[key] = true;
      else { out[key] = next; i++; }
    } else out._.push(a);
  }
  return out;
}

const quote = (s) => (/[\s"&|<>^]/.test(s) ? `"${String(s).replace(/"/g, '\\"')}"` : s);

// Runs `codex exec ...` with the prompt on stdin (avoids shell-quoting the prompt and stdin hangs).
export function runCodex(args, prompt, { cwd, label = 'codex', quiet = false } = {}) {
  return new Promise((resolve) => {
    const isWin = process.platform === 'win32';
    const finalArgs = [...args, '-'];
    const child = spawn(isWin ? 'codex' : 'codex', isWin ? finalArgs.map(quote) : finalArgs, {
      cwd, shell: isWin, stdio: ['pipe', 'pipe', 'pipe'],
    });
    let stdout = '', stderr = '';
    child.stdout.on('data', (d) => { stdout += d; if (!quiet) process.stderr.write(`[${label}] ${d}`); });
    child.stderr.on('data', (d) => { stderr += d; });
    child.on('error', (e) => resolve({ code: 127, stdout, stderr: String(e) }));
    child.on('close', (code) => resolve({ code, stdout, stderr }));
    child.stdin.end(prompt);
  });
}

export const toPosix = (p) => String(p).replace(/\\/g, '/');
