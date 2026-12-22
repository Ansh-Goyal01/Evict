import DATA from 'evict:data';
import { World } from './world/world.js';
import { clamp } from './world/plan.js';
import { countLock, countPackage } from './registry.js';
import { $, calm, el, num, plural, small } from './dom.js';
import './cases.js';
import './bench.js';
import './results.js';

const list = (xs) => new Intl.ListFormat('en', { type: 'conjunction' }).format(xs);
const paras = (box, ...ps) => box.replaceChildren(...ps.map((p) => el('p', {}, p)));

/* The city */
const { before, after, evicted } = DATA, stays = new Set(after.people.flat()), remain = (ps) => ps.some((p) => stays.has(p));
const written = DATA.cases.filter((c) => c.accepted), lines = written.reduce((n, c) => n + c.rounds.at(-1).lines, 0), tried = written.reduce((n, c) => n + c.rounds.at(-1).random, 0);
const story = $('story'), stage = $('stage'), chapters = [...story.querySelectorAll('.ch')], h1 = $('count'), tip = $('tip'), pins = $('pins'), submit = document.querySelector('#scan button');
let world = null, custom = false, busy = null, people = before.people, evicting = false, byHand = false;

let shown = 0, target = 0, ticking = 0;
function headline(n, who) {
  h1.querySelector('.who').textContent = who; h1.classList.toggle('long', who.length > 10); h1.querySelector('.many').textContent = n === 1 ? ' stranger' : ' strangers';
  target = n; cancelAnimationFrame(ticking);
  const step = () => { const d = target - shown; shown += Math.abs(d) < 0.6 || calm ? d : d * 0.09; h1.querySelector('.n').textContent = num(Math.round(shown)); if (shown !== target) ticking = requestAnimationFrame(step); };
  step();
}
const say = (text) => ($('lede').textContent = text);
function sample() {
  busy?.abort(); busy = null; custom = false; people = before.people; shown = before.strangers; headline(before.strangers, 'this app'); $('again').hidden = true; $('or-note').hidden = false; submit.textContent = 'Count them';
  say(`It installs ${before.direct.length} npm packages, and those bring ${before.packages - before.direct.length} more. Any of these people can put new code in your next update.`);
  if (world) { world.born = undefined; world.build(before.app, before.people, remain); if (calm) world.render(); }
}
$('who-p').textContent = `The busiest one here can publish ${Math.max(...before.people.map((p) => p.length))} of the app’s ${before.packages} packages. You have probably never heard of them, and one stolen npm login is all it takes.`;
$('scanned').textContent = `Counted by Evict on ${new Date(DATA.real.scanned).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} from each project’s public package-lock.json, without development tools.`;
$('city-list').append(...DATA.real.apps.map((a) => el('li', {}, `${a.name}: ${plural(a.strangers, 'stranger')} through ${num(a.packages)} packages`)));

/* The eviction */
const go = $('go');
function outText() {
  if (!evicting) paras($('out-text'), `Evict found ${evicted.length} packages this app barely uses: ${list(evicted)}. AI agents wrote the replacements, and the Judge could not tell them apart from the originals.`);
  else paras($('out-text'), `${list(evicted)} are gone. In their place are ${lines} lines you can read, which matched the originals on ${num(tried)} random inputs.`, `The app’s ${DATA.afterTests.count} tests still pass, with ${after.packages} packages instead of ${before.packages}.`);
  go.textContent = evicting ? 'Let them back in' : `Evict ${evicted.length} packages`; go.classList.toggle('again', evicting);
}
function evict(on) {
  if (on === evicting) return; evicting = on; outText();
  if (world) { world.eTarget = on ? 1 : 0; if (calm) world.render(); } else { $('out-n').textContent = on ? after.strangers : before.strangers; }
}
go.onclick = () => { byHand = true; evict(!evicting); }; outText();

