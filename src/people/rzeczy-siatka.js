import * as THREE from 'three';
import { BONE as B, J } from './rig.js';
import { rekwizyty, telefon, kubek } from './rzeczy.js';

// Siatka rzeczy, które ludzie trzymają, ciągną albo noszą na plecach w pracy (kurier). Samych ludzi rysuje miasto.js; dawny generator ciał, ubrań i fryzur leży w archiwum/ludzie/src/body.js.
// Wszystkie rzeczy są w jednej geometrii; shader zwija te, których dana osoba nie ma. Numery SLOT są wspólne z opisem roli z wardrobe.js.
export const SLOT = { base: 0, tee: 1, shirt: 2, jacket: 3, tank: 4, trousers: 5, shorts: 6, skirt: 7, dress: 8, arms: 9, legs: 10, short: 11, curly: 12, long: 13, bob: 14, tail: 15, bun: 16, cap: 17, hat: 18, glasses: 19, sun: 20, backpack: 21, tote: 22, phones: 23, phone: 24, cup: 25, ice: 26, guitar: 27, collar: 28, cross: 29, crown: 30, bust: 31, helmet: 32, box: 33, fringe: 34, open: 35, watch: 36, sack: 37, trolley: 38, vee: 39, side: 40, crop: 41, wrap: 42, hood: 43, belt: 44, cane: 45, book: 46, laptop: 47, glass: 48, can: 49, vegL: 50, vegR: 51, mat: 52, ballbag: 53, latte: 54, keys: 55, lapclosed: 56, butelka: 57, paczek: 58 };
export const MAT = { skin: 0, head: 1, top: 2, bottom: 3, shoe: 4, hair: 5, bag: 6, dark: 7, second: 8, cap: 9, screen: 10, jacket: 11, cream: 12, wood: 13, cone: 14, lace: 15, lime: 16, green: 17, white: 18, pink: 19, drink: 20 };
export const CHIN = 1.53;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, G = (x, s) => Math.exp(-(x * x) / (2 * s * s));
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

// Krzywa Catmulla-Roma przez punkty dowolnego wymiaru.
const spline = (P, n) => { const o = []; for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < n; j++) { const t = j / n, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; o.push(b.map((v, k) => v + 0.5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + t * (3 * (v - c[k]) + d[k] - a[k]))))); } o.push(P.at(-1)); return o; };

const fix = (b) => () => [b, b, 0];
const torso = ([x, y, z]) => (y < 0.985 ? [B.pelvis, z < 0 ? B.thighL : B.thighR, 0.88 * (1 - smooth(0.835, 1.0, y)) * (0.5 + 0.5 * smooth(-0.07, 0.05, x))] : y < 1.09 ? [B.pelvis, B.spine, smooth(0.985, 1.085, y)] : y < 1.4 ? [B.spine, B.chest, smooth(1.1, 1.26, y)] : [B.chest, B.head, smooth(1.462, 1.545, y)]); // paski plecaka układają się na tułowiu

