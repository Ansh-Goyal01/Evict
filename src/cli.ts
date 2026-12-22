#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HELP = `evict: find the strangers in your code, and remove the ones you don't need

  evict scan [folder]              Count who can publish code into your project
  evict judge <contract> <file>    Compare a replacement with the original package
  evict run <package> [folder]     Let the agents build, attack and judge a replacement
  evict gate                       Rerun the worked example in this repository

  --seed <n>    Seed for random inputs (default 2026)
  --runs <n>    Random inputs to try (default 100000)
  --json        Print the full result as JSON

  "evict run" needs EVICT_API_KEY and EVICT_MODEL, plus EVICT_BASE_URL for
  any service that speaks the OpenAI chat format.
`;
const { values, positionals } = parseArgs({ allowPositionals: true, options: { seed: { type: 'string', default: '2026' }, runs: { type: 'string', default: '100000' }, json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } });
const [command, ...args] = positionals;
const seed = Number(values.seed), runs = Number(values.runs);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

try {
  if (values.help || !command) console.log(HELP);
  else if (command === 'scan') {
    const { scan } = await import('./mapper/scan.ts');
    const s = await scan(resolve(args[0] ?? '.'));
    if (values.json) console.log(JSON.stringify(s, null, 2));
    else {
      console.log(`\n${s.strangers.length} people can publish code into ${s.app}, through ${s.packages} packages.\n`);
      const mark = { candidate: 'could go', refused: 'keep', unused: 'unused', deep: 'keep' };
      for (const d of s.direct) console.log(`  ${d.name.padEnd(26)} ${String(d.packages).padStart(4)} packages  ${String(d.onlyHere.length).padStart(3)} strangers only here   ${mark[d.verdict].padEnd(9)} ${d.why}`);
      if (s.installScripts.length) console.log(`\nRuns code during install: ${s.installScripts.join(', ')}`);
      console.log();
    }
  } else if (command === 'judge') {
    if (args.length < 2) throw new Error('Give a contract and a replacement: evict judge cases/ms/contract.ts cases/ms/replacement.ts');
    const { judgeInSandbox } = await import('./judge/sandbox.ts');
    const { show } = await import('./judge/wire.ts');
    const { result, sandbox } = await judgeInSandbox({ contract: args[0], replacement: args[1], from: join(resolve('.'), 'package.json'), seed, runs });
    const m = result.mismatch, read = (o: any) => ('threw' in o ? `throws ${o.threw}` : show(o.value));
    if (values.json) console.log(JSON.stringify(result, null, 2));
    else if (m) console.log(`Rejected after ${m.after} inputs.\n  Input        ${m.input.map(show).join(', ')}\n  Original     ${read(m.original)}\n  Replacement  ${read(m.replacement)}`);
    else console.log(`Accepted. ${result.attacks} attacks and ${result.random.toLocaleString('en')} random inputs, no mismatch.\nFor inputs like the random ones, the mismatch rate is probably below ${(300 / result.random).toPrecision(1)}% (95% confidence).\nSandbox: ${sandbox}. Seed ${seed}.`);
    process.exitCode = m ? 1 : 0;
  } else if (command === 'run') {
    if (!args[0]) throw new Error('Name a package: evict run ms');
    const { agentRun } = await import('./agents/loop.ts');
    process.exitCode = (await agentRun(args[0], resolve(args[1] ?? '.'), { seed, runs, log: console.log })) ? 0 : 1;
  } else if (command === 'gate') {
    const { gate } = await import('./gate.ts');
    await gate(root, { seed, runs, out: join(root, 'evidence/run.json'), log: console.log });
  } else throw new Error(`Unknown command "${command}". Run "evict --help" to see what is available.`);
} catch (e) { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; }
