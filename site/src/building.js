/** An apartment block with one window per person who can publish into an app. */
const C = {
  left: '#2A3BB0', right: '#1D2A8C', roof: '#6E84FF', roofIn: '#4B61E6', parapet: '#8A9CFF', lobbyL: '#22329C', lobbyR: '#17237A',
  frame: '#131C63', off: '#141E6B', slat: '#1F2C8E', figure: '#1A2369', red: '#FF5436', paper: '#F4F5FC',
  lit: ['#FFD35C', '#FFC640', '#FFDE85', '#FFCF50'], screen: '#CFE0FF',
};
const CW = 40, CH = 46, LOBBY = 62, KX = 0.86, KY = 0.43;
const ease = (a, b, k) => a + (b - a) * k;
const hash = (n) => { let t = (n + 1) * 0x9e3779b1 >>> 0; t ^= t >>> 15; t = Math.imul(t, 0x85ebca6b) >>> 0; return (t ^ (t >>> 13)) >>> 0; };

export function plan(n) {
  if (n <= 0) return { l: 2, r: 1, floors: 1 };
  const cols = Math.max(3, Math.min(22, Math.round(Math.sqrt(n * 0.72))));
  const l = Math.ceil(cols * 0.58), r = Math.max(1, cols - l);
  return { l, r, floors: Math.max(2, Math.ceil(n / (l + r))) };
}

