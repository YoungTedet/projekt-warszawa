import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, box, cyl, propMaterial } from './parts.js';
import { KLIMA } from './klimatyzator-dane.js';
import { closeMeshes } from './przyziemie.js';

// Drobiazgi na budynkach w środku kwartału: rzeczy na balkonach, klimatyzatory, rury spustowe, okienka piwnic.
// Jedna siatka na kafel. Listę układa buildings.js (planFacade), a wszystko jest wymyślone i powtarzalne.
// Układ modelu jak w balkonie: x wzdłuż ściany, −z na zewnątrz, y od posadzki. Kolor TINT podmienia stempel.
const TINT = [9, 9, 9], M = (...l) => mergeGeometries(l.flat()), tint = (g) => paint(g, ...TINT);
const tube = (a, b, r, c, n = 5) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length() || 1e-3; return paint(new THREE.CylinderGeometry(r, r, L, n, 1, true).translate(0, L / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(...a), ...c); };
const STEEL = [0.34, 0.35, 0.36], DARK = [0.05, 0.05, 0.055], WOOD = [0.24, 0.14, 0.07], WHITE = [0.60, 0.60, 0.57];
const wheel = (x, y) => paint(new THREE.TorusGeometry(0.32, 0.022, 4, 14).translate(x, y, 0), ...DARK);
// Klimatyzator z pobranego modelu (docs/modele.md); kratka i piasta wentylatora są nasze, bo w modelu były tylko na teksturze.
function klima() {
  const get = (T, q) => { const b = Uint8Array.from(atob(q), (c) => c.charCodeAt(0)); return new T(b.buffer); }, g = new THREE.BufferGeometry(), put = (k, a, f) => g.setAttribute(k, new THREE.BufferAttribute(Float32Array.from(a, f), 3)), X = 0.153, Y = 0.418, Z = -0.396;
  put('position', get(Int16Array, KLIMA.p), (v) => v / 1e4); put('normal', get(Int8Array, KLIMA.n), (v) => v / 127); put('color', get(Uint8Array, KLIMA.c), (v) => (v / 255) ** 2);
  const flat = (o, c) => paint(o.rotateY(Math.PI).translate(X, Y, Z), c); return [g, ...[0.095, 0.155].map((r) => flat(new THREE.RingGeometry(r, r + 0.008, 14, 1), 0.3)), ...[0, 1, 2, 3].map((i) => flat(new THREE.PlaneGeometry(0.4, 0.007).rotateZ((i * Math.PI) / 4), 0.3)), flat(new THREE.CircleGeometry(0.034, 8), 0.5)];
}
const MODEL = {
  cloth: [0, 1, 2, 3].map((k) => M([-0.62, 0.62].flatMap((x) => [tube([x, 0, -0.72], [x, 0.98, -0.42], 0.011, STEEL, 4), tube([x, 0, -0.42], [x, 0.98, -0.72], 0.011, STEEL, 4)]), [-0.72, -0.57, -0.42].map((z) => tube([-0.64, 0.98, z], [0.64, 0.98, z], 0.006, STEEL, 4)),
    Array.from({ length: 5 }, (_, i) => { const w = 0.15 + ((i * 7 + k * 3) % 4) * 0.04, h = 0.42 + ((i * 5 + k) % 4) * 0.12, g = box(w, h, 0.014, -0.5 + i * 0.25, 0.98 - h / 2, -0.72 + ((i + k) % 3) * 0.15); return (i + k) % 3 ? paint(g, ...[[0.62, 0.61, 0.58], [0.12, 0.17, 0.27], [0.45, 0.33, 0.24]][(i + k * 2) % 3]) : tint(g); }))),
  bike: M(wheel(-0.52, 0.34), wheel(0.52, 0.34), ...[[[-0.52, 0.34], [-0.2, 0.78]], [[-0.2, 0.78], [0.36, 0.80]], [[-0.12, 0.33], [0.38, 0.72]], [[-0.12, 0.33], [-0.24, 0.92]], [[-0.52, 0.34], [-0.12, 0.33]], [[0.52, 0.34], [0.34, 0.98]]].map(([a, b]) => tube([...a, 0], [...b, 0], 0.017, TINT)), paint(box(0.24, 0.05, 0.12, -0.25, 0.94, 0), ...DARK), paint(box(0.04, 0.03, 0.5, 0.33, 0.99, 0), ...DARK)),
  seat: M(tint(box(0.44, 0.04, 0.44, -0.55, 0.44, -0.5)), tint(box(0.05, 0.42, 0.42, -0.76, 0.66, -0.5)), [[-0.74, -0.69], [-0.36, -0.69], [-0.74, -0.31], [-0.36, -0.31]].map(([x, z]) => paint(box(0.03, 0.44, 0.03, x, 0.22, z), ...STEEL)), paint(cyl(0.28, 0.28, 0.03, 12, 0.1, 0.68, -0.5), ...WHITE), paint(cyl(0.02, 0.02, 0.68, 5, 0.1, 0.34, -0.5), ...STEEL), paint(cyl(0.16, 0.18, 0.03, 8, 0.1, 0.015, -0.5), ...STEEL)),
  locker: M(paint(box(0.68, 1.62, 0.4, 0, 0.81, -0.24), 0.46, 0.44, 0.40), paint(box(0.012, 1.5, 0.01, 0, 0.82, -0.445), 0.18), paint(box(0.72, 0.05, 0.44, 0, 1.64, -0.24), 0.36, 0.35, 0.32), tint(box(0.42, 0.3, 0.32, -0.05, 1.82, -0.24))),
  screen: M(tint(box(1, 0.86, 0.018, 0, 0.55, -1.0)), Array.from({ length: 6 }, (_, i) => paint(box(0.012, 0.86, 0.022, -0.45 + i * 0.18, 0.55, -1.001), 0.12, 0.09, 0.05))),
  umbrella: M(paint(cyl(0.02, 0.02, 2.05, 5, 0, 1.02, -0.55), ...WHITE), tint(new THREE.CylinderGeometry(0.04, 0.92, 0.32, 8, 1, true).translate(0, 1.98, -0.55)), paint(new THREE.CylinderGeometry(0.9, 0.04, 0.3, 8, 1, true).scale(1, -1, 1).translate(0, 1.96, -0.55), 0.22, 0.2, 0.18), paint(cyl(0.2, 0.22, 0.12, 8, 0, 0.06, -0.55), 0.3)),
  dish: M(paint(new THREE.CylinderGeometry(0.36, 0.14, 0.1, 14).rotateX(-1.2).translate(0, 1.28, -1.12), 0.56, 0.56, 0.54), tube([0, 1.0, -1.02], [0, 1.28, -1.08], 0.02, STEEL), tube([0, 1.14, -1.12], [0, 1.22, -1.52], 0.01, STEEL, 4)),
  ac: M(klima(), [-0.32, 0.32].map((x) => paint(box(0.04, 0.04, 0.4, x, 0.12, -0.2), ...STEEL)), paint(box(0.05, 0.5, 0.04, 0.46, 0.62, -0.02), 0.52)),
  cellar: M(paint(box(0.86, 0.40, 0.03, 0, 0.27, -0.055), 0.30, 0.29, 0.27), paint(box(0.74, 0.29, 0.02, 0, 0.27, -0.068), 0.022), Array.from({ length: 6 }, (_, i) => paint(box(0.016, 0.29, 0.016, -0.3 + i * 0.12, 0.27, -0.082), 0.11, 0.10, 0.095)), paint(box(0.94, 0.04, 0.1, 0, 0.49, -0.085), 0.36, 0.35, 0.33)),
};
const CLOTH = ['#8d2f2c', '#2c4f7c', '#b98d3c', '#3f6b4c', '#a45a7a', '#c9c5ba', '#4a4d52', '#7c4a2c'].map((c) => new THREE.Color(c)), REED = ['#8f7a4d', '#6f7d58', '#a39a86', '#5d6a72'].map((c) => new THREE.Color(c));

