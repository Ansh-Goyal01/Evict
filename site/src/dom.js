/** Small helpers shared by every section. */
export const $ = (id) => document.getElementById(id);
export const num = (n) => n.toLocaleString('en');
export const plural = (n, one) => `${num(n)} ${one}${n === 1 ? '' : 's'}`;
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const small = innerWidth < 760;
export const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in e ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids); return e; };
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const TOKEN = /(\/\*.*|^\s*\*.*|\/\/ .*)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`[^`]*`)|((?<=[=(,:]\s*)\/(?![/*\s])(?:[^/\\\n[]|\\.|\[(?:[^\]\\]|\\.)*\])+\/[a-z]*)|\b(const|let|export|default|function|return|if|throw|new|for|of|as|typeof|undefined|true|false)\b/g;
/** One line of code as coloured HTML. Everything is escaped. */
export function paintLine(line) {
  let out = '', at = 0;
  for (const m of line.matchAll(TOKEN)) { out += `${esc(line.slice(at, m.index))}<span class="${m[1] ? 'c' : m[2] ? 's' : m[3] ? 'r' : 'k'}">${esc(m[0])}</span>`; at = m.index + m[0].length; }
  return out + esc(line.slice(at));
}
