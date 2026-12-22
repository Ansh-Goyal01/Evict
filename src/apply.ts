import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';

export interface Swap { package: string; source: string; patch: { file: string; edits: [string, string][] } }

/** Put a replacement into a project and point the project at it. */
export function applySwap(dir: string, s: Swap): void {
  const out = join(dir, 'src/evicted');
  mkdirSync(out, { recursive: true });
  const js = ts.transpileModule(s.source, { compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext, removeComments: false } }).outputText;
  writeFileSync(join(out, `${s.package.replace('/', '__')}.js`), js);
  const file = join(dir, s.patch.file);
  let text = readFileSync(file, 'utf8');
  for (const [find, replace] of s.patch.edits) {
    if (!text.includes(find)) throw new Error(`Could not find the expected code in ${s.patch.file}. Has it changed since the scan?`);
    text = text.replace(find, () => replace);
  }
  writeFileSync(file, text);
}
export function uninstall(dir: string, packages: string[]): void {
  execFileSync('npm', ['uninstall', ...packages, '--no-audit', '--no-fund', '--silent'], { cwd: dir, stdio: 'pipe' });
}
export function projectTests(dir: string): { passed: boolean; count: number; failed: number } {
  const r = spawnSync('npm', ['test'], { cwd: dir, encoding: 'utf8' });
  const n = (k: string) => Number(new RegExp(`^[#ℹ] ${k} (\\d+)`, 'm').exec(r.stdout)?.[1] ?? 0);
  return { passed: r.status === 0, count: n('tests'), failed: n('fail') };
}
