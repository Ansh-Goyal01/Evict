/** A window you can look into: a real room behind the glass, drawn in the shader, with someone home. */
export const windowVertex = /* glsl */ `
attribute vec4 aWho;   // seed, light 0..1, notice 0..1, highlight 0..1
varying vec2 vUv; varying vec3 vDir; flat varying vec4 vWho; varying float vFog; varying vec3 vRef;
void main() {
  vUv = uv; vWho = aWho;
  mat4 m = modelMatrix * instanceMatrix;
  vec3 T = normalize(m[0].xyz), B = normalize(m[1].xyz), N = normalize(m[2].xyz);
  vec4 world = m * vec4(position, 1.0);
  vec3 V = world.xyz - cameraPosition;
  vDir = vec3(dot(V, T), dot(V, B), dot(V, N));
  vRef = reflect(normalize(V), N);
  vec4 mv = viewMatrix * world; vFog = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
export const windowFragment = /* glsl */ `
precision highp float;
uniform float uTime, uDawn, uFogDensity, uDetail; uniform vec3 uFog, uSkyTop, uSkyLow;
varying vec2 vUv; varying vec3 vDir; flat varying vec4 vWho; varying float vFog; varying vec3 vRef;
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main() {
  float s = vWho.x, on = vWho.y;
  float k1 = h1(s), k2 = h1(s + 1.7), k3 = h1(s + 3.1), k4 = h1(s + 5.3), k5 = h1(s + 7.9);
  vec3 lamp = mix(vec3(1.0, 0.63, 0.27), vec3(1.0, 0.80, 0.52), k1);
  if (k5 > 0.93) lamp = vec3(0.62, 0.78, 1.0);
  float px = fwidth(vUv.x);
  float detail = (1.0 - smoothstep(0.03, 0.11, px)) * uDetail;
  vec3 col;
  // far away, a window is only its light
  vec3 flatLight = lamp * (0.62 + 0.5 * k2);

  vec2 p = vUv - 0.5; p.x *= 0.8;
  vec3 d = normalize(vec3(vDir.xy, min(vDir.z, -0.05)));
  const vec2 HALF = vec2(0.62, 0.52); const float DEPTH = 1.15;
  vec3 inv = 1.0 / (d + vec3(1e-5));
  vec2 tw = (sign(d.xy) * HALF - p) * inv.xy; float tb = -DEPTH * inv.z;
  float t = min(min(tw.x, tw.y), tb);
  vec3 q = vec3(p, 0.0) + d * t;
  vec3 wall = mix(vec3(0.86, 0.70, 0.52), vec3(0.78, 0.50, 0.38), k2);
  if (k3 > 0.72) wall = vec3(0.42, 0.52, 0.56); else if (k3 > 0.5) wall = vec3(0.90, 0.80, 0.66);
  vec3 lampAt = vec3((k4 - 0.5) * 0.6, 0.27, -0.55);
  if (t == tw.y) wall = d.y > 0.0 ? wall * 1.05 : vec3(0.36, 0.20, 0.13) * (0.8 + 0.35 * step(0.5, fract(q.x * 7.0)));
  else if (t == tb) {
    // the back wall: a picture, a shelf or a door
    if (k4 < 0.4) { float f = box(q.xy - vec2(0.26 - k1 * 0.5, 0.12), vec2(0.13, 0.10), 0.004); wall = mix(wall, vec3(0.12, 0.10, 0.12), 1.0 - smoothstep(0.0, 0.01, f)); f = box(q.xy - vec2(0.26 - k1 * 0.5, 0.12), vec2(0.105, 0.078), 0.0); wall = mix(wall, mix(vec3(0.16, 0.22, 0.60), vec3(0.95, 0.33, 0.20), step(0.0, q.y - 0.10 + sin(q.x * 20.0) * 0.02)), 1.0 - smoothstep(0.0, 0.008, f)); }
    else if (k4 < 0.75) { vec2 g = q.xy - vec2(-0.30 + k1 * 0.6, -0.08); float f = box(g, vec2(0.20, 0.42), 0.0); if (f < 0.0) { float row = fract(g.y * 5.0), bk = h1(floor(g.x * 34.0) + floor(g.y * 5.0) * 17.0 + s); wall = row < 0.12 ? vec3(0.25, 0.14, 0.08) : row < 0.55 + bk * 0.3 ? mix(vec3(0.55, 0.16, 0.10), mix(vec3(0.14, 0.24, 0.46), vec3(0.85, 0.66, 0.36), step(0.6, bk)), step(0.3, bk)) : vec3(0.16, 0.09, 0.06); } }
    else { float f = box(q.xy - vec2(-0.2 + k1 * 0.4, -0.16), vec2(0.16, 0.36), 0.0); wall = mix(wall, wall * 0.62, 1.0 - smoothstep(0.0, 0.01, f)); }
  }
  float dist = length(q - lampAt);
  vec3 room = wall * lamp * (0.07 + 0.80 / (1.0 + dist * dist * 9.0));
  // the pendant lamp
  float tl = lampAt.z * inv.z; vec2 lp = p + d.xy * tl - lampAt.xy;
  room += lamp * (0.055 / (dot(lp, lp) * 34.0 + 0.045)) * 0.75;
  room = mix(room, vec3(0.05), (1.0 - smoothstep(0.0, 0.006, abs(lp.x))) * step(0.03, lp.y) * 0.7);
  room = mix(room, lamp * 2.6, 1.0 - smoothstep(0.0, 0.012, box(lp - vec2(0.0, 0.005), vec2(0.055, 0.032), 0.03)));

  // the person, a little in front of the back wall
  float side = (k2 - 0.5) * 0.40, tp = -0.30 * inv.z;
  vec2 b = p + d.xy * tp - vec2(side, -0.12 + (k3 - 0.5) * 0.07);
  b /= 1.12;
  float sway = sin(uTime * (0.35 + k1 * 0.4) + s * 6.0) * 0.012; b.x += sway * smoothstep(-0.2, 0.25, b.y);
  float head = length((b - vec2(sway * 0.6, 0.150)) * vec2(1.14, 0.96)) - 0.082;
  float hair = k4 < 0.25 ? length(b - vec2(0.0, 0.245)) - 0.036 : k4 < 0.55 ? box(b - vec2(0.0, 0.112), vec2(0.092, 0.112), 0.075) : k4 < 0.75 ? length((b - vec2(0.012, 0.178)) * vec2(1.0, 1.12)) - 0.088 : head;
  float sh = 0.205 - 0.03 * smoothstep(-0.05, -0.35, b.y);
  float body = box(b - vec2(0.0, -0.30), vec2(sh, 0.345), 0.105);
  float neck = box(b - vec2(0.0, 0.055), vec2(0.036, 0.05), 0.0);
  float man = min(min(head, hair), min(body, neck));
  vec3 cloth = k5 < 0.3 ? vec3(0.20, 0.055, 0.04) : k5 < 0.6 ? vec3(0.035, 0.05, 0.16) : vec3(0.075, 0.06, 0.08);
  vec2 toL = normalize(lampAt.xy - vec2(side, 0.0) + 1e-3); float rim = smoothstep(-0.026, -0.002, man) * smoothstep(-0.05, 0.22, dot(b, toL) + b.y * 0.5);
  vec3 person = cloth * (0.18 + 0.34 * smoothstep(-0.4, 0.1, b.y)) + lamp * rim * 0.30;
  room = mix(room, person, 1.0 - smoothstep(-0.003, 0.004, man));
  // someone at a screen
  if (k1 > 0.66) { float lap = box(b - vec2(0.03, -0.20), vec2(0.125, 0.078), 0.012); room = mix(room, vec3(0.05, 0.06, 0.09), 1.0 - smoothstep(0.0, 0.005, lap)); room += vec3(0.25, 0.42, 0.75) * 0.10 / (1.0 + dot(b - vec2(0.0, 0.0), b) * 40.0); }

  // curtains and blinds, close to the glass
  float tc = -0.05 * inv.z; vec2 c = p + d.xy * tc;
  if (k3 < 0.42) {
    float open = 0.24 + k4 * 0.12, e = abs(c.x) - open + 0.02 * sin(c.y * 5.0 + s);
    float fold = 0.62 + 0.38 * sin(c.x * 95.0 + sin(c.y * 4.0) * 1.2);
    vec3 cur = (k5 < 0.35 ? vec3(0.86, 0.16, 0.08) : k5 < 0.7 ? vec3(0.95, 0.80, 0.60) : vec3(0.20, 0.30, 0.72)) * fold;
    room = mix(room, cur * lamp * 0.75, smoothstep(0.0, 0.012, e));
  } else if (k3 > 0.86) {
    float drop = 0.05 + k4 * 0.3, slat = smoothstep(0.25, 0.4, fract(c.y * 26.0));
    room = mix(room, lamp * (0.24 + 0.3 * slat), step(drop, c.y) * (0.45 + 0.5 * slat));
  }
  col = mix(flatLight, room * 1.9, detail) * on * mix(1.8, 0.8, uDawn);
  if (k5 > 0.93) col *= 0.82 + 0.18 * sin(uTime * 7.0 + s) * sin(uTime * 3.1);

  // glass: the sky it faces, stronger at a glancing angle
  float up = clamp(vRef.y * 1.4 + 0.25, 0.0, 1.0);
  vec3 sky = mix(uSkyLow, uSkyTop, up);
  float fres = 0.07 + 0.8 * pow(1.0 - clamp(-normalize(vDir).z, 0.0, 1.0), 4.0);
  float streak = smoothstep(0.48, 0.5, fract((vUv.x + vUv.y * 0.55) * 0.9 + k1)) * 0.35 + 0.65;
  col += sky * fres * streak * mix(0.75, 1.15, uDawn);
  col += vec3(0.010, 0.014, 0.038) * (1.0 - on);
  // sash bars
  float bar = max(1.0 - smoothstep(0.012, 0.012 + px * 1.5, abs(vUv.x - 0.5)), 1.0 - smoothstep(0.011, 0.011 + px * 1.5, abs(vUv.y - 0.62)));
  col = mix(col, vec3(0.020, 0.026, 0.085) + uSkyLow * 0.05, bar * detail * 0.96);
  // an eviction notice stuck to the glass
  vec2 n = vUv - vec2(0.27, 0.36); float a = -0.07 + (k2 - 0.5) * 0.16; n = mat2(cos(a), -sin(a), sin(a), cos(a)) * n; n.x *= 0.8;
  float paper = 1.0 - smoothstep(0.0, 0.006 + px, box(n, vec2(0.118, 0.158) * (0.6 + 0.4 * vWho.z), 0.0));
  float ink = step(abs(n.x), 0.085) * step(0.42, fract(n.y * 24.0)) * step(n.y, 0.055); ink = max(ink, step(abs(n.x), 0.07) * step(abs(n.y - 0.10), 0.02));
  vec3 red = mix(vec3(0.95, 0.17, 0.07), vec3(1.0, 0.86, 0.78), ink * detail) * mix(0.42, 1.0, uDawn);
  col = mix(col, red, paper * step(0.02, vWho.z));
  // hover
  vec2 edge = min(vUv, 1.0 - vUv); float ring = 1.0 - smoothstep(0.022, 0.030, min(edge.x * 0.8, edge.y));
  col = mix(col * (1.0 + vWho.w * 0.35), vec3(1.6, 1.5, 1.35), ring * vWho.w);

  float f = 1.0 - exp(-uFogDensity * uFogDensity * vFog * vFog);
  gl_FragColor = vec4(mix(col, uFog, f * mix(0.72, 1.0, 1.0 - on * (1.0 - uDawn))), 1.0);
}`;

export const skyVertex = /* glsl */ `varying vec3 vP; void main() { vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
export const skyFragment = /* glsl */ `
uniform vec3 uTop, uMid, uLow, uFog; uniform vec3 uSun; uniform float uDawn; varying vec3 vP;
float h(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
void main() {
  vec3 v = normalize(vP); float y = v.y;
  vec3 c = mix(uLow, uMid, smoothstep(0.03, 0.26, y)); c = mix(c, uTop, smoothstep(0.16, 0.62, y)); c = mix(uFog, c, smoothstep(-0.005, 0.075, y));
  float sun = max(dot(v, normalize(uSun)), 0.0);
  c += vec3(1.0, 0.52, 0.26) * pow(sun, 7.0) * 0.42 * uDawn + vec3(1.0, 0.85, 0.62) * pow(sun, 260.0) * 1.4 * uDawn;
  vec3 g = floor(v * 190.0); float st = step(0.9984, h(g)); c += st * vec3(0.7, 0.8, 1.0) * smoothstep(0.12, 0.5, y) * (1.0 - uDawn) * h(g + 3.0) * 0.6;
  gl_FragColor = vec4(c, 1.0);
}`;

export const groundFragment = /* glsl */ `
uniform sampler2D tDiffuse; uniform vec3 uFog, uBase, uLamp; uniform float uFogDensity, uDawn, uWet; uniform vec3 uLampAt[4];
varying vec4 vP; varying vec3 vW; varying float vD;
float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec2 w = vW.xz; float n = noise(w * 0.42) * 0.6 + noise(w * 1.6) * 0.28 + noise(w * 7.0) * 0.12, grit = noise(w * 34.0);
  float puddle = smoothstep(0.50, 0.66, n);
  vec2 uv = vP.xy / vP.w; uv += (vec2(noise(w * 5.0), noise(w * 5.0 + 9.0)) - 0.5) * mix(0.010, 0.0012, puddle);
  vec3 r = vec3(0.0); float blur = mix(0.030, 0.004, puddle);
  for (int i = 0; i < 7; i++) { float o = (float(i) - 3.0) / 3.0; r += texture2D(tDiffuse, uv + vec2(o * blur * 0.18, o * blur * 1.9)).rgb; } r /= 7.0;
  vec3 V = normalize(cameraPosition - vW); float fres = 0.05 + 0.95 * pow(1.0 - clamp(V.y, 0.0, 1.0), 3.2);
  vec3 c = uBase * (0.72 + 0.4 * grit) * mix(1.0, 0.62, puddle);
  for (int i = 0; i < 4; i++) { vec3 L = uLampAt[i] - vW; float q = dot(L, L); c += uBase * uLamp * (L.y / sqrt(q)) * 22.0 / (1.0 + q); }
  c += min(r, vec3(2.2)) * fres * mix(0.30, 0.85, puddle) * uWet;
  float f = 1.0 - exp(-uFogDensity * uFogDensity * vD * vD);
  gl_FragColor = vec4(mix(c, uFog, f), 1.0);
}`;
export const groundVertex = /* glsl */ `uniform mat4 textureMatrix; varying vec4 vP; varying vec3 vW; varying float vD;
void main() { vP = textureMatrix * vec4(position, 1.0); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mv = viewMatrix * w; vD = -mv.z; gl_Position = projectionMatrix * mv; }`;

/** Last pass: a miniature-lens blur at top and bottom, a vignette, and fine grain so dark skies do not band. */
export const lens = {
  uniforms: { tDiffuse: { value: null }, uPx: { value: null }, uTime: { value: 0 }, uTilt: { value: 1 }, uFocus: { value: 0.5 }, uGrade: { value: null }, uGrain: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `uniform sampler2D tDiffuse; uniform vec2 uPx; uniform float uTime, uTilt, uFocus, uGrain; uniform vec3 uGrade; varying vec2 vUv;
  float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    float a = smoothstep(0.24, 0.62, abs(vUv.y - uFocus)) * uTilt; vec3 c = vec3(0.0); float tot = 0.0;
    if (a < 0.02) c = texture2D(tDiffuse, vUv).rgb;
    else { for (int i = 0; i < 16; i++) { float g = float(i) * 2.399963, r = sqrt((float(i) + 0.5) / 16.0) * a * 5.5; c += texture2D(tDiffuse, vUv + vec2(cos(g), sin(g)) * r * uPx).rgb; tot += 1.0; } c /= tot; }
    vec2 v = vUv - 0.5; c *= 1.0 - dot(v, v) * 0.42;
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, uGrade.x); c = mix(c, c * c * (3.0 - 2.0 * c), uGrade.y); c = pow(max(c, 0.0), vec3(uGrade.z));
    c += (h(vUv * 913.0 + fract(uTime)) - 0.5) * 0.014 * uGrain;
    gl_FragColor = vec4(c, 1.0);
  }`,
};
