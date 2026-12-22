import DATA from 'evict:data';
import { Building } from './building.js';
import { countLock, countPackage } from './registry.js';

const $ = (id) => document.getElementById(id), num = (n) => n.toLocaleString('en');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in e ? (e[k] = v) : e.setAttribute(k, v); e.append(...kids); return e; };
const list = (xs) => new Intl.ListFormat('en', { type: 'conjunction' }).format(xs);
const plural = (n, one) => `${num(n)} ${one}${n === 1 ? '' : 's'}`;

/* The building */
const hero = document.querySelector('.hero'), h1 = $('count'), tip = $('tip');
const block = new Building($('block'), { calm, onHover(u, e) {
  tip.hidden = !u; if (!u) return;
  const names = u.packages, more = names.length - 6;
  tip.replaceChildren(el('b', {}, `This person can publish ${plural(names.length, 'package')}`), el('span', {}, names.slice(0, 6).join(', ') + (more > 0 ? ` and ${more} more` : '')));
  const b = hero.getBoundingClientRect();
  tip.style.left = `${Math.max(140, Math.min(b.width - 145, e.clientX - b.left))}px`; tip.style.top = `${Math.max(150, e.clientY - b.top)}px`;
} });
let shown = 0, ticking = 0, target = 0;
function headline(n, who) {
  h1.querySelector('.who').textContent = who;
  h1.style.setProperty('--size', who.length > 11 ? `clamp(48px, ${Math.max(4.6, 90 / who.length)}vw, 120px)` : ''); h1.style.setProperty('--size-s', who.length > 11 ? `${Math.max(11, 215 / who.length)}vw` : '');
  if (who.length <= 11) { h1.style.removeProperty('--size'); h1.style.removeProperty('--size-s'); }
  h1.childNodes[1].textContent = n === 1 ? ' stranger ' : ' strangers ';
  h1.style.setProperty('--w', `${Math.round(50 + 24 * Math.max(0, 1 - n / 32))}%`);
  target = n; if (calm) { shown = n; h1.querySelector('.n').textContent = num(n); return; }
  cancelAnimationFrame(ticking);
  const step = () => { const d = target - shown; shown += Math.abs(d) < 0.6 ? d : d * 0.085; h1.querySelector('.n').textContent = num(Math.round(shown)); if (shown !== target) ticking = requestAnimationFrame(step); };
  step();
}
const say = (...ps) => $('lede').replaceChildren(...ps.map((p) => el('p', {}, p)));
const { before, after, evicted } = DATA, stays = new Set(after.people.flat());
const written = DATA.cases.filter((c) => c.accepted), lines = written.reduce((n, c) => n + c.rounds.at(-1).lines, 0), tried = written.reduce((n, c) => n + c.rounds.at(-1).random, 0);
let busy = null;
function sample(instant) {
  busy?.abort(); hero.classList.remove('calm'); block.walkers = []; block.set(before.app, before.people, { instant }); if (!shown) shown = instant ? before.strangers : 0;
  headline(before.strangers, 'this app');
  say(`This invoice app installs ${before.direct.length} npm packages, and they bring ${before.packages - before.direct.length} more. Any of the ${before.strangers} people who publish them can put new code in your next update.`, 'Evict’s AI agents replace the packages an app barely uses. Then plain code tries to prove them wrong.');
  $('evict').hidden = false; $('evict').disabled = false; $('evict').textContent = `Evict ${evicted.length} packages`; $('again').hidden = true;
}
$('evict').onclick = async () => {
  $('evict').disabled = true; hero.classList.add('calm');
  const leaving = block.evict((ps) => ps.every((p) => !stays.has(p)));
  headline(after.strangers, 'this app');
  say(`${list(evicted)} are gone. In their place are ${lines} lines you can read, which gave the same answers as the originals on ${num(tried)} random inputs.`, `The app’s ${DATA.afterTests.count} tests still pass, with ${after.packages} packages instead of ${before.packages}.`);
  await leaving; if (busy) return; $('evict').hidden = true; $('again').hidden = false;
  for (const u of block.units) u.packages = u.packages.filter((p) => stays.has(p));
};
$('again').onclick = () => { $('again').textContent = 'Start again'; busy = null; sample(calm); };
document.fonts.load('900 40px Anybody').finally(() => sample(calm));

