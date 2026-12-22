const S = 1000, M = 60 * S, H = 60 * M, D = 24 * H, W = 7 * D, Y = 365.25 * D;
const PATTERN = /^(-?(?:\d+)?\.?\d+) *(milliseconds?|msecs?|ms|seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)?$/i;

export default function ms(value: unknown, _options?: unknown): number | string | undefined {
  if (typeof value === 'string' && value.length > 0) return parse(value);
  if (typeof value === 'number' && Number.isFinite(value)) return describe(value);
  throw new Error('Expected a duration such as "30d", or a finite number of milliseconds.');
}

function parse(text: string): number | undefined {
  if (text.length > 100) return undefined;
  const match = PATTERN.exec(text);
  if (!match) return undefined;
  const n = parseFloat(match[1]);
  const unit = (match[2] ?? 'ms').toLowerCase();
  if (unit.startsWith('ms') || unit.startsWith('milli')) return n;
  return n * { s: S, m: M, h: H, d: D, w: W, y: Y }[unit[0] as 's' | 'm' | 'h' | 'd' | 'w' | 'y'];
}

function describe(value: number): string {
  const size = Math.abs(value);
  for (const [unit, name] of [[D, 'day'], [H, 'hour'], [M, 'minute'], [S, 'second']] as const)
    if (size >= unit) return `${Math.round(value / unit)} ${name}${size >= unit * 1.5 ? 's' : ''}`;
  return `${value} ms`;
}
