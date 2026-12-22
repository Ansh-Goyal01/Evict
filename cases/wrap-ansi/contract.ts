import type { Contract } from '../../src/judge/core.ts';

const WORDS = ['a', 'to', 'pay', 'invoice', 'number', 'transfer', 'bank-holiday', 'reconciliation', 'https://example.com/invoices/2026/december/000481', 'naïve', '株式会社', '🙂', '👩‍💻', 'e\u0301', '\t', '\u001b[1mbold\u001b[22m', '—', '\u200b'];
export default {
  package: 'wrap-ansi',
  slice: 'wrapAnsi(text, 48)',
  adapt: (wrap) => (text) => wrap(text, 48),
  random: (r) => [r.many(0, 24, () => r.pick(WORDS)).join(r.chance(0.8) ? ' ' : r.pick(['  ', '\n', ' \n ', '\r\n']))],
  attacks: [['Please pay by bank transfer and quote the invoice number so we can match your payment.'], ['  leading'], ['trailing   '], ['a  b'], ['\n\n'], ['x'.repeat(60)], ['a ' + 'x'.repeat(60)], ['x'.repeat(47) + ' y'], ['x'.repeat(48) + ' y'], ['株'.repeat(30)], ['株式会社 '.repeat(8)], ['🙂 '.repeat(30)], ['\u001b[31m' + 'red '.repeat(20) + '\u001b[39m'], ['e\u0301 '.repeat(30)], ['a\tb '.repeat(20)], ['a\r\nb'], ['']],
} satisfies Contract;
