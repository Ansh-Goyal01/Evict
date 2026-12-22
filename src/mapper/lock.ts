import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface Pkg { path: string; name: string; version: string; deps: string[]; installScript: boolean }
export interface Graph { app: string; direct: Record<string, string>; pkgs: Map<string, Pkg> }

/** Read a package-lock.json (v2 or v3) into a graph of production packages. */
export function readLock(dir: string): Graph {
  const lock = JSON.parse(readFileSync(join(dir, 'package-lock.json'), 'utf8'));
  if (!lock.packages) throw new Error('This package-lock.json is version 1. Run `npm install` with npm 7 or later, then scan again.');
  const raw = lock.packages as Record<string, any>;
  const pkgs = new Map<string, Pkg>();
  const root = raw[''] ?? {};
  for (const [path, p] of Object.entries(raw)) {
    if (!path || p.link || !path.includes('node_modules/')) continue;
    pkgs.set(path, {
      path,
      name: p.name ?? path.split('node_modules/').pop()!,
      version: p.version,
      deps: Object.keys({ ...p.dependencies, ...p.optionalDependencies, ...p.peerDependencies }),
      installScript: Boolean(p.hasInstallScript),
    });
  }
  return { app: root.name ?? lock.name ?? 'app', direct: { ...root.dependencies, ...root.optionalDependencies }, pkgs };
}

/** Node's own lookup rule: nearest node_modules first, then walk up. */
function resolve(g: Graph, from: string, dep: string): Pkg | undefined {
  let base = from;
  for (;;) {
    const hit = g.pkgs.get(base ? `${base}/node_modules/${dep}` : `node_modules/${dep}`);
    if (hit) return hit;
    if (!base) return undefined;
    const cut = base.lastIndexOf('/node_modules/');
    base = cut === -1 ? '' : base.slice(0, cut);
  }
}

/** Every package reachable from these direct dependencies. */
export function reachable(g: Graph, direct = Object.keys(g.direct)): Pkg[] {
  const seen = new Map<string, Pkg>();
  const queue = direct.map((d) => resolve(g, '', d)).filter((p): p is Pkg => Boolean(p));
  while (queue.length) {
    const p = queue.pop()!;
    if (seen.has(p.path)) continue;
    seen.set(p.path, p);
    for (const d of p.deps) { const next = resolve(g, p.path, d); if (next) queue.push(next); }
  }
  return [...seen.values()];
}
