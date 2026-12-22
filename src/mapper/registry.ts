import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const REGISTRY = process.env.EVICT_REGISTRY ?? 'https://registry.npmjs.org';
const DAY = 86_400_000;

/** Who can publish this package right now, according to the npm registry. */
export async function publishers(names: string[], cacheDir = '.evict-cache'): Promise<Map<string, string[]>> {
  mkdirSync(cacheDir, { recursive: true });
  const out = new Map<string, string[]>();
  const todo = [...new Set(names)];
  const work = async () => {
    for (let name = todo.pop(); name; name = todo.pop()) {
      const file = join(cacheDir, encodeURIComponent(name) + '.json');
      if (existsSync(file) && Date.now() - statSync(file).mtimeMs < DAY) { out.set(name, JSON.parse(readFileSync(file, 'utf8'))); continue; }
      const people = await fetchPublishers(name);
      writeFileSync(file, JSON.stringify(people));
      out.set(name, people);
    }
  };
  await Promise.all(Array.from({ length: 16 }, work));
  return out;
}

async function fetchPublishers(name: string): Promise<string[]> {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(`${REGISTRY}/${name.replace('/', '%2f')}`);
      if (res.status === 404) return []; // private or unpublished
      if (!res.ok) throw new Error(`npm registry answered ${res.status} for ${name}`);
      const doc = (await res.json()) as { maintainers?: { name: string }[] };
      return (doc.maintainers ?? []).map((m) => m.name);
    } catch (err) {
      if (attempt >= 3) throw err;
      await new Promise((r) => setTimeout(r, 400 * 2 ** attempt));
    }
  }
}
