import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { applySwap, projectTests, uninstall } from './apply.ts';
import { judgeInSandbox } from './judge/sandbox.ts';
import { encode, show } from './judge/wire.ts';
import { scan, type Scan } from './mapper/scan.ts';
import type { Contract, Outcome } from './judge/core.ts';

const PACKAGES = ['ms', 'semver', 'micromatch', 'slugify', 'wrap-ansi'];
/** Evidence is public, so it says how many people there are, never who they are. */
const nameless = (s: Scan) => ({ app: s.app, packages: s.packages, strangers: s.strangers.length, people: Object.values(s.byPerson).map((p) => [...p].sort()).sort((a, b) => b.length - a.length || a[0].localeCompare(b[0])),
  direct: s.direct.map((d) => ({ name: d.name, packages: d.packages, strangers: d.strangers.length, onlyHere: d.onlyHere.length, verdict: d.verdict, why: d.why, calls: d.slice?.calls ?? [] })) });
const read = (o: Outcome) => ('threw' in o ? `throws ${o.threw}` : show(o.value));

/** The whole worked example, from scan to clean install. Everything on the site comes from this. */
export async function gate(root: string, opts: { seed: number; runs: number; out: string; log: (s: string) => void }) {
  const { log } = opts, example = join(root, 'examples/invoicer'), from = join(root, 'package.json');
  const tmp = mkdtempSync(join(tmpdir(), 'evict-'));
  const copy = (name: string) => { const d = join(tmp, name); cpSync(example, d, { recursive: true }); return d; };
  const before = await scan(example);
  log(`${before.app}: ${before.packages} packages, ${before.strangers.length} strangers\n`);

  const cases = [];
  for (const pkg of PACKAGES) {
    const dir = join(root, 'cases', pkg), contractFile = join(dir, 'contract.ts');
    const contract = (await import(resolve(contractFile))).default as Contract;
    const patch = JSON.parse(readFileSync(join(dir, 'patch.json'), 'utf8'));
    const files = readdirSync(join(dir, 'rounds')).sort().map((f) => join(dir, 'rounds', f));
    const final = join(dir, 'replacement.ts');
    if (existsSync(final)) files.push(final);
    const rounds = [];
    for (const [i, file] of files.entries()) {
      const source = readFileSync(file, 'utf8');
      const r = await judgeInSandbox({ contract: contractFile, replacement: file, from, seed: opts.seed, runs: opts.runs, keep: 400 });
      const app = copy(`${pkg}-${i}`);
      applySwap(app, { package: pkg, source, patch });
      const tests = projectTests(app);
      const m = r.result.mismatch;
      rounds.push({ round: i + 1, source, lines: source.trimEnd().split('\n').length, attacks: r.result.attacks, random: r.result.random, projectTests: tests, sandbox: r.sandbox,
        mismatch: m && { first: m.first.map(show).join(', '), input: m.input.map(show).join(', '), original: read(m.original), replacement: read(m.replacement), foundBy: m.foundBy, after: m.after },
        steps: r.steps.map(([x, a, b]) => [x.map(show).join(', '), read(a), read(b)]) });
      log(`${pkg.padEnd(11)} round ${i + 1}  project tests ${tests.passed ? 'pass' : 'FAIL'}  ${m ? `rejected: ${m.input.map(show).join(', ').slice(0, 60)} -> ${read(m.original).slice(0, 40)} vs ${read(m.replacement).slice(0, 40)}` : `accepted after ${(r.result.attacks + r.result.random).toLocaleString('en')} inputs`}`);
    }
    const last = rounds[rounds.length - 1], accepted = !last.mismatch && last.projectTests.passed;
    cases.push({ package: pkg, slice: contract.slice, accepted, why: accepted ? null : JSON.parse(readFileSync(join(dir, 'kept.json'), 'utf8')).why, rounds });
  }

  log('\nPlanted bugs');
  const bugs = [];
  for (const [i, b] of (JSON.parse(readFileSync(join(root, 'cases/planted-bugs.json'), 'utf8')) as { package: string; bug: string; find: string; replace: string }[]).entries()) {
    const clean = readFileSync(join(root, 'cases', b.package, 'replacement.ts'), 'utf8');
    if (clean.split(b.find).length !== 2) throw new Error(`Bug ${i + 1} does not match exactly one place in ${b.package}`);
    const file = join(tmp, `bug-${i}.ts`), source = clean.replace(b.find, () => b.replace);
    writeFileSync(file, source);
    const contractFile = join(root, 'cases', b.package, 'contract.ts');
    const { result } = await judgeInSandbox({ contract: contractFile, replacement: file, from, seed: opts.seed, runs: opts.runs });
    const app = copy(`bug-${i}`);
    applySwap(app, { package: b.package, source, patch: JSON.parse(readFileSync(join(root, 'cases', b.package, 'patch.json'), 'utf8')) });
    const m = result.mismatch, tests = projectTests(app);
    bugs.push({ package: b.package, bug: b.bug, caught: Boolean(m), caughtByProjectTests: !tests.passed, foundBy: m?.foundBy ?? null, after: m?.after ?? null, input: m ? m.input.map(show).join(', ') : null });
    log(`${m ? 'caught' : 'MISSED'}  ${b.package.padEnd(11)} ${b.bug}  (project tests ${tests.passed ? 'missed it' : 'caught it'})`);
  }

  const gone = cases.filter((c) => c.accepted).map((c) => c.package);
  const app = copy('after');
  for (const pkg of gone) applySwap(app, { package: pkg, source: readFileSync(join(root, 'cases', pkg, 'replacement.ts'), 'utf8'), patch: JSON.parse(readFileSync(join(root, 'cases', pkg, 'patch.json'), 'utf8')) });
  uninstall(app, gone);
  const after = await scan(app), tests = projectTests(app);
  log(`\nAfter: ${after.packages} packages, ${after.strangers.length} strangers, project tests ${tests.passed ? 'pass' : 'FAIL'} (${tests.count})`);
  rmSync(tmp, { recursive: true, force: true });

  const run = { seed: opts.seed, runs: opts.runs, node: process.version, agents: 'Builder and Breaker were both played by Claude in a coding session. Every verdict comes from the Judge, which is plain code.', before: nameless(before), after: nameless(after), afterTests: tests, evicted: gone, cases, bugs };
  mkdirSync(dirname(opts.out), { recursive: true });
  writeFileSync(opts.out, encode(run));
  return run;
}
