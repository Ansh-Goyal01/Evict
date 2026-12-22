/** Ten planted bugs as two rows of windows. Lit means caught. */
import DATA from 'evict:data';
import { $, el } from './dom.js';

const count = (key) => DATA.bugs.filter((b) => b[key]).length, of = () => el('small', {}, ` of ${DATA.bugs.length}`), table = $('bug-table');
$('results-p').textContent = 'We put ten mistakes into code the Judge had already accepted, each one a careful person could make. A lit window means the bug was caught.';
$('t-n').append(String(count('caughtByProjectTests')), of()); $('j-n').append(String(count('caught')), of());
const cell = (yes) => el('td', { className: yes ? 'yes' : '' }, el('span', { className: 'sr' }, yes ? 'Caught' : 'Missed'));
table.tBodies[0].append(...DATA.bugs.map((b, i) => { const tr = el('tr', { className: b.caught ? '' : 'miss' }, el('th', { scope: 'row' }, el('b', {}, b.package), b.bug), cell(b.caughtByProjectTests), cell(b.caught)); tr.style.setProperty('--i', i); return tr; }));
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { table.classList.add('lit'); o.disconnect(); } }, { threshold: 0.35 }).observe(table);
$('missed').textContent = 'The bug the Judge missed needs a line-separator character in a file name. No attack or random input contained one, which is exactly the kind of gap testing leaves. The same author wrote the bugs and the attacks, so treat this as a check of the Judge, not a benchmark.';