export class Stamp { // dokleja obrócone kopie modeli do jednego bufora
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(g, x, y, z, a, t, sx = 1, sy = 1) {
    const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, c = Math.cos(a), s = Math.sin(a);
    for (let i = 0; i < P.length; i += 3) { const u = P[i] * sx, v = P[i + 2]; this.p.push(x + u * c - v * s, y + P[i + 1] * sy, z + u * s + v * c); this.n.push(N[i] * c - N[i + 2] * s, N[i + 1], N[i] * s + N[i + 2] * c); if (C[i] > 5) this.c.push(t.r, t.g, t.b); else this.c.push(C[i], C[i + 1], C[i + 2]); }
  }
}
const frac = (v) => v - Math.floor(v), pick = (l, r) => l[Math.floor(frac(r) * l.length)];
const PIPE = M(paint(new THREE.CylinderGeometry(0.055, 0.055, 1, 7, 1, true).translate(0, 0.5, -0.1), ...TINT)), CLAMP = paint(box(0.15, 0.035, 0.16, 0, 0, -0.08), 0.2), FOOT = tint(new THREE.CylinderGeometry(0.055, 0.055, 0.26, 7, 1, true).rotateX(-0.95).translate(0, 0.16, -0.2)), HOPPER = tint(new THREE.CylinderGeometry(0.13, 0.06, 0.24, 7).translate(0, 0, -0.12)), ZINC = ['#8d9294', '#6f5d4c', '#a9adad'].map((c) => new THREE.Color(c));

