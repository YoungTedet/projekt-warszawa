import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { worldUniforms } from './shared.js';
import { NOISE } from './noise.js';
import { crewTexture } from '../people/crew.js';

// Wspólne podstawy pojazdów (auta, autobusy, tramwaje, rowery): karoseria rozpięta na przekrojach, rysunek z płótna i jeden shader.
// Układ modelu: przód w stronę +x, góra +y, prawy bok +z, środek w połowie długości, koła na y = 0.
// aMat = (barwa, rodzaj); aHub = (oś obrotu x, y, z; 0 stałe, 1 toczy się, 2 toczy się i skręca, 3 korba); aUv dla tablic.
export const MAT = { MATTE: 0, GLOSS: 1, PAINT: 2, BODY: 3, FAR: 4, PLATE: 5, BOARD: 6, HEAD: 7, TAIL: 8 };

const set = (g, name, size, v) => { const n = g.attributes.position.count, a = new Float32Array(n * size); for (let i = 0; i < n; i++) a.set(v, i * size); g.setAttribute(name, new THREE.BufferAttribute(a, size)); };
export function part(g, kind, col = [1, 1, 1], hub = [0, 0, 0, 0]) {
  if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
  if (g.attributes.uv) { g.setAttribute('aUv', g.attributes.uv); g.deleteAttribute('uv'); } else set(g, 'aUv', 2, [0, 0]);
  set(g, 'aMat', 4, [...col, kind]); set(g, 'aHub', 4, hub); return g;
}
export const merge = (l) => mergeGeometries(l.filter(Boolean));
export const block = (w, h, d, x, y, z, kind, col, hub) => part(new THREE.BoxGeometry(w, h, d).translate(x, y, z), kind, col, hub);
export const blob = (rx, ry, rz, x, y, z, kind, col, n = 10) => part(new THREE.SphereGeometry(1, n, Math.ceil(n * 0.7)).scale(rx, ry, rz).translate(x, y, z), kind, col);
// Rurka między punktami; `k` boków.
export function pipe(a, b, r, kind, col, hub, k = 6) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length(), g = new THREE.CylinderGeometry(r, r, L, k, 1, true).translate(0, L / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(...a); return part(g, kind, col, hub);
}

