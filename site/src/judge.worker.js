/** The same Judge the command line uses, running here against the real packages. */
import ms from 'ms';
import semver from 'semver';
import micromatch from 'micromatch';
import { judge } from '../../src/judge/core.ts';
import { show } from '../../src/judge/wire.ts';
import msContract from '../../cases/ms/contract.ts';
import semverContract from '../../cases/semver/contract.ts';
import micromatchContract from '../../cases/micromatch/contract.ts';

const KNOWN = { ms: [ms, msContract], semver: [semver, semverContract], micromatch: [micromatch, micromatchContract] };
const read = (o) => ('threw' in o ? `throws ${o.threw}` : show(o.value));
const nothing = (o) => 'threw' in o || o.value === undefined || o.value === false || (Array.isArray(o.value) && !o.value.length);

onmessage = ({ data: { pkg, source, seed, runs } }) => {
  let mine;
  try {
    const out = {};
    new Function('exports', '"use strict";' + source.replace(/export\s+default\s+/, 'exports.default = '))(out);
    mine = out.default;
    if (typeof mine !== 'function') throw new Error('The code must export one default function.');
  } catch (e) { return postMessage({ broken: e.message }); }
  const [original, contract] = KNOWN[pkg]; let kinds = [], last = null, every = 1;
  const flush = () => { if (kinds.length) postMessage({ kinds: Uint8Array.from(kinds), last }); kinds = []; };
  const result = judge(contract, original, mine, { seed, runs, onStep: (x, a, b, n) => {
    kinds.push(nothing(a) ? 1 : 2);
    if (kinds.length >= every) { last = [x.map(show).join(', '), read(a), read(b)]; flush(); every = n < contract.attacks.length ? 1 : 400; }
  } });
  flush();
  const m = result.mismatch;
  postMessage({ done: { attacks: result.attacks, random: result.random, mismatch: m && { input: m.input.map(show).join(', '), first: m.first.map(show).join(', '), original: read(m.original), replacement: read(m.replacement), foundBy: m.foundBy, after: m.after } } });
};
