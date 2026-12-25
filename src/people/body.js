import * as THREE from 'three';
import { BONE as B, J } from './rig.js';
import { rekwizyty } from './rzeczy.js';

// Siatki ciała, ubrań, fryzur i dodatków dla jednej płci. Wszystkie warianty są w jednej geometrii; shader zwija te, których dana osoba nie nosi.
export const SLOT = { base: 0, tee: 1, shirt: 2, jacket: 3, tank: 4, trousers: 5, shorts: 6, skirt: 7, dress: 8, arms: 9, legs: 10, short: 11, curly: 12, long: 13, bob: 14, tail: 15, bun: 16, cap: 17, hat: 18, glasses: 19, sun: 20, backpack: 21, tote: 22, phones: 23, phone: 24, cup: 25, ice: 26, guitar: 27, collar: 28, cross: 29, crown: 30, bust: 31, helmet: 32, box: 33, fringe: 34, open: 35, watch: 36, sack: 37, trolley: 38, vee: 39, side: 40, crop: 41, wrap: 42, hood: 43, belt: 44, cane: 45, book: 46, laptop: 47, glass: 48, can: 49, vegL: 50, vegR: 51, mat: 52, ballbag: 53, latte: 54, keys: 55, lapclosed: 56 };
export const MAT = { skin: 0, head: 1, top: 2, bottom: 3, shoe: 4, hair: 5, bag: 6, dark: 7, second: 8, cap: 9, screen: 10, jacket: 11, cream: 12, wood: 13, cone: 14, lace: 15, lime: 16, green: 17, white: 18, pink: 19, drink: 20 };
export const CHIN = 1.53;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, G = (x, s) => Math.exp(-(x * x) / (2 * s * s));
const wob = (x, y, z) => Math.sin(x * 61 + y * 37) * Math.sin(y * 53 + z * 71) * Math.sin(z * 47 + x * 29); // gładkie nierówności
const norm3 = (p, c) => { const d = [p[0] - c[0], p[1] - c[1], p[2] - c[2]], L = Math.hypot(...d) || 1; return d.map((v) => v / L); };
const sp = (v, n) => Math.sign(v) * Math.abs(v) ** (2 / n);

class Builder {
  constructor(q) { this.q = q; this.p = []; this.s = []; this.m = []; this.i = []; this.u = []; this.soft = []; }
  // rows: tablica pierścieni punktów (kolejność taka, by normalna = kierunek kolejnych wierszy × kierunek w pierścieniu)
  grid(rows, { slot, mat, bind, axis = 0, girth = 0, capA = false, capB = false }) {
    const n = rows[0].length, base = this.p.length / 3;
    const vert = (p) => { const [a, b, w] = bind(p); this.p.push(...p); this.s.push(a, b, w, slot); this.m.push(mat, axis, girth); this.u.push(0, 0, 0); return this.p.length / 3 - 1; };
    for (const r of rows) for (const p of r) vert(p);
    for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < n; k++) { const a = base + i * n + k, b = base + i * n + ((k + 1) % n), c = a + n, d = b + n; this.i.push(a, c, b, b, c, d); }
    for (const [on, i, f] of [[capA, 0, 1], [capB, rows.length - 1, 0]]) if (on) { const r = rows[i], c = vert([0, 1, 2].map((q) => r.reduce((s, p) => s + p[q], 0) / n)); for (let k = 0; k < n; k++) { const a = base + i * n + k, b = base + i * n + ((k + 1) % n); this.i.push(...(f ? [a, b, c] : [b, a, c])); } }
  }
  // Pionowy walec o zmiennym przekroju. Pierścień: [y, pół szerokości (z), przód, tył, wykładnik, x środka, z środka]
  loft(rings, seg, o) {
    const sub = o.sub ?? [3, 1, 1][this.q], keep = this.q === 2 && rings.length > 5 ? rings.filter((_, i) => i === 0 || i === rings.length - 1 || i % 2 === 0) : rings, R = keep.map(([y, w, f, b = f, n = 2.2, cx = 0, cz = 0]) => [y, w, f, b, n, cx, cz]), rows = [], sg = Math.max(5, Math.round(seg * [1, 0.55, 0.32][this.q])), s = o.side ?? 0;
    const cr = (k, i, t) => { const a = R[Math.max(0, i - 1)][k], b = R[i][k], c = R[Math.min(R.length - 1, i + 1)][k], d = R[Math.min(R.length - 1, i + 2)][k]; return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); };
    for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < sub || (i === R.length - 2 && j === sub); j++) {
      const t = j / sub, [y, w, f, b, n, cx, cz] = [0, 1, 2, 3, 4, 5, 6].map((k) => (k === 0 ? R[i][0] + (R[i + 1][0] - R[i][0]) * t : cr(k, i, t))), row = [];
      for (let k = 0; k < sg; k++) { const a = ((k + (this.q === 2 ? 0.5 : 0)) / sg) * Math.PI * 2, c = Math.cos(a), z = Math.sin(a), p = [cx + sp(c, n) * (c > 0 ? f : b), y, cz + sp(z, n) * w + s]; row.push(o.shape ? o.shape(p, a) : p); }
      rows.push(row);
    }
    this.grid(rows, { ...o, axis: o.axis ?? s });
  }
  // Rurka wzdłuż krzywej przez podane punkty (`soft` = ile odcinków między punktami; z bliska i ze średniej odległości).
  tube(pts, r, seg, o) {
    const soft = this.q === 0 ? o.soft ?? 1 : this.q === 1 ? Math.ceil((o.soft ?? 1) / 2) : 1; if (soft > 1) { r = Array.isArray(r) && Array.isArray(r[0]) ? spline(r, soft) : r; pts = spline(pts, soft); }
    const sg = Math.max(4, Math.round(seg * [1, 0.7, 0.5][this.q])), rows = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = new THREE.Vector3(0, 1, 0); if (Math.abs(d.y) > 0.9) u.set(1, 0, 0);
      const e1 = u.clone().cross(d).normalize(), e2 = d.clone().cross(e1), [r1, r2] = Array.isArray(r) ? (Array.isArray(r[0]) ? r[i] : r) : [r, r];
      return Array.from({ length: sg }, (_, k) => { const t = (-k / sg) * Math.PI * 2, c = Math.cos(t) * r1, s = Math.sin(t) * r2; return [p[0] + e1.x * c + e2.x * s, p[1] + e1.y * c + e2.y * s, p[2] + e1.z * c + e2.z * s]; });
    });
    this.grid(rows, { capA: true, capB: true, ...o });
  }
  // Pasmo włosów: wygięta wstążka widoczna z zewnątrz; włoski i postrzępione końce wycina shader z `aUv` (w poprzek −1…1, wzdłuż 0…1, 1 + los). Normalne są jak na czaszce, więc fryzura cieniuje się jako całość.
  ribbon(P, N, wd, rand, { slot, mat, bind, axis = 0 }) {
    const base = this.p.length / 3, n = P.length, C = [-1, 0, 1], S = C.length;
    for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], c = P[Math.min(n - 1, i + 1)], d = norm3(c, a), m = N[i], L = norm3([m[1] * d[2] - m[2] * d[1], m[2] * d[0] - m[0] * d[2], m[0] * d[1] - m[1] * d[0]], [0, 0, 0]), u = i / (n - 1), w = wd * (0.7 + 0.3 * smooth(0, 0.3, u)) * (1 - 0.62 * smooth(0.35, 1, u));
      for (const k of C) { const p = P[i].map((v, j) => v + L[j] * w * k + m[j] * w * 0.22 * (1 - k * k)), [x, y, q] = bind(p), g = norm3(m.map((v, j) => v + L[j] * k * 0.4), [0, 0, 0]); this.p.push(...p); this.s.push(x, y, q, slot); this.m.push(mat, axis, 0); this.u.push(k, u, 1 + rand); this.soft.push([this.p.length / 3 - 1, g]); } }
    const at = (i) => this.p.slice(i * 3, i * 3 + 3), e = (i, j) => at(j).map((v, q) => v - at(i)[q]); // od wewnątrz widać tylko włosy zwisające (long, bob, tail), reszta leży na czaszce, więc wystarczy strona zewnętrzna
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < S - 1; k++) { const a = base + i * S + k, b = a + 1, c = a + S, d = c + 1, u = e(a, c), v = e(a, b), m = N[i], out = (u[1] * v[2] - u[2] * v[1]) * m[0] + (u[2] * v[0] - u[0] * v[2]) * m[1] + (u[0] * v[1] - u[1] * v[0]) * m[2]; const both = slot > 12 && slot < 16; if (out > 0 || both) this.i.push(a, c, b, b, c, d); if (out <= 0 || both) this.i.push(a, b, c, b, d, c); }
  }
  // Bryła three.js (dodatki): zachowuje jej wierzchołki.
  solid(g, o) {
    const base = this.p.length / 3, a = g.attributes.position, idx = g.index?.array ?? Array.from({ length: a.count }, (_, i) => i);
    for (let i = 0; i < a.count; i++) { const p = [a.getX(i), a.getY(i), a.getZ(i)], [x, y, w] = o.bind(p); this.p.push(...p); this.s.push(x, y, w, o.slot); this.m.push(o.mat, o.axis ?? 0, o.girth ?? 0); this.u.push(0, 0, 0); }
    for (const i of idx) this.i.push(base + i);
    (this.sharp ??= []).push([base, a.count, g.attributes.normal]);
  }
  build() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setIndex(this.i); g.computeVertexNormals();
    for (const [base, n, src] of this.sharp ?? []) for (let i = 0; i < n; i++) g.attributes.normal.setXYZ(base + i, src.getX(i), src.getY(i), src.getZ(i));
    { const N = g.attributes.normal, w = J.wristY; for (let i = 0; i < N.count; i++) { const y = this.p[i * 3 + 1], ax = this.m[i * 3 + 1]; if (this.m[i * 3] !== MAT.skin || Math.abs(ax) < 0.12 || y < w - 0.016 || y > w + 0.022) continue; const x = this.p[i * 3] / 0.028, z = (this.p[i * 3 + 2] - ax) / 0.0205, n = norm3([x / 0.028, 0, z / 0.0205], [0, 0, 0]), k = smooth(0.022, 0.008, Math.abs(y - w - 0.002)); N.setXYZ(i, ...norm3([0, 1, 2].map((q) => N.getComponent(i, q) * (1 - k) + n[q] * k), [0, 0, 0])); } } // szew nadgarstka
    for (const [i, n] of this.soft) g.attributes.normal.setXYZ(i, ...n);
    g.setAttribute('aUv', new THREE.Float32BufferAttribute(this.u, 3)); g.setAttribute('aSkin', new THREE.Float32BufferAttribute(this.s, 4)); g.setAttribute('aMat', new THREE.Float32BufferAttribute(this.m, 3)); return g;
  }
}

