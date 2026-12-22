/** The city: one lit window for every person who can publish into an app. */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CW, FH, LOBBY, clamp, hash, homes, mix, plan, rand, step } from './plan.js';
import * as GLSL from './shaders.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), col = (h) => new THREE.Color(h);
const NIGHT = { top: col('#0a1140'), mid: col('#333a92'), low: col('#d0788f'), fog: col('#262c70'), sun: col('#8c9bff'), key: 1.7, hemi: 1.15, ground: col('#0e1338'), expo: 1.0 };
const DAWN = { top: col('#4f86f2'), mid: col('#a9c6ff'), low: col('#ffc894'), fog: col('#d9d6f4'), sun: col('#ffa94f'), key: 9.5, hemi: 1.7, ground: col('#7a80a8'), expo: 1.0 };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), QR = new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), Math.PI / 2), ONE = V3(1, 1, 1);

/** Wall around one window, with a deep reveal, a frame and a stone sill. */
function cellGeometry(simple) {
  const w = CW, h = FH, ww = 0.40, hh = 0.55, cy = 0.02, s = new THREE.Shape(), o = new THREE.Path();
  s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2); s.lineTo(-w / 2, h / 2);
  o.moveTo(-ww, cy - hh); o.lineTo(-ww, cy + hh); o.lineTo(ww, cy + hh); o.lineTo(ww, cy - hh); s.holes.push(o);
  const wall = new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: false }); wall.translate(0, 0, -0.24);
  if (simple) return { wall, trim: null };
  const part = (a, b, c, x, y, z) => { const g = new THREE.BoxGeometry(a, b, c); g.translate(x, y, z); return g; };
  const trim = mergeGeometries([part(ww * 2 + 0.22, 0.07, 0.16, 0, cy - hh - 0.03, 0.03), part(ww * 2 + 0.12, 0.06, 0.07, 0, cy + hh + 0.03, 0.02),
    part(0.045, hh * 2, 0.06, -ww + 0.02, cy, -0.16), part(0.045, hh * 2, 0.06, ww - 0.02, cy, -0.16), part(ww * 2, 0.045, 0.06, 0, cy + hh - 0.02, -0.16), part(ww * 2, 0.045, 0.06, 0, cy - hh + 0.02, -0.16)]);
  return { wall, trim };
}
const paneGeometry = () => { const g = new THREE.PlaneGeometry(0.80, 1.10); g.translate(0, 0.02, -0.17); return g; };

function canvasTexture(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** Brick relief for the walls. */
const brick = () => { const t = canvasTexture(512, 512, (c) => {
  c.fillStyle = '#555'; c.fillRect(0, 0, 512, 512); let i = 0;
  for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) { const g = 165 + (hash(i++) % 60); c.fillStyle = `rgb(${g},${g},${g})`; c.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28); }
}, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.78, 0.78); return t; };

