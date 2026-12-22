const UNITS: Record<string, number> = { ms: 1, s: 1000, m: 60000, h: 3600000, d: 86400000, w: 604800000, y: 31557600000 };

export default function ms(value: any, options: any = {}): any {
  if (typeof value === 'number') {
    const abs = Math.abs(value);
    for (const [size, name] of [[86400000, 'day'], [3600000, 'hour'], [60000, 'minute'], [1000, 'second']] as const) {
      if (abs >= size) {
        const n = Math.round(value / size);
        return `${n} ${name}${Math.abs(n) === 1 ? '' : 's'}`;
      }
    }
    return `${value} ms`;
  }
  const match = /^(-?\d*\.?\d+)\s*(ms|s|m|h|d|w|y|milliseconds?|seconds?|secs?|minutes?|mins?|hours?|hrs?|days?|weeks?|years?|yrs?)?$/i.exec(value);
  if (!match) return undefined;
  const unit = (match[2] ?? 'ms').toLowerCase();
  const key = unit === 'ms' || unit.startsWith('milli') ? 'ms' : unit[0];
  return parseFloat(match[1]) * UNITS[key];
}
