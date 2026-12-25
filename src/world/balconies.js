import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, box, cyl, propMaterial, hd, turned, pipe } from './parts.js';
import { mat } from './przedmioty.js';

// Balkon: szerokość 1 m wzdłuż x (skalowana), wysięg w stronę −z. Odmiany według epoki; do tego rośliny i anteny na dachach.
const D = 1.0, IRON = mat('zeliwo', 0.055, 0.055, 0.06), STONE = mat('kamien', 0.56, 0.52, 0.44);
const slab = (d = D, h = 0.14) => paint(box(1, h, d, 0, -0.02, -d / 2), ...mat('lany', 0.55, 0.53, 0.50)), iron = (...b) => paint(box(...b), ...IRON), stone = (...b) => paint(box(...b), ...STONE);
const M = (...l) => mergeGeometries(l.flat(4));
const handrail = (d, c = IRON) => [paint(box(1, 0.045, 0.045, 0, 1.02, -d + 0.03), ...c), ...[-0.49, 0.49].map((x) => paint(box(0.018, 0.045, d, x, 1.02, -d / 2), ...c))];
const bracket = (x) => { const g = new THREE.BufferGeometry(), p = [[0, -0.08, 0], [0, -0.55, 0], [0, -0.08, -0.7]], q = (a) => p[a], tri = []; for (const [s, o] of [[-0.05, [0, 1, 2]], [0.05, [0, 2, 1]]]) for (const i of o) tri.push(q(i)[0] + s + x, q(i)[1], q(i)[2]); const a = [-0.05 + x, -0.55, 0], b = [0.05 + x, -0.55, 0], c = [0.05 + x, -0.08, -0.7], d = [-0.05 + x, -0.08, -0.7]; tri.push(...a, ...c, ...b, ...a, ...d, ...c); g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((tri.length / 3) * 2), 2)); return paint(g, ...mat('kamien', 0.5, 0.47, 0.42)); };
const GEO = {
  // kuta balustrada na kamiennych wspornikach, pręty wybrzuszone u dołu
  bars: M(slab(0.85, 0.16), handrail(0.85), iron(1, 0.03, 0.03, 0, 0.12, -0.82), iron(1, 0.02, 0.02, 0, 0.86, -0.83), [-0.32, 0.32].map(bracket), Array.from({ length: 13 }, (_, i) => iron(0.009, 0.95, 0.018, -0.48 + i * 0.08, 0.52, i % 2 ? -0.84 : -0.82)), [-0.49, 0.49].flatMap((x) => [0.17, 0.34, 0.51, 0.68].map((z) => iron(0.008, 0.95, 0.018, x, 0.52, -z)))),
  // kamienne tralki MDM
  stone: M(slab(0.95, 0.24), stone(1.03, 0.13, 0.2, 0, 0.98, -0.86), stone(1.03, 0.12, 0.2, 0, 0.14, -0.86), [-0.49, 0.49].map((x) => stone(0.045, 0.95, 0.95, x, 0.52, -0.48)), Array.from({ length: 7 }, (_, i) => stone(0.045, 0.76, 0.11, -0.39 + i * 0.13, 0.56, -0.86)), [-0.36, 0.36].map(bracket)),
  // pełna płyta lat 60.
  panel: M(slab(), handrail(D, mat('lakier', 0.2, 0.2, 0.21)), paint(box(0.98, 0.78, 0.03, 0, 0.52, -D + 0.03), ...mat('lakier', 1)), [-0.485, 0.485].map((x) => paint(box(0.012, 0.78, D - 0.06, x, 0.52, -D / 2), ...mat('lakier', 1)))),
  // szklana balustrada nowych domów
  glass: M(slab(1.2, 0.2), handrail(1.2, mat('stal', 0.35, 0.36, 0.37)), paint(box(0.98, 0.92, 0.02, 0, 0.53, -1.17), 0.30, 0.38, 0.40), [-0.485, 0.485].map((x) => paint(box(0.01, 0.92, 1.14, x, 0.53, -0.6), 0.30, 0.38, 0.40))),
  // skrzynka z roślinami na balustradzie; kwiaty osobno, bo barwi je instancja
  plants: M(paint(box(0.62, 0.17, 0.2, 0, 0.88, -0.98), ...mat('plastik', 0.20, 0.09, 0.05)), Array.from({ length: 9 }, (_, i) => { const x = -0.27 + i * 0.068, h = 0.12 + ((i * 37) % 11) / 60; return paint(new THREE.OctahedronGeometry(0.075, 0).scale(0.8, 1 + h * 3, 1.3).translate(x, 0.99 + h * 0.4, -0.98 - ((i * 13) % 5) / 60), 0.05, 0.13, 0.03); }), [-0.2, 0.05, 0.24].map((x) => paint(box(0.05, 0.22, 0.05, x, 0.78, -1.1), 0.05, 0.12, 0.03))),
  flowers: M(Array.from({ length: 11 }, (_, i) => paint(new THREE.OctahedronGeometry(0.036, 0).translate(-0.28 + i * 0.056, 1.05 + ((i * 29) % 7) / 55, -1.03 - ((i * 17) % 5) / 40), 1))),
  // duża donica z krzewem na płycie
  shrub: M(paint(cyl(0.15, 0.11, 0.3, 8, 0.3, 0.2, -0.55), ...mat('plastik', 0.24, 0.11, 0.07)), [[0.3, 0.62, -0.55, 0.24], [0.24, 0.85, -0.5, 0.18], [0.37, 0.92, -0.6, 0.15]].map(([x, y, z, r]) => paint(new THREE.IcosahedronGeometry(r, 0).scale(0.75, 1.3, 1).translate(x, y, z), 0.045, 0.11, 0.03))),
  // antena telewizyjna na maszcie i czasza satelitarna
  mast: M(paint(cyl(0.025, 0.03, 3.4, 5, 0, 1.7, 0), ...mat('ocynk', 0.30, 0.31, 0.32)), paint(box(1.5, 0.03, 0.03, 0, 3.2, 0), ...mat('ocynk', 0.4, 0.41, 0.42)), Array.from({ length: 7 }, (_, i) => paint(box(0.018, 0.018, 0.75 - i * 0.06, -0.7 + i * 0.22, 3.2, 0), ...mat('ocynk', 0.4, 0.41, 0.42))), paint(box(0.03, 0.03, 0.9, 0, 2.65, 0), ...mat('ocynk', 0.4, 0.41, 0.42)), [-0.4, -0.13, 0.13, 0.4].map((z) => paint(box(0.018, 0.4, 0.018, 0, 2.65, z), ...mat('ocynk', 0.4, 0.41, 0.42)))),
  dish: M(paint(cyl(0.025, 0.025, 0.9, 5, 0, 0.45, 0), ...mat('ocynk', 0.30, 0.31, 0.32)), paint(new THREE.CylinderGeometry(0.42, 0.12, 0.13, 12).rotateX(-1.1).translate(0, 1, -0.12), ...mat('lakier', 0.62, 0.62, 0.60)), paint(new THREE.BoxGeometry(0.02, 0.02, 0.5).rotateX(0.35).translate(0, 0.98, -0.38), 0.25)),
};
// Z bliska: antena z rurek, z dipolem, puszką, obejmami i kablem; czasza wklęsła, z konwerterem na wysięgniku. Zarys jak w prostych modelach.
const ZN = mat('ocynk', 0.40, 0.41, 0.42), BLK = mat('guma', 0.03), DISH = mat('lakier', 0.62, 0.62, 0.60), bar = (a, b, r, c = ZN) => paint(pipe([a, b], r), ...c);
const HD = {
  mast: hd(() => M(paint(cyl(0.025, 0.03, 3.4, 5, 0, 1.7, 0), ...mat('ocynk', 0.30, 0.31, 0.32)), bar([-0.75, 3.2, 0], [0.75, 3.2, 0], 0.013), Array.from({ length: 7 }, (_, i) => { const x = -0.7 + i * 0.22, h = 0.375 - i * 0.03; return [bar([x, 3.212, -h], [x, 3.212, h], 0.007), paint(box(0.035, 0.03, 0.045, x, 3.206, 0), ...BLK)]; }),
    paint(pipe([[-0.59, 3.20, -0.03], [-0.59, 3.20, -0.34], [-0.59, 3.25, -0.34], [-0.59, 3.25, 0.34], [-0.59, 3.20, 0.34], [-0.59, 3.20, 0.03]], 0.007, 0.024), ...ZN), paint(box(0.07, 0.05, 0.07, -0.59, 3.185, 0), ...BLK), bar([0, 2.65, -0.45], [0, 2.65, 0.45], 0.012), [-0.4, -0.13, 0.13, 0.4].map((z) => bar([0.012, 2.45, z], [0.012, 2.85, z], 0.007)),
    [2.65, 3.2].map((y) => [paint(box(0.075, 0.075, 0.012, 0, y, 0.032), ...ZN), paint(box(0.075, 0.075, 0.012, 0, y, -0.032), ...ZN)]), paint(pipe([[-0.59, 3.17, 0], [-0.3, 3.12, 0.02], [-0.04, 3.05, 0.03], [-0.036, 1.5, 0.02], [-0.04, 0.03, 0.02]], 0.005, 0.05), ...BLK),
    paint(turned([[0.13, 0], [0.128, 0.012], [0.05, 0.02], [0.038, 0.12], [0.032, 0.13]], 20), ...ZN))),
  dish: hd(() => { const lay = (g) => g.rotateX(-1.1).translate(0, 1, -0.12); return M(paint(cyl(0.025, 0.025, 0.9, 5, 0, 0.45, 0), ...mat('ocynk', 0.30, 0.31, 0.32)), paint(lay(turned([[0, -0.065], [0.13, -0.058], [0.28, -0.012], [0.40, 0.052], [0.42, 0.058], [0.424, 0.066], [0.415, 0.07], [0.40, 0.062], [0.28, 0.0], [0.13, -0.044], [0, -0.052]], 40)), ...DISH),
    paint(box(0.1, 0.14, 0.09, 0, 0.90, 0.045), ...ZN), paint(turned([[0.12, 0], [0.118, 0.012], [0.04, 0.02], [0.034, 0.09], [0.026, 0.1]], 20), ...ZN), paint(pipe([[0, 0.60, -0.08], [0, 0.72, -0.40], [0, 0.98, -0.62]], 0.011, 0.08), ...ZN), paint(cyl(0.03, 0.022, 0.1, 14, 0, 0, 0).rotateX(-1.0).translate(0, 1.02, -0.60), ...BLK), paint(box(0.04, 0.09, 0.05, 0, 1.0, -0.655), ...DISH), paint(pipe([[0.012, 0.96, -0.64], [0.014, 0.70, -0.40], [0.014, 0.58, -0.08], [0.03, 0.4, 0.02], [0.03, 0.03, 0.02]], 0.004, 0.05), ...BLK)); }),
};
export const DACH = { mast: [GEO.mast, HD.mast], dish: [GEO.dish, HD.dish] }; // do podglądu i testów
const RANGE = { bars: 420, stone: 460, panel: 460, glass: 420, plants: 130, flowers: 90, shrub: 150, mast: 330, dish: 260 };
const TINT = ['#c9c2b4', '#a8b4ae', '#b58d6b', '#8f9aa6', '#d6d2c8', '#a3a08f'].map((c) => new THREE.Color(c)), WHITE = new THREE.Color(1, 1, 1);
const BLOOM = ['#d23a3a', '#e8607f', '#f0ece4', '#c43bb0', '#f0a83c', '#7d5bd0'].map((c) => new THREE.Color(c));