// Interpolacja monotoniczna (PCHIP) po punktach [x, y]; bez falowania między nimi.
export function smooth(p) {
  const n = p.length, h = [], d = [], m = [];
  for (let i = 0; i < n - 1; i++) { h.push(p[i + 1][0] - p[i][0]); d.push((p[i + 1][1] - p[i][1]) / h[i]); }
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  return (x) => {
    if (x <= p[0][0]) return p[0][1]; if (x >= p[n - 1][0]) return p[n - 1][1];
    let i = 0; while (x > p[i + 1][0]) i++;
    const t = (x - p[i][0]) / h[i], a = t * t, b = a * t;
    return (2 * b - 3 * a + 1) * p[i][1] + (b - 2 * a + t) * h[i] * m[i] + (3 * a - 2 * b) * p[i + 1][1] + (b - a) * h[i] * m[i + 1];
  };
}
export const ramp = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Karoseria: zarys boczny `prof` (od tyłu do przodu), obrys z góry `plan` (połowa szerokości), linia pasa `belt`.
// Przekrój: bok od progu do pasa, półka pasa, pochylona kabina, dach z zaokrągloną krawędzią.
export class Shell {
  constructor(S) {
    Object.assign(this, { ledge: 0.035, tumble: 0.42, edge: 0.055, power: 3.4, bowF: 0.12, bowR: 0.06, flare: 0.016, ...S });
    const c = new THREE.CatmullRomCurve3(this.prof.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal');
    this.line = c.getSpacedPoints(600).map((p) => [p.x, p.y]); this.planAt = smooth(this.plan); this.beltAt = smooth(this.belt); this.hw = this.W / 2;
    this.sideAt = smooth(this.side ?? [[0, 0.9], [0.1, 0.955], [0.32, 0.985], [0.6, 1], [0.78, 0.996], [0.84, 0.984], [0.95, 0.965], [1, 0.945]]);
    this.x0 = this.line[0][0]; this.x1 = this.line.at(-1)[0];
  }
  // Punkt zarysu przy ułamku k długości linii.
  at(k) { const L = this.line, i = Math.max(0, Math.min(L.length - 1, Math.round(k * (L.length - 1)))); return L[i]; }
  // Przekrój w punkcie zarysu (x, H): wysokości i szerokości.
  sec(x, H) { const yb = Math.min(this.yb + (this.lift ?? 0.05) * (ramp(this.hw * 1.7, this.L / 2, x) + ramp(-this.hw * 1.7, -this.L / 2, x)), H - 0.02), ys = Math.max(yb + 0.005, Math.min(this.beltAt(x), H - 0.03)), w = this.planAt(x), g = Math.max(0, H - ys); return { x, H, yb, ys, w, z0: w * 0.945 - Math.min(this.ledge, g), z1: Math.max(0.05, w * 0.945 - Math.min(this.ledge, g) - this.tumble * Math.max(0, g - 0.05)), g }; }
  bow(x, z) { const q = (z / this.hw) ** 2; return x - (this.bowF * ramp(0, this.L * 0.4, x) - this.bowR * ramp(0, -this.L * 0.4, x)) * q; }
  sideZ(s, y) { const t = (y - s.yb) / (s.ys - s.yb); let z = s.w * this.sideAt(Math.max(0, Math.min(1, t))); for (const wx of this.wheels) { const d = Math.hypot(s.x - wx, y - this.r) - this.arch; if (d > -0.12) z += this.flare * Math.exp(-((d / 0.07) ** 2)) * ramp(0, 0.2, y - 0.1); } return z; }
  // u: 0…1 bok, 1…2 kabina, 2…3 dach do osi.
  point(s, u) {
    let y, z;
    if (u <= 1) { y = s.yb + (s.ys - s.yb) * u; z = this.sideZ(s, y); }
    else { const c = Math.min(this.edge, s.g * 0.6); if (u <= 2) { const t = u - 1; z = s.z0 + (s.z1 - s.z0) * t + 0.02 * Math.sin(t * Math.PI) * Math.min(1, s.g * 2); y = s.ys + Math.min(0.012, s.g * 0.3) + (s.g - c - Math.min(0.012, s.g * 0.3)) * t; } else { const k = Math.sin(((3 - u) * Math.PI) / 2); z = s.z1 * k; y = s.H - c * Math.pow(k, this.power); } }
    return [this.bow(s.x, z), y, z];
  }
  // Powierzchnia: n przekrojów zagęszczonych na łukach, a/b/c podziały boku, kabiny i dachu.
  mesh(n, a, b, c, kind) {
    const L = this.line, acc = [0]; for (let i = 1; i < L.length; i++) { const p = L[Math.max(0, i - 6)], q = L[i], r = L[Math.min(L.length - 1, i + 6)]; let t = Math.atan2(r[1] - q[1], r[0] - q[0]) - Math.atan2(q[1] - p[1], q[0] - p[0]); t = Math.abs(Math.atan2(Math.sin(t), Math.cos(t))); acc.push(acc[i - 1] + 0.35 + Math.min(1, t) * 5 + (Math.abs(q[1] - L[i - 1][1]) > 0.7 * Math.abs(q[0] - L[i - 1][0]) ? 0.6 : 0)); }
    const us = [...Array(a).keys()].map((i) => i / a).concat([1], [...Array(b).keys()].map((i) => 1 + (i + 0.35) / b), [...Array(c + 1).keys()].map((i) => 2 + i / c)), m = us.length * 2 - 1, pos = [], idx = [];
    for (let i = 0, j = 0; i < n; i++) { const g = (acc.at(-1) * i) / (n - 1); while (j < acc.length - 1 && acc[j] < g) j++; const s = this.sec(...L[j]), half = us.map((u) => this.point(s, u)); half.forEach((p) => pos.push(...p)); for (let k = us.length - 2; k >= 0; k--) pos.push(half[k][0], half[k][1], -half[k][2]); }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < m - 1; k++) { const p = i * m + k, q = p + m; idx.push(p, q, q + 1, p, q + 1, p + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    // Spód domyka bryłę, więc auto rzuca pełny cień; przy kołach jest węższy.
    const fp = [], fi = []; for (let i = 0; i < n; i++) { const o = i * m * 3, x = pos[o], cut = this.wheels.some((w) => Math.abs(x - w) < this.arch + 0.04) ? 0.3 : 0.03; for (const s of [1, -1]) fp.push(x, pos[o + 1] + 0.012, s * Math.max(0, pos[o + 2] - cut)); if (i) { const p = i * 2; fi.push(p - 2, p - 1, p, p - 1, p + 1, p); } }
    const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); f.setIndex(fi); f.computeVertexNormals();
    return merge([part(g, kind), part(f, MAT.MATTE, [0.008, 0.008, 0.008])]);
  }
  // x powierzchni przodu (dir = 1) albo tyłu (−1) w punkcie (z, y).
  endX(dir, z, y) {
    const L = this.line, n = L.length; z = Math.abs(z);
    for (let i = 0; i < n; i++) { const s = this.sec(...L[dir > 0 ? n - 1 - i : i]); if (y > s.H) continue; const w = y <= s.ys ? this.sideZ(s, Math.max(y, s.yb)) : s.g > 0.05 ? s.z0 + ((s.z1 - s.z0) * (y - s.ys)) / s.g : s.w * 0.93; if (w >= z) return this.bow(s.x, z); }
    return dir * this.L / 2;
  }
  // x na zarysie dla wysokości y, od przodu albo od tyłu.
  slopeX(dir, y) { const L = this.line, n = L.length; for (let i = 0; i < n; i++) { const p = L[dir > 0 ? n - 1 - i : i]; if (p[1] >= y) return p[0]; } return 0; }
  zAt(x, y) { let H = 0; for (const p of this.line) if (Math.abs(p[0] - x) < 0.03) H = Math.max(H, p[1]); const s = this.sec(x, H || 1); return y <= s.ys ? this.sideZ(s, y) : s.z0 + ((s.z1 - s.z0) * (y - s.ys)) / Math.max(0.05, s.g); }
}

// Płótno z rzutami: boki, przód, tył i góra. Drugie, o połowę mniejsze: R lakier, G szyba, B światło.
export class Skin {
  constructor({ L, W, H, both = false, w = 2048, side = 560, end = 464 }) {
    Object.assign(this, { L, W, H }); const h = side * (both ? 2 : 1) + end, ew = Math.round(Math.min(w * 0.3, end * (W / H) * 1.05));
    this.w = w; this.h = h; const y = h - end;
    this.v = { S: [0, 0, w, side], S2: both ? [0, side, w, side] : [0, 0, w, side], F: [0, y, ew, end], R: [ew, y, ew, end], T: [2 * ew, y, w - 2 * ew, end] };
    const mk = (k) => { const c = document.createElement('canvas'); c.width = w * k; c.height = h * k; const g = c.getContext('2d'); g.scale(k, k); return g; };
    this.c = mk(1); this.m = mk(0.5); this.fillAll([255, 255, 255], 1);
  }
  fillAll(rgb, paint) { this.c.fillStyle = `rgb(${rgb})`; this.c.fillRect(0, 0, this.w, this.h); this.m.fillStyle = `rgb(${paint * 255},0,0)`; this.m.fillRect(0, 0, this.w, this.h); }
  // Punkt modelu [x, y, z] w pikselach danego rzutu.
  px(v, [x, y, z]) { const r = this.v[v], u = v === 'F' ? 0.5 - z / this.W : v === 'R' ? 0.5 + z / this.W : v === 'S2' && this.v.S2 !== this.v.S && this.v.S2[1] ? 0.5 - x / this.L : 0.5 + x / this.L, t = v === 'T' ? 0.5 + z / this.W : 1 - y / this.H; return [r[0] + u * r[2], r[1] + t * r[3]]; }
  scale(v) { const r = this.v[v]; return v === 'T' ? r[2] / this.L : r[3] / this.H; }
  // Rysuje w obu płótnach. mat: 'paint' (cieniowanie lakieru), 'dark', 'glass', 'light'.
  run(v, mat, fn) {
    const r = this.v[v], M = { paint: '#f00', dark: '#000', glass: '#0f0', light: '#00f' }[mat];
    for (const g of [this.c, this.m]) { g.save(); g.beginPath(); g.rect(...r); g.clip(); fn(g, g === this.m ? M : null); g.restore(); }
  }
  poly(v, pts, mat, col, { round = 0, line = 0, open = false, alpha = 1, blur = 0 } = {}) {
    const p = pts.map((q) => this.px(v, q)), k = this.scale(v);
    this.run(v, mat, (g, m) => {
      if (m && mat === 'paint') return; g.globalAlpha = alpha; g.beginPath();
      const n = p.length, R = round * k;
      if (R && !open) for (let i = 0; i < n; i++) { const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], la = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, lc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, ra = Math.min(R, la / 2), rc = Math.min(R, lc / 2), s = [b[0] + ((a[0] - b[0]) / la) * ra, b[1] + ((a[1] - b[1]) / la) * ra], e = [b[0] + ((c[0] - b[0]) / lc) * rc, b[1] + ((c[1] - b[1]) / lc) * rc]; i ? g.lineTo(...s) : g.moveTo(...s); g.quadraticCurveTo(...b, ...e); }
      else p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
      if (!open) g.closePath();
      if (blur && !m) g.filter = `blur(${blur * k}px)`;
      const s = m ?? col; if (line) { g.lineWidth = line * k + (m || mat === 'paint' ? 0 : 2); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = s; g.stroke(); } else { g.fillStyle = s; g.fill(); if (!m && mat !== 'paint') { g.lineWidth = 2; g.strokeStyle = s; g.stroke(); } } // zapas, żeby maska nie odsłaniała bieli
    });
  }
  // Szczelina: ciemna linia z miękkim cieniem obok.
  gap(v, pts, w = 0.006) { this.poly(v, pts, 'paint', '#777', { open: true, line: w * 2.4, alpha: 0.45 }); this.poly(v, pts, 'dark', '#0b0c0d', { open: true, line: w }); }
  textures() {
    const t = (g, srgb) => { const x = new THREE.CanvasTexture(g.canvas); x.flipY = false; x.anisotropy = 8; if (srgb) x.colorSpace = THREE.SRGBColorSpace; return x; };
    return { map: t(this.c, true), mask: t(this.m, false) };
  }
  rects() { const f = (v) => new THREE.Vector4(this.v[v][0] / this.w, this.v[v][1] / this.h, this.v[v][2] / this.w, this.v[v][3] / this.h); return ['S', 'S2', 'F', 'R', 'T'].map(f); }
}

