import test from 'node:test';
import assert from 'node:assert/strict';
// @ts-ignore no types needed here
import semver from 'semver';
import { judge } from '../src/judge/core.ts';
// @ts-ignore plain JavaScript, used by the site
import { satisfies } from '../site/src/range.js';

test("the site's own range code agrees with semver", () => {
  const num = (r: any) => String(r.pick([0, 0, 1, 1, 2, 3, 10]));
  const result = judge({
    package: 'semver', slice: 'satisfies(version, range)', adapt: (s) => (v, range) => s.satisfies(v, range),
    random: (r) => {
      const pre = () => (r.chance(0.2) ? '-' + r.pick(['alpha', 'beta.1', 'rc.0', '0', '1']) : '');
      const v = () => `${num(r)}.${num(r)}.${num(r)}${pre()}`, part = () => r.pick([num(r), `${num(r)}.${num(r)}`, `${num(r)}.x`, v(), v(), v()]);
      const one = () => r.pick(['', '', '^', '^', '~', '>=', '<', '>', '<=', '=', '>= ', '~> ']) + part();
      return [v(), r.many(1, 2, () => r.pick([one, one, () => `${one()} ${one()}`, () => `${part()} - ${v()}`, () => '*', () => ''])()).join(' || ')];
    },
    attacks: [['1.2.3', '^1'], ['0.0.3', '^0.0.3'], ['0.2.9', '^0.2'], ['1.0.0-beta', '^1.0.0-alpha'], ['2.0.0-beta', '^1.0.0'], ['1.0.0', 'latest'], ['1.0.0', '>1'], ['2.0.0', '>1'], ['1.9.9', '<=1'], ['1.0.0-0', '<1']],
  }, semver, satisfies, { seed: 11, runs: 100000 });
  assert.deepEqual(result.mismatch, null);
});
