/** Keep invoices/**\/*.json, drop anything named draft-*. */
export default function sentInvoices(paths: string[]): string[] {
  return paths.filter((path) => {
    const name = path.split('/').pop()!;
    return path.startsWith('invoices/') && path.endsWith('.json') && !name.startsWith('draft-');
  });
}
