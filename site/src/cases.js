/** Case files: every draft, in order, with what the app's tests said and what the Judge said. */
import DATA from 'evict:data';
import { $, el, num, paintLine, plural } from './dom.js';

const tabs = $('case-tabs'), panel = $('case');
function source(text, old) {
  const had = old && new Set(old.split('\n').map((l) => l.trim())), pre = el('pre', { tabIndex: 0, ariaLabel: 'Draft code' }), c = el('code'); pre.append(c);
  c.innerHTML = text.trimEnd().split('\n').map((l) => `<span${had && l.trim() && !had.has(l.trim()) ? ' class="new"' : ''}>${paintLine(l)}</span>`).join(''); return pre;
}
const said = (label, value, cls = 'a') => el('div', { className: cls }, el('span', {}, label), el('code', {}, value));
function open(c, at = 0) {
  [...tabs.querySelectorAll('button')].forEach((t, i) => { const on = DATA.cases[i] === c; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; if (on) { panel.setAttribute('aria-labelledby', t.id); tabs.scrollLeft = t.offsetLeft - tabs.offsetLeft - 12; } });
  const r = c.rounds[at], m = r.mismatch, kept = m && at === c.rounds.length - 1 && !c.accepted;
  const track = el('div', { className: 'track', role: 'group', ariaLabel: 'Rounds' }, ...c.rounds.map((x, i) => el('button', { type: 'button', className: x.mismatch ? '' : 'ok', ariaPressed: String(i === at), ariaLabel: `Round ${x.round}, ${x.mismatch ? 'rejected' : 'accepted'}`, onclick: () => { open(c, i); panel.querySelectorAll('.track button')[i].focus({ preventScroll: true }); } }, el('i'), `Round ${x.round}`)));
  const duel = m
    ? el('div', { className: 'duel' }, said('For the input', m.input, 'q'), said(`The real ${c.package} gives`, m.original), el('b', { className: 'eq' }, '≠'), said('This draft gives', m.replacement, 'a bad'))
    : el('div', { className: 'duel' }, said('Inputs tried', `${r.attacks} attacks and ${num(r.random)} random`, 'q'), said(`Differences from the real ${c.package}`, 'None'), el('b', { className: 'eq ok' }, '='), said('Seed, to replay it', String(DATA.seed)));
  const says = el('div', { className: 'says' }, el('div', {}, el('span', {}, 'The app’s own tests'), el('strong', {}, 'Passed'), el('p', {}, `${r.projectTests.count} of ${r.projectTests.count + r.projectTests.failed} tests`)),
    el('div', { className: m ? 'no' : 'yes' }, el('span', {}, 'The Judge'), el('strong', {}, kept ? 'Package kept' : m ? 'Rejected' : 'Accepted'), el('p', {}, kept ? c.why : m ? `Found by ${m.foundBy === 'attack' ? 'an attack the second agent wrote' : 'a random input'}, after ${plural(m.after, 'check')}` : `${plural(r.lines, 'line')} replace the whole package`)));
  panel.replaceChildren(el('p', { className: 'use' }, 'All this app uses', el('code', {}, c.slice)), track, duel, says, el('div', { className: 'src' }, el('p', {}, el('span', {}, `Draft ${r.round}, ${plural(r.lines, 'line')}`), at ? el('span', {}, 'Marked lines are new') : ''), source(r.source, c.rounds[at - 1]?.source)));
}
DATA.cases.forEach((c, i) => tabs.append(el('button', { type: 'button', role: 'tab', id: `tab-${i}`, className: c.accepted ? '' : 'stay', 'aria-controls': 'case', onclick: () => open(c) }, c.package, el('small', {}, c.accepted ? `Evicted in round ${c.rounds.length}` : `Stayed after round ${c.rounds.length}`), el('i'))));
tabs.after(el('p', { className: 'key' }, 'A lit window means the package stayed.'));
tabs.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const bs = [...tabs.querySelectorAll('button')], n = (bs.indexOf(document.activeElement) + d + bs.length) % bs.length; open(DATA.cases[n]); bs[n].focus(); };
open(DATA.cases[1]);
