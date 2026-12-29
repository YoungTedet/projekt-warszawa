// Rzeczy przed wejściem do hotelu, za którymi chowa się BTN: wózki bagażowe i wielka donica. Miejsca: ZASLONY w miejsce.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { barwa } from './scianka.js';
const { PI } = Math, b = (w, h, d, x, y, z, c, r = 0) => barwa(new THREE.BoxGeometry(w, h, d).rotateY(r).translate(x, y, z), c);
export function wozekBagazowy(ziarno = 0) {
  const zl = '#c9a155', F = [b(1.5, 0.08, 0.72, 0, 0.24, 0, '#7a2438'), b(1.56, 0.05, 0.78, 0, 0.19, 0, zl)]; for (const x of [-0.7, 0.7]) for (const z of [-0.31, 0.31]) F.push(barwa(new THREE.CylinderGeometry(0.022, 0.022, 1.5, 10).translate(x, 0.98, z), zl), barwa(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 14).rotateX(PI / 2).translate(x * 0.9, 0.09, z), '#1d1d20')); for (const z of [-0.31, 0.31]) F.push(barwa(new THREE.TorusGeometry(0.7, 0.022, 8, 24, PI).scale(1, 0.32, 1).translate(0, 1.72, z), zl));
  const w = [['#6b4a2e', 0.72, 0.5], ['#2f4858', 0.6, 0.42], ['#8a2f2f', 0.5, 0.34], ['#3d3d42', 0.66, 0.3]], k = (i) => w[(i + ziarno) % 4]; let y = 0.29; for (const x of [-0.33, 0.36]) { y = 0.29; for (let i = 0; i < 3; i++) { const [c, a, h] = k(i + (x > 0 ? 2 : 0)); F.push(b(a, h - 0.02, 0.44, x, y + h / 2, (i % 2) * 0.05, c, 0.06 * (i - 1)), b(0.16, 0.03, 0.03, x, y + h / 2, 0.25 + (i % 2) * 0.05, '#d8c28a', 0.06 * (i - 1))); y += h; } }
  const m = new THREE.Mesh(mergeGeometries(F.map((g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; })), new THREE.MeshLambertMaterial({ vertexColors: true })); m.name = 'wózek bagażowy'; m.castShadow = m.receiveShadow = true; return m;
}