export class Building {
  constructor(canvas, { calm = false, onHover, scale = 0 } = {}) {
    this.fixed = scale; this.walkers = [];
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.calm = calm; this.onHover = onHover;
    this.units = []; this.name = ''; this.l = 2; this.r = 1; this.floors = 1; this.shown = { floors: 1, scale: 0, x: 0, y: 0 };
    this.pointer = null; this.visible = false; this.last = 0; this.dirty = true;
    new ResizeObserver(() => this.resize()).observe(canvas);
    new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible) this.loop(); }).observe(canvas);
    if (onHover) {
      canvas.addEventListener('pointermove', (e) => { const b = canvas.getBoundingClientRect(); this.pointer = { x: e.clientX - b.left, y: e.clientY - b.top }; this.hover(e); });
      canvas.addEventListener('pointerleave', () => { this.pointer = null; onHover(null); });
    }
    this.resize();
  }
  resize() {
    const b = this.canvas.getBoundingClientRect(); if (!b.width) return;
    const d = Math.min(devicePixelRatio || 1, 2);
    this.w = b.width; this.h = b.height; this.canvas.width = Math.round(b.width * d); this.canvas.height = Math.round(b.height * d); this.d = d;
    this.shown.scale = 0; this.loop();
  }
  /** people: arrays of package names. Windows light up in a shuffled order. */
  set(name, people, { instant = false } = {}) {
    this.name = name;
    Object.assign(this, plan(people.length));
    const now = performance.now(), cells = this.cells(people.length);
    this.units = people.map((packages, i) => ({ packages, seed: hash(i * 7 + people.length), cell: cells[i], at: { ...cells[i] }, on: instant || this.calm ? 1 : 0, born: now + (instant ? 0 : (hash(i) % 1000) * Math.min(1.6, 0.35 + people.length / 260)), gone: 0 }));
    if (instant || this.calm) this.shown.floors = this.floors;
    this.loop();
  }
  /** Add people while a live count is running. */
  grow(name, people) {
    this.name = name;
    const p = plan(people.length), now = performance.now();
    Object.assign(this, p);
    const cells = this.cells(people.length);
    people.forEach((packages, i) => {
      const u = this.units[i];
      if (u) { u.packages = packages; u.cell = cells[i]; } else this.units.push({ packages, seed: hash(i * 7), cell: cells[i], at: { ...cells[i] }, on: 0, born: now + (i % 12) * 18, gone: 0 });
    });
    this.loop();
  }
  cells(n) {
    const total = this.l + this.r, order = Array.from({ length: n }, (_, i) => i).sort((a, b) => hash(a * 13 + 5) - hash(b * 13 + 5)), out = [];
    order.forEach((who, k) => (out[who] = { f: Math.floor(k / total), c: k % total }));
    return out;
  }
  /** Lights out for these units, then the building closes the gaps. */
  async evict(match) {
    const leaving = this.units.filter((u) => match(u.packages)), now = performance.now(), step = this.calm ? 0 : 70;
    leaving.forEach((u, i) => (u.gone = now + i * step));
    if (!this.calm) this.walkers = leaving.map((u, i) => ({ seed: u.seed, born: now + 500 + i * 600 }));
    this.loop();
    await new Promise((r) => setTimeout(r, leaving.length * step + (this.calm ? 0 : 900)));
    this.units = this.units.filter((u) => !leaving.includes(u));
    const total = this.l + this.r;
    this.units.sort((a, b) => a.cell.f - b.cell.f || a.cell.c - b.cell.c).forEach((u, k) => (u.cell = { f: Math.floor(k / total), c: k % total }));
    this.floors = Math.max(1, Math.ceil(this.units.length / total));
    this.loop();
  }
  width(k) { return ((this.l + this.r) * CW * KX + 28) * k; }
  height(k) { return ((this.l + this.r) * CW * KY + this.floors * CH + LOBBY + 44) * k; }
  fit() {
    if (this.fixed) return { scale: this.fixed, x: this.l * CW * KX * this.fixed + 14 * this.fixed + (this.w - this.width(this.fixed)) / 2, y: this.h - 26 * this.fixed };
    const W = (this.l + this.r) * CW * KX, up = Math.max(this.l, this.r) * CW * KY, H = this.shown.floors * CH + LOBBY;
    const roof = (this.l + this.r) * CW * KY, sign = 92, top = H + roof + sign, padX = this.w * 0.05;
    const scale = Math.min((this.w - padX * 2) / (W + 60), (this.h * 0.94) / (top + 46), 2.4);
    return { scale, x: this.w / 2 + ((this.l - this.r) * CW * KX * scale) / 2, y: this.h * 0.97 - 34 * scale, up };
  }
  loop() { if (!this.raf && this.visible !== false) this.raf = requestAnimationFrame((t) => { this.raf = 0; this.frame(t); }); }
  frame(t) {
    const s = this.shown, dt = Math.min(50, t - this.last || 16); this.last = t;
    const k = this.calm ? 1 : 1 - Math.exp(-dt / 170);
    s.floors = ease(s.floors, this.floors, k);
    const f = this.fit();
    if (!s.scale) Object.assign(s, { scale: f.scale, x: f.x, y: f.y });
    s.scale = ease(s.scale, f.scale, k); s.x = ease(s.x, f.x, k); s.y = ease(s.y, f.y, k);
    let busy = Math.abs(s.floors - this.floors) > 0.003 || Math.abs(s.scale - f.scale) > 0.0005 || Math.abs(s.x - f.x) > 0.2;
    for (const u of this.units) {
      const target = u.gone ? (t > u.gone ? 0 : 1) : t > u.born ? 1 : 0;
      u.on = this.calm ? target : ease(u.on, target, 1 - Math.exp(-dt / 90));
      u.at.f = ease(u.at.f, u.cell.f, k); u.at.c = ease(u.at.c, u.cell.c, k);
      if (Math.abs(u.on - target) > 0.01 || (!u.gone && t < u.born) || (u.gone && t < u.gone) || Math.abs(u.at.f - u.cell.f) > 0.005) busy = true;
    }
    this.walkers = this.walkers.filter((w) => t - w.born < 9000); if (this.walkers.length) busy = true;
    this.draw(t);
    if (this.visible && (busy || (this.pointer && !this.calm))) this.loop();
  }
  face(side) {
    const { scale: k, x, y } = this.shown, d = this.d, H = this.shown.floors * CH + LOBBY;
    // u runs left to right along the wall, v runs down from the roof line
    if (side === 'l') return [KX * k * d, KY * k * d, 0, k * d, (x - this.l * CW * KX * k) * d, (y - this.l * CW * KY * k - H * k) * d];
    return [KX * k * d, -KY * k * d, 0, k * d, x * d, (y - H * k) * d];
  }
  draw(t) {
    const c = this.ctx, { scale: k, x, y, floors } = this.shown, d = this.d, H = floors * CH + LOBBY;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const L = this.l * CW, R = this.r * CW, P = (a, b, z) => [(x + (b - a) * KX * k) * d, (y - (a + b) * KY * k - z * k) * d];
    const poly = (color, ...pts) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.fillStyle = color; c.fill(); };
    c.setTransform(1, 0, 0, 1, 0, 0);
    // pavement and shadow
    poly('rgba(19,28,99,.22)', P(-26, -26, 0), P(L + 26, -26, 0), P(L + 26, R + 26, 0), P(-26, R + 26, 0));
    poly('rgba(19,28,99,.26)', P(0, 0, 0), P(-40, 70, 0), P(-40, R + 70, 0), P(0, R, 0));
    // roof
    poly(C.roof, P(0, 0, H), P(L, 0, H), P(L, R, H), P(0, R, H));
    poly(C.roofIn, P(6, 6, H), P(L - 6, 6, H), P(L - 6, R - 6, H), P(6, R - 6, H));
    this.roofThings(poly, P, L, R, H, c);
    for (const side of ['l', 'r']) {
      const m = this.face(side), len = side === 'l' ? L : R, off = side === 'l' ? 0 : this.l;
      c.setTransform(...m);
      c.fillStyle = side === 'l' ? C.left : C.right; c.fillRect(0, 0, len + 0.6, H);
      c.fillStyle = side === 'l' ? C.parapet : C.roofIn; c.fillRect(0, -5, len, 5);
      c.fillStyle = side === 'l' ? C.lobbyL : C.lobbyR; c.fillRect(0, H - LOBBY, len, LOBBY);
      c.fillStyle = 'rgba(255,255,255,.07)';
      for (let f = 1; f < floors; f++) c.fillRect(0, f * CH - 0.6 + (floors % 1) * 0, len, 1.2);
      this.lobby(c, side, len, H);
      c.save(); c.beginPath(); c.rect(0, 0, len, H); c.clip();
      const cols = side === 'l' ? this.l : this.r;
      for (let f = 0; f < Math.ceil(floors - 0.02); f++) for (let q = 0; q < cols; q++) this.blank(c, q * CW, H - LOBBY - (f + 1) * CH);
      for (const u of this.units) {
        const col = u.at.c - off;
        if (col < -0.5 || col >= cols - 0.5) continue;
        this.window(c, u, col * CW, H - LOBBY - (u.at.f + 1) * CH, m, t);
      }
      c.restore();
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    for (const w of [...this.walkers].reverse()) this.walk(c, P, w, t);
  }
  /** Someone leaves by the front door with one suitcase. */
  walk(c, P, w, t) {
    const age = (t - w.born) / 1000; if (age < 0) return;
    const R = this.r * CW, out = Math.min(age * 34, 24), along = Math.max(0, age - 0.7) * 34, b = Math.max(21, R / 2) + along, far = R + 150;
    if (b > far) return;
    const k = this.shown.scale * this.d, [x, y] = P(-out, b, 0), step = Math.sin(age * 9 + w.seed), s = k * (0.95 + (w.seed % 5) * 0.04);
    c.save(); c.globalAlpha = Math.min(1, age * 5, (far - b) / 50); c.translate(x, y - Math.abs(step) * 1.6 * k); c.scale(s, s);
    c.fillStyle = 'rgba(19,28,99,.25)'; c.beginPath(); c.ellipse(0, 1 + Math.abs(step) * 1.6, 9, 3.4, 0, 0, 7); c.fill();
    c.strokeStyle = C.frame; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-1.5, -11); c.lineTo(-1.5 + step * 4, 0); c.moveTo(1.5, -11); c.lineTo(1.5 - step * 4, 0); c.stroke();
    c.fillStyle = [C.figure, '#3C50CF', '#FFC640', C.red][w.seed % 4]; c.beginPath(); c.roundRect(-5.6, -27, 11.2, 18, [5.5, 5.5, 2, 2]); c.fill();
    c.fillStyle = C.frame; c.beginPath(); c.arc(1, -32, 4.6, 0, 7); c.fill();
    c.fillStyle = w.seed % 4 === 3 ? '#FFC640' : C.red; c.fillRect(5, -13 + step, 11, 8.5); c.strokeStyle = C.frame; c.lineWidth = 1.3; c.strokeRect(8.4, -15.4 + step, 4.2, 2.6);
    c.restore();
  }
  roofThings(poly, P, L, R, H, c) {
    const box = (a, b, w, dd, h, top, le, ri) => { poly(top, P(a, b, H + h), P(a + w, b, H + h), P(a + w, b + dd, H + h), P(a, b + dd, H + h)); poly(le, P(a, b, H), P(a + w, b, H), P(a + w, b, H + h), P(a, b, H + h)); poly(ri, P(a, b, H), P(a, b + dd, H), P(a, b + dd, H + h), P(a, b, H + h)); };
    const tank = ['#8A9CFF', '#3C50CF', '#2A3BB0'];
    if (!this.name) {
      // big roofs get lift housings, vents and the odd red water tank, back to front
      const n = Math.round((L * R) / 26000) + 1;
      for (let i = n; i-- > 0;) { const h = hash(i * 31 + L), a = 24 + ((i + 0.2 + (h % 60) / 100) / n) * (L - 110), b = 20 + ((h >>> 9) % 100) / 100 * (R - 90), red = i === 1; if (a > 14 && b > 14) box(a, b, red ? 34 : 40 + (h % 26), red ? 34 : 30 + ((h >>> 5) % 24), 26 + (h % 34), ...(red ? ['#FF8069', '#FF5436', '#C93A20'] : tank)); }
    } else if (R > 60) box(L - 34, R - 34, 26, 26, 22, ...tank);
    // rooftop sign, facing the street on the left
    const text = this.name; if (!text) return;
    const d = this.d, { scale: k } = this.shown, size = Math.max(18, Math.min(74, (L * 1.4) / Math.max(4, text.length * 0.62)));
    const o = P(L - 6, 8, H + 15);
    c.strokeStyle = '#131C63'; c.lineWidth = 2.2 * k * d; c.beginPath();
    for (let i = 0; i <= 3; i++) { const a = 10 + ((L - 26) * i) / 3; c.moveTo(...P(a, 8, H)); c.lineTo(...P(a, 8, H + 18)); } c.stroke();
    c.setTransform(KX * k * d, KY * k * d, 0, k * d, o[0], o[1]);
    c.font = `800 ${size}px "Anybody"`; try { c.fontStretch = 'semi-expanded'; } catch {}
    const w = c.measureText(text).width, fit = Math.min(1, (L - 10) / w);
    c.scale(fit, 1); c.fillStyle = '#131C63'; c.fillText(text, 2, 2.4); c.fillStyle = C.paper; c.fillText(text, 0, 0);
    c.setTransform(1, 0, 0, 1, 0, 0);
  }
  lobby(c, side, len, H) {
    const top = H - LOBBY;
    if (side === 'r') {
      const w = 30, x = Math.max(6, len / 2 - w / 2);
      c.fillStyle = C.red; c.beginPath(); c.moveTo(x - 7, top + 13); c.lineTo(x + w + 7, top + 13); c.lineTo(x + w + 7, top + 20); c.lineTo(x - 7, top + 20); c.fill();
      c.fillStyle = '#FFD35C'; c.fillRect(x, top + 22, w, LOBBY - 22); c.fillStyle = '#131C63'; c.fillRect(x + w / 2 - 0.8, top + 22, 1.6, LOBBY - 22);
      c.fillRect(x + w / 2 - 5, top + 42, 2, 7); c.fillRect(x + w / 2 + 3, top + 42, 2, 7);
    } else for (let i = 0; i < this.l; i++) { c.fillStyle = '#17237A'; c.fillRect(i * CW + 6, top + 16, CW - 12, 26); c.fillStyle = 'rgba(255,211,92,.16)'; c.fillRect(i * CW + 6, top + 16, CW - 12, 26); }
  }
  blank(c, x, y) {
    c.fillStyle = C.off; c.fillRect(x + 7, y + 8, 26, 31);
    c.fillStyle = C.slat; for (let i = 0; i < 6; i++) c.fillRect(x + 8, y + 10 + i * 5, 24, 1.6);
  }
  window(c, u, x, y, m, t) {
    const X = x + 7, Y = y + 8, W = 26, HH = 31, h = u.seed, on = u.on;
    c.fillStyle = C.frame; c.fillRect(X - 1.4, Y - 1.4, W + 2.8, HH + 2.8);
    if (on < 0.02 && !u.gone) return this.blank(c, x, y);
    c.save(); c.beginPath(); c.rect(X, Y, W, HH); c.clip();
    c.fillStyle = C.lit[h % 4]; c.fillRect(X, Y, W, HH);
    const kind = (h >>> 3) % 7, flip = (h >>> 6) & 1 ? 1 : -1;
    let lean = 0, bob = 0;
    if (this.pointer) {
      const px = (m[0] * (X + W / 2) + m[4]) / this.d, py = (m[1] * (X + W / 2) + m[3] * (Y + 12) + m[5]) / this.d, dx = this.pointer.x - px, dy = this.pointer.y - py;
      const near = Math.max(0, 1 - Math.hypot(dx, dy) / 420);
      lean = Math.max(-1, Math.min(1, dx / 160)) * (0.4 + near) * 2.6; bob = Math.max(-1, Math.min(1, dy / 200)) * near * 1.6;
    }
    if (kind === 1) { c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.moveTo(X + (flip > 0 ? 5 : 21), Y); c.lineTo(X + (flip > 0 ? 0 : 16), Y + 9); c.lineTo(X + (flip > 0 ? 10 : 26), Y + 9); c.fill(); }
    if (kind === 5) { c.fillStyle = '#2F7A5B'; const q = X + (flip > 0 ? 21 : 5); for (const [a, b] of [[-3, 18], [0, 15], [3, 18]]) { c.beginPath(); c.ellipse(q + a, Y + b + 3, 2, 5, a * 0.14, 0, 7); c.fill(); } c.fillStyle = C.red; c.fillRect(q - 3, Y + 26, 6, 6); }
    // the person
    const cx = X + W / 2 + flip * [0, 3, -4, 1, 0, -4, 3][kind], s = 0.92 + ((h >>> 8) % 5) * 0.05, hy = Y + 15 + ((h >>> 11) % 4) - (kind === 3 ? -2 : 0);
    c.fillStyle = C.figure;
    c.beginPath(); c.roundRect(cx - 8.4 * s, hy + 6.4 * s, 16.8 * s, 24, [7 * s, 7 * s, 0, 0]); c.fill();
    const headX = cx + lean, headY = hy + bob;
    c.beginPath(); c.arc(headX, headY, 5.2 * s, 0, 7); c.fill();
    const hair = (h >>> 14) % 5;
    if (hair === 1) { c.beginPath(); c.roundRect(headX - 6 * s, headY - 4 * s, 12 * s, 12 * s, 5); c.fill(); }
    if (hair === 2) { c.beginPath(); c.arc(headX + 1.5, headY - 5.6 * s, 2.7 * s, 0, 7); c.fill(); }
    if (hair === 3) { c.fillRect(headX - 6 * s, headY - 3.4 * s, 12 * s, 2); c.beginPath(); c.arc(headX, headY - 2.4 * s, 5.4 * s, Math.PI, 0); c.fill(); }
    if (hair === 4) { c.beginPath(); c.arc(headX, headY - 1.4, 6.3 * s, Math.PI * 0.95, Math.PI * 0.05); c.fill(); }
    if (kind === 3) { c.fillStyle = '#131C63'; c.fillRect(cx - 8, Y + 22, 16, 10); c.fillStyle = C.screen; c.fillRect(cx - 6.6, Y + 23.4, 13.2, 7); }
    if (kind === 2) { c.fillStyle = 'rgba(255,84,54,.85)'; c.fillRect(flip > 0 ? X + 18 : X, Y, 8, HH); c.fillStyle = 'rgba(19,28,99,.18)'; for (let i = 0; i < 3; i++) c.fillRect((flip > 0 ? X + 18 : X) + 1.4 + i * 2.7, Y, 0.9, HH); }
    if (kind === 4) { c.fillStyle = 'rgba(19,28,99,.32)'; for (let i = 0; i < 5; i++) c.fillRect(X, Y + i * 3, W, 1.1); }
    if (on < 0.99) {
      // a shutter rolls down
      const drop = HH * (1 - on); c.fillStyle = C.off; c.fillRect(X, Y, W, drop); c.fillStyle = C.slat; for (let q = drop - 3; q > 0; q -= 5) c.fillRect(X + 1, Y + q, W - 2, 1.6);
    }
    c.restore();
    if (u.gone && t > u.gone) { c.save(); c.translate(X + W / 2, Y + 15); c.rotate(-0.08 + ((h >>> 5) % 9) * 0.02); c.fillStyle = C.red; c.fillRect(-7, -8, 14, 16); c.fillStyle = '#fff'; c.fillRect(-4.5, -5, 9, 1.8); c.fillRect(-4.5, -1.6, 9, 1.2); c.fillRect(-4.5, 1.2, 6, 1.2); c.restore(); }
    else if (this.hot === u) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(X - 2, Y - 2, W + 4, HH + 4); }
  }
  hover(e) {
    const H = this.shown.floors * CH + LOBBY, px = this.pointer.x * this.d, py = this.pointer.y * this.d; let hit = null;
    for (const side of ['l', 'r']) {
      const [a, b, , dd, ex, fy] = this.face(side), u = (px - ex) / a, v = (py - fy - b * u) / dd, cols = side === 'l' ? this.l : this.r;
      if (u < 0 || u > cols * CW) continue;
      const col = Math.floor(u / CW) + (side === 'l' ? 0 : this.l), f = Math.floor((H - LOBBY - v) / CH);
      hit = this.units.find((q) => q.cell.c === col && q.cell.f === f && !q.gone) ?? null; if (hit) break;
    }
    if (hit !== this.hot) { this.hot = hit; }
    this.onHover(hit, e); this.loop();
  }
}
