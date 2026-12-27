import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { KLIMA } from './klimatyzator-dane.js';
import { closeMeshes } from './przyziemie.js';
import { paint, box, cyl, propMaterial, hd, isFine, turned, sweep, pipe, flat, round, arc } from './parts.js';
import { mat, made, staly } from './przedmioty.js';

// Drobiazgi na budynkach w środku kwartału: rzeczy na balkonach, klimatyzatory, rury spustowe, okienka piwnic.
// Instancje kilkunastu modeli, które World.gather() łączy w pule. Listę układa buildings.js (planFacade), a wszystko jest wymyślone i powtarzalne.
// Układ modelu jak w balkonie: x wzdłuż ściany, −z na zewnątrz, y od posadzki. Barwę mat(…, 1) mnoży egzemplarz, a części w F(…) zostają przy swojej.
const M = (...l) => mergeGeometries(l.flat(Infinity).filter(Boolean)), F = (...c) => staly(mat(...c)), P = (g, c) => paint(g, ...c), range = (n) => Array.from({ length: n }, (_, i) => i), PI = Math.PI;
const rod = (a, b, r, c, n = 5) => { if (isFine()) return P(pipe([a, b], r, 0, r < 0.008 ? 5 : r < 0.02 ? 8 : 12), c); const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length() || 1e-3; return P(new THREE.CylinderGeometry(r, r, L, n, 1, true).translate(0, L / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(...a), c); };
const STEEL = F('ocynk', 0.34, 0.35, 0.36), DARK = F('guma', 0.05, 0.05, 0.055), WHITE = F('plastik', 0.60, 0.60, 0.57), LINEN = [F('plotno', 0.62, 0.61, 0.58), F('plotno', 0.12, 0.17, 0.27), F('plotno', 0.45, 0.33, 0.24)];
// Powierzchnia f(u, v) → [x, y, z] dla u, v od 0 do 1, widoczna z obu stron: tkaniny, daszki, liście folii.
export function plat(f, nu, nv, two = true) {
  const pos = [], nor = [], e = 1e-3, A = new THREE.Vector3(), B = new THREE.Vector3(), at = (u, v) => new THREE.Vector3(...f(u, v));
  const put = (u, v, s) => { const p = at(u, v); A.copy(at(u + e, v)).sub(at(u - e, v)); B.copy(at(u, v + e)).sub(at(u, v - e)); A.cross(B).normalize().multiplyScalar(s); pos.push(p.x, p.y, p.z); nor.push(A.x, A.y, A.z); };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [a / nu, b / nv]); for (const s of two ? [1, -1] : [1]) for (const k of s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) put(...q[k], s); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}