export function buildBalconies(list) {
  const o = new THREE.Object3D(), out = [], groups = {};
  for (const b of list) {
    (groups[b.kind] ??= []).push(b);
    if (b.plants > 0.70) { const p = { ...b, w: Math.min(1.15, b.w * 0.6), deep: b.kind === 'bars' ? 0.86 : b.kind === 'glass' ? 1.2 : 1, bloom: Math.floor(b.plants * 997) }; (groups.plants ??= []).push(p); (groups.flowers ??= []).push(p); } else if (b.plants > 0.52 && b.plants < 0.60) (groups.shrub ??= []).push(b);
  }
  for (const [kind, l] of Object.entries(groups)) {
    const g = GEO[kind], m = new THREE.InstancedMesh(g, propMaterial, l.length);
    l.forEach((b, i) => { o.position.set(b.x, b.y, b.z); o.rotation.set(0, -b.a, 0); if (kind === 'mast' || kind === 'shrub') o.scale.setScalar(b.w && kind === 'mast' ? b.w : 1); else o.scale.set(b.w, 1, b.deep ?? 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, kind === 'panel' ? (b.col !== undefined ? new THREE.Color(b.col) : TINT[b.tint % TINT.length]) : kind === 'flowers' ? BLOOM[b.bloom % BLOOM.length] : WHITE); });
    m.castShadow = !/plants|flowers|shrub/.test(kind); m.receiveShadow = true; m.computeBoundingSphere(); m.userData.lod = { at: RANGE[kind], near: g, far: null, ...(HD[kind] && { hd: HD[kind], hdAt: 40 }) }; out.push(m);
  }
  return out;
}