export function siatkaRzeczy(woman, q) {
  const b = new Builder(q), T = SLOT, M = MAT;
  { // sześcienny plecak kurierski z odblaskowym paskiem
    const o = { slot: T.box, bind: fix(B.chest) }, C = -0.375, ring = (y, w, d) => [y, w, d, d, 9, C];
    b.loft([ring(0.985, 0.19, 0.185), ring(1.0, 0.205, 0.2), ring(1.2, 0.207, 0.202), ring(1.405, 0.205, 0.2), ring(1.42, 0.19, 0.185)], 28, { ...o, mat: M.bag, sub: 1, capA: true, capB: true }); b.loft([ring(1.29, 0.2085, 0.2035), ring(1.325, 0.2085, 0.2035)], 28, { ...o, mat: M.second, sub: 1 });
    if (q < 2) for (const s of [-1, 1]) b.tube([[-0.16, 1.04, s * 0.13], [-0.03, 1.09, s * 0.19], [0.078, 1.18, s * 0.148], [0.125, 1.29, s * 0.115], [0.103, 1.39, s * 0.104], [0.02, 1.455, s * 0.1], [-0.08, 1.43, s * 0.098], [-0.165, 1.36, s * 0.09]], [0.026, 0.006], 6, { ...o, bind: torso, mat: M.dark, girth: 1, soft: 3 });
  }
  if (q < 2) {
    const bx = (w, h, d, x, y, z, o, r = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (r) g.rotateX(r); b.solid(g.translate(x, y, z), o); };
    // Papierowa torba z zakupami w lewej dłoni.
    { const o = { slot: T.sack, bind: fix(B.handL) }, z0 = -J.shoulderZ; b.loft([[0.4, 0.052, 0.13, 0.13, 7, 0.01, z0], [0.402, 0.055, 0.135, 0.135, 7, 0.01, z0], [0.55, 0.056, 0.137, 0.137, 7, 0.01, z0], [0.69, 0.05, 0.136, 0.136, 6, 0.01, z0], [0.691, 0.044, 0.13, 0.13, 6, 0.01, z0], [0.6, 0.044, 0.128, 0.128, 6, 0.01, z0]], 20, { ...o, mat: M.cone, sub: 1, capA: true }); for (const e of [-1, 1]) b.tube([[-0.05, 0.685, z0 + e * 0.047], [-0.03, 0.75, z0 + e * 0.02], [0.01, 0.768, z0], [0.05, 0.75, z0 + e * 0.02], [0.07, 0.685, z0 + e * 0.047]], 0.0028, 5, { ...o, mat: M.cone, soft: 2 }); }
    // Walizka na kółkach ciągnięta za sobą: pochylona, uchwyt przy prawej dłoni (ruch `trolley` w clips.js).
    { const o = { slot: T.trolley, bind: fix(B.pelvis) }, H = [-0.25, 0.775, 0.235], W = [-0.63, 0.06, 0.235], L = Math.hypot(H[0] - W[0], H[1] - W[1]), u = [(H[0] - W[0]) / L, (H[1] - W[1]) / L], v = [-u[1], u[0]], P = (a, b, z) => [W[0] + u[0] * a + v[0] * b, W[1] + u[1] * a + v[1] * b, W[2] + z], sg = q ? 10 : 24, ring = (a, d, w, e = 5) => Array.from({ length: sg }, (_, k) => { const t = (k / sg) * Math.PI * 2; return P(a, 0.085 - sp(Math.cos(t), e) * d, sp(Math.sin(t), e) * w); });
      b.grid([ring(0.03, 0.08, 0.165), ring(0.045, 0.1, 0.185), ring(0.2, 0.103, 0.19), ring(0.38, 0.103, 0.19), ring(0.525, 0.1, 0.185), ring(0.54, 0.08, 0.165)], { ...o, mat: M.bag, capA: true, capB: true });
      for (const z of [-0.075, 0.075]) b.tube([P(0.5, 0.0, z), P(L + 0.01, 0.0, z)], 0.0065, 5, { ...o, mat: M.dark }); b.tube([P(L + 0.01, 0, -0.082), P(L + 0.015, 0, 0.082)], 0.013, 6, { ...o, mat: M.dark });
      for (const z of [-0.15, 0.15]) b.solid(new THREE.CylinderGeometry(0.034, 0.034, 0.03, q ? 8 : 14).rotateX(Math.PI / 2).translate(...P(-0.005, 0.02, z)), { ...o, mat: M.dark }); }
    // Trzymane w prawej dłoni; wnętrze dłoni patrzy w −z.
    const hd = { bind: fix(B.handR) }, zP = J.shoulderZ;
    { const o = { ...hd, slot: T.phone, mat: M.dark }; if (!q) telefon(b, [0.004, 0.768, zP - 0.0235], { M, o }); else { bx(0.073, 0.15, 0.0085, 0.004, 0.768, zP - 0.0235, o); bx(0.066, 0.142, 0.001, 0.004, 0.768, zP - 0.0285, { ...o, mat: M.screen }); } }
    const lie = (g) => g.rotateZ(-Math.PI / 2); // oś y → +x (w górę, gdy kciuk jest u góry)
    kubek(b, [-0.0275, 0.805, zP - 0.047], { M, q, lie, o: { ...hd, slot: T.cup } });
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
