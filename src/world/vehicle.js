import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { worldUniforms } from './shared.js';
import { NOISE } from './noise.js';
import { bindGlass, glassUniforms } from './glass.js';
import { crewTexture } from '../people/crew.js';
import { BOARDS } from '../traffic/lines.js';

// Wspólne podstawy pojazdów (auta, autobusy, tramwaje, rowery): karoseria rozpięta na przekrojach, rysunek z płótna i jeden shader.
// Układ modelu: przód w stronę +x, góra +y, prawy bok +z, środek w połowie długości, koła na y = 0.
// aMat = (barwa, rodzaj); aHub = (oś obrotu x, y, z; 0 stałe, 1 toczy się, 2 toczy się i skręca, 3 korba, 4 skrzydło drzwi: x kierunek, z strona,
// 5 tylko w taksówce, 6 tylko w aucie firmowym); aUv dla tablic. DECAL: napis z przezroczystym tłem, aMat.x = 0 firma, 1 numer boczny, 2 „TAXI”.
export const MAT = { MATTE: 0, GLOSS: 1, PAINT: 2, BODY: 3, FAR: 4, PLATE: 5, BOARD: 6, HEAD: 7, TAIL: 8, DECAL: 9, PANE: 10, METAL: 11, LAMP: 12, CABIN: 13 };
// PANE: prawdziwa szyba (wnętrze jest siatką), CABIN: szyba z wnętrzem liczonym w shaderze (r = 1: granicę z lakierem wyznacza tekstura), METAL: odbicie w barwie metalu, LAMP: klosz świecący jak lampy z rysunku. Ułamek w aHub.w (1,25; 2,25): część przy kole, która się nie toczy (zacisk).
// Stan pojazdu w jednej liczbie (iData.w). lit: 0 postój, 1 jazda, 2 hamulec, 3 tył składu, 4 tył składu z hamulcem; turn: 1 w prawo, 2 w lewo, 3 oba;
// board: numer z BOARDS; door: 0 zamknięte … 1 otwarte.
export const flags = (lit, { turn = 0, taxi = false, board = 0, door = 0 } = {}) => lit + 8 * turn + (taxi ? 32 : 0) + 64 * board + Math.min(0.98, Math.max(0, door));
// Firmy na dostawczych (zmyślone): nazwa, dopisek, barwa napisu, barwa pasa, lakier. Które auto i która firma, wynika z numeru: patrz FIRM w shaderze.
export const FIRMS = [['SÓJKA', 'kurier miejski', '#14509e', '#f08a1c', '#e9eaea'], ['OutPost', 'odbierz, zanim odleci', '#17191c', '#17191c', '#ffcc14'], ['IKRA', 'złożysz jutro', '#ffd21f', '#ffd21f', '#0d3f73'], ['PIEKARNIA KŁOS', 'od 1987 roku', '#6b3a14', '#c98a2b', '#e6dcc4'],
  ['MALWA', 'kwiaciarnia', '#a81e5c', '#3d8a45', '#e9eaea'], ['HYDRO-SERWIS', 'awarie 24 h', '#1b6fb5', '#c4161c', '#e9eaea'], ['ZIELNIK', 'warzywa i owoce', '#ffffff', '#c9d94a', '#2f6b34'], ['DŹWIG-LIFT', 'konserwacja wind', '#1d2126', '#e2a90c', '#a7abae']];