// Pranie: co trzecia sztuka to koszulka z rękawami, reszta to prostokąty; dołem tkanina lekko faluje.
const laundry = (w, h, x, z, k) => { if (!isFine()) return box(w, h, 0.014, x, 0.98 - h / 2, z); const shirt = k % 3 === 0; if (shirt) { w = 0.40; h = 0.56; } return plat((u, v) => { const t = shirt ? (v < 0.30 ? 0.86 + v * 1.2 : v < 0.34 ? 1.22 - (v - 0.30) * 12.5 : 0.72) : 1 - 0.06 * v; return [x + (u - 0.5) * w * t, 0.985 - h * v, z + v * 0.014 * Math.sin(u * 9 + k * 2) + 0.006 * Math.sin(u * 17 + v * 5 + k)]; }, 10, shirt ? 12 : 6); };
const wheel = (x, y) => (isFine() ? [P(new THREE.TorusGeometry(0.322, 0.017, 8, 36).translate(x, y, 0), DARK), P(new THREE.TorusGeometry(0.300, 0.009, 6, 36).translate(x, y, 0), STEEL), range(16).map((i) => { const a = (i * PI) / 8; return rod([x + 0.018 * Math.cos(a + 1.2), y + 0.018 * Math.sin(a + 1.2), i % 2 ? 0.026 : -0.026], [x + 0.298 * Math.cos(a), y + 0.298 * Math.sin(a), 0], 0.0016, STEEL); }), P(cyl(0.02, 0.02, 0.075, 8, 0, 0, 0).rotateX(PI / 2).translate(x, y, 0), STEEL)] : P(new THREE.TorusGeometry(0.32, 0.022, 4, 14).translate(x, y, 0), DARK));
const bowl = (R, d) => turned([[0, 0], [R * 0.35, 0.004], [R * 0.72, d * 0.42], [R, d], [R * 0.985, d + 0.006], [R * 0.70, d * 0.42 + 0.014], [R * 0.33, 0.020], [0, 0.016]], 32);
const FRAME_LINES = [[[-0.52, 0.34], [-0.2, 0.78]], [[-0.2, 0.78], [0.36, 0.80]], [[-0.12, 0.33], [0.38, 0.72]], [[-0.12, 0.33], [-0.24, 0.92]], [[-0.52, 0.34], [-0.12, 0.33]], [[0.52, 0.34], [0.34, 0.98]]];
// Klimatyzator z pobranego modelu (docs/modele.md); kratka i piasta wentylatora są nasze, bo w modelu były tylko na teksturze.
function klima() {
  const get = (T, q) => { const b = Uint8Array.from(atob(q), (c) => c.charCodeAt(0)); return new T(b.buffer); }, g = new THREE.BufferGeometry(), put = (k, a, f) => g.setAttribute(k, new THREE.BufferAttribute(Float32Array.from(a, f), 3)), X = 0.153, Y = 0.418, Z = -0.396;
  put('position', get(Int16Array, KLIMA.p), (v) => v / 1e4); put('normal', get(Int8Array, KLIMA.n), (v) => v / 127); put('color', get(Uint8Array, KLIMA.c), (v) => (v / 255) ** 2);
  const flat = (o, c) => paint(o.rotateY(Math.PI).translate(X, Y, Z), c); return [g, ...[0.095, 0.155].map((r) => flat(new THREE.RingGeometry(r, r + 0.008, 14, 1), 0.3)), ...[0, 1, 2, 3].map((i) => flat(new THREE.PlaneGeometry(0.4, 0.007).rotateZ((i * Math.PI) / 4), 0.3)), flat(new THREE.CircleGeometry(0.034, 8), 0.5)];
}
const BUILD = {
  cloth: (k) => M([-0.62, 0.62].flatMap((x) => [rod([x, 0, -0.72], [x, 0.98, -0.42], 0.011, STEEL, 4), rod([x, 0, -0.42], [x, 0.98, -0.72], 0.011, STEEL, 4)]), (isFine() ? range(6).map((i) => -0.72 + i * 0.06) : [-0.72, -0.57, -0.42]).map((z) => rod([-0.64, 0.98, z], [0.64, 0.98, z], isFine() ? 0.0035 : 0.006, STEEL, 4)),
    range(5).map((i) => { const w = 0.15 + ((i * 7 + k * 3) % 4) * 0.04, h = 0.42 + ((i * 5 + k) % 4) * 0.12; return P(laundry(w, h, -0.5 + i * 0.25, -0.72 + ((i + k) % 3) * 0.15, i + k), (i + k) % 3 ? LINEN[(i + k * 2) % 3] : mat('plotno', 1)); })),
  bike: () => M(wheel(-0.52, 0.34), wheel(0.52, 0.34), FRAME_LINES.map(([a, b]) => rod([...a, 0], [...b, 0], 0.017, mat('lakier', 1))), isFine()
    ? [P(sweep([[-0.37, 0.945, 0], [-0.27, 0.95, 0], [-0.13, 0.935, 0]], flat(0.035, 0.12, 0.016), { up: [0, 1, 0] }), DARK), P(pipe([[0.27, 0.985, -0.26], [0.35, 1.0, -0.12], [0.35, 1.0, 0.12], [0.27, 0.985, 0.26]], 0.011, 0.05), STEEL), [-1, 1].map((s) => P(pipe([[0.27, 0.985, s * 0.27], [0.325, 0.995, s * 0.165]], 0.016, 0), DARK)), P(new THREE.TorusGeometry(0.088, 0.005, 6, 24).translate(-0.12, 0.33, 0.045), STEEL), [-1, 1].map((s) => [rod([-0.12, 0.33, s * 0.05], [-0.12 + s * 0.12, 0.33 - s * 0.11, s * 0.065], 0.008, STEEL), P(box(0.09, 0.018, 0.06, -0.12 + s * 0.12, 0.33 - s * 0.11, s * 0.10), DARK)])]
    : [P(box(0.24, 0.05, 0.12, -0.25, 0.94, 0), DARK), P(box(0.04, 0.03, 0.5, 0.33, 0.99, 0), DARK)]),
  chair: () => M(P(box(0.44, 0.04, 0.44, -0.55, 0.44, -0.5), mat('plastik', 1)), P(box(0.05, 0.42, 0.42, -0.76, 0.66, -0.5), mat('plastik', 1)), [[-0.74, -0.69], [-0.36, -0.69], [-0.74, -0.31], [-0.36, -0.31]].map(([x, z]) => P(box(0.03, 0.44, 0.03, x, 0.22, z), mat('plastik', 0.9)))),
  table: () => M(P(cyl(0.28, 0.28, 0.03, 12, 0.1, 0.68, -0.5), WHITE), P(cyl(0.02, 0.02, 0.68, 5, 0.1, 0.34, -0.5), STEEL), P(cyl(0.16, 0.18, 0.03, 8, 0.1, 0.015, -0.5), STEEL), isFine() && [P(turned([[0, 0], [0.037, 0], [0.037, 0.095], [0.033, 0.095], [0.032, 0.008], [0, 0.008]], 20).translate(0.02, 0.696, -0.42), F('gres', 0.42, 0.40, 0.36)), P(pipe(arc(-1.35, 1.35, 6, (c, s) => [0.055 + 0.026 * c, 0.744 + 0.026 * s, -0.42]), 0.004, 0, 6), F('gres', 0.42, 0.40, 0.36)), P(turned([[0, 0], [0.05, 0], [0.066, 0.028], [0.062, 0.028], [0.046, 0.006], [0, 0.006]], 20).translate(0.2, 0.696, -0.58), F('gres', 0.09, 0.14, 0.17))]),
  locker: () => M(P(box(0.68, 1.62, 0.4, 0, 0.81, -0.24), F('sklejka', 0.46, 0.44, 0.40)), P(box(0.012, 1.5, 0.01, 0, 0.82, -0.445), F('sklejka', 0.12)), P(box(0.72, 0.05, 0.44, 0, 1.64, -0.24), F('sklejka', 0.36, 0.35, 0.32)), P(box(0.42, 0.3, 0.32, -0.05, 1.82, -0.24), mat('plotno', 1)), isFine() && [[-1, 1].map((s) => [P(box(0.31, 1.5, 0.012, s * 0.165, 0.82, -0.443), F('sklejka', 0.49, 0.47, 0.43)), P(pipe([[s * 0.035, 0.80, -0.448], [s * 0.035, 0.81, -0.472], [s * 0.035, 0.91, -0.472], [s * 0.035, 0.92, -0.448]], 0.005, 0.012, 8), STEEL)]), P(box(0.64, 0.05, 0.36, 0, 0.0, -0.24), F('sklejka', 0.10))]),
  screen: () => (isFine() ? M(range(44).map((i) => P(cyl(0.0085, 0.0085, 0.86, 6, 0, 0, 0).scale(1, 1, 1.2).translate(-0.489 + i * 0.02274, 0.55 + 0.006 * Math.sin(i * 2.7), -1 + 0.002 * Math.sin(i * 5)), mat('wiklina', 0.86 + 0.14 * Math.sin(i * 1.9) ** 2))), P(box(0.98, 0.84, 0.004, 0, 0.55, -1), mat('wiklina', 0.35)), [0.2, 0.55, 0.9].map((y) => P(box(0.99, 0.008, 0.028, 0, y, -1), F('drewno', 0.12, 0.09, 0.05))))
    : M(P(box(1, 0.86, 0.018, 0, 0.55, -1.0), mat('wiklina', 1)), range(6).map((i) => P(box(0.012, 0.86, 0.022, -0.45 + i * 0.18, 0.55, -1.001), F('drewno', 0.12, 0.09, 0.05))))),
  umbrella: () => { const foot = [P(cyl(0.02, 0.02, 2.05, 5, 0, 1.02, -0.55), WHITE), P(cyl(0.2, 0.22, 0.12, 8, 0, 0.06, -0.55), F('lany', 0.3))]; if (!isFine()) return M(foot, P(new THREE.CylinderGeometry(0.04, 0.92, 0.32, 8, 1, true).translate(0, 1.98, -0.55), mat('plotno', 1)), P(new THREE.CylinderGeometry(0.9, 0.04, 0.3, 8, 1, true).scale(1, -1, 1).translate(0, 1.96, -0.55), F('plotno', 0.22, 0.2, 0.18)));
    const top = (dy, k) => range(8).map((i) => plat((u, v) => { const a = ((i + (k > 0 ? u : 1 - u)) * PI) / 4, s = Math.sin(PI * u), r = v * 0.92 * (0.924 + 0.076 * Math.abs(2 * u - 1)) ; return [r * Math.sin(a), 2.14 + dy - 0.26 * v - 0.06 * v * v - 0.018 * v * s, -0.55 + r * Math.cos(a)]; }, 6, 4, false)), flip = (g) => { const { position: p, normal: n } = g.attributes; const up = n.getY(0) > 0; return { g, up }; };
    const face = (list, want, c) => list.map((g) => { const { up } = flip(g); if (up !== want) { const { position: p, normal: n } = g.attributes; for (let t = 0; t < p.count; t += 3) for (const q of [p, n]) for (let k = 0; k < 3; k++) { const a = q.array[(t + 1) * 3 + k]; q.array[(t + 1) * 3 + k] = q.array[(t + 2) * 3 + k]; q.array[(t + 2) * 3 + k] = a; } for (let k = 0; k < n.array.length; k++) n.array[k] *= -1; } return P(g, c); });
    return M(foot, face(top(0, 1), true, mat('plotno', 1)), face(top(-0.004, 1), false, mat('plotno', 0.55)), range(8).map((i) => { const a = (i * PI) / 4, at = (r, y) => [r * Math.sin(a), y, -0.55 + r * Math.cos(a)]; return [rod(at(0.02, 2.12), at(0.9, 1.815), 0.004, STEEL), rod(at(0.03, 1.72), at(0.46, 1.965), 0.0035, STEEL)]; }), P(turned([[0, 2.13], [0.02, 2.13], [0.022, 2.17], [0.012, 2.19], [0, 2.2]], 12).translate(0, 0, -0.55), WHITE)); },
  dish: () => M(P((isFine() ? bowl(0.36, 0.1).translate(0, -0.05, 0) : new THREE.CylinderGeometry(0.36, 0.14, 0.1, 14)).rotateX(-1.2).translate(0, 1.28, -1.12), F('lakier', 0.56, 0.56, 0.54)), rod([0, 1.0, -1.02], [0, 1.28, -1.08], 0.02, STEEL), rod([0, 1.14, -1.12], [0, 1.22, -1.52], 0.01, STEEL, 4), isFine() && [P(cyl(0.022, 0.03, 0.09, 12, 0, 0, 0).rotateX(PI / 2 - 0.35).translate(0, 1.25, -1.50), F('plastik', 0.40, 0.40, 0.38)), [-1, 1].map((s) => rod([s * 0.3, 1.28, -1.17], [0, 1.235, -1.5], 0.005, STEEL))]),
  ac: () => M(klima().map((g) => made('plastik', g)), [-0.32, 0.32].map((x) => P(box(0.04, 0.04, 0.4, x, 0.12, -0.2), STEEL)), P(box(0.05, 0.5, 0.04, 0.46, 0.62, -0.02), F('plastik', 0.52))),
  cellar: () => M(P(box(0.86, 0.40, 0.03, 0, 0.27, -0.055), F('lany', 0.30, 0.29, 0.27)), P(box(0.74, 0.29, 0.02, 0, 0.27, -0.068), F('zwykly', 0.022)), range(6).map((i) => { const x = -0.3 + i * 0.12, c = F('zeliwo', 0.11, 0.10, 0.095); return isFine() ? P(pipe([[x, 0.125, -0.082], [x, 0.415, -0.082]], 0.008, 0, 8), c) : P(box(0.016, 0.29, 0.016, x, 0.27, -0.082), c); }), P(box(0.94, 0.04, 0.1, 0, 0.49, -0.085), F('lany', 0.36, 0.35, 0.33)), isFine() && [0.2, 0.34].map((y) => P(box(0.74, 0.022, 0.006, 0, y, -0.082), F('zeliwo', 0.11, 0.10, 0.095)))),
  // rura w kawałkach po 2,4 m, każdy z obejmą i kołnierzem łączenia
  pipe: () => M(P(new THREE.CylinderGeometry(0.055, 0.055, PIECE, isFine() ? 18 : 7, 1, true).translate(0, PIECE / 2, -0.1), mat('ocynk', 1)), P(box(0.15, 0.035, 0.16, 0, 0.94, -0.08), F('ocynk', 0.2)), isFine() && [P(turned([[0.055, 0], [0.063, 0.004], [0.063, 0.07], [0.055, 0.078]], 18).translate(0, 0, -0.1), mat('ocynk', 0.94)), [-1, 1].map((s) => P(cyl(0.008, 0.008, 0.03, 6, 0, 0, 0).rotateZ(PI / 2).translate(s * 0.084, 0.94, -0.1), STEEL))]),
  foot: () => (isFine() ? P(sweep([[0, 0.30, -0.1], [0, 0.20, -0.105], [0, 0.10, -0.30]], round(0.055, 18), { bend: 0.09, up: [1, 0, 0], caps: false }), mat('ocynk', 1)) : P(new THREE.CylinderGeometry(0.055, 0.055, 0.26, 7, 1, true).rotateX(0.95).translate(0, 0.175, -0.205), mat('ocynk', 1))),
  hopper: () => P(isFine() ? turned([[0.056, -0.14], [0.064, -0.12], [0.075, -0.06], [0.125, 0.06], [0.13, 0.12], [0.122, 0.122], [0.115, 0.07], [0, 0.03]], 20).translate(0, 0, -0.12) : new THREE.CylinderGeometry(0.13, 0.06, 0.24, 7).translate(0, 0, -0.12), mat('ocynk', 1)),
};
const PIECE = 2.4, COLORS = ['#8d2f2c', '#2c4f7c', '#b98d3c', '#3f6b4c', '#a45a7a', '#c9c5ba', '#4a4d52', '#7c4a2c'].map((c) => new THREE.Color(c)), REED = ['#8f7a4d', '#6f7d58', '#a39a86', '#5d6a72'].map((c) => new THREE.Color(c)), ZINC = ['#8d9294', '#6f5d4c', '#a9adad'].map((c) => new THREE.Color(c)), PLAIN = new THREE.Color(1, 1, 1);

