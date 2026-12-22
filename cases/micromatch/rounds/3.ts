const SENT = /^invoices\/(?:(?!\.)[^/\n\r\u2028\u2029]*\/)*(?!\.)(?=.)[^/]*\.json$/;
const DRAFT = /(?:^|\/)draft-[^/]*$/;

export default function sentInvoices(paths: string[]): string[] {
  return [...new Set(paths.filter((path) => SENT.test(path) && !DRAFT.test(path)))];
}
