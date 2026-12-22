/** Small seeded generator, so anyone can replay the exact same inputs. */
export class Rng {
  private s: number;
  constructor(seed: number) { this.s = seed >>> 0; }
  next(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(min: number, max: number): number { return min + Math.floor(this.next() * (max - min + 1)); }
  chance(p: number): boolean { return this.next() < p; }
  pick<T>(xs: readonly T[]): T { return xs[Math.floor(this.next() * xs.length)]; }
  many<T>(min: number, max: number, f: () => T): T[] { return Array.from({ length: this.int(min, max) }, f); }
  string(alphabet: string | readonly string[], min: number, max: number): string {
    const xs = typeof alphabet === 'string' ? [...alphabet] : alphabet;
    return this.many(min, max, () => this.pick(xs)).join('');
  }
  /** Nudge a string: drop, double, swap or insert a character. */
  mutate(s: string, alphabet: string): string {
    const xs = [...s], i = this.int(0, xs.length), c = this.pick([...alphabet]);
    switch (this.int(0, 3)) {
      case 0: xs.splice(i, 1); break;
      case 1: xs.splice(i, 0, c); break;
      case 2: if (i < xs.length) xs[i] = c; break;
      default: if (i < xs.length) xs.splice(i, 0, xs[i]);
    }
    return xs.join('');
  }
}