export const firm = (seed) => (seed % 10 < 6 ? Math.floor(seed / 10) % 8 : -1);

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
    Object.assign(this, { scoop: 0, ledge: 0.035, tumble: 0.42, edge: 0.055, power: 3.4, bowF: 0.12, bowR: 0.06, flare: 0.016, ...S });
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
  // scoop: wklęśnięcie dołu drzwi między kołami, razem z ostrą krawędzią w `side` łamie odbicie na boku auta. Tylko dla aut z dwiema osiami: człony autobusów i tramwajów mają jedno koło albo żadnego, więc wzór dałby tam NaN.
  sideZ(s, y) { const t = (y - s.yb) / (s.ys - s.yb); let z = s.w * this.sideAt(Math.max(0, Math.min(1, t))); if (this.scoop) z -= this.scoop * Math.exp(-(((t - 0.34) / 0.15) ** 2)) * ramp(this.wheels[0] + this.arch, this.wheels[0] + this.arch + 0.35, s.x) * ramp(this.wheels[1] - this.arch, this.wheels[1] - this.arch - 0.35, s.x); for (const wx of this.wheels) { const d = Math.hypot(s.x - wx, y - this.r) - this.arch; if (d > -0.12) z += this.flare * Math.exp(-((d / 0.07) ** 2)) * ramp(0, 0.2, y - 0.1); } return z; }
  // u: 0…1 bok, 1…2 kabina, 2…3 dach do osi.
  point(s, u) {
    let y, z;
    if (u <= 1) { y = s.yb + (s.ys - s.yb) * u; z = this.sideZ(s, y); }
    else { const c = Math.min(this.edge, s.g * 0.6); if (u <= 2) { const t = u - 1; z = s.z0 + (s.z1 - s.z0) * t + 0.02 * Math.sin(t * Math.PI) * Math.min(1, s.g * 2); y = s.ys + Math.min(0.012, s.g * 0.3) + (s.g - c - Math.min(0.012, s.g * 0.3)) * t; } else { const k = Math.sin(((3 - u) * Math.PI) / 2); z = s.z1 * k; y = s.H - c * Math.pow(k, this.power); } }
    return [this.bow(s.x, z), y, z];
  }
  // Powierzchnia: n przekrojów zagęszczonych na łukach, a/b/c podziały boku, kabiny i dachu.
  mesh(n, a, b, c, kind, rows = null) {
    const L = this.line, acc = [0]; for (let i = 1; i < L.length; i++) { const p = L[Math.max(0, i - 6)], q = L[i], r = L[Math.min(L.length - 1, i + 6)]; let t = Math.atan2(r[1] - q[1], r[0] - q[0]) - Math.atan2(q[1] - p[1], q[0] - p[0]); t = Math.abs(Math.atan2(Math.sin(t), Math.cos(t))); acc.push(acc[i - 1] + 0.35 + Math.min(1, t) * 5 + (Math.abs(q[1] - L[i - 1][1]) > 0.7 * Math.abs(q[0] - L[i - 1][0]) ? 0.6 : 0)); }
    const us = (rows ?? [...Array(a).keys()].map((i) => i / a)).concat([1], [...Array(b).keys()].map((i) => 1 + (i + 0.35) / b), [...Array(c + 1).keys()].map((i) => 2 + i / c)), m = us.length * 2 - 1, pos = [], idx = [];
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
    this.c = mk(1); this.m = mk(0.5); this.fillAll([255, 255, 255], 1); this.r = mk(1); this.r.fillStyle = 'rgb(160,160,160)'; this.r.fillRect(0, 0, w, h); // r: relief, 160 = lico blachy, 10 stopni = 1 mm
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
    if (mat !== 'paint' || blur) this.sink(v, p, mat === 'light' ? 150 : mat === 'glass' ? 138 : 122, line * k, open);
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
  // Zagłębienie w reliefie: szyby, lampy, wloty i kratki leżą kilka milimetrów za blachą.
  sink(v, p, level, line, open) { const g = this.r; g.save(); g.beginPath(); g.rect(...this.v[v]); g.clip(); g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); if (!open) g.closePath(); g.lineCap = g.lineJoin = 'round'; const c = `rgb(${level},${level},${level})`; if (line) { g.strokeStyle = c; g.lineWidth = line; g.stroke(); } else { g.fillStyle = c; g.fill(); } g.restore(); }
  // Szczelina: ciemna linia z miękkim cieniem obok.
  gap(v, pts, w = 0.0028) { const p = pts.map((q) => this.px(v, q)), k = this.scale(v); for (const [m, c] of [[5, 150], [3.4, 128], [1.8, 96]]) this.sink(v, p, c, Math.max(1.6, w * m * k), true); this.poly(v, pts, 'paint', '#777', { open: true, line: w * 5, alpha: 0.4 }); this.poly(v, pts, 'dark', '#0e0f10', { open: true, line: w }); }
  textures() {
    const t = (g, srgb) => { const x = new THREE.CanvasTexture(g.canvas); x.flipY = false; x.anisotropy = 8; if (srgb) x.colorSpace = THREE.SRGBColorSpace; return x; };
    const W = this.r.canvas.width, H = this.r.canvas.height, s = this.r.getImageData(0, 0, W, H)?.data, d = new Uint8Array(W * H).fill(160); if (s) for (let i = 0; i < d.length; i++) d[i] = s[i * 4]; // w testach (Node) płótno jest atrapą
    const relief = new THREE.DataTexture(d, W, H, THREE.RedFormat); relief.unpackAlignment = 1; relief.magFilter = THREE.LinearFilter; relief.minFilter = THREE.LinearMipmapLinearFilter; relief.generateMipmaps = true; relief.anisotropy = 4; relief.needsUpdate = true; this.r = null; // jeden bajt na punkt
    return { map: t(this.c, true), mask: t(this.m, false), relief };
  }
  rects() { const f = (v) => new THREE.Vector4(this.v[v][0] / this.w, this.v[v][1] / this.h, this.v[v][2] / this.w, this.v[v][3] / this.h); return ['S', 'S2', 'F', 'R', 'T'].map(f); }
}

