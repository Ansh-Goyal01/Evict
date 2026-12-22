import { spawn, spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Outcome, Result } from './core.ts';
import { decode } from './wire.ts';

export interface Job { contract: string; replacement: string; from: string; seed: number; runs: number; keep?: number; timeoutMs?: number }
export interface Report { result: Result; steps: [unknown[], Outcome, Outcome][]; sandbox: string }

const here = dirname(fileURLToPath(import.meta.url));
const worker = resolve(here, import.meta.url.endsWith('.ts') ? 'worker.ts' : 'worker.js');
let canUnshare: boolean | undefined;

/**
 * Run the Judge in a separate process that cannot write files, start programs or read your environment.
 * On Linux it also gets an empty network namespace, so neither version can reach the internet.
 */
export function judgeInSandbox(job: Job): Promise<Report> {
  canUnshare ??= process.platform === 'linux' && spawnSync('unshare', ['-rn', 'true']).status === 0;
  const node = [process.execPath, '--permission', '--allow-fs-read=*', '--disable-warning=ExperimentalWarning', '--disable-warning=SecurityWarning', worker,
    JSON.stringify({ contract: resolve(job.contract), replacement: resolve(job.replacement), from: resolve(job.from), seed: job.seed, runs: job.runs, keep: job.keep ?? 0 })];
  const [cmd, ...args] = canUnshare ? ['unshare', '-rn', ...node] : node;
  return new Promise((ok, fail) => {
    const p = spawn(cmd, args, { env: { PATH: process.env.PATH, HOME: '/nonexistent' }, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '';
    const timer = setTimeout(() => { p.kill('SIGKILL'); fail(new Error(`The Judge ran past ${(job.timeoutMs ?? 120000) / 1000} seconds. A replacement that hangs is rejected.`)); }, job.timeoutMs ?? 120000);
    p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (err += d));
    p.on('error', fail);
    p.on('close', (code) => {
      clearTimeout(timer);
      if (code !== 0) return fail(new Error(err.trim().split('\n').slice(0, 12).join('\n') || `The Judge stopped with code ${code}`));
      ok({ ...decode(out), sandbox: canUnshare ? 'no network, no file writes, no child processes' : 'no file writes, no child processes (network not isolated on this system)' });
    });
  });
}
