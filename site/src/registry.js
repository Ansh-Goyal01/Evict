/** Counts publishers in the browser, straight from the public npm registry. */
import { best, satisfies } from './range.js';

const HOST = 'https://registry.npmjs.org/';
const path = (name) => name.replace('/', '%2f');
const get = async (url) => {
  const res = await fetch(url);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`The npm registry answered ${res.status}. Wait a moment, then try again.`);
  return res.json();
};
// The full document is the only one that lists today's publishers. A single version keeps the list from the day it was published.
const full = (name) => get(`${HOST}${path(name)}`);
const who = (doc) => (doc?.maintainers ?? []).map((m) => m.name);

function crowd() {
  const by = new Map();
  return { add(name, people) { for (const p of people) by.has(p) ? by.get(p).push(name) : by.set(p, [name]); }, list: () => [...by.values()] };
}
async function pool(size, next) { await Promise.all(Array.from({ length: size }, async () => { for (let job = next(); job; job = next()) await job(); })); }

/** Follow a package's dependencies the way npm would, newest matching version each time. */
export async function countPackage(name, { limit = 400, onProgress, signal }) {
  const seen = new Set(), queue = [[name, 'latest']], people = crowd(); let active = 0, missing = false;
  const step = async ([pkg, range]) => {
    const doc = await full(pkg);
    if (!doc) { if (pkg === name) missing = true; return; }
    const latest = doc['dist-tags']?.latest;
    const version = doc['dist-tags']?.[range] ?? (satisfies(latest, range) ? latest : best(Object.keys(doc.versions), range)) ?? latest;
    people.add(pkg, who(doc));
    for (const [dep, r] of Object.entries(doc.versions[version]?.dependencies ?? {})) if (!seen.has(dep) && seen.size < limit) { seen.add(dep); queue.push([dep, r]); }
    onProgress({ packages: seen.size - queue.length - active + 1, people: people.list() });
  };
  seen.add(name);
  await Promise.all(Array.from({ length: 10 }, async () => {
    while (!signal.aborted) {
      const job = queue.shift();
      if (!job) { if (!active) return; await new Promise((r) => setTimeout(r, 25)); continue; }
      active++; try { await step(job); } finally { active--; }
    }
  }));
  if (missing) throw new Error(`npm has no public package called "${name}". Check the spelling.`);
  return { packages: seen.size, people: people.list(), capped: seen.size >= limit };
}

export async function countLock(text, { limit = 1500, onProgress, signal }) {
  let lock; try { lock = JSON.parse(text); } catch { throw new Error('That is not valid JSON. Paste the whole package-lock.json file.'); }
  if (!lock.packages) throw new Error('This needs a package-lock.json made by npm 7 or later.');
  const names = [...new Set(Object.entries(lock.packages).filter(([p, v]) => p.includes('node_modules/') && !v.dev && !v.link).map(([p, v]) => v.name ?? p.split('node_modules/').pop()))];
  if (!names.length) throw new Error('No production packages found in that file.');
  const todo = names.slice(0, limit), people = crowd(); let done = 0;
  await pool(16, () => { const n = !signal.aborted && todo.pop(); return n && (async () => { people.add(n, who(await full(n))); done++; onProgress({ packages: done, people: people.list() }); }); });
  return { name: lock.name ?? 'your app', packages: Math.min(names.length, limit), people: people.list(), capped: names.length > limit };
}
