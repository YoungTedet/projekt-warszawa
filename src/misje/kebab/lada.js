// Lada w Kebab Lessi widziana oczami kucharza: blat, pojemniki, rożna, sosy, deska ze składanym kebabem i ręce Oskara. Zasady: zasady.js, przebieg: kebab.js, osie u, v: miejsce.js.
// Bułki, deska i cebula: Poly Haven (CC0), ścierka: Google Scanned Objects (CC BY 4.0), ręce: MakeHuman (CC0); przerabia je scripts/modele/kebab.py. Plastry, mięso i kafle mają powierzchnie z atlasu (kebab-atlas.py), a światło jest w material.js.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { BONE } from '../../people/rig.js';
import { FRAME } from '../../landmarks/lessi.js';
import { material, naPole, tekstury, uBuda, uZar } from './material.js';
import { Reka } from './reka.js';
import { GRUPA, WSZYSTKIE } from './zasady.js';
import { NAZWA } from './kwestie.js';

const { sin, cos, PI, min, max, hypot, exp } = Math, B = 1.03, lerp = (a, b, k) => a + (b - a) * k, ease = (k) => k * k * (3 - 2 * k), clamp = (v, a = 0, b = 1) => min(b, max(a, v)), ziarno = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const DESKA = [2.1, B + 0.03, 2.24], POLKA = [2.1, 1.055, 3.12], CIALO = [2.1, 1.42], OKO = [2.1, 1.66, 1.56];
// Gdzie leży każda rzecz: [u, y, v]; pierwsza z prawej ma najmniejsze u.
export const GDZIE = { bulka: [2.99, B, 2.62], cienkie: [2.98, B, 2.3], pudelko: [2.6, B, 2.24], kapusta: [2.66, B, 2.68], pomidor: [2.38, B, 2.68], ogorek: [2.1, B, 2.68], cebula: [1.82, B, 2.68], papryczka: [1.54, B, 2.68], czosnek: [1.74, B, 2.3], lagodny: [1.6, B, 2.3], ostry: [1.46, B, 2.3], falafel: [1.2, B, 2.26], kurczak: [1.24, B, 2.6], wolowina: [0.84, B, 2.5], podaj: DESKA };
const PUNKT = { kurczak: 0.36, wolowina: 0.36, czosnek: 0.1, lagodny: 0.1, ostry: 0.1, bulka: 0.12, podaj: 0.06, kapusta: 0.1, pomidor: 0.1, ogorek: 0.1, cebula: 0.1, papryczka: 0.1 }; // na jakiej wysokości nad blatem wskazuje się i chwyta rzecz
export const punkt = (id) => { const [u, y, v] = GDZIE[id]; return [u, y + (PUNKT[id] ?? 0.07), v]; };
const SASIAD = { bulka: ['wolowina'], cienkie: ['wolowina', 'pudelko'], pudelko: [null, 'podaj'], wolowina: [null, 'cienkie'] }; // wyjątki od „najbliższej na ekranie”: [w lewo, w prawo]; z końca lady przechodzi się na drugi koniec
const SOS = { czosnek: 0xf6f1e2, lagodny: 0xe58a3c, ostry: 0xb81d12 }, KRAWEDZ = { kurczak: [0.185, 0.125], wolowina: [0.2, 0.12] }; // promień mięsa u góry i na dole

// ---------- klocki ----------
const K = new THREE.Color(), SZORST = [0.42, 0.5, 0.3, 0.4], V2 = (x, y) => new THREE.Vector2(x, y);
// Geometria z barwą, polem atlasu i rodzajem powierzchni (M w material.js), gotowa do sklejenia. `pole` bierze własne uv bryły, bez niego powierzchnia jest gładka.
function kl(g, kolor = 0xffffff, { m = 0, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], barwa = null, pole = null, sz = SZORST[m], ao = 1, uv = null } = {}) {
  g = g.index ? g.toNonIndexed() : g; const T = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...(typeof s === 'number' ? [s, s, s] : s))), P = g.attributes.position, n = P.count, U = g.attributes.uv, c = new Float32Array(n * 3), aU = new Float32Array(n * 2), aM = new Float32Array(n * 3), biel = naPole('biel', 0.5, 0.5);
  for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); K.set(barwa ? barwa(x, y, z) : kolor); K.toArray(c, i * 3); aU.set(!pole ? biel : uv ? naPole(pole, ...uv(x, y, z, i)) : U ? naPole(pole, U.getX(i), U.getY(i)) : biel, i * 2); aM.set([m, sz, typeof ao === 'function' ? ao(x, y, z) : ao], i * 3); }
  for (const k of Object.keys(g.attributes)) if (!/^(position|normal)$/.test(k)) g.deleteAttribute(k); g.applyMatrix4(T); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aU', new THREE.BufferAttribute(aU, 2)); g.setAttribute('aM', new THREE.BufferAttribute(aM, 3)); return g;
}
const box = (a, b, c, k, o) => kl(new THREE.BoxGeometry(a, b, c), k, o), wal = (a, b, h, k, o, n = 24) => kl(new THREE.CylinderGeometry(a, b, h, n), k, o), kula = (r, k, o) => kl(new THREE.SphereGeometry(r, 20, 14), k, o), toczone = (l, k, o, n = 36) => kl(new THREE.LatheGeometry(l.map(([x, y]) => V2(x, y)), n), k, o);
const gladkie = (l, ile = 24) => new THREE.SplineCurve(l.map(([x, y]) => V2(x, y))).getPoints(ile).map((q) => [max(0, q.x), q.y]);
// Skleja bryły i pakuje barwę z uv do liczb całkowitych, bo wierzchołków jest ponad pół miliona.
const razem = (l) => { const g = mergeGeometries(l), n = g.attributes.position.count, C = g.attributes.color.array, U = g.attributes.aU.array, c = new Uint8Array(n * 4).fill(255), u = new Uint16Array(n * 2); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) c[i * 4 + k] = clamp(C[i * 3 + k]) * 255 + 0.5; u[i * 2] = U[i * 2] * 65535; u[i * 2 + 1] = U[i * 2 + 1] * 65535; } g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); g.setAttribute('aU', new THREE.BufferAttribute(u, 2, true)); g.computeBoundingSphere(); return g; };
// Plaster warzywa: krążek o zaokrąglonym brzegu, lekko wygięty; `dziura` to środek pusty w środku (papryczka).
function plaster(pole, R, h, o = {}, { dziura = 0, wyg = 0, n = 22, krzywo = 0.03, f = 0 } = {}) {
  const l = dziura ? [[dziura, h], [0.9, h], [1, h * 0.5], [0.9, 0], [dziura, 0], [dziura * 0.92, h * 0.5], [dziura, h]] : [[0, h], [0.93, h], [1, h * 0.5], [0.93, 0], [0, 0]], g = new THREE.LatheGeometry(l.map(([x, y]) => V2(x, y)), n), P = g.attributes.position; g.deleteAttribute('uv');
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x), k = R * (1 + krzywo * sin(a * 2 + f) + krzywo * 0.6 * sin(a * 3 + f * 2)); P.setXYZ(i, x * k, y + wyg * (x * x - z * z * 0.4), z * k); }
  const Q = R; g.computeVertexNormals(); return kl(g, 0xffffff, { m: 1, pole, uv: (x, y, z) => [0.5 + (x / Q) * 0.485, 0.5 + (z / Q) * 0.485], ...o });
}
// Naczynie o zaokrąglonych rogach: profil to lista [wsunięcie do środka, wysokość] od zewnątrz do dna.
function misa(a, b, rog, profil, kolor, o = {}) {
  const N = 9, P = [], I = [], ile = 4 * N; for (const [w, y] of profil) for (let q = 0; q < 4; q++) for (let i = 0; i < N; i++) { const k = ((q + i / (N - 1)) * PI) / 2, r = max(0.002, rog - w * 0.6), cx = a / 2 - w - r, cz = b / 2 - w - r, sx = q === 0 || q === 3 ? 1 : -1, sy = q < 2 ? 1 : -1; P.push(sx * max(0, cx) + cos(k) * r, y, sy * max(0, cz) + sin(k) * r); }
  for (let j = 0; j < profil.length - 1; j++) for (let i = 0; i < ile; i++) { const c = j * ile + i, d = j * ile + ((i + 1) % ile); I.push(c, c + ile, d, d, c + ile, d + ile); } const s = P.length / 3, y = profil.at(-1)[1], od = (profil.length - 1) * ile; P.push(0, y, 0); for (let i = 0; i < ile; i++) I.push(od + i, s, od + ((i + 1) % ile));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const t = g.toNonIndexed(); t.computeVertexNormals(); return kl(toCreasedNormals(t, 0.75), kolor, o);
}
// Kupka: odsłonięcie od światła według tego, ile rzeczy leży wyżej w tym samym miejscu.
function stos(l, glebia = 0.03) {
  const w = new Map(), k = (x, z) => Math.round(x / 0.013) * 1000 + Math.round(z / 0.013); for (const g of l) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const q = k(P.getX(i), P.getZ(i)); w.set(q, max(w.get(q) ?? 0, P.getY(i))); } }
  for (const g of l) { const P = g.attributes.position, A = g.attributes.aM; for (let i = 0; i < P.count; i++) A.setZ(i, A.getZ(i) * clamp(1 - (w.get(k(P.getX(i), P.getZ(i))) - P.getY(i)) / glebia, 0.12, 1)); } return l;
}
const siatka = (l, mat, nazwa) => { const m = new THREE.Mesh(razem(l), mat); m.name = nazwa; m.castShadow = m.receiveShadow = false; return m; };