// Krzywa Catmulla-Roma przez punkty dowolnego wymiaru.
const spline = (P, n) => { const o = []; for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < n; j++) { const t = j / n, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; o.push(b.map((v, k) => v + 0.5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + t * (3 * (v - c[k]) + d[k] - a[k]))))); } o.push(P.at(-1)); return o; };

// ---------- wagi kości ----------
const fix = (b) => () => [b, b, 0];
// Dół góry ubrania idzie za miednicą i oboma udami naraz: shader dzieli wagę uda płynnie między lewe i prawe, więc środek nie wisi klinem, gdy kolana idą w górę.
const torso = ([x, y, z]) => (y < 0.985 ? [B.pelvis, z < 0 ? B.thighL : B.thighR, 0.88 * (1 - smooth(0.835, 1.0, y)) * (0.5 + 0.5 * smooth(-0.07, 0.05, x))] : y < 1.09 ? [B.pelvis, B.spine, smooth(0.985, 1.085, y)] : y < 1.4 ? [B.spine, B.chest, smooth(1.1, 1.26, y)] : [B.chest, B.head, smooth(1.462, 1.545, y)]);
const hips = (v) => (v[1] < 0.985 ? torso(v) : [B.pelvis, B.spine, smooth(0.97, 1.09, v[1])]); // krok spodni idzie za udami jak dół koszulki: nie wisi w rozkroku i jej nie przebija
const arm = (s) => { const u = s < 0 ? B.uarmL : B.uarmR, f = u + 2, h = u + 4; return ([, y]) => (y > 1.3 ? [u, B.chest, smooth(1.372, 1.475, y) * 0.92] : y > 1.0 ? [u, f, 1 - smooth(J.elbowY - 0.055, J.elbowY + 0.055, y)] : [f, h, 1 - smooth(J.wristY - 0.025, J.wristY + 0.03, y)]); };
const leg = (s) => { const t = s < 0 ? B.thighL : B.thighR, k = t + 2; return ([, y]) => (y > 0.7 ? [t, B.pelvis, smooth(0.84, 1.0, y)] : [t, k, 1 - smooth(J.kneeY - 0.07, J.kneeY + 0.07, y)]); };
const skirtBind = ([x, y, z]) => (y > 0.955 ? hips([0, y]) : [B.pelvis, z < 0 ? B.thighL : B.thighR, smooth(0.955, 0.78, y) * (0.74 + 0.2 * smooth(-0.03, 0.09, x)) * (1 - 0.45 * smooth(0.11, 0.21, Math.abs(z)))]);

// ---------- głowa ----------
const HEAD = [[-0.014, 0.018, 0.034, 0.012], [-0.006, 0.03, 0.06, 0.03], [0.008, 0.04, 0.0765, 0.038], [0.025, 0.0485, 0.0825, 0.055], [0.045, 0.056, 0.0835, 0.073], [0.065, 0.0615, 0.0838, 0.083], [0.085, 0.066, 0.0842, 0.091], [0.105, 0.0695, 0.0842, 0.097], [0.125, 0.072, 0.0835, 0.101], [0.145, 0.074, 0.087, 0.1025], [0.165, 0.0748, 0.0875, 0.102], [0.185, 0.0725, 0.0825, 0.0975], [0.205, 0.0635, 0.0695, 0.086], [0.22, 0.046, 0.05, 0.064], [0.229, 0.023, 0.026, 0.034], [0.232, 0.001, 0.002, 0.002]].map(([y, w, f, b]) => [y + CHIN, w, f, b, 2.15, 0.012]);
function features(woman) {
  const m = woman ? 0 : 1; return (p, a) => { // rysy twarzy na siatce zagęszczonej z przodu; najdrobniejsze (powieki, usta, zmarszczki) dokłada `relief` w shaderze
    let [x, y, z] = p; const h = y - CHIN, az = Math.abs(z), front = smooth(0.25, 0.7, Math.cos(a)); if (front > 0) {
      const tip = woman ? 0.0172 : 0.0212, n = h < 0.0875 ? (1 - (1 - clamp((h - 0.0655) / 0.022)) ** 2.1) * tip : tip * (1 - 0.86 * smooth(0.0875, 0.1265, h)), wd = h < 0.1 ? 0.0073 + 0.0022 * G(h - 0.082, 0.007) : 0.0068 + 0.0022 * smooth(0.112, 0.135, h), lx = clamp(1 - (az / 0.026) ** 2);
      x += front * (n * (0.62 * G(z, wd * 0.82) + 0.38 * G(z, wd * 1.55)) + 0.0016 * G(z, 0.0065) * G(h - 0.0835, 0.006) + (0.0058 + 0.001 * m) * G(az - 0.0118, 0.0040) * G(h - 0.0785, 0.0056) // nos i skrzydełka
        - 0.0118 * G(h - 0.1205, 0.0095) * G(az - 0.029, 0.0125) - 0.003 * G(h - 0.112, 0.01) * G(az - 0.0165, 0.006) + 0.0062 * G(h - 0.1192, 0.0068) * G(az - 0.0318, 0.0102) // oczodół, kącik i gałka pod powiekami
        + (0.0022 + 0.0034 * m) * G(h - 0.1385, 0.0062) * G(az - 0.027, 0.017) + 0.0045 * G(h - 0.0955, 0.0125) * G(az - 0.045, 0.012) - 0.003 * G(h - 0.066, 0.014) * G(az - 0.05, 0.012) // łuk brwiowy, kość i zapadnięcie policzka
        + (0.0030 + 0.0014 * (1 - m)) * G(h - 0.0563, 0.0040) * lx + 0.0038 * G(h - 0.0468, 0.0050) * lx - 0.0024 * G(h - 0.0520, 0.0018) * lx ** 0.6 + 0.0018 * G(h - 0.0535, 0.012) * G(z, 0.024) - 0.0018 * G(z, 0.0028) * G(h - 0.0645, 0.005) // usta i rynienka
        - 0.0046 * G(h - 0.0365, 0.0052) * G(z, 0.02) + 0.0066 * G(h - 0.0165, 0.0098) * G(z, 0.0135 + 0.005 * m) - 0.0025 * G(h - 0.155, 0.02) * G(az - 0.056, 0.012)); // dołek pod wargą, broda, skronie
    }
    z *= woman ? 1 - 0.125 * (1 - smooth(0.012, 0.092, h)) + 0.025 * G(h - 0.092, 0.014) * front : 1 + 0.035 * G(h - 0.034, 0.018); // drobniejsza albo szersza żuchwa
    return [x, y, z];
  };
}
// Linia włosów: wysokość nad brodą w zależności od kąta od przodu. Ten sam wzór jest w shaderze.
export const hairline = (a) => { a = Math.abs(a); return 0.184 + 0.004 * G(a - 0.62, 0.16) - 0.054 * smooth(0.74, 1.14, a) - 0.042 * smooth(1.12, 1.42, a) - 0.024 * smooth(1.75, 2.1, a) - 0.03 * smooth(2.1, 3.0, a); };

