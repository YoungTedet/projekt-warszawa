import * as THREE from 'three';
import { BONE as B, J } from './rig.js';

// Siatki ciała, ubrań, fryzur i dodatków dla jednej płci. Wszystkie warianty są w jednej geometrii; shader zwija te, których dana osoba nie nosi.
export const SLOT = { base: 0, tee: 1, shirt: 2, jacket: 3, tank: 4, trousers: 5, shorts: 6, skirt: 7, dress: 8, arms: 9, legs: 10, short: 11, curly: 12, long: 13, bob: 14, tail: 15, bun: 16, cap: 17, hat: 18, glasses: 19, sun: 20, backpack: 21, tote: 22, phones: 23, phone: 24, cup: 25, ice: 26, guitar: 27, collar: 28, cross: 29, crown: 30, bust: 31, helmet: 32, box: 33 };
export const MAT = { skin: 0, head: 1, top: 2, bottom: 3, shoe: 4, hair: 5, bag: 6, dark: 7, second: 8, cap: 9, screen: 10, jacket: 11, cream: 12, wood: 13, cone: 14 };
export const CHIN = 1.53;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, G = (x, s) => Math.exp(-(x * x) / (2 * s * s));
const wob = (x, y, z) => Math.sin(x * 61 + y * 37) * Math.sin(y * 53 + z * 71) * Math.sin(z * 47 + x * 29); // gładkie nierówności
const sp = (v, n) => Math.sign(v) * Math.abs(v) ** (2 / n);

class Builder {
  constructor(q) { this.q = q; this.p = []; this.s = []; this.m = []; this.i = []; }
  // rows: tablica pierścieni punktów (kolejność taka, by normalna = kierunek kolejnych wierszy × kierunek w pierścieniu)
  grid(rows, { slot, mat, bind, axis = 0, girth = 0, capA = false, capB = false }) {
    const n = rows[0].length, base = this.p.length / 3;
    const vert = (p) => { const [a, b, w] = bind(p); this.p.push(...p); this.s.push(a, b, w, slot); this.m.push(mat, axis, girth); return this.p.length / 3 - 1; };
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
  // Rurka wzdłuż łamanej.
  tube(pts, r, seg, o) {
    const sg = Math.max(4, Math.round(seg * [1, 0.7, 0.5][this.q])), rows = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = new THREE.Vector3(0, 1, 0); if (Math.abs(d.y) > 0.9) u.set(1, 0, 0);
      const e1 = u.clone().cross(d).normalize(), e2 = d.clone().cross(e1), [r1, r2] = Array.isArray(r) ? (Array.isArray(r[0]) ? r[i] : r) : [r, r];
      return Array.from({ length: sg }, (_, k) => { const t = (-k / sg) * Math.PI * 2, c = Math.cos(t) * r1, s = Math.sin(t) * r2; return [p[0] + e1.x * c + e2.x * s, p[1] + e1.y * c + e2.y * s, p[2] + e1.z * c + e2.z * s]; });
    });
    this.grid(rows, { capA: true, capB: true, ...o });
  }
  // Bryła three.js (dodatki): zachowuje jej wierzchołki.
  solid(g, o) {
    const base = this.p.length / 3, a = g.attributes.position, idx = g.index?.array ?? Array.from({ length: a.count }, (_, i) => i);
    for (let i = 0; i < a.count; i++) { const p = [a.getX(i), a.getY(i), a.getZ(i)], [x, y, w] = o.bind(p); this.p.push(...p); this.s.push(x, y, w, o.slot); this.m.push(o.mat, o.axis ?? 0, o.girth ?? 0); }
    for (const i of idx) this.i.push(base + i);
    (this.sharp ??= []).push([base, a.count, g.attributes.normal]);
  }
  build() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setIndex(this.i); g.computeVertexNormals();
    for (const [base, n, src] of this.sharp ?? []) for (let i = 0; i < n; i++) g.attributes.normal.setXYZ(base + i, src.getX(i), src.getY(i), src.getZ(i));
    g.setAttribute('aSkin', new THREE.Float32BufferAttribute(this.s, 4)); g.setAttribute('aMat', new THREE.Float32BufferAttribute(this.m, 3)); return g;
  }
}

// ---------- wagi kości ----------
const fix = (b) => () => [b, b, 0];
const torso = ([, y, z]) => (y < 0.985 ? [B.pelvis, z < 0 ? B.thighL : B.thighR, 0.66 * (1 - smooth(0.81, 0.985, y)) * smooth(-0.02, 0.13, Math.abs(z))] : y < 1.09 ? [B.pelvis, B.spine, smooth(0.985, 1.085, y)] : y < 1.4 ? [B.spine, B.chest, smooth(1.1, 1.26, y)] : [B.chest, B.head, smooth(1.462, 1.545, y)]);
const hips = ([, y]) => [B.pelvis, B.spine, smooth(0.97, 1.09, y)];
const arm = (s) => { const u = s < 0 ? B.uarmL : B.uarmR, f = u + 2, h = u + 4; return ([, y]) => (y > 1.3 ? [u, B.chest, smooth(1.372, 1.475, y) * 0.92] : y > 1.0 ? [u, f, 1 - smooth(J.elbowY - 0.055, J.elbowY + 0.055, y)] : [f, h, 1 - smooth(J.wristY - 0.025, J.wristY + 0.03, y)]); };
const leg = (s) => { const t = s < 0 ? B.thighL : B.thighR, k = t + 2; return ([, y]) => (y > 0.7 ? [t, B.pelvis, smooth(0.84, 1.0, y)] : [t, k, 1 - smooth(J.kneeY - 0.07, J.kneeY + 0.07, y)]); };
const skirtBind = ([, y, z]) => (y > 0.93 ? hips([0, y]) : [B.thighL, B.thighR, smooth(-0.13, 0.13, z)]);