/* Scroll decides where the camera stands */
let stops = [], lastY = 0; const inner = chapters.map((c) => c.firstElementChild);
const measure = () => { stops = chapters.map((c) => [c.offsetTop, c.offsetTop + c.offsetHeight - innerHeight]); };
function onScroll() {
  const y = scrollY - story.offsetTop, vh = innerHeight, last = stops.length - 1; let v = 0;
  for (let i = 0; i <= last; i++) { if (y >= stops[i][0]) v = i; if (i < last && y > stops[i][1] && y < stops[i + 1][0]) v = i + (y - stops[i][1]) / (stops[i + 1][0] - stops[i][1]); }
  if (y > stops[last][1]) v = last + clamp((y - stops[last][1]) / vh);
  stops.forEach(([, end], i) => { const o = clamp(1.15 - (y - end) / (vh * 0.42)); if (inner[i].o !== o) { inner[i].o = o; inner[i].style.opacity = o; inner[i].style.visibility = o ? '' : 'hidden'; } });
  story.classList.toggle('at-2', v > 1.5 && v < 2.5);
  if (world) world.view = v;
  if (custom && v > 0.7) sample();
  const [a, b] = stops[last];
  if (v < last - 0.4) { byHand = false; evict(false); } else if (!byHand && (y - a) / (b - a) > 0.42) evict(true);
  if (world) { if (calm) world.render(); else if (y < story.offsetHeight && !document.hidden) world.start(); else world.stop(); }
  story.classList.toggle('past', y >= story.offsetHeight);
  const past = y > story.offsetHeight - 70, nav = $('nav'); nav.classList.toggle('paper', past); nav.classList.toggle('dark', !past && story.classList.contains('morning'));
  if (Math.abs(scrollY - lastY) > 6) { nav.classList.toggle('away', scrollY > lastY && past); lastY = scrollY; }
  const f = $('giant').getBoundingClientRect(); if (f.top < vh) $('giant').style.setProperty('--w', `${75 + 50 * clamp((vh - f.top) / (f.height * 1.1))}%`);
}
addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', () => { measure(); onScroll(); }); document.addEventListener('visibilitychange', onScroll);

