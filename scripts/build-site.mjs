/** Builds the demo site into docs/ from evidence/. Every number on the page comes from those files. */
import { build } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { stripTypeScriptTypes } from 'node:module';

const read = (f) => readFileSync(f, 'utf8'), json = (f) => JSON.parse(read(f));
const run = json('evidence/run.json'), real = json('evidence/real-apps.json'), bugs = json('cases/planted-bugs.json');
/** Remove the types and keep the author's own formatting. */
const strip = (src) => stripTypeScriptTypes(src).replace(/ +(?=[,)\]])/g, '').replace(/ {2,}\{/g, ' {').trim() + '\n';
const live = run.cases.filter((c) => c.accepted).map((c) => {
  const src = read(`cases/${c.package}/replacement.ts`);
  const mine = bugs.filter((b) => b.package === c.package).map((b) => {
    if (!src.includes(b.find)) throw new Error(`Planted bug no longer applies: ${b.bug}`);
    const r = run.bugs.find((x) => x.package === b.package && x.bug === b.bug);
    return { bug: b.bug, code: strip(src.replace(b.find, () => b.replace)), caught: r.caught };
  });
  return { package: c.package, slice: c.slice, code: strip(src), bugs: mine };
});
const data = {
  seed: run.seed, runs: run.runs, agents: run.agents, before: run.before, after: run.after, afterTests: run.afterTests, evicted: run.evicted, real, live, bugs: run.bugs,
  cases: run.cases.map((c) => ({ ...c, rounds: c.rounds.map(({ steps, ...r }) => r) })),
};
const shim = (code) => ({ contents: code, loader: 'js' });
const plugin = { name: 'evict', setup(b) {
  b.onResolve({ filter: /^evict:data$/ }, () => ({ path: 'data', namespace: 'evict' }));
  b.onResolve({ filter: /^(util|path|os)$/ }, (a) => ({ path: a.path, namespace: 'evict' }));
  b.onLoad({ filter: /.*/, namespace: 'evict' }, (a) => a.path === 'data' ? { contents: JSON.stringify(data), loader: 'json' }
    : a.path === 'util' ? shim('exports.inspect = (v) => JSON.stringify(v);') : a.path === 'path' ? shim("exports.sep = '/'; exports.basename = (p) => p.split('/').filter(Boolean).pop() ?? '';") : shim("exports.platform = () => 'linux';"));
} };
rmSync('docs', { recursive: true, force: true }); mkdirSync('docs/fonts', { recursive: true });
const common = { bundle: true, minify: true, format: 'iife', target: 'es2022', legalComments: 'none', outdir: 'docs', plugins: [plugin], define: { 'process.platform': '"linux"', 'process.env.NODE_DEBUG': 'undefined', 'process.version': '"v22.0.0"' }, logLevel: 'warning' };
await build({ ...common, entryPoints: { main: 'site/src/page.js', judge: 'site/src/judge.worker.js' } });
await build({ ...common, entryPoints: { style: 'site/src/style.css' }, external: ['*.woff2', '*.jpg'] });
cpSync('site/fonts', 'docs/fonts', { recursive: true });
for (const f of ['index.html', 'favicon.svg', 'poster.jpg']) cpSync(`site/${f}`, `docs/${f}`);
writeFileSync('docs/.nojekyll', '');
console.log('Built docs/');
