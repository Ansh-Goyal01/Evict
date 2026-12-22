import type { Contract } from '../../src/judge/core.ts';

const WORDS = ['Acme', 'Widgets', 'Ltd.', 'Café', 'Zoë', '&', 'Sons', 'Müller', 'Straße', 'Øre', 'Łódź', 'São', 'Paulo', "O'Brien", 'co-op', '№', '5', '£', '₹', '%', 'Ünal', 'Đỗ', 'Привет', 'Ελλάδα', '株式会社', '—', '_', '🙂', 'æther', 'Œuvre', 'İzmir', '@home', '100%', '$'];
export default {
  package: 'slugify',
  slice: 'slugify(text, { lower: true, strict: true })',
  adapt: (slugify) => (text) => slugify(text, { lower: true, strict: true }),
  random: (r) => {
    const text = r.many(0, 6, () => r.pick(WORDS)).join(r.pick([' ', '  ', '-', ' - ', '_', '']));
    return [r.chance(0.3) ? r.mutate(text, ' -_.~!@#$%^&*()ßøđ€™') : text];
  },
  attacks: [['Acme Widgets Ltd.'], ['Café Zoë'], ['Müller & Sons'], ['Straße'], ['Øre'], ['Łódź'], ['5 £'], ['$100'], ['100%'], ['a_b'], ['a--b'], ['-a-'], ['  a  '], ['Привет'], ['™'], ['a\tb'], ['']],
} satisfies Contract;