/* Labels that live in the city */
function makePins() {
  const add = (cls, stop, at, ...kids) => { const n = el('div', { className: cls }, ...kids); pins.append(n); world.pins.push({ n, at, stop }); }; world.pins = [];
  for (const [floor, c] of (small ? [[2, 0], [3, 1]] : [[3, 2], [2, 0], [1, 2]])) {
    const k = floor * world.p.cols + c, who = world.units[k]?.who; if (!(who >= 0)) continue; const ps = before.people[who];
    add('pin', 1, () => world.windowAt(k), el('b', {}, `Can publish ${plural(ps.length, 'package')}`, el('span', {}, ps.slice(0, 2).join(', ') + (ps.length > 2 ? ', …' : ''))));
  }
  for (const a of world.apps) add('tag', 2, () => a.top, el('span', {}, el('strong', {}, num(a.strangers)), a.name));
  add('tag', 2, () => world.crown(), el('span', {}, el('strong', {}, String(before.strangers)), 'This app'));
}
let lastDawn = -1;
function onFrame() {
  for (const p of world.pins ?? []) {
    const o = Math.max(0, 1 - Math.abs(world.viewNow - p.stop) * 3.2); if (p.o !== o) { p.n.style.opacity = o; p.n.style.visibility = o ? 'visible' : 'hidden'; p.o = o; }
    if (o) { const s = world.screen(p.at()); if (p.stop === 2) { s.x = clamp(s.x, 48, world.w - 48); s.y = Math.max(s.y, small ? 118 : 60); } else p.n.classList.toggle('flip', s.x > world.w - 220); p.n.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px)`; }
  }
  const t = custom ? 0 : clamp((world.e - 0.02) / 0.34), n = String(Math.round(before.strangers - (before.strangers - after.strangers) * t));
  if ($('out-n').textContent !== n) { $('out-n').textContent = n; $('out-h').style.setProperty('--w', `${75 + 40 * t}%`); }
  if (Math.abs(world.dawn - lastDawn) > 0.01) { lastDawn = world.dawn; story.classList.toggle('morning', world.dawn > 0.5); $('nav').classList.toggle('dark', world.dawn > 0.5 && !$('nav').classList.contains('paper')); }
}
story.addEventListener('pointermove', (e) => {
  if (!world || e.pointerType === 'touch') return; const b = stage.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; world.pointer.x = (x / b.width) * 2 - 1; world.pointer.y = (y / b.height) * 2 - 1;
  const hit = !e.target.closest('form, button') && (world.viewNow < 1.4 || world.viewNow > 2.7) ? world.pick(x, y) : null; world.hot = hit?.k ?? -1; tip.hidden = !hit; if (!hit) return;
  let names = people[hit.who]; if (evicting) names = names.filter((p) => stays.has(p)); const more = names.length - 6;
  tip.replaceChildren(el('b', {}, `This person can publish ${plural(names.length, 'package')}`), el('span', {}, names.slice(0, 6).join(', ') + (more > 0 ? ` and ${more} more` : '')));
  tip.style.left = `${clamp(x, 150, b.width - 155)}px`; tip.style.top = `${Math.max(130, y)}px`;
});
story.addEventListener('pointerleave', () => { if (world) { world.hot = -1; world.pointer.x = world.pointer.y = 0; } tip.hidden = true; });

if (small) $('pkg').placeholder = 'An npm package';
sample(); measure(); onScroll();
document.fonts.load('800 40px "Mona Sans"').finally(() => {
  try {
    world = new World($('city-view'), { calm, small }); world.build(before.app, before.people, remain); world.towers(DATA.real.apps); makePins(); world.onFrame = onFrame;
    measure(); onScroll(); world.viewNow = world.view; world.render(); story.classList.add('ready'); if (location.hash === '#film') window.world = world;
  } catch (e) { console.warn('The 3D view needs WebGL 2. Showing a still picture instead.', e); world = null; }
});

/* Count any package */
async function count(label, work) {
  busy?.abort(); const mine = (busy = new AbortController());
  custom = true; $('again').hidden = false; $('or-note').hidden = true; submit.textContent = 'Counting'; shown = 0; headline(0, label); let last = 0;
  if (world) { people = []; world.build(label, [[]], null); world.units[0].who = -1; }
  say(`Asking npm who can publish ${label} and everything it installs.`);
  const onProgress = ({ people: p }) => { const t = performance.now(); if (mine.signal.aborted || t - last < 120) return; last = t; headline(p.length, label); };
  try {
    const r = await work({ onProgress, signal: mine.signal }); if (mine.signal.aborted) return;
    const name = r.name ?? label, top = Math.max(0, ...r.people.map((p) => p.length)); people = r.people; headline(r.people.length, name);
    if (world) { world.born = calm ? undefined : world.time; world.bornFor = Math.min(2.4, 0.6 + r.people.length / 160); world.build(name, r.people, null); if (calm) world.render(); }
    say(`${r.capped ? `These are only the first ${num(r.packages)} packages, so the real number is higher.` : r.packages === 1 ? 'It is a single package that installs nothing else.' : `That is ${num(r.packages)} packages in all.`}${top > 1 ? ` The busiest person can publish ${num(top)} of them.` : ''}`);
  } catch (e) { if (!mine.signal.aborted) { sample(); say(e instanceof TypeError ? 'The npm registry could not be reached. Check your connection, then try again.' : e.message); } }
  finally { if (busy === mine || !busy) submit.textContent = 'Count them'; }
}
$('scan').onsubmit = (e) => { e.preventDefault(); const name = $('pkg').value.trim() || 'express'; if (!/^(@[\w.~-]+\/)?[\w.~-]+$/.test(name)) return say('That is not a package name. Try one like express or @babel/core.'); $('pkg').value = name; count(name, (o) => countPackage(name, o)); };
$('again').onclick = () => { $('pkg').value = ''; sample(); };
const openLock = async (file) => { if (file) { const text = await file.text(); count('your app', (o) => countLock(text, o)); } };
$('lock').onchange = (e) => { openLock(e.target.files[0]); e.target.value = ''; };
story.addEventListener('dragover', (e) => e.preventDefault()); story.addEventListener('drop', (e) => { e.preventDefault(); openLock(e.dataTransfer.files[0]); });

$('copy').onclick = async () => { try { await navigator.clipboard.writeText($('cmd').textContent); $('copy').textContent = 'Copied'; } catch { getSelection().selectAllChildren($('cmd')); $('copy').textContent = 'Selected'; } setTimeout(() => ($('copy').textContent = 'Copy'), 1800); };
