"use strict";(()=>{var x={seed:2026,runs:1e5,agents:"Builder and Breaker were both played by Claude in a coding session. Every verdict comes from the Judge, which is plain code.",before:{app:"invoicer",packages:20,strangers:29,people:[["ansi-regex","ansi-styles","is-fullwidth-code-point","string-width","strip-ansi","wrap-ansi"],["braces","fill-range","is-number","micromatch","picomatch","to-regex-range"],["braces","fill-range","is-number","micromatch","picomatch","to-regex-range"],["micromatch","picomatch"],["bcryptjs"],["color-convert"],["color-name"],["color-name"],["color-name"],["commander"],["commander"],["emoji-regex"],["emoji-regex"],["fill-range"],["is-number"],["ms"],["ms"],["ms"],["ms"],["ms"],["ms"],["picomatch"],["semver"],["semver"],["semver"],["semver"],["slugify"],["slugify"],["slugify"]],direct:[{name:"wrap-ansi",packages:9,strangers:7,onlyHere:7,verdict:"candidate",why:"Small, testable use",calls:[{where:"src/print.js:3",code:"wrapAnsi(text, 48)"}]},{name:"micromatch",packages:6,strangers:6,onlyHere:6,verdict:"candidate",why:"Small, testable use",calls:[{where:"src/files.js:5",code:"micromatch(paths, ['invoices/**/*.json', '!**/draft-*'])"}]},{name:"ms",packages:1,strangers:6,onlyHere:6,verdict:"candidate",why:"Small, testable use",calls:[{where:"src/terms.js:4",code:"ms(terms)"},{where:"src/terms.js:7",code:"ms(delay, { long: true })"}]},{name:"semver",packages:1,strangers:4,onlyHere:4,verdict:"candidate",why:"Small, testable use",calls:[{where:"src/schema.js:4",code:"semver.satisfies(version, '>=2.1.0 <4.0.0')"}]},{name:"slugify",packages:1,strangers:3,onlyHere:3,verdict:"candidate",why:"Small, testable use",calls:[{where:"src/files.js:7",code:"slugify(client, { lower: true, strict: true })"}]},{name:"commander",packages:1,strangers:2,onlyHere:2,verdict:"candidate",why:"Small, testable use",calls:[]},{name:"bcryptjs",packages:1,strangers:1,onlyHere:1,verdict:"refused",why:"Security-critical, so Evict will not rewrite it",calls:[{where:"src/lock.js:3",code:"bcrypt.hashSync(pin, 8)"},{where:"src/lock.js:4",code:"bcrypt.compareSync(pin, hash)"}]}]},after:{app:"invoicer",packages:12,strangers:13,people:[["ansi-regex","ansi-styles","is-fullwidth-code-point","string-width","strip-ansi","wrap-ansi"],["bcryptjs"],["color-convert"],["color-name"],["color-name"],["color-name"],["commander"],["commander"],["emoji-regex"],["emoji-regex"],["slugify"],["slugify"],["slugify"]],direct:[{name:"wrap-ansi",packages:9,strangers:7,onlyHere:7,verdict:"candidate",why:"Small, testable use",calls:[{where:"src/print.js:3",code:"wrapAnsi(text, 48)"}]},{name:"slugify",packages:1,strangers:3,onlyHere:3,verdict:"candidate",why:"Small, testable use",calls:[{where:"src/files.js:7",code:"slugify(client, { lower: true, strict: true })"}]},{name:"commander",packages:1,strangers:2,onlyHere:2,verdict:"candidate",why:"Small, testable use",calls:[]},{name:"bcryptjs",packages:1,strangers:1,onlyHere:1,verdict:"refused",why:"Security-critical, so Evict will not rewrite it",calls:[{where:"src/lock.js:3",code:"bcrypt.hashSync(pin, 8)"},{where:"src/lock.js:4",code:"bcrypt.compareSync(pin, hash)"}]}]},afterTests:{passed:!0,count:7,failed:0},evicted:["ms","semver","micromatch"],real:{scanned:"2026-12-22",apps:[{name:"Homebridge",repo:"homebridge/homebridge",direct:9,packages:51,strangers:84,installScripts:0,most:7},{name:"MagicMirror",repo:"MagicMirrorOrg/MagicMirror",direct:24,packages:227,strangers:145,installScripts:0,most:35},{name:"audiobookshelf",repo:"advplyr/audiobookshelf",direct:20,packages:273,strangers:175,installScripts:1,most:42},{name:"Uptime Kuma",repo:"louislam/uptime-kuma",direct:88,packages:612,strangers:365,installScripts:7,most:38},{name:"Wekan",repo:"wekan/wekan",direct:72,packages:677,strangers:409,installScripts:0,most:66},{name:"Jitsi Meet",repo:"jitsi/jitsi-meet",direct:116,packages:1348,strangers:712,installScripts:2,most:114}]},live:[{package:"ms",slice:"ms(text) and ms(number, { long: true })",code:`const S = 1000, M = 60 * S, H = 60 * M, D = 24 * H, W = 7 * D, Y = 365.25 * D;
const PATTERN = /^(-?(?:\\d+)?\\.?\\d+) *(milliseconds?|msecs?|ms|seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)?$/i;

export default function ms(value, _options) {
  if (typeof value === 'string' && value.length > 0) return parse(value);
  if (typeof value === 'number' && Number.isFinite(value)) return describe(value);
  throw new Error('Expected a duration such as "30d", or a finite number of milliseconds.');
}

function parse(text) {
  if (text.length > 100) return undefined;
  const match = PATTERN.exec(text);
  if (!match) return undefined;
  const n = parseFloat(match[1]);
  const unit = (match[2] ?? 'ms').toLowerCase();
  if (unit.startsWith('ms') || unit.startsWith('milli')) return n;
  return n * { s: S, m: M, h: H, d: D, w: W, y: Y }[unit[0]];
}

function describe(value) {
  const size = Math.abs(value);
  for (const [unit, name] of [[D, 'day'], [H, 'hour'], [M, 'minute'], [S, 'second']])
    if (size >= unit) return \`\${Math.round(value / unit)} \${name}\${size >= unit * 1.5 ? 's' : ''}\`;
  return \`\${value} ms\`;
}
`,bugs:[{bug:"A year is 365 days, not 365.25",code:`const S = 1000, M = 60 * S, H = 60 * M, D = 24 * H, W = 7 * D, Y = 365 * D;
const PATTERN = /^(-?(?:\\d+)?\\.?\\d+) *(milliseconds?|msecs?|ms|seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)?$/i;

export default function ms(value, _options) {
  if (typeof value === 'string' && value.length > 0) return parse(value);
  if (typeof value === 'number' && Number.isFinite(value)) return describe(value);
  throw new Error('Expected a duration such as "30d", or a finite number of milliseconds.');
}

function parse(text) {
  if (text.length > 100) return undefined;
  const match = PATTERN.exec(text);
  if (!match) return undefined;
  const n = parseFloat(match[1]);
  const unit = (match[2] ?? 'ms').toLowerCase();
  if (unit.startsWith('ms') || unit.startsWith('milli')) return n;
  return n * { s: S, m: M, h: H, d: D, w: W, y: Y }[unit[0]];
}

function describe(value) {
  const size = Math.abs(value);
  for (const [unit, name] of [[D, 'day'], [H, 'hour'], [M, 'minute'], [S, 'second']])
    if (size >= unit) return \`\${Math.round(value / unit)} \${name}\${size >= unit * 1.5 ? 's' : ''}\`;
  return \`\${value} ms\`;
}
`,caught:!0},{bug:"Plural chosen after rounding",code:`const S = 1000, M = 60 * S, H = 60 * M, D = 24 * H, W = 7 * D, Y = 365.25 * D;
const PATTERN = /^(-?(?:\\d+)?\\.?\\d+) *(milliseconds?|msecs?|ms|seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)?$/i;

export default function ms(value, _options) {
  if (typeof value === 'string' && value.length > 0) return parse(value);
  if (typeof value === 'number' && Number.isFinite(value)) return describe(value);
  throw new Error('Expected a duration such as "30d", or a finite number of milliseconds.');
}

function parse(text) {
  if (text.length > 100) return undefined;
  const match = PATTERN.exec(text);
  if (!match) return undefined;
  const n = parseFloat(match[1]);
  const unit = (match[2] ?? 'ms').toLowerCase();
  if (unit.startsWith('ms') || unit.startsWith('milli')) return n;
  return n * { s: S, m: M, h: H, d: D, w: W, y: Y }[unit[0]];
}

function describe(value) {
  const size = Math.abs(value);
  for (const [unit, name] of [[D, 'day'], [H, 'hour'], [M, 'minute'], [S, 'second']])
    if (size >= unit) return \`\${Math.round(value / unit)} \${name}\${Math.abs(Math.round(value / unit)) === 1 ? '' : 's'}\`;
  return \`\${value} ms\`;
}
`,caught:!0},{bug:"100-character limit is off by one",code:`const S = 1000, M = 60 * S, H = 60 * M, D = 24 * H, W = 7 * D, Y = 365.25 * D;
const PATTERN = /^(-?(?:\\d+)?\\.?\\d+) *(milliseconds?|msecs?|ms|seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)?$/i;

export default function ms(value, _options) {
  if (typeof value === 'string' && value.length > 0) return parse(value);
  if (typeof value === 'number' && Number.isFinite(value)) return describe(value);
  throw new Error('Expected a duration such as "30d", or a finite number of milliseconds.');
}

function parse(text) {
  if (text.length >= 100) return undefined;
  const match = PATTERN.exec(text);
  if (!match) return undefined;
  const n = parseFloat(match[1]);
  const unit = (match[2] ?? 'ms').toLowerCase();
  if (unit.startsWith('ms') || unit.startsWith('milli')) return n;
  return n * { s: S, m: M, h: H, d: D, w: W, y: Y }[unit[0]];
}

function describe(value) {
  const size = Math.abs(value);
  for (const [unit, name] of [[D, 'day'], [H, 'hour'], [M, 'minute'], [S, 'second']])
    if (size >= unit) return \`\${Math.round(value / unit)} \${name}\${size >= unit * 1.5 ? 's' : ''}\`;
  return \`\${value} ms\`;
}
`,caught:!0},{bug:"Capital letters in units stop working",code:`const S = 1000, M = 60 * S, H = 60 * M, D = 24 * H, W = 7 * D, Y = 365.25 * D;
const PATTERN = /^(-?(?:\\d+)?\\.?\\d+) *(milliseconds?|msecs?|ms|seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)?$/;

export default function ms(value, _options) {
  if (typeof value === 'string' && value.length > 0) return parse(value);
  if (typeof value === 'number' && Number.isFinite(value)) return describe(value);
  throw new Error('Expected a duration such as "30d", or a finite number of milliseconds.');
}

function parse(text) {
  if (text.length > 100) return undefined;
  const match = PATTERN.exec(text);
  if (!match) return undefined;
  const n = parseFloat(match[1]);
  const unit = (match[2] ?? 'ms').toLowerCase();
  if (unit.startsWith('ms') || unit.startsWith('milli')) return n;
  return n * { s: S, m: M, h: H, d: D, w: W, y: Y }[unit[0]];
}

function describe(value) {
  const size = Math.abs(value);
  for (const [unit, name] of [[D, 'day'], [H, 'hour'], [M, 'minute'], [S, 'second']])
    if (size >= unit) return \`\${Math.round(value / unit)} \${name}\${size >= unit * 1.5 ? 's' : ''}\`;
  return \`\${value} ms\`;
}
`,caught:!0}]},{package:"semver",slice:"semver.satisfies(version, '>=2.1.0 <4.0.0')",code:`const RELEASE = /^v?(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:\\+[0-9A-Za-z-]+(?:\\.[0-9A-Za-z-]+)*)?$/;

/** True when \`version\` satisfies ">=2.1.0 <4.0.0". Pre-releases never do, because the range names none. */
export default function canRead(version) {
  if (version.length > 256) return false;
  const match = RELEASE.exec(version.trim());
  if (!match) return false;
  const [major, minor, patch] = match.slice(1, 4).map(Number);
  if (Math.max(major, minor, patch) > Number.MAX_SAFE_INTEGER) return false;
  return major === 3 || (major === 2 && minor >= 1);
}
`,bugs:[{bug:"Version 2.1.x is rejected",code:`const RELEASE = /^v?(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:\\+[0-9A-Za-z-]+(?:\\.[0-9A-Za-z-]+)*)?$/;

/** True when \`version\` satisfies ">=2.1.0 <4.0.0". Pre-releases never do, because the range names none. */
export default function canRead(version) {
  if (version.length > 256) return false;
  const match = RELEASE.exec(version.trim());
  if (!match) return false;
  const [major, minor, patch] = match.slice(1, 4).map(Number);
  if (Math.max(major, minor, patch) > Number.MAX_SAFE_INTEGER) return false;
  return major === 3 || (major === 2 && minor > 1);
}
`,caught:!0},{bug:"Spaces around a version are not trimmed",code:`const RELEASE = /^v?(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:\\+[0-9A-Za-z-]+(?:\\.[0-9A-Za-z-]+)*)?$/;

/** True when \`version\` satisfies ">=2.1.0 <4.0.0". Pre-releases never do, because the range names none. */
export default function canRead(version) {
  if (version.length > 256) return false;
  const match = RELEASE.exec(version);
  if (!match) return false;
  const [major, minor, patch] = match.slice(1, 4).map(Number);
  if (Math.max(major, minor, patch) > Number.MAX_SAFE_INTEGER) return false;
  return major === 3 || (major === 2 && minor >= 1);
}
`,caught:!0},{bug:"Largest allowed number is off by one",code:`const RELEASE = /^v?(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:\\+[0-9A-Za-z-]+(?:\\.[0-9A-Za-z-]+)*)?$/;

/** True when \`version\` satisfies ">=2.1.0 <4.0.0". Pre-releases never do, because the range names none. */
export default function canRead(version) {
  if (version.length > 256) return false;
  const match = RELEASE.exec(version.trim());
  if (!match) return false;
  const [major, minor, patch] = match.slice(1, 4).map(Number);
  if (Math.max(major, minor, patch) >= Number.MAX_SAFE_INTEGER) return false;
  return major === 3 || (major === 2 && minor >= 1);
}
`,caught:!0}]},{package:"micromatch",slice:"micromatch(paths, ['invoices/**/*.json', '!**/draft-*'])",code:`/**
 * Keep invoices/**\\/*.json, drop anything named draft-*.
 * Hidden files and folders never match a wildcard, and neither does a path that contains a line break.
 */
const SENT = /^invoices\\/(?:(?!\\.)[^/\\n\\r\\u2028\\u2029]*\\/)*(?!\\.)[^/\\n\\r\\u2028\\u2029]*\\.json$/;
const DRAFT = /(?:^|\\/)draft-[^/]*$/;

export default function sentInvoices(paths) {
  return [...new Set(paths.filter((path) => SENT.test(path) && !DRAFT.test(path)))];
}
`,bugs:[{bug:"Duplicate paths are kept",code:`/**
 * Keep invoices/**\\/*.json, drop anything named draft-*.
 * Hidden files and folders never match a wildcard, and neither does a path that contains a line break.
 */
const SENT = /^invoices\\/(?:(?!\\.)[^/\\n\\r\\u2028\\u2029]*\\/)*(?!\\.)[^/\\n\\r\\u2028\\u2029]*\\.json$/;
const DRAFT = /(?:^|\\/)draft-[^/]*$/;

export default function sentInvoices(paths) {
  return paths.filter((path) => SENT.test(path) && !DRAFT.test(path));
}
`,caught:!0},{bug:"Files in hidden folders are included",code:`/**
 * Keep invoices/**\\/*.json, drop anything named draft-*.
 * Hidden files and folders never match a wildcard, and neither does a path that contains a line break.
 */
const SENT = /^invoices\\/(?:[^/\\n\\r\\u2028\\u2029]*\\/)*(?!\\.)[^/\\n\\r\\u2028\\u2029]*\\.json$/;
const DRAFT = /(?:^|\\/)draft-[^/]*$/;

export default function sentInvoices(paths) {
  return [...new Set(paths.filter((path) => SENT.test(path) && !DRAFT.test(path)))];
}
`,caught:!0},{bug:"One rare line-break character slips through",code:`/**
 * Keep invoices/**\\/*.json, drop anything named draft-*.
 * Hidden files and folders never match a wildcard, and neither does a path that contains a line break.
 */
const SENT = /^invoices\\/(?:(?!\\.)[^/\\n\\r\\u2028\\u2029]*\\/)*(?!\\.)[^/\\n\\r]*\\.json$/;
const DRAFT = /(?:^|\\/)draft-[^/]*$/;

export default function sentInvoices(paths) {
  return [...new Set(paths.filter((path) => SENT.test(path) && !DRAFT.test(path)))];
}
`,caught:!1}]}],bugs:[{package:"ms",bug:"A year is 365 days, not 365.25",caught:!0,caughtByProjectTests:!1,foundBy:"random",after:51,input:'"2y"'},{package:"ms",bug:"Plural chosen after rounding",caught:!0,caughtByProjectTests:!1,foundBy:"attack",after:29,input:"-1500, { long: true }"},{package:"ms",bug:"100-character limit is off by one",caught:!0,caughtByProjectTests:!1,foundBy:"attack",after:19,input:'"9999999999999999999999999999999999999999999999999999999999999999999999999999999999999999999999999999"'},{package:"ms",bug:"Capital letters in units stop working",caught:!0,caughtByProjectTests:!1,foundBy:"attack",after:13,input:'"1D"'},{package:"semver",bug:"Version 2.1.x is rejected",caught:!0,caughtByProjectTests:!0,foundBy:"attack",after:1,input:'"2.1.0"'},{package:"semver",bug:"Spaces around a version are not trimmed",caught:!0,caughtByProjectTests:!1,foundBy:"attack",after:14,input:'"3.0.0 "'},{package:"semver",bug:"Largest allowed number is off by one",caught:!0,caughtByProjectTests:!1,foundBy:"attack",after:23,input:'"3.9007199254740991.0"'},{package:"micromatch",bug:"Duplicate paths are kept",caught:!0,caughtByProjectTests:!1,foundBy:"attack",after:5,input:'["invoices/a.json", "invoices/a.json"]'},{package:"micromatch",bug:"Files in hidden folders are included",caught:!0,caughtByProjectTests:!1,foundBy:"attack",after:4,input:'["invoices/./a.json"]'},{package:"micromatch",bug:"One rare line-break character slips through",caught:!1,caughtByProjectTests:!1,foundBy:null,after:null,input:null}],cases:[{package:"ms",slice:"ms(text) and ms(number, { long: true })",accepted:!0,why:null,rounds:[{round:1,source:`const UNITS: Record<string, number> = { ms: 1, s: 1000, m: 60000, h: 3600000, d: 86400000, w: 604800000, y: 31557600000 };

export default function ms(value: any, options: any = {}): any {
  if (typeof value === 'number') {
    const abs = Math.abs(value);
    for (const [size, name] of [[86400000, 'day'], [3600000, 'hour'], [60000, 'minute'], [1000, 'second']] as const) {
      if (abs >= size) {
        const n = Math.round(value / size);
        return \`\${n} \${name}\${Math.abs(n) === 1 ? '' : 's'}\`;
      }
    }
    return \`\${value} ms\`;
  }
  const match = /^(-?\\d*\\.?\\d+)\\s*(ms|s|m|h|d|w|y|milliseconds?|seconds?|secs?|minutes?|mins?|hours?|hrs?|days?|weeks?|years?|yrs?)?$/i.exec(value);
  if (!match) return undefined;
  const unit = (match[2] ?? 'ms').toLowerCase();
  const key = unit === 'ms' || unit.startsWith('milli') ? 'ms' : unit[0];
  return parseFloat(match[1]) * UNITS[key];
}
`,lines:19,attacks:2,random:0,projectTests:{passed:!0,count:7,failed:0},sandbox:"no network, no file writes, no child processes",mismatch:{first:'""',input:'""',original:"throws Error",replacement:"undefined",foundBy:"attack",after:2}},{round:2,source:`const S = 1000, M = 60 * S, H = 60 * M, D = 24 * H, W = 7 * D, Y = 365.25 * D;
const PATTERN = /^(-?(?:\\d+)?\\.?\\d+) *(milliseconds?|msecs?|ms|seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)?$/i;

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
    if (size >= unit) return \`\${Math.round(value / unit)} \${name}\${size >= unit * 1.5 ? 's' : ''}\`;
  return \`\${value} ms\`;
}
`,lines:25,attacks:40,random:1e5,projectTests:{passed:!0,count:7,failed:0},sandbox:"no network, no file writes, no child processes",mismatch:null}]},{package:"semver",slice:"semver.satisfies(version, '>=2.1.0 <4.0.0')",accepted:!0,why:null,rounds:[{round:1,source:`/** True when \`version\` satisfies ">=2.1.0 <4.0.0". */
export default function canRead(version: string): boolean {
  const match = /^v?(\\d+)\\.(\\d+)\\.(\\d+)/.exec(version);
  if (!match) return false;
  const [major, minor] = [Number(match[1]), Number(match[2])];
  return major < 4 && (major > 2 || (major === 2 && minor >= 1));
}
`,lines:7,attacks:5,random:0,projectTests:{passed:!0,count:7,failed:0},sandbox:"no network, no file writes, no child processes",mismatch:{first:'"3.0.0-beta.1"',input:'"3.0.0-"',original:"false",replacement:"true",foundBy:"attack",after:5}},{round:2,source:`const RELEASE = /^v?(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:\\+[0-9a-z-]+(?:\\.[0-9a-z-]+)*)?$/i;

/** True when \`version\` satisfies ">=2.1.0 <4.0.0". Pre-releases never do, because the range names none. */
export default function canRead(version: string): boolean {
  if (version.length > 256) return false;
  const match = RELEASE.exec(version.trim());
  if (!match) return false;
  const [major, minor, patch] = match.slice(1, 4).map(Number);
  if (Math.max(major, minor, patch) > Number.MAX_SAFE_INTEGER) return false;
  return major === 3 || (major === 2 && minor >= 1);
}
`,lines:11,attacks:13,random:0,projectTests:{passed:!0,count:7,failed:0},sandbox:"no network, no file writes, no child processes",mismatch:{first:'"V3.0.0"',input:'"V3.0.0"',original:"false",replacement:"true",foundBy:"attack",after:13}},{round:3,source:`const RELEASE = /^v?(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:\\+[0-9A-Za-z-]+(?:\\.[0-9A-Za-z-]+)*)?$/;

/** True when \`version\` satisfies ">=2.1.0 <4.0.0". Pre-releases never do, because the range names none. */
export default function canRead(version: string): boolean {
  if (version.length > 256) return false;
  const match = RELEASE.exec(version.trim());
  if (!match) return false;
  const [major, minor, patch] = match.slice(1, 4).map(Number);
  if (Math.max(major, minor, patch) > Number.MAX_SAFE_INTEGER) return false;
  return major === 3 || (major === 2 && minor >= 1);
}
`,lines:11,attacks:29,random:1e5,projectTests:{passed:!0,count:7,failed:0},sandbox:"no network, no file writes, no child processes",mismatch:null}]},{package:"micromatch",slice:"micromatch(paths, ['invoices/**/*.json', '!**/draft-*'])",accepted:!0,why:null,rounds:[{round:1,source:`/** Keep invoices/**\\/*.json, drop anything named draft-*. */
export default function sentInvoices(paths: string[]): string[] {
  return paths.filter((path) => {
    const name = path.split('/').pop()!;
    return path.startsWith('invoices/') && path.endsWith('.json') && !name.startsWith('draft-');
  });
}
`,lines:7,attacks:3,random:0,projectTests:{passed:!0,count:7,failed:0},sandbox:"no network, no file writes, no child processes",mismatch:{first:'["invoices/.hidden.json"]',input:'["invoices/.json"]',original:"[]",replacement:'["invoices/.json"]',foundBy:"attack",after:3}},{round:2,source:`/** Keep invoices/**\\/*.json, drop anything named draft-*. Hidden files and folders never match a wildcard. */
export default function sentInvoices(paths: string[]): string[] {
  const keep = paths.filter((path) => {
    const parts = path.split('/');
    const name = parts[parts.length - 1];
    return parts.length > 1 && parts[0] === 'invoices' && !parts.slice(1).some((part) => part.startsWith('.'))
      && name.endsWith('.json') && !name.startsWith('draft-');
  });
  return [...new Set(keep)];
}
`,lines:10,attacks:15,random:0,projectTests:{passed:!0,count:7,failed:0},sandbox:"no network, no file writes, no child processes",mismatch:{first:'["invoices/a\\nb.json"]',input:'["invoices/\\n.json"]',original:"[]",replacement:'["invoices/\\n.json"]',foundBy:"attack",after:15}},{round:3,source:`const SENT = /^invoices\\/(?:(?!\\.)[^/\\n\\r\\u2028\\u2029]*\\/)*(?!\\.)(?=.)[^/]*\\.json$/;
const DRAFT = /(?:^|\\/)draft-[^/]*$/;

export default function sentInvoices(paths: string[]): string[] {
  return [...new Set(paths.filter((path) => SENT.test(path) && !DRAFT.test(path)))];
}
`,lines:6,attacks:15,random:0,projectTests:{passed:!0,count:7,failed:0},sandbox:"no network, no file writes, no child processes",mismatch:{first:'["invoices/a\\nb.json"]',input:'["invoices/a\\n.json"]',original:"[]",replacement:'["invoices/a\\n.json"]',foundBy:"attack",after:15}},{round:4,source:`/**
 * Keep invoices/**\\/*.json, drop anything named draft-*.
 * Hidden files and folders never match a wildcard, and neither does a path that contains a line break.
 */
const SENT = /^invoices\\/(?:(?!\\.)[^/\\n\\r\\u2028\\u2029]*\\/)*(?!\\.)[^/\\n\\r\\u2028\\u2029]*\\.json$/;
const DRAFT = /(?:^|\\/)draft-[^/]*$/;

export default function sentInvoices(paths: string[]): string[] {
  return [...new Set(paths.filter((path) => SENT.test(path) && !DRAFT.test(path)))];
}
`,lines:10,attacks:21,random:1e5,projectTests:{passed:!0,count:7,failed:0},sandbox:"no network, no file writes, no child processes",mismatch:null}]},{package:"slugify",slice:"slugify(text, { lower: true, strict: true })",accepted:!1,why:"It carries a table of several hundred symbols and alphabets. Matching it would mean copying the package, not replacing it.",rounds:[{round:1,source:`/** Lower-case, strict slug. */
export default function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\\u0300-\\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\\s-]/g, '')
    .trim()
    .replace(/[\\s-]+/g, '-');
}
`,lines:11,attacks:4,random:0,projectTests:{passed:!0,count:7,failed:0},sandbox:"no network, no file writes, no child processes",mismatch:{first:'"Stra\xDFe"',input:'"\xDF"',original:'"ss"',replacement:'""',foundBy:"attack",after:4}},{round:2,source:`const LETTERS: Record<string, string> = { \xDF: 'ss', \xF8: 'o', \u0111: 'd', \u0142: 'l', \xE6: 'ae', \u0153: 'oe', '&': 'and', '%': 'percent', '$': 'dollar', '\xA3': 'pound', '\u20AC': 'euro' };

/** Lower-case, strict slug. */
export default function slugify(text: string): string {
  return [...text.normalize('NFC')]
    .map((c) => LETTERS[c.toLowerCase()] ?? c.normalize('NFD').replace(/[\\u0300-\\u036f]/g, ''))
    .join('').replace(/[^A-Za-z0-9\\s]/g, '').trim().replace(/\\s+/g, '-').toLowerCase();
}
`,lines:8,attacks:11,random:0,projectTests:{passed:!0,count:7,failed:0},sandbox:"no network, no file writes, no child processes",mismatch:{first:'"a--b"',input:'"a-b"',original:'"a-b"',replacement:'"ab"',foundBy:"attack",after:11}}]},{package:"wrap-ansi",slice:"wrapAnsi(text, 48)",accepted:!1,why:"It measures how wide every character looks on screen. Matching it would mean rebuilding Unicode width tables.",rounds:[{round:1,source:`/** Wrap text at 48 columns, on word boundaries. */
export default function wrap(text: string): string {
  return text.split('\\n').map((line) => {
    const rows: string[] = [''];
    for (const word of line.split(' ')) {
      const row = rows[rows.length - 1];
      if (row === '') rows[rows.length - 1] = word;
      else if (row.length + 1 + word.length <= 48) rows[rows.length - 1] = \`\${row} \${word}\`;
      else rows.push(word);
    }
    return rows.join('\\n');
  }).join('\\n');
}
`,lines:13,attacks:3,random:0,projectTests:{passed:!0,count:7,failed:0},sandbox:"no network, no file writes, no child processes",mismatch:{first:'"trailing   "',input:'"g "',original:'"g"',replacement:'"g "',foundBy:"attack",after:3}},{round:2,source:`/** Wrap text at 48 columns, on word boundaries, trimming each row. */
export default function wrap(text: string): string {
  return text.normalize().replace(/\\r\\n/g, '\\n').split('\\n').map((line) => {
    if (line.trim() === '') return '';
    const rows: string[] = [''];
    for (const word of line.split(' ')) {
      let row = (rows[rows.length - 1] = rows[rows.length - 1].trimStart());
      if (row.length >= 48) { rows.push(''); row = ''; }
      if (row.length > 0) row = rows[rows.length - 1] += ' ';
      if (row.length + word.length > 48 && row.length > 0 && word.length > 0) rows.push('');
      rows[rows.length - 1] += word;
    }
    return rows.map((r) => r.trimEnd()).join('\\n');
  }).join('\\n');
}
`,lines:15,attacks:11,random:0,projectTests:{passed:!0,count:7,failed:0},sandbox:"no network, no file writes, no child processes",mismatch:{first:'"\u682A\u5F0F\u4F1A\u793E \u682A\u5F0F\u4F1A\u793E \u682A\u5F0F\u4F1A\u793E \u682A\u5F0F\u4F1A\u793E \u682A\u5F0F\u4F1A\u793E \u682A\u5F0F\u4F1A\u793E \u682A\u5F0F\u4F1A\u793E \u682A\u5F0F\u4F1A\u793E "',input:'"\u682A\u5F0F\u4F1A\u793E \u682A\u5F0F\u4F1A\u793E \u682A\u5F0F\u4F1A\u793E \u682A\u5F0F\u4F1A\u793E \u682A\u5F0F\u4F1A\u793E \u682A\u5F0F"',original:'"\u682A\u5F0F\u4F1A\u793E \u682A\u5F0F\u4F1A\u793E \u682A\u5F0F\u4F1A\u793E \u682A\u5F0F\u4F1A\u793E \u682A\u5F0F\u4F1A\u793E\\n\u682A\u5F0F"',replacement:'"\u682A\u5F0F\u4F1A\u793E \u682A\u5F0F\u4F1A\u793E \u682A\u5F0F\u4F1A\u793E \u682A\u5F0F\u4F1A\u793E \u682A\u5F0F\u4F1A\u793E \u682A\u5F0F"',foundBy:"attack",after:11}}]}]};var v={left:"#2A3BB0",right:"#1D2A8C",roof:"#6E84FF",roofIn:"#4B61E6",parapet:"#8A9CFF",lobbyL:"#22329C",lobbyR:"#17237A",frame:"#131C63",off:"#141E6B",slat:"#1F2C8E",figure:"#1A2369",red:"#FF5436",paper:"#F4F5FC",lit:["#FFD35C","#FFC640","#FFDE85","#FFCF50"],screen:"#CFE0FF"},T=40,C=46,M=62,F=.86,W=.43,O=(n,e,t)=>n+(e-n)*t,Z=n=>{let e=(n+1)*2654435761>>>0;return e^=e>>>15,e=Math.imul(e,2246822507)>>>0,(e^e>>>13)>>>0};function we(n){if(n<=0)return{l:2,r:1,floors:1};let e=Math.max(3,Math.min(22,Math.round(Math.sqrt(n*.72)))),t=Math.ceil(e*.58),a=Math.max(1,e-t);return{l:t,r:a,floors:Math.max(2,Math.ceil(n/(t+a)))}}var V=class{constructor(e,{calm:t=!1,onHover:a,scale:o=0}={}){this.fixed=o,this.walkers=[],this.canvas=e,this.ctx=e.getContext("2d"),this.calm=t,this.onHover=a,this.units=[],this.name="",this.l=2,this.r=1,this.floors=1,this.shown={floors:1,scale:0,x:0,y:0},this.pointer=null,this.visible=!1,this.last=0,this.dirty=!0,new ResizeObserver(()=>this.resize()).observe(e),new IntersectionObserver(([s])=>{this.visible=s.isIntersecting,this.visible&&this.loop()}).observe(e),a&&(e.addEventListener("pointermove",s=>{let r=e.getBoundingClientRect();this.pointer={x:s.clientX-r.left,y:s.clientY-r.top},this.hover(s)}),e.addEventListener("pointerleave",()=>{this.pointer=null,a(null)})),this.resize()}resize(){let e=this.canvas.getBoundingClientRect();if(!e.width)return;let t=Math.min(devicePixelRatio||1,2);this.w=e.width,this.h=e.height,this.canvas.width=Math.round(e.width*t),this.canvas.height=Math.round(e.height*t),this.d=t,this.shown.scale=0,this.loop()}set(e,t,{instant:a=!1}={}){this.name=e,Object.assign(this,we(t.length));let o=performance.now(),s=this.cells(t.length);this.units=t.map((r,i)=>({packages:r,seed:Z(i*7+t.length),cell:s[i],at:{...s[i]},on:a||this.calm?1:0,born:o+(a?0:Z(i)%1e3*Math.min(1.6,.35+t.length/260)),gone:0})),(a||this.calm)&&(this.shown.floors=this.floors),this.loop()}grow(e,t){this.name=e;let a=we(t.length),o=performance.now();Object.assign(this,a);let s=this.cells(t.length);t.forEach((r,i)=>{let l=this.units[i];l?(l.packages=r,l.cell=s[i]):this.units.push({packages:r,seed:Z(i*7),cell:s[i],at:{...s[i]},on:0,born:o+i%12*18,gone:0})}),this.loop()}cells(e){let t=this.l+this.r,a=Array.from({length:e},(s,r)=>r).sort((s,r)=>Z(s*13+5)-Z(r*13+5)),o=[];return a.forEach((s,r)=>o[s]={f:Math.floor(r/t),c:r%t}),o}async evict(e){let t=this.units.filter(r=>e(r.packages)),a=performance.now(),o=this.calm?0:70;t.forEach((r,i)=>r.gone=a+i*o),this.calm||(this.walkers=t.map((r,i)=>({seed:r.seed,born:a+500+i*600}))),this.loop(),await new Promise(r=>setTimeout(r,t.length*o+(this.calm?0:900))),this.units=this.units.filter(r=>!t.includes(r));let s=this.l+this.r;this.units.sort((r,i)=>r.cell.f-i.cell.f||r.cell.c-i.cell.c).forEach((r,i)=>r.cell={f:Math.floor(i/s),c:i%s}),this.floors=Math.max(1,Math.ceil(this.units.length/s)),this.loop()}width(e){return((this.l+this.r)*T*F+28)*e}height(e){return((this.l+this.r)*T*W+this.floors*C+M+44)*e}fit(){if(this.fixed)return{scale:this.fixed,x:this.l*T*F*this.fixed+14*this.fixed+(this.w-this.width(this.fixed))/2,y:this.h-26*this.fixed};let e=(this.l+this.r)*T*F,t=Math.max(this.l,this.r)*T*W,a=this.shown.floors*C+M,o=(this.l+this.r)*T*W,s=92,r=a+o+s,i=this.w*.05,l=Math.min((this.w-i*2)/(e+60),this.h*.94/(r+46),2.4);return{scale:l,x:this.w/2+(this.l-this.r)*T*F*l/2,y:this.h*.97-34*l,up:t}}loop(){!this.raf&&this.visible!==!1&&(this.raf=requestAnimationFrame(e=>{this.raf=0,this.frame(e)}))}frame(e){let t=this.shown,a=Math.min(50,e-this.last||16);this.last=e;let o=this.calm?1:1-Math.exp(-a/170);t.floors=O(t.floors,this.floors,o);let s=this.fit();t.scale||Object.assign(t,{scale:s.scale,x:s.x,y:s.y}),t.scale=O(t.scale,s.scale,o),t.x=O(t.x,s.x,o),t.y=O(t.y,s.y,o);let r=Math.abs(t.floors-this.floors)>.003||Math.abs(t.scale-s.scale)>5e-4||Math.abs(t.x-s.x)>.2;for(let i of this.units){let l=i.gone?e>i.gone?0:1:e>i.born?1:0;i.on=this.calm?l:O(i.on,l,1-Math.exp(-a/90)),i.at.f=O(i.at.f,i.cell.f,o),i.at.c=O(i.at.c,i.cell.c,o),(Math.abs(i.on-l)>.01||!i.gone&&e<i.born||i.gone&&e<i.gone||Math.abs(i.at.f-i.cell.f)>.005)&&(r=!0)}this.walkers=this.walkers.filter(i=>e-i.born<9e3),this.walkers.length&&(r=!0),this.draw(e),this.visible&&(r||this.pointer&&!this.calm)&&this.loop()}face(e){let{scale:t,x:a,y:o}=this.shown,s=this.d,r=this.shown.floors*C+M;return e==="l"?[F*t*s,W*t*s,0,t*s,(a-this.l*T*F*t)*s,(o-this.l*T*W*t-r*t)*s]:[F*t*s,-W*t*s,0,t*s,a*s,(o-r*t)*s]}draw(e){let t=this.ctx,{scale:a,x:o,y:s,floors:r}=this.shown,i=this.d,l=r*C+M;t.setTransform(1,0,0,1,0,0),t.clearRect(0,0,this.canvas.width,this.canvas.height);let h=this.l*T,u=this.r*T,d=(m,b,k)=>[(o+(b-m)*F*a)*i,(s-(m+b)*W*a-k*a)*i],w=(m,...b)=>{t.beginPath(),b.forEach((k,y)=>y?t.lineTo(...k):t.moveTo(...k)),t.closePath(),t.fillStyle=m,t.fill()};t.setTransform(1,0,0,1,0,0),w("rgba(19,28,99,.22)",d(-26,-26,0),d(h+26,-26,0),d(h+26,u+26,0),d(-26,u+26,0)),w("rgba(19,28,99,.26)",d(0,0,0),d(-40,70,0),d(-40,u+70,0),d(0,u,0)),w(v.roof,d(0,0,l),d(h,0,l),d(h,u,l),d(0,u,l)),w(v.roofIn,d(6,6,l),d(h-6,6,l),d(h-6,u-6,l),d(6,u-6,l)),this.roofThings(w,d,h,u,l,t);for(let m of["l","r"]){let b=this.face(m),k=m==="l"?h:u,y=m==="l"?0:this.l;t.setTransform(...b),t.fillStyle=m==="l"?v.left:v.right,t.fillRect(0,0,k+.6,l),t.fillStyle=m==="l"?v.parapet:v.roofIn,t.fillRect(0,-5,k,5),t.fillStyle=m==="l"?v.lobbyL:v.lobbyR,t.fillRect(0,l-M,k,M),t.fillStyle="rgba(255,255,255,.07)";for(let f=1;f<r;f++)t.fillRect(0,f*C-.6+r%1*0,k,1.2);this.lobby(t,m,k,l),t.save(),t.beginPath(),t.rect(0,0,k,l),t.clip();let g=m==="l"?this.l:this.r;for(let f=0;f<Math.ceil(r-.02);f++)for(let S=0;S<g;S++)this.blank(t,S*T,l-M-(f+1)*C);for(let f of this.units){let S=f.at.c-y;S<-.5||S>=g-.5||this.window(t,f,S*T,l-M-(f.at.f+1)*C,b,e)}t.restore()}t.setTransform(1,0,0,1,0,0);for(let m of[...this.walkers].reverse())this.walk(t,d,m,e)}walk(e,t,a,o){let s=(o-a.born)/1e3;if(s<0)return;let r=this.r*T,i=Math.min(s*34,24),l=Math.max(0,s-.7)*34,h=Math.max(21,r/2)+l,u=r+150;if(h>u)return;let d=this.shown.scale*this.d,[w,m]=t(-i,h,0),b=Math.sin(s*9+a.seed),k=d*(.95+a.seed%5*.04);e.save(),e.globalAlpha=Math.min(1,s*5,(u-h)/50),e.translate(w,m-Math.abs(b)*1.6*d),e.scale(k,k),e.fillStyle="rgba(19,28,99,.25)",e.beginPath(),e.ellipse(0,1+Math.abs(b)*1.6,9,3.4,0,0,7),e.fill(),e.strokeStyle=v.frame,e.lineWidth=3.4,e.lineCap="round",e.beginPath(),e.moveTo(-1.5,-11),e.lineTo(-1.5+b*4,0),e.moveTo(1.5,-11),e.lineTo(1.5-b*4,0),e.stroke(),e.fillStyle=[v.figure,"#3C50CF","#FFC640",v.red][a.seed%4],e.beginPath(),e.roundRect(-5.6,-27,11.2,18,[5.5,5.5,2,2]),e.fill(),e.fillStyle=v.frame,e.beginPath(),e.arc(1,-32,4.6,0,7),e.fill(),e.fillStyle=a.seed%4===3?"#FFC640":v.red,e.fillRect(5,-13+b,11,8.5),e.strokeStyle=v.frame,e.lineWidth=1.3,e.strokeRect(8.4,-15.4+b,4.2,2.6),e.restore()}roofThings(e,t,a,o,s,r){let i=(y,g,f,S,j,$,X,E)=>{e($,t(y,g,s+j),t(y+f,g,s+j),t(y+f,g+S,s+j),t(y,g+S,s+j)),e(X,t(y,g,s),t(y+f,g,s),t(y+f,g,s+j),t(y,g,s+j)),e(E,t(y,g,s),t(y,g+S,s),t(y,g+S,s+j),t(y,g,s+j))},l=["#8A9CFF","#3C50CF","#2A3BB0"];if(this.name)o>60&&i(a-34,o-34,26,26,22,...l);else{let y=Math.round(a*o/26e3)+1;for(let g=y;g-- >0;){let f=Z(g*31+a),S=24+(g+.2+f%60/100)/y*(a-110),j=20+(f>>>9)%100/100*(o-90),$=g===1;S>14&&j>14&&i(S,j,$?34:40+f%26,$?34:30+(f>>>5)%24,26+f%34,...$?["#FF8069","#FF5436","#C93A20"]:l)}}let h=this.name;if(!h)return;let u=this.d,{scale:d}=this.shown,w=Math.max(18,Math.min(74,a*1.4/Math.max(4,h.length*.62))),m=t(a-6,8,s+15);r.strokeStyle="#131C63",r.lineWidth=2.2*d*u,r.beginPath();for(let y=0;y<=3;y++){let g=10+(a-26)*y/3;r.moveTo(...t(g,8,s)),r.lineTo(...t(g,8,s+18))}r.stroke(),r.setTransform(F*d*u,W*d*u,0,d*u,m[0],m[1]),r.font=`800 ${w}px "Anybody"`;try{r.fontStretch="semi-expanded"}catch{}let b=r.measureText(h).width,k=Math.min(1,(a-10)/b);r.scale(k,1),r.fillStyle="#131C63",r.fillText(h,2,2.4),r.fillStyle=v.paper,r.fillText(h,0,0),r.setTransform(1,0,0,1,0,0)}lobby(e,t,a,o){let s=o-M;if(t==="r"){let i=Math.max(6,a/2-15);e.fillStyle=v.red,e.beginPath(),e.moveTo(i-7,s+13),e.lineTo(i+30+7,s+13),e.lineTo(i+30+7,s+20),e.lineTo(i-7,s+20),e.fill(),e.fillStyle="#FFD35C",e.fillRect(i,s+22,30,M-22),e.fillStyle="#131C63",e.fillRect(i+30/2-.8,s+22,1.6,M-22),e.fillRect(i+30/2-5,s+42,2,7),e.fillRect(i+30/2+3,s+42,2,7)}else for(let r=0;r<this.l;r++)e.fillStyle="#17237A",e.fillRect(r*T+6,s+16,T-12,26),e.fillStyle="rgba(255,211,92,.16)",e.fillRect(r*T+6,s+16,T-12,26)}blank(e,t,a){e.fillStyle=v.off,e.fillRect(t+7,a+8,26,31),e.fillStyle=v.slat;for(let o=0;o<6;o++)e.fillRect(t+8,a+10+o*5,24,1.6)}window(e,t,a,o,s,r){let i=a+7,l=o+8,h=26,u=31,d=t.seed,w=t.on;if(e.fillStyle=v.frame,e.fillRect(i-1.4,l-1.4,h+2.8,u+2.8),w<.02&&!t.gone)return this.blank(e,a,o);e.save(),e.beginPath(),e.rect(i,l,h,u),e.clip(),e.fillStyle=v.lit[d%4],e.fillRect(i,l,h,u);let m=(d>>>3)%7,b=d>>>6&1?1:-1,k=0,y=0;if(this.pointer){let E=(s[0]*(i+h/2)+s[4])/this.d,B=(s[1]*(i+h/2)+s[3]*(l+12)+s[5])/this.d,te=this.pointer.x-E,ge=this.pointer.y-B,ye=Math.max(0,1-Math.hypot(te,ge)/420);k=Math.max(-1,Math.min(1,te/160))*(.4+ye)*2.6,y=Math.max(-1,Math.min(1,ge/200))*ye*1.6}if(m===1&&(e.fillStyle="rgba(255,255,255,.55)",e.beginPath(),e.moveTo(i+(b>0?5:21),l),e.lineTo(i+(b>0?0:16),l+9),e.lineTo(i+(b>0?10:26),l+9),e.fill()),m===5){e.fillStyle="#2F7A5B";let E=i+(b>0?21:5);for(let[B,te]of[[-3,18],[0,15],[3,18]])e.beginPath(),e.ellipse(E+B,l+te+3,2,5,B*.14,0,7),e.fill();e.fillStyle=v.red,e.fillRect(E-3,l+26,6,6)}let g=i+h/2+b*[0,3,-4,1,0,-4,3][m],f=.92+(d>>>8)%5*.05,S=l+15+(d>>>11)%4-(m===3?-2:0);e.fillStyle=v.figure,e.beginPath(),e.roundRect(g-8.4*f,S+6.4*f,16.8*f,24,[7*f,7*f,0,0]),e.fill();let j=g+k,$=S+y;e.beginPath(),e.arc(j,$,5.2*f,0,7),e.fill();let X=(d>>>14)%5;if(X===1&&(e.beginPath(),e.roundRect(j-6*f,$-4*f,12*f,12*f,5),e.fill()),X===2&&(e.beginPath(),e.arc(j+1.5,$-5.6*f,2.7*f,0,7),e.fill()),X===3&&(e.fillRect(j-6*f,$-3.4*f,12*f,2),e.beginPath(),e.arc(j,$-2.4*f,5.4*f,Math.PI,0),e.fill()),X===4&&(e.beginPath(),e.arc(j,$-1.4,6.3*f,Math.PI*.95,Math.PI*.05),e.fill()),m===3&&(e.fillStyle="#131C63",e.fillRect(g-8,l+22,16,10),e.fillStyle=v.screen,e.fillRect(g-6.6,l+23.4,13.2,7)),m===2){e.fillStyle="rgba(255,84,54,.85)",e.fillRect(b>0?i+18:i,l,8,u),e.fillStyle="rgba(19,28,99,.18)";for(let E=0;E<3;E++)e.fillRect((b>0?i+18:i)+1.4+E*2.7,l,.9,u)}if(m===4){e.fillStyle="rgba(19,28,99,.32)";for(let E=0;E<5;E++)e.fillRect(i,l+E*3,h,1.1)}if(w<.99){let E=u*(1-w);e.fillStyle=v.off,e.fillRect(i,l,h,E),e.fillStyle=v.slat;for(let B=E-3;B>0;B-=5)e.fillRect(i+1,l+B,h-2,1.6)}e.restore(),t.gone&&r>t.gone?(e.save(),e.translate(i+h/2,l+15),e.rotate(-.08+(d>>>5)%9*.02),e.fillStyle=v.red,e.fillRect(-7,-8,14,16),e.fillStyle="#fff",e.fillRect(-4.5,-5,9,1.8),e.fillRect(-4.5,-1.6,9,1.2),e.fillRect(-4.5,1.2,6,1.2),e.restore()):this.hot===t&&(e.strokeStyle="#fff",e.lineWidth=2,e.strokeRect(i-2,l-2,h+4,u+4))}hover(e){let t=this.shown.floors*C+M,a=this.pointer.x*this.d,o=this.pointer.y*this.d,s=null;for(let r of["l","r"]){let[i,l,,h,u,d]=this.face(r),w=(a-u)/i,m=(o-d-l*w)/h,b=r==="l"?this.l:this.r;if(w<0||w>b*T)continue;let k=Math.floor(w/T)+(r==="l"?0:this.l),y=Math.floor((t-M-m)/C);if(s=this.units.find(g=>g.cell.c===k&&g.cell.f===y&&!g.gone)??null,s)break}s!==this.hot&&(this.hot=s),this.onHover(s,e),this.loop()}};var ze=/^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z-.]+))?(?:\+[0-9A-Za-z-.]+)?$/,be=n=>{let e=ze.exec(n.trim());return e&&{n:[+e[1],+e[2],+e[3]],pre:e[4]?e[4].split("."):null}};function ve(n,e){for(let t=0;t<3;t++)if(n.n[t]!==e.n[t])return n.n[t]-e.n[t];if(!n.pre||!e.pre)return(n.pre?-1:0)-(e.pre?-1:0);for(let t=0;t<Math.max(n.pre.length,e.pre.length);t++){let a=n.pre[t],o=e.pre[t];if(a===void 0||o===void 0)return a===void 0?-1:1;if(a===o)continue;let s=/^\d+$/.test(a),r=/^\d+$/.test(o);return s&&r?+a-+o:s?-1:r?1:a<o?-1:1}return 0}var L=(n,e=null)=>({n,pre:e}),ne=["0"];function Be(n){let e=/^(\^|~>?|>=|<=|>|<|=)?\s*v?(?:(\d+|[xX*])(?:\.(\d+|[xX*]))?(?:\.(\d+|[xX*]))?)?(?:-([0-9A-Za-z-.]+))?(?:\+[0-9A-Za-z-.]+)?$/.exec(n);if(!e)return null;let t=e[1]??"",a=[e[2],e[3],e[4]].map(u=>u===void 0||/[xX*]/.test(u)?null:+u),o=a.indexOf(null)===-1?3:a.indexOf(null),s=a.map((u,d)=>d<o?u:0),r=o===3&&e[5]?e[5].split("."):null;if(o===0)return t==="<"||t===">"?[["<",L([0,0,0],ne)]]:[[">=",L([0,0,0])]];let i=u=>s.map((d,w)=>w<u?d:w===u?d+1:0),l=u=>["<",L(i(u),ne)],h=[">=",L(s,r)];return t==="^"?[h,l(s[0]||o===1?0:s[1]||o===2?1:2)]:t[0]==="~"?[h,l(o===1?0:1)]:o===3?t===""||t==="="?[["=",L(s,r)]]:[[t,L(s,r)]]:t===""||t==="="?[h,l(o-1)]:t===">"?[[">=",L(i(o-1))]]:t==="<="?[l(o-1)]:t==="<"?[["<",L(s,ne)]]:[h]}var We={">=":n=>n>=0,"<=":n=>n<=0,">":n=>n>0,"<":n=>n<0,"=":n=>n===0};function le(n,e){let t=be(n);if(!t)return!1;let a=e.split("||").map(s=>(s=s.trim().replace(/^(\S+)\s+-\s+(\S+)$/,">=$1 <=$2").replace(/(\^|~>?|>=|<=|>|<|=)\s+/g,"$1"),(s||"*").split(/\s+/).map(Be)));if(a.some(s=>s.includes(null)))return!1;a=a.map(s=>s.flat());let o=a.find(s=>s.every(([r,i])=>r===">="&&!i.pre&&i.n.every(l=>l===0)));return(o?[o]:a).some(s=>s.every(([r,i])=>We[r](ve(t,i)))&&(!t.pre||s.some(([,r])=>r.pre&&r.pre!==ne&&r.n.every((i,l)=>i===t.n[l]))))}function ke(n,e){let t=null;for(let a of n)if(le(a,e)){let o=be(a);(!t||ve(o,t.v)>0)&&(t={s:a,v:o})}return t?.s??null}var Le="https://registry.npmjs.org/",Ie=n=>n.replace("/","%2f"),He=async n=>{let e=await fetch(n);if(e.status===404)return null;if(!e.ok)throw new Error(`The npm registry answered ${e.status}. Wait a moment, then try again.`);return e.json()},xe=n=>He(`${Le}${Ie(n)}`),Te=n=>(n?.maintainers??[]).map(e=>e.name);function Se(){let n=new Map;return{add(e,t){for(let a of t)n.has(a)?n.get(a).push(e):n.set(a,[e])},list:()=>[...n.values()]}}async function Oe(n,e){await Promise.all(Array.from({length:n},async()=>{for(let t=e();t;t=e())await t()}))}async function je(n,{limit:e=400,onProgress:t,signal:a}){let o=new Set,s=[[n,"latest"]],r=Se(),i=0,l=!1,h=async([u,d])=>{let w=await xe(u);if(!w){u===n&&(l=!0);return}let m=w["dist-tags"]?.latest,b=w["dist-tags"]?.[d]??(le(m,d)?m:ke(Object.keys(w.versions),d))??m;r.add(u,Te(w));for(let[k,y]of Object.entries(w.versions[b]?.dependencies??{}))!o.has(k)&&o.size<e&&(o.add(k),s.push([k,y]));t({packages:o.size-s.length-i+1,people:r.list()})};if(o.add(n),await Promise.all(Array.from({length:10},async()=>{for(;!a.aborted;){let u=s.shift();if(!u){if(!i)return;await new Promise(d=>setTimeout(d,25));continue}i++;try{await h(u)}finally{i--}}})),l)throw new Error(`npm has no public package called "${n}". Check the spelling.`);return{packages:o.size,people:r.list(),capped:o.size>=e}}async function Ee(n,{limit:e=1500,onProgress:t,signal:a}){let o;try{o=JSON.parse(n)}catch{throw new Error("That is not valid JSON. Paste the whole package-lock.json file.")}if(!o.packages)throw new Error("This needs a package-lock.json made by npm 7 or later.");let s=[...new Set(Object.entries(o.packages).filter(([h,u])=>h.includes("node_modules/")&&!u.dev&&!u.link).map(([h,u])=>u.name??h.split("node_modules/").pop()))];if(!s.length)throw new Error("No production packages found in that file.");let r=s.slice(0,e),i=Se(),l=0;return await Oe(16,()=>{let h=!a.aborted&&r.pop();return h&&(async()=>{i.add(h,Te(await xe(h))),l++,t({packages:l,people:i.list()})})}),{name:o.name??"your app",packages:Math.min(s.length,e),people:i.list(),capped:s.length>e}}var p=n=>document.getElementById(n),A=n=>n.toLocaleString("en"),Y=matchMedia("(prefers-reduced-motion: reduce)").matches,c=(n,e={},...t)=>{let a=document.createElement(n);for(let[o,s]of Object.entries(e))o in a?a[o]=s:a.setAttribute(o,s);return a.append(...t),a},_e=n=>new Intl.ListFormat("en",{type:"conjunction"}).format(n),ie=(n,e)=>`${A(n)} ${e}${n===1?"":"s"}`,G=document.querySelector(".hero"),D=p("count"),se=p("tip"),z=new V(p("block"),{calm:Y,onHover(n,e){if(se.hidden=!n,!n)return;let t=n.packages,a=t.length-6;se.replaceChildren(c("b",{},`This person can publish ${ie(t.length,"package")}`),c("span",{},t.slice(0,6).join(", ")+(a>0?` and ${a} more`:"")));let o=G.getBoundingClientRect();se.style.left=`${Math.max(140,Math.min(o.width-145,e.clientX-o.left))}px`,se.style.top=`${Math.max(150,e.clientY-o.top)}px`}}),I=0,Me=0,ce=0;function ae(n,e){if(D.querySelector(".who").textContent=e,D.style.setProperty("--size",e.length>11?`clamp(48px, ${Math.max(4.6,90/e.length)}vw, 120px)`:""),D.style.setProperty("--size-s",e.length>11?`${Math.max(11,215/e.length)}vw`:""),e.length<=11&&(D.style.removeProperty("--size"),D.style.removeProperty("--size-s")),D.childNodes[1].textContent=n===1?" stranger ":" strangers ",D.style.setProperty("--w",`${Math.round(50+24*Math.max(0,1-n/32))}%`),ce=n,Y){I=n,D.querySelector(".n").textContent=A(n);return}cancelAnimationFrame(Me);let t=()=>{let a=ce-I;I+=Math.abs(a)<.6?a:a*.085,D.querySelector(".n").textContent=A(Math.round(I)),I!==ce&&(Me=requestAnimationFrame(t))};t()}var K=(...n)=>p("lede").replaceChildren(...n.map(e=>c("p",{},e))),{before:P,after:de,evicted:Re}=x,$e=new Set(de.people.flat()),Ne=x.cases.filter(n=>n.accepted),Ye=Ne.reduce((n,e)=>n+e.rounds.at(-1).lines,0),Xe=Ne.reduce((n,e)=>n+e.rounds.at(-1).random,0),H=null;function pe(n){H?.abort(),G.classList.remove("calm"),z.walkers=[],z.set(P.app,P.people,{instant:n}),I||(I=n?P.strangers:0),ae(P.strangers,"this app"),K(`This invoice app installs ${P.direct.length} npm packages, and they bring ${P.packages-P.direct.length} more. Any of the ${P.strangers} people who publish them can put new code in your next update.`,"Evict\u2019s AI agents replace the packages an app barely uses. Then plain code tries to prove them wrong."),p("evict").hidden=!1,p("evict").disabled=!1,p("evict").textContent=`Evict ${Re.length} packages`,p("again").hidden=!0}p("evict").onclick=async()=>{p("evict").disabled=!0,G.classList.add("calm");let n=z.evict(e=>e.every(t=>!$e.has(t)));if(ae(de.strangers,"this app"),K(`${_e(Re)} are gone. In their place are ${Ye} lines you can read, which gave the same answers as the originals on ${A(Xe)} random inputs.`,`The app\u2019s ${x.afterTests.count} tests still pass, with ${de.packages} packages instead of ${P.packages}.`),await n,!H){p("evict").hidden=!0,p("again").hidden=!1;for(let e of z.units)e.packages=e.packages.filter(t=>$e.has(t))}};p("again").onclick=()=>{p("again").textContent="Start again",H=null,pe(Y)};document.fonts.load("900 40px Anybody").finally(()=>pe(Y));async function Ce(n,e){H?.abort();let t=H=new AbortController,a=document.querySelector(".field button");G.classList.remove("calm"),z.walkers=[],p("evict").hidden=!0,p("again").hidden=!1,p("again").textContent="Back to the sample app",a.textContent="Counting",z.units=[],z.set(n,[]),I=0;let o=0;K(`Asking npm who can publish ${n} and everything it installs.`);let s=({people:r})=>{let i=performance.now();t.signal.aborted||i-o<140||(o=i,z.grow(n,r),ae(r.length,n))};try{let r=await e({onProgress:s,signal:t.signal});if(t.signal.aborted)return;let i=r.name??n,l=Math.max(0,...r.people.map(h=>h.length));z.grow(i,r.people),ae(r.people.length,i),K(`${r.capped?`These are only the first ${A(r.packages)} packages, so the real number is higher.`:r.packages===1?"It is a single package that installs nothing else.":`That is ${A(r.packages)} packages in all.`}${l>1?` The busiest person can publish ${A(l)} of them.`:""}`,"To see which ones your code could do without, run Evict on your project.")}catch(r){t.signal.aborted||(H=null,pe(Y),K(r instanceof TypeError?"The npm registry could not be reached. Check your connection, then try again.":r.message))}finally{(H===t||!H)&&(a.textContent="Count")}}p("scan").onsubmit=n=>{n.preventDefault();let e=p("pkg").value.trim()||"express";if(!/^(@[\w.~-]+\/)?[\w.~-]+$/.test(e))return K("That is not a package name. Try one like express or @babel/core.");p("pkg").value=e,Ce(e,t=>je(e,t))};var Fe=async n=>{if(n){let e=await n.text();Ce("your app",t=>Ee(e,t))}};p("lock").onchange=n=>{Fe(n.target.files[0]),n.target.value=""};G.addEventListener("dragover",n=>n.preventDefault());G.addEventListener("drop",n=>{n.preventDefault(),Fe(n.dataTransfer.files[0])});{let n=p("skyline"),e=innerWidth<900,t=e?.24:Math.min(.36,innerWidth/4e3);for(let a of e?x.real.apps.toReversed():x.real.apps){let o=c("canvas",{"aria-hidden":"true"}),s=c("figure",{},o,c("figcaption",{},c("strong",{},A(a.strangers)),a.name,c("small",{},`${A(a.packages)} packages`)));n.append(s);let r=new V(o,{calm:Y,scale:t});if(r.set("",Array.from({length:a.strangers},()=>[]),{instant:!0}),o.style.width=`${r.width(t)}px`,o.style.height=`${r.height(t)}px`,o.style.maxWidth="none",!Y){for(let i of r.units)i.on=0;new IntersectionObserver(([i],l)=>{if(!i.isIntersecting)return;l.disconnect();let h=performance.now();for(let u of r.units)u.born=h+u.seed%1e3*2.2;r.loop()},{threshold:.3}).observe(o);for(let i of r.units)i.born=1/0}}p("scanned").textContent=`Counted by Evict from each project\u2019s public package-lock.json on ${new Date(x.real.scanned).toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"})}. Development tools are left out.`}var _=p("case-tabs"),ue=p("case"),Ze=(n,e)=>{let t=e&&new Set(e.split(`
`).map(a=>a.trim()));return c("pre",{className:"src",tabIndex:0,ariaLabel:"Draft code"},c("code",{},...n.trimEnd().split(`
`).map(a=>c("span",{className:t&&a.trim()&&!t.has(a.trim())?"new":""},a))))};function oe(n,e=0){[..._.children].forEach((r,i)=>{let l=x.cases[i]===n;r.setAttribute("aria-selected",l),r.tabIndex=l?0:-1,l&&ue.setAttribute("aria-labelledby",r.id)});let t=n.rounds[e],a=t.mismatch,o=e===n.rounds.length-1,s=c("div",{},c("div",{className:"rounds",role:"group",ariaLabel:"Rounds"},...n.rounds.map((r,i)=>c("button",{type:"button",ariaPressed:String(i===e),onclick:()=>{oe(n,i),ue.querySelectorAll(".rounds button")[i].focus()}},`Round ${r.round}`))),c("div",{className:"facts"},c("p",{},`The app\u2019s own tests: ${t.projectTests.count} of ${t.projectTests.count+t.projectTests.failed} pass`)));a?s.append(c("p",{className:"stamp"},o&&!n.accepted?"Kept":"Rejected"),c("p",{className:"input"},a.input),c("dl",{className:"pair"},c("dt",{},"Original"),c("dd",{},a.original),c("dt",{},"This draft"),c("dd",{className:"bad"},a.replacement)),c("p",{className:"src-note"},o&&!n.accepted?n.why:`Found by ${a.foundBy==="attack"?"an attack Breaker wrote":"a random input"}, after ${ie(a.after,"check")}.`)):s.append(c("p",{className:"stamp"},"Accepted"),c("p",{className:"facts"},`Same answers on ${t.attacks} attacks and ${A(t.random)} random inputs. The package can go.`)),ue.replaceChildren(c("p",{className:"use"},"All this app uses: ",c("code",{},n.slice)),s,c("div",{},Ze(t.source,n.rounds[e-1]?.source),c("p",{className:"src-note"},e?"Marked lines changed in this round.":"Builder\u2019s first draft.")))}x.cases.forEach((n,e)=>_.append(c("button",{type:"button",role:"tab",id:`tab-${e}`,"aria-controls":"case",onclick:()=>oe(n)},n.package,c("small",{},n.accepted?`Replaced in ${ie(n.rounds.length,"round")}`:"Kept"))));_.onkeydown=n=>{let e={ArrowRight:1,ArrowLeft:-1}[n.key];if(!e)return;let t=[..._.children].indexOf(document.activeElement),a=(t+e+_.children.length)%_.children.length;oe(x.cases[a]),_.children[a].focus()};oe(x.cases[0]);var R=p("code"),he=p("paint"),qe=p("field"),J=qe.getContext("2d",{willReadFrequently:!0}),N=p("verdict"),ee=x.live[0],q=null,fe=null,Ke=n=>n.replace(/[&<>]/g,e=>({"&":"&amp;","<":"&lt;",">":"&gt;"})[e]);function re(){let n=new Set(ee.code.split(`
`));he.innerHTML=R.value.split(`
`).map(e=>{let t=Ke(e).replace(/(\/\*.*|^\s*\*.*|\/\/ .*)|('[^']*'|"[^"]*"|`[^`]*`)|\b(const|let|export|default|function|return|if|throw|new|for|of|typeof|undefined|true|false)\b/g,(a,o,s,r)=>`<span class="${o?"c":s?"s":"k"}">${a}</span>`);return e.trim()&&!n.has(e)?`<span class="x">${t}</span>`:t}).join(`
`)+`

`,he.scrollTop=R.scrollTop,he.scrollLeft=R.scrollLeft}function me(n,e=null){if(ee=n,fe=e,R.value=e?e.code:n.code,re(),[...p("live-tabs").children].forEach((t,a)=>t.ariaPressed=String(x.live[a]===n)),p("bugs").replaceChildren(...n.bugs.map(t=>c("button",{type:"button",ariaPressed:String(t===e),onclick:()=>me(n,t===e?null:t)},t.bug))),e){let t=n.code.split(`
`),a=e.code.split(`
`).findIndex((o,s)=>o!==t[s]);R.scrollTop=Math.max(0,a*23.5-160),re(),[...p("bugs").children][n.bugs.indexOf(e)].focus({preventScroll:!0})}U(),De(),N.replaceChildren(c("p",{},e?"The bug is in, marked in the code. Does the Judge see it?":"This is the version Evict accepted. Judge it as it is, or break it first."))}var Je={1:[255,255,255],2:[42,59,176],3:[224,44,12]},Q=0;function De(){Q=0,J.fillStyle="#f0bf3d",J.fillRect(0,0,400,251)}function Ae(n){let e=J.getImageData(0,0,400,251);for(let t of n){let a=Q++*4;if(a>=e.data.length)break;e.data.set([...Je[t],255],a)}J.putImageData(e,0,0)}function U(){q?.terminate(),q=null,p("run").textContent="Judge this code"}p("run").onclick=()=>{if(q)return U(),N.replaceChildren(c("p",{},"Stopped."));De(),p("run").textContent="Stop",N.setAttribute("aria-live","off");let n=q=new Worker("judge.js"),e=c("p",{className:"stamp"},"0"),t=c("dl",{className:"pair"});N.replaceChildren(e,t);let a,o=()=>{clearTimeout(a),a=setTimeout(()=>{q===n&&(U(),N.replaceChildren(c("p",{className:"stamp"},"Rejected"),c("p",{},"The code did not finish within 8 seconds. It may loop forever.")))},8e3)};o(),n.onerror=s=>{clearTimeout(a),U(),N.replaceChildren(c("p",{},`The Judge could not start: ${s.message??"unknown error"}`))},n.onmessage=({data:s})=>{if(q!==n)return;if(o(),s.kinds){Ae(s.kinds),e.textContent=A(Q),s.last&&t.replaceChildren(c("dt",{},"Input"),c("dd",{},s.last[0]),c("dt",{},"Original"),c("dd",{},s.last[1]),c("dt",{},"Yours"),c("dd",{},s.last[2]));return}if(clearTimeout(a),U(),N.setAttribute("aria-live","polite"),s.broken)return N.replaceChildren(c("p",{className:"stamp"},"Does not run"),c("p",{},s.broken));let r=s.done.mismatch;if(!r)return N.replaceChildren(c("p",{className:"stamp"},"Accepted"),c("p",{},`No mismatch in ${s.done.attacks} attacks and ${A(s.done.random)} random inputs.`),...fe&&R.value===fe.code?[c("p",{},"The Judge missed this bug. It missed it in our test too, because no attack or random input contains that character. It is the one failure in the table below.")]:R.value!==ee.code?[c("p",{},"Either your change makes no difference here, or you found a gap in the attacks.")]:[]);Q--,Ae([3]);let i=Q-1;J.fillStyle="#e02c0c",J.fillRect(i%400-3,Math.floor(i/400)-3,8,8),N.replaceChildren(c("p",{className:"stamp"},"Rejected"),c("p",{},`Found by ${r.foundBy==="attack"?"one of Breaker\u2019s attacks":"a random input"}, after ${ie(r.after,"check")}. The smallest input that shows it:`),c("dl",{className:"pair"},c("dt",{},"Input"),c("dd",{},r.input),c("dt",{},"Original"),c("dd",{},r.original),c("dt",{},"Yours"),c("dd",{className:"bad"},r.replacement)))},n.postMessage({pkg:ee.package,source:R.value,seed:x.seed,runs:x.runs})};R.oninput=()=>{re(),[...p("bugs").children].forEach((n,e)=>n.ariaPressed=String(ee.bugs[e].code===R.value))};R.onscroll=re;x.live.forEach(n=>p("live-tabs").append(c("button",{type:"button",onclick:()=>me(n)},n.package)));me(x.live[0]);{let n=x.bugs.filter(o=>o.caught).length,e=x.bugs.filter(o=>o.caughtByProjectTests).length,t=x.bugs.filter(o=>!o.caught);p("results-p").textContent=`Each is a mistake a careful person could make. The Judge caught ${n} of ${x.bugs.length}. The app\u2019s own tests caught ${e}.`;let a=(o,s)=>c("td",{className:o?"yes":"","data-l":s},c("i",{ariaHidden:"true"}),o?"Caught":"Missed");document.querySelector("#bug-table tbody").append(...x.bugs.map(o=>c("tr",{className:o.caught?"":"miss"},c("th",{scope:"row"},c("b",{},o.package),o.bug),a(o.caughtByProjectTests,"App\u2019s own tests"),a(o.caught,"Evict\u2019s Judge")))),t.length&&(p("missed").textContent="The one it missed needs a line-separator character in a file name. No attack or random input contained one, which is exactly the kind of gap testing leaves. The same author wrote the bugs and the attacks, so treat this as a check of the Judge, not a benchmark.")}})();