export class World {
  constructor(canvas, { calm = false, small = false } = {}) {
    this.canvas = canvas; this.calm = calm; this.small = small; this.time = 0; this.e = 0; this.eTarget = 0; this.view = 0; this.viewNow = 0; this.dawn = 0; this.dive = this.diveTo = 0; this.pointer = { x: 0, y: 0 }; this.lag = { x: 0, y: 0 }; this.running = false;
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.5;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(24, 1, 1, 900);
    this.u = { uTime: { value: 0 }, uDawn: { value: 0 }, uFogDensity: { value: 0.0062 }, uDetail: { value: 1 }, uFog: { value: col('#000') }, uSkyTop: { value: col('#000') }, uSkyLow: { value: col('#000') } };
    this.scene.fog = new THREE.FogExp2('#000', 0.0062);
    this.lights(); this.sky(); this.materials(); this.street(); this.city();
    this.composer = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: small ? 2 : 4 }));
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass((this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.34, 0.55, 0.9)));
    this.composer.addPass(new OutputPass()); this.composer.addPass((this.lens = new ShaderPass(GLSL.lens))); this.lens.uniforms.uPx.value = new THREE.Vector2(); this.lens.uniforms.uGrade.value = V3(1.3, 0.35, 0.95);
    this.ray = new THREE.Raycaster();
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement); this.resize();
  }
  resize() {
    const b = this.canvas.parentElement.getBoundingClientRect(); if (!b.width) return;
    this.w = b.width; this.h = b.height; const d = Math.min(devicePixelRatio || 1, this.maxRatio ?? (this.small ? 1.75 : 1.6));
    this.renderer.setPixelRatio(d); this.renderer.setSize(b.width, b.height, false); this.composer.setPixelRatio(d); this.composer.setSize(b.width, b.height);
    this.bloom.setSize(b.width * d * 0.5, b.height * d * 0.5); this.lens.uniforms.uPx.value.set(1 / b.width, 1 / b.height); this.camera.aspect = b.width / b.height; if (!this.running) this.render();
  }
  lights() {
    this.hemi = new THREE.HemisphereLight('#8fa0ff', '#1a1d4a', 0.7); this.key = new THREE.DirectionalLight('#8ea0ff', 1.4);
    const k = this.key; k.castShadow = true; k.shadow.mapSize.set(this.small ? 1024 : 2048, this.small ? 1024 : 2048); k.shadow.bias = -0.0004; k.shadow.normalBias = 0.05; k.shadow.radius = 5;
    Object.assign(k.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 160 }); this.scene.add(this.hemi, k, k.target);
    this.lampAt = [V3(4.1, 4.5, 2.6), V3(-8.2, 4.5, 4.4), V3(4.1, 4.5, -11), V3(12.5, 4.5, 4.4)];
    this.lampLights = this.lampAt.slice(0, 3).map((p) => { const l = new THREE.PointLight('#ffb469', 34, 17, 1.8); l.position.copy(p); this.scene.add(l); return l; });
    this.door = new THREE.PointLight('#ffc27a', 13, 9, 1.8); this.scene.add(this.door);
  }
  sky() {
    this.skyU = { uTop: { value: col('#000') }, uMid: { value: col('#000') }, uLow: { value: col('#000') }, uSun: { value: V3(-0.52, 0.07, -0.85) }, uDawn: this.u.uDawn, uFog: this.u.uFog };
    const s = new THREE.Mesh(new THREE.SphereGeometry(700, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: GLSL.skyVertex, fragmentShader: GLSL.skyFragment, uniforms: this.skyU })); this.dome = s; this.scene.add(s);
  }
  materials() {
    const b = brick(), std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, ...o });
    this.mat = { wall: std({ color: '#4458d8', bumpMap: b, bumpScale: 1.4, roughness: 0.74 }), trim: std({ color: '#c9d2ff', roughness: 0.6 }), dark: std({ color: '#141b52', roughness: 0.5 }), roof: std({ color: '#26348f', roughness: 0.95 }), metal: std({ color: '#7f8ac4', roughness: 0.38, metalness: 0.65 }), red: std({ color: '#ff4a2b', roughness: 0.5 }),
      block: std({ color: '#5a66ad', roughness: 0.95, vertexColors: true }), walk: std({ color: '#6f78ad', roughness: 0.92 }), leaf: std({ color: '#2c6b62', roughness: 0.95, flatShading: true }), bark: std({ color: '#3a2f3f' }), skin: std({ color: '#2a2348', roughness: 0.8 }), tower: std({ color: '#4356c4', roughness: 0.85 }), lampHead: new THREE.MeshBasicMaterial({ color: col('#ffc27a').multiplyScalar(2.6) }), lit: new THREE.MeshBasicMaterial({ color: col('#ffb65c').multiplyScalar(1.35) }), tail: new THREE.MeshBasicMaterial({ color: col('#ff2a12').multiplyScalar(1.7) }) };
    this.glass = new THREE.ShaderMaterial({ vertexShader: GLSL.windowVertex, fragmentShader: GLSL.windowFragment, uniforms: this.u });
    this.cell = cellGeometry(false); this.cellFar = cellGeometry(true); this.pane = paneGeometry();
  }
  /** Every face, in its own frame: left looks along +z, right looks along +x. */
  place(col_, floor, p, y0 = LOBBY, sy = 1) {
    const y = y0 + (floor + 0.5) * FH; Q.identity();
    return col_ < p.l ? M.compose(V3(-(p.l - col_ - 0.5) * CW, y, 0), Q, V3(1, sy, 1)) : M.compose(V3(0, y, -(col_ - p.l + 0.5) * CW), QR, V3(1, sy, 1));
  }
  add(g, m, x, y, z, parent = this.scene, cast = true) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o; }
  box(w, h, d, m, x, y, z, parent, cast) { return this.add(new THREE.BoxGeometry(w, h, d), m, x, y, z, parent, cast); }

  street() {
    const reflect = !this.small, g = new THREE.PlaneGeometry(900, 900), lampU = { uFog: this.u.uFog, uBase: { value: col('#000') }, uLamp: { value: col('#ffab5e') }, uFogDensity: this.u.uFogDensity, uDawn: this.u.uDawn, uWet: { value: reflect ? 1 : 0.0 }, uLampAt: { value: this.lampAt } };
    const ground = new Reflector(g, { textureWidth: reflect ? 900 : 8, textureHeight: reflect ? 600 : 8, multisample: 0, clipBias: 0.002, shader: { name: 'Street', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uFog: { value: null }, uBase: { value: null }, uLamp: { value: null }, uFogDensity: { value: 0 }, uDawn: { value: 0 }, uWet: { value: 0 }, uLampAt: { value: [] } }, vertexShader: GLSL.groundVertex, fragmentShader: GLSL.groundFragment } });
    for (const [k, v] of Object.entries(lampU)) ground.material.uniforms[k] = v; this.ground = ground; this.groundBase = lampU.uBase; ground.rotation.x = -Math.PI / 2; this.scene.add(ground);
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.42 })); shade.rotation.x = -Math.PI / 2; shade.position.y = 0.012; shade.receiveShadow = true; this.scene.add(shade);
    // the lot and its pavement
    const m = this.mat, slab = (w, d, x, z) => this.add(new RoundedBoxGeometry(w, 0.32, d, 2, 0.1), m.walk, x, 0.02, z, this.scene, false);
    slab(19, 19, -7.2, -7.2); const line = canvasTexture(8, 64, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 8, 36); }); line.wrapT = THREE.RepeatWrapping; line.repeat.set(1, 22);
    const paint = new THREE.MeshStandardMaterial({ map: line, transparent: true, opacity: 0.5, roughness: 0.7, color: '#d9deff' });
    for (const [x, z, r] of [[-20, 7.6, Math.PI / 2], [7.6, -24, 0]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 44), paint); p.rotation.set(-Math.PI / 2, 0, r); p.position.set(x, 0.02, z); p.receiveShadow = true; this.scene.add(p); }
    const zebra = new THREE.MeshStandardMaterial({ color: '#c6cdf5', roughness: 0.7, transparent: true, opacity: 0.72 });
    for (let i = 0; i < 8; i++) { const a = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 3), zebra); a.rotation.x = -Math.PI / 2; a.position.set(3.4 + i * 1.18, 0.022, -4.6); a.rotation.z = Math.PI / 2; a.scale.set(1, 0.9, 1); a.receiveShadow = true; }
    // lamps
    const pole = new THREE.CylinderGeometry(0.05, 0.085, 4.5, 10), arm = new THREE.BoxGeometry(0.9, 0.06, 0.06), head = new RoundedBoxGeometry(0.62, 0.1, 0.26, 2, 0.04);
    this.lampAt.forEach((p, i) => { const s = i === 1 || i === 3 ? 0 : 1, dir = i === 1 || i === 3 ? -1 : -1, gx = s ? p.x - 1.9 : p.x, gz = s ? p.z : p.z - 2.0; const g = new THREE.Group(); g.position.set(gx, 0, gz); this.scene.add(g); if (s) g.rotation.y = 0; else g.rotation.y = -Math.PI / 2;
      this.add(pole, m.dark, 0, 2.4, 0, g); this.add(arm, m.dark, 0.42, 4.62, 0, g); this.add(head, m.dark, 0.9, 4.6, 0, g, false); const l = this.add(new THREE.BoxGeometry(0.5, 0.03, 0.2), m.lampHead, 0.9, 4.535, 0, g, false); l.receiveShadow = false; });
    // trees
    const ico = new THREE.IcosahedronGeometry(1, 1), trunk = new THREE.CylinderGeometry(0.06, 0.1, 1.4, 7);
    for (const [x, z, s] of [[-10.6, 1.05, 1], [-13.4, 1.1, 0.85], [1.15, -8.2, 0.95], [1.1, -13.2, 1.1]]) { const g = new THREE.Group(); g.position.set(x, 0.18, z); g.scale.setScalar(s); this.scene.add(g); this.add(trunk, m.bark, 0, 0.7, 0, g); for (let i = 0; i < 6; i++) { const a = rand(i * 9 + x * 100) * 6.3, b = this.add(ico, m.leaf, Math.cos(a) * 0.42, 1.75 + rand(i * 5 + z * 10) * 0.8, Math.sin(a) * 0.42, g); b.scale.setScalar(0.5 + rand(i * 3 + x) * 0.32); b.rotation.set(a, a * 2, 0); } }
    // a parked car, side on
    for (const [x, z, r, c] of [[-6.6, 4.1, 0, '#ff5a3c'], [4.0, -9.6, Math.PI / 2, '#dfe4ff']]) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r; this.scene.add(g); const paintM = new THREE.MeshStandardMaterial({ color: c, roughness: 0.28, metalness: 0.25 });
      this.add(new RoundedBoxGeometry(3.5, 0.62, 1.5, 4, 0.22), paintM, 0, 0.58, 0, g); this.add(new RoundedBoxGeometry(1.9, 0.62, 1.34, 4, 0.26), m.dark, -0.12, 1.06, 0, g); this.add(new RoundedBoxGeometry(1.55, 0.1, 1.2, 3, 0.05), paintM, -0.12, 1.36, 0, g);
      const wheel = new THREE.CylinderGeometry(0.31, 0.31, 0.2, 20); wheel.rotateX(Math.PI / 2); for (const a of [-1.08, 1.08]) for (const b of [-0.7, 0.7]) this.add(wheel, m.dark, a, 0.31, b, g);
      for (const b of [-0.5, 0.5]) this.box(0.05, 0.1, 0.3, m.tail, -1.76, 0.68, b, g, false); }
  }
  /** Unlit card-model blocks, so that the only lights in the city are the ones that count. */
  city() {
    const boxes = [], lots = [], g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); let n = 0;
    const shade = g.attributes.position, tint = new Float32Array(shade.count * 3); for (let i = 0; i < shade.count; i++) tint.fill(shade.getY(i) > 0.5 ? 1 : 0.34, i * 3, i * 3 + 3); g.setAttribute('color', new THREE.BufferAttribute(tint, 3));
    for (let i = -8; i <= 3; i++) for (let j = -9; j <= 3; j++) {
      if (i >= -1 && j >= -1 && i <= 0 && j <= 0) continue; if ((i >= -3 && j >= 1) || (j >= -3 && i >= 1)) continue; const cx = i * 23 + 4.4, cz = j * 23 + 4.4; lots.push([cx - 4 - 0.4, cz - 4 - 0.4]);
      const far = Math.hypot(i, j);
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const k = rand(++n * 7); if (k < 0.16) continue; const w = 5.2 + rand(n * 3) * 2.6, d = 5.2 + rand(n * 5) * 2.6, h = 3.2 + k * k * (far > 2.5 ? 11 : 6.5); boxes.push([cx + a * 4.4 - 4, h, cz + b * 4.4 - 4, w, d]); }
    }
    const slabs = new THREE.InstancedMesh(new THREE.BoxGeometry(19, 0.3, 19), this.mat.walk, lots.length); lots.forEach(([x, z], i) => slabs.setMatrixAt(i, M.compose(V3(x, 0.02, z), Q.identity(), ONE))); slabs.receiveShadow = true; this.scene.add(slabs);
    this.blocks = boxes; this.blockMesh = new THREE.InstancedMesh(g, this.mat.block, boxes.length); this.blockMesh.receiveShadow = this.blockMesh.castShadow = true; this.scene.add(this.blockMesh); this.hideBlocks([]);
  }
  hideBlocks(spots) { this.blocks.forEach(([x, h, z, w, d], i) => { const hit = spots.some((s) => x > s.x - s.w - 5 && x < s.x + 5 && z > s.z - s.d - 5 && z < s.z + 5); this.blockMesh.setMatrixAt(i, M.compose(V3(x, 0, z), Q.identity(), hit ? V3(0.001, 0.001, 0.001) : V3(w, h, d))); }); this.blockMesh.instanceMatrix.needsUpdate = true; }

  /** The app in front. people: a list of package lists. after: who is left once the eviction is over. */
  build(name, people, after = null) {
    this.home?.removeFromParent(); this.home?.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
    const g = (this.home = new THREE.Group()); this.scene.add(g); const p = (this.p = plan(people.length)), at = homes(people.length, p.cols), m = this.mat; this.people = people; this.name = name;
    const cells = p.cols * p.floors, W = p.l * CW, D = p.r * CW;
    this.units = Array.from({ length: cells }, () => ({ who: -1, next: -1 }));
    at.forEach((a, i) => (this.units[a.k].who = i));
    this.floorsAfter = p.floors; this.leaving = [];
    if (after) {
      const stay = at.map((a, i) => [a.k, i]).filter(([, i]) => after(people[i])).sort((a, b) => a[0] - b[0]); this.leaving = at.map((a, i) => i).filter((i) => !after(people[i])).sort((a, b) => hash(a * 3) - hash(b * 3));
      this.floorsAfter = Math.ceil(stay.length / p.cols); const top = this.floorsAfter * p.cols; for (const [k, i] of stay) if (k < top) this.units[k].next = i;
      const free = []; for (let k = 0; k < top; k++) if (this.units[k].next < 0) free.push(k); for (const [k, i] of stay) if (k >= top) this.units[free.shift()].next = i;
    }
    this.seat = new Map(this.leaving.map((i, n) => [i, n]));
    const inst = (geo, mat, n, cast = true) => { const o = new THREE.InstancedMesh(geo, mat, n); o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false; g.add(o); return o; };
    const big = cells > 260; this.walls = inst(big ? this.cellFar.wall : this.cell.wall, m.wall, cells); this.trims = big ? null : inst(this.cell.trim, m.trim, cells);
    const pane = this.pane.clone(); this.who = new THREE.InstancedBufferAttribute(new Float32Array(cells * 4), 4); this.who.setUsage(THREE.DynamicDrawUsage); pane.setAttribute('aWho', this.who); this.panes = inst(pane, this.glass, cells, false);
    // blind sides and core
    this.core = new THREE.Group(); g.add(this.core); const back = this.box(W - 0.02, 1, D - 0.02, m.wall, -W / 2 - 0.25, 0.5, -D / 2 - 0.25, this.core); back.geometry.translate(0, 0, 0);
    // ground floor
    const lob = new THREE.Group(); g.add(lob); this.box(W + 0.02, LOBBY, D + 0.02, m.dark, -W / 2 - 0.2, LOBBY / 2, -D / 2 - 0.2, lob); this.box(W + 0.34, 0.2, D + 0.34, m.trim, -W / 2, LOBBY - 0.04, -D / 2, lob);
    for (let i = 0; i < p.l; i++) { const x = -(i + 0.5) * CW; this.box(CW * 0.74, 1.42, 0.03, m.lit, x, 1.22, -0.19, lob, false); for (const q of [-0.5, 0.5]) this.box(0.13, LOBBY - 0.2, 0.3, m.wall, x + q * CW, LOBBY / 2 - 0.05, -0.12, lob); this.box(CW, 0.42, 0.24, m.wall, x, 0.3, -0.12, lob); this.box(CW, 0.42, 0.24, m.wall, x, LOBBY - 0.32, -0.12, lob); this.box(0.035, 1.42, 0.06, m.dark, x, 1.22, -0.16, lob, false); }
    const dz = -Math.min(D / 2, 1.95); this.doorAt = V3(0, 0, dz); this.box(0.24, LOBBY - 0.2, D, m.wall, -0.12, LOBBY / 2 - 0.05, -D / 2, lob); this.box(0.05, 1.9, 1.2, m.lit, 0.0, 1.12, dz, lob, false); this.box(0.09, 1.96, 0.06, m.dark, 0.02, 1.12, dz, lob); for (const q of [-0.63, 0.63]) this.box(0.12, 2.0, 0.09, m.trim, 0.02, 1.14, dz + q, lob); this.box(1.2, 0.1, 1.9, m.red, 0.58, 2.26, dz, lob); this.box(1.1, 0.1, 1.5, m.trim, 0.55, 0.2, dz, lob); this.door.position.set(1.3, 1.9, dz);
    // roof
    const roof = (this.roof = new THREE.Group()); g.add(roof); this.box(W + 0.02, 0.14, D + 0.02, m.roof, -W / 2, 0.04, -D / 2, roof);
    for (const [w, d, x, z] of [[W + 0.36, 0.22, -W / 2, 0.02], [0.22, D + 0.36, 0.02, -D / 2], [W + 0.36, 0.22, -W / 2, -D - 0.02], [0.22, D + 0.36, -W - 0.02, -D / 2]]) { this.box(w, 0.42, d, m.wall, x, 0.2, z, roof); this.box(w + 0.06, 0.09, d + 0.08, m.trim, x, 0.44, z, roof); }
    this.box(1.5, 1.15, 1.2, m.wall, -W + 1.2, 0.65, -D + 0.95, roof); this.box(1.66, 0.1, 1.36, m.trim, -W + 1.2, 1.26, -D + 0.95, roof); const tank = this.add(new THREE.CylinderGeometry(0.52, 0.52, 0.9, 24), m.red, -0.95, 1.35, -D + 0.75, roof); this.add(new THREE.ConeGeometry(0.6, 0.32, 24), m.dark, tank.position.x, 1.95, tank.position.z, roof); for (const [a, b] of [[-0.34, -0.34], [0.34, -0.34], [-0.34, 0.34], [0.34, 0.34]]) this.box(0.06, 0.9, 0.06, m.dark, tank.position.x + a, 0.48, tank.position.z + b, roof);
    this.box(0.8, 0.45, 0.6, m.metal, -W * 0.16, 0.34, -D * 0.6, roof); this.add(new THREE.CylinderGeometry(0.018, 0.018, 2.2, 6), m.metal, -W + 0.9, 2.3, -D + 0.6, roof);
    // the sign
    const sw = Math.min(W * 0.96, Math.max(3.2, name.length * 0.62)), sh = 1.25, tex = canvasTexture(1024, Math.round((1024 * sh) / sw), (c, w, h) => { c.font = `800 ${h * 0.86}px "Mona Sans"`; try { c.fontStretch = 'expanded'; } catch {} c.textBaseline = 'alphabetic'; const tw = c.measureText(name).width, k = Math.min(1, (w * 0.98) / tw); c.setTransform(k, 0, 0, k, (w - tw * k) / 2, h * 0.5 + h * 0.27 * k); c.fillStyle = '#fff'; c.fillText(name, 0, 0); });
    const sign = new THREE.Group(); sign.position.set(-W / 2, 0, -0.1); roof.add(sign); const face = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.08, color: col('#fff0cf').multiplyScalar(1.05) })); face.position.set(0, 1.42, 0.1); sign.add(face); this.signFace = face; const shade = face.clone(); shade.material = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.4, transparent: true, color: '#0d1240' }); for (let i = 1; i < 5; i++) { const q = shade.clone(); q.position.z = 0.1 - i * 0.035; sign.add(q); }
    for (let i = 0; i < 4; i++) { const x = (i / 3 - 0.5) * (sw - 0.5); this.box(0.05, 1.5, 0.05, m.dark, x, 0.95, -0.08, sign); const br = this.box(0.04, 1.25, 0.04, m.dark, x, 0.75, -0.42, sign); br.rotation.x = 0.55; } this.box(sw, 0.05, 0.05, m.dark, 0, 0.88, -0.06, sign); this.box(sw, 0.05, 0.05, m.dark, 0, 1.7, -0.06, sign);
    // people on their way out
    const cap = new THREE.LatheGeometry([[0, -0.42], [0.21, -0.42], [0.195, -0.2], [0.165, 0.06], [0.185, 0.24], [0.17, 0.33], [0.09, 0.40], [0.05, 0.43], [0, 0.43]].map((a) => new THREE.Vector2(...a)), 20), ball = mergeGeometries([new THREE.SphereGeometry(0.125, 18, 14), (() => { const g = new THREE.SphereGeometry(0.137, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52); g.rotateX(-0.45); return g; })()]), leg = new THREE.CapsuleGeometry(0.06, 0.4, 3, 8); leg.translate(0, -0.24, 0); const bag = new RoundedBoxGeometry(0.16, 0.34, 0.46, 2, 0.05), n = Math.max(1, this.leaving.length), coat = new THREE.MeshStandardMaterial({ roughness: 0.8 });
    this.walk = { body: inst(cap, coat, n), head: inst(ball, m.skin, n), legA: inst(leg, m.dark, n), legB: inst(leg, m.dark, n), bag: inst(bag, coat, n) };
    for (let i = 0; i < n; i++) { this.walk.body.setColorAt(i, col(['#3c52e8', '#ff5a3c', '#ffc94d', '#cfd7ff', '#1d2875'][hash(i * 5) % 5])); this.walk.bag.setColorAt(i, col(['#ffc94d', '#ff5a3c', '#e8ecff'][hash(i * 11) % 3])); }
    this.pose(true);
  }
  /** Put the building in the state it has at this.e, from 0 (everyone home) to 1 (morning after). */
  pose(force) {
    const { p, e } = this; if (!p) return; const now = this.time, gone = p.floors - this.floorsAfter, a = this.who.array; let ys = LOBBY; const tops = [];
    for (let f = 0; f < p.floors; f++) { const i = f - this.floorsAfter, sq = i < 0 ? 0 : step(0.44 + ((gone - 1 - i) / Math.max(1, gone)) * 0.24, 0.44 + ((gone - i) / Math.max(1, gone)) * 0.24 + 0.05, e); tops.push([ys, 1 - sq]); ys += FH * (1 - sq); }
    if (force || e !== this.lastE) {
      for (let k = 0; k < this.units.length; k++) {
        const f = Math.floor(k / p.cols), c = k % p.cols, [y, s] = tops[f], mm = this.place(c, 0, p, y - (0.5 * FH) * (1 - s), Math.max(s, 0.0001)); this.walls.setMatrixAt(k, mm); this.trims?.setMatrixAt(k, mm); this.panes.setMatrixAt(k, mm);
      }
      for (const o of [this.walls, this.trims, this.panes]) if (o) { o.instanceMatrix.needsUpdate = true; o.computeBoundingSphere(); }
      this.roof.position.y = ys; const h = ys - 0.1; this.core.children[0].scale.y = h; this.core.children[0].position.y = h / 2; this.top = ys;
    }
    this.units.forEach((u, k) => {
      let on = 0, seed = 0, notice = 0; const birth = this.born ? clamp((now - this.born - rand(k * 3) * this.bornFor) * 5) : 1;
      if (u.who >= 0) { seed = hash(u.who * 7 + 3) % 997; const n = this.seat.get(u.who); if (n !== undefined) { const t = (n / this.leaving.length) * 0.32; on = 1 - step(t, t + 0.03, e); notice = step(t + 0.02, t + 0.05, e) * (1 - step(0.86, 0.97, e)); } else if (u.next === u.who) on = 1; else on = 1 - step(0.36, 0.42, e); }
      if (u.next >= 0 && u.next !== u.who && e > 0.38) { seed = hash(u.next * 7 + 3) % 997; on = step(0.39, 0.45, e); notice = 0; }
      a.set([seed || k + 0.5, on * birth * mix(1, 0.72, this.dawn), notice, this.hot === k ? 1 : 0], k * 4);
    });
    this.who.needsUpdate = true; this.crowd(); this.lastE = e;
  }
  crowd() {
    const { leaving, e, walk } = this, off = M.clone().makeScale(0, 0, 0), D = this.p.r * CW, z0 = this.doorAt.z;
    for (let i = 0; i < walk.body.count; i++) {
      const start = 0.05 + (i / Math.max(1, leaving.length)) * 0.62, d = (e - start) * 46; // metres walked
      if (!leaving.length || d <= 0 || d > 26) { for (const o of Object.values(walk)) o.setMatrixAt(i, off); continue; }
      const out = 1.75 + (hash(i) % 5) * 0.1, x = Math.min(d, out), turned = d > out, z = z0 + (turned ? (d - out) : 0), a = turned ? 0 : Math.PI / 2, s = Math.min(1, d * 2.5) * (1 - step(22, 26, d)) * (0.94 + rand(i) * 0.14), swing = Math.sin(d * 4.6), rot = new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), a), g = new THREE.Matrix4().compose(V3(x, 0.2 + Math.abs(swing) * 0.03, z), rot, V3(s, s, s)), put = (o, X, Y, Z, rx = 0) => o.setMatrixAt(i, new THREE.Matrix4().multiplyMatrices(g, new THREE.Matrix4().compose(V3(X, Y, Z), new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), rx), ONE)));
      put(walk.body, 0, 0.94, 0, 0.05); put(walk.head, 0, 1.47, 0.03); put(walk.legA, 0.08, 0.56, 0, swing * 0.55); put(walk.legB, -0.08, 0.56, 0, -swing * 0.55); put(walk.bag, 0.27, 0.42, swing * 0.06);
    }
    for (const o of Object.values(walk)) o.instanceMatrix.needsUpdate = true;
  }
  /** Real apps, at the same window size, standing behind. */
  towers(apps) {
    const spots = [[-42, -14], [-22, -42], [7, -44], [-72, -38], [-30, -88], [-86, -86]]; this.apps = [];
    apps.forEach((app, i) => {
      const p = plan(app.strangers), g = new THREE.Group(), n = p.cols * p.floors, W = p.l * CW, D = p.r * CW, H = LOBBY + p.floors * FH, m = this.mat; g.position.set(spots[i][0], 0, spots[i][1]); this.scene.add(g);
      const walls = new THREE.InstancedMesh(this.cellFar.wall, m.tower, n), pane = this.pane.clone(), who = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); pane.setAttribute('aWho', who); const panes = new THREE.InstancedMesh(pane, this.glass, n), at = homes(app.strangers, p.cols), full = new Set(at.map((a) => a.k));
      for (let k = 0; k < n; k++) { const mm = this.place(k % p.cols, Math.floor(k / p.cols), p); walls.setMatrixAt(k, mm); panes.setMatrixAt(k, mm); who.array.set([hash(k * 7 + i * 1000) % 997, 0, 0, 0], k * 4); }
      walls.castShadow = walls.receiveShadow = true; g.add(walls, panes); this.box(W, H, D, m.tower, -W / 2 - 0.25, H / 2 - 0.02, -D / 2 - 0.25, g); this.box(W + 0.4, 0.35, D + 0.4, m.trim, -W / 2, LOBBY, -D / 2, g); this.box(W + 0.4, 0.5, D + 0.4, m.tower, -W / 2, H + 0.1, -D / 2, g); this.box(W + 0.5, 0.12, D + 0.5, m.trim, -W / 2, H + 0.4, -D / 2, g); this.box(W * 0.3, 1.8, D * 0.3, m.tower, -W * 0.6, H + 1.2, -D * 0.6, g); for (let q = 0; q < p.l; q += 2) this.box(CW * 1.5, 1.5, 0.05, m.lit, -(q + 1) * CW, 1.2, 0.0, g, false);
      this.apps.push({ ...app, p, who, full, top: V3(spots[i][0] - W * 0.3, H + 3.2, spots[i][1]), x: spots[i][0], z: spots[i][1], w: W, d: D, lit: -1 });
    });
    this.hideBlocks(this.apps);
  }
  /** v: 0 hero, 1 windows, 2 city, 3 eviction, 4 sky. */
  shots() {
    const { l, r } = this.p, W = l * CW, D = r * CW, H = LOBBY + this.p.floors * FH + 2, tall = this.w < this.h, big = Math.max(H * 1.02, (W + D) * 0.92) / 11.2, z = tall ? 1.5 : 1, c = V3(-W * 0.34, H * 0.47, -D * 0.34);
    const S = (pos, at, fov, dx, dy, tilt, focus) => ({ pos, at, fov, dx, dy, tilt, focus });
    return [
      S(V3(c.x + 23 * big * z, 5.2 + H * 0.32, c.z + 28 * big * z), c, 24, tall ? 0 : 0.225, tall ? -0.17 : -0.015, 0.75, 0.52),
      S(V3(5.4 * Math.min(z, 1.3), 8.2, 8.4 * Math.min(z, 1.3)), V3(-W * 0.52, 7.0, 0), 27, tall ? 0.09 : 0.17, tall ? -0.2 : 0, 0.5, 0.5),
      S(V3(71 * (tall ? 2.15 : 1), 47 * (tall ? 1.8 : 1), 83 * (tall ? 2.15 : 1)), V3(-30, 14, -34), 30, tall ? 0 : 0.15, tall ? -0.13 : 0.085, 0.5, 0.5),
      S(V3(20 * z, 3.6, 24 * z), V3(-0.6, 4.3, -0.6), 24, tall ? 0 : 0.215, tall ? -0.2 : 0, 0.7, 0.42),
      S(V3(21 * z, 5.2, 27 * z), V3(-0.6, 9.8, -0.6), 26, tall ? 0 : 0.215, tall ? -0.12 : 0, 0.6, 0.35),
    ];
  }
  frame() {
    const s = this.shots(), v = clamp(this.viewNow, 0, s.length - 1.0001), i = Math.floor(v), t = step(0, 1, v - i), a = s[i], b = s[i + 1], k = (n) => mix(a[n], b[n], t), cam = this.camera;
    const pos = a.pos.clone().lerp(b.pos, t), at = a.at.clone().lerp(b.at, t), side = V3().subVectors(at, pos).cross(cam.up).normalize(), reach = pos.distanceTo(at) * 0.035; if (i === 1 || i === 2) pos.y += Math.sin(t * Math.PI) * (i === 1 ? 5 : 3);
    pos.addScaledVector(side, this.lag.x * reach); pos.y += -this.lag.y * reach * 0.6;
    const in_ = step(0, 1, this.dive), out = 1 - in_; if (in_) { const w = this.windowAt(this.enter()); w.x -= 0.4; at.lerp(w, Math.min(1, in_ * 1.6)); pos.lerp(V3(w.x + 0.12, w.y + 0.02, w.z + 1.75), in_); }
    cam.position.copy(pos); cam.lookAt(at); cam.fov = mix(k('fov'), 34, in_); cam.setViewOffset(this.w, this.h, -k('dx') * this.w * out, -k('dy') * this.h * out, this.w, this.h); cam.updateMatrixWorld(); this.dome.position.copy(pos); this.lens.uniforms.uTilt.value = k('tilt') * out; this.lens.uniforms.uFocus.value = 1 - k('focus');
    this.skyline = 1 - Math.min(1, Math.abs(v - 2) * 1.6);
  }
  mood() {
    const d = (this.dawn = this.calm ? (this.e > 0.5 ? 1 : 0) : step(0.38, 1, this.e)), c = (k) => NIGHT[k].clone().lerp(DAWN[k], d), u = this.u; u.uDawn.value = d; this.skyU.uTop.value.copy(c('top')); this.skyU.uMid.value.copy(c('mid')); this.skyU.uLow.value.copy(c('low')); u.uFog.value.copy(c('fog')); this.scene.fog.color.copy(u.uFog.value); u.uSkyTop.value.copy(c('top')); u.uSkyLow.value.copy(c('low')); this.groundBase.value.copy(c('ground')).multiplyScalar(0.5);
    this.scene.fog.density = u.uFogDensity.value = mix(0.0115, 0.0042, this.skyline ?? 0) * mix(1, 0.46, d); this.key.color.copy(c('sun')); this.key.intensity = mix(NIGHT.key, DAWN.key, d); this.key.position.set(mix(-14, 34, d), mix(34, 17, d), mix(30, 15, d)); this.hemi.intensity = mix(NIGHT.hemi, DAWN.hemi, d); this.hemi.color.set('#8fa0ff').lerp(col('#dfe6ff'), d); this.hemi.groundColor.set('#1a1d4a').lerp(col('#b9a6b8'), d);
    for (const l of this.lampLights) l.intensity = 34 * (1 - d); this.door.intensity = 13 * (1 - d * 0.7); this.mat.lampHead.color.set('#ffc27a').multiplyScalar(mix(2.6, 0.55, d)); this.mat.lit.color.set('#ffb65c').multiplyScalar(mix(1.35, 0.75, d)); this.ground.material.uniforms.uLamp.value.set('#ffab5e').multiplyScalar(1 - d); this.lens.uniforms.uGrade.value.set(mix(1.34, 1.85, d), mix(0.46, 0.66, d), mix(0.96, 0.86, d)); this.bloom.strength = mix(0.34, 0.08, d); if (this.signFace) this.signFace.material.color.set('#fff0cf').multiplyScalar(mix(1.05, 0.95, d));
    for (const a of this.apps ?? []) { const lit = clamp((this.skyline ?? 0) * 1.5, 0.22, 1) * mix(1, 0.4, d); if (Math.abs(lit - a.lit) < 0.004) continue; a.lit = lit; for (const k of a.full) a.who.array[k * 4 + 1] = clamp(lit * 1.6 - rand(k * 3) * 0.6 * (1 - lit), 0.12, 1); a.who.needsUpdate = true; }
  }
  tick(dt) {
    this.time += dt; const k = this.calm ? 1 : 1 - Math.exp(-dt * 3.1);
    this.dive = this.calm ? this.diveTo : this.dive + Math.sign(this.diveTo - this.dive) * Math.min(Math.abs(this.diveTo - this.dive), dt / 0.85);
    this.viewNow = mix(this.viewNow, this.view, k); if (Math.abs(this.viewNow - this.view) < 0.0005) this.viewNow = this.view;
    if (!this.calm) { this.lag.x = mix(this.lag.x, this.pointer.x, 1 - Math.exp(-dt * 2.6)); this.lag.y = mix(this.lag.y, this.pointer.y, 1 - Math.exp(-dt * 2.6)); }
    const go = this.eTarget - this.e; this.e = this.calm ? this.eTarget : this.e + Math.sign(go) * Math.min(Math.abs(go), dt / (go > 0 ? 8.5 : 2.2));
    this.u.uTime.value = this.calm ? 0 : this.time; this.lens.uniforms.uTime.value = this.calm ? 0 : this.time;
    this.frame(); this.mood(); this.pose(false); this.onFrame?.();
  }
  render() { if (!this.p) return; this.tick(0); this.composer.render(); }
  start() { if (this.running) return; this.running = true; let last = performance.now(); const loop = (t) => { if (!this.running) return; const dt = Math.min(0.05, (t - last) / 1000); last = t; this.tick(dt); this.composer.render(); this.pace(dt); this.raf = requestAnimationFrame(loop); }; this.raf = requestAnimationFrame(loop); }
  /** Slow machine? Give up the reflections first, then the glow, then sharpness. */
  pace(dt) { this.slow = (this.slow ?? 0) * 0.95 + dt * 0.05; this.seen = (this.seen ?? 0) + 1; if (this.seen < 50 || this.slow < 0.03 || (this.level ?? 0) >= 3) return; this.level = (this.level ?? 0) + 1; this.seen = 0;
    if (this.level === 1) { this.ground.onBeforeRender = () => {}; this.ground.material.uniforms.uWet.value = 0; } if (this.level === 2) this.bloom.enabled = false; if (this.level === 3) { this.maxRatio = 1; this.resize(); } }
  stop() { this.running = false; cancelAnimationFrame(this.raf); }
  /** Where a point in the city lands on screen. */
  screen(v) { const q = v.clone().project(this.camera); return { x: (q.x * 0.5 + 0.5) * this.w, y: (-q.y * 0.5 + 0.5) * this.h, seen: q.z < 1 }; }
  /** The window the camera goes through: a lit one on the street side, low enough to survive the eviction. */
  enter() { const { l, cols } = this.p, ok = (k) => { const u = this.units[k]; return u && (this.e > 0.42 ? u.next : u.who) >= 0; }; for (const f of [1, 2, 0]) for (const c of [2, 1, 3, 0]) if (c < l && ok(f * cols + c)) return f * cols + c; return 0; }
  /** That window's edges on screen, in pixels. */
  enterRect() { this.panes.getMatrixAt(this.enter(), M); const m = M.clone(), q = [[-0.4, -0.53], [0.4, 0.57]].map(([x, y]) => this.screen(V3(x, y, -0.17).applyMatrix4(m))); return { left: q[0].x, right: q[1].x, top: q[1].y, bottom: q[0].y }; }
  /** Just above the roof sign. */
  crown() { return V3(-this.p.l * CW * 0.5, this.top + 2.6, 0); }
  windowAt(k) { this.panes.getMatrixAt(k, M); return V3(0.4, 0.02, 0.05).applyMatrix4(M.clone()); }
  pick(x, y) { this.ray.setFromCamera(new THREE.Vector2((x / this.w) * 2 - 1, -(y / this.h) * 2 + 1), this.camera); const hit = this.ray.intersectObject(this.panes)[0]; if (!hit) return null; const k = hit.instanceId, u = this.units[k], who = this.e > 0.42 ? u.next : u.who; return who >= 0 && !(this.seat.has(who) && this.e > 0.02) ? { k, who } : null; }
}