// Tablice rejestracyjne (zmyślone numery) i kierunkowe: jedna wspólna tekstura.
const BOARDS = ['17 WINNICA', '9 GOCŁAWEK', '15 P+R AL. KRAKOWSKA', '33 KIELECKA', '4 WYŚCIGI', '18 ŻERAŃ FSO', '35 BANACHA', '24 GOCŁAWEK', '175 PL. PIŁSUDSKIEGO', '517 URSUS-NIEDŹWIADEK', '520 MARYSIN', '521 FALENICA', '127 OŚ. GÓRCZEWSKA', '158 WITOLIN', '504 DW. CENTRALNY', '128 SZCZĘŚLIWICE'];
let signTexture = null;
function signs() {
  if (signTexture) return signTexture;
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 1024; g.fillStyle = '#050505'; g.fillRect(0, 0, 1024, 1024); g.textBaseline = 'middle'; g.textAlign = 'center';
  let q = 7711; const r = (n) => (q = (q * 16807) % 2147483647) % n, ab = 'ACEFGHJKLMNPRSTVWXY';
  for (let i = 0; i < 32; i++) { const x = (i % 4) * 256, y = (i >> 2) * 64; g.fillStyle = '#eceeec'; g.fillRect(x, y, 256, 64); g.fillStyle = '#17409a'; g.fillRect(x, y, 26, 64); g.fillStyle = '#fff'; g.font = '700 17px Arial'; g.fillText('PL', x + 13, y + 48); g.fillStyle = '#d9b83a'; g.beginPath(); g.arc(x + 13, y + 20, 6, 0, 7); g.lineWidth = 2; g.strokeStyle = '#d9b83a'; g.stroke();
    g.fillStyle = '#111'; g.font = '700 46px "Arial Narrow", Arial'; const s = ['WA', 'WB', 'WE', 'WI', 'WU', 'WX', 'WPI', 'WZ'][r(8)] + ' ' + Array.from({ length: 5 }, (_, k) => (k === 2 || k === 4 ? ab[r(ab.length)] : r(10))).join(''); g.fillText(s, x + 142, y + 35, 212); g.strokeStyle = '#222'; g.lineWidth = 3; g.strokeRect(x + 1.5, y + 1.5, 253, 61); }
  for (let i = 0; i < 16; i++) { const x = (i % 2) * 512, y = 512 + (i >> 1) * 64; g.fillStyle = '#ffe2a8'; g.font = '700 44px "Arial Narrow", Arial'; g.fillText(BOARDS[i], x + 256, y + 35, 490); }
  g.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 512; y < 1024; y += 4) g.fillRect(0, y, 1024, 1); // rastry diod
  signTexture = new THREE.CanvasTexture(c); signTexture.colorSpace = THREE.SRGBColorSpace; signTexture.anisotropy = 8; return signTexture;
}