// ---------- głowa ----------
const HEAD = [[-0.014, 0.018, 0.034, 0.012], [-0.006, 0.03, 0.06, 0.03], [0.008, 0.04, 0.0765, 0.046], [0.025, 0.0485, 0.0825, 0.061], [0.045, 0.056, 0.0835, 0.073], [0.065, 0.0615, 0.0838, 0.083], [0.085, 0.066, 0.0842, 0.091], [0.105, 0.0695, 0.0842, 0.097], [0.125, 0.072, 0.0835, 0.101], [0.145, 0.074, 0.087, 0.1025], [0.165, 0.0748, 0.0875, 0.102], [0.185, 0.0725, 0.0825, 0.0975], [0.205, 0.0635, 0.0695, 0.086], [0.22, 0.046, 0.05, 0.064], [0.229, 0.023, 0.026, 0.034], [0.232, 0.001, 0.002, 0.002]].map(([y, w, f, b]) => [y + CHIN, w, f, b, 2.15, 0.012]);
function features(woman) {
  return (p, a) => { // rysy twarzy na siatce zagęszczonej z przodu
    let [x, y, z] = p; const h = y - CHIN, az = Math.abs(z), front = smooth(0.3, 0.75, Math.cos(a)); if (front > 0) {
      const tip = woman ? 0.0185 : 0.022, n = h < 0.089 ? smooth(0.073, 0.089, h) * tip : tip * (1 - 0.78 * smooth(0.089, 0.132, h)), wd = h < 0.1 ? 0.0088 + 0.0035 * G(h - 0.083, 0.007) : 0.0068;
      x += front * (n * G(z, wd) - 0.0075 * G(h - 0.121, 0.0095) * G(az - 0.031, 0.013) + (woman ? 0.0018 : 0.0035) * G(h - 0.139, 0.0065) * G(az - 0.028, 0.02) + 0.0035 * G(h - 0.093, 0.014) * G(az - 0.043, 0.013) + 0.0055 * G(h - 0.052, 0.0085) * G(z, 0.019) - 0.0035 * G(h - 0.036, 0.0055) * G(z, 0.018) + 0.0055 * G(h - 0.016, 0.01) * G(z, 0.015));
    }
    if (woman) z *= 1 - 0.06 * (1 - smooth(0.02, 0.09, h)); // drobniejsza żuchwa
    return [x, y, z];
  };
}
// Linia włosów: wysokość nad brodą w zależności od kąta od przodu. Ten sam wzór jest w shaderze.
export const hairline = (a) => { a = Math.abs(a); return 0.178 - 0.05 * smooth(0.55, 1.12, a) - 0.034 * smooth(1.12, 1.42, a) - 0.024 * smooth(1.75, 2.1, a) - 0.03 * smooth(2.1, 3.0, a); };

