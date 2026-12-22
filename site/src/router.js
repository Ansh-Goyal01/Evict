/** Screens. Every one has its own address, so the browser's Back button always returns to the one before. */
import { $, calm } from './dom.js';

export const SCENES = ['', 'windows', 'city', 'evict'];
const SCREENS = { cases: 'cases', judge: 'judge', bugs: 'bugs-screen', limits: 'limits', run: 'run-screen' }, ORDER = Object.keys(SCREENS);
const TITLES = { '': 'Evict: fewer strangers in your code', windows: 'Meet the strangers', city: 'The neighbours', evict: 'The eviction', cases: 'Case files', judge: 'Try the Judge', bugs: 'Planted bugs', limits: 'Limits', run: 'Run it' };
const EASE = 'cubic-bezier(.65, 0, .15, 1)', wait = (ms) => new Promise((r) => setTimeout(r, ms));
const parse = () => { const r = location.hash.replace(/^#\/?/, '').split('/')[0]; return SCENES.includes(r) || r in SCREENS ? r : ''; };

let route = null, depth = 0, home = null, turn = 0, playing = []; const opened = new Map(), cameFrom = new Map();
export const onOpen = (name, fn) => opened.set(name, fn);
export const here = () => route;

export function go(to) {
  if (to === route) return; cameFrom.set(route, document.activeElement); history.pushState({ depth: ++depth }, '', `#/${to}`); show(to);
}
export function back() { if (depth > 0) history.back(); else go(''); }

const screen = (r) => $(SCREENS[r]), inside = (r) => r in SCREENS;
const animate = (el, frames, ms, easing = EASE) => { const a = el.animate(frames, { duration: ms, easing, fill: 'both' }); playing.push(a); return a.finished.catch(() => {}); };
const settle = () => { for (const a of playing) a.cancel(); playing = []; };
const inset = (r) => `inset(${Math.max(0, r.top)}px ${Math.max(0, innerWidth - r.right)}px ${Math.max(0, innerHeight - r.bottom)}px ${Math.max(0, r.left)}px round 3px)`, OPEN = 'inset(0px 0px 0px 0px round 0px)';

function dress(r) {
  const nav = $('nav'), el = inside(r) ? screen(r) : null; document.title = r ? `${TITLES[r]} | Evict` : TITLES['']; nav.dataset.tone = el ? el.dataset.tone : 'scene'; nav.classList.remove('open'); $('menu').setAttribute('aria-expanded', 'false'); $('back').hidden = r === '';
  for (const a of nav.querySelectorAll('nav a')) a.getAttribute('href') === `#/${r}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
}
async function show(to) {
  const from = route, mine = ++turn, first = from === null, still = first || calm, live = () => mine === turn; route = to; settle();
  for (const r of ORDER) { const el = screen(r), on = r === to || r === from; el.hidden = !on; el.inert = r !== to; el.style.zIndex = r === to ? 3 : 2; el.classList.remove('lamp'); }
  $('story').inert = inside(to); dress(to);
  const a = !first && inside(from) ? screen(from) : null, b = inside(to) ? screen(to) : null;
  if (!b) { home.scene(SCENES.indexOf(to), first); home.wake(); }
  if (b && !a) {
    // through a lit window, into the room behind it
    if (!still) {
      b.style.clipPath = 'inset(50%)'; home.wake(); home.dive(1); await wait(430); if (!live()) return; b.style.clipPath = ''; b.classList.add('lamp'); await animate(b, [{ clipPath: inset(home.window()) }, { clipPath: OPEN }], 640); if (!live()) return; }
    else home.dive(1, true);
    b.style.clipPath = ''; b.classList.remove('lamp'); home.sleep();
  } else if (a && !b) {
    // and back out of it
    a.style.zIndex = 3; home.dive(1, true); if (!still) { const out = animate(a, [{ clipPath: OPEN, opacity: 1 }, { clipPath: inset(home.window()), opacity: 1, offset: 0.92 }, { clipPath: inset(home.window()), opacity: 0 }], 560); await wait(330); if (!live()) return; home.dive(0); await out; if (!live()) return; } else home.dive(0, true);
    a.hidden = true;
  } else if (a && b && !still) {
    // between rooms, take the lift
    const up = ORDER.indexOf(to) > ORDER.indexOf(from) ? 1 : -1; await Promise.all([animate(a, [{ transform: 'none' }, { transform: `translateY(${-up * 100}%)` }], 620), animate(b, [{ transform: `translateY(${up * 100}%)` }, { transform: 'none' }], 620)]); if (!live()) return; a.hidden = true;
  } else if (a) a.hidden = true;
  if (b) { home.dive(1); home.sleep(); }
  settle(); if (first) return b && opened.get(to)?.();
  const old = cameFrom.get(to); cameFrom.delete(to); if (old?.isConnected && old !== document.body && !old.closest('[inert]') && !old.closest('nav')) old.focus({ preventScroll: true }); else (b ?? home.focus()).focus({ preventScroll: true });
  if (b) opened.get(to)?.();
}
export function start(h) {
  home = h; history.replaceState({ depth: 0 }, '', location.href);
  addEventListener('popstate', (e) => { if (e.state) depth = e.state.depth; else history.replaceState({ depth: ++depth }, '', location.href); const to = parse(); if (to !== route) show(to); });
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#/"]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); go(a.getAttribute('href').slice(2)); });
  $('back').onclick = back; $('menu').onclick = () => { const on = $('nav').classList.toggle('open'); $('menu').setAttribute('aria-expanded', String(on)); };
  addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if ($('nav').classList.contains('open')) $('menu').click(); else if (inside(route)) back(); });
  show(parse());
}