// ---------- rzeczy ----------
// Mięso na rożnie: stożek z plastrów, z płaskimi śladami po nożu i nierównym wierzchem.
function rozen(id) {
  const [R, r] = KRAWEDZ[id], L = ziarno(id.length * 977), NA = 84, NY = 96, H = 0.74, g = new THREE.CylinderGeometry(1, 1, 1, NA, NY, false), P = g.attributes.position, U = g.attributes.uv, warstwy = Array.from({ length: 40 }, () => L()), ciecia = Array.from({ length: 8 }, (_, i) => [((i + 0.5 * L()) / 8) * 2 * PI, 0.9 + 0.07 * L(), (L() - 0.5) * 0.08]), T = new Float32Array(P.count * 2);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i) + 0.5, z = P.getZ(i), q = hypot(x, z), a = Math.atan2(z, x), w = warstwy[clamp(Math.floor(y * 39.9), 0, 39)], fala = 0.011 * sin(a * 3 + y * 9) + 0.008 * sin(a * 7 - y * 31) + 0.006 * sin(a * 13 + y * 57); let k = 1; for (const [b, d, s] of ciecia) { const c = cos(a - b); if (c > 0.6) k = min(k, (d + s * (y - 0.5)) / c); }
    const zaokr = y > 0.93 ? Math.sqrt(max(0, 1 - ((y - 0.93) / 0.07) ** 2 * 0.75)) : y < 0.05 ? 0.86 + 0.14 * Math.sqrt(y / 0.05) : 1, prom = lerp(r, R, y ** 0.85) * k * zaokr * (0.985 + 0.03 * w + fala); P.setXYZ(i, q > 0.5 ? (x / q) * prom : 0, 0.12 + y * H + (q > 0.5 ? 0 : y > 0.5 ? 0.012 : 0), q > 0.5 ? (z / q) * prom : 0); T.set([U.getX(i), 1 - y], i * 2);
  }
  g.computeVertexNormals(); const N = g.attributes.normal, rz = NA + 1; for (let j = 0; j <= NY; j++) { const o = j * rz, e = o + NA, nx = N.getX(o) + N.getX(e), ny = N.getY(o) + N.getY(e), nz = N.getZ(o) + N.getZ(e), d = hypot(nx, ny, nz); N.setXYZ(o, nx / d, ny / d, nz / d); N.setXYZ(e, nx / d, ny / d, nz / d); } g.setAttribute('uv', new THREE.BufferAttribute(T, 2));
  const uvW = (x, y, z) => [0.5 + x * 1.2, 0.4 + z * 1.2]; return [kl(g, 0xffffff, { m: 1, pole: id }), wal(0.009, 0.009, 1.06, 0xc9ced0, { m: 2, p: [0, 0.53, 0] }, 12), wal(0.03, 0.03, 0.012, 0xc9ced0, { m: 2, p: [0, 0.885, 0] }), ...(id === 'kurczak' ? [toczone(gladkie([[0, 0], [0.04, 0.004], [0.052, 0.03], [0.045, 0.058], [0.012, 0.066], [0, 0.062]]), 0xc4210f, { m: 1, sz: 0.2, p: [0, 0.885, 0] })] : [toczone(gladkie([[0, 0], [0.04, 0.006], [0.05, 0.03], [0.036, 0.056], [0.01, 0.07], [0, 0.071]]), 0xeee3d0, { m: 1, sz: 0.3, p: [0, 0.885, 0] })])];
}
// Skrawki mięsa: cienkie, powyginane paski z tym samym wzorem co rożen.
function skrawki(id, ile, L, { x = 0.07, z = 0.05, y = 0.004, wys = 0.02, dl = 0.05 } = {}) {
  return Array.from({ length: ile }, () => { const a = dl * (0.6 + 0.7 * L()), b = 0.013 + 0.01 * L(), g = new THREE.BoxGeometry(a, 0.0032, b, 7, 1, 2), P = g.attributes.position, f = L() * 6, wy = 0.011 * (L() - 0.35), jas = 0.72 + 0.45 * L(); for (let i = 0; i < P.count; i++) { const q = P.getX(i) / a; P.setY(i, P.getY(i) + wy * cos(q * 5) + 0.0022 * sin(q * 14 + f)); P.setZ(i, P.getZ(i) * (1 + 0.4 * sin(q * 9 + f)) * (1 - 1.6 * q * q) + 0.006 * sin(q * 5 + f)); } g.computeVertexNormals(); const u0 = L() * 0.85, v0 = L() * 0.85; return kl(g, new THREE.Color(jas, jas, jas).getHex(THREE.LinearSRGBColorSpace), { m: 1, pole: id, uv: (X, Y, Z) => [u0 + (X / a + 0.5) * 0.05, v0 + (Z / b + 0.5) * 0.034], p: [(L() - 0.5) * 2 * x, y + L() * wys, (L() - 0.5) * 2 * z], r: [(L() - 0.5) * 0.7, L() * PI, (L() - 0.5) * 0.5] }); });
}
// Szatkowana kapusta: wąskie, poskręcane wstążki wycięte z liścia.
function szatkowana(ile, L, { x, z, y = 0.004, wys = 0.03, gora = () => 1 }) {
  return Array.from({ length: ile }, () => { const n = 9, dl = 0.035 + 0.04 * L(), sz = 0.0028 + 0.0028 * L(), kr = (L() - 0.5) * 3.4, sk = (L() - 0.5) * 2.6, f = L() * 6, P = [], U = [], I = [], u0 = L() < 0.35 ? 0.4 + L() * 0.16 : L() * 0.94, v0 = L() * 0.8; for (let i = 0; i <= n; i++) { const t = i / n - 0.5, a = kr * t, cx = kr ? (sin(a) / kr) * dl : t * dl, cz = kr ? ((1 - cos(a)) / kr) * dl : 0, w = sk * t + 0.5 * sin(t * 9 + f), cy = 0.004 * sin(t * 11 + f); for (const s of [-1, 1]) { P.push(cx - sin(a) * s * sz * cos(w), cy + s * sz * sin(w), cz + cos(a) * s * sz * cos(w)); U.push(u0 + (s + 1) * 0.025, v0 + (t + 0.5) * 0.18); } if (i < n) { const o = i * 2; I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const X = (L() - 0.5) * 2 * x, Z = (L() - 0.5) * 2 * z, jas = 0.9 + 0.2 * L(); return kl(g, new THREE.Color(jas, jas, jas * (0.85 + 0.2 * L())).getHex(THREE.LinearSRGBColorSpace), { m: 1, pole: 'salata', p: [X, y + L() * wys * gora(X / x, Z / z), Z], r: [(L() - 0.5) * 0.9, L() * 6.28, (L() - 0.5) * 0.9] }); });
}
// Krążek cebuli: wysoki, cienki pierścień, fioletowy z zewnątrz.
const krazek = (R, L, o) => { const f = L() * 6, h = 0.006 + 0.003 * L(), l = 2 * PI * (L() < 0.3 ? 0.45 + 0.4 * L() : 1), g = new THREE.LatheGeometry([[0.9, 0], [1, 0.1], [1.02, 0.5], [1, 0.9], [0.9, 1], [0.87, 0.5], [0.9, 0]].map(([x, y]) => V2(x, y)), 26, f, l), P = g.attributes.position; const kol = new Map(); for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), a = Math.atan2(z, x), k = R * (1 + 0.07 * sin(a * 2 + f)); P.setXYZ(i, x * k, P.getY(i) * h + 0.002 * sin(a * 2 + f * 2), z * k); } g.computeVertexNormals(); let i = 0; const t = g.toNonIndexed(), Q = t.attributes.position; return kl(t, 0, { m: 1, sz: 0.22, barwa: (x, y, z) => { const r = hypot(x, z) / R, a = Math.atan2(z, x), q = clamp((r / (1 + 0.07 * sin(a * 2 + f)) - 0.93) / 0.07); return K2.setRGB(lerp(0.86, 0.42, q), lerp(0.8, 0.13, q), lerp(0.78, 0.3, q)); }, ...o }); };
const K2 = new THREE.Color();
const kopiec = (a, b) => 0.45 + 0.75 * max(0, 1 - (a * a + b * b) * 0.6);
const placek = (o = {}, r = 0.15, f = 0) => { const g = new THREE.CircleGeometry(r, 56, 0, 2 * PI), N = 7, P = [], I = []; for (let j = 0; j <= N; j++) for (let i = 0; i < 48; i++) { const a = (i / 48) * 2 * PI, q = (j / N) * r * (1 + 0.012 * sin(a * 3 + f)); P.push(cos(a) * q, 0.003 + (j === N ? -0.002 : 0) + 0.0014 * sin(q * 60 + a * 3 + f) * (j / N) + 0.004 * (j / N) ** 4 * sin(a * 4 + f), sin(a) * q); } for (let j = 0; j < N; j++) for (let i = 0; i < 48; i++) { const a = j * 48 + i, b = j * 48 + ((i + 1) % 48); I.push(a, b, a + 48, b, b + 48, a + 48); } g.dispose(); const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); t.setIndex(I); t.computeVertexNormals(); return kl(t, 0xffffff, { m: 1, pole: 'cienkie', uv: (x, y, z) => [0.5 + (x / r) * 0.48, 0.5 + (z / r) * 0.48], ...o }); };
const STY = 0xfffdf8, PUD = [[0.012, 0], [0.004, 0.02], [0, 0.05], [-0.006, 0.052], [-0.006, 0.055], [0.003, 0.055], [0.006, 0.05], [0.012, 0.018], [0.02, 0.005], [0.04, 0.004]];
const pudlo = (o = {}) => [misa(0.17, 0.13, 0.022, PUD, STY, { sz: 0.7, ao: (x, y) => 0.55 + 9 * y, ...o })];
const wieko = (o = {}) => [misa(0.17, 0.13, 0.022, PUD.map(([a, b]) => [a, -b * 0.75]), STY, { sz: 0.7, ...o })];
const falafel = (p, f = 0, s = 1) => { const g = new THREE.IcosahedronGeometry(0.026 * s, 5), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) * 100, y = P.getY(i) * 100, z = P.getZ(i) * 100, k = 1 + 0.045 * sin(x * 2.1 + f) * sin(y * 2.4 + f) + 0.03 * sin(z * 4.3 + f * 2 + x * 3) + 0.016 * sin(x * 9 + z * 8) * sin(y * 10); P.setXYZ(i, (x / 100) * k, (y / 100) * k * 0.86, (z / 100) * k); } g.computeVertexNormals(); const t = mergeVertices((g.deleteAttribute('uv'), g.deleteAttribute('normal'), g)); t.computeVertexNormals(); return kl(t, 0xffffff, { m: 1, pole: 'smazone', sz: 0.5, uv: (x, y, z) => [0.5 + Math.atan2(z, x) / 7, 0.5 + (y / 0.026) * 0.4], p, r: [f, f * 2, 0] }); };

