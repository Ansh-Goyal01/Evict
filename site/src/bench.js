/** The bench: plant a bug or edit the code, then run the real Judge and light one window for each input. */
import DATA from 'evict:data';
import { hash } from './world/plan.js';
import { onOpen } from './router.js';
import { $, calm, el, num, paintLine, plural, small } from './dom.js';

const box = $('code'), paint = $('paint'), gutter = $('gutter'), field = $('field'), fx = field.getContext('2d'), verdict = $('verdict'), wall = $('field-of'), spot = $('spot');
const COLS = Math.max(320, Math.min(1920, innerWidth)), TOTAL = DATA.runs + 40, ROWS = Math.ceil(TOTAL / COLS),  LINE = 14.5 * 1.7;
const LIT = ['#ffc65c', '#ffb648', '#ffd98c', '#ffcb6a', '#f0a13c'], DIM = ['#4152bd', '#37469f', '#4c5ecb'];
field.width = COLS; field.height = ROWS; field.style.height = `${ROWS * (small ? 1 : 2)}px`; // one pixel wide each, so nothing is resampled
let now = DATA.live[0], worker = null, bugOn = null, done = 0;

const follow = () => { paint.scrollTop = gutter.scrollTop = box.scrollTop; paint.scrollLeft = box.scrollLeft; };
function repaint() {
  const good = new Set(now.code.split('\n')), ls = box.value.split('\n');
  paint.innerHTML = ls.map((l) => (l.trim() && !good.has(l) ? `<span class="x">${paintLine(l)}</span>` : paintLine(l))).join('\n') + '\n\n'; gutter.textContent = ls.map((_, i) => i + 1).join('\n') + '\n\n';
  follow(); $('reset').hidden = box.value === now.code; [...$('bugs').children].forEach((b, i) => (b.ariaPressed = String(now.bugs[i] === bugOn)));
}
function load(l, bug = null) {
  now = l; bugOn = bug; box.value = bug ? bug.code : l.code; [...$('live-tabs').children].forEach((b, i) => (b.ariaPressed = String(DATA.live[i] === l)));
  if ($('bugs').dataset.of !== l.package) { $('bugs').dataset.of = l.package; $('bugs').replaceChildren(...l.bugs.map((b) => el('button', { type: 'button', onclick: () => load(l, bugOn === b ? null : b) }, b.bug))); }
  const a = l.code.split('\n'), at = bug ? bug.code.split('\n').findIndex((x, j) => x !== a[j]) : 0; box.scrollLeft = 0; box.scrollTop = Math.max(0, at * LINE - 180);
  repaint(); stop(); clear(); verdict.replaceChildren(el('p', {}, bug ? 'The bug is in, marked red in the code. Will the Judge see it?' : 'This is the version the Judge accepted. Run it as it is, or break it first.'));
}
const cell = (i, color) => { fx.fillStyle = color; fx.fillRect(i % COLS, Math.floor(i / COLS), 1, 1); };
function clear() { done = 0; fx.fillStyle = '#0b1038'; fx.fillRect(0, 0, field.width, field.height); for (let i = 0; i < TOTAL; i++) cell(i, '#1a2265'); wall.classList.remove('miss'); spot.hidden = true; }
const plot = (kinds) => { for (const k of kinds) { const h = hash(done); cell(done++, k === 2 ? LIT[h % 5] : DIM[h % 3]); } };
function stop() { worker?.terminate(); worker = null; $('run').textContent = 'Judge this code'; }
const stamp = (text, kind = '') => el('p', { className: `stamp ${kind}` }, text), pair = (...rows) => el('dl', { className: 'pair' }, ...rows.flatMap(([a, b, c = '']) => [el('dt', {}, a), el('dd', { className: c }, b)]));

function finish(d) {
  stop(); verdict.setAttribute('aria-live', 'polite'); if (d.broken) return verdict.replaceChildren(stamp('Does not run', 'no'), el('p', {}, d.broken));
  const m = d.done.mismatch;
  if (!m) {
    const note = bugOn ? 'The Judge missed this bug. It missed it in our test too, because no attack or random input contains that character.' : box.value !== now.code ? 'Either your change makes no difference here, or you found a gap in the attacks.' : '';
    return verdict.replaceChildren(stamp('Accepted', 'yes'), el('p', {}, `No difference in ${d.done.attacks} attacks and ${num(d.done.random)} random inputs.`), ...(note ? [el('p', {}, note)] : []));
  }
  const i = done - 1; wall.classList.add('miss'); spot.hidden = false; spot.style.left = `${(((i % COLS) + 0.5) / COLS) * 100}%`; spot.style.top = `${((Math.floor(i / COLS) + 0.5) / ROWS) * 100}%`;
  verdict.replaceChildren(stamp('Rejected', 'no'), el('p', {}, `Found by ${m.foundBy === 'attack' ? 'an attack' : 'a random input'}, after ${plural(m.after, 'check')}. The smallest input that shows it:`), pair(['Input', m.input], ['Original', m.original], ['Yours', m.replacement, 'bad']));
}
$('run').onclick = () => {
  if (worker) { stop(); return verdict.replaceChildren(el('p', {}, 'Stopped.')); }
  clear(); $('run').textContent = 'Stop'; verdict.setAttribute('aria-live', 'off');
  const w = (worker = new Worker('judge.js')), counter = stamp('0'), row = el('div'), queue = []; let playing = false, watch; verdict.replaceChildren(counter, row);
  // A busy page can delay messages, so a silent Judge gets one more moment before it is called stuck.
  let heard = 0; const stuck = () => { if (worker !== w) return; stop(); verdict.replaceChildren(stamp('Rejected', 'no'), el('p', {}, 'The code did not finish within 8 seconds. It may loop forever.')); };
  const wait = () => { clearTimeout(watch); const mark = ++heard; watch = setTimeout(() => setTimeout(() => { if (mark === heard) stuck(); }, 400), 8000); }; wait();
  w.onerror = (e) => { clearTimeout(watch); stop(); verdict.replaceChildren(el('p', {}, `The Judge could not start: ${e.message ?? 'unknown error'}`)); };
  const show = (d) => { if (!d.kinds) { clearTimeout(watch); return finish(d); } plot(d.kinds); counter.textContent = num(done); if (d.last) row.replaceChildren(pair(['Input', d.last[0]], ['Original', d.last[1]], ['Yours', d.last[2]])); };
  // The Judge finishes faster than anyone can watch, so its batches are played back a few per frame.
  const play = () => { if (worker !== w) return; for (let i = calm ? queue.length : done < 60 ? 1 : 3; i > 0 && queue.length; i--) show(queue.shift()); if (queue.length) requestAnimationFrame(play); else playing = false; };
  w.onmessage = ({ data }) => { if (worker !== w) return; wait(); queue.push(data); if (!playing) { playing = true; requestAnimationFrame(play); } };
  w.postMessage({ pkg: now.package, source: box.value, seed: DATA.seed, runs: DATA.runs });
};
box.oninput = () => { bugOn = now.bugs.find((b) => b.code === box.value) ?? null; repaint(); }; box.onscroll = follow; $('reset').onclick = () => load(now);
DATA.live.forEach((l) => $('live-tabs').append(el('button', { type: 'button', onclick: () => load(l) }, `${l.package}.js`))); load(DATA.live[0]);
// The first run starts by itself, so the wall is seen lighting up.
onOpen('judge', () => { if (!worker && !done && !calm && box.value === now.code) $('run').click(); });
