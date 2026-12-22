/** JSON that survives undefined, NaN, Infinity and -0. */
const TAG = '\u0000evict:';
export const encode = (v: unknown): string => JSON.stringify(v, (_k, x) => {
  if (x === undefined) return TAG + 'undefined';
  if (typeof x === 'number' && (!Number.isFinite(x) || Object.is(x, -0))) return TAG + (Object.is(x, -0) ? '-0' : String(x));
  return x;
});
export const decode = (s: string): any => {
  const fix = (v: any): any => {
    if (typeof v === 'string' && v.startsWith(TAG)) { const t = v.slice(TAG.length); return t === 'undefined' ? undefined : Number(t); }
    if (v && typeof v === 'object') for (const k of Object.keys(v)) v[k] = fix(v[k]);
    return v;
  };
  return fix(JSON.parse(s));
};
/** How a value reads in a report. */
export const show = (v: unknown): string => v === undefined ? 'undefined' : typeof v === 'number' ? (Object.is(v, -0) ? '-0' : String(v))
  : Array.isArray(v) ? `[${v.map(show).join(', ')}]` : v && typeof v === 'object' ? `{ ${Object.entries(v).map(([k, x]) => `${k}: ${show(x)}`).join(', ')} }`
  : JSON.stringify(v)?.replace(/[\u007f-\u009f\u200b-\u200f\u2028\u2029\ufeff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')) ?? String(v);