// Para modeli (prosty i dokładny) budowana raz i wspólna dla całego miasta.
const cache = new Map(); export const para = (key, make) => { if (!cache.has(key)) cache.set(key, [make(), hd(make)]); return cache.get(key); };
// Instancje jednego modelu: list = [{ x, y, z, a, col, sx, sy, sz }]; plik = { nazwa, czesc, uloz } to jeszcze dokładniejszy model .glb (World.sprowadz).
export function sztuki(name, [near, fine], list, { at, hdAt, cast = false, plik = null }) {
  const m = new THREE.InstancedMesh(near, propMaterial, list.length), o = new THREE.Object3D(); m.name = name;
  list.forEach((v, i) => { o.position.set(v.x, v.y, v.z); o.rotation.set(0, -v.a, 0); o.scale.set(v.sx ?? 1, v.sy ?? 1, v.sz ?? 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, v.col ?? PLAIN); });
  m.castShadow = cast; m.receiveShadow = true; m.computeBoundingSphere(); m.userData.lod = { at, near, far: null, hd: fine, hdAt, plik }; return m;
}
// Modele z plików patrzą w +z i mają środek w x i z.
const PLIK = { chair: { nazwa: 'plastic_monobloc_chair_01', uloz: (g) => g.rotateY(PI / 2).translate(-0.55, 0, -0.5) } };

