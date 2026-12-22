import { readLock, reachable, type Graph } from './lock.ts';
import { publishers } from './registry.ts';
import { slices, type Slice } from './usage.ts';

export interface Direct { name: string; packages: number; strangers: string[]; onlyHere: string[]; slice?: Slice; verdict: 'candidate' | 'refused' | 'unused' | 'deep'; why: string }
export interface Scan { app: string; packages: number; strangers: string[]; installScripts: string[]; byPerson: Record<string, string[]>; direct: Direct[] }

/** Evict never rewrites these. A subtle mistake here is worse than a stranger. */
const REFUSE = /(crypt|cipher|hash|sign|jwt|jsonwebtoken|jose|auth|passport|oauth|saml|session|cookie|csrf|helmet|sanitiz|dompurify|xss|tls|ssl|ssh|openpgp|argon|scrypt|nonce|otp|webauthn|keytar)/i;

export async function scan(dir: string, opts: { usage?: boolean; without?: string[] } = {}): Promise<Scan> {
  const g: Graph = readLock(dir);
  const keep = Object.keys(g.direct).filter((d) => !opts.without?.includes(d));
  const all = reachable(g, keep);
  const people = await publishers(all.map((p) => p.name));
  const byPerson: Record<string, string[]> = {};
  for (const name of new Set(all.map((p) => p.name)))
    for (const who of people.get(name) ?? []) (byPerson[who] ??= []).push(name);
  const usage = opts.usage === false ? undefined : slices(dir, keep);

  const direct = keep.map((name): Direct => {
    const mine = reachable(g, [name]);
    const rest = new Set(reachable(g, keep.filter((d) => d !== name)).flatMap((p) => people.get(p.name) ?? []));
    const strangers = [...new Set(mine.flatMap((p) => people.get(p.name) ?? []))].sort();
    const slice = usage?.get(name);
    let verdict: Direct['verdict'] = 'candidate', why = 'Small, testable use';
    if (REFUSE.test(name)) { verdict = 'refused'; why = 'Security-critical, so Evict will not rewrite it'; }
    else if (slice && slice.names.length === 0) { verdict = 'unused'; why = 'No import found in this project'; }
    else if (slice && (slice.names.length > 3 || slice.calls.length > 40)) { verdict = 'deep'; why = 'Used too widely to replace safely'; }
    return { name, packages: mine.length, strangers, onlyHere: strangers.filter((s) => !rest.has(s)), slice, verdict, why };
  }).sort((a, b) => b.onlyHere.length - a.onlyHere.length);

  return { app: g.app, packages: all.length, strangers: Object.keys(byPerson).sort(), installScripts: all.filter((p) => p.installScript).map((p) => p.name), byPerson, direct };
}
