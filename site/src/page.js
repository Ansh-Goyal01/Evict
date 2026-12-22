import DATA from 'evict:data';
import { World } from './world/world.js';
import { clamp } from './world/plan.js';
import { countLock, countPackage } from './registry.js';
import { $, calm, el, num, plural, small } from './dom.js';
import { SCENES, go as open, here, start } from './router.js';
import './cases.js';
import './bench.js';
import './results.js';

const list = (xs) => new Intl.ListFormat('en', { type: 'conjunction' }).format(xs);
const paras = (box, ...ps) => box.replaceChildren(...ps.map((p) => el('p', {}, p)));

/* The city */
const { before, after, evicted } = DATA, stays = new Set(after.people.flat()), remain = (ps) => ps.some((p) => stays.has(p));
const written = DATA.cases.filter((c) => c.accepted), lines = written.reduce((n, c) => n + c.rounds.at(-1).lines, 0), tried = written.reduce((n, c) => n + c.rounds.at(-1).random, 0);
const story = $('story'), stage = $('stage'), scenes = [...story.querySelectorAll('.ch')], h1 = $('count'), tip = $('tip'), pins = $('pins'), submit = document.querySelector('#scan button');
let world = null, custom = false, busy = null, people = before.people, evicting = false;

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
  go.textContent = `Evict ${evicted.length} packages`; go.hidden = evicting; $('proof').hidden = $('undo').hidden = !evicting;
}
function evict(on) {
  if (on === evicting) return; evicting = on; outText();
  if (world) { world.eTarget = on ? 1 : 0; if (calm) world.render(); } else { $('out-n').textContent = on ? after.strangers : before.strangers; }
}
go.onclick = () => { evict(true); if (!calm) setTimeout(() => $('proof').focus({ preventScroll: true }), 60); else $('proof').focus(); }; $('undo').onclick = () => { evict(false); go.focus({ preventScroll: true }); }; outText();

