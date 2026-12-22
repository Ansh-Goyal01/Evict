import test from 'node:test';
import assert from 'node:assert/strict';
import { describeDelay, dueAt } from '../src/terms.js';
import { fileNameFor, sentInvoices } from '../src/files.js';
import { canRead } from '../src/schema.js';
import { note } from '../src/print.js';
import { checkPin, setPin } from '../src/lock.js';

test('payment terms', () => {
  assert.equal(dueAt(0, '30d'), 2592000000);
  assert.equal(dueAt(0, '2 weeks'), 1209600000);
  assert.equal(dueAt(1000, '1.5h'), 5401000);
});
test('delay in words', () => {
  assert.equal(describeDelay(172800000), '2 days');
  assert.equal(describeDelay(60000), '1 minute');
  assert.equal(describeDelay(500), '500 ms');
});
test('only sent invoices', () => {
  assert.deepEqual(sentInvoices(['invoices/a.json', 'invoices/2026/b.json', 'invoices/2026/draft-c.json', 'readme.md']), ['invoices/a.json', 'invoices/2026/b.json']);
});
test('file names', () => {
  assert.equal(fileNameFor('Acme Widgets Ltd.'), 'acme-widgets-ltd.json');
  assert.equal(fileNameFor('Café Zoë'), 'cafe-zoe.json');
});
test('schema versions', () => {
  assert.equal(canRead('2.1.0'), true);
  assert.equal(canRead('3.9.4'), true);
  assert.equal(canRead('4.0.0'), false);
  assert.equal(canRead('nonsense'), false);
});
test('notes wrap at 48 columns', () => {
  const out = note('Please pay by bank transfer and quote the invoice number so we can match your payment.');
  assert.equal(out, 'Please pay by bank transfer and quote the\ninvoice number so we can match your payment.');
});
test('pins', () => { const h = setPin('4821'); assert.ok(checkPin('4821', h)); assert.ok(!checkPin('0000', h)); });