function head(b, woman) {
  const q = b.q, shape = features(woman), seg = [54, 14, 8][q], warp = (k) => { const a = (k / seg) * Math.PI * 2; return a - (q ? 0.25 : 0.58) * Math.sin(a); };
  // Pierścienie zagęszczone w pasie twarzy.
  const ys = q === 0 ? [...Array.from({ length: 9 }, (_, i) => -0.014 + 0.052 * (i / 9)), ...Array.from({ length: 38 }, (_, i) => 0.038 + 0.104 * (i / 38)), ...Array.from({ length: 13 }, (_, i) => 0.142 + 0.09 * (i / 12))] : q === 1 ? [-0.014, 0.004, 0.03, 0.055, 0.078, 0.09, 0.112, 0.14, 0.17, 0.2, 0.222, 0.232] : [-0.012, 0.03, 0.1, 0.17, 0.215, 0.232];
  const at = (h, k) => { let i = 0; while (i < HEAD.length - 2 && HEAD[i + 1][0] < h + CHIN) i++; const t = clamp((h + CHIN - HEAD[i][0]) / (HEAD[i + 1][0] - HEAD[i][0])), a = HEAD[Math.max(0, i - 1)][k], c = HEAD[i][k], d = HEAD[i + 1][k], e = HEAD[Math.min(HEAD.length - 1, i + 2)][k]; return Math.max(0.001, c + 0.5 * t * (d - a + t * (2 * a - 5 * c + 4 * d - e + t * (3 * (c - d) + e - a)))); };
  const point = (h, a) => { const c = Math.cos(a), s = Math.sin(a); return [0.012 + sp(c, 2.15) * at(h, c > 0 ? 2 : 3), h + CHIN, sp(s, 2.15) * at(h, 1)]; };
  b.grid(ys.map((h) => Array.from({ length: seg }, (_, k) => shape(point(h, warp(k)), warp(k)))), { slot: SLOT.base, mat: MAT.head, bind: fix(B.head), capA: true });
  // Ucho: małżowina z obrąbkiem, zagłębieniem i płatkiem; z daleka elipsoida.
  if (q === 0) for (const s of [-1, 1]) { const n = 22, R = [[0.03, -0.0035], [0.3, -0.005], [0.46, -0.002], [0.58, 0.0036], [0.7, 0.0018], [0.82, 0.0052], [0.93, 0.0075], [1, 0.0045], [0.97, -0.0005], [0.78, -0.006]].map(([r, up], i) => Array.from({ length: n }, (_, k) => {
      const t = (k / n) * Math.PI * 2 * s, c = Math.cos(t), v = Math.sin(t), low = smooth(-0.35, -0.95, v), X = c * 0.0155 * (1 + 0.14 * v) * (1 + 0.04 * low) * r, Y = v * (v > 0 ? 0.0285 : 0.0295) * r, o = i < 7 ? up * (1 - low * 0.75) * (c > 0.55 && i > 3 ? 0.35 : 1) + 0.0035 * G(c - 0.9, 0.35) * G(r - 0.5, 0.18) : up;
      return [-0.004 + X - 0.10 * Y, CHIN + 0.106 + Y + 0.05 * X, s * (0.0745 + o - 0.25 * X)]; })); b.grid(R, { slot: SLOT.base, mat: MAT.skin, bind: fix(B.head), capA: true }); }
  else if (q < 2) for (const s of [-1, 1]) { const g = new THREE.SphereGeometry(1, q ? 6 : 10, q ? 5 : 8).scale(0.0165, 0.031, 0.0085).rotateX(s * 0.12).rotateY(s * -0.35).rotateZ(-0.12).translate(-0.004, CHIN + 0.104, s * 0.0755); g.computeVertexNormals(); b.solid(g, { slot: SLOT.base, mat: MAT.skin, bind: fix(B.head) }); }

  const root = (h, a, k = 0.12) => k + (1 - k) * smooth(-0.004, 0.034, h - hairline(a)); // przy skórze włosy są cienkie
  const spare = new Set(q ? [] : woman ? [SLOT.short, SLOT.side, SLOT.crop] : [SLOT.long, SLOT.bob, SLOT.fringe]); // fryzury, których ta płeć nie nosi, nie obciążają siatki z bliska
  // Włosy: powłoka nad głową. `kind` (w kanale axis) mówi shaderowi, którą krawędź ma postrzępić w kosmyki: 0,01 linia włosów, 0,02 i 0,03 końce długich, 0,04 grzywka.
  const curl = (a, h, n) => 1 - Math.abs(Math.sin(a * n + 1.7 * Math.sin(h * 31) + 0.9 * Math.sin(a * 3.1))); // kosmyki: ostre grzbiety, które biegną z góry na dół
  const cap = (slot, thick, { rough = 0, line = hairline, from = 0.03, mat = MAT.hair, rows = [15, 7, 4][q], seg: sg = [44, 14, 7][q], cut = 0.012, kind = 0 } = {}) => { if (spare.has(slot)) return;
    const R = []; for (let i = 0; i <= rows; i++) { const u = i / rows, h = from + (0.2318 - from) * (1 - (1 - u) ** 1.45); R.push(Array.from({ length: sg }, (_, k) => {
      const a = (k / sg) * Math.PI * 2, wa = Math.atan2(Math.sin(a), Math.cos(a)), p = point(h, a), m = smooth(line(wa) - cut, line(wa) + cut, h), c = [0.004, CHIN + 0.115, 0], d = [p[0] - c[0], p[1] - c[1], p[2] - c[2]], L = Math.hypot(...d);
      const o = (m * (kind === 0.01 ? root(h, wa, slot === SLOT.curly ? 0.2 : 0.12) : 1) * (thick(h, wa, p) + rough * wob(p[0] * 1.6, p[1] * 1.6, p[2] * 1.6)) + (1 - m) * (kind ? 0.0015 : -0.008)) / L; return [p[0] + d[0] * o, p[1] + d[1] * o, p[2] + d[2] * o]; })); }
    b.grid(R, { slot, mat, bind: fix(B.head), axis: kind });
  };
  // Kosmyki: wstążki o trójkątnym przekroju prowadzone po czaszce, dzięki nim fryzura ma pasma i nierówny brzeg (tylko z bliska).
  const mid = [0.004, CHIN + 0.115, 0], rnd = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const project = (v) => { const d = norm3(v, mid); let lo = 0.03, hi = 0.17; for (let i = 0; i < 13; i++) { const t = (lo + hi) / 2, h = mid[1] + d[1] * t - CHIN, x = mid[0] + d[0] * t - 0.012, inside = h < 0.2318 && (Math.abs(x) / at(h, x > 0 ? 2 : 3)) ** 2.15 + (Math.abs(d[2] * t) / at(h, 1)) ** 2.15 < 1; if (inside) lo = t; else hi = t; } return [mid.map((c, i) => c + d[i] * lo), d]; };
  const lock = (P, N, wd, slot, bind = fix(B.head), axis = 0) => b.ribbon(P, N, wd, rnd(), { slot, mat: MAT.hair, bind, axis });
  // Strzyżenie: korzenie rozłożone równo po czaszce, `flow` daje kierunek czesania, `up` odstawanie nad skórą, `skip` pomija miejsca.
  const comb = (slot, count, { flow, up, len, wide, floor = 0, skip = () => false, n = 5 }) => { if (q || spare.has(slot)) return; for (let i = 0; i < count; i++) { const y = 1 - 1.12 * ((i + 0.5) / count), r = Math.sqrt(Math.max(0, 1 - y * y)), g = i * 2.39996, d0 = [r * Math.cos(g), y, r * Math.sin(g)]; let [p, d] = project(mid.map((c, j) => c + d0[j] * 0.1)); const h = p[1] - CHIN, wa = Math.atan2(p[2], p[0] - 0.012), need = clamp((h - hairline(wa) - 0.006) / (0.034 * G(Math.abs(wa) - 0.5, 0.3) + 1e-4)); if (h < hairline(wa) + 0.003 + floor + 0.013 * smooth(1.15, 0.85, Math.abs(wa)) || skip(h, wa, p)) continue; /* need: przy jakim zakolu pasmo znika */ const P = [], N = [], j1 = rnd() - 0.5, j2 = rnd() - 0.5, L = len(h, wa) * (0.75 + 0.5 * rnd());
      for (let k = 0; k < n; k++) { const u = k / (n - 1), hh = p[1] - CHIN, a = Math.atan2(p[2], p[0] - 0.012), o = root(Math.max(hh, h - 0.01), a, slot === SLOT.curly ? 0.35 : 0.2) * up(Math.max(hh, h - 0.02), a, p, u) + 0.0014 * j1; P.push(p.map((v, j) => v + d[j] * o)); N.push(d); const f = norm3(flow(p, d, j1, j2, u), [0, 0, 0]), dn = f[0] * d[0] + f[1] * d[1] + f[2] * d[2]; [p, d] = project(p.map((v, j) => v + (f[j] - d[j] * dn) * (L / (n - 1)))); } lock(P, N, wide * (0.75 + 0.5 * rnd()), slot, undefined, 0.06 + 0.03 * need); } };
  const flat = (th, top) => (h) => th + (top - th) * smooth(0.13, 0.225, h);
  // Męskie: krótka z grzywką w bok, z przedziałkiem i mocno podgolona. Pasma leżą, tylko lekko się unoszą w połowie długości.
  const top = (h) => smooth(0.165, 0.212, h), rise = (u, k) => k * Math.sin(Math.PI * Math.min(1, u * 0.95 + 0.08));
  const burn = (h, a) => 1 - 0.55 * G(Math.abs(a) - 1.25, 0.25) * smooth(0.145, 0.115, h), shortT = (h, a) => 0.0032 + 0.005 * smooth(0.115, 0.17, h) + 0.0085 * top(h) + 0.006 * smooth(1.1, 0.3, Math.abs(a)) * smooth(0.168, 0.2, h);
  cap(SLOT.short, (h, a) => shortT(h, a) - 0.001 + 0.0032 * top(h), { rough: 0.0012, kind: 0.01 });
  comb(SLOT.short, 360, { len: (h, a) => (0.026 + 0.034 * top(h)) * burn(h, a), wide: 0.0074, flow: (p, d, a, c) => { const t = smooth(0.45, 0.85, d[1]); return [0.75 * t - 0.3 * (1 - t) + a * 0.45, -(1 - t) + 0.05, 0.55 * t + c * 0.9]; }, up: (h, a, p, u) => shortT(h, a) + 0.001 + rise(u, 0.0022 + 0.0030 * top(h)) });
  const part = 0.034, sideT = (h, a, p) => 0.0035 + 0.005 * smooth(0.11, 0.165, h) + 0.0095 * top(h) * (1 - 0.8 * G(p[2] - part, 0.007)) + 0.0065 * smooth(0.9, 0.2, Math.abs(a + 0.15)) * smooth(0.168, 0.2, h);
  cap(SLOT.side, (h, a, p) => sideT(h, a, p) - 0.001 + 0.002 * top(h), { rough: 0.001, kind: 0.01 });
  comb(SLOT.side, 340, { len: (h, a) => (0.028 + 0.044 * top(h)) * burn(h, a), wide: 0.0078, flow: (p, d, a, c) => { const t = smooth(0.4, 0.8, d[1]), s = p[2] < part ? -1 : 1; return [(p[0] > 0.02 ? 0.28 : -0.25) * t - 0.45 * (1 - t) + a * 0.22, -(1 - t) * 0.9 - 0.02, s * t + c * 0.2]; }, up: (h, a, p, u) => sideT(h, a, p) + 0.001 + rise(u, 0.0015 + 0.004 * top(h)) });
  const cropT = (h, a) => 0.0018 + 0.0022 * smooth(0.13, 0.172, h) + 0.0075 * smooth(0.17, 0.205, h);
  cap(SLOT.crop, (h, a) => cropT(h, a) - 0.0005, { rough: 0.0008, kind: 0.01 });
  comb(SLOT.crop, 340, { len: () => 0.03, wide: 0.0068, skip: (h) => h < 0.168, flow: (p, d, a, c) => [1, -0.1, c * 0.7 + p[2] * 2], up: (h, a, p, u) => cropT(h, a) + 0.001 + rise(u, 0.0035) });
  comb(SLOT.curly, 330, { len: () => 0.034, wide: 0.0105, n: 6, flow: (p, d, a, c, u) => [Math.sin(a * 12 + u * 5) * 0.75 + d[0] * 0.6, -0.7, Math.sin(c * 14 + u * 5.2) * 0.8 + d[2] * 0.6], up: (h, a, p, u) => 0.0165 + 0.014 * smooth(0.12, 0.22, h) + rise(u, 0.0065) - 0.004 * u });
  // Damska gładka z przedziałkiem (pod długie, kok i kucyk).
  const crownT = (h, p) => 0.0055 + 0.0075 * smooth(0.13, 0.2, h) - 0.0068 * G(p[2] - 0.014, 0.0055) * smooth(0.185, 0.215, h) * smooth(-0.06, 0.0, p[0]);
  comb(SLOT.crown, 230, { len: () => 0.08, wide: 0.0086, floor: 0.002, skip: (h, a) => h < hairline(a) + 0.034 * G(Math.abs(a) - 1.27, 0.17), flow: (p, d, a) => [-0.5 + a * 0.2, -0.55, Math.sign(p[2] - 0.014) * smooth(0.3, 0.95, d[1]) + 0.08 * a], up: (h, a, p, u) => crownT(h, p) + 0.0012 + rise(u, 0.0014) });
  if (q < 2) cap(SLOT.curly, (h, a, p) => 0.0165 + 0.014 * smooth(0.12, 0.22, h) + 0.006 * Math.sin(p[0] * 150 + Math.sin(p[2] * 90) * 1.5) * Math.sin(p[1] * 140 + p[0] * 60) * Math.sin(p[2] * 150 + p[1] * 50), { rough: 0.004, kind: 0.01 });
  cap(SLOT.crown, (h, a, p) => crownT(h, p), { kind: 0.01 });
  // Długie włosy: płaszcz kosmyków od skroni przez kark; dół każdego kosmyka kończy się na innej wysokości.
  const fall = (slot, bottom, spread, thick, kind) => { if (spare.has(slot)) return;
    const n = [18, 6, 3][q], sg = [30, 9, 5][q], R = [], top = 0.186; for (let i = 0; i <= n; i++) {
      const u = 1 - i / n, out = [], inn = []; for (let k = 0; k <= sg; k++) {
        const t = (k / sg) * 2 - 1, edge = Math.abs(t), h0 = top - u * (top - (bottom - CHIN)), half = 2.10 + (q ? 0 : 0.05 * Math.sin(h0 * 52) + 0.03 * Math.sin(h0 * 131) - 0.10 * smooth(0.11, 0.03, h0) + 0.07 * smooth(0.02, -0.08, h0)) - 0.52 * smooth(0.12, 0.03, h0) - 0.1 * smooth(0, -0.12, h0), a = Math.PI + half * t, lock = curl(a, h0 * 0.5, 4.5), h = h0 + u * 0.03 * (0.5 - lock) * (kind > 0.025 ? 0.4 : 1);
        const p = point(Math.max(0.045, h), a), g = 1 + spread * smooth(0.07, -0.1, h) + 0.012 * Math.sin(h * 46 + a * 2), T = thick * (0.3 + 0.7 * smooth(0, 0.12, u)) * (1 - 0.75 * edge ** 5) * (1 - 0.35 * smooth(0.75, 1, u)) + 0.006 * (lock - 0.4), k0 = Math.cos(a), k1 = Math.sin(a), back = h < 0.05 ? (0.05 - h) * -0.1 : 0;
        const x = p[0] * g + back; out.push([x + k0 * (0.0085 + Math.max(0.002, T)), CHIN + h, p[2] * g + k1 * (0.0085 + Math.max(0.002, T))]); inn.push([x + k0 * 0.001, CHIN + h, p[2] * g + k1 * 0.001]);
      } R.push([...out, ...inn.reverse()]); }
    const hang = ([, y]) => [B.head, B.chest, 0.75 * (1 - smooth(1.37, 1.53, y))]; b.grid(R, { slot, mat: MAT.hair, bind: hang, capA: true, axis: kind });
    if (!q) for (let i = 0; i < 100; i++) { const lay = i % 2, w = rnd(), rim = i > 87, a0 = rim ? Math.PI + (i % 2 ? 1 : -1) * (1.98 + 0.16 * w) : Math.PI + (((i + 0.5) / 88) * 2 - 1) * (1.72 + 0.34 * (i % 3 === 0 ? 1 : 0)) + 0.06 * (w - 0.5), wave = (0.03 + 0.05 * rnd() + (rim ? 0.07 : 0)) * (kind > 0.025 ? 0.6 : 1), h0 = 0.224 - 0.045 * w, end = bottom - CHIN + (rim ? 0.02 + 0.13 * rnd() * (kind > 0.025 ? 0.3 : 1) : 0) + (0.045 * w * w + 0.03 * lay) * (kind > 0.025 ? 0.3 : 1) - 0.012, P = [], N = [], n = kind > 0.025 ? 7 : 12; for (let k = 0; k < n; k++) { const u = k / (n - 1), h = h0 - u * (h0 - end), a = a0 + wave * Math.sin(u * 6 + w * 6) - 0.10 * Math.sin(a0) * smooth(0.05, -0.1, h), p = point(Math.max(0.045, h), a), g = 1 + spread * smooth(0.07, -0.1, h) + 0.012 * Math.sin(h * 46 + a * 2), c = Math.cos(a), s = Math.sin(a), o = 0.0105 + 0.003 * lay + 0.002 * w + thick * (0.25 + 0.75 * smooth(0, 0.4, u)) * (1 - 0.6 * (Math.min(1, Math.abs(a0 - Math.PI) / 2.0)) ** 5) * (1 - 0.25 * smooth(0.8, 1, u)); P.push([p[0] * g + (h < 0.05 ? (0.05 - h) * -0.1 : 0) + c * o, CHIN + h, p[2] * g + s * o]); N.push([c, 0.12, s]); } lock(P, N, rim ? 0.0065 + 0.003 * w : 0.0125 + 0.005 * w, slot, hang); }
  };
  fall(SLOT.long, 1.335, 0.12, 0.017, 0.02); fall(SLOT.bob, 1.497, 0.07, 0.022, 0.03);
  // Grzywka zaczesana na bok.
  if (q < 2 && !spare.has(SLOT.fringe)) { const n = q ? 3 : 6, sg = q ? 8 : 20, R = []; for (let i = 0; i <= n; i++) { const u = i / n, out = [], inn = []; for (let k = 0; k <= sg; k++) { const t = (k / sg) * 2 - 1, a = t, h = 0.138 + 0.01 * t * t + 0.008 * t + u * 0.07, p = point(Math.min(0.225, h), a), c = [0.004, CHIN + 0.115, 0], d = norm3(p, c), T = 0.006 + 0.008 * u + 0.004 * curl(a, h, 7); out.push(p.map((v, j) => v + d[j] * T)); inn.push(p.map((v, j) => v + d[j] * 0.002)); } R.push([...out, ...inn.reverse()]); } b.grid(R, { slot: SLOT.fringe, mat: MAT.hair, bind: fix(B.head), axis: 0.04 });
    if (!q) for (let i = 0; i < 40; i++) { const t = ((i + 0.5) / 40) * 2 - 1, w = rnd(), P = [], N = []; for (let k = 0; k < 5; k++) { const u = k / 4, h = 0.213 - u * (0.213 - 0.136 - 0.014 * t * t - 0.009 * t - 0.010 * w), a = t * (0.84 + 0.18 * u) + 0.09 * u * (w - 0.3), p = point(Math.min(0.225, h), a), d = norm3(p, mid), T = 0.0135 - 0.005 * u + 0.003 * w; P.push(p.map((v, j) => v + d[j] * T)); N.push(d); } lock(P, N, 0.0115 + 0.004 * w, SLOT.fringe); } }
  if (q < 2) {
    b.tube([[-0.1, 1.7, 0], [-0.135, 1.695, 0], [-0.155, 1.65, 0], [-0.15, 1.58, 0], [-0.14, 1.5, 0], [-0.135, 1.42, 0], [-0.13, 1.37, 0]], [[0.012, 0.012], [0.017, 0.016], [0.024, 0.023], [0.029, 0.026], [0.027, 0.022], [0.018, 0.014], [0.004, 0.004]], 10, { soft: 3, slot: SLOT.tail, mat: MAT.hair, bind: ([, y]) => [B.head, B.chest, 0.6 * (1 - smooth(1.38, 1.6, y))] });
    if (!q) { for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 * 5, w = rnd(), c = Math.cos(a), s = Math.sin(a), Q = [[-0.098, 1.7], [-0.137, 1.7], [-0.16, 1.655], [-0.156, 1.58], [-0.146, 1.5], [-0.14, 1.42], [-0.136, 1.345 + 0.05 * w * w]], P = [], N = []; Q.forEach(([x, y], k) => { const r = [0.013, 0.017, 0.024, 0.029, 0.027, 0.02, 0.011][k], t = k < 2 ? 1 : 0; P.push([x + (t ? 0 : c * r), y + (t ? c * r : 0), s * r + 0.006 * Math.sin(k * 1.1 + w * 6)]); N.push(t ? [0, c, s] : [c, 0.05, s]); }); lock(P, N, 0.0125, SLOT.tail, ([, y]) => [B.head, B.chest, 0.6 * (1 - smooth(1.38, 1.6, y))]); }
      for (let i = 0; i < 30; i++) { const w = rnd(), a0 = rnd() * 6.3, tilt = (rnd() - 0.5) * 1.5, P = [], N = []; for (let k = 0; k < 6; k++) { const a = a0 + k * 0.42, e = Math.sin(tilt) * 0.9, n = norm3([Math.cos(a) * Math.cos(tilt), Math.sin(a) * Math.cos(tilt) + 0.15 * Math.sin(k + w * 6), e], [0, 0, 0]), r = 0.0405 + 0.004 * Math.sin((k / 5) * Math.PI); P.push([-0.088 + n[0] * r * 0.88, 1.722 + n[1] * r * 0.97, n[2] * r * 1.06]); N.push(n); } lock(P, N, 0.0095, SLOT.bun); } }
    b.solid(new THREE.SphereGeometry(0.041, q ? 7 : 12, q ? 5 : 9).scale(0.85, 0.95, 1.05).translate(-0.088, 1.722, 0), { slot: SLOT.bun, mat: MAT.hair, bind: fix(B.head) });
  }
  // Czapka z daszkiem, kapelusz, okulary, słuchawki.
  // Kask rowerowy: skorupa z wlotami i paski pod brodą.
  cap(SLOT.helmet, flat(0.03, 0.046), { line: (a) => 0.158 - 0.03 * smooth(1.2, 2.6, Math.abs(a)), from: 0.11, mat: MAT.cap, cut: 0.004, rows: [10, 6, 3][q] });
  if (q < 2) { for (const [z, len] of [[0, 0.075], [0.036, 0.062], [-0.036, 0.062]]) for (const t of [-0.55, 0.25, 0.95]) b.solid(new THREE.SphereGeometry(1, 8, 5).scale(len * 0.42, 0.006, 0.0085).rotateZ(-t * 0.75).translate(0.0 + Math.sin(t * 0.75) * 0.128, CHIN + 0.132 + Math.cos(t * 0.75) * 0.147 - Math.abs(z) * 0.35, z), { slot: SLOT.helmet, mat: MAT.dark, bind: fix(B.head) });
    for (const s of [-1, 1]) for (const x of [0.045, -0.03]) b.tube([[x, CHIN + 0.15, s * 0.081], [x * 0.5 + 0.012, CHIN + 0.055, s * 0.071], [0.03, CHIN - 0.004, s * 0.038], [0.036, CHIN - 0.017, 0]], [0.0065, 0.002], 4, { slot: SLOT.helmet, mat: MAT.dark, bind: fix(B.head) }); }
  const brimLine = () => 0.158; cap(SLOT.cap, (h, a) => 0.0085 + 0.0045 * smooth(0.15, 0.2, h) + 0.006 * smooth(1.3, 0.2, Math.abs(a)) * smooth(0.165, 0.2, h) * smooth(0.232, 0.21, h), { line: brimLine, from: 0.14, mat: MAT.cap, cut: 0.003, rows: [9, 5, 3][q] });
  { const n = q ? 5 : 10, R = [0, 1].map((e) => Array.from({ length: (n + 1) * 2 }, (_, k) => { const top = k <= n, i = top ? k : 2 * n + 1 - k, t = (i / n - 0.5) * 2, x = 0.062 + (1 - t * t) * 0.042 + e * (0.066 * Math.sqrt(1 - 0.72 * t * t)); return [x, CHIN + 0.162 - e * 0.017 - t * t * 0.012 + (top ? 0.003 : -0.003) - t * t * t * t * 0.006, t * 0.069]; })); b.grid(R, { slot: SLOT.cap, mat: MAT.cap, bind: fix(B.head), capB: true }); b.grid([...R].reverse(), { slot: SLOT.cap, mat: MAT.cap, bind: fix(B.head) }); }
  if (q < 2) {
    const crown = [[0.152, 0.084, 0.0985, 0.108], [0.178, 0.0835, 0.0975, 0.107], [0.205, 0.0805, 0.0900, 0.103], [0.226, 0.0755, 0.0815, 0.097], [0.240, 0.0675, 0.0725, 0.087], [0.2475, 0.0540, 0.0580, 0.071], [0.2500, 0.0340, 0.0360, 0.046], [0.2490, 0.002, 0.002, 0.003]].map(([y, w, f, k]) => [y + CHIN, w, f, k, 2.15, 0.010]);
    b.loft(crown, q ? 12 : 30, { slot: SLOT.hat, mat: MAT.cap, bind: fix(B.head) }); // główka kapelusza: proste boki, zaokrąglona góra
    if (!q) b.loft([[0.1605, 0.0856, 0.1000, 0.1096], [0.162, 0.0864, 0.1010, 0.1104], [0.179, 0.0856, 0.0998, 0.1094], [0.1805, 0.084, 0.098, 0.1078]].map(([y, w, f, k]) => [y + CHIN, w, f, k, 2.15, 0.010]), 30, { slot: SLOT.hat, mat: MAT.dark, bind: fix(B.head) }); // wstążka
    const brim = new THREE.LatheGeometry([[0.07, 0.165], [0.12, 0.158], [0.17, 0.146], [0.172, 0.142], [0.12, 0.152], [0.07, 0.158]].map(([r, y]) => new THREE.Vector2(r, y)), q ? 12 : 26).scale(1.05, 1, 0.98).translate(0.0, CHIN, 0); b.solid(brim, { slot: SLOT.hat, mat: MAT.cap, bind: fix(B.head) });
    for (const s of [-1, 1]) {
      // Oprawa i soczewka: zaokrąglony prostokąt lekko wygięty wokół twarzy.
      const n = q ? 10 : 22, lens = (rz, ry, e, x, z0 = 0.0325, y0 = 0.1175) => Array.from({ length: n }, (_, k) => { const t = (-k / n) * Math.PI * 2, z = z0 + sp(Math.cos(t), e) * rz, y = y0 + sp(Math.sin(t), e) * ry * (1 - 0.1 * Math.cos(t)) + 0.0015 * Math.cos(t); return [x - 2.1 * Math.max(0, z - 0.012) ** 2 * (1 + 3 * z), CHIN + y, s * z]; }), order = (l) => (s < 0 ? l : [...l].reverse()), o = { mat: MAT.dark, bind: fix(B.head) };
      const rim = (rz, ry, e, t, slot) => b.grid([lens(rz, ry, e, 0.1035), lens(rz + t, ry + t, e, 0.1045), lens(rz + t, ry + t, e, 0.108), lens(rz, ry, e, 0.108), lens(rz, ry, e, 0.1035)].map(order), { ...o, slot });
      rim(0.0215, 0.0165, 2.7, 0.0016, SLOT.glasses); rim(0.0232, 0.0188, 2.9, 0.0026, SLOT.sun); b.grid([lens(0.0236, 0.0192, 2.9, 0.106), lens(0.012, 0.0095, 2.4, 0.1072)].map(order), { ...o, slot: SLOT.sun, capB: true });
      for (const [slot, w] of [[SLOT.glasses, 0.0014], [SLOT.sun, 0.0026]]) b.tube([[0.1, CHIN + 0.124, s * 0.0555], [0.09, CHIN + 0.1245, s * 0.0655], [0.05, CHIN + 0.123, s * 0.0765], [-0.005, CHIN + 0.12, s * 0.0805], [-0.022, CHIN + 0.106, s * 0.08]], [w, 0.0015], 5, { ...o, slot, soft: 2 });
      b.solid(new THREE.CylinderGeometry(0.031, 0.034, 0.026, q ? 8 : 24).rotateX(Math.PI / 2).translate(0.0, CHIN + 0.105, s * 0.093), { slot: SLOT.phones, mat: MAT.bag, bind: fix(B.head) });
    }
    for (const slot of [SLOT.glasses, SLOT.sun]) b.tube([[0.105, CHIN + 0.121, -0.012], [0.1085, CHIN + 0.1235, 0], [0.105, CHIN + 0.121, 0.012]], 0.0019, 5, { slot, mat: MAT.dark, bind: fix(B.head) });
    b.tube(Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI; return [0, CHIN + 0.11 + Math.sin(a) * 0.138, Math.cos(a) * 0.095]; }), [0.010, 0.0045], 6, { soft: q ? 1 : 3, slot: SLOT.phones, mat: MAT.bag, bind: fix(B.head) });
  }
}

