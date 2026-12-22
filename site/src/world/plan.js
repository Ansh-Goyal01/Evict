/** Pure layout: how many windows a building needs, and where each person lives. */
export const CW = 1.3, FH = 1.62, LOBBY = 2.5;
export const hash = (n) => { let t = ((n + 1) * 0x9e3779b1) >>> 0; t ^= t >>> 15; t = Math.imul(t, 0x85ebca6b) >>> 0; return (t ^ (t >>> 13)) >>> 0; };
export const rand = (n) => hash(n) / 4294967296;

export function plan(n) {
  const cols = Math.max(3, Math.min(24, Math.round(Math.sqrt(Math.max(1, n) * 1.18))));
  const l = Math.max(2, Math.round(cols * 0.6)), r = Math.max(1, cols - l);
  return { l, r, cols: l + r, floors: Math.max(1, Math.ceil(n / (l + r))) };
}
/** A shuffled but repeatable order, so big publishers are not all on the ground floor. */
export function homes(n, cols) {
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => hash(a * 13 + 5) - hash(b * 13 + 5)), out = [];
  order.forEach((who, k) => (out[who] = k));
  return out.map((k) => ({ k, floor: Math.floor(k / cols), col: k % cols }));
}
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;
