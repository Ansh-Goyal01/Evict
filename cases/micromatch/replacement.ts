/**
 * Keep invoices/**\/*.json, drop anything named draft-*.
 * Hidden files and folders never match a wildcard, and neither does a path that contains a line break.
 */
const SENT = /^invoices\/(?:(?!\.)[^/\n\r\u2028\u2029]*\/)*(?!\.)[^/\n\r\u2028\u2029]*\.json$/;
const DRAFT = /(?:^|\/)draft-[^/]*$/;

export default function sentInvoices(paths: string[]): string[] {
  return [...new Set(paths.filter((path) => SENT.test(path) && !DRAFT.test(path)))];
}
