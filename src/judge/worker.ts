import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { judge, type Contract } from './core.ts';
import { encode } from './wire.ts';

const job = JSON.parse(process.argv[2]) as { contract: string; replacement: string; from: string; seed: number; runs: number; keep: number };
const contract = (await import(pathToFileURL(job.contract).href)).default as Contract;
const replacement = (await import(pathToFileURL(job.replacement).href)).default;
const original = createRequire(job.from)(contract.package);
const steps: unknown[] = [];
const result = judge(contract, original, replacement, { seed: job.seed, runs: job.runs, onStep: (input, a, b) => { if (steps.length < job.keep) steps.push([input, a, b]); } });
process.stdout.write(encode({ result, steps }));