// ---------- ciało i ubrania ----------
export function buildBody(woman, q) {
  const b = new Builder(q), T = SLOT, M = MAT, near = q === 0, k = woman ? 0.9 : 1;
  head(b, woman);
  b.loft([[1.395, 0.07, 0.05, 0.06, 2, -0.018], [1.43, 0.08, 0.055, 0.064, 2, -0.017], [1.455, 0.069, 0.054, 0.061, 2, -0.014], [1.485, 0.058, 0.052, 0.058, 2, -0.01], [1.53, 0.0545, 0.055, 0.057, 2, -0.004], [1.565, 0.055, 0.056, 0.059, 2, 0]].map((r) => r.map((v, i) => (i > 0 && i < 4 ? v * (woman ? (i === 1 ? 0.91 : 0.92) : i === 1 ? 1.06 : 1.04) : v))), 18, { slot: T.base, mat: M.skin, bind: torso });

  // Tułów: luźna góra (koszulka/koszula), marynarka, bluzka bez rękawów.
  const bust = (p, a) => { if (!woman || Math.cos(a) <= 0) return p; const e = 0.021 * G(p[1] - 1.262, 0.042) * G(Math.abs(p[2]) - 0.066, 0.04); return [p[0] + e, p[1], p[2]]; };
  const trunk = woman
    ? [[0.862, 0.181, 0.117, 0.139, 2.3], [0.92, 0.178, 0.11, 0.135, 2.3], [1.0, 0.156, 0.1, 0.109, 2.3], [1.07, 0.138, 0.096, 0.092, 2.3], [1.14, 0.137, 0.098, 0.09, 2.3], [1.21, 0.146, 0.11, 0.095, 2.3], [1.27, 0.152, 0.118, 0.097, 2.35], [1.33, 0.161, 0.107, 0.097, 2.35], [1.38, 0.168, 0.087, 0.09, 2.15, -0.002], [1.41, 0.153, 0.072, 0.082, 2.0, -0.006], [1.434, 0.118, 0.061, 0.073, 2, -0.01], [1.448, 0.081, 0.056, 0.065, 2, -0.012], [1.456, 0.066, 0.055, 0.061, 2, -0.012]]
    : [[0.848, 0.186, 0.13, 0.14, 2.5], [0.92, 0.184, 0.122, 0.134, 2.5], [1.0, 0.174, 0.116, 0.118, 2.5], [1.08, 0.17, 0.116, 0.11, 2.45], [1.16, 0.172, 0.119, 0.111, 2.45], [1.25, 0.18, 0.125, 0.116, 2.45], [1.32, 0.19, 0.12, 0.117, 2.4], [1.37, 0.198, 0.102, 0.107, 2.2, -0.001], [1.407, 0.181, 0.082, 0.095, 2.05, -0.005], [1.436, 0.139, 0.068, 0.081, 2, -0.01], [1.452, 0.094, 0.062, 0.071, 2, -0.013], [1.462, 0.075, 0.06, 0.066, 2, -0.014]];
  const grow = (d, o = 0) => (r) => [r[0] + o, r[1] + d, r[2] + d, r[3] + d, ...r.slice(4)];
  // Dekolt schodzi z przodu niżej niż na karku; ściągacz i podwinięty dół mają grubość.
  const crew = (p, a) => { const u = bust(p, a), c = Math.cos(a); return [u[0], u[1] - smooth(1.4, 1.458, u[1]) * (c > 0 ? 0.03 * c * c : 0), u[2]]; }, neck = trunk.at(-1), band = near ? [[neck[0] + 0.0045, neck[1] - 0.0025, neck[2] - 0.001, neck[3] - 0.001, 2, neck[5]], [neck[0] + 0.0065, neck[1] - 0.006, neck[2] - 0.004, neck[3] - 0.004, 2, neck[5]], [neck[0] + 0.002, neck[1] - 0.009, neck[2] - 0.008, neck[3] - 0.008, 2, neck[5]]] : [];
  const drape = (p, a) => { const u = crew(p, a), y = p[1], f = smooth(1.36, 1.2, y) * (0.0062 * Math.sin(a * 3 + y * 9 + 1) * Math.sin(a * 5 - y * 6) + 0.0075 * Math.sin(y * 52 + 2.2 * Math.sin(a * 2 + 0.6)) * G(y - 1.0, 0.075) + 0.0042 * smooth(1.2, 0.92, y) * Math.sin(a * 7 + 1.4 * Math.sin(y * 7) + 0.8)); return [u[0] + f * Math.cos(a), u[1] - 0.006 * smooth(0.92, 0.86, y) * Math.sin(a * 3 + 1), u[2] + f * Math.sin(a)]; };
  const under = near ? [[trunk[0][0] + 0.014, trunk[0][1] - 0.007, trunk[0][2] - 0.007, trunk[0][3] - 0.007, trunk[0][4]]] : [];
  b.loft([...under, ...trunk, ...band], near ? 40 : 28, { slot: T.tee, mat: M.top, bind: torso, girth: 1, shape: near ? drape : crew });
  if (q < 2) b.loft([...under, ...trunk].map(grow(0.003)), near ? 40 : 28, { slot: T.shirt, mat: M.top, bind: torso, girth: 1, shape: near ? drape : crew });
  b.loft([[0.79, 0.186, 0.127, 0.14, 2.5], ...trunk.map(grow(0.011)).map((r) => (r[0] > 1 && r[0] < 1.2 ? [r[0], r[1] + (woman ? 0.008 : 0.003), ...r.slice(2)] : r))], 26, { slot: T.jacket, mat: M.jacket, bind: torso, girth: 1, shape: bust });
  if (q < 2) { // odsłonięte ramiona i dekolt
    b.loft(trunk.filter((r) => r[0] > 1.2 && r[0] < 1.462).map(grow(-0.0115)), 24, { slot: T.bust, mat: M.skin, bind: torso, girth: 1, shape: bust });
    b.loft([...(near ? [[trunk[0][0] + 0.014, ...trunk[0].slice(1).map((v, i) => (i < 3 ? v - 0.007 : v))]] : []), ...trunk.filter((r) => r[0] < 1.45)].map(grow(-0.001)), 28, { slot: T.tank, mat: M.top, bind: torso, girth: 1, shape: near ? drape : bust, sub: near ? 4 : 1 }); // dekolt i pachy wycina shader (`tank` w human.js)
    // Kołnierzyk rozpięty pod szyją: stójka i wyłożone skrzydła z rogami, przekrój prowadzony wokół karku.
    const ck = woman ? 0.9 : 1.03, cn = q ? 9 : 25, open = 0.42, rows = Array.from({ length: cn }, (_, i) => { const t = (i / (cn - 1)) * 2 - 1, a = Math.PI + t * (Math.PI - open), c = Math.cos(a), z = Math.sin(a), f = smooth(0.55, 1, Math.abs(t)), y = 1.462 - 0.03 * f, R = (r, dy) => [-0.012 + c * r * (c > 0 ? 0.93 : 1.0) * ck + 0.012 * f, y + dy, z * r * ck]; const pt = smooth(0.8, 1, Math.abs(t)); const st = 1 - 0.62 * smooth(0.62, 1, Math.abs(t)); return [R(0.0615, -0.006), R(0.059, 0.026 * st), R(0.0635, 0.031 * st), R(0.071 + 0.004 * f, 0.021 * st), R(0.086 + 0.008 * f, -0.014 - 0.030 * pt), R(0.082 + 0.008 * f, -0.017 - 0.030 * pt), R(0.067, 0.012 * st)]; });
    b.grid(rows, { slot: T.collar, mat: M.second, bind: torso, capA: true, capB: true });
  }

  // Miednica i nogi.
  const pel = woman ? [[0.795, 0.05, 0.036, 0.05], [0.825, 0.128, 0.064, 0.1], [0.87, 0.169, 0.09, 0.126], [0.92, 0.17, 0.096, 0.126], [0.985, 0.152, 0.094, 0.106], [1.04, 0.134, 0.09, 0.09]] : [[0.79, 0.05, 0.04, 0.05], [0.82, 0.13, 0.074, 0.092], [0.87, 0.166, 0.1, 0.12], [0.93, 0.168, 0.104, 0.121], [1.0, 0.159, 0.103, 0.106], [1.045, 0.154, 0.102, 0.1]];
  for (const slot of [T.trousers, T.shorts]) b.loft(pel.map((r) => [...r, 2.3]), 22, { slot, mat: M.bottom, bind: hips, girth: 0.9, capA: true });
  const cuff = woman ? 0.1 : 0.052, pants = [[cuff, 0.053, 0.056, 0.064], [cuff + 0.05, 0.05, 0.052, 0.062], [0.3, 0.054, 0.054, 0.068], [0.42, 0.057, 0.061, 0.062], [0.5, 0.061, 0.067, 0.061], [0.62, 0.071, 0.076, 0.078], [0.74, 0.08, 0.085, 0.092], [0.84, 0.086, 0.091, 0.11], [0.92, 0.078, 0.084, 0.107], [0.98, 0.038, 0.045, 0.062]];
  const calf = [[0.075, 0.031, 0.034, 0.043], [0.12, 0.031, 0.034, 0.041], [0.2, 0.038, 0.039, 0.052], [0.31, 0.049, 0.044, 0.067], [0.4, 0.047, 0.045, 0.057], [0.47, 0.048, 0.053, 0.047], [0.53, 0.05, 0.054, 0.05], [0.62, 0.059, 0.062, 0.066], [0.74, 0.072, 0.075, 0.083], [0.86, 0.08, 0.085, 0.1]];
  const hem = woman ? 0.665 : 0.525, wide = woman ? 0.008 : 0.016;
  for (const s of [-1, 1]) {
    const side = s * J.hipZ, o = { bind: leg(s), side, girth: 0.8 }, slim = (r) => [r[0], r[1] * (woman ? 0.93 : 1), r[2] * (woman ? 0.9 : 1), r[3] * (woman ? 0.93 : 1), 2.1];
    const crease = (p, a) => { // każda nogawka układa się trochę inaczej
      const [x, y, z] = p, d = (z - side) * s, w = Math.sin(a * 2 + s + y * 11), an = smooth(0.27, 0.1, y), kn = G(y - 0.5, 0.075) * (0.45 + 0.55 * smooth(0.02, -0.05, x)), hp = smooth(0.66, 0.8, y), f = 0.0050 * an * Math.sin(y * 105 + 1.3 * w + s * 0.9 + a) + 0.0042 * kn * Math.sin(y * 72 + 1.5 * w + 1.4 * Math.cos(a)) + 0.0040 * hp * smooth(-0.03, 0.05, x) * Math.sin((y * 0.75 + d * 1.1) * 78 + s) + 0.0030 * (1 - hp) * Math.sin(a * 3 + y * 6 + s); return [x + f * Math.cos(a), y, z + f * Math.sin(a)]; };
    b.loft(pants.map(slim), near ? 26 : 16, { slot: T.trousers, mat: M.bottom, ...o, sub: near ? 5 : undefined, shape: near ? crease : undefined });
    b.loft([...(near ? [[hem + 0.012, 0.072 + wide, 0.073 + wide, 0.077 + wide]] : []), [hem, 0.079 + wide, 0.08 + wide, 0.084 + wide], [hem + 0.08, 0.08 + wide * 0.8, 0.083 + wide * 0.8, 0.09 + wide * 0.8], [0.8, 0.086 + wide / 2, 0.092 + wide / 2, 0.106 + wide / 2], [0.9, 0.079, 0.086, 0.108], [0.98, 0.038, 0.045, 0.062]].map((r) => [...r, 2.1]), 16, { slot: T.shorts, mat: M.bottom, ...o });
    b.loft(calf.map((r) => [r[0], r[1] * k * 1.0, r[2] * k, r[3] * k, 2]), 14, { slot: T.legs, mat: M.skin, ...o });
    // But: przekroje wzdłuż stopy.
    const st = [[-0.079, 0.018, 0.05], [-0.068, 0.034, 0.078], [-0.035, 0.0385, 0.1], [0.0, 0.038, 0.102], [0.035, 0.0395, 0.086], [0.075, 0.045, 0.066], [0.115, 0.0485, 0.055], [0.15, 0.045, 0.049], [0.178, 0.034, 0.04], [0.192, 0.014, 0.03]].filter((_, i) => q < 2 || i % 3 === 0 || i === 9), sg = [28, 8, 5][q];
    if (near) for (let i = 0; i < 5; i++) { const u = i / 4, x = (0.022 + 0.066 * u) * (woman ? 0.92 : 1), y = 0.0925 - 0.031 * u - 0.004 * u * u, w = 0.021 - 0.002 * u, e = i % 2 ? 1 : -1; b.tube([[x, y - 0.006, side - w], [x + 0.003 * e, y + 0.0025, side - w * 0.4], [x - 0.003 * e, y + 0.0025, side + w * 0.4], [x, y - 0.006, side + w]], [0.0034, 0.0022], 5, { slot: T.base, mat: M.lace, bind: fix(s < 0 ? B.footL : B.footR), axis: side }); } // sznurówki
    b.grid(st.map(([x, w, h]) => Array.from({ length: sg }, (_, i) => { const a = (i / sg) * Math.PI * 2, c = Math.cos(a), t = Math.sin(a); const y = Math.max(0.001, h * (0.46 + 0.54 * sp(t, 2.9))), lip = 0.0045 * smooth(0.024, 0.0195, y) - 0.0015 * G(y - 0.0245, 0.003); return [x * (woman ? 0.92 : 1), y, side + s * 0.006 * smooth(0, 0.15, x) + sp(c, 2.6) * (w + lip) * (woman ? 0.88 : 1)]; })), { slot: T.base, mat: M.shoe, bind: fix(s < 0 ? B.footL : B.footR), axis: side, capA: true, capB: true });

    // Ręka: rękawy, skóra, dłoń.
    const sh = s * J.shoulderZ, a = { bind: arm(s), side: sh, girth: 0.8 }, top = [[1.33, 0.0505, 0.055, 0.057, 2, 0, -s * 0.005], [1.37, 0.0445, 0.047, 0.051, 2, 0, -s * 0.015], [1.398, 0.033, 0.036, 0.042, 2, 0, -s * 0.03], [1.413, 0.014, 0.018, 0.024, 2, 0, -s * 0.046]], kk = woman ? 0.88 : 1, thin = (r) => [r[0], r[1] * kk, r[2] * kk, r[3] * kk, ...r.slice(4)];
    const cuffY = woman ? 1.255 : 1.195; b.loft([...(near ? [[cuffY + 0.012, 0.053, 0.063, 0.06]] : []), [cuffY, 0.059, 0.071, 0.067], [cuffY + 0.045, 0.058, 0.069, 0.066], ...top].map(thin), 16, { slot: T.tee, mat: M.top, ...a, capB: true, shape: near ? (p, t) => { const f = 0.0035 * smooth(1.34, 1.24, p[1]) * Math.sin(t * 3 + p[1] * 40); return [p[0] + f * Math.cos(t), p[1] - 0.012 * smooth(cuffY + 0.03, cuffY, p[1]) * s * Math.sin(t), p[2] + f * Math.sin(t)]; } : undefined });
    const sleeve = [[0.89, 0.036, 0.039, 0.039], [0.93, 0.039, 0.043, 0.042], [1.04, 0.045, 0.049, 0.049], [1.12, 0.047, 0.05, 0.052], [1.2, 0.05, 0.055, 0.055], [1.29, 0.055, 0.061, 0.061], ...top];
    if (q < 2) b.loft(sleeve.map(thin), 14, { slot: T.shirt, mat: M.top, ...a, capB: true });
    b.loft(sleeve.map(thin).map((r) => [r[0] + (r[0] < 0.9 ? 0.008 : 0), r[1] * 0.96 + 0.006, r[2] * 0.96 + 0.006, r[3] * 0.96 + 0.006, ...r.slice(4)]), 14, { slot: T.jacket, mat: M.jacket, ...a, capB: true });
    b.loft([[0.868, 0.0205, 0.027, 0.026], [0.93, 0.0255, 0.031, 0.031], [1.02, 0.035, 0.039, 0.039], [1.075, 0.0375, 0.04, 0.041], [1.125, 0.036, 0.037, 0.039], [1.2, 0.04, 0.044, 0.043], [1.29, 0.044, 0.05, 0.05], [1.345, 0.0475, 0.054, 0.055, 2, 0, -s * 0.003], [1.38, 0.045, 0.051, 0.055, 2, 0, -s * 0.011], [1.408, 0.034, 0.04, 0.045, 2, 0, -s * 0.024], [1.421, 0.012, 0.017, 0.02, 2, 0, -s * 0.036]].map((r) => [r[0], r[1] * (woman ? 0.82 : 0.97), r[2] * (woman ? 0.82 : 0.97), r[3] * (woman ? 0.82 : 0.97), ...r.slice(4)]), 12, { slot: T.arms, mat: M.skin, ...a, capB: true });
    const hb = { slot: T.base, mat: M.skin, bind: arm(s), axis: sh, girth: 0.3 }, hk = woman ? 0.88 : 1, at = (x, y, z) => [x * hk, 0.875 + (y - 0.875) * (woman ? 0.94 : 1), sh + s * z * hk];
    b.loft([...(near ? [[0.762, 0.0092, 0.0385, 0.0355, 2.7], [0.774, 0.0106, 0.041, 0.037, 2.7], [0.786, 0.0126, 0.0425, 0.0372, 2.6]] : [[0.7, 0.009, 0.022, 0.024, 2.6]]), [0.8, 0.0143, 0.043, 0.036, 2.6], [0.835, 0.0165, 0.036, 0.032, 2.4], [0.862, 0.0185, 0.028, 0.027, 2.1], [0.885, 0.0205, 0.027, 0.026, 2]].map((r) => [0.875 + (r[0] - 0.875) * (woman ? 0.94 : 1), r[1] * hk, r[2] * hk, r[3] * hk, r[4]]), near ? 28 : 12, { ...hb, side: sh, sub: near ? 2 : 1, capA: true, shape: near ? (p) => { // grzbiet dłoni: kostki nad palcami i dolinki między nimi
      const x = p[0] / hk, y = 0.875 + (p[1] - 0.875) / (woman ? 0.94 : 1), o = (p[2] - sh) * s, back = smooth(-0.002, 0.006, o); let e = 0; for (const c of [0.031, 0.0108, -0.0095, -0.0285]) e += 0.0021 * G(x - c, 0.0048) * G(y - 0.795, 0.0075) + 0.0007 * G(x - c * (1 - 0.5 * smooth(0.8, 0.86, y)), 0.0035) * smooth(0.79, 0.805, y) * smooth(0.866, 0.84, y); for (const c of [0.021, 0.0006, -0.019]) { e -= 0.0016 * G(x - c, 0.0035) * smooth(0.806, 0.782, y); p[1] += 0.0045 * G(x - c, 0.0045) * smooth(0.776, 0.762, y); } return [p[0], p[1], p[2] + s * hk * (e * back + 0.0034 * smooth(0.002, -0.006, o) * G(x - 0.002, 0.017) * G(y - 0.815, 0.022))]; } : undefined });
    if (near) for (const [x, len, r] of [[0.031, 0.068, 0.0088], [0.0108, 0.078, 0.0092], [-0.0095, 0.073, 0.0088], [-0.0285, 0.056, 0.0078]]) { const P = [[-0.08, 1, -0.0030, 0.86, 0.80], [0.08, 0.995, -0.0004, 0.92, 0.94], [0.22, 0.985, 0.0012, 0.9, 0.93], [0.42, 0.975, 0.0020, 0.98, 1.0], [0.58, 0.962, 0.0002, 0.85, 0.86], [0.74, 0.95, -0.0036, 0.88, 0.86], [0.9, 0.94, -0.0085, 0.78, 0.7], [0.97, 0.935, -0.0110, 0.56, 0.48], [1.0, 0.93, -0.0122, 0.26, 0.22]]; b.tube(P.map(([u, k, z]) => at(x * k, 0.775 - len * u, z)), P.map(([, , , p, t]) => [r * p, r * t]), 11, { ...hb, soft: 2 }); } // palec ze stawami i zaokrąglonym czubkiem
    if (q < 2) b.tube([at(0.014, 0.853, -0.004), at(0.033, 0.826, -0.012), at(0.0455, 0.799, -0.019), at(0.0485, 0.776, -0.023), at(0.0475, 0.763, -0.0245)], [[0.0125, 0.0135], [0.0135, 0.0135], [0.0104, 0.0098], [0.0100, 0.0088], [0.0050, 0.0042]], near ? 12 : 8, { ...hb, soft: 3 });
  }
  // Spódnice: krótka i sukienka za kolano. Fałdy w dole.
  const flare = (n, amt, y0) => (p, a) => { const w = smooth(0.86, y0, p[1]) * amt, r = 1 + w * Math.cos(a * n + 0.7); return [p[0] * r, p[1], p[2] * r]; };
  if (woman) {
    b.loft([[0.6, 0.2, 0.15, 0.158], [0.7, 0.195, 0.142, 0.154], [0.82, 0.184, 0.12, 0.142], [0.9, 0.172, 0.101, 0.13], [0.95, 0.158, 0.094, 0.115], [1.0, 0.143, 0.088, 0.098], [1.04, 0.13, 0.085, 0.085]].map((r) => [...r, 2.15]), 28, { slot: T.skirt, mat: M.bottom, bind: skirtBind, girth: 0.9, shape: flare(9, 0.055, 0.6) });
    b.loft([[0.43, 0.232, 0.185, 0.195], [0.55, 0.217, 0.168, 0.18], [0.7, 0.199, 0.142, 0.16], [0.82, 0.186, 0.12, 0.144], [0.92, 0.175, 0.103, 0.132], [1.0, 0.153, 0.098, 0.108], [1.075, 0.135, 0.095, 0.0915]].map((r) => [...r, 2.1]), 30, { slot: T.dress, mat: M.top, bind: skirtBind, girth: 0.9, shape: flare(8, 0.065, 0.43) });
  }

  // ---------- dodatki ----------
  { // sześcienny plecak kurierski z odblaskowym paskiem
    const o = { slot: T.box, bind: fix(B.chest) }, C = -0.375, ring = (y, w, d) => [y, w, d, d, 9, C];
    b.loft([ring(0.985, 0.19, 0.185), ring(1.0, 0.205, 0.2), ring(1.2, 0.207, 0.202), ring(1.405, 0.205, 0.2), ring(1.42, 0.19, 0.185)], 28, { ...o, mat: M.bag, sub: 1, capA: true, capB: true }); b.loft([ring(1.29, 0.2085, 0.2035), ring(1.325, 0.2085, 0.2035)], 28, { ...o, mat: M.second, sub: 1 });
    if (q < 2) for (const s of [-1, 1]) b.tube([[-0.16, 1.04, s * 0.13], [-0.03, 1.09, s * 0.19], [0.078, 1.18, s * 0.148], [0.125, 1.29, s * 0.115], [0.103, 1.39, s * 0.104], [0.02, 1.455, s * 0.1], [-0.08, 1.43, s * 0.098], [-0.165, 1.36, s * 0.09]], [0.026, 0.006], 6, { ...o, bind: torso, mat: M.dark, girth: 1, soft: 3 });
  }
  if (q < 2) {
    const bx = (w, h, d, x, y, z, o, r = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (r) g.rotateX(r); b.solid(g.translate(x, y, z), o); }, chest = { bind: torso, mat: M.bag };
    b.loft([[0.985, 0.1, 0.045, 0.052, 3.4, -0.175], [1.0, 0.135, 0.06, 0.075, 3.4, -0.175], [1.1, 0.142, 0.064, 0.085, 3.4, -0.175], [1.25, 0.138, 0.062, 0.07, 3.4, -0.172], [1.37, 0.115, 0.05, 0.045, 3, -0.165], [1.405, 0.07, 0.03, 0.025, 2.6, -0.16]], 20, { slot: T.backpack, ...chest, bind: fix(B.chest), capA: true, capB: true });
    b.loft([[1.01, 0.1, 0.02, 0.026, 3.2, -0.255], [1.08, 0.108, 0.02, 0.034, 3.2, -0.255], [1.19, 0.1, 0.02, 0.022, 3, -0.25]], 14, { slot: T.backpack, ...chest, bind: fix(B.chest), capA: true, capB: true });
    { const f = woman ? 0.8 : 1; for (const s of [-1, 1]) b.tube([[-0.12, 1.06, s * 0.125 * f], [-0.03, 1.1, s * 0.181 * f], [woman ? 0.098 : 0.101, 1.18, s * 0.150 * f], [woman ? 0.131 : 0.132, 1.28, s * 0.108], [0.094, 1.38, s * 0.102], [0.02, 1.437, s * 0.099], [-0.07, 1.42, s * 0.097], [-0.125, 1.36, s * 0.09]], [0.022, 0.005], 6, { slot: T.backpack, ...chest, girth: 1, soft: 4 }); }
    // Kaptur opuszczony na plecy: miękki wałek wokół karku, z tyłu zwisa; nerka na biodrze.
    { const n = q ? 11 : 25, ck = woman ? 0.92 : 1.04, rows = Array.from({ length: n }, (_, i) => { const t = (i / (n - 1)) * 2 - 1, a = Math.PI + t * (Math.PI - 0.5), c = Math.cos(a), s = Math.sin(a), k = smooth(0.1, -1, c), f = smooth(0.6, 1, Math.abs(t)), y = 1.447 - 0.032 * f + 0.012 * k, w = 1 - 0.35 * f, R = (r, dy) => [-0.012 + c * r * ck + (c > 0 ? 0.004 : 0), y + dy, s * r * ck];
      return [R(0.066, -0.01), R(0.066, 0.022 * w), R(0.077, 0.033 * w), R(0.094 + 0.012 * k, 0.022 * w), R(0.103 + 0.026 * k, -0.012 - 0.03 * k), R(0.098 + 0.024 * k, -0.034 - 0.085 * k), R(0.086, -0.036 - 0.06 * k)]; }); b.grid(rows, { slot: T.hood, mat: M.top, bind: torso, capA: true, capB: true }); }
    b.loft([[0.955, 0.075, 0.018, 0.018, 3, 0.128, -0.05], [0.965, 0.092, 0.03, 0.022, 3, 0.128, -0.05], [1.02, 0.1, 0.034, 0.022, 3, 0.128, -0.05], [1.045, 0.094, 0.024, 0.02, 3, 0.126, -0.05]], 16, { slot: T.belt, mat: M.bag, bind: hips, girth: 1, capA: true, capB: true });
    b.loft([[1.0, 0.176, 0.126, 0.122, 2.4], [1.004, 0.18, 0.13, 0.126, 2.4], [1.028, 0.18, 0.13, 0.126, 2.4], [1.032, 0.176, 0.126, 0.122, 2.4]].map((r) => (woman ? [r[0], r[1] * 0.9, r[2] * 0.9, r[3] * 0.93, r[4]] : r)), 24, { slot: T.belt, mat: M.bag, bind: hips, girth: 1 });
    // Torba na ramię (po prawej) i mała torebka na ukos.
    b.loft([[0.78, 0.045, 0.14, 0.14, 3.5, -0.03, 0.235], [0.8, 0.055, 0.155, 0.155, 3.6, -0.03, 0.238], [0.95, 0.048, 0.165, 0.165, 3.6, -0.03, 0.24], [1.06, 0.018, 0.16, 0.16, 3, -0.03, 0.238]], 18, { slot: T.tote, mat: M.bag, bind: ([, y]) => [B.pelvis, B.spine, smooth(0.85, 1.1, y)], capA: true, capB: true });
    for (const x of [-0.1, 0.05]) b.tube([[x, 1.05, 0.238], [x * 0.9 + 0.005, 1.2, 0.236], [x * 0.55, 1.4, 0.205], [x * 0.4, 1.46, 0.15], [x * 0.3 - 0.01, 1.462, 0.12]], [0.011, 0.003], 5, { soft: 3, slot: T.tote, mat: M.bag, bind: ([, y]) => (y < 1.2 ? [B.spine, B.chest, smooth(1.05, 1.2, y)] : [B.chest, B.chest, 0]) });
    b.loft([[0.86, 0.05, 0.075, 0.075, 3.4, 0.03, -0.205], [0.875, 0.058, 0.088, 0.088, 3.5, 0.03, -0.207], [0.99, 0.045, 0.086, 0.086, 3.4, 0.03, -0.207], [1.005, 0.03, 0.07, 0.07, 3, 0.03, -0.205]].map((r) => [r[0], r[1] * 0.62, ...r.slice(2)]), 14, { slot: T.cross, mat: M.bag, bind: fix(B.pelvis), capA: true, capB: true });
    b.tube([[0.08, 0.99, -0.19], [0.127, 1.08, -0.106], [0.152, 1.2, 0.0], [0.128, 1.34, 0.085], [0.022, 1.452, 0.108], [-0.086, 1.42, 0.1], [-0.132, 1.26, 0.01], [-0.126, 1.09, -0.106], [-0.03, 0.99, -0.19]], [0.0085, 0.003], 5, { slot: T.cross, mat: M.bag, bind: torso, girth: 1, soft: 4 });
    // Zegarek na lewym nadgarstku, papierowa torba z zakupami w lewej dłoni.
    { const k = woman ? 0.85 : 1, z0 = -J.shoulderZ, n = q ? 7 : 14, ring = (y, r) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [Math.cos(t) * r * 1.22 * k, y, z0 + Math.sin(t) * r * k]; }); b.grid([ring(0.897, 0.0235), ring(0.899, 0.0265), ring(0.912, 0.027), ring(0.914, 0.0245)], { slot: T.watch, mat: M.dark, bind: arm(-1) }); b.solid(new THREE.CylinderGeometry(0.0155 * k, 0.0165 * k, 0.007, q ? 8 : 16).rotateX(Math.PI / 2).translate(0, 0.9055, z0 - 0.0275 * k), { slot: T.watch, mat: M.dark, bind: fix(B.farmL) }); }
    { const o = { slot: T.sack, bind: fix(B.handL) }, z0 = -J.shoulderZ; b.loft([[0.4, 0.052, 0.13, 0.13, 7, 0.01, z0], [0.402, 0.055, 0.135, 0.135, 7, 0.01, z0], [0.55, 0.056, 0.137, 0.137, 7, 0.01, z0], [0.69, 0.05, 0.136, 0.136, 6, 0.01, z0], [0.691, 0.044, 0.13, 0.13, 6, 0.01, z0], [0.6, 0.044, 0.128, 0.128, 6, 0.01, z0]], 20, { ...o, mat: M.cone, sub: 1, capA: true }); for (const e of [-1, 1]) b.tube([[-0.05, 0.685, z0 + e * 0.047], [-0.03, 0.75, z0 + e * 0.02], [0.01, 0.768, z0], [0.05, 0.75, z0 + e * 0.02], [0.07, 0.685, z0 + e * 0.047]], 0.0028, 5, { ...o, mat: M.cone, soft: 2 }); }
    // Walizka na kółkach ciągnięta za sobą: pochylona, uchwyt przy prawej dłoni (ruch `trolley` w clips.js).
    { const o = { slot: T.trolley, bind: fix(B.pelvis) }, H = [-0.25, 0.775, 0.235], W = [-0.63, 0.06, 0.235], L = Math.hypot(H[0] - W[0], H[1] - W[1]), u = [(H[0] - W[0]) / L, (H[1] - W[1]) / L], v = [-u[1], u[0]], P = (a, b, z) => [W[0] + u[0] * a + v[0] * b, W[1] + u[1] * a + v[1] * b, W[2] + z], sg = q ? 10 : 24, ring = (a, d, w, e = 5) => Array.from({ length: sg }, (_, k) => { const t = (k / sg) * Math.PI * 2; return P(a, 0.085 - sp(Math.cos(t), e) * d, sp(Math.sin(t), e) * w); });
      b.grid([ring(0.03, 0.08, 0.165), ring(0.045, 0.1, 0.185), ring(0.2, 0.103, 0.19), ring(0.38, 0.103, 0.19), ring(0.525, 0.1, 0.185), ring(0.54, 0.08, 0.165)], { ...o, mat: M.bag, capA: true, capB: true });
      for (const z of [-0.075, 0.075]) b.tube([P(0.5, 0.0, z), P(L + 0.01, 0.0, z)], 0.0065, 5, { ...o, mat: M.dark }); b.tube([P(L + 0.01, 0, -0.082), P(L + 0.015, 0, 0.082)], 0.013, 6, { ...o, mat: M.dark });
      for (const z of [-0.15, 0.15]) b.solid(new THREE.CylinderGeometry(0.034, 0.034, 0.03, q ? 8 : 14).rotateX(Math.PI / 2).translate(...P(-0.005, 0.02, z)), { ...o, mat: M.dark }); }
    // Trzymane w prawej dłoni; wnętrze dłoni patrzy w −z.
    const hd = { bind: fix(B.handR) }, zP = J.shoulderZ;
    { const o = { ...hd, slot: T.phone, mat: M.dark }; bx(0.073, 0.15, 0.0085, 0.004, 0.768, zP - 0.0235, o); bx(0.066, 0.142, 0.001, 0.004, 0.768, zP - 0.0285, { ...o, mat: M.screen }); }
    const lie = (g) => g.rotateZ(-Math.PI / 2); // oś y → +x (w górę, gdy kciuk jest u góry)
    b.solid(lie(new THREE.CylinderGeometry(0.041, 0.03, 0.115, q ? 9 : 18)).translate(0.03, 0.805, zP - 0.047), { ...hd, slot: T.cup, mat: M.second }); b.solid(lie(new THREE.CylinderGeometry(0.0435, 0.0435, 0.012, q ? 9 : 18)).translate(0.092, 0.805, zP - 0.047), { ...hd, slot: T.cup, mat: M.dark });
    b.solid(lie(new THREE.CylinderGeometry(0.034, 0.024, 0.135, q ? 7 : 14)).translate(0.035, 0.805, zP - 0.043), { ...hd, slot: T.wrap, mat: M.cream }); b.solid(lie(new THREE.SphereGeometry(0.032, q ? 7 : 14, q ? 5 : 9).scale(1, 0.85, 0.8)).translate(0.108, 0.805, zP - 0.043), { ...hd, slot: T.wrap, mat: M.wood }); // kebab w papierze
    b.solid(lie(new THREE.CylinderGeometry(0.027, 0.005, 0.125, q ? 7 : 14)).translate(0.02, 0.8, zP - 0.034), { ...hd, slot: T.ice, mat: M.cone }); b.solid(new THREE.SphereGeometry(0.034, q ? 8 : 16, q ? 6 : 12).translate(0.1, 0.8, zP - 0.034), { ...hd, slot: T.ice, mat: M.cream });
    rekwizyty(b, { T, M, B, q, fix, J });
    if (!woman) { // gitara: pudło w kształcie ósemki, gryf w lewo i w górę
      const g = { slot: T.guitar, bind: fix(B.spine) }, dir = [0, 0.33, -0.944], up = [0, 0.944, 0.33], O = [0.165, 1.05, 0.02], at = (u, v, x) => [O[0] + x, O[1] + dir[1] * u + up[1] * v, O[2] + dir[2] * u + up[2] * v], wd = (t) => 0.075 + 0.115 * G(t - 0.27, 0.2) + 0.078 * G(t - 0.78, 0.15), n = 14;
      const ring = (x, e) => Array.from({ length: n * 2 }, (_, i) => { const top = i < n, t = ((top ? i : 2 * n - 1 - i) + 0.5) / n, end = Math.sqrt(Math.max(0.02, 1 - (2 * t - 1) ** 6)); return at(-0.27 + 0.47 * t, (top ? 1 : -1) * wd(t) * end * e, x); });
      b.grid([ring(-0.045, 0.97), ring(-0.045, 1), ring(0.045, 1), ring(0.045, 0.97)], { ...g, mat: M.wood, capA: true, capB: true });
      b.solid(new THREE.CylinderGeometry(0.044, 0.044, 0.003, 14).rotateZ(Math.PI / 2).translate(...at(0.03, 0, 0.047)), { ...g, mat: M.dark });
      b.tube([at(0.05, 0, 0.052), at(0.3, 0, 0.05), at(0.62, 0, 0.044)], [0.012, 0.024], 6, { ...g, mat: M.dark }); b.tube([at(0.62, 0, 0.04), at(0.76, 0, 0.022)], [0.01, 0.034], 6, { ...g, mat: M.wood });
    }
  }
  return b.build();
}