async function count(label, work) {
  busy?.abort(); const mine = (busy = new AbortController()), button = document.querySelector('.field button');
  hero.classList.remove('calm'); block.walkers = []; $('evict').hidden = true; $('again').hidden = false; $('again').textContent = 'Back to the sample app'; button.textContent = 'Counting';
  block.units = []; block.set(label, []); shown = 0; let last = 0;
  say(`Asking npm who can publish ${label} and everything it installs.`);
  const onProgress = ({ people }) => { const t = performance.now(); if (mine.signal.aborted || t - last < 140) return; last = t; block.grow(label, people); headline(people.length, label); };
  try {
    const r = await work({ onProgress, signal: mine.signal }); if (mine.signal.aborted) return;
    const name = r.name ?? label, top = Math.max(0, ...r.people.map((p) => p.length));
    block.grow(name, r.people); headline(r.people.length, name);
say(`${r.capped ? `These are only the first ${num(r.packages)} packages, so the real number is higher.` : r.packages === 1 ? 'It is a single package that installs nothing else.' : `That is ${num(r.packages)} packages in all.`}${top > 1 ? ` The busiest person can publish ${num(top)} of them.` : ''}`, 'To see which ones your code could do without, run Evict on your project.');
  } catch (e) { if (!mine.signal.aborted) { busy = null; sample(calm); say(e instanceof TypeError ? 'The npm registry could not be reached. Check your connection, then try again.' : e.message); } }
  finally { if (busy === mine || !busy) button.textContent = 'Count'; }
}
$('scan').onsubmit = (e) => {
  e.preventDefault(); const name = $('pkg').value.trim() || 'express';
  if (!/^(@[\w.~-]+\/)?[\w.~-]+$/.test(name)) return say('That is not a package name. Try one like express or @babel/core.');
  $('pkg').value = name; count(name, (o) => countPackage(name, o));
};
const openLock = async (file) => { if (file) { const text = await file.text(); count('your app', (o) => countLock(text, o)); } };
$('lock').onchange = (e) => { openLock(e.target.files[0]); e.target.value = ''; };
hero.addEventListener('dragover', (e) => e.preventDefault()); hero.addEventListener('drop', (e) => { e.preventDefault(); openLock(e.dataTransfer.files[0]); });

/* The skyline */
{
  const row = $('skyline'), small = innerWidth < 900, k = small ? 0.24 : Math.min(0.36, innerWidth / 4000);
  for (const a of small ? DATA.real.apps.toReversed() : DATA.real.apps) {
    const c = el('canvas', { 'aria-hidden': 'true' }), fig = el('figure', {}, c, el('figcaption', {}, el('strong', {}, num(a.strangers)), a.name, el('small', {}, `${num(a.packages)} packages`))); row.append(fig);
    const b = new Building(c, { calm, scale: k }); b.set('', Array.from({ length: a.strangers }, () => []), { instant: true });
    c.style.width = `${b.width(k)}px`; c.style.height = `${b.height(k)}px`; c.style.maxWidth = 'none';
    if (!calm) { for (const u of b.units) u.on = 0; new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); const t = performance.now(); for (const u of b.units) { u.born = t + (u.seed % 1000) * 2.2; } b.loop(); }, { threshold: 0.3 }).observe(c); for (const u of b.units) u.born = Infinity; }
  }
  $('scanned').textContent = `Counted by Evict from each project’s public package-lock.json on ${new Date(DATA.real.scanned).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}. Development tools are left out.`;
}