export class Lada {
  static pobierz() { return (Lada.praca ??= Promise.all([fetch(`${import.meta.env.BASE_URL}modele/kebab.json`).then((r) => { if (!r.ok) throw new Error(`kebab.json ${r.status}`); return r.json(); }), tekstury()]).then(([m, tex]) => ({ ...m, tex })).catch((e) => { Lada.praca = null; throw e; })); }
  constructor(modele) { this.M = modele; this.tex = modele.tex; this.root = new THREE.Group(); this.root.name = 'lada kebaba'; this.root.position.set(FRAME.x, 0, FRAME.z); this.root.rotation.y = (-FRAME.angle * PI) / 180; this.root.updateMatrixWorld(true); uBuda.value.copy(this.root.matrixWorld).invert(); this.mat = material(this.tex); this.rzeczy = {}; this.warstwy = []; this.spada = []; this.t = 0; this.wybrane = null; this.dlonie = [new Reka(modele.reka, false, this.tex), new Reka(modele.reka, true, this.tex)]; for (const d of this.dlonie) this.root.add(d.w); }
  // Buduje ladę po kawałku, z oddechem między rzeczami, żeby gra w tym czasie nie szarpała.
  static async zbuduj(modele) { const l = new Lada(modele); for (const _ of l.buduj()) await new Promise((r) => setTimeout(r, 12)); l.rece(); return l; }
  // Pobrany model: liczby całkowite, opis w scripts/modele/kebab.mjs.
  model(k, o) { const q = this.M[k], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.p.map((v) => v / 1e4), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q.n.map((v) => v / 127), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q.u.map((v) => v / 4096), 2)); g.setIndex(q.i); return kl(g, 0xffffff, { m: 1, pole: { bulka0: 'bulka', bulka1: 'bulka', bulka2: 'bulka', cebula: 'cebulaCala' }[k] ?? k, ...o }); }
  rzecz(id, l) { const u = { value: 0 }, m = siatka(l, material(this.tex, u), id); m.position.set(...GDZIE[id]); this.root.add(m); return (this.rzeczy[id] = { m, u, k: 0 }); }
  bulka(n, o) { return this.model(`bulka${n % 3}`, { s: [1.72, 1.3, 1.72], ...o, m: 1, sz: 0.42 }); }
  // Dolna połówka bułki: ten sam model ścięty na wysokości noża, z miąższem na wierzchu.
  spod(o = {}, h = 0.036) { const g = this.bulka(0, {}), P = g.attributes.position, N = g.attributes.normal, A = g.attributes.aU, C = g.attributes.color; for (let i = 0; i < P.count; i += 3) { const t = [i, i + 1, i + 2], nad = t.every((j) => P.getY(j) >= h); for (const j of t) { if (P.getY(j) > h) P.setY(j, h); if (nad) { const x = P.getX(j), z = P.getZ(j), k = 0.86 + 0.14 * sin(x * 420) * sin(z * 390); N.setXYZ(j, 0.25 * sin(x * 500), 1, 0.25 * sin(z * 470)); A.setXY(j, ...naPole('cienkie', 0.62 + x * 0.6, 0.36 + z * 0.6)); C.setXYZ(j, 0.98 * k, 0.88 * k, 0.66 * k); } } } if (o.p) g.translate(...o.p); return g; }

  *buduj() {
    const L = ziarno(4242), s = [], stal = 0xb9bfc1;
    // Blat z zaokrąglonym rantem, kafle dookoła okna i na bokach, listwa pod oknem.
    s.push(box(3.8, 0.03, 0.94, stal, { m: 2, sz: 0.34, p: [2.02, B - 0.015, 2.39] }), kl(new THREE.CylinderGeometry(0.017, 0.017, 3.8, 12), stal, { m: 2, sz: 0.28, p: [2.02, B - 0.015, 1.92], r: [0, 0, PI / 2] }), box(3.8, 0.05, 0.012, 0xd2d6d7, { m: 2, p: [2.02, B + 0.025, 2.846], ao: 0.6 }));
    const kafel = (o, q) => box(0.15, 0.15, 0.02, new THREE.Color().setScalar(0.88 + 0.12 * L()).getHex(THREE.LinearSRGBColorSpace), { pole: 'kafel', sz: 0.5, ...o, s: [q, 1, 1] }); for (const [a, b] of [[0.11, 1.17], [3.03, 3.92]]) for (let x = a; x < b - 0.02; x += 0.15) for (let y = B; y < 2.35; y += 0.15) { const w = min(0.15, b - x); s.push(kafel({ p: [x + w / 2, y + 0.075, 2.85], ao: y < B + 0.1 ? 0.6 : 0.9 }, w / 0.15)); }
    for (const [x, r] of [[0.11, PI / 2], [3.93, -PI / 2]]) for (let z = 1.9; z < 2.84; z += 0.15) for (let y = B; y < 2.35; y += 0.15) s.push(kafel({ p: [x, y + 0.075, z + 0.075], r: [0, r, 0], ao: y < B + 0.1 ? 0.6 : 0.9 }, 1));
    // Pięć stalowych pojemników we wspólnej ramie.
    yield; const GN = [[0, 0.004], [0, 0.088], [0.0025, 0.0915], [0.011, 0.0915], [0.0135, 0.088], [0.017, 0.02], [0.03, 0.01], [0.06, 0.009]]; for (let i = 0; i < 5; i++) s.push(misa(0.277, 0.3, 0.03, GN, 0xc9cecf, { m: 2, sz: 0.2, p: [1.54 + i * 0.28, B, 2.68], ao: (x, y) => (Math.abs(x) < 0.125 && Math.abs(y) < 0.086 ? 0.25 : 0.85) }));
    // Deska, ścierka, cebule, serwetnik i solniczka.
    yield; s.push(this.model('deska', { m: 0, sz: 0.55, p: [DESKA[0], B, DESKA[2]], s: [1.12, 0.72, 1.45] }), this.model('recznik', { m: 0, sz: 0.5, s: [0.62, 0.8, 0.55], p: [3.32, B, 2.12], r: [0, 0.35, 0] }), this.model('cebula', { sz: 0.35, p: [3.42, B, 2.52], r: [0, 1, 0] }), this.model('cebula', { sz: 0.35, p: [3.5, B + 0.004, 2.6], r: [0.3, 3.4, 0.2], s: 0.92 }), this.model('cebula', { sz: 0.35, p: [3.39, B, 2.62], r: [0, 5, 0], s: 1.06 }));
    s.push(misa(0.13, 0.1, 0.014, [[0, 0], [0, 0.12], [0.004, 0.124], [0.02, 0.124], [0.024, 0.118]], 0xc4c9ca, { m: 2, sz: 0.16, p: [2.86, B, 2.02], r: [0, 0.2, 0] }), box(0.1, 0.02, 0.055, 0xfaf8f2, { p: [2.86, B + 0.124, 2.02], r: [0.2, 0.2, 0.05], pole: 'styropian', sz: 0.8 }), toczone(gladkie([[0, 0], [0.022, 0], [0.024, 0.01], [0.02, 0.06], [0.021, 0.062]], 14), 0xe8eceb, { sz: 0.12, p: [1.42, B, 2.12] }), toczone(gladkie([[0.022, 0.062], [0.022, 0.078], [0.012, 0.088], [0, 0.089]], 10), 0xc9ced0, { m: 2, sz: 0.2, p: [1.42, B, 2.12] }));
    // Grill: talerze pod rożnami, obudowa z żarnikami i bocznymi osłonami.
    yield; for (const id of ['kurczak', 'wolowina']) { const [u, , v] = GDZIE[id], q = (l, k, o, n) => toczone(l, k, { p: [u, B, v], ...o }, n); s.push(q(gladkie([[0, 0.02], [0.15, 0.02], [0.2, 0.024], [0.222, 0.042], [0.226, 0.046], [0.224, 0.038], [0.2, 0.004], [0.1, 0]], 26), 0xb4babc, { m: 2, sz: 0.24, ao: (x) => 0.7 }, 48), q([[0, 0.0235], [0.12, 0.024], [0.17, 0.0235]], 0x6b3413, { m: 1, sz: 0.1, barwa: (x, y, z) => K2.setRGB(0.2, 0.08, 0.022).multiplyScalar(0.8 + 0.5 * sin(x * 60) * sin(z * 50)) }, 40), ...skrawki(id, 26, L, { x: 0.13, z: 0.13, y: 0.027, wys: 0.006, dl: 0.03 }).map((g) => g.translate(u, B, v))); }
    for (const id of ['kurczak', 'wolowina']) { const [u, , v] = GDZIE[id]; s.push(box(0.34, 1.0, 0.03, 0x8d9395, { m: 2, sz: 0.3, p: [u, B + 0.5, v + 0.258] })); for (const x of [-0.165, 0.165]) s.push(box(0.012, 1.0, 0.09, 0xbcc2c4, { m: 2, sz: 0.2, p: [u + x * 1.02, B + 0.5, v + 0.215], r: [0, x * 3, 0] })); for (let i = 0; i < 5; i++) s.push(box(0.31, 0.014, 0.022, 0xaab0b2, { m: 2, sz: 0.25, p: [u, B + 0.12 + i * 0.2, v + 0.236] })); for (const x of [-0.1, 0, 0.1]) s.push(wal(0.0022, 0.0022, 0.82, 0x6a6d6e, { m: 2, p: [u + x, B + 0.52, v + 0.222] }, 6)); }
    // Tace na bułki i falafel.
    yield; s.push(misa(0.44, 0.28, 0.03, [[0, 0], [-0.012, 0.024], [-0.014, 0.026], [-0.01, 0.027], [0.004, 0.006], [0.03, 0.005]], 0xb4babc, { m: 2, sz: 0.3, p: [3.02, B, 2.62] }), misa(0.32, 0.22, 0.025, [[0, 0], [-0.008, 0.02], [-0.01, 0.022], [-0.006, 0.023], [0.004, 0.006], [0.03, 0.005]], 0x2b2d2f, { sz: 0.3, p: [1.2, B, 2.24] })); this.stale = siatka(s, this.mat, 'lada'); this.root.add(this.stale);
    yield; this.cienie(); this.kartki();
    // Rzeczy do wzięcia.
    yield; this.rzecz('bulka', stos([[-0.105, 0.006, -0.05, 0.4], [0.105, 0.006, -0.045, 2], [0, 0.006, 0.075, 4], [-0.012, 0.08, -0.002, 1]].map(([x, y, z, r], i) => this.bulka(i, { p: [x, y, z], r: [i === 3 ? 0.08 : 0, r, 0] })), 0.12));
    yield; this.rzecz('cienkie', Array.from({ length: 7 }, (_, i) => placek({ p: [(L() - 0.5) * 0.014, i * 0.0045, (L() - 0.5) * 0.014], r: [0, L() * 6, 0] }, 0.142, L() * 6)));
    yield; this.rzecz('pudelko', Array.from({ length: 5 }, (_, i) => pudlo({ p: [0, i * 0.013, 0], ...(i < 4 && { ao: 0.6 }) })).flat());
    yield; this.rzecz('kapusta', stos([...szatkowana(330, L, { x: 0.105, z: 0.115, y: 0.034, wys: 0.055, gora: kopiec })], 0.032));
    const war = (ile, x, z, y, wys, f) => stos(Array.from({ length: ile }, (_, i) => { const a = (L() - 0.5) * 2, b = (L() - 0.5) * 2; return f([a * x, y + (i / ile) * wys * kopiec(a, b), b * z], [(L() - 0.5) * 0.8, L() * 6, (L() - 0.5) * 0.8], i); }).flat(), 0.034);
    yield; this.rzecz('pomidor', war(46, 0.08, 0.09, 0.032, 0.058, (p, r) => plaster('pomidor', 0.034 + 0.006 * L(), 0.0055, { p, r }, { wyg: 0.004 * (L() - 0.5), f: L() * 6 })));
    yield; this.rzecz('ogorek', war(84, 0.09, 0.1, 0.03, 0.06, (p, r) => plaster('ogorek', 0.022 + 0.004 * L(), 0.0032, { p, r, sz: 0.4 }, { wyg: 0.005 * (L() - 0.5), n: 18, f: L() * 6 })));
    yield; this.rzecz('cebula', war(120, 0.092, 0.1, 0.03, 0.058, (p, r) => krazek(0.012 + 0.02 * L(), L, { p, r })));
    yield; this.rzecz('papryczka', war(120, 0.095, 0.105, 0.03, 0.055, (p, r) => plaster('papryczka', 0.0125 + 0.004 * L(), 0.0045, { p, r, sz: 0.36 }, { dziura: 0.55, n: 14, krzywo: 0.06, f: L() * 6 })));
    for (const id of ['czosnek', 'lagodny', 'ostry']) this.rzecz(id, this.butla(SOS[id])); for (const [id, e] of this.etykiety) this.rzeczy[id].m.add(e);
    yield; this.rzecz('falafel', stos(Array.from({ length: 21 }, (_, i) => falafel(i < 15 ? [((i % 5) - 2) * 0.052 + (L() - 0.5) * 0.006, 0.029, (Math.floor(i / 5) - 1) * 0.052 + (L() - 0.5) * 0.006] : [((i % 3) - 1) * 0.052, 0.064, (i < 18 ? -0.026 : 0.026)], i * 1.3)), 0.06));
    yield; for (const id of ['kurczak', 'wolowina']) { this.rzecz(id, rozen(id)); yield; }
    // Żarniki za rożnami: ceramiczne płytki z siatką otworów.
    yield; const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#a8260a'); gr.addColorStop(0.5, '#ff7a26'); gr.addColorStop(1, '#a8260a'); x.fillStyle = gr; x.fillRect(0, 0, 256, 128); x.fillStyle = '#4a0f04c0'; for (let j = 0; j < 12; j++) for (let i = 0; i < 25; i++) { x.beginPath(); x.arc(i * 10.6 + (j % 2) * 5.3, j * 11 + 4, 2.6, 0, 7); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const z = []; for (const id of ['kurczak', 'wolowina']) for (let i = 0; i < 4; i++) z.push(new THREE.PlaneGeometry(0.3, 0.17).rotateY(PI).translate(GDZIE[id][0], B + 0.22 + i * 0.2, GDZIE[id][2] + 0.24)); this.zar = new THREE.Mesh(mergeGeometries(z), new THREE.MeshBasicMaterial({ map: t })); this.zar.name = 'żarniki'; this.root.add(this.zar);
    // Deska: składany kebab, gotowy kebab i okruchy mięsa.
    yield; this.kebab = new THREE.Group(); this.kebab.position.set(...DESKA); this.root.add(this.kebab); const okr = razem(skrawki('kurczak', 1, L, { x: 0, z: 0, y: 0, wys: 0, dl: 0.026 })); this.okruchy = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(okr, this.mat); m.visible = false; this.root.add(m); return { m, t: 9 }; });
    yield; this.nozM = siatka(this.noz(), this.mat, 'nóż'); this.root.add(this.nozM); this.gotowe = Object.fromEntries(['bulka', 'cienkie', 'pudelko'].map((c) => { const m = siatka(this.zapakowany(c), this.mat, `gotowy kebab ${c}`); m.visible = false; this.root.add(m); return [c, m]; }));
  }
  // Długi nóż do kebaba: rękojeść w początku układu, ostrze wzdłuż +y, krawędź tnąca w stronę −x.
  noz() {
    const o = new THREE.Shape([V2(0.012, 0.058), V2(-0.02, 0.066), V2(-0.021, 0.36), V2(-0.012, 0.392), V2(0.004, 0.405), V2(0.012, 0.4)]), g = new THREE.ExtrudeGeometry(o, { depth: 0.0008, bevelEnabled: true, bevelThickness: 0.0007, bevelSize: 0.0012, bevelSegments: 2 }); g.deleteAttribute('uv'); const r = misa(0.03, 0.02, 0.008, [[0.004, -0.062], [0, -0.056], [0.002, -0.02], [0, 0.03], [0.001, 0.054], [0.004, 0.06], [0.009, 0.06]], 0x17181a, { sz: 0.32 }); return [kl(g, 0xdfe4e6, { m: 2, sz: 0.14, p: [0, 0, -0.0004] }), r, ...[-0.03, 0.005, 0.038].map((y) => kl(new THREE.CylinderGeometry(0.0032, 0.0032, 0.021, 12), 0xc9ced0, { m: 2, sz: 0.2, p: [0, y, 0], r: [PI / 2, 0, 0] }))];
  }
  butla(k) { const c = new THREE.Color(k).lerp(new THREE.Color(0xffffff), 0.12), q = c.clone().multiplyScalar(0.72).getHex(); return [toczone(gladkie([[0, 0.002], [0.03, 0], [0.039, 0.004], [0.041, 0.014], [0.0405, 0.06], [0.041, 0.125], [0.039, 0.145], [0.031, 0.16], [0.029, 0.164]], 34), c.getHex(), { sz: 0.27, ao: (x, y) => 0.6 + 4 * y }, 40), toczone([[0.0325, 0.16], [0.0332, 0.162], [0.0332, 0.176], [0.031, 0.179], [0.016, 0.184], [0.0115, 0.19], [0.0045, 0.228], [0.0035, 0.2295], [0, 0.2285]], q, { sz: 0.3 }, 40), ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => box(0.003, 0.013, 0.003, q, { sz: 0.3, p: [0.0335 * cos(i * 0.5236), 0.169, 0.0335 * sin(i * 0.5236)] })), kula(0.0036, k, { sz: 0.12, p: [0.001, 0.2295, 0] })]; }
  cienie() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 6, 32, 32, 32); g.addColorStop(0, '#000a'); g.addColorStop(0.55, '#0006'); g.addColorStop(1, '#0000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const l = []; const pl = (u, v, a, b, y = B + 0.0015) => l.push(new THREE.PlaneGeometry(a, b).rotateX(-PI / 2).translate(u, y, v));
    pl(DESKA[0], DESKA[2], 0.74, 0.6); pl(2.1, 2.68, 1.9, 0.62); for (const q of ['czosnek', 'lagodny', 'ostry']) pl(GDZIE[q][0], GDZIE[q][2], 0.17, 0.17); for (const q of ['kurczak', 'wolowina']) pl(GDZIE[q][0], GDZIE[q][2], 0.7, 0.7); pl(3.0, 2.62, 0.64, 0.46); pl(2.98, 2.3, 0.42, 0.42); pl(2.6, 2.24, 0.28, 0.24); pl(1.2, 2.25, 0.46, 0.38); pl(3.3, 2.22, 0.26, 0.24);
    const m = new THREE.Mesh(mergeGeometries(l), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); m.renderOrder = 1; this.root.add(m);
  }
  // Kartki z nazwami, pisane markerem przez szefa.
  kartki() {
    const c = document.createElement('canvas'), W = 256, H = 72; c.width = W * 2; c.height = H * 7; const x = c.getContext('2d'), l = [], naButli = [], opis = { ...NAZWA, cienkie: 'Cienkie', czosnek: 'Czosnek', lagodny: 'Łagodny', ostry: 'OSTRY' };
    WSZYSTKIE.forEach((id, i) => {
      const a = (i % 2) * W, b = Math.floor(i / 2) * H; x.save(); x.translate(a, b); x.fillStyle = GRUPA[id] === 'sos' ? '#fff' : '#f6eed8'; x.fillRect(0, 0, W, H); x.fillStyle = id === 'ostry' ? '#b3130c' : '#1c1a22'; x.font = '700 46px "Marker Felt", "Comic Sans MS", "Chalkboard SE", cursive'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.rotate((((i * 37) % 5) - 2) * 0.012); const w = x.measureText(opis[id]).width; x.translate(W / 2, H / 2 + 3); x.scale(min(1, 232 / w), 1); x.fillText(opis[id], 0, 0); x.restore();
      const [u, , v] = GDZIE[id], sos = GRUPA[id] === 'sos', w0 = sos ? 0.082 : 0.17, g = new THREE.PlaneGeometry(w0, w0 * (H / W) * (sos ? 1.15 : 1)), U = g.attributes.uv; for (let n = 0; n < 4; n++) U.setXY(n, (a + 3 + U.getX(n) * (W - 6)) / c.width, 1 - (b + 2 + (1 - U.getY(n)) * (H - 4)) / c.height);
      g.rotateY(PI); if (sos) { g.translate(0, 0.085, -0.0445); naButli.push([id, g]); return; } else if (GRUPA[id] === 'warzywa') g.rotateX(0.35).translate(u, B + 0.047, 2.518); else if (id === 'kurczak' || id === 'wolowina') g.rotateX(0.5).translate(u, B + 0.045, v - 0.235); else g.rotateX(0.7).translate(u, B + 0.02, v - { bulka: 0.155, cienkie: 0.165, pudelko: 0.1, falafel: 0.13 }[id]); l.push(g);
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const q = new THREE.MeshBasicMaterial({ map: t, color: 0xd8d0c0 }), m = new THREE.Mesh(mergeGeometries(l), q); m.name = 'kartki'; this.root.add(m); this.etykiety = naButli.map(([id, g]) => [id, new THREE.Mesh(g, q)]);
  }

  // ---------- kebab na desce ----------
  wyczysc() { for (const w of this.warstwy) w.m.geometry.dispose(); this.kebab.clear(); this.warstwy = []; this.kebab.visible = true; for (const m of Object.values(this.gotowe)) m.visible = false; }
  // Układa na desce to, co jest na liście; nowa rzecz spada z góry.
  uloz(lista) {
    const byly = new Set(this.warstwy.map((w) => w.id)), nowe = lista.filter((id) => !byly.has(id)); if (this.warstwy.some((w) => !lista.includes(w.id)) || lista.some((id, i) => this.warstwy[i] && this.warstwy[i].id !== id)) this.wyczysc();
    const chleb = lista.find((id) => GRUPA[id] === 'chleb'); let y = { bulka: 0.05, cienkie: 0.006, pudelko: 0.012 }[chleb] ?? 0; const R = { bulka: 0.075, cienkie: 0.085, pudelko: 0.06 }[chleb] ?? 0.08;
    for (const id of lista) { const jest = this.warstwy.find((w) => w.id === id), h = GRUPA[id] === 'chleb' ? 0 : GRUPA[id] === 'sos' ? 0.004 : 0.016; if (!jest) { const m = siatka(this.warstwa(id, R, chleb), this.mat, `na desce ${id}`); m.position.y = GRUPA[id] === 'chleb' ? 0 : y; this.kebab.add(m); this.warstwy.push({ id, m, y: m.position.y, t: nowe.includes(id) ? 0 : 1 }); } y += h; }
  }
  warstwa(id, R, chleb) {
    const L = ziarno(id.length * 131 + 7), o = () => { const a = L() * 6.28, r = R * Math.sqrt(L()) * 0.9; return [cos(a) * r, sin(a) * r * (chleb === 'pudelko' ? 0.75 : 1)]; };
    if (id === 'bulka') return [this.spod()]; if (id === 'cienkie') return [placek({}, 0.142)]; if (id === 'pudelko') return pudlo();
    const Z = chleb === 'pudelko' ? 0.72 : 1; if (id === 'kurczak' || id === 'wolowina') return stos(skrawki(id, 46, L, { x: R * 0.72, z: R * 0.66 * Z, y: 0.005, wys: 0.02 }), 0.02);
    if (id === 'falafel') return [[-1, -0.5], [1, -0.4], [0, 0.75], [0, -0.1]].map(([a, b], i) => falafel([a * R * 0.5, 0.021, b * R * 0.5 * Z], i * 2, 0.92));
    if (id === 'kapusta') return stos(szatkowana(110, L, { x: R * 0.78, z: R * 0.7 * Z, y: 0.004, wys: 0.018 }), 0.016);
    if (id === 'pomidor') return Array.from({ length: 5 }, (_, i) => plaster('pomidor', 0.034, 0.005, { p: [cos(i * 1.26 + 0.4) * R * 0.52, 0.006 + (i % 2) * 0.004, sin(i * 1.26 + 0.4) * R * 0.5 * Z], r: [0.24 * (L() - 0.5), i, 0.14] }, { f: i }));
    if (id === 'ogorek') return Array.from({ length: 9 }, (_, i) => { const [a, b] = o(); return plaster('ogorek', 0.022, 0.003, { p: [a * 0.9, 0.007 + i * 0.0012, b * 0.9], r: [(L() - 0.5) * 0.35, i, (L() - 0.5) * 0.35] }, { f: i, n: 18 }); });
    if (id === 'cebula') return Array.from({ length: 11 }, () => { const [a, b] = o(); return krazek(0.014 + 0.016 * L(), L, { p: [a * 0.75, 0.006 + L() * 0.006, b * 0.75], r: [(L() - 0.5) * 0.4, 0, (L() - 0.5) * 0.4] }); });
    if (id === 'papryczka') return Array.from({ length: 11 }, () => { const [a, b] = o(); return plaster('papryczka', 0.013, 0.0042, { p: [a * 0.9, 0.009, b * 0.9], r: [(L() - 0.5) * 0.5, 0, 0.1] }, { dziura: 0.55, n: 14 }); });
    const ile = 44, zyg = Array.from({ length: ile }, (_, i) => { const t = i / (ile - 1), x = (t - 0.5) * R * 1.5, z = sin(t * 4.5 * 2 * PI) * R * 0.52 * Math.sqrt(max(0.12, 1 - (t * 2 - 1) ** 2)) * (0.85 + 0.3 * L()) * Z, k = id === 'czosnek' ? 0.15 : id === 'ostry' ? 1.45 : -0.8; return new THREE.Vector3(x * cos(k) - z * sin(k), 0.0095 + 0.0045 * sin(i * 0.9) * L() - 0.012 * (hypot(x, z) / R) ** 2, x * sin(k) + z * cos(k)); }), konce = [zyg[0], zyg[ile - 1]].map((q) => kula(0.0046, SOS[id], { sz: 0.12, p: [q.x, q.y, q.z], s: [1.2, 0.8, 1.2] }));
    return [kl(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(zyg), 150, 0.0036, 8), SOS[id], { sz: 0.12, s: [1, 0.85, 1] }), ...konce];
  }
  // Gotowy kebab: bułka w papierze, zwinięte ciasto w folii albo zamknięte pudełko z widelcem.
  zapakowany(c) {
    const L = ziarno(99), zmiety = (g, sila, gest) => { const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x), k = sila * (Math.abs(sin(a * gest + y * 90)) + 0.6 * Math.abs(sin(a * gest * 1.7 - y * 150 + 2)) - 0.7); P.setXYZ(i, x + N.getX(i) * k, y, z + N.getZ(i) * k); } const t = mergeVertices(g, 1e-5); t.computeVertexNormals(); return t.toNonIndexed(); };
    if (c === 'bulka') { const pap = zmiety(new THREE.LatheGeometry(gladkie([[0.001, 0], [0.07, 0], [0.1, 0.025], [0.108, 0.06], [0.106, 0.078]], 20).map(([x, y]) => V2(x, y)), 60), 0.003, 7); return [kl(pap, 0, { sz: 0.75, pole: 'styropian', barwa: (x, y) => (y > 0.03 && y < 0.045 ? 0xb8161c : 0xfdfaf0) }), ...stos(szatkowana(60, L, { x: 0.078, z: 0.078, y: 0.055, wys: 0.022 }), 0.02), ...[0, 2, 4].map((i) => plaster('pomidor', 0.034, 0.005, { p: [cos(i) * 0.062, 0.068, sin(i) * 0.062], r: [0.2, i, 0.1] })), this.bulka(1, { p: [0, 0.052, 0], s: [1.66, 1, 1.66] })]; }
    if (c === 'cienkie') { const f = zmiety(new THREE.CylinderGeometry(0.04, 0.034, 0.14, 48, 40, true), 0.0032, 9); return [kl(f, 0xdde2e5, { m: 2, sz: 0.16, p: [-0.045, 0.042, 0], r: [0, 0, -PI / 2] }), kula(0.0345, 0xdde2e5, { m: 2, sz: 0.2, p: [-0.115, 0.042, 0], s: [0.35, 1, 1] }), kl(new THREE.CylinderGeometry(0.0365, 0.038, 0.1, 40, 6, true), 0xffffff, { m: 1, pole: 'cienkie', p: [0.05, 0.042, 0], r: [0, 0, -PI / 2] }), ...stos([...szatkowana(34, L, { x: 0.012, z: 0.022, y: 0.026, wys: 0.03 }), ...skrawki('wolowina', 14, L, { x: 0.01, z: 0.02, y: 0.024, wys: 0.032, dl: 0.03 })], 0.03).map((g) => g.translate(0.094, 0, 0))]; }
    return [...pudlo(), ...wieko({ p: [0, 0.1, 0] }), box(0.03, 0.012, 0.004, STY, { sz: 0.7, p: [0, 0.056, 0.071] }), box(0.12, 0.0025, 0.01, 0xffffff, { sz: 0.3, p: [0.01, 0.102, 0.0], r: [0, 0.4, 0] }), ...[0, 1, 2].map((i) => box(0.03, 0.0022, 0.0022, 0xffffff, { sz: 0.3, p: [0.078, 0.102, -0.034 + i * 0.0045], r: [0, 0.4, 0] }))];
  }

  // ---------- ręce ----------
  // Prawa ręka chodzi między rzeczami a deską, lewa trzyma deskę i pomaga pakować. Ruch jest listą odcinków [punkt, sekundy, co się dzieje na końcu].
  rece() { this.R = { p: [1.93, B + 0.1, 2.12], l: [], t: 0, od: null }; this.L = { p: [2.46, B + 0.07, 2.06], l: [], t: 0, od: null }; this.wDloni = null; this.niesie = {}; for (const d of this.dlonie) d.p = d.q = null; }
  get zajete() { return this.R.l.length > 0; }
  idz(r, ...odc) { r.l.push(...odc); if (!r.od) { r.od = [...r.p]; r.t = 0; } }
  // Bierze składnik i kładzie na desce; `naDesce` wywołuje się, gdy tam doleci.
  bierz(id, naDesce) {
    const q = punkt(id), d = [DESKA[0] - 0.02, DESKA[1] + 0.13, DESKA[2] + 0.01], sos = GRUPA[id] === 'sos', M = this.rzeczy[id].m, tempo = clamp(hypot(q[0] - d[0], q[2] - d[2]) / 4.2, 0.09, 0.2);
    if (sos) { this.poSos = true; const nad = (x, z) => [DESKA[0] + x, DESKA[1] + 0.21, DESKA[2] + z]; this.idz(this.R, [q, tempo, () => { this.trzyma = { M, sos: true, dom: GDZIE[id] }; }], [nad(-0.07, 0), 0.13], [nad(0, 0.05), 0.08, naDesce], [nad(0.02, -0.05), 0.08], [nad(0.08, 0.02), 0.08], [q, 0.13, () => { this.trzyma = null; M.position.set(...GDZIE[id]); M.rotation.set(0, 0, 0); this.poSos = false; }], [[1.93, B + 0.1, 2.12], 0.1]); return; }
    this.idz(this.R, [q, tempo, () => { this.garsc(id); }], [d, tempo, () => { this.pusta(); naDesce(); }], [[d[0] - 0.13, d[1], d[2] - 0.1], 0.08]);
  }
  garsc(id) { this.pusta(); if (id === 'bulka' || id === 'cienkie' || id === 'pudelko') { this.niesie[id] ??= siatka(id === 'bulka' ? [this.bulka(0, {})] : this.warstwa(id, 0.08), this.mat, 'w dłoni'); } else this.niesie[id] ??= siatka(this.warstwa(id, 0.05, 'pudelko'), this.mat, 'w dłoni'); this.wDloni = this.niesie[id]; this.root.add(this.wDloni); this.poloz(); }
  pusta() { this.wDloni?.removeFromParent(); this.wDloni = null; }
  poloz() { const [x, y, z] = this.R.p; this.wDloni?.position.set(x, y - (this.wDloni === this.niesie.bulka ? 0.04 : 0.02), z); }
  // Krojenie: nóż jeździ po mięsie, dopóki trzyma się przycisk.
  kroj(id) { this.krojone = id; this.krojT = 0; }
  dosc(naDesce) { const id = this.krojone; this.krojone = null; this.R.l.length = 0; this.R.od = null; if (naDesce) { this.garsc(id); const d = [DESKA[0] - 0.02, DESKA[1] + 0.13, DESKA[2] + 0.01]; this.idz(this.R, [d, 0.2, () => { this.pusta(); naDesce(); }], [[d[0] - 0.13, d[1], d[2] - 0.1], 0.08]); } }
  // Zwija kebaba i stawia go na półce przed oknem.
  pakuj(chleb, naPolce) {
    const [x, y, z] = DESKA, m = this.gotowe[chleb]; m.position.set(x, y, z); m.rotation.set(0, 0, 0); this.idz(this.L, [[x + 0.1, y + 0.07, z], 0.12], [[x + 0.07, y + 0.08, z], 0.22], [[x + 0.36, y + 0.04, z - 0.18], 0.25]);
    this.idz(this.R, [[x - 0.1, y + 0.07, z], 0.12], [[x - 0.06, y + 0.1, z], 0.16, () => { this.kebab.visible = false; m.visible = true; this.podaje = m; }], [[x, 1.22, 2.7], 0.16], [[POLKA[0] - 0.03, POLKA[1] + 0.12, POLKA[2] - 0.1], 0.16, () => { this.podaje = null; m.position.set(...POLKA); naPolce(m); }], [[1.95, B + 0.12, 2.14], 0.24]);
  }
  krok(dt, wybrane) {
    this.t += dt; uZar.value = 1 + 0.12 * sin(this.t * 5) + 0.08 * sin(this.t * 13); this.zar.material.color.setScalar(0.92 + 0.08 * sin(this.t * 4));
    for (const id of ['kurczak', 'wolowina']) this.rzeczy[id].m.rotation.y = this.t * (this.krojone === id ? 0.9 : 0.35) * (id === 'kurczak' ? 1 : -1);
    for (const [id, r] of Object.entries(this.rzeczy)) { r.k += ((id === wybrane ? 1 : 0) - r.k) * (1 - exp(-dt * 16)); r.u.value = r.k * (0.85 + 0.15 * sin(this.t * 6)); const s = 1 + 0.05 * r.k; if (r.m.scale.x !== s) r.m.scale.set(s, s, s); }
    for (const w of this.warstwy) if (w.t < 1) { w.t = min(1, w.t + dt / 0.13); w.m.position.y = w.y + 0.09 * (1 - w.t * w.t); }
    for (const r of [this.R, this.L]) { let zost = dt; while (r.l.length && zost > 0) { const [cel, czas, co] = r.l[0], ile = min(zost, czas - r.t); r.t += ile; zost -= ile; const k = ease(clamp(r.t / czas)), luk = r === this.R ? 0.05 * sin(k * PI) * (hypot(cel[0] - r.od[0], cel[2] - r.od[2]) > 0.15) : 0; r.p = cel.map((v, i) => lerp(r.od[i], v, k) + (i === 1 ? luk : 0)); if (r.t >= czas - 1e-6) { r.p = [...cel]; r.od = [...cel]; r.t = 0; r.l.shift(); co?.(); } } if (!r.l.length) { r.od = null; r.t = 0; } }
    if (this.krojone) { this.krojT += dt; const [u, , v] = GDZIE[this.krojone], f = 0.5 + 0.5 * cos(this.krojT * 9), [Rg, Rd] = KRAWEDZ[this.krojone], py = B + 0.13 + 0.27 * f, cel = [u + 0.9 * lerp(Rd, Rg, clamp((py - B + 0.1) / 0.74)) + 0.012, py, v - 0.085], k = 1 - exp(-dt * 22); this.R.p = this.R.p.map((q, i) => q + (cel[i] - q) * k); if (this.krojT > (this.nastOkr ?? 0)) { this.nastOkr = this.krojT + 0.07; const o = this.okruchy.find((q) => q.t > 1); if (o) Object.assign(o, { t: 0, x: u + 0.12, y: B + 0.4 + 0.2 * f, z: v - 0.1, vx: (Math.random() - 0.4) * 0.3, vz: -0.25 * Math.random() }); } } else this.nastOkr = 0;
    for (const o of this.okruchy) if (o.t < 1) { o.t += dt * 1.6; o.y = max(B + 0.05, o.y - dt * (0.4 + o.t * 1.6)); o.x += o.vx * dt; o.z += o.vz * dt; o.m.position.set(o.x, o.y, o.z); o.m.rotation.set(o.t * 7, o.x * 90, o.t * 5); o.m.visible = o.t < 1; }
    this.poloz(); const [x, y, z] = this.R.p; if (this.trzyma) { const T = this.trzyma, nad = clamp(1 - hypot(x - DESKA[0], z - DESKA[2]) / 0.2), a = PI * 0.8 * ease(nad); T.a = a; T.M.position.set(x - 0.1 * sin(a), y - 0.1 * cos(a), z); T.M.rotation.set(0, 0, -a); } if (this.podaje) this.podaje.position.set(x + 0.06, y - 0.08, z + 0.02);
    const N = this.nozM; if (this.krojone) { N.position.set(x, y, z); N.rotation.set(0.1, 0, -0.07); } else { N.position.set(1.0, B + 0.02, 2.12); N.rotation.set(PI / 2, 0, 1.2); } this.rusz(dt);
  }
  // Dłonie idą za punktami pracy; bark przesuwa się za ręką, gdy sięga ona daleko.
  rusz(dt) {
    const R = this.R.p, L = this.L.p, [cu] = CIALO, dal = (q) => clamp((q[2] - 2.2) / 0.5), rob = this.krojone ? 'noz' : this.trzyma || this.poSos ? 'butla' : this.R.l.length || this.wDloni ? 'szczypta' : 'luz', bok = rob === 'butla' || rob === 'noz', a = this.trzyma?.a ?? 0, du = clamp((R[0] - cu) * 0.45, -0.5, 0.35);
    this.dlonie[0].ustaw(dt, { p: R, bark: [cu - 0.2 + du * 0.8, 1.28, 1.4], dol: [cu - 0.27 + du, 1.17 + (bok ? 0.06 : 0), 1.8 + 0.42 * dal(R)], grzbiet: bok ? [-cos(a), sin(a), 0.05] : [-0.12, 1, 0.1], przod: bok ? [0.12, -0.05, 1] : null, poza: rob });
    const dl = clamp((L[0] - cu - 0.36) * 0.45, -0.3, 0.3); this.dlonie[1].ustaw(dt, { p: L, bark: [cu + 0.2 + dl, 1.28, 1.4], dol: [cu + 0.3 + dl, 1.17, 1.78 + 0.42 * dal(L)], grzbiet: [0.2, 1, 0.1], poza: this.L.l.length ? 'szczypta' : 'plasko' });
  }
  // Z oczu widać ręce z reka.js, więc cała postać Oskara zwija się do punktu za kamerą.
  schowaj(f, za) { const D = f.tex.image.data; for (const b of Object.values(BONE)) for (let r = 0, o = b * 12; r < 3; r++) { D[o + r * 4] = D[o + r * 4 + 1] = D[o + r * 4 + 2] = 0; D[o + r * 4 + 3] = THREE.DataUtils.toHalfFloat(za[r]); } f.tex.needsUpdate = true; }
  // Najbliższa rzecz w kierunku (dx, dy) na ekranie, licząc od `id`; punkty: { id: [x, y] } w pikselach.
  static obok(p, id, dx, dy) { const s0 = SASIAD[id]?.[dx < 0 ? 0 : dx > 0 ? 1 : 2]; if (s0) return s0; const a = p[id]; let naj = id, w = 1e9; for (const [k, b] of Object.entries(p)) { if (k === id) continue; const x = b[0] - a[0], y = a[1] - b[1], wzdl = x * dx + y * dy, wpop = Math.abs(x * dy) + Math.abs(y * dx); if (wzdl < 12 || wpop > wzdl * 2.4) continue; const s = wzdl + wpop * 1.9; if (s < w) { w = s; naj = k; } } return naj; }
  zwolnij() { this.root.removeFromParent(); this.root.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); }
}