function head(b, woman) {
  const q = b.q, shape = features(woman), seg = [40, 14, 8][q], warp = (k) => { const a = (k / seg) * Math.PI * 2; return a - (q ? 0.25 : 0.42) * Math.sin(a); };
  // Pierścienie zagęszczone w pasie twarzy.
  const ys = q === 0 ? Array.from({ length: 34 }, (_, i) => -0.014 + 0.246 * (i / 33)) : q === 1 ? [-0.014, 0.004, 0.03, 0.055, 0.078, 0.09, 0.112, 0.14, 0.17, 0.2, 0.222, 0.232] : [-0.012, 0.03, 0.1, 0.17, 0.215, 0.232];
  const at = (h, k) => { let i = 0; while (i < HEAD.length - 2 && HEAD[i + 1][0] < h + CHIN) i++; const t = clamp((h + CHIN - HEAD[i][0]) / (HEAD[i + 1][0] - HEAD[i][0])), a = HEAD[Math.max(0, i - 1)][k], c = HEAD[i][k], d = HEAD[i + 1][k], e = HEAD[Math.min(HEAD.length - 1, i + 2)][k]; return Math.max(0.001, c + 0.5 * t * (d - a + t * (2 * a - 5 * c + 4 * d - e + t * (3 * (c - d) + e - a)))); };
  const point = (h, a) => { const c = Math.cos(a), s = Math.sin(a); return [0.012 + sp(c, 2.15) * at(h, c > 0 ? 2 : 3), h + CHIN, sp(s, 2.15) * at(h, 1)]; };
  b.grid(ys.map((h) => Array.from({ length: seg }, (_, k) => shape(point(h, warp(k)), warp(k)))), { slot: SLOT.base, mat: MAT.head, bind: fix(B.head), capA: true });
  if (q < 2) for (const s of [-1, 1]) { const g = new THREE.SphereGeometry(1, q ? 6 : 10, q ? 5 : 8).scale(0.0165, 0.031, 0.0085).rotateX(s * 0.12).rotateY(s * -0.35).rotateZ(-0.12).translate(-0.004, CHIN + 0.104, s * 0.0755); g.computeVertexNormals(); b.solid(g, { slot: SLOT.base, mat: MAT.skin, bind: fix(B.head) }); }

  // Włosy: powłoka nad głową, która poza linią włosów chowa się pod skórę.
  const cap = (slot, th, top, { rough = 0, line = hairline, from = 0.03, mat = MAT.hair, rows = [13, 7, 4][q], cut = 0.012, part = 0 } = {}) => {
    const sg = [30, 12, 7][q], R = []; for (let i = 0; i <= rows; i++) { const u = i / rows, h = from + (0.2318 - from) * (1 - (1 - u) ** 1.45); R.push(Array.from({ length: sg }, (_, k) => {
      const a = (k / sg) * Math.PI * 2, wa = Math.atan2(Math.sin(a), Math.cos(a)), p = point(h, a), m = smooth(line(wa) - cut, line(wa) + cut, h), c = [0.004, CHIN + 0.115, 0], d = [p[0] - c[0], p[1] - c[1], p[2] - c[2]], L = Math.hypot(...d);
      const o = (m * (th + (top - th) * smooth(0.13, 0.225, h) + rough * wob(p[0] * 1.6, p[1] * 1.6, p[2] * 1.6) - part * G(p[2] - 0.012, 0.007) * smooth(0.19, 0.22, h)) - (1 - m) * 0.008) / L; return [p[0] + d[0] * o, p[1] + d[1] * o, p[2] + d[2] * o]; })); }
    b.grid(R, { slot, mat, bind: fix(B.head) });
  };
  cap(SLOT.short, 0.0085, 0.021, { rough: 0.006 }); if (q < 2) cap(SLOT.curly, 0.021, 0.034, { rough: 0.022 });
  cap(SLOT.crown, 0.011, 0.0165, { rough: 0.003, part: 0.007 });
  // Długie włosy: półksiężyc opadający za uszami.
  const fall = (slot, bottom, spread, thick, wrap) => {
    const n = [7, 5, 3][q], R = [], top = 0.17; for (let i = 0; i <= n; i++) { const u = i / n, y = CHIN + top + (bottom - CHIN - top) * (1 - u), h = y - CHIN, sg = [11, 6, 4][q], half = wrap * (1 - 0.12 * smooth(0.05, -0.1, h)), out = [], inn = [];
      for (let k = 0; k <= sg; k++) { const a = Math.PI - half + (2 * half * k) / sg, p = point(Math.max(0.05, h), a), g = 1 + spread * smooth(0.06, -0.12, h), e = 1 - 0.9 * Math.abs(k / sg - 0.5) ** 6 * 64 * 0.9, t = thick * (i === 0 ? 0.35 : 1) * Math.max(0.1, e), k0 = Math.cos(a), k1 = Math.sin(a), back = h < 0.05 ? (0.05 - h) * -0.12 : 0;
        const nx = p[0] * g + back + 0.002 * wob(p[2] * 3, 1, y); out.push([nx + k0 * (0.012 + t), y, p[2] * g + k1 * (0.012 + t)]); inn.push([nx + k0 * 0.001, y, p[2] * g + k1 * 0.001]); }
      R.push([...out, ...inn.reverse()]); }
    b.grid(R, { slot, mat: MAT.hair, bind: ([, y]) => [B.head, B.chest, 0.75 * (1 - smooth(1.37, 1.53, y))], capA: true });
  };
  fall(SLOT.long, 1.345, 0.1, 0.02, 1.92); fall(SLOT.bob, 1.505, 0.06, 0.024, 2.02);
  if (q < 2) {
    b.tube([[-0.1, 1.7, 0], [-0.135, 1.695, 0], [-0.155, 1.65, 0], [-0.15, 1.58, 0], [-0.14, 1.5, 0], [-0.135, 1.42, 0], [-0.13, 1.37, 0]], [[0.012, 0.012], [0.02, 0.018], [0.027, 0.024], [0.03, 0.024], [0.027, 0.02], [0.018, 0.013], [0.004, 0.004]], 9, { slot: SLOT.tail, mat: MAT.hair, bind: ([, y]) => [B.head, B.chest, 0.6 * (1 - smooth(1.38, 1.6, y))] });
    b.solid(new THREE.SphereGeometry(0.041, q ? 7 : 12, q ? 5 : 9).scale(0.85, 0.95, 1.05).translate(-0.088, 1.722, 0), { slot: SLOT.bun, mat: MAT.hair, bind: fix(B.head) });
  }
  // Czapka z daszkiem, kapelusz, okulary, słuchawki.
  // Kask rowerowy: skorupa z wlotami i paski pod brodą.
  cap(SLOT.helmet, 0.03, 0.046, { line: (a) => 0.158 - 0.03 * smooth(1.2, 2.6, Math.abs(a)), from: 0.11, mat: MAT.cap, cut: 0.004, rows: [10, 6, 3][q] });
  if (q < 2) { for (const [z, len] of [[0, 0.075], [0.036, 0.062], [-0.036, 0.062]]) for (const t of [-0.55, 0.25, 0.95]) b.solid(new THREE.SphereGeometry(1, 8, 5).scale(len * 0.42, 0.006, 0.0085).rotateZ(-t * 0.75).translate(0.0 + Math.sin(t * 0.75) * 0.128, CHIN + 0.132 + Math.cos(t * 0.75) * 0.147 - Math.abs(z) * 0.35, z), { slot: SLOT.helmet, mat: MAT.dark, bind: fix(B.head) });
    for (const s of [-1, 1]) for (const x of [0.045, -0.03]) b.tube([[x, CHIN + 0.15, s * 0.081], [x * 0.5 + 0.012, CHIN + 0.055, s * 0.071], [0.03, CHIN - 0.004, s * 0.038], [0.036, CHIN - 0.017, 0]], [0.0065, 0.002], 4, { slot: SLOT.helmet, mat: MAT.dark, bind: fix(B.head) }); }
  const brimLine = () => 0.158; cap(SLOT.cap, 0.0135, 0.026, { line: brimLine, from: 0.14, mat: MAT.cap, cut: 0.003, rows: [9, 5, 3][q] });
  { const n = q ? 5 : 10, R = [0, 1].map((e) => Array.from({ length: (n + 1) * 2 }, (_, k) => { const top = k <= n, i = top ? k : 2 * n + 1 - k, t = (i / n - 0.5) * 2, x = 0.062 + (1 - t * t) * 0.042 + e * (0.066 * Math.sqrt(1 - 0.72 * t * t)); return [x, CHIN + 0.162 - e * 0.017 - t * t * 0.012 + (top ? 0.003 : -0.003), t * 0.074]; })); b.grid(R, { slot: SLOT.cap, mat: MAT.cap, bind: fix(B.head), capB: true }); b.grid([...R].reverse(), { slot: SLOT.cap, mat: MAT.cap, bind: fix(B.head) }); }
  if (q < 2) {
    cap(SLOT.hat, 0.0135, 0.032, { line: brimLine, from: 0.14, mat: MAT.cap, cut: 0.003, rows: 5 });
    const brim = new THREE.LatheGeometry([[0.07, 0.165], [0.12, 0.158], [0.17, 0.146], [0.172, 0.142], [0.12, 0.152], [0.07, 0.158]].map(([r, y]) => new THREE.Vector2(r, y)), q ? 12 : 26).scale(1.05, 1, 0.98).translate(0.0, CHIN, 0); b.solid(brim, { slot: SLOT.hat, mat: MAT.cap, bind: fix(B.head) });
    for (const s of [-1, 1]) {
      const put = (g) => g.rotateY(Math.PI / 2 + s * 0.13).translate(0.1005, CHIN + 0.118, s * 0.033), arc = new THREE.CapsuleGeometry(0.0195, 0.007, 4, q ? 8 : 14).rotateZ(Math.PI / 2);
      b.solid(put(new THREE.TorusGeometry(0.0205, 0.0016, 4, q ? 10 : 18).scale(1.08, 0.94, 1)), { slot: SLOT.glasses, mat: MAT.dark, bind: fix(B.head) }); b.solid(put(arc.scale(0.98, 1.02, 0.14)), { slot: SLOT.sun, mat: MAT.dark, bind: fix(B.head) });
      for (const slot of [SLOT.glasses, SLOT.sun]) b.tube([[0.095, CHIN + 0.124, s * 0.054], [0.05, CHIN + 0.123, s * 0.0745], [-0.005, CHIN + 0.12, s * 0.0795]], 0.0019, 4, { slot, mat: MAT.dark, bind: fix(B.head) });
      b.solid(new THREE.CylinderGeometry(0.034, 0.031, 0.026, q ? 8 : 16).rotateX(Math.PI / 2).translate(0.0, CHIN + 0.105, s * 0.093), { slot: SLOT.phones, mat: MAT.bag, bind: fix(B.head) });
    }
    for (const slot of [SLOT.glasses, SLOT.sun]) b.tube([[0.104, CHIN + 0.121, -0.014], [0.108, CHIN + 0.123, 0], [0.104, CHIN + 0.121, 0.014]], 0.0018, 4, { slot, mat: MAT.dark, bind: fix(B.head) });
    b.tube(Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI; return [0, CHIN + 0.11 + Math.sin(a) * 0.145, Math.cos(a) * 0.098]; }), [0.011, 0.006], 6, { slot: SLOT.phones, mat: MAT.bag, bind: fix(B.head) });
  }
}

