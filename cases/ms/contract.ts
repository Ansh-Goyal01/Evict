import type { Contract } from '../../src/judge/core.ts';
import type { Rng } from '../../src/judge/rng.ts';

const UNITS = ['', 'ms', 's', 'm', 'h', 'd', 'w', 'y', 'sec', 'secs', 'second', 'seconds', 'min', 'mins', 'minute', 'minutes', 'hr', 'hrs', 'hour', 'hours', 'day', 'days', 'week', 'weeks', 'yr', 'yrs', 'year', 'years', 'msec', 'msecs', 'millisecond', 'milliseconds', 'D', 'Days', 'mo', 'month'];
const LONG = { long: true };
const numberText = (r: Rng) => (r.chance(0.2) ? '-' : '') + r.pick([String(r.int(0, 999)), `${r.int(0, 99)}.${r.int(0, 99)}`, `.${r.int(0, 99)}`, `${r.int(0, 9)}.`]);

export default {
  package: 'ms',
  slice: 'ms(text) and ms(number, { long: true })',
  adapt: (ms) => (value, options) => ms(value, options),
  random: (r) => {
    if (r.chance(0.4)) {
      const size = r.pick([1, 1000, 60000, 3600000, 86400000]);
      const n = Math.round(size * r.next() * r.pick([1, 2, 40])) * (r.chance(0.25) ? -1 : 1);
      return [r.chance(0.2) ? size * r.pick([1, 1.5, 2, -1.5]) : n, LONG];
    }
    const text = numberText(r) + r.pick(['', ' ', '  ']) + r.pick(UNITS);
    return [r.chance(0.25) ? r.mutate(text, '0123456789.-+ dhmswyx') : text];
  },
  attacks: [
    ['30d'], [''], [' '], ['1.'], ['.5h'], ['-.5h'], ['+1d'], ['1e3'], ['1 mo'], ['1 month'], ['1msec'], ['5 msecs'], ['1D'], ['1  d'], [' 1d'], ['1d '], ['1d 2h'], ['١d'],
    ['9'.repeat(100)], ['9'.repeat(101)], ['0'.repeat(98) + '1d'], ['0'.repeat(99) + '1d'],
    [0, LONG], [-0, LONG], [999, LONG], [1000, LONG], [1499, LONG], [1500, LONG], [-1500, LONG], [89999, LONG], [90000, LONG], [59999, LONG], [5399999, LONG], [129600000, LONG], [-129600000, LONG], [0.5, LONG],
    [NaN, LONG], [Infinity, LONG], [-Infinity, LONG], [1e21, LONG],
  ],
} satisfies Contract;
