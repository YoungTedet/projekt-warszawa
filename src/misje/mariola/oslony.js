// Rzeczy przed wejściem do hotelu, za którymi chowa się BTN: wózki bagażowe i wielka donica. Miejsca: ZASLONY w miejsce.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { barwa } from './scianka.js';
import LITERY from './litery.json';
const { PI } = Math, b = (w, h, d, x, y, z, c, r = 0) => barwa(new THREE.BoxGeometry(w, h, d).rotateY(r).translate(x, y, z), c);
export function wozekBagazowy(ziarno = 0) {
  const zl = '#c9a155', F = [b(1.5, 0.08, 0.72, 0, 0.24, 0, '#7a2438'), b(1.56, 0.05, 0.78, 0, 0.19, 0, zl)]; for (const x of [-0.7, 0.7]) for (const z of [-0.31, 0.31]) F.push(barwa(new THREE.CylinderGeometry(0.022, 0.022, 1.5, 10).translate(x, 0.98, z), zl), barwa(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 14).rotateX(PI / 2).translate(x * 0.9, 0.09, z), '#1d1d20')); for (const z of [-0.31, 0.31]) F.push(barwa(new THREE.TorusGeometry(0.7, 0.022, 8, 24, PI).scale(1, 0.32, 1).translate(0, 1.72, z), zl));
  const w = [['#6b4a2e', 0.72, 0.5], ['#2f4858', 0.6, 0.42], ['#8a2f2f', 0.5, 0.34], ['#3d3d42', 0.66, 0.3]], k = (i) => w[(i + ziarno) % 4]; let y = 0.29; for (const x of [-0.33, 0.36]) { y = 0.29; for (let i = 0; i < 3; i++) { const [c, a, h] = k(i + (x > 0 ? 2 : 0)); F.push(b(a, h - 0.02, 0.44, x, y + h / 2, (i % 2) * 0.05, c, 0.06 * (i - 1)), b(0.16, 0.03, 0.03, x, y + h / 2, 0.25 + (i % 2) * 0.05, '#d8c28a', 0.06 * (i - 1))); y += h; } }
  const m = new THREE.Mesh(mergeGeometries(F.map((g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; })), new THREE.MeshLambertMaterial({ vertexColors: true })); m.name = 'wózek bagażowy'; m.castShadow = m.receiveShadow = true; return m;
}
// Oprawa wejścia: szyld nad drzwiami, bordowy chodnik i donice. Oś x wzdłuż elewacji, z w stronę ulicy, początek w drzwiach.
export function wejscieHotelu() {
  const zl = '#d9b15e', font = new FontLoader().parse(LITERY), F = [b(8.6, 1.05, 0.16, 0, 3.72, 0.95, '#5a1424'), b(8.7, 0.05, 0.2, 0, 4.27, 0.95, zl), b(8.7, 0.05, 0.2, 0, 3.17, 0.95, zl), b(3.1, 0.02, 9.2, 0, 0.01, 5.8, '#7a1c30'), b(0.09, 0.024, 9.2, -1.42, 0.012, 5.8, zl), b(0.09, 0.024, 9.2, 1.42, 0.012, 5.8, zl)];
  const napis = (t, h, x) => { const g = new TextGeometry(t, { font, size: h, depth: 0.07, curveSegments: 5, bevelEnabled: false }); g.computeBoundingBox(); g.translate(x - (g.boundingBox.min.x + g.boundingBox.max.x) / 2, 3.45, 1.04); return barwa(g, '#ffd98a'); }; F.push(napis('HOTEL', 0.42, -2.35), napis('Mariola', 0.6, 1.35));
  for (const x of [-2.5, 2.5]) { F.push(barwa(new THREE.CylinderGeometry(0.36, 0.27, 0.62, 20).translate(x, 0.31, 2.1), '#b98d3e')); for (let i = 0; i < 3; i++) F.push(barwa(new THREE.SphereGeometry(0.42 - i * 0.09, 14, 10).translate(x, 0.95 + i * 0.52, 2.1), ['#2c4a2b', '#33562f', '#3b6135'][i])); }
  const m = new THREE.Mesh(mergeGeometries(F.map((g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; })), new THREE.MeshLambertMaterial({ vertexColors: true })); m.name = 'wejście do Marioli'; m.castShadow = m.receiveShadow = true; return m;
}