/* Case files */
const tabs = $('case-tabs'), panel = $('case');
const code = (text, old) => { const had = old && new Set(old.split('\n').map((l) => l.trim())); return el('pre', { className: 'src', tabIndex: 0, ariaLabel: 'Draft code' }, el('code', {}, ...text.trimEnd().split('\n').map((l) => el('span', { className: had && l.trim() && !had.has(l.trim()) ? 'new' : '' }, l)))); };
function openCase(c, at = 0) {
  [...tabs.children].forEach((t, i) => { const on = DATA.cases[i] === c; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; if (on) panel.setAttribute('aria-labelledby', t.id); });
  const r = c.rounds[at], m = r.mismatch, last = at === c.rounds.length - 1;
  const left = el('div', {}, el('div', { className: 'rounds', role: 'group', ariaLabel: 'Rounds' }, ...c.rounds.map((x, i) => el('button', { type: 'button', ariaPressed: String(i === at), onclick: () => { openCase(c, i); panel.querySelectorAll('.rounds button')[i].focus(); } }, `Round ${x.round}`))),
    el('div', { className: 'facts' }, el('p', {}, `The app’s own tests: ${r.projectTests.count} of ${r.projectTests.count + r.projectTests.failed} pass`)));
  if (m) left.append(el('p', { className: 'stamp' }, last && !c.accepted ? 'Kept' : 'Rejected'), el('p', { className: 'input' }, m.input), el('dl', { className: 'pair' }, el('dt', {}, 'Original'), el('dd', {}, m.original), el('dt', {}, 'This draft'), el('dd', { className: 'bad' }, m.replacement)), el('p', { className: 'src-note' }, last && !c.accepted ? c.why : `Found by ${m.foundBy === 'attack' ? 'an attack Breaker wrote' : 'a random input'}, after ${plural(m.after, 'check')}.`));
  else left.append(el('p', { className: 'stamp' }, 'Accepted'), el('p', { className: 'facts' }, `Same answers on ${r.attacks} attacks and ${num(r.random)} random inputs. The package can go.`));
  panel.replaceChildren(el('p', { className: 'use' }, 'All this app uses: ', el('code', {}, c.slice)), left, el('div', {}, code(r.source, c.rounds[at - 1]?.source), el('p', { className: 'src-note' }, at ? 'Marked lines changed in this round.' : 'Builder’s first draft.')));
}
DATA.cases.forEach((c, i) => tabs.append(el('button', { type: 'button', role: 'tab', id: `tab-${i}`, 'aria-controls': 'case', onclick: () => openCase(c) }, c.package, el('small', {}, c.accepted ? `Replaced in ${plural(c.rounds.length, 'round')}` : 'Kept'))));
tabs.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const i = [...tabs.children].indexOf(document.activeElement), n = (i + d + tabs.children.length) % tabs.children.length; openCase(DATA.cases[n]); tabs.children[n].focus(); };
openCase(DATA.cases[0]);

