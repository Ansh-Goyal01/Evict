/** Keep invoices/**\/*.json, drop anything named draft-*. Hidden files and folders never match a wildcard. */
export default function sentInvoices(paths: string[]): string[] {
  const keep = paths.filter((path) => {
    const parts = path.split('/');
    const name = parts[parts.length - 1];
    return parts.length > 1 && parts[0] === 'invoices' && !parts.slice(1).some((part) => part.startsWith('.'))
      && name.endsWith('.json') && !name.startsWith('draft-');
  });
  return [...new Set(keep)];
}
