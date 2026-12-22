import { Rng } from './rng.ts';

/** What a replacement must honour: how the project calls the package, and which inputs can reach it. */
export interface Contract {
  package: string;
  slice: string;
  /** Turn the original package into the exact function the project needs. */
  adapt: (original: any) => (...args: any[]) => unknown;
  /** Ordinary inputs, sampled at random. */
  random: (r: Rng) => unknown[];
  /** Breaker's inputs: written on purpose to pull the two versions apart. */
  attacks: unknown[][];
}
export type Outcome = { value: unknown } | { threw: string };
export interface Mismatch { first: unknown[]; input: unknown[]; original: Outcome; replacement: Outcome; foundBy: 'attack' | 'random'; after: number }
export interface Result { attacks: number; random: number; mismatch: Mismatch | null }

export const run = (f: (...a: any[]) => unknown, args: unknown[]): Outcome => {
  try { return { value: f(...structuredClone(args)) }; }
  catch (e) { return { threw: e instanceof Error ? e.constructor.name : typeof e }; }
};

export function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
  const ka = Reflect.ownKeys(a), kb = Reflect.ownKeys(b);
  return ka.length === kb.length && ka.every((k) => Object.hasOwn(b, k) && same((a as any)[k], (b as any)[k]));
}
const agree = (a: Outcome, b: Outcome) => 'threw' in a ? 'threw' in b && a.threw === b.threw : 'value' in b && same(a.value, b.value);

/** Make a failing input as small as possible, so a person can read it. */
function shrink(input: unknown[], fails: (x: unknown[]) => boolean): unknown[] {
  let best = input, budget = 4000;
  const smaller = function* (v: unknown): Generator<unknown> {
    if (typeof v === 'string') { const xs = [...v]; for (let n = xs.length >> 1; n >= 1; n >>= 1) for (let i = 0; i + n <= xs.length; i += n) yield [...xs.slice(0, i), ...xs.slice(i + n)].join(''); }
    else if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) yield v.toSpliced(i, 1); for (let i = 0; i < v.length; i++) for (const s of smaller(v[i])) yield v.with(i, s); }
    else if (typeof v === 'number' && Number.isFinite(v) && v !== 0) { yield Math.trunc(v); yield Math.trunc(v / 2); yield v - Math.sign(v); if (v < 0) yield -v; }
  };
  for (let moved = true; moved && budget > 0;) {
    moved = false;
    outer: for (let i = 0; i < best.length; i++) for (const s of smaller(best[i])) {
      if (budget-- <= 0) break outer;
      if (same(s, best[i])) continue;
      const next = best.with(i, s);
      if (fails(next)) { best = next; moved = true; break outer; }
    }
  }
  return best;
}

/** Plain code. No AI, no opinions: the first disagreement ends it. */
export function judge(c: Contract, original: any, replacement: (...a: any[]) => unknown, opts: { seed: number; runs: number; onStep?: (input: unknown[], a: Outcome, b: Outcome, n: number) => void }): Result {
  const reference = c.adapt(original);
  const differs = (x: unknown[]) => !agree(run(reference, x), run(replacement, x));
  const stop = (x: unknown[], foundBy: Mismatch['foundBy'], after: number): Mismatch => {
    const input = shrink(x, differs);
    return { first: x, input, original: run(reference, input), replacement: run(replacement, input), foundBy, after };
  };
  let n = 0;
  for (const x of c.attacks) {
    n++;
    const a = run(reference, x), b = run(replacement, x);
    opts.onStep?.(x, a, b, n);
    if (!agree(a, b)) return { attacks: n, random: 0, mismatch: stop(x, 'attack', n) };
  }
  const r = new Rng(opts.seed);
  for (let i = 1; i <= opts.runs; i++) {
    const x = c.random(r), a = run(reference, x), b = run(replacement, x);
    opts.onStep?.(x, a, b, n + i);
    if (!agree(a, b)) return { attacks: n, random: i, mismatch: stop(x, 'random', n + i) };
  }
  return { attacks: n, random: opts.runs, mismatch: null };
}