// Atlas 2048 × 2048: tablice rejestracyjne (zmyślone numery; po prawej zielone, dla aut elektrycznych), kierunkowe z lines.js, napisy firm i numery boczne.
let signTexture = null;
function signs() {
  if (signTexture) return signTexture;
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 2048; g.textBaseline = 'middle'; g.textAlign = 'center';
  let q = 7711; const r = (n) => (q = (q * 16807) % 2147483647) % n, ab = 'ACEFGHJKLMNPRSTVWXY', NARROW = '"Arial Narrow", Arial';
  for (let i = 0; i < 64; i++) { const x = (i % 4) * 256 + (i > 31 ? 1024 : 0), y = ((i % 32) >> 2) * 64; g.fillStyle = i > 31 ? '#8fcf9c' : '#eceeec'; g.fillRect(x, y, 256, 64); g.fillStyle = '#17409a'; g.fillRect(x, y, 26, 64); g.fillStyle = '#fff'; g.font = '700 17px Arial'; g.fillText('PL', x + 13, y + 48); g.beginPath(); g.arc(x + 13, y + 20, 6, 0, 7); g.lineWidth = 2; g.strokeStyle = '#d9b83a'; g.stroke();
    g.fillStyle = '#111'; g.font = `700 46px ${NARROW}`; const s = ['WA', 'WB', 'WE', 'WI', 'WU', 'WX', 'WPI', 'WZ', 'WD', 'WW', 'WR', 'WGM'][r(12)] + ' ' + Array.from({ length: 5 }, (_, k) => (k === 2 || k === 4 ? ab[r(ab.length)] : r(10))).join(''); g.fillText(s, x + 142, y + 35, 212); g.strokeStyle = '#222'; g.lineWidth = 3; g.strokeRect(x + 1.5, y + 1.5, 253, 61); }
  g.fillStyle = '#050505'; g.fillRect(0, 512, 1024, 1536);
  BOARDS.forEach(([n, to], i) => { const x = (i % 2) * 512, y = 512 + (i >> 1) * 48; g.fillStyle = '#ffd28a'; g.font = `700 44px ${NARROW}`; g.fillText(n, x + 58, y + 26, 104); g.textAlign = 'left'; g.font = `700 35px ${NARROW}`; g.fillText(to, x + 128, y + 26, 374); g.textAlign = 'center'; });
  g.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 512; y < 2048; y += 4) g.fillRect(0, y, 1024, 1); // rastry diod
  FIRMS.forEach(([name, sub, ink, line], i) => { const x = 1024 + (i % 2) * 512, y = 512 + (i >> 1) * 192; g.fillStyle = ink; g.font = `italic 800 92px ${NARROW}`; g.fillText(name, x + 256, y + 66, 480); g.font = `600 36px ${NARROW}`; g.fillText(sub, x + 256, y + 136, 440); g.fillStyle = line; g.fillRect(x + 24, y + 166, 464, 12); });
  for (let i = 0; i < 32; i++) { const x = 1024 + (i % 4) * 256, y = 1280 + (i >> 2) * 64; if (i === 31) { g.fillStyle = '#111'; g.font = '800 52px Arial'; g.fillText('TAXI', x + 128, y + 34); continue; } g.fillStyle = '#0b0c0d'; g.font = '700 54px Arial'; g.fillText(String([14, 27, 31, 42][i % 4] * 100 + r(90) + 10), x + 128, y + 34); }
  signTexture = new THREE.CanvasTexture(c); signTexture.colorSpace = THREE.SRGBColorSpace; signTexture.anisotropy = 8; return signTexture;
}

// Otoczenie odbite w lakierze i szybach: niebo z barw pory dnia, pas zabudowy, jezdnia.
// Zarys domów bierze z mapy wysokości światła (kwOpen.w), więc w karoserii widać prawdziwą ulicę. Wstawiać po <lights_pars_begin>.
const ENV_IN = `${NOISE}
  uniform vec3 uSkyTop, uSkyLow, gsMid; uniform float uLamps, uTime; uniform sampler2D tClouds;`, ENV = `
  vec3 envAt(vec3 R, vec3 w){
    float up = max(R.y, 0.); vec3 s = mix(mix(uSkyLow, gsMid, smoothstep(0., 0.22, up)), uSkyTop, smoothstep(0.10, 0.85, up)); // te same chmury co na niebie (sky.js, glass.js)
    vec4 cl = textureLod(tClouds, vec2(atan(R.x, -R.z) / 6.28319 + 0.5, pow(asin(min(up, 1.)) / 1.5708, 0.62)), 2.); s = mix(s, cl.rgb * cl.rgb, cl.a) * 0.9;
    float len = max(length(R.xz), 0.05), k = R.y / len, t = 9., far = 0., hit = 0.; vec2 d = R.xz / len;
    if (k > -0.03 && k < 4.) for (int i = 0; i < 5; i++) { vec2 uv = (w.xz + d * t - kwBox.xy) * kwBox.zw; float r = textureLod(kwOpen, uv, 0.).w * kwEdge(uv), c = smoothstep(-1.5, 1.5, r - w.y - k * t) * step(3., r); if (c > hit) { hit = c; far = t; } t = t * 1.7 + 4.; }
    float y = w.y + k * far, f = fract(y / 3.4), id = nHash(floor((w.xz + d * far) / 26.));
    vec3 wall = uSkyLow * mix(vec3(0.20, 0.19, 0.18), vec3(0.46, 0.42, 0.36), id) * (1. - 0.45 * smoothstep(0.22, 0.34, f) * smoothstep(0.88, 0.76, f)) + vec3(1., 0.72, 0.42) * uLamps * 0.10 * step(0.5, nHash(vec2(floor(y / 3.4), id)));
    wall = mix(wall, uSkyLow * 0.8, 1. - exp(-far / 400.)); vec3 c = mix(s, wall, hit);
    c = mix(uSkyLow * vec3(0.15, 0.17, 0.13), c, smoothstep(0., 0.05, R.y - 0.05 * nVal(vec2(atan(d.y, d.x) * 9. + w.x * 0.1, 3.)))); // auta, drzewa i ludzie nad samym horyzontem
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
    float up = uBus > 0.2 ? uBus - 0.38 : 0.; o.y -= up; // wysoka podłoga podnosi całe wyposażenie
    d += vec3(1e-4); vec3 n = vec3(0., 1., 0.), m; float t, q; vec3 c;
    // wyjście z kabiny: podłoga, sufit, przeciwległa ściana
    vec3 lo = vec3(uCab.w, uBus > 0.2 ? 0.38 : 0.28, -uCabZ), hi = vec3(uCab.z, uCab.y - up, uCabZ), e = max((lo - o) / d, (hi - o) / d); t = min(min(e.x, e.y), e.z); vec3 x = o + d * t; bool pane = false;
    if (t == e.y) c = d.y > 0. ? vec3(0.42, 0.41, 0.39) : vec3(0.05); else { pane = x.y > uCab.x - up; c = pane ? through : vec3(0.06); if (t == e.z) { float s = uBus > 0.2 ? smoothstep(0.05, 0.03, abs(fract(x.x / 1.45) - 0.5) * 1.45) : smoothstep(0.07, 0.05, abs(x.x - uSeat.w)); c = mix(c, vec3(0.04), s); } }
    if (uBus > 0.2) {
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
    return c * (uSkyLow * g * (uBus > 0.2 ? 1.7 : 2.6) + (uBus > 0.2 ? vec3(1., 0.93, 0.8) * (0.12 + 0.75 * uLamps * lit) : vec3(0.))); }`;