/* The bench */
const box = $('code'), paint = $('paint'), field = $('field'), fx = field.getContext('2d', { willReadFrequently: true }), verdict = $('verdict'); let now = DATA.live[0], worker = null, bugOn = null;
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
function repaint() {
  const good = new Set(now.code.split('\n'));
  paint.innerHTML = box.value.split('\n').map((l) => { const h = esc(l).replace(/(\/\*.*|^\s*\*.*|\/\/ .*)|('[^']*'|"[^"]*"|`[^`]*`)|\b(const|let|export|default|function|return|if|throw|new|for|of|typeof|undefined|true|false)\b/g, (m, c, s, k) => `<span class="${c ? 'c' : s ? 's' : 'k'}">${m}</span>`); return l.trim() && !good.has(l) ? `<span class="x">${h}</span>` : h; }).join('\n') + '\n\n';
  paint.scrollTop = box.scrollTop; paint.scrollLeft = box.scrollLeft;
}
function load(l, bug = null) {
  now = l; bugOn = bug; box.value = bug ? bug.code : l.code; repaint();
  [...$('live-tabs').children].forEach((b, i) => (b.ariaPressed = String(DATA.live[i] === l)));
  $('bugs').replaceChildren(...l.bugs.map((b) => el('button', { type: 'button', ariaPressed: String(b === bug), onclick: () => load(l, b === bug ? null : b) }, b.bug)));
  if (bug) { const a = l.code.split('\n'), i = bug.code.split('\n').findIndex((x, j) => x !== a[j]); box.scrollTop = Math.max(0, i * 23.5 - 160); repaint(); [...$('bugs').children][l.bugs.indexOf(bug)].focus({ preventScroll: true }); }
  stop(); clear(); verdict.replaceChildren(el('p', {}, bug ? 'The bug is in, marked in the code. Does the Judge see it?' : 'This is the version Evict accepted. Judge it as it is, or break it first.'));
}
const COLOR = { 1: [255, 255, 255], 2: [42, 59, 176], 3: [224, 44, 12] }; let pixels = 0;
function clear() { pixels = 0; fx.fillStyle = '#f0bf3d'; fx.fillRect(0, 0, 400, 251); }
function plot(kinds) {
  const img = fx.getImageData(0, 0, 400, 251);
  for (const k of kinds) { const i = pixels++ * 4; if (i >= img.data.length) break; img.data.set([...COLOR[k], 255], i); }
  fx.putImageData(img, 0, 0);
}
function stop() { worker?.terminate(); worker = null; $('run').textContent = 'Judge this code'; }
$('run').onclick = () => {
  if (worker) { stop(); return verdict.replaceChildren(el('p', {}, 'Stopped.')); }
  clear(); $('run').textContent = 'Stop'; verdict.setAttribute('aria-live', 'off');
  const w = (worker = new Worker('judge.js')), counter = el('p', { className: 'stamp' }, '0'), rowBox = el('dl', { className: 'pair' }); verdict.replaceChildren(counter, rowBox);
  let watch; const wait = () => { clearTimeout(watch); watch = setTimeout(() => { if (worker !== w) return; stop(); verdict.replaceChildren(el('p', { className: 'stamp' }, 'Rejected'), el('p', {}, 'The code did not finish within 8 seconds. It may loop forever.')); }, 8000); }; wait();
  w.onerror = (e) => { clearTimeout(watch); stop(); verdict.replaceChildren(el('p', {}, `The Judge could not start: ${e.message ?? 'unknown error'}`)); };
  w.onmessage = ({ data: d }) => {
    if (worker !== w) return; wait();
    if (d.kinds) { plot(d.kinds); counter.textContent = num(pixels); if (d.last) rowBox.replaceChildren(el('dt', {}, 'Input'), el('dd', {}, d.last[0]), el('dt', {}, 'Original'), el('dd', {}, d.last[1]), el('dt', {}, 'Yours'), el('dd', {}, d.last[2])); return; }
    clearTimeout(watch); stop(); verdict.setAttribute('aria-live', 'polite');
    if (d.broken) return verdict.replaceChildren(el('p', { className: 'stamp' }, 'Does not run'), el('p', {}, d.broken));
    const m = d.done.mismatch;
    if (!m) return verdict.replaceChildren(el('p', { className: 'stamp' }, 'Accepted'), el('p', {}, `No mismatch in ${d.done.attacks} attacks and ${num(d.done.random)} random inputs.`), ...(bugOn && box.value === bugOn.code ? [el('p', {}, 'The Judge missed this bug. It missed it in our test too, because no attack or random input contains that character. It is the one failure in the table below.')] : box.value !== now.code ? [el('p', {}, 'Either your change makes no difference here, or you found a gap in the attacks.')] : []));
    pixels--; plot([3]); const i = pixels - 1; fx.fillStyle = '#e02c0c'; fx.fillRect((i % 400) - 3, Math.floor(i / 400) - 3, 8, 8);
    verdict.replaceChildren(el('p', { className: 'stamp' }, 'Rejected'), el('p', {}, `Found by ${m.foundBy === 'attack' ? 'one of Breaker’s attacks' : 'a random input'}, after ${plural(m.after, 'check')}. The smallest input that shows it:`), el('dl', { className: 'pair' }, el('dt', {}, 'Input'), el('dd', {}, m.input), el('dt', {}, 'Original'), el('dd', {}, m.original), el('dt', {}, 'Yours'), el('dd', { className: 'bad' }, m.replacement)));
  };
  w.postMessage({ pkg: now.package, source: box.value, seed: DATA.seed, runs: DATA.runs });
};
box.oninput = () => { repaint(); [...$('bugs').children].forEach((b, i) => (b.ariaPressed = String(now.bugs[i].code === box.value))); }; box.onscroll = repaint;
DATA.live.forEach((l) => $('live-tabs').append(el('button', { type: 'button', onclick: () => load(l) }, l.package)));
load(DATA.live[0]);

/* Planted bugs */
{
  const caught = DATA.bugs.filter((b) => b.caught).length, tests = DATA.bugs.filter((b) => b.caughtByProjectTests).length, missed = DATA.bugs.filter((b) => !b.caught);
  $('results-p').textContent = `Each is a mistake a careful person could make. The Judge caught ${caught} of ${DATA.bugs.length}. The app’s own tests caught ${tests}.`;
  const cell = (yes, label) => el('td', { className: yes ? 'yes' : '', 'data-l': label }, el('i', { ariaHidden: 'true' }), yes ? 'Caught' : 'Missed');
  document.querySelector('#bug-table tbody').append(...DATA.bugs.map((b) => el('tr', { className: b.caught ? '' : 'miss' }, el('th', { scope: 'row' }, el('b', {}, b.package), b.bug), cell(b.caughtByProjectTests, 'App’s own tests'), cell(b.caught, 'Evict’s Judge'))));
  if (missed.length) $('missed').textContent = 'The one it missed needs a line-separator character in a file name. No attack or random input contained one, which is exactly the kind of gap testing leaves. The same author wrote the bugs and the attacks, so treat this as a check of the Judge, not a benchmark.';
}
