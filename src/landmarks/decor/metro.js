// „Motyle” nad zejściami do stacji Rondo ONZ: przekrój litery M, wyższy od strony wejścia, stalowe rury i trójkątne szyby.
import { Carver } from './rzezbiarz.js';
import { Glass } from './szklo.js';
import { GATES } from '../metro.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as THREE from 'three';
import { mat } from '../../world/przedmioty.js';

const PIPE = mat('lakier', 0x54585b), DARK = mat('lakier', 0x1c1e20);
export default function metro({ propMaterial, lampMaterial }) {
  const list = [], glow = [], glass = new Glass();
  for (const g of GATES) {
    const C = new Carver({ x: g.x, z: g.z, angle: (Math.atan2(g.uz, g.ux) * 180) / Math.PI }), N = 4, L = g.L;
    // Przekrój w odległości u: podstawa, grzbiet, dolina, grzbiet, podstawa. Przód wysunięty i wyższy.
    const cut = (t) => { const u = t * L, k = 1 - t, lean = k * k * 1.3; return [[u + 0.2, 1.05, -2.62], [u - lean, 3.5 + 1.35 * k, -2.05], [u + 0.1 * k, 2.75 + 0.45 * k, 0], [u - lean, 3.5 + 1.35 * k, 2.05], [u + 0.2, 1.05, 2.62]]; };
    const W = ([u, y, v]) => { const [x, z] = C.world(u, v); return [x, y, z]; }, bar = (a, b, w) => C.bar(a, b, w, PIPE);
    for (let i = 0; i <= N; i++) {
      const a = cut(i / N); for (let q = 0; q < 4; q++) bar(a[q], a[q + 1], i === 0 ? 0.15 : 0.09);
      if (i === N) break; const b = cut((i + 1) / N);
      for (let q = 0; q < 5; q++) if (q % 4) bar(a[q], b[q], 0.13);
      for (let q = 0; q < 4; q++) { const s = (i + q) % 2; bar(s ? a[q] : a[q + 1], s ? b[q + 1] : b[q], 0.06); if (s) { glass.face(W(a[q]), W(b[q + 1]), W(b[q])); glass.face(W(a[q]), W(a[q + 1]), W(b[q + 1])); } else { glass.face(W(a[q]), W(a[q + 1]), W(b[q])); glass.face(W(a[q + 1]), W(b[q + 1]), W(b[q])); } }
    }
    const e = cut(1); glass.face(...[[L, 1.05, -2.6], e[1], e[2], e[3], [L, 1.05, 2.6]].map(W)); // tył
    C.box(-0.12, 0.12, -0.13, 0.13, 0, 3.2, DARK); C.box(0.35, L - 0.3, -2.45, 2.45, 0, 0.02, mat('granit', 0x6f6d68)); // pylon i posadzka
    for (const v of [-2.36, 2.36]) { C.bar([0.7, 0.95, v], [L - 0.5, 0.95, v], 0.05, mat('stal', 0xb9bcbd)); }
    const lamp = new Carver({ x: g.x, z: g.z, angle: (Math.atan2(g.uz, g.ux) * 180) / Math.PI }); for (const v of [-0.17, 0.17]) lamp.box(-0.06, 0.06, v - 0.03, v + 0.03, 1.5, 2.6, new THREE.Color(3, 2.9, 2.6)); for (let u = 1.5; u < L - 1; u += 2.4) lamp.box(u, u + 1.2, -0.06, 0.06, 2.66, 2.7, new THREE.Color(3, 2.9, 2.6), { bottom: true });
    glow.push(lamp.mb.build()); list.push(C.mb.build());
  }
  const m = new THREE.Mesh(mergeGeometries(list), propMaterial); m.castShadow = m.receiveShadow = true; m.name = 'metro Rondo ONZ'; m.geometry.computeBoundingSphere();
  return [m, new THREE.Mesh(mergeGeometries(glow), lampMaterial), glass.mesh('szkło metra')];
}