// Materiał jednego typu pojazdu. skin = { map, mask, rects, L, W, H }, cab = { belt, roof, front, rear, z, seats, pillar }.
// `crew` = pierwszy wiersz załogi w crewTexture. Wariant `near` odsłania wnętrze dla prawdziwych postaci, a `glass` dokłada na to szybę.
export function vehicleMaterial({ skin, cab, arch = [99, 99, 0, 0], bus = false, top = 0.9, crew = 0, taxi = [0, 0, 0], duo = 99, green = 0, lamp = [0, 0, 0, 0], clean = false, atlas = null }, mode = '') {
  const m = new THREE.MeshPhongMaterial({ shininess: 220, specular: '#fff' }), flat = new THREE.Texture(), glass = mode === 'glass'; m.customProgramCacheKey = () => `${clean ? 'czysty' : ''}${atlas ? 'atlas' : ''}` + (`pojazd6${bus ? 'b' : ''}${mode}`); bindGlass(m);
  if (mode) m.defines = { REAL_FOLK: '' }; if (glass) Object.assign(m, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, forceSinglePass: true });
  const r = skin?.rects ?? Array(5).fill(new THREE.Vector4()), v = (value) => ({ value });
  const own = { ...(atlas && { tAtlas: v(atlas) }), tMap: v(skin?.map ?? flat), tMask: v(skin?.mask ?? flat), tRelief: v(skin?.relief ?? flat), tSign: v(signs()), uV: v(r), uDim: v(new THREE.Vector4(skin?.L ?? 1, skin?.H ?? 1, skin?.W ?? 1, top)), uArch: v(new THREE.Vector4(...arch)), uBus: v(bus ? cab.floor ?? 0.38 : 0), uTaxi: v(new THREE.Vector4(...taxi, duo)), uDoor: v(new THREE.Vector4(...[0, 1, 2, 3].map((i) => (bus ? cab.doors?.[i] : null) ?? 1e3))), uDoorY: v(new THREE.Vector4(...(cab?.doorY ?? [0, 0]), green, 0)), uLamp: v(new THREE.Vector4(...lamp)), uCrew: v(crew), tCrew: v(crewTexture()),
    uCab: v(new THREE.Vector4(cab?.belt ?? 1, cab?.roof ?? 1, cab?.front ?? 1, cab?.rear ?? -1)), uCabZ: v(cab?.z ?? 1), uSeat: v(new THREE.Vector4(...(cab?.seats ?? [0, -1, 1]), cab?.pillar ?? 0)) };
  m.onBeforeCompile = (sh) => {
    glassUniforms(sh); Object.assign(sh.uniforms, own, { uSkyTop: worldUniforms.uSkyTop, uSkyLow: worldUniforms.uSkyLow, uLamps: worldUniforms.uLamps, uTime: worldUniforms.uTime });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aMat, aHub, iData; attribute vec2 aUv, iTilt; uniform vec4 uDoorY; flat varying vec4 vX; varying vec3 vP, vN, vW; varying vec2 vS; varying vec4 vMat; flat varying vec4 vD; flat varying vec3 vEye; flat varying mat3 vRot; flat varying float vFade;
      vec2 turn2(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(p.x * c + p.y * s, p.y * c - p.x * s); }`)
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal = normal, spun = position; float F = floor(iData.w), lit8 = mod(F, 8.), seed = floor(iData.z), door = iData.w - F;
        vX = vec4(mod(floor(F / 8.), 4.), mod(floor(F / 32.), 2.), floor(F / 64.), iData.y < -0.5 ? -door : door); vP = position;
        if (aHub.w > 3.5) { // skrzydło drzwi wysuwa się przed burtę i odjeżdża na bok; koguty i napisy firm znikają tam, gdzie ich nie ma
          bool wrong = uDoorY.w < 0.5 && aHub.z * vX.w < 0., off = aHub.w > 5.5 ? mod(seed, 10.) > 5.5 : aHub.w > 4.5 ? vX.y < 0.5 : aHub.w < 4.1 && (door < 0.01 || wrong); // 4,25: skrzydło z pobranego modelu, widoczne także zamknięte
          if (aHub.w < 4.5 && !wrong) spun += vec3(aHub.x * 0.62 * smoothstep(0.12, 1., door), 0., aHub.z * 0.085 * smoothstep(0., 0.25, door)); if (off) spun = vec3(0.);
        } else if (aHub.w > 0.5) { float a = aHub.w > 2.5 ? iData.y : fract(aHub.w) > 0.1 ? 0. : iData.x; spun.xy = aHub.xy + turn2(position.xy - aHub.xy, a); objectNormal.xy = turn2(normal.xy, a); if (aHub.w > 1.5 && aHub.w < 2.5) { spun.xz = aHub.xz + turn2(spun.xz - aHub.xz, -iData.y); objectNormal.xz = turn2(objectNormal.xz, -iData.y); } }`)
      .replace('#include <begin_vertex>', `if (aHub.w < 0.5 || aHub.w > 3.5) { if (aHub.w < 0.5) vP = spun; float h = spun.y - 0.45; spun += vec3(-h * iTilt.x, spun.x * iTilt.x - spun.z * iTilt.y, h * iTilt.y); } else vP = spun; // nadwozie nurkuje i przechyla się na kołach
        vec3 transformed = spun; vN = objectNormal; vMat = aMat; vD = vec4(iData.xy, seed, lit8 > 2.5 ? (lit8 > 3.5 ? 2.4 : 0.4) : lit8); vFade = iData.z - seed;
        if (aHub.w > 0.5 && aHub.w < 2.5 && aMat.w > 0.5 && aMat.w < 1.5) { float a = fract(seed * 0.7548777); vMat.rgb *= a < 0.24 ? 0.14 : 0.55 + 0.6 * a; } // felgi: czarne, szare, jasne
        mat4 iw = modelMatrix * instanceMatrix; vRot = mat3(iw); vEye = transpose(vRot) * (cameraPosition - iw[3].xyz) / dot(vRot[0], vRot[0]); vW = (iw * vec4(spun, 1.)).xyz;
        vec4 cell = vec4(mod(seed, 4.) * 256. + (uDoorY.z > 0.5 || (uDoorY.z > -0.5 && fract(seed * 0.38196) < 0.07) ? 1024. : 0.), floor(mod(seed, 32.) / 4.) * 64., 256., 64.); // tablica; co czternaste auto jest elektryczne
        if (aMat.w > 8.5) { float n = aMat.x > 1.5 ? 31. : mod(seed, 31.), i = mod(floor(seed / 10.), 8.); cell = aMat.x < 0.5 ? vec4(1024. + mod(i, 2.) * 512., 512. + floor(i / 2.) * 192., 512., 192.) : vec4(1024. + mod(n, 4.) * 256., 1280. + floor(n / 4.) * 64., 256., 64.); }
        else if (aMat.w > 5.5) cell = vec4(mod(vX.z, 2.) * 512., 512. + floor(vX.z / 2.) * 48., 512., 48.);
        vS = vec2(cell.x + aUv.x * cell.z, 2048. - cell.y - (1. - aUv.y) * cell.w) / 2048.;${atlas ? ' if (aMat.w < 4.5 || aMat.w > 9.5) vS = aUv;' : ''}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vP, vN, vW; varying vec2 vS; varying vec4 vMat; flat varying vec4 vD; flat varying vec3 vEye; flat varying mat3 vRot; flat varying float vFade; flat varying vec4 vX; uniform mat4 projectionMatrix; uniform vec4 uLamp, uTaxi, uDoor, uDoorY; float kHole = 0.;
      uniform sampler2D tMap, tMask, tSign, tRelief;${atlas ? ' uniform sampler2D tAtlas;' : ''} vec3 kBump = vec3(0.); uniform vec4 uV[5], uDim, uArch; float kGlass, kPaint, kLight, kGloss; ${ENV_IN} ${CABIN}`)
      .replace('#include <lights_pars_begin>', `#include <lights_pars_begin>${ENV}`)
      .replace('#include <color_fragment>', `
        if (vFade > 0.004 && nHash(gl_FragCoord.xy) < vFade * 1.02) discard; // rozpływa się za skrajem mapy
        ${mode === 'near' ? 'if (uBus > 0.2 && vMat.w < 1.5 && vP.y > uBus && vP.y < uCab.x && abs(vP.z) < uCabZ - 0.03 && vP.x < uCab.z && vP.x > uCab.w) { vec2 g = mix(vP.xy, vEye.xy, clamp((sign(vEye.z) * uCabZ - vP.z) / (vEye.z - vP.z), 0., 1.)); if (min(distance(g, uArch.xz), distance(g, uArch.yz)) > uArch.w + 0.02) discard; } // przez szybę nie widać kół i nadkoli ponad podłogą' : ''}
        int kind = int(vMat.w + 0.5); vec3 base = vMat.rgb; kGlass = 0.; kPaint = 0.; kLight = 0.; kGloss = kind == 1 ? 1. : 0.; float eyeD = distance(vP, vEye);${atlas ? ' vec4 skin = vec4(1.); if ((kind < 5 || kind > 9) && vS.x > -0.001) { skin = texture2D(tAtlas, vS); base *= skin.rgb; }' : ''}
        if (kind == 3 || kind == 4) {
          vec3 n = normalize(vN), a = abs(n) * vec3(1., uDim.w, 1.08), dx = dFdx(vP), dy = dFdy(vP), D = 1. / uDim.xyz; vec2 uv, gx, gy; vec4 q;
          if (kind == 3 && min(distance(vP.xy, uArch.xz), distance(vP.xy, uArch.yz)) < uArch.w) discard;
          if (a.z > a.x && a.z > a.y) { bool l = n.z < 0.; q = l ? uV[1] : uV[0]; float s = l && uV[1].y > 0. ? -1. : 1.; uv = vec2(0.5 + s * vP.x * D.x, 1. - vP.y * D.y); gx = vec2(s * dx.x * D.x, -dx.y * D.y); gy = vec2(s * dy.x * D.x, -dy.y * D.y); }
          else if (a.y > a.x) { q = uV[4]; uv = vec2(0.5 + vP.x * D.x, 0.5 + vP.z * D.z); gx = dx.xz * D.xz; gy = dy.xz * D.xz; }
          else { float s = n.x > 0. ? -1. : 1.; q = n.x > 0. ? uV[2] : uV[3]; uv = vec2(0.5 + s * vP.z * D.z, 1. - vP.y * D.y); gx = vec2(s * dx.z * D.z, -dx.y * D.y); gy = vec2(s * dy.z * D.z, -dy.y * D.y); }
          uv = q.xy + clamp(uv, 0.002, 0.998) * q.zw; gx *= q.zw; gy *= q.zw;
          vec3 k = textureGrad(tMask, uv, gx, gy).rgb; base = textureGrad(tMap, uv, gx, gy).rgb;
          // Reflektor: odbłyśnik leży 5 cm za kloszem, więc rysunek lampy przesuwa się względem krawędzi.
          if (kind == 3 && n.x > 0. && a.x >= a.z && a.x >= a.y && k.r < 0.3 && k.g < 0.3 && eyeD < 14. && abs(vP.z) > uLamp.x && abs(vP.z) < uLamp.y && vP.y > uLamp.z && vP.y < uLamp.w) { vec3 e = vP - vEye; vec2 o = clamp(e.zy / min(e.x, -0.3) * -0.05, -0.04, 0.04) * D.zy * -q.zw; vec3 k2 = textureGrad(tMask, uv + o, gx, gy).rgb; if (k2.r > 0.3 || k2.g > 0.3) base *= 0.35; else { base = textureGrad(tMap, uv + o, gx, gy).rgb; k = k2; } }
          ${mode && !bus ? `{ vec2 px = 1. / vec2(textureSize(tRelief, 0)); float h0 = textureGrad(tRelief, uv, gx, gy).r, hu = textureGrad(tRelief, uv + vec2(px.x, 0.), gx, gy).r - h0, hv = textureGrad(tRelief, uv + vec2(0., px.y), gx, gy).r - h0; // relief: szczeliny, krawędzie lamp i wlotów łapią światło
            vec2 m = vec2(hu, hv) * 0.0255 / (px / q.zw), e = m * (1. - smoothstep(16., 30., eyeD));
            if (a.z > a.x && a.z > a.y) kBump = vec3(-e.x / uDim.x * (n.z < 0. && uV[1].y > 0. ? -1. : 1.), e.y / uDim.y, 0.); else if (a.y > a.x) kBump = vec3(-e.x / uDim.x, 0., -e.y / uDim.z); else kBump = vec3(0., e.y / uDim.y, -e.x / uDim.z * (n.x > 0. ? -1. : 1.)); float bl = length(kBump); kBump *= min(1., 0.9 / max(bl, 1e-4)); }` : ''}
          kPaint = k.r; kGlass = k.g; kLight = k.b; kGloss = 0.35;
          if (a.z > a.x && a.z > a.y) {
            if (vX.y > 0.5 && kPaint > 0.5 && vP.x > uTaxi.x && vP.x < uTaxi.y && abs(vP.y - uTaxi.z) < 0.05) { base = vP.y > uTaxi.z ? vec3(0.87, 0.52, 0.01) : vec3(0.55, 0.012, 0.015); kPaint = 0.; kGloss = 0.6; } // pas taksówki
            float open = abs(vX.w); if (open > 0.01 && vP.z * vX.w > 0. && vP.y > uDoorY.x && vP.y < uDoorY.y && kind == 3) { vec4 dd = abs(uDoor - vP.x); if (min(min(dd.x, dd.y), min(dd.z, dd.w)) < 0.64 * smoothstep(0.12, 1., open)) { kHole = 1.; kPaint = kLight = kGloss = 0.; kGlass = 1.; base = vec3(0.);
              if (vP.y < uBus + 0.02) { float st = fract((uBus - vP.y) / 0.27); kGlass = 0.; base = mix(vec3(0.035), vec3(0.62, 0.42, 0.02), step(0.86, st)); } } } } // otwarte drzwi: widać wnętrze, a pod podłogą stopnie z żółtą krawędzią
        } else if (kind == 9) { vec4 t = texture2D(tSign, vS); if (t.a < 0.45) discard; base = t.rgb / t.a; kGloss = 0.3; } else if (kind == 2) { kPaint = 1.; if (vX.y > 0.5 && abs(vN.z) > 0.6 && vP.x > uTaxi.x && vP.x < uTaxi.y && abs(vP.y - uTaxi.z) < 0.05) { base = vP.y > uTaxi.z ? vec3(0.87, 0.52, 0.01) : vec3(0.55, 0.012, 0.015); kPaint = 0.; kGloss = 0.6; } } else if (kind == 10) { ${mode === 'near' ? 'discard;' : 'kGlass = 1.; base = vec3(0.);'} } else if (kind == 12) kLight = 1.; else if (kind == 13) { kGlass = 1.;${atlas ? ' if (vMat.r > 0.5) { kGlass = 1. - smoothstep(0.4, 0.6, skin.a); kPaint = 1. - kGlass; }' : ''} base *= 1. - kGlass; } else if (kind == 5) { base = texture2D(tSign, vS).rgb; kGloss = 0.3; } else if (kind == 6) base = vec3(0.02);
        ${atlas ? 'kPaint *= skin.a; kGloss *= skin.a;' : ''}
        #ifdef USE_COLOR
          base *= mix(vec3(1.), vColor.rgb, kPaint); if (vP.y > uTaxi.w && kPaint > 0.5 && fract(vD.z * 0.6180339) < 0.3) base = vec3(0.012); // czarny dach
          if (uBus < 0.2 && kPaint > 0.01) { // lakier metaliczny ciemnieje ku krawędziom; kurz osiada przy progach i za kołami
            float lum = dot(vColor.rgb, vec3(0.3, 0.6, 0.1)), nv = clamp(dot(normalize(vN), normalize(vEye - vP)), 0., 1.); base *= mix(1., mix(0.62, 1.12, nv), kPaint * step(0.35, fract(vD.z * 0.7320508)) * smoothstep(0.9, 0.6, lum));
            float dirt = fract(vD.z * 0.4142136), low = smoothstep(0.62, 0.2, vP.y), arc = min(distance(vP.xy, uArch.xz + vec2(-0.12, 0.)), distance(vP.xy, uArch.yz + vec2(-0.12, 0.))) - uArch.w, dust = (low * low * 0.75 + 0.4 * smoothstep(0.22, 0., arc) * smoothstep(0.75, 0.35, vP.y)) * (0.35 + 0.65 * dirt)${clean ? ' * 0.08' : ''};
            if (eyeD < 30.) dust *= 0.55 + 0.9 * nVal(vP.xy * vec2(9., 14.) + vD.z); base = mix(base, vec3(0.17, 0.15, 0.125), clamp(dust, 0., 0.7) * kPaint); kPaint *= 1. - 0.7 * clamp(dust, 0., 1.); }
        #endif
        diffuseColor.rgb = mix(base, vec3(0.), kGlass);
        ${glass ? 'if (kGlass < 0.02 || kHole > 0.5) discard; kPaint = kLight = kGloss = 0.; diffuseColor.rgb = vec3(0.);' : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${mode && !bus ? 'if (dot(kBump, kBump) > 1e-5 && kGlass < 0.5) normal = normalize(normal + mat3(viewMatrix) * (vRot * kBump));' : ''}`)
      // Na krawędziach cieńszych niż piksel normalna skacze: połysk i odbicie (calm) słabną tam, bo inaczej iskrzą.
      .replace('#include <specularmap_fragment>', `float specularStrength = clamp(kPaint + ${mode === 'near' ? '' : 'kGlass * (1. - kHole) +'} kLight + kGloss * 0.5, 0., 1.) * (uBus > 0.2 ? 0.3 : 0.6); { vec3 dn = fwidth(normalize(vN) + kBump); specularStrength /= 1. + 30. * max(0., dot(dn, dn) - 0.01); }`)
      .replace('#include <lights_phong_fragment>', '#include <lights_phong_fragment>\nmaterial.specularShininess = mix(shininess, 700., kGlass);') // szyba jest gładsza niż lakier: słońce to mały błysk, nie plama
      .replace('#include <opaque_fragment>', `vec3 dir = normalize(vW - cameraPosition), wn = normalize(vRot * (normalize(vN) + (kGlass < 0.5 ? kBump : vec3(0.)))), R = reflect(dir, wn), E = envAt(R, vW), dw = fwidth(wn); float calm = 1. / (1. + 14. * max(0., dot(dw, dw) - 0.015)), fr = pow(1. - clamp(dot(-dir, wn), 0., 1.), 5.) * calm, gl = calm * max(max(kPaint, ${mode === 'near' ? '0.' : 'kGlass * (1. - kHole)'}), max(kLight, kGloss * 0.4)); cabinT = 0.;
        if (kGlass > 0.01 && ${!glass}) { vec3 od = normalize(vP - vEye), inside = vec3(0.05, 0.055, 0.06) * uSkyLow; float near = 1. - smoothstep(uBus > 0.2 ? 60. : 26., uBus > 0.2 ? 90. : 38., eyeD);
          if (near > 0.) inside = mix(inside, cabin(vP, od, vD.z, vD.w, envAt(vRot * od, vW) * 0.85), near); else if (uBus > 0.2) inside += vec3(0.5, 0.45, 0.36) * uLamps * vD.w;
          outgoingLight += inside * ${mode === 'near' ? '1.' : 'mix(0.62, 1., kHole)'} * kGlass; }
        outgoingLight *= 1. - 0.1 * kPaint; if (kind == 2) gl *= smoothstep(0.05, 0.75, vMat.r); if (kind == 11) outgoingLight = outgoingLight * 0.3 + E * base * (0.85 + fr); outgoingLight += E * gl * mix(mix(0.05, uBus > 0.2 ? 0.045 : ${clean ? '0.065' : '0.11'}, kPaint), 1., fr * (uBus > 0.2 ? 0.6 : 0.85));
        if (kLight > 0.01) { bool amber = base.r > base.g * 2. && base.g > base.r * 0.12, red = !amber && base.r > base.g * 2.; float side = vX.x > 2.5 ? 1. : vX.x > 1.5 ? step(vP.z, 0.) : vX.x > 0.5 ? step(0., vP.z) : 0.;
          outgoingLight += kLight * base * (amber ? side * step(fract(uTime * 1.45 + vD.z * 0.37), 0.52) * 7. : red ? vD.w * uLamps * 1.6 + step(1.5, vD.w) * 3.2 : vD.w > 0.5 && vD.w < 2.2 ? (uBus > 0.2 ? 0.45 : 0.9) + 4.2 * uLamps : 0.); }
        if (kind == 6) outgoingLight += texture2D(tSign, vS).rgb * (1.1 + 0.6 * uLamps);
        if (kind == 9 && vMat.r > 1.5) outgoingLight += base * uLamps * step(0.5, vD.w); if (kind == 7) outgoingLight += vMat.rgb * step(0.5, vD.w) * (0.8 + 3. * uLamps); if (kind == 8) outgoingLight += vMat.rgb * step(0.5, vD.w) * (0.4 + 2. * uLamps);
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
  if (!mode) { const S = { skin, cab, arch, bus, top, crew, taxi, duo, green, clean, atlas }; let a, b; Object.defineProperties(m, { near: { get: () => (a ??= vehicleMaterial(S, 'near')) }, glass: { get: () => (b ??= vehicleMaterial(S, 'glass')) } }); }
  return m;
}
// Szyby puli bliskich pojazdów: te same instancje i wierzchołki, ale tylko trójkąty nadwozia.
export function glaze(of, material) {
  const g = new THREE.BufferGeometry(), k = of.geometry.attributes.aMat, ix = of.geometry.index; for (const n in of.geometry.attributes) g.setAttribute(n, of.geometry.attributes[n]); g.setIndex(ix);
  let n = 0; while (n < ix.count && [MAT.BODY, MAT.PANE, MAT.CABIN].includes(k.getW(ix.getX(n)))) n += 3; g.setDrawRange(0, n);
  const m = new THREE.InstancedMesh(g, material, 1); m.instanceMatrix = of.instanceMatrix; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 6; m.receiveShadow = true;
  m.sync = () => { m.count = of.count; m.visible = of.count > 0; }; return m;
}

// Pula instancji jednego modelu z danymi iData = (obrót kół, skręt lub korba, numer, 0 postój / 1 jazda / 2 hamulec).
export function pool(geometry, material, n, { colors = false, shadow = true } = {}) {
  const g = new THREE.BufferGeometry(); g.setIndex(geometry.index); for (const k in geometry.attributes) g.setAttribute(k, geometry.attributes[k]);
  const d = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); d.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iData', d); const w = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); w.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iTilt', w);
  const m = new THREE.InstancedMesh(g, material, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = true; m.count = 0;
  if (colors) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); }
  // lit = flags(…); lean = przechył całości w prawo, size = skala (rowery dopasowane do wzrostu, auta do rozmiaru); pitch, sway = nadwozie na zawieszeniu: przód w górę, bok w prawo
  m.put = (x, z, a, roll, steer, seed, lit, col, lean = 0, size = 1, pitch = 0, sway = 0) => {
    const i = m.count++, e = m.instanceMatrix.array, c = Math.cos(a) * size, s = Math.sin(a) * size, k = i * 16, cl = Math.cos(lean), sl = Math.sin(lean);
    e[k] = c; e[k + 1] = 0; e[k + 2] = s; e[k + 3] = 0; e[k + 4] = -s * sl; e[k + 5] = cl * size; e[k + 6] = c * sl; e[k + 7] = 0; e[k + 8] = -s * cl; e[k + 9] = -sl * size; e[k + 10] = c * cl; e[k + 11] = 0; e[k + 12] = x; e[k + 13] = 0; e[k + 14] = z; e[k + 15] = 1;
    d.array.set([roll, steer, seed, lit], i * 4); w.array[i * 2] = pitch; w.array[i * 2 + 1] = sway; if (col) col.toArray(m.instanceColor.array, i * 3);
  };
  // Podnosi i pochyla ostatnio dodany pojazd (wiadukty).
  m.raise = (y, p) => { const e = m.instanceMatrix.array, k = (m.count - 1) * 16, ca = e[k], sa = e[k + 2], z = Math.hypot(ca, sa), c = Math.cos(p), s = Math.sin(p); e[k] = ca * c; e[k + 1] = s * z; e[k + 2] = sa * c; e[k + 4] = -ca * s; e[k + 5] = c * z; e[k + 6] = -sa * s; e[k + 13] = y; };
  m.flush = () => { for (const b of [m.instanceMatrix, d, w, m.instanceColor]) if (b) { b.clearUpdateRanges(); if (m.count) { b.addUpdateRange(0, m.count * b.itemSize); b.needsUpdate = true; } } m.visible = m.count > 0; };
  return m;
}

// Miękki cień pod pojazdem: ziemia pod podwoziem prawie nie widzi nieba.
const contact = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: {},
  vertexShader: 'varying vec2 p; varying vec2 h; void main(){ h = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[2].xyz)); p = position.xz * h; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
  fragmentShader: 'varying vec2 p; varying vec2 h; void main(){ vec2 q = abs(p) - (h - 0.55); float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - 0.25; gl_FragColor = vec4(0., 0., 0., 0.92 * (1. - smoothstep(-0.42, 0.28, d))); }' });
export function contactPool(n) {
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), contact, n), o = new THREE.Object3D(); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.renderOrder = 4; m.count = 0; m.matrixAutoUpdate = false;
  m.put = (x, z, a, L, W) => { if (m.count >= n) return; o.position.set(x, 0, z); o.rotation.y = -a; o.scale.set(L / 2 + 0.3, 1, W / 2 + 0.3); o.updateMatrix(); m.setMatrixAt(m.count++, o.matrix); };
  m.flush = () => { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; }; return m;
}