// ---------- ciało i ubrania ----------
export function buildBody(woman, q) {
  const b = new Builder(q), T = SLOT, M = MAT, near = q === 0, k = woman ? 0.9 : 1;
  head(b, woman);
  b.loft([[1.4, 0.05, 0.05, 0.05, 2, -0.018], [1.45, 0.058, 0.052, 0.058, 2, -0.016], [1.49, 0.053, 0.05, 0.055, 2, -0.01], [1.53, 0.052, 0.054, 0.056, 2, -0.004], [1.565, 0.053, 0.055, 0.058, 2, 0]].map((r) => r.map((v, i) => (i > 0 && i < 4 ? v * (woman ? 0.86 : 1) : v))), 16, { slot: T.base, mat: M.skin, bind: torso });

  // Tułów: luźna góra (koszulka/koszula), marynarka, bluzka bez rękawów.
  const bust = (p, a) => { if (!woman || Math.cos(a) <= 0) return p; const e = 0.021 * G(p[1] - 1.262, 0.042) * G(Math.abs(p[2]) - 0.066, 0.04); return [p[0] + e, p[1], p[2]]; };
  const trunk = woman
    ? [[0.862, 0.181, 0.117, 0.139, 2.3], [0.92, 0.178, 0.11, 0.135, 2.3], [1.0, 0.153, 0.099, 0.108, 2.3], [1.07, 0.133, 0.094, 0.09, 2.3], [1.14, 0.133, 0.096, 0.088, 2.3], [1.21, 0.145, 0.109, 0.094, 2.3], [1.27, 0.152, 0.118, 0.097, 2.35], [1.33, 0.157, 0.108, 0.097, 2.4], [1.38, 0.163, 0.089, 0.093, 2.3], [1.415, 0.152, 0.071, 0.083, 2.1, -0.004], [1.445, 0.106, 0.058, 0.07, 2, -0.01], [1.466, 0.06, 0.05, 0.057, 2, -0.013]]
    : [[0.848, 0.183, 0.127, 0.137, 2.5], [0.92, 0.18, 0.119, 0.131, 2.5], [1.0, 0.167, 0.112, 0.113, 2.5], [1.08, 0.162, 0.113, 0.105, 2.45], [1.16, 0.166, 0.117, 0.108, 2.45], [1.25, 0.178, 0.124, 0.115, 2.45], [1.32, 0.184, 0.12, 0.116, 2.45], [1.375, 0.187, 0.103, 0.108, 2.4], [1.415, 0.176, 0.081, 0.094, 2.2, -0.004], [1.448, 0.124, 0.064, 0.077, 2, -0.01], [1.468, 0.069, 0.056, 0.064, 2, -0.014], [1.476, 0.064, 0.053, 0.061, 2, -0.014]];
  const grow = (d, o = 0) => (r) => [r[0] + o, r[1] + d, r[2] + d, r[3] + d, ...r.slice(4)];
  b.loft(trunk, 26, { slot: T.tee, mat: M.top, bind: torso, girth: 1, shape: bust });
  if (q < 2) b.loft(trunk.map(grow(0.003)), 26, { slot: T.shirt, mat: M.top, bind: torso, girth: 1, shape: bust });
  b.loft([[0.79, 0.184, 0.124, 0.138, 2.5], ...trunk.map(grow(0.011)).map((r) => (r[0] > 1 && r[0] < 1.2 ? [r[0], r[1] + (woman ? 0.008 : 0.003), ...r.slice(2)] : r))], 26, { slot: T.jacket, mat: M.jacket, bind: torso, girth: 1, shape: bust });
  if (q < 2) { // odsłonięte ramiona i dekolt
    b.loft(trunk.filter((r) => r[0] > 1.2 && r[0] < 1.46).map(grow(-0.006)), 22, { slot: T.bust, mat: M.skin, bind: torso, girth: 1, shape: bust });
    const low = woman ? 1.345 : 1.36; b.loft([...trunk.filter((r) => r[0] < low), [low + 0.018, ...trunk.find((r) => r[0] > low - 0.03).slice(1)]].map(grow(-0.001)), 26, { slot: T.tank, mat: M.top, bind: torso, girth: 1, shape: (p, a) => { const u = bust(p, a), top = smooth(low - 0.06, low + 0.018, p[1]), c = Math.cos(a), side = Math.abs(Math.sin(a)); return [u[0], u[1] - top * (0.055 * smooth(0.72, 1, side) + (c > 0 ? 0.03 * smooth(0.85, 1, c) : 0.02 * smooth(0.85, 1, -c))), u[2]]; } });
    for (const s of [-1, 1]) { const w = woman ? 0.082 : 0.095, r = woman ? 0.009 : 0.02; b.tube([[0.112, low - 0.03, s * w], [0.095, low + 0.02, s * w], [0.066, 1.4, s * w * 0.97], [0.02, 1.436, s * w * 0.95], [-0.045, 1.432, s * w * 0.95], [-0.088, 1.39, s * w], [-0.1, low - 0.02, s * w]], [r, 0.004], 6, { slot: T.tank, mat: M.top, bind: torso, girth: 1 }); }
    b.loft([[1.448, 0.074, 0.063, 0.074, 2, -0.012], [1.472, 0.07, 0.066, 0.07, 2, -0.01], [1.5, 0.063, 0.062, 0.064, 2, -0.008], [1.499, 0.059, 0.057, 0.06, 2, -0.008], [1.47, 0.058, 0.052, 0.058, 2, -0.01]].map((r) => r.map((v, i) => (i > 0 && i < 4 ? v * (woman ? 0.9 : 1) : v))), 22, { slot: T.collar, mat: M.second, bind: torso, sub: 1, shape: (p, a) => (Math.cos(a) > 0.965 ? [p[0] - 0.012, p[1] - 0.022, p[2]] : p) }); // kołnierzyk z wycięciem
  }

  // Miednica i nogi.
  const pel = woman ? [[0.795, 0.05, 0.036, 0.05], [0.825, 0.128, 0.064, 0.1], [0.87, 0.169, 0.09, 0.126], [0.92, 0.17, 0.096, 0.126], [0.985, 0.152, 0.094, 0.106], [1.04, 0.134, 0.09, 0.09]] : [[0.79, 0.05, 0.04, 0.05], [0.82, 0.13, 0.074, 0.092], [0.87, 0.166, 0.1, 0.12], [0.93, 0.168, 0.104, 0.121], [1.0, 0.159, 0.103, 0.106], [1.045, 0.154, 0.102, 0.1]];
  for (const slot of [T.trousers, T.shorts]) b.loft(pel.map((r) => [...r, 2.3]), 22, { slot, mat: M.bottom, bind: hips, girth: 0.9, capA: true });
  const cuff = woman ? 0.1 : 0.052, pants = [[cuff, 0.056, 0.058, 0.067], [cuff + 0.06, 0.053, 0.055, 0.066], [0.3, 0.056, 0.058, 0.07], [0.42, 0.058, 0.063, 0.064], [0.5, 0.062, 0.067, 0.064], [0.62, 0.071, 0.076, 0.078], [0.74, 0.08, 0.085, 0.092], [0.84, 0.086, 0.091, 0.11], [0.92, 0.078, 0.084, 0.107], [0.98, 0.038, 0.045, 0.062]];
  const calf = [[0.075, 0.031, 0.034, 0.043], [0.12, 0.031, 0.034, 0.041], [0.2, 0.038, 0.039, 0.052], [0.31, 0.049, 0.044, 0.067], [0.4, 0.047, 0.045, 0.057], [0.47, 0.048, 0.053, 0.047], [0.53, 0.05, 0.054, 0.05], [0.62, 0.059, 0.062, 0.066], [0.74, 0.072, 0.075, 0.083], [0.86, 0.08, 0.085, 0.1]];
  const hem = woman ? 0.665 : 0.525, wide = woman ? 0.008 : 0.016;
  for (const s of [-1, 1]) {
    const side = s * J.hipZ, o = { bind: leg(s), side, girth: 0.8 }, slim = (r) => [r[0], r[1] * (woman ? 0.93 : 1), r[2] * (woman ? 0.9 : 1), r[3] * (woman ? 0.93 : 1), 2.1];
    b.loft(pants.map(slim), 16, { slot: T.trousers, mat: M.bottom, ...o });
    b.loft([[hem, 0.078 + wide, 0.079 + wide, 0.083 + wide], [hem + 0.08, 0.08 + wide * 0.8, 0.083 + wide * 0.8, 0.09 + wide * 0.8], [0.8, 0.086 + wide / 2, 0.092 + wide / 2, 0.106 + wide / 2], [0.9, 0.079, 0.086, 0.108], [0.98, 0.038, 0.045, 0.062]].map((r) => [...r, 2.1]), 16, { slot: T.shorts, mat: M.bottom, ...o });
    b.loft(calf.map((r) => [r[0], r[1] * k * 1.0, r[2] * k, r[3] * k, 2]), 14, { slot: T.legs, mat: M.skin, ...o });
    // But: przekroje wzdłuż stopy.
    const st = [[-0.079, 0.018, 0.05], [-0.068, 0.034, 0.078], [-0.035, 0.0385, 0.1], [0.0, 0.038, 0.102], [0.035, 0.0395, 0.086], [0.075, 0.045, 0.066], [0.115, 0.0485, 0.055], [0.15, 0.045, 0.049], [0.178, 0.034, 0.04], [0.192, 0.014, 0.03]].filter((_, i) => q < 2 || i % 3 === 0 || i === 9), sg = [14, 8, 5][q];
    b.grid(st.map(([x, w, h]) => Array.from({ length: sg }, (_, i) => { const a = (i / sg) * Math.PI * 2, c = Math.cos(a), t = Math.sin(a); return [x * (woman ? 0.92 : 1), Math.max(0.001, h * (0.46 + 0.54 * sp(t, 2.9))), side + s * 0.006 * smooth(0, 0.15, x) + sp(c, 2.6) * w * (woman ? 0.88 : 1)]; })), { slot: T.base, mat: M.shoe, bind: fix(s < 0 ? B.footL : B.footR), axis: side, capA: true, capB: true });

    // Ręka: rękawy, skóra, dłoń.
    const sh = s * J.shoulderZ, a = { bind: arm(s), side: sh, girth: 0.8 }, top = [[1.35, 0.057, 0.065, 0.065, 2, 0, -s * 0.004], [1.39, 0.055, 0.06, 0.063, 2, 0, -s * 0.01], [1.42, 0.042, 0.046, 0.051, 2, 0, -s * 0.022], [1.436, 0.016, 0.02, 0.026, 2, 0, -s * 0.034]], kk = woman ? 0.88 : 1, thin = (r) => [r[0], r[1] * kk, r[2] * kk, r[3] * kk, ...r.slice(4)];
    b.loft([[woman ? 1.27 : 1.205, 0.056, 0.066, 0.064], [1.29, 0.057, 0.066, 0.065], ...top].map(thin), 14, { slot: T.tee, mat: M.top, ...a, capB: true });
    const sleeve = [[0.89, 0.036, 0.039, 0.039], [0.93, 0.039, 0.043, 0.042], [1.04, 0.045, 0.049, 0.049], [1.12, 0.047, 0.05, 0.052], [1.2, 0.05, 0.055, 0.055], [1.29, 0.055, 0.061, 0.061], ...top];
    if (q < 2) b.loft(sleeve.map(thin), 14, { slot: T.shirt, mat: M.top, ...a, capB: true });
    b.loft(sleeve.map(thin).map((r) => [r[0] + (r[0] < 0.9 ? 0.008 : 0), r[1] + 0.009, r[2] + 0.009, r[3] + 0.009, ...r.slice(4)]), 14, { slot: T.jacket, mat: M.jacket, ...a, capB: true });
    b.loft([[0.868, 0.0205, 0.027, 0.026], [0.93, 0.0255, 0.031, 0.031], [1.02, 0.035, 0.039, 0.039], [1.075, 0.0375, 0.04, 0.041], [1.125, 0.036, 0.037, 0.039], [1.2, 0.04, 0.044, 0.043], [1.29, 0.044, 0.05, 0.05], [1.36, 0.049, 0.055, 0.056, 2, 0, -s * 0.002], [1.395, 0.049, 0.053, 0.057, 2, 0, -s * 0.009], [1.424, 0.037, 0.041, 0.046, 2, 0, -s * 0.021], [1.438, 0.013, 0.017, 0.02, 2, 0, -s * 0.033]].map((r) => [r[0], r[1] * (woman ? 0.82 : 0.97), r[2] * (woman ? 0.82 : 0.97), r[3] * (woman ? 0.82 : 0.97), ...r.slice(4)]), 12, { slot: T.arms, mat: M.skin, ...a, capB: true });
    const hb = { slot: T.base, mat: M.skin, bind: arm(s), axis: sh, girth: 0.3 }, hk = woman ? 0.88 : 1, at = (x, y, z) => [x * hk, 0.875 + (y - 0.875) * (woman ? 0.94 : 1), sh + s * z * hk];
    b.loft([[near ? 0.765 : 0.7, near ? 0.0125 : 0.009, near ? 0.041 : 0.022, near ? 0.037 : 0.024, 2.6], [0.8, 0.0145, 0.043, 0.036, 2.6], [0.835, 0.0165, 0.036, 0.032, 2.4], [0.862, 0.0185, 0.028, 0.027, 2.1], [0.885, 0.0205, 0.027, 0.026, 2]].map((r) => [0.875 + (r[0] - 0.875) * (woman ? 0.94 : 1), r[1] * hk, r[2] * hk, r[3] * hk, r[4]]), 12, { ...hb, side: sh, sub: near ? 2 : 1, capA: true });
    if (near) for (const [x, len, r] of [[0.031, 0.068, 0.0088], [0.0108, 0.078, 0.0092], [-0.0095, 0.073, 0.0088], [-0.0285, 0.056, 0.0078]]) b.tube([at(x, 0.775, 0), at(x * 0.98, 0.775 - len * 0.45, 0.0015), at(x * 0.95, 0.775 - len * 0.82, -0.006), at(x * 0.93, 0.775 - len, -0.012)], [[r, r], [r * 0.98, r * 0.98], [r * 0.88, r * 0.88], [r * 0.5, r * 0.5]], 7, hb);
    if (q < 2) b.tube([at(0.024, 0.848, -0.004), at(0.046, 0.82, -0.012), at(0.056, 0.79, -0.019), at(0.058, 0.764, -0.023)], [[0.012, 0.012], [0.0125, 0.0115], [0.0102, 0.0098], [0.005, 0.005]], 7, hb);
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
    if (q < 2) for (const s of [-1, 1]) b.tube([[-0.16, 1.04, s * 0.13], [-0.03, 1.09, s * 0.19], [0.078, 1.18, s * 0.148], [0.125, 1.29, s * 0.115], [0.103, 1.39, s * 0.104], [0.02, 1.455, s * 0.1], [-0.08, 1.43, s * 0.098], [-0.165, 1.36, s * 0.09]], [0.026, 0.006], 6, { ...o, bind: torso, mat: M.dark, girth: 1 });
  }
  if (q < 2) {
    const bx = (w, h, d, x, y, z, o, r = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (r) g.rotateX(r); b.solid(g.translate(x, y, z), o); }, chest = { bind: torso, mat: M.bag };
    b.loft([[0.985, 0.1, 0.045, 0.052, 3.4, -0.175], [1.0, 0.135, 0.06, 0.075, 3.4, -0.175], [1.1, 0.142, 0.064, 0.085, 3.4, -0.175], [1.25, 0.138, 0.062, 0.07, 3.4, -0.172], [1.37, 0.115, 0.05, 0.045, 3, -0.165], [1.405, 0.07, 0.03, 0.025, 2.6, -0.16]], 20, { slot: T.backpack, ...chest, bind: fix(B.chest), capA: true, capB: true });
    b.loft([[1.01, 0.1, 0.02, 0.026, 3.2, -0.255], [1.08, 0.108, 0.02, 0.034, 3.2, -0.255], [1.19, 0.1, 0.02, 0.022, 3, -0.25]], 14, { slot: T.backpack, ...chest, bind: fix(B.chest), capA: true, capB: true });
    for (const s of [-1, 1]) b.tube([[-0.13, 1.06, s * 0.13], [-0.03, 1.1, s * 0.19], [0.075, 1.18, s * 0.148], [0.122, 1.29, s * 0.115], [0.1, 1.39, s * 0.104], [0.02, 1.45, s * 0.1], [-0.08, 1.425, s * 0.098], [-0.125, 1.36, s * 0.09]], [0.024, 0.006], 6, { slot: T.backpack, ...chest, girth: 1 });
    // Torba na ramię (po prawej) i mała torebka na ukos.
    b.loft([[0.78, 0.045, 0.14, 0.14, 3.5, -0.03, 0.235], [0.8, 0.055, 0.155, 0.155, 3.6, -0.03, 0.238], [0.95, 0.048, 0.165, 0.165, 3.6, -0.03, 0.24], [1.06, 0.018, 0.16, 0.16, 3, -0.03, 0.238]], 18, { slot: T.tote, mat: M.bag, bind: ([, y]) => [B.pelvis, B.spine, smooth(0.85, 1.1, y)], capA: true, capB: true });
    for (const x of [-0.1, 0.05]) b.tube([[x, 1.05, 0.238], [x * 0.9 + 0.005, 1.2, 0.236], [x * 0.55, 1.4, 0.205], [x * 0.4, 1.46, 0.15], [x * 0.3 - 0.01, 1.462, 0.12]], [0.011, 0.004], 5, { slot: T.tote, mat: M.bag, bind: ([, y]) => (y < 1.2 ? [B.spine, B.chest, smooth(1.05, 1.2, y)] : [B.chest, B.chest, 0]) });
    b.loft([[0.86, 0.05, 0.075, 0.075, 3.4, 0.03, -0.205], [0.875, 0.058, 0.088, 0.088, 3.5, 0.03, -0.207], [0.99, 0.045, 0.086, 0.086, 3.4, 0.03, -0.207], [1.005, 0.03, 0.07, 0.07, 3, 0.03, -0.205]].map((r) => [r[0], r[1] * 0.62, ...r.slice(2)]), 14, { slot: T.cross, mat: M.bag, bind: fix(B.pelvis), capA: true, capB: true });
    b.tube([[0.08, 0.99, -0.19], [0.12, 1.08, -0.1], [0.135, 1.2, 0.01], [0.105, 1.36, 0.095], [0.02, 1.452, 0.115], [-0.075, 1.41, 0.1], [-0.12, 1.25, 0.0], [-0.115, 1.08, -0.11], [-0.03, 0.99, -0.19]], [0.0085, 0.0035], 5, { slot: T.cross, mat: M.bag, bind: torso, girth: 1 });
    // Trzymane w prawej dłoni; wnętrze dłoni patrzy w −z.
    const hd = { bind: fix(B.handR) }, zP = J.shoulderZ;
    { const o = { ...hd, slot: T.phone, mat: M.dark }; bx(0.073, 0.15, 0.0085, 0.004, 0.768, zP - 0.0235, o); bx(0.066, 0.142, 0.001, 0.004, 0.768, zP - 0.0285, { ...o, mat: M.screen }); }
    const lie = (g) => g.rotateZ(-Math.PI / 2); // oś y → +x (w górę, gdy kciuk jest u góry)
    b.solid(lie(new THREE.CylinderGeometry(0.041, 0.03, 0.115, q ? 9 : 18)).translate(0.03, 0.805, zP - 0.047), { ...hd, slot: T.cup, mat: M.second }); b.solid(lie(new THREE.CylinderGeometry(0.0435, 0.0435, 0.012, q ? 9 : 18)).translate(0.092, 0.805, zP - 0.047), { ...hd, slot: T.cup, mat: M.dark });
    b.solid(lie(new THREE.CylinderGeometry(0.027, 0.005, 0.125, q ? 7 : 14)).translate(0.02, 0.8, zP - 0.034), { ...hd, slot: T.ice, mat: M.cone }); b.solid(new THREE.SphereGeometry(0.034, q ? 8 : 16, q ? 6 : 12).translate(0.1, 0.8, zP - 0.034), { ...hd, slot: T.ice, mat: M.cream });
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
