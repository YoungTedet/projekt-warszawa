// Siatki wyposażenia placu (dane i kolizje: ../plac-meble.js): fotele i leżaki jako instancje, reszta w jednej siatce. Znikają z daleka.
import * as THREE from 'three';
import { MEBLE } from '../plac-meble.js';
import { Carver } from './rzezbiarz.js';

const PIPE = 0x3e4749, WOOD = [0x7d4a30, 0x885438, 0x70412a], ROPE = 0xc2a878, GRANITE = 0xb9b7b0;

// Fotel: rurowa rama ze skośnymi nogami i podłokietnikami, siedzisko i oparcie z listew. Przód w stronę +u.
function chair() {
  const c = new Carver();
  for (const s of [-0.31, 0.31]) {
    const P = [[0.36, 0.02, s * 1.12], [0.27, 0.62, s], [-0.12, 0.66, s], [-0.3, 0.83, s * 0.9], [-0.18, 0.44, s * 0.92], [-0.36, 0.02, s * 1.12]];
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]]) c.bar(P[a], P[b], 0.036, PIPE); c.bar([0.31, 0.38, s], [-0.2, 0.36, s * 0.95], 0.03, PIPE);
    for (const q of [P[0], P[5]]) c.box(q[0] - 0.05, q[0] + 0.05, q[2] - 0.04, q[2] + 0.04, 0, 0.02, PIPE);
  }
  for (let i = 0; i < 6; i++) { const x = 0.3 - i * 0.088, y = 0.405 - i * 0.008; c.box(x - 0.038, x + 0.038, -0.28, 0.28, y, y + 0.028, WOOD[i % 3], { bottom: true }); }
  for (let i = 0; i < 8; i++) { const v = -0.255 + i * 0.073, C = WOOD[(i + 1) % 3], a = [-0.2, 0.47], b = [-0.32, 0.86], w = 0.031; for (const [o, k] of [[0.014, 1], [-0.014, -1]]) c.face([[a[0] + o, a[1], v - w], [a[0] + o, a[1], v + w], [b[0] + o, b[1], v + w], [b[0] + o, b[1], v - w]], C, [k, 0.2 * k, 0]); c.box(b[0] - 0.014, b[0] + 0.014, v - w, v + w, b[1] - 0.005, b[1] + 0.005, C); }
  return c.mb.build();
}
// Leżak: krzyżak z drewna i płótno w pasy (barwę mnoży kolor instancji).
function deckchair() {
  const c = new Carver(), W = 0xc79f6a, S = [[-0.42, 0.98], [-0.3, 0.72], [-0.14, 0.46], [0.04, 0.3], [0.24, 0.27], [0.46, 0.36]];
  for (const s of [-0.29, 0.29]) { c.bar([-0.46, 1.04, s], [0.5, 0.02, s], 0.04, W); c.bar([0.52, 0.4, s * 0.9], [-0.42, 0.02, s * 0.9], 0.04, W); c.bar([-0.22, 0.62, s * 1.08], [-0.55, 0.05, s * 1.08], 0.03, W); }
  c.bar([-0.45, 1.02, -0.3], [-0.45, 1.02, 0.3], 0.035, W); c.bar([0.5, 0.39, -0.28], [0.5, 0.39, 0.28], 0.035, W); c.bar([-0.55, 0.05, -0.3], [-0.55, 0.05, 0.3], 0.03, W); c.bar([0.48, 0.03, -0.3], [0.48, 0.03, 0.3], 0.03, W);
  for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < 5; j++) { const v0 = -0.23 + j * 0.092, q = [[S[i][0], S[i][1], v0], [S[i][0], S[i][1], v0 + 0.092], [S[i + 1][0], S[i + 1][1], v0 + 0.092], [S[i + 1][0], S[i + 1][1], v0]], C = j % 2 ? 0xffffff : 0xf2f2ee; c.face(q, C, [0.3, 1, 0]); c.face(q.map((p) => [p[0], p[1] - 0.006, p[2]]), C, [-0.3, -1, 0]); }
  return c.mb.build();
}

