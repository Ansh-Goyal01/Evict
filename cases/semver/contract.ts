import type { Contract } from '../../src/judge/core.ts';

const RANGE = '>=2.1.0 <4.0.0';
export default {
  package: 'semver',
  slice: `semver.satisfies(version, '${RANGE}')`,
  adapt: (semver) => (version) => semver.satisfies(version, RANGE),
  random: (r) => {
    const n = () => r.pick([0, 0, 1, 1, 2, 2, 3, 3, 4, 9, 10, 21]);
    const id = () => r.pick(['alpha', 'beta', 'rc', '0', '1', '01', 'x-y', '-', 'é']);
    let v = r.pick(['', '', '', 'v', '=', ' ', 'V']) + [n(), n(), n()].join('.');
    if (r.chance(0.3)) v += '-' + r.many(1, 3, id).join('.');
    if (r.chance(0.2)) v += '+' + r.many(1, 2, id).join('.');
    return [r.chance(0.3) ? r.mutate(v, '0123456789.-+v x') : v];
  },
  attacks: [
    ['2.1.0'], ['2.0.9'], ['3.9.4'], ['4.0.0'], ['3.0.0-beta.1'], ['4.0.0-rc.1'], ['2.1.0-0'], ['2.1.0+build.5'], ['2.1.0+'], ['2.1.0-'], ['v3.0.0'], ['=3.0.0'], ['V3.0.0'], [' 3.0.0 '], ['3.0'], ['3'], ['3.0.0.1'], ['03.0.0'], ['3.00.0'], ['3.0.0\n'], ['3.0.0abc'], [''],
    [`3.${Number.MAX_SAFE_INTEGER}.0`], [`3.${Number.MAX_SAFE_INTEGER}0.0`], ['3.0.0+' + 'a'.repeat(250)], ['3.0.0+' + 'a'.repeat(251)], ['3.0.0+a..b'], ['3.0.0+a_b'], ['3.0.0+01'],
  ],
} satisfies Contract;
