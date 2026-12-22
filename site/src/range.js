/** Just enough version-range logic to follow npm dependencies. Checked against the real semver package in test/. */
const V = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z-.]+))?(?:\+[0-9A-Za-z-.]+)?$/;
const parse = (s) => { const m = V.exec(s.trim()); return m && { n: [+m[1], +m[2], +m[3]], pre: m[4] ? m[4].split('.') : null }; };
function cmp(a, b) {
  for (let i = 0; i < 3; i++) if (a.n[i] !== b.n[i]) return a.n[i] - b.n[i];
  if (!a.pre || !b.pre) return (a.pre ? -1 : 0) - (b.pre ? -1 : 0);
  for (let i = 0; i < Math.max(a.pre.length, b.pre.length); i++) {
    const x = a.pre[i], y = b.pre[i];
    if (x === undefined || y === undefined) return x === undefined ? -1 : 1;
    if (x === y) continue;
    const p = /^\d+$/.test(x), q = /^\d+$/.test(y);
    return p && q ? +x - +y : p ? -1 : q ? 1 : x < y ? -1 : 1;
  }
  return 0;
}
const at = (n, pre = null) => ({ n, pre });
const LOW = ['0'];
/** One clause such as "^1.2" as [operator, version] tests. */
function clause(text) {
  const m = /^(\^|~>?|>=|<=|>|<|=)?\s*v?(?:(\d+|[xX*])(?:\.(\d+|[xX*]))?(?:\.(\d+|[xX*]))?)?(?:-([0-9A-Za-z-.]+))?(?:\+[0-9A-Za-z-.]+)?$/.exec(text);
  if (!m) return null;
  const op = m[1] ?? '', part = [m[2], m[3], m[4]].map((p) => (p === undefined || /[xX*]/.test(p) ? null : +p));
  const known = part.indexOf(null) === -1 ? 3 : part.indexOf(null), n = part.map((p, i) => (i < known ? p : 0)), pre = known === 3 && m[5] ? m[5].split('.') : null;
  if (known === 0) return op === '<' || op === '>' ? [['<', at([0, 0, 0], LOW)]] : [['>=', at([0, 0, 0])]];
  const up = (i) => n.map((x, j) => (j < i ? x : j === i ? x + 1 : 0));
  const upTo = (i) => ['<', at(up(i), LOW)], from = ['>=', at(n, pre)];
  if (op === '^') return [from, upTo(n[0] || known === 1 ? 0 : n[1] || known === 2 ? 1 : 2)];
  if (op[0] === '~') return [from, upTo(known === 1 ? 0 : 1)];
  if (known === 3) return op === '' || op === '=' ? [['=', at(n, pre)]] : [[op, at(n, pre)]];
  if (op === '' || op === '=') return [from, upTo(known - 1)];
  if (op === '>') return [['>=', at(up(known - 1))]];
  if (op === '<=') return [upTo(known - 1)];
  return op === '<' ? [['<', at(n, LOW)]] : [from];
}
const OK = { '>=': (c) => c >= 0, '<=': (c) => c <= 0, '>': (c) => c > 0, '<': (c) => c < 0, '=': (c) => c === 0 };
export function satisfies(version, range) {
  const v = parse(version); if (!v) return false;
  let sets = range.split('||').map((set) => {
    set = set.trim().replace(/^(\S+)\s+-\s+(\S+)$/, '>=$1 <=$2').replace(/(\^|~>?|>=|<=|>|<|=)\s+/g, '$1');
    return (set || '*').split(/\s+/).map(clause);
  });
  // semver rejects the whole range if one part is unreadable, and "*" beats every other part
  if (sets.some((s) => s.includes(null))) return false;
  sets = sets.map((s) => s.flat());
  const any = sets.find((s) => s.every(([op, t]) => op === '>=' && !t.pre && t.n.every((x) => x === 0)));
  return (any ? [any] : sets).some((all) => all.every(([op, t]) => OK[op](cmp(v, t)))
    && (!v.pre || all.some(([, t]) => t.pre && t.pre !== LOW && t.n.every((x, i) => x === v.n[i]))));
}
export function best(versions, range) {
  let top = null; for (const s of versions) if (satisfies(s, range)) { const v = parse(s); if (!top || cmp(v, top.v) > 0) top = { s, v }; }
  return top?.s ?? null;
}