// Otoczenie odbite w lakierze i szybach: niebo z barw pory dnia, pas zabudowy, jezdnia.
const ENV = `${NOISE}
  uniform vec3 uSkyTop, uSkyLow; uniform float uLamps;
  vec3 envAt(vec3 R, vec3 w){
    float a = atan(R.z, R.x) * 5. + w.x * 0.06 + w.z * 0.05, k = floor(a), f = smoothstep(0.4, 0.6, fract(a)), h = mix(nHash(vec2(k, 3.)), nHash(vec2(k + 1., 3.)), f), sky = 0.12 + 0.30 * h;
    vec3 s = mix(uSkyLow * 1.05, uSkyTop, smoothstep(0.1, 0.85, R.y)); s = mix(s, uSkyLow * 1.1, smoothstep(0.45, 0.8, nVal(R.xz / (abs(R.y) + 0.25) * 1.6 + 5.)) * 0.6);
    vec3 c = mix(uSkyLow * mix(vec3(0.16, 0.18, 0.16), vec3(0.36, 0.34, 0.31), nHash(vec2(k, 7.))), s, smoothstep(sky - 0.05, sky + 0.05, R.y));
    return mix(uSkyLow * 0.15, c, smoothstep(-0.08, 0.03, R.y)); }`;
// Wnętrze za szybą: promień od oka przecina fotele, kierownicę i ludzi. Bez dodatkowej geometrii.
// W wariancie REAL_FOLK ludzi rysuje People, a shader podaje tylko głębię wnętrza (cabinT), żeby fotele i słupki ich zasłaniały.
const CABIN = `
  uniform vec4 uCab, uSeat; uniform float uCabZ, uBus, uCrew; uniform sampler2D tCrew; float cabinT;
  vec4 crew(int k, float seed){ return texelFetch(tCrew, ivec2(k, int(uCrew + seed + 0.5)), 0); }
  vec3 skinOf(float k){ return mix(vec3(0.09, 0.045, 0.028), vec3(0.62, 0.42, 0.31), k); }
  float bx(vec3 o, vec3 d, vec3 c, vec3 h, inout vec3 n){ vec3 q = (o - c) / d, k = abs(h / d), a = -q - k, b = -q + k; float t = max(max(a.x, a.y), a.z), e = min(min(b.x, b.y), b.z); if (t > e || t < 0.) return 1e5; n = -sign(d) * step(a.yzx, a.xyz) * step(a.zxy, a.xyz); return t; }
  float el(vec3 o, vec3 d, vec3 c, vec3 r){ vec3 p = (o - c) / r, q = d / r; float a = dot(q, q), b = dot(p, q), D = b * b - a * (dot(p, p) - 1.); if (D < 0.) return 1e5; float t = (-b - sqrt(D)) / a; return t < 0. ? 1e5 : t; }
  // Człowiek z trzech elipsoid: tułów, głowa i barki; f = kierunek twarzy.
  void folk(vec3 o, vec3 d, vec3 g, vec4 top, vec4 hair, float tall, inout float t, inout vec3 n, inout vec3 c, inout bool pane){
    vec3 b = g - vec3(0.02, 0.46, 0.); float q = el(o, d, b, vec3(0.12, 0.30 + tall, 0.17)); if (q < t) { t = q; n = normalize((o + d * q - b) / vec3(0.12, 0.3, 0.17)); c = top.rgb * top.rgb; pane = false; }
    b.y = g.y - 0.27; q = el(o, d, b, vec3(0.09, 0.085, 0.215)); if (q < t) { t = q; n = normalize((o + d * q - b) / vec3(0.09, 0.085, 0.215)); c = top.rgb * top.rgb; pane = false; }
    q = el(o, d, g - vec3(0., 0.15, 0.), vec3(0.05, 0.1, 0.05)); if (q < t) { t = q; n = vec3(0., 0., sign(-d.z)); c = skinOf(hair.a) * 0.8; pane = false; }
    q = el(o, d, g, vec3(0.098, 0.122, 0.08)); if (q < t) { t = q; vec3 p = (o + d * q - g) / vec3(0.098, 0.122, 0.08); n = normalize(p); c = p.y > 0.45 - 0.25 * smoothstep(0.2, -0.5, p.x) || p.x < -0.3 ? hair.rgb * hair.rgb : skinOf(hair.a) * (1. - 0.45 * step(0.6, p.x) * step(abs(p.y - 0.12), 0.09) * step(abs(abs(p.z) - 0.38), 0.18)); pane = false; } }
  vec3 cabin(vec3 o, vec3 d, float seed, float lit, vec3 through){
    d += vec3(1e-4); vec3 n = vec3(0., 1., 0.), m; float t, q; vec3 c;
    // wyjście z kabiny: podłoga, sufit, przeciwległa ściana
    vec3 lo = vec3(uCab.w, uBus > 0.5 ? 0.38 : 0.28, -uCabZ), hi = vec3(uCab.z, uCab.y, uCabZ), e = max((lo - o) / d, (hi - o) / d); t = min(min(e.x, e.y), e.z); vec3 x = o + d * t; bool pane = false;
    if (t == e.y) c = d.y > 0. ? vec3(0.42, 0.41, 0.39) : vec3(0.05); else { pane = x.y > uCab.x; c = pane ? through : vec3(0.06); if (t == e.z) { float s = uBus > 0.5 ? smoothstep(0.05, 0.03, abs(fract(x.x / 1.45) - 0.5) * 1.45) : smoothstep(0.07, 0.05, abs(x.x - uSeat.w)); c = mix(c, vec3(0.04), s); } }
    if (uBus > 0.5) {
      if (d.y > 0. && t == e.y) c += (0.25 + 1.6 * uLamps) * smoothstep(0.12, 0.08, abs(abs(x.z) - 0.55));
      float P = 0.78, k = floor(o.x / P), s = sign(d.x);
      for (int i = 0; i < 7; i++) { float cx = (k + 0.5) * P; int col = (int(k) + 8) * 6; bool in_ = cx > uCab.w + 0.4 && cx < uCab.z - 1.5 && k > -8.5 && k < 7.5; if (in_) for (int j = 0; j < 2; j++) { float sz = j == 0 ? -0.78 : 0.78; vec4 who = crew(col + j * 2, seed); if (who.a < 0.2) continue;
          q = bx(o, d, vec3(cx - 0.25, 1.12, sz), vec3(0.035, 0.34, 0.42), m); if (q < t) { t = q; n = m; c = vec3(0.30, 0.03, 0.035); pane = false; }
          q = bx(o, d, vec3(cx - 0.02, 0.80, sz), vec3(0.22, 0.05, 0.42), m); if (q < t) { t = q; n = m; c = vec3(0.26, 0.03, 0.03); pane = false; }
          #ifndef REAL_FOLK
            if (who.a > 0.9) folk(o, d, vec3(cx - 0.08, 1.60, sz), who, crew(col + j * 2 + 1, seed), 0., t, n, c, pane);
          #endif
          }
        #ifndef REAL_FOLK
          if (in_) { vec4 who = crew(col + 4, seed); if (who.a > 0.9) { float z = mod(k, 2.) > 0.5 ? 0.12 : -0.12; vec3 g = vec3(cx + 0.12, 2.02, z); folk(o, d, g, who, crew(col + 5, seed), 0.05, t, n, c, pane); q = el(o, d, vec3(cx + 0.12, 0.85, z), vec3(0.1, 0.5, 0.14)); if (q < t) { t = q; n = normalize(vec3(o.xz + d.xz * q - vec2(cx + 0.12, z), 0.).xzy); c = vec3(0.045, 0.055, 0.08); pane = false; } } }
        #endif
        // żółta poręcz przy przejściu
        vec2 pc = vec2((k + 1.) * P, mod(k, 4.) < 2. ? 0.36 : -0.36), dd = d.xz; float A = dot(dd, dd), B = dot(o.xz - pc, dd), D = B * B - A * (dot(o.xz - pc, o.xz - pc) - 0.0004); if (D > 0. && mod(k, 2.) < 1.) { q = (-B - sqrt(D)) / A; if (q > 0. && q < t) { t = q; n = vec3(0., 0.3, 0.); c = vec3(0.75, 0.52, 0.03); pane = false; } }
        #ifdef REAL_FOLK
          for (int j = 0; j < 2; j++) { q = bx(o, d, vec3(cx, 2.22, j == 0 ? -0.36 : 0.36), vec3(0.016, 0.2, 0.006), m); if (q < t) { t = q; n = m; c = vec3(0.05); pane = false; } } // paski do trzymania
        #endif
        k += s; }
      for (int j = 0; j < 2; j++) { q = bx(o, d, vec3(0., 2.42, j == 0 ? -0.36 : 0.36), vec3(12., 0.016, 0.016), m); if (q < t) { t = q; n = m; c = vec3(0.75, 0.52, 0.03); pane = false; } } // drążek pod sufitem
      if (uSeat.x < 50.) { // stanowisko kierowcy: pulpit, kierownica, fotel i przegroda za plecami
        q = bx(o, d, vec3(uCab.z - 0.2, 0.75, 0.), vec3(0.36, 0.42, uCabZ - 0.12), m); if (q < t) { t = q; n = m; c = vec3(0.045, 0.047, 0.05); pane = false; }
        q = bx(o, d, vec3(uSeat.x - 0.06, 1.12, uSeat.y), vec3(0.06, 0.46, 0.24), m); if (q < t) { t = q; n = m; c = vec3(0.05, 0.05, 0.06); pane = false; }
        q = bx(o, d, vec3(uSeat.x - 0.42, 0.95, uSeat.y), vec3(0.03, 0.62, 0.5), m); if (q < t) { t = q; n = m; c = vec3(0.16, 0.165, 0.17); pane = false; }
        #ifndef REAL_FOLK
          if (lit > 0.5) { vec4 who = crew(0, seed); if (who.a > 0.9) folk(o, d, vec3(uSeat.x + 0.08, uSeat.z + 0.68, uSeat.y), who, crew(1, seed), 0., t, n, c, pane); }
        #endif
        vec3 w = vec3(uSeat.x + 0.56, uSeat.z + 0.385, uSeat.y), wn = normalize(vec3(-0.9, 0.42, 0.)); q = dot(w - o, wn) / dot(d, wn); if (q > 0. && q < t && abs(length(o + d * q - w) - 0.2) < 0.018) { t = q; n = wn; c = vec3(0.03); pane = false; } }
    } else {
      const float SH = 0.22; vec3 oo = o, dd = d; oo.x += (o.y - 0.5) * SH; dd.x += d.y * SH; // oparcia pochylone do tyłu
      for (int j = 0; j < 2; j++) { float z = j == 0 ? -0.36 : 0.36;
        q = bx(oo, dd, vec3(uSeat.x, uSeat.z - 0.32, z), vec3(0.06, 0.32, 0.23), m); if (q < t) { t = q; n = m; c = vec3(0.055, 0.055, 0.06); pane = false; }
        q = bx(oo, dd, vec3(uSeat.x + 0.01, uSeat.z + 0.10, z), vec3(0.045, 0.075, 0.12), m); if (q < t) { t = q; n = m; c = vec3(0.05); pane = false; }
        q = bx(oo, dd, vec3(uSeat.y + 0.01, uSeat.z + 0.05, z), vec3(0.04, 0.06, 0.12), m); if (q < t) { t = q; n = m; c = vec3(0.05); pane = false; } }
      q = bx(oo, dd, vec3(uSeat.y, uSeat.z - 0.32, 0.), vec3(0.07, 0.33, 0.62), m); if (q < t) { t = q; n = m; c = vec3(0.055, 0.055, 0.06); pane = false; }
      q = bx(o, d, vec3(uCab.z - 0.1, uCab.x - 0.28, 0.), vec3(0.5, 0.27, 0.72), m); if (q < t) { t = q; n = m; c = vec3(0.045); pane = false; }
      vec3 w = vec3(uSeat.x + 0.56, uSeat.z - 0.235, -0.36), wn = normalize(vec3(-0.9, 0.42, 0.)); q = dot(w - o, wn) / dot(d, wn); if (q > 0. && q < t) { vec3 p = o + d * q - w; float r = length(p); vec2 e = vec2(p.z, p.y / 0.91); e = vec2(e.x * cos(vD.y * 2.) + e.y * sin(vD.y * 2.), e.y * cos(vD.y * 2.) - e.x * sin(vD.y * 2.)); if (abs(r - 0.18) < 0.017 || (r < 0.18 && abs(e.y) < 0.02) || r < 0.055) { t = q; n = wn; c = vec3(0.03); pane = false; } }
      #ifndef REAL_FOLK
        if (lit > 0.5) for (int j = 0; j < 4; j++) { vec4 who = crew(j * 2, seed); if (who.a > 0.9) folk(o, d, vec3((j < 2 ? uSeat.x : uSeat.y) + 0.08, uSeat.z + 0.07, j == 0 || j == 2 ? -0.36 : 0.36), who, crew(j * 2 + 1, seed), 0., t, n, c, pane); }
      #endif
    }
    cabinT = max(t, 0.);
    if (pane) return c;
    vec3 p = o + d * t; float g = (0.30 + 0.30 * max(n.y, 0.) + 0.18 * abs(n.z)) * smoothstep(0.1, 1.15, p.y); // światło wpada przez szyby
    return c * (uSkyLow * g * 1.7 + (uBus > 0.5 ? vec3(1., 0.93, 0.8) * (0.12 + 0.75 * uLamps * lit) : vec3(0.))); }`;