export function buildStuff(list) {
  if (!list?.length) return []; const near = list.filter((q) => q.on === 'przyziemie').flatMap((q) => closeMeshes(q.list)); list = list.filter((q) => q.on !== 'przyziemie'); if (!list.length) return near;
  const st = new Stamp();
  for (const q of list) {
    const r = q.r ?? 0, k = (n) => frac(r * n), side = (u) => [q.x + Math.cos(q.a) * u, q.z + Math.sin(q.a) * u];
    const put = (g, t, u = 0, sx = 1) => { const [x, z] = side(u); st.add(g, x, q.y, z, q.a, t, sx); };
    if (q.on === 'ac') put(MODEL.ac);
    else if (q.on === 'cellar') put(MODEL.cellar);
    else if (q.on === 'pipe') {
      const t = pick(ZINC, k(7)), h = Math.max(1, q.h); st.add(PIPE, q.x, 0.26, q.z, q.a, t, 1, h - 0.5); st.add(FOOT, q.x, 0, q.z, q.a, t); st.add(HOPPER, q.x, h - 0.2, q.z, q.a, t);
      for (let y = 1.2; y < h - 0.6; y += 2.4) st.add(CLAMP, q.x, y, q.z, q.a, t);
    } else { // balkon: żelazne i kamienne kamienic są płytkie, więc dostają tylko drobne rzeczy
      const wide = q.on === 'panel' || q.on === 'glass', w = Math.min(2.5, q.w * 0.9), a = k(13), u = w / 2 - 0.55;
      if (!wide) { if (a < 0.16) put(MODEL.dish, null, 0.3); else if (a < 0.4) put(MODEL.seat, pick(CLOTH, k(31)), 0.2, 0.8); continue; }
      if (w < 1.6) continue;
      if (a < 0.24) put(pick(MODEL.cloth, k(17)), pick(CLOTH, k(31)), (k(5) - 0.5) * (w - 1.5)); else if (a < 0.40) { const [x, z] = side(-0.1); st.add(MODEL.bike, x + Math.sin(q.a) * 0.32, q.y, z - Math.cos(q.a) * 0.32, q.a, pick(CLOTH, k(31))); } else if (a < 0.66) put(MODEL.seat, pick(CLOTH, k(31)));
      const b = k(29); if (b < 0.2) put(MODEL.locker, pick(CLOTH, k(41)), a < 0.66 ? u : -u); else if (b < 0.30) put(MODEL.umbrella, pick(CLOTH, k(43)), 0.25); else if (b < 0.44) put(MODEL.dish, null, u);
      if (k(53) < 0.13) put(MODEL.screen, pick(REED, k(59)), 0, w);
    }
  }
  if (!st.p.length) return near;
  const g = new THREE.BufferGeometry(); for (const [k, d] of [['position', st.p], ['normal', st.n], ['color', st.c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, 3)); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, propMaterial); m.name = 'drobiazgi'; m.receiveShadow = true; m.castShadow = list[0].x < 0; /* na wschodzie jest ich trzy razy więcej, a cień rur i klimatyzatorów mało tam widać */ m.boundingSphere = g.boundingSphere; m.userData.lod = { at: 110, near: g, far: null };
  return [m, ...near];
}