const instanced = (g, mat, list, name, at) => {
  const m = new THREE.InstancedMesh(g, mat, list.length), o = new THREE.Object3D(); list.forEach(([x, z, a], i) => { o.position.set(x, 0, z); o.rotation.set(0, -a, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.name = name; m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); m.userData.lod = { at, near: g, far: null }; return m;
};

// Litery z prostych pociągnięć w polu 0…1 × 0…1, szeryfowe zakończenia dodaje strokes().
const GLYPH = { W: [0.95, [[0, 1, 0.24, 0], [0.24, 0, 0.47, 0.92], [0.47, 0.92, 0.71, 0], [0.71, 0, 0.95, 1]]], A: [0.8, [[0, 0, 0.4, 1], [0.4, 1, 0.8, 0], [0.17, 0.36, 0.63, 0.36]]], R: [0.62, [[0, 0, 0, 1], [0, 1, 0.38, 1], [0.38, 1, 0.55, 0.86], [0.55, 0.86, 0.55, 0.64], [0.55, 0.64, 0.38, 0.5], [0.38, 0.5, 0, 0.5], [0.3, 0.5, 0.62, 0]]], S: [0.55, [[0.53, 0.86, 0.38, 1], [0.38, 1, 0.16, 1], [0.16, 1, 0.02, 0.86], [0.02, 0.86, 0.04, 0.66], [0.04, 0.66, 0.5, 0.4], [0.5, 0.4, 0.54, 0.18], [0.54, 0.18, 0.4, 0], [0.4, 0, 0.14, 0], [0.14, 0, 0, 0.15]]], Z: [0.62, [[0.02, 1, 0.6, 1], [0.6, 1, 0, 0], [0, 0, 0.62, 0]]] };

export default function placMeble({ propMaterial }) {
  const out = [], c = new Carver(), { chairs, deck, taps, pillars, ropes, letters } = MEBLE;
  if (chairs.length) out.push(instanced(chair(), propMaterial, chairs, 'fotele placu', 90));
  if (deck.length) { const m = instanced(deckchair(), propMaterial, deck, 'leżaki', 110), T = [0x4fae6a, 0xf0efe9, 0x5b93c9].map((k) => new THREE.Color(k)); deck.forEach((d, i) => m.setColorAt(i, T[d[3]])); out.push(m); }
  for (const [x, z] of taps) { // poidełko: zielona karbowana misa na stalowej nodze
    c.lathe(x, z, [[0.24, 0], [0.24, 0.05], [0.12, 0.07], [0.085, 0.1], [0.085, 0.66]], 16, 0xa9adae); c.lathe(x, z, [[0.1, 0.62], [0.17, 0.65], [0.2, 0.7], [0.2, 0.92], [0.17, 0.95], [0.155, 0.95], [0.12, 0.9], [0, 0.89]], 24, 0x4f8378);
    for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.2832; c.bar([x + Math.cos(a) * 0.202, 0.7, z + Math.sin(a) * 0.202], [x + Math.cos(a) * 0.202, 0.92, z + Math.sin(a) * 0.202], 0.024, 0x5d9388); }
    c.bar([x + 0.1, 0.9, z], [x + 0.09, 1.0, z], 0.035, 0xc4c8c9); c.bar([x + 0.09, 1.0, z], [x + 0.03, 1.02, z], 0.03, 0xc4c8c9);
  }
  for (const [x, z, a] of pillars) { // granitowy słup z czterech bloków i metalowe tabliczki z planem
    const C = new Carver({ x, z, angle: a }), hs = [0.02, 0.78, 1.56, 2.34, 3.1]; C.mb = c.mb; C.box(-0.2, 0.2, -0.2, 0.2, 0, 3.05, 0x8f8d87);
    for (let i = 0; i < 4; i++) { C.box(-0.27, 0.27, -0.27, 0.27, hs[i] + 0.04, hs[i + 1] - 0.03, i % 2 ? GRANITE : 0xc3c1ba, { bottom: true }); }
    for (const s of [-1, 1]) { C.box(-0.22, 0.22, s * 0.27, s * 0.282, 1.0 + 0.62, 2.26, 0x77797b); C.box(-0.18, 0.06, s * 0.282, s * 0.286, 1.86, 2.2, 0xc9cbd6); C.box(-0.12, -0.09, s * 0.286, s * 0.288, 1.88, 2.18, 0x86889a); C.box(-0.17, 0.05, s * 0.286, s * 0.288, 2.0, 2.03, 0x86889a); for (let k = 0; k < 5; k++) C.box(-0.18, 0.18 - (k % 3) * 0.05, s * 0.282, s * 0.286, 1.68 + k * 0.032, 1.69 + k * 0.032, 0xd4d5d6); }
  }
  for (const pts of ropes) pts.forEach(([x, z], i) => { // cienkie słupki i lina ze zwisem
    c.bar([x, 0, z], [x, 0.56, z], 0.035, 0x55595b); const q = pts[(i + 1) % pts.length], L = Math.hypot(q[0] - x, q[1] - z); if (L > 4.5 || L < 0.3) return;
    const P = (t) => [x + (q[0] - x) * t, 0.53 - 0.32 * t * (1 - t), z + (q[1] - z) * t]; for (let k = 0; k < 4; k++) c.bar(P(k / 4), P((k + 1) / 4), 0.024, ROPE);
  });
  if (letters) { // czerwony napis „WARSZAWA” na trzech stojakach
    const C = new Carver({ x: letters.x, z: letters.z, angle: letters.a }), H = 1.15, RED = 0xc11f24, DARK = 0x33383a, text = 'WARSZAWA', gap = 0.16, wide = [...text].reduce((s, ch) => s + GLYPH[ch][0] * H + gap, -gap); C.mb = c.mb;
    let u = wide / 2; // czytany od strony Marszałkowskiej (−v), więc biegnie w stronę −u
    for (const ch of text) { const [w, st] = GLYPH[ch], f = (a, b, d) => [u - a * H, 1.25 + b * H, d]; for (const [a, b, p, q] of st) { const thick = Math.abs(p - a) < 0.02 || p > a === q < b ? 0.15 : 0.1; for (const d of [-0.05, 0.05]) C.bar(f(a, b, d), f(p, q, d), thick, RED); } if (ch !== 'S' && ch !== 'Z') for (const [a, b] of st.flatMap((s) => [[s[0], s[1]], [s[2], s[3]]]).filter(([, b]) => b === 0 || (b === 1 && ch === 'W'))) C.bar(f(a - 0.1, b, 0), f(a + 0.1, b, 0), 0.075, RED); u -= w * H + gap; }
    for (const s of [-3.4, 0, 3.4]) { C.bar([s, 0.03, 0.12], [s, 2.35, 0.12], 0.09, DARK); C.bar([s, 0.04, -0.6], [s, 0.04, 0.7], 0.09, DARK); C.bar([s, 0.05, -0.5], [s, 0.8, 0.12], 0.06, DARK); C.bar([s, 0.05, 0.62], [s, 0.8, 0.12], 0.06, DARK); } C.bar([-wide / 2, 1.3, 0.12], [wide / 2, 1.3, 0.12], 0.06, DARK); C.bar([-wide / 2, 2.25, 0.12], [wide / 2, 2.25, 0.12], 0.06, DARK);
  }
  if (c.mb.count) { const m = c.mesh(propMaterial); m.name = 'wyposażenie placu'; m.boundingSphere = m.geometry.boundingSphere; m.userData.lod = { at: 60, near: m.geometry, far: null }; out.push(m); }
  return out;
}