// Materiał jednego typu pojazdu. skin = { map, mask, rects, L, W, H }, cab = { belt, roof, front, rear, z, seats, pillar }.
// `crew` = pierwszy wiersz załogi w crewTexture. Wariant `near` odsłania wnętrze dla prawdziwych postaci, a `glass` dokłada na to szybę.
export function vehicleMaterial({ skin, cab, arch = [99, 99, 0, 0], bus = false, top = 0.9, crew = 0 }, mode = '') {
  const m = new THREE.MeshPhongMaterial({ shininess: 220, specular: '#fff' }), flat = new THREE.Texture(), glass = mode === 'glass'; m.customProgramCacheKey = () => `pojazd3${mode}`;
  if (mode) m.defines = { REAL_FOLK: '' }; if (glass) Object.assign(m, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, forceSinglePass: true });
  const r = skin?.rects ?? Array(5).fill(new THREE.Vector4()), v = (value) => ({ value });
  const own = { tMap: v(skin?.map ?? flat), tMask: v(skin?.mask ?? flat), tSign: v(signs()), uV: v(r), uDim: v(new THREE.Vector4(skin?.L ?? 1, skin?.H ?? 1, skin?.W ?? 1, top)), uArch: v(new THREE.Vector4(...arch)), uBus: v(bus ? 1 : 0), uCrew: v(crew), tCrew: v(crewTexture()),
    uCab: v(new THREE.Vector4(cab?.belt ?? 1, cab?.roof ?? 1, cab?.front ?? 1, cab?.rear ?? -1)), uCabZ: v(cab?.z ?? 1), uSeat: v(new THREE.Vector4(...(cab?.seats ?? [0, -1, 1]), cab?.pillar ?? 0)) };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, own, { uSkyTop: worldUniforms.uSkyTop, uSkyLow: worldUniforms.uSkyLow, uLamps: worldUniforms.uLamps });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aMat, aHub, iData; attribute vec2 aUv; varying vec3 vP, vN, vW; varying vec2 vS; flat varying vec4 vMat, vD; flat varying vec3 vEye; flat varying mat3 vRot; flat varying float vFade;
      vec2 turn2(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(p.x * c + p.y * s, p.y * c - p.x * s); }`)
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal = normal, spun = position;
        if (aHub.w > 0.5) { float a = aHub.w > 2.5 ? iData.y : iData.x; spun.xy = aHub.xy + turn2(position.xy - aHub.xy, a); objectNormal.xy = turn2(normal.xy, a); if (aHub.w > 1.5 && aHub.w < 2.5) { spun.xz = aHub.xz + turn2(spun.xz - aHub.xz, -iData.y); objectNormal.xz = turn2(objectNormal.xz, -iData.y); } }`)
      .replace('#include <begin_vertex>', `vec3 transformed = spun; vP = spun; vN = objectNormal; vMat = aMat; vD = vec4(iData.xy, floor(iData.z), iData.w); vFade = iData.z - vD.z;
        mat4 iw = modelMatrix * instanceMatrix; vRot = mat3(iw); vEye = transpose(vRot) * (cameraPosition - iw[3].xyz); vW = (iw * vec4(spun, 1.)).xyz;
        vS = aMat.w > 5.5 ? (aUv * vec2(2., 1.) + vec2(2. * mod(vD.z, 2.), 7. - floor(mod(vD.z, 16.) / 2.))) / vec2(4., 16.) : (aUv + vec2(mod(vD.z, 4.), 15. - floor(mod(vD.z, 32.) / 4.))) / vec2(4., 16.);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vP, vN, vW; varying vec2 vS; flat varying vec4 vMat, vD; flat varying vec3 vEye; flat varying mat3 vRot; flat varying float vFade; uniform mat4 projectionMatrix;
      uniform sampler2D tMap, tMask, tSign; uniform vec4 uV[5], uDim, uArch; float kGlass, kPaint, kLight, kGloss; ${ENV} ${CABIN}`)
      .replace('#include <color_fragment>', `
        if (vFade > 0.004 && nHash(gl_FragCoord.xy) < vFade * 1.02) discard; // rozpływa się za skrajem mapy
        ${mode === 'near' ? 'if (uBus > 0.5 && vMat.w < 2.5 && vP.y > 0.38 && vP.y < uCab.x && abs(vP.z) < uCabZ - 0.03 && vP.x < uCab.z && vP.x > uCab.w) { vec2 g = mix(vP.xy, vEye.xy, clamp((sign(vEye.z) * uCabZ - vP.z) / (vEye.z - vP.z), 0., 1.)); if (min(distance(g, uArch.xz), distance(g, uArch.yz)) > uArch.w + 0.02) discard; } // przez szybę nie widać kół i nadkoli ponad podłogą' : ''}
        int kind = int(vMat.w + 0.5); vec3 base = vMat.rgb; kGlass = 0.; kPaint = 0.; kLight = 0.; kGloss = kind == 1 ? 1. : 0.; float eyeD = distance(vP, vEye);
        if (kind == 3 || kind == 4) {
          vec3 n = normalize(vN), a = abs(n) * vec3(1., uDim.w, 1.08), dx = dFdx(vP), dy = dFdy(vP), D = 1. / uDim.xyz; vec2 uv, gx, gy; vec4 q;
          if (kind == 3 && min(distance(vP.xy, uArch.xz), distance(vP.xy, uArch.yz)) < uArch.w) discard;
          if (a.z > a.x && a.z > a.y) { bool l = n.z < 0.; q = l ? uV[1] : uV[0]; float s = l && uV[1].y > 0. ? -1. : 1.; uv = vec2(0.5 + s * vP.x * D.x, 1. - vP.y * D.y); gx = vec2(s * dx.x * D.x, -dx.y * D.y); gy = vec2(s * dy.x * D.x, -dy.y * D.y); }
          else if (a.y > a.x) { q = uV[4]; uv = vec2(0.5 + vP.x * D.x, 0.5 + vP.z * D.z); gx = dx.xz * D.xz; gy = dy.xz * D.xz; }
          else { float s = n.x > 0. ? -1. : 1.; q = n.x > 0. ? uV[2] : uV[3]; uv = vec2(0.5 + s * vP.z * D.z, 1. - vP.y * D.y); gx = vec2(s * dx.z * D.z, -dx.y * D.y); gy = vec2(s * dy.z * D.z, -dy.y * D.y); }
          uv = q.xy + clamp(uv, 0.002, 0.998) * q.zw; gx *= q.zw; gy *= q.zw;
          vec3 k = textureGrad(tMask, uv, gx, gy).rgb; base = textureGrad(tMap, uv, gx, gy).rgb; kPaint = k.r; kGlass = k.g; kLight = k.b; kGloss = 0.35;
        } else if (kind == 2) kPaint = 1.; else if (kind == 5) { base = texture2D(tSign, vS).rgb; kGloss = 0.3; } else if (kind == 6) base = vec3(0.02);
        #ifdef USE_COLOR
          base *= mix(vec3(1.), vColor.rgb, kPaint);
        #endif
        diffuseColor.rgb = mix(base, vec3(0.), kGlass);
        ${glass ? 'if (kGlass < 0.02) discard; kPaint = kLight = kGloss = 0.; diffuseColor.rgb = vec3(0.);' : ''}`)
      .replace('#include <specularmap_fragment>', `float specularStrength = clamp(kPaint + ${mode === 'near' ? '' : 'kGlass +'} kLight + kGloss * 0.5, 0., 1.);`)
      .replace('#include <opaque_fragment>', `vec3 dir = normalize(vW - cameraPosition), wn = normalize(vRot * vN), R = reflect(dir, wn); float fr = pow(1. - clamp(dot(-dir, wn), 0., 1.), 5.), gl = max(max(kPaint, ${mode === 'near' ? '0.' : 'kGlass'}), max(kLight, kGloss * 0.4)); cabinT = 0.;
        if (kGlass > 0.01 && ${!glass}) { vec3 od = normalize(vP - vEye), inside = vec3(0.05, 0.055, 0.06) * uSkyLow; float near = 1. - smoothstep(uBus > 0.5 ? 60. : 26., uBus > 0.5 ? 90. : 38., eyeD);
          if (near > 0.) inside = mix(inside, cabin(vP, od, vD.z, vD.w, envAt(vRot * od, vW) * 0.85), near); else if (uBus > 0.5) inside += vec3(0.5, 0.45, 0.36) * uLamps * vD.w;
          outgoingLight += inside * ${mode === 'near' ? '1.' : '0.62'} * kGlass; }
        outgoingLight *= 1. - 0.1 * kPaint; outgoingLight += envAt(R, vW) * gl * mix(mix(0.05, 0.11, kPaint), 1., fr * 0.85);
        if (kLight > 0.01) { bool red = base.r > base.g * 2.; outgoingLight += kLight * base * (red ? vD.w * uLamps * 1.6 + step(1.5, vD.w) * 3.2 : vD.w > 0.5 ? 0.9 + 4.2 * uLamps : 0.); }
        if (kind == 6) outgoingLight += texture2D(tSign, vS).rgb * (1.1 + 0.6 * uLamps);
        if (kind == 7) outgoingLight += vMat.rgb * step(0.5, vD.w) * (0.8 + 3. * uLamps); if (kind == 8) outgoingLight += vMat.rgb * step(0.5, vD.w) * (0.4 + 2. * uLamps);
        #include <opaque_fragment>
        ${mode === 'near' ? `{ float fd = gl_FragCoord.z; if (kGlass > 0.5 && cabinT > 0.) { vec3 p = vP + normalize(vP - vEye) * cabinT; vec4 q = projectionMatrix * (viewMatrix * vec4(cameraPosition + vRot * (p - vEye), 1.));
          #ifdef USE_REVERSED_DEPTH_BUFFER
            fd = min(fd, q.z / q.w);
          #else
            fd = max(fd, q.z / q.w * 0.5 + 0.5);
          #endif
          } gl_FragDepth = fd; }` : ''}`);
    // Bufor jest już w sRGB, więc przyciemnienie i odbicie składają się w przybliżeniu jak w świetle liniowym.
    if (glass) sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', 'float gs = clamp(max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)), 0., 1.); gl_FragColor.rgb *= kGlass; gl_FragColor.a = mix(1., 0.81 * (1. - gs) / (1. + 1.5 * gs), kGlass);');
  };
  if (!mode) { const S = { skin, cab, arch, bus, top, crew }; let a, b; Object.defineProperties(m, { near: { get: () => (a ??= vehicleMaterial(S, 'near')) }, glass: { get: () => (b ??= vehicleMaterial(S, 'glass')) } }); }
  return m;
}
// Szyby puli bliskich pojazdów: te same instancje i wierzchołki, ale tylko trójkąty nadwozia.
export function glaze(of, material) {
  const g = new THREE.BufferGeometry(), k = of.geometry.attributes.aMat, ix = of.geometry.index; for (const n in of.geometry.attributes) g.setAttribute(n, of.geometry.attributes[n]); g.setIndex(ix);
  let n = 0; while (n < ix.count && k.getW(ix.getX(n)) === MAT.BODY) n += 3; g.setDrawRange(0, n);
  const m = new THREE.InstancedMesh(g, material, 1); m.instanceMatrix = of.instanceMatrix; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 6; m.receiveShadow = true;
  m.sync = () => { m.count = of.count; m.visible = of.count > 0; }; return m;
}

