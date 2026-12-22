import type { Contract } from '../../src/judge/core.ts';

const PATTERNS = ['invoices/**/*.json', '!**/draft-*'];
const PARTS = ['invoices', '2026', 'a', '.hidden', '.', '..', 'draft-x', 'Invoices', 'acme co', 'é', '', 'drafts', '[x]', 'invoices.json'];
const FILES = ['a.json', 'draft-a.json', '.json', '.a.json', 'a.JSON', 'a.json.bak', 'draft-', 'draft-.json', 'Draft-a.json', 'a-draft-b.json', 'json', 'a b.json', '', 'draft', 'é.json', 'a\\b.json'];
export default {
  package: 'micromatch',
  slice: "micromatch(paths, ['invoices/**/*.json', '!**/draft-*'])",
  adapt: (micromatch) => (paths) => micromatch(paths, PATTERNS),
  random: (r) => [r.many(0, 5, () => {
    const p = [...(r.chance(0.75) ? ['invoices'] : []), ...r.many(0, 3, () => r.pick(PARTS)), r.pick(FILES)].join('/');
    return r.chance(0.15) ? r.mutate(p, './-djson') : p;
  }).filter((p) => p !== '')],
  attacks: [
    ['invoices/a.json', 'invoices/2026/b.json', 'readme.md'], ['invoices/draft-a.json'], ['invoices/.hidden.json'], ['invoices/.cache/a.json'], ['invoices/a.json', 'invoices/a.json'], ['invoices/.json'], ['invoices/draft-2026/a.json'], ['invoices/a.JSON'],
    ['invoices//a.json'], ['./invoices/a.json'], ['invoices/./a.json'], ['invoices/../a.json'], ['/invoices/a.json'], ['invoices/a.json/'], ['invoices/a\nb.json'], ['invoices/draft-/a.json'], ['invoices/a/draft-b/c/d.json'], ['invoicesX/a.json'], ['invoices/a.json', 'invoices/draft-a.json', 'invoices/b.json'], ['invoices\\a.json'], [],
  ].map((paths) => [paths]),
} satisfies Contract;
