// „Sobowtórka” (VALIE EXPORT, 2010): podwójne nożyczki krawieckie z brązu na jasnym cokole przed muzeum. Miejsce, wymiary i kolizje: NOZYCZKI w ../pomniki.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOZYCZKI as N } from '../pomniki.js';
import { made } from '../../world/przedmioty.js';

const PROFIL = [ // jedno ostrze z ramieniem: [wysokość, w bok od osi pary, w bok od osi rzeźby, pół szerokości, pół grubości, 0 = płaskie ostrze z granią … 1 = okrągły pręt]
  [0, -0.61, 0.59, 0.012, 0.012, 0], [0.4, -0.555, 0.535, 0.085, 0.034, 0], [0.8, -0.49, 0.475, 0.135, 0.048, 0], [1.3, -0.385, 0.395, 0.17, 0.058, 0], [1.9, -0.245, 0.295, 0.172, 0.066, 0], [2.4, -0.105, 0.21, 0.15, 0.072, 0.1], [2.75, -0.005, 0.16, 0.125, 0.08, 0.35],
  [3.0, 0.075, 0.165, 0.1, 0.08, 0.7], [3.3, 0.175, 0.245, 0.078, 0.074, 1], [3.65, 0.265, 0.365, 0.063, 0.062, 1], [3.95, 0.318, 0.47, 0.054, 0.054, 1], [4.2, 0.345, 0.54, 0.045, 0.045, 1]];
const UCHO = { p: 0.6, y: 4.215, a: 0.255, b: 0.345, r: 0.052, skos: -0.16 }; // ucho: środek, półosie, grubość pręta, pochylenie na zewnątrz
const plynnie = (x) => { let i = 1; while (i < PROFIL.length - 1 && PROFIL[i][0] < x) i++; const A = PROFIL[Math.max(0, i - 2)], B = PROFIL[i - 1], C = PROFIL[i], D = PROFIL[Math.min(PROFIL.length - 1, i + 1)], h = C[0] - B[0], t = (x - B[0]) / h, m = (P, Q, k) => ((Q[k] - P[k]) / (Q[0] - P[0])) * h; return B.map((b, k) => { const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b + (t3 - 2 * t2 + t) * m(A, C, k) + (3 * t2 - 2 * t3) * C[k] + (t3 - t2) * m(B, D, k); }); };

// Przekroje wzdłuż drogi: [środek, oś szerokości, oś grubości, pół szerokości, pół grubości, okrągłość]. Cztery boki mają osobne wierzchołki na złączach,
// a ich normalne łączą się tym bardziej, im pręt jest okrąglejszy: ostrze ma ostre krawędzie i grań, a ramię jest gładkie.
function rura(przekroje, K, zamknieta) {
  const pos = [], idx = [], n = przekroje.length, B = K / 4, M = K + 4;
  for (const [c, W, T, w, t, o] of przekroje) for (let j = 0; j < 4; j++) for (let k = 0; k <= B; k++) { const f = ((j * B + k) / K) * Math.PI * 2, x = Math.cos(f), s = Math.sin(f), g = Math.sign(Math.round(s * 1e6)) * (1 - Math.abs(x)), y = g + (s - g) * o; pos.push(...[0, 1, 2].map((i) => c[i] + W[i] * x * w + T[i] * y * t)); }
  for (let i = 0; i < (zamknieta ? n : n - 1); i++) for (let j = 0; j < 4; j++) for (let k = 0; k < B; k++) { const a = i * M + j * (B + 1) + k, c = ((i + 1) % n) * M + j * (B + 1) + k; idx.push(a, c, a + 1, a + 1, c, c + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const N1 = new THREE.Vector3(), N2 = new THREE.Vector3(), S = new THREE.Vector3(), q = g.attributes.normal;
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = i * M + j * (B + 1) + B, b = i * M + ((j + 1) % 4) * (B + 1), o = przekroje[i][5]; N1.fromBufferAttribute(q, a); N2.fromBufferAttribute(q, b); S.addVectors(N1, N2).normalize(); N1.lerp(S, o).normalize(); N2.lerp(S, o).normalize(); q.setXYZ(a, ...N1); q.setXYZ(b, ...N2); }
  return g;
}
const norm = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// Osie lokalne: x = kierunek rozwarcia, y = góra, z = od jednej pary do drugiej.
export function nozyczkiGeometry(gesto = true) {
  const out = [], kroki = gesto ? 40 : 14, K = gesto ? 12 : 8, top = PROFIL.at(-1)[0];
  for (const para of [-1, 1]) for (const s of [-1, 1]) {
    const P = (h) => { const [y, p, q] = plynnie(h), mija = 0.04 * s * Math.max(0, 1 - Math.abs(h - 2.7) / 0.7); return [p * s, y, (q + mija) * para]; }; // przy śrubie jedno ostrze leży na drugim
    const rama = (a, b) => { const d = norm(b.map((v, i) => v - a[i])), W = norm(cross(d, [0, 0, 1])); return [W, cross(W, d)]; };
    out.push(rura(Array.from({ length: kroki + 1 }, (_, i) => { const h = (top * i) / kroki, r = plynnie(h); return [P(h), ...rama(P(Math.max(0, h - 0.02)), P(Math.min(top, h + 0.02))), r[3], r[4], Math.min(1, Math.max(0, r[5]))]; }), K, false));
    const L = gesto ? 32 : 14, c = Math.cos(UCHO.skos * s), z = Math.sin(UCHO.skos * s), U = (i) => { const f = (i / L) * Math.PI * 2, a = UCHO.a * Math.cos(f), b = UCHO.b * Math.sin(f), y = UCHO.y + a * z + b * c; return [UCHO.p * s + a * c - b * z, y, (0.55 + (y - UCHO.y) * 0.18) * para]; };
    out.push(rura(Array.from({ length: L }, (_, i) => [U(i), ...rama(U(i - 0.5), U(i + 0.5)), UCHO.r, UCHO.r, 1]), gesto ? 12 : 8, true));
  }
  const g = mergeGeometries(out);
  const m = g.attributes.position.count, col = new Float32Array(m * 3); for (let i = 0; i < m; i++) col.set(N.barwa, i * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.rotateY((-N.rozwarcie * Math.PI) / 180).translate(N.x, N.h, N.z); made('braz', g); g.computeBoundingSphere(); return g;
}
export function nozyczki(material) { const near = nozyczkiGeometry(), m = new THREE.Mesh(near, material); m.castShadow = m.receiveShadow = true; m.name = 'nożyczki'; m.boundingSphere = near.boundingSphere; m.userData.lod = { at: 60, near, far: nozyczkiGeometry(false) }; return m; }
