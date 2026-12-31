// Maska głębi: nawierzchnie nie zapisują głębi, więc bez niej podziemia byłoby widać przez jezdnię i posadzkę hali. Otwory: wszystkie kawałki pod gołym niebem.
import * as THREE from 'three';
import { underground, AREA3 } from './plan.js';
import { subtract } from './render.js';
import { toWorld, toLocal } from './dworzec-plan.js';
import { teren } from '../obszar.js';

const HALLBOX = [-262, 175, -56, 56]; // dworzec w osiach hali: własna płaska maska, bo tam wspólna leży już kilka metrów niżej
export function buildMask() {
  const N = 72, O = [324, 118], ring = (r) => Array.from({ length: N }, (_, k) => [O[0] + Math.cos((k / N) * 2 * Math.PI) * r, O[1] + Math.sin((k / N) * 2 * Math.PI) * r]), [u0, u1, v0, v1] = HALLBOX, hall = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map((p) => toWorld(...p));
  const { x, z, w, h } = AREA3, north = [[x, z], [x + w, z], [x + w, z + h], [x, z + h]], far = (p) => { const [a, b] = p.ring[0]; return a > x && a < x + w && b > z && b < z + h; }; // Świętokrzyska: druga płaska maska
  const pos = [], put = (p, y) => pos.push(p[0], y, p[1]), fan = (poly, y) => { for (let i = 1; i < poly.length - 1; i++) for (const p of [poly[0], poly[i], poly[i + 1]]) put(p, y(p)); };
  // Miejscowy teren przy obelisku (geo/wzgorze.js) ma własną powierzchnię z głębią, a droga schodzi tam 6,6 m pod ulicę, więc maska musi go ominąć.
  const T = teren.siatka?.miejscowy ? teren.siatka : null, dol = T ? T.laty.map((q) => [[q.x0 + 1, q.z0 + 1], [q.x1 - 1, q.z0 + 1], [q.x1 - 1, q.z1 - 1], [q.x0 + 1, q.z1 - 1]]) : [];
  const holes = underground().levels.holes, mine = (p) => { const [u, v] = toLocal(...p.ring[0]); return u > u0 && u < u1 && v > v0 && v < v1; };
  for (const poly of subtract(ring(270), [...holes.filter((p) => !mine(p) && !far(p)).map((p) => p.ring), ...dol])) fan(poly, () => -0.008);
  for (const poly of subtract(hall, [...holes.filter(mine).map((p) => p.ring), ...dol])) fan(poly, () => -0.008);
  for (const poly of subtract(north, [...holes.filter(far).map((p) => p.ring), ...dol])) fan(poly, () => -0.008);
  // Plac przy Złotych Tarasach (landmarks/tarasy-plac.js) leży poza kołem płaskiej maski: ma własną, stykającą się z maską hali.
  const taras = [[-216, 210], [-118, 210], [-118, 268], [-216, 268]]; for (const poly of subtract(taras, [hall, ...holes.filter((p) => p.plac).map((p) => p.ring), ...dol])) fan(poly, () => -0.008);
  const step = [[270, -0.008], [380, -0.6], [460, -3], [1100, -3.95]], drop = (p) => { const r = Math.hypot(p[0] - O[0], p[1] - O[1]); let i = 1; while (i < step.length - 1 && step[i][0] < r) i++; const [a, b] = [step[i - 1], step[i]]; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (r - a[0]) / (b[0] - a[0]))); };
  for (let i = 1; i < step.length; i++) { const A = ring(step[i - 1][0]), B = ring(step[i][0]); for (let k = 0; k < N; k++) { const j = (k + 1) % N; for (const poly of subtract([A[k], A[j], B[j], B[k]], [hall, north, taras, ...dol])) fan(poly, drop); } }
  // Fartuch: na brzegu płaskiej maski wspólna leży nawet 4 m niżej, więc patrząc płasko po ziemi, zaglądałoby się pod krawędź wprost na stację. Pionowa zasłona zamyka tę szczelinę, poza miejscami, gdzie przez brzeg przechodzi korytarz.
  const pieces = underground().levels.pieces, inside = (x, z) => pieces.some(({ ring: r, y }) => { if (y < -7) return false; let o = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) o = !o; return o; });
  for (const box of [hall, north, taras]) box.forEach((a, i) => { const b = box[(i + 1) % 4], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; for (let k = 0; k < n; k++) { const p = at(k / n), q = at((k + 1) / n), m = at((k + 0.5) / n), low = Math.min(drop(p), drop(q)) - 0.1; if (low > -0.13 || [p, q, m].some((v) => inside(...v))) continue; for (const [v, y] of [[p, -0.008], [q, -0.008], [q, low], [p, -0.008], [q, low], [p, low]]) put(v, y); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeBoundingSphere(); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })); o.renderOrder = -1; o.name = 'maska-ziemi'; return o;
}