// Pula instancji jednego modelu z danymi iData = (obrót kół, skręt lub korba, numer, 0 postój / 1 jazda / 2 hamulec).
export function pool(geometry, material, n, { colors = false, shadow = true } = {}) {
  const g = new THREE.BufferGeometry(); g.setIndex(geometry.index); for (const k in geometry.attributes) g.setAttribute(k, geometry.attributes[k]);
  const d = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); d.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iData', d);
  const m = new THREE.InstancedMesh(g, material, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = true; m.count = 0;
  if (colors) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); }
  // lean = przechył w prawo, size = skala (rowery dopasowane do wzrostu jadącego)
  m.put = (x, z, a, roll, steer, seed, lit, col, lean = 0, size = 1) => {
    const i = m.count++, e = m.instanceMatrix.array, c = Math.cos(a) * size, s = Math.sin(a) * size, k = i * 16, cl = Math.cos(lean), sl = Math.sin(lean);
    e[k] = c; e[k + 1] = 0; e[k + 2] = s; e[k + 3] = 0; e[k + 4] = -s * sl; e[k + 5] = cl * size; e[k + 6] = c * sl; e[k + 7] = 0; e[k + 8] = -s * cl; e[k + 9] = -sl * size; e[k + 10] = c * cl; e[k + 11] = 0; e[k + 12] = x; e[k + 13] = 0; e[k + 14] = z; e[k + 15] = 1;
    d.array.set([roll, steer, seed, lit], i * 4); if (col) col.toArray(m.instanceColor.array, i * 3);
  };
  // Podnosi i pochyla ostatnio dodany pojazd (wiadukty).
  m.raise = (y, p) => { const e = m.instanceMatrix.array, k = (m.count - 1) * 16, ca = e[k], sa = e[k + 2], c = Math.cos(p), s = Math.sin(p); e[k] = ca * c; e[k + 1] = s; e[k + 2] = sa * c; e[k + 4] = -ca * s; e[k + 5] = c; e[k + 6] = -sa * s; e[k + 13] = y; };
  m.flush = () => { for (const b of [m.instanceMatrix, d, m.instanceColor]) if (b) { b.clearUpdateRanges(); if (m.count) { b.addUpdateRange(0, m.count * b.itemSize); b.needsUpdate = true; } } m.visible = m.count > 0; };
  return m;
}

// Miękki cień pod pojazdem: ziemia pod podwoziem prawie nie widzi nieba.
const contact = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: {},
  vertexShader: 'varying vec2 p; varying vec2 h; void main(){ h = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[2].xyz)); p = position.xz * h; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
  fragmentShader: 'varying vec2 p; varying vec2 h; void main(){ vec2 q = abs(p) - (h - 0.55); float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - 0.25; gl_FragColor = vec4(0., 0., 0., 0.85 * (1. - smoothstep(-0.45, 0.30, d))); }' });
export function contactPool(n) {
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), contact, n), o = new THREE.Object3D(); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.renderOrder = 4; m.count = 0; m.matrixAutoUpdate = false;
  m.put = (x, z, a, L, W) => { if (m.count >= n) return; o.position.set(x, 0, z); o.rotation.y = -a; o.scale.set(L / 2 + 0.3, 1, W / 2 + 0.3); o.updateMatrix(); m.setMatrixAt(m.count++, o.matrix); };
  m.flush = () => { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; }; return m;
}
