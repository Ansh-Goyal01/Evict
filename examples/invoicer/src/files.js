import micromatch from 'micromatch';
import slugify from 'slugify';

/** Every sent invoice, never a draft. */
export const sentInvoices = (paths) => micromatch(paths, ['invoices/**/*.json', '!**/draft-*']);

export const fileNameFor = (client) => `${slugify(client, { lower: true, strict: true })}.json`;