/* Scenes. A flick, a key, a swipe or a click moves one step. Nothing scrolls. */
const NEXT = ['Meet the strangers', 'See the neighbours', 'Evict some of them'], NAMES = ['Start', 'The strangers', 'The neighbours', 'The eviction']; let at = 0;
NAMES.forEach((n, i) => $('steps').firstElementChild.append(el('li', {}, el('button', { type: 'button', ariaLabel: n, title: n, onclick: () => open(SCENES[i]) }))));
function scene(i, jump) {
  at = i; scenes.forEach((s, k) => { s.classList.toggle('on', k === i); s.inert = k !== i; }); if (custom && i) sample(); if (i < 3) evict(false);
  [...$('steps').querySelectorAll('li button')].forEach((b, k) => (k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'))); $('next').hidden = i === 3; $('next').textContent = NEXT[i] ?? '';
  if (world) { world.view = i; if (jump) world.viewNow = i; if (calm) world.render(); }
}
const move = (d) => { const to = at + d; if (SCENES.includes(here()) && to >= 0 && to < SCENES.length) open(SCENES[to]); };
$('next').onclick = () => move(1);
{
  let sum = 0, last = 0, busyUntil = 0, size = 0;
  story.addEventListener('wheel', (e) => {
    e.preventDefault(); const t = performance.now(), d = e.deltaY * (e.deltaMode ? 30 : 1), fresh = t - last > 140 || Math.abs(d) > size * 1.6 + 8; last = t; size = Math.abs(d);
    if (t < busyUntil || (!fresh && !sum)) return; sum += d; if (Math.abs(sum) < 36) return; move(Math.sign(sum)); sum = 0; busyUntil = t + 900;
  }, { passive: false });
  let y0 = null, x0 = 0; story.addEventListener('touchstart', (e) => { y0 = e.target.closest('input') ? null : e.touches[0].clientY; x0 = e.touches[0].clientX; }, { passive: true });
  story.addEventListener('touchend', (e) => { if (y0 === null) return; const dy = y0 - e.changedTouches[0].clientY, dx = x0 - e.changedTouches[0].clientX, d = Math.abs(dy) > Math.abs(dx) ? dy : dx; if (Math.abs(d) > 48) move(Math.sign(d)); y0 = null; });
  addEventListener('keydown', (e) => { if (!SCENES.includes(here()) || e.target.closest('input, textarea') || e.altKey || e.ctrlKey || e.metaKey) return; const d = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key]; if (d) { e.preventDefault(); move(d); } });
}
let asleep = false; const run = () => { if (world && !calm) !asleep && !document.hidden ? world.start() : world.stop(); };
document.addEventListener('visibilitychange', run);
const middle = () => ({ left: innerWidth / 2 - 90, right: innerWidth / 2 + 90, top: innerHeight / 2 - 125, bottom: innerHeight / 2 + 125 });
const home = {
  scene, focus: () => scenes[at], wake() { asleep = false; story.classList.remove('diving'); run(); }, sleep() { asleep = true; run(); },
  dive(to, now) { story.classList.toggle('diving', to === 1); if (!world) return; world.diveTo = to; if (now) world.dive = to; if (now || calm) world.render(); },
  /** The window the screen opens from, as it stands on screen right now. */
  window() { const r = world?.enterRect(), ok = r && r.right - r.left > 20 && r.left < innerWidth && r.right > 0 && r.bottom > 0 && r.top < innerHeight; return ok ? r : middle(); },
};

/* Labels that live in the city */
function makePins() {
  const add = (cls, stop, at, ...kids) => { const n = el('div', { className: cls }, ...kids); pins.append(n); world.pins.push({ n, at, stop }); }; world.pins = [];
  for (const [floor, c] of (small ? [[2, 0], [3, 1]] : [[3, 2], [2, 0], [2, 3]])) {
    const k = floor * world.p.cols + c, who = world.units[k]?.who; if (!(who >= 0)) continue; const ps = before.people[who];
    add('pin', 1, () => world.windowAt(k), el('b', {}, `Can publish ${plural(ps.length, 'package')}`, el('span', {}, ps.slice(0, 2).join(', ') + (ps.length > 2 ? ', …' : ''))));
  }
  for (const a of world.apps) add('tag', 2, () => a.top, el('span', {}, el('strong', {}, num(a.strangers)), a.name));
  add('tag', 2, () => world.crown(), el('span', {}, el('strong', {}, String(before.strangers)), 'This app'));
}
let lastDawn = -1;
function onFrame() {
  for (const p of world.pins ?? []) {
    const o = Math.max(0, 1 - Math.abs(world.viewNow - p.stop) * 3.2 - world.dive * 6); if (p.o !== o) { p.n.style.opacity = o; p.n.style.visibility = o ? 'visible' : 'hidden'; p.o = o; }
    if (o) { const s = world.screen(p.at()); if (p.stop === 2) { s.x = clamp(s.x, 48, world.w - 48); s.y = Math.max(s.y, small ? 118 : 60); } else p.n.classList.toggle('flip', s.x > world.w - 220); p.n.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px)`; }
  }
  const t = custom ? 0 : clamp((world.e - 0.02) / 0.34), n = String(Math.round(before.strangers - (before.strangers - after.strangers) * t));
  if ($('out-n').textContent !== n) { $('out-n').textContent = n; $('out-h').style.setProperty('--w', `${75 + 40 * t}%`); }
  if (Math.abs(world.dawn - lastDawn) > 0.01) { lastDawn = world.dawn; story.classList.toggle('morning', world.dawn > 0.5); $('nav').classList.toggle('dawn', world.dawn > 0.5); }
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
sample(); start(home);
// Someone who lands straight on another screen should not wait for the city to be built.
document.fonts.load('800 40px "Mona Sans"').then(() => asleep && new Promise((r) => setTimeout(r, 1500))).finally(() => {
  try {
    world = new World($('city-view'), { calm, small }); world.build(before.app, before.people, remain); world.towers(DATA.real.apps); makePins(); world.onFrame = onFrame;
    world.view = world.viewNow = at; if (asleep) home.dive(1, true); else world.render(); story.classList.add('ready'); if (location.search === '?film') window.world = world; run();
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
