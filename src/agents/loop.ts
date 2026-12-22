import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { judgeInSandbox, type Report } from '../judge/sandbox.ts';
import { encode, show } from '../judge/wire.ts';
import type { Outcome } from '../judge/core.ts';
import { scan } from '../mapper/scan.ts';
import { chat, code, type Message } from './llm.ts';

const MAX_ROUNDS = 5;
const BREAKER = `You are Breaker. Someone will replace an npm package with a small rewrite, and your job is to expose any difference.
Write one TypeScript module that default-exports a contract:
{ package: string,
  slice: string,                              // the exact use, in one line
  adapt: (original) => (...args) => unknown,  // turn the package into the one function this project needs
  random: (r) => unknown[],                   // arguments for one ordinary call
  attacks: unknown[][] }                      // at least 25 argument lists chosen to break a careless rewrite
r has: next() 0..1, int(min,max), chance(p), pick(list), many(min,max,fn), string(alphabet,min,max), mutate(text,alphabet).
Cover empty values, limits and one past them, odd whitespace, Unicode, signs, duplicates, wrong types the project could really pass, and anything the documentation calls special.
Use no imports. Answer with one code block.`;
const BUILDER = `You are Builder. Replace one npm package with the smallest TypeScript module that does only what this project uses.
Default-export one function that takes the same arguments as the contract's adapted function and gives the same results, including when it throws.
Use no imports and no eval. Do not copy the package's source. Prefer code a tired person can review. Answer with one code block.`;

/** The text of a pull request: what changed, what was tried, and what nobody checked. */
export function pullRequest(pkg: string, found: { slice?: { calls: { where: string; code: string }[] }; onlyHere: string[]; packages: number }, source: string, r: Report, rounds: number, seed: number): string {
  const { attacks, random } = r.result;
  return `## Replace \`${pkg}\` with ${source.trim().split('\n').length} lines

${found.onlyHere.length} people could publish into this project only through \`${pkg}\` and what it installs (${found.packages} package${found.packages === 1 ? '' : 's'}).

**What this project used**

${found.slice!.calls.map((c) => `- \`${c.code}\` in ${c.where}`).join('\n')}

**What was checked**

- ${attacks} attacks written by Breaker, no mismatch
- ${random.toLocaleString('en')} random inputs with seed ${seed}, no mismatch. For similar inputs the mismatch rate is probably below ${(300 / random).toPrecision(1)}% (95% confidence)
- Accepted in round ${rounds}. Sandbox: ${r.sandbox}

**What to check yourself**

This is evidence, not proof. Read the code, run your tests, and think of inputs that are not in \`contract.ts\`. You will no longer get updates to this package.
`;
}

const read = (o: Outcome) => ('threw' in o ? `throws ${o.threw}` : show(o.value));

/** Builder writes, Breaker attacks, and the Judge decides. The agents never vote. */
export async function agentRun(pkg: string, dir: string, opts: { seed: number; runs: number; log: (s: string) => void }): Promise<boolean> {
  const { log } = opts;
  const found = (await scan(dir)).direct.find((d) => d.name === pkg);
  if (!found) throw new Error(`${pkg} is not a direct dependency of this project.`);
  if (found.verdict !== 'candidate') { log(`Keeping ${pkg}. ${found.why}.`); return false; }
  const home = join(dir, 'node_modules', pkg), read1 = (f: string) => (existsSync(join(home, f)) ? readFileSync(join(home, f), 'utf8').slice(0, 14000) : '');
  const docs = read1('readme.md') || read1('README.md') || read1('Readme.md');
  const brief = `Package: ${pkg}\n\nEvery call in this project:\n${found.slice!.calls.map((c) => `${c.where}  ${c.code}`).join('\n')}\n\nIts documentation:\n${docs}`;
  const out = join(dir, '.evict', pkg.replace('/', '__'));
  mkdirSync(out, { recursive: true });
  const contract = join(out, 'contract.ts'), replacement = join(out, 'replacement.ts');

  log(`Breaker is preparing attacks on ${pkg}`);
  const attacks = code(await chat([{ role: 'system', content: BREAKER }, { role: 'user', content: brief }]));
  writeFileSync(contract, attacks);

  const talk: Message[] = [{ role: 'system', content: BUILDER }, { role: 'user', content: `${brief}\n\nThe contract you must satisfy:\n\n${/adapt[\s\S]*?(?=random)/.exec(attacks)?.[0] ?? ''}` }];
  const rounds: unknown[] = [];
  for (let round = 1; round <= MAX_ROUNDS; round++) {
    const answer = await chat(talk);
    writeFileSync(replacement, code(answer));
    let report: Report | undefined, problem = '';
    try { report = await judgeInSandbox({ contract, replacement, from: join(dir, 'package.json'), seed: opts.seed, runs: opts.runs }); }
    catch (e) { problem = (e as Error).message; }
    const m = report?.result.mismatch;
    rounds.push({ round, source: code(answer), result: report?.result ?? null, problem });
    writeFileSync(join(out, 'evidence.json'), encode({ package: pkg, seed: opts.seed, runs: opts.runs, rounds }));
    if (report && !m) {
      writeFileSync(join(out, 'PULL_REQUEST.md'), pullRequest(pkg, found, code(answer), report, round, opts.seed));
      log(`Round ${round}: accepted. ${report.result.attacks} attacks and ${report.result.random.toLocaleString('en')} random inputs, no mismatch.\nPull request text: ${join(out, 'PULL_REQUEST.md')}\nReview ${replacement}, then run your project's own tests.`);
      return true;
    }
    const feedback = m ? `Rejected. For input ${m.input.map(show).join(', ')} the original gives ${read(m.original)} and yours gives ${read(m.replacement)}. Fix the cause, not only this input.` : `It did not run: ${problem}`;
    log(`Round ${round}: ${feedback}`);
    talk.push({ role: 'assistant', content: answer }, { role: 'user', content: feedback });
  }
  log(`Keeping ${pkg}. No replacement matched it after ${MAX_ROUNDS} rounds.`);
  return false;
}