export class Stamp { // dokleja obrócone kopie modeli do jednego bufora (kępy chwastów w podworka.js)
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(g, x, y, z, a, t, sx = 1, sy = 1) {
    const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, c = Math.cos(a), s = Math.sin(a);
    for (let i = 0; i < P.length; i += 3) { const u = P[i] * sx, v = P[i + 2]; this.p.push(x + u * c - v * s, y + P[i + 1] * sy, z + u * s + v * c); this.n.push(N[i] * c - N[i + 2] * s, N[i + 1], N[i] * s + N[i + 2] * c); if (C[i] > 5) this.c.push(t.r, t.g, t.b); else this.c.push(C[i], C[i + 1], C[i + 2]); }
  }
}
const frac = (v) => v - Math.floor(v), pick = (l, r) => l[Math.floor(frac(r) * l.length)];

export function buildStuff(list) {
  if (!list?.length) return []; const near = list.filter((q) => q.on === 'przyziemie').flatMap((q) => closeMeshes(q.list)); list = list.filter((q) => q.on !== 'przyziemie'); if (!list.length) return near;
  const sets = {}, west = list[0].x < 0, push = (on, v) => (sets[on] ??= []).push(v); // na wschodzie rzeczy jest trzy razy więcej, a ich cień mało tam widać
  for (const q of list) {
    const r = q.r ?? 0, k = (n) => frac(r * n), put = (on, col, u = 0, sx = 1) => push(on, { x: q.x + Math.cos(q.a) * u, y: q.y, z: q.z + Math.sin(q.a) * u, a: q.a, col, sx });
    if (q.on === 'ac' || q.on === 'cellar') put(q.on);
    else if (q.on === 'pipe') {
      const col = pick(ZINC, k(7)), h = Math.max(1, q.h), n = Math.max(1, Math.round((h - 0.5) / PIECE)), sy = (h - 0.5) / n / PIECE, at = { x: q.x, z: q.z, a: q.a, col };
      push('foot', { ...at, y: 0 }); push('hopper', { ...at, y: h - 0.2 }); for (let i = 0; i < n; i++) push('pipe', { ...at, y: 0.26 + (i * (h - 0.5)) / n, sy });
    } else { // balkon: żelazne i kamienne kamienic są płytkie, więc dostają tylko drobne rzeczy
      const wide = q.on === 'panel' || q.on === 'glass', w = Math.min(2.5, q.w * 0.9), a = k(13), u = w / 2 - 0.55, seat = (...p) => { put('chair', pick(COLORS, k(31)), ...p); put('table', null, ...p); };
      if (!wide) { if (a < 0.16) put('dish', null, 0.3); else if (a < 0.4) seat(0.2, 0.8); continue; }
      if (w < 1.6) continue;
      if (a < 0.24) put('cloth' + Math.floor(k(17) * 3), pick(COLORS, k(31)), (k(5) - 0.5) * (w - 1.5)); else if (a < 0.40) push('bike', { x: q.x - Math.cos(q.a) * 0.1 + Math.sin(q.a) * 0.32, y: q.y, z: q.z - Math.sin(q.a) * 0.1 - Math.cos(q.a) * 0.32, a: q.a, col: pick(COLORS, k(31)) }); else if (a < 0.66) seat();
      const b = k(29); if (b < 0.2) put('locker', pick(COLORS, k(41)), a < 0.66 ? u : -u); else if (b < 0.30) put('umbrella', pick(COLORS, k(43)), 0.25); else if (b < 0.44) put('dish', null, u);
      if (k(53) < 0.13) put('screen', pick(REED, k(59)), 0, w);
    }
  }
  return near.concat(Object.entries(sets).map(([on, l]) => sztuki(`na ścianach: ${on}`, para('ściana ' + on, on.startsWith('cloth') ? () => BUILD.cloth(+on[5]) : BUILD[on]), l, { at: 110, hdAt: on === 'pipe' ? 22 : 28, cast: west && /pipe|ac|umbrella|screen|locker/.test(on), plik: PLIK[on] })));
}
