// Miejscowy teren w centrum: plac z obeliskiem przy Pałacu stoi 1,4 m wyżej niż park i Zagroda, a między dwiema ścianami schodzi z niego droga (zjazd).
// Wysokości ze skanu GUGiK (docs/dane/teren-palac.json), wygładzone i opuszczone tak, żeby poza tym miejscem grunt został na y = 0.
// Fizyka i symulacja są płaskie jak w okolicach Zamku (docs/zamek/plan.md): wysokość liczy się od gruntu, a grunt dodaje karta (world/teren-gl.js). Działa też w Node.
import { Teren } from './teren.js';
import { inPolygon, distToSegment } from './polygon.js';

export const PLAC = 1.4; // o tyle plac jest wyżej niż Zagroda
export const MUR = 0.8, GORA = 1.1; // grubość ścian i ich wysokość nad placem
// Osie ścian (obrys z OSM): zewnętrzna od wylotu na placu do otwarcia w stronę Zagrody, wewnętrzna wokół obelisku, niska na przedłużeniu zewnętrznej.
export const ZEWN = [[38, -198.7], [36.6, -202.6], [35.35, -206.3], [34.75, -209.7], [34.65, -213.5], [34.95, -216.4], [35.65, -219.7], [36.75, -222.8], [38.35, -225.7], [40.3, -228.2], [42.6, -230.6], [45.2, -232.8], [48, -234.6], [51.3, -236.1], [54.9, -237.3], [57.75, -238.1], [60.6, -238.6], [63.4, -238.75], [66.8, -238.4], [69.6, -237.7], [72.5, -236.8], [75.3, -235.5], [77.9, -234], [80, -232.5], [82.1, -230.6], [83.7, -228.6]];
export const WEWN = [[52.4, -202.2], [51, -206], [49.75, -209.4], [49.45, -212], [49.7, -215], [50.7, -217.8], [52.2, -220], [54.3, -221.8], [56.7, -223.2], [59.7, -224.1], [62.6, -224.3], [65.8, -223.75], [68.6, -222.5], [70.9, -220.6], [72.3, -218.3], [73.6, -214.9], [74.9, -211.45], [77.9, -212.45]];
export const NISKA = [[38, -198.7], [29, -195.25], [20.2, -191.9]];
// Oś zjazdu i jego szerokość; `SPAD` = odcinek (m od wylotu na placu), na którym droga schodzi do zera.
export const ZJAZD = [[46.5, -199.95], [43.95, -207.9], [43.2, -214.35], [44.2, -219.95], [46, -224.2], [49.55, -227.95], [54.95, -230.75], [61.3, -232.05], [67.8, -231.1], [73, -228.9], [77, -226.4], [81.5, -224.6], [87, -223.6], [94.2, -223.1]], JEZDNIA = 8.4;
const SPAD = [3, 48], BOK = 18, WSCHOD = 11; // na ilu metrach plac opada na południe i zachód oraz w stronę Zagrody
const BRZEG = [[74.9, -211.45], [77.9, -212.45], [84, -206.5], [86, -197], [82, -190]]; // wschodni skraj placu
const GORNY = [...WEWN.slice(0, 17), ...BRZEG.slice(1), [42, -190], [38, -198.7]]; // to, co leży na pełnej wysokości
export const KORYTARZ = [...ZEWN, [90.5, -231.4], [94.5, -224], [91, -217], [84, -209.5], [77.9, -212.45], ...WEWN.slice(0, 17).reverse()]; // między ścianami i przed otwarciem
const PARK = [...ZEWN, [84.5, -262], [-20, -262], [-20, -176], [20.2, -191.9], [29, -195.25]];
const gladko = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const doLinii = (x, z, L, pierscien = false) => { let d = 1e9; for (let i = pierscien ? 0 : 1; i < L.length; i++) { const a = L[(i || L.length) - 1], b = L[i]; d = Math.min(d, distToSegment(x, z, a[0], a[1], b[0], b[1])); } return d; };
// Droga od wylotu na placu wzdłuż osi zjazdu.
export function wzdluz(x, z) { let best = 1e9, out = 0, L = 0; for (let i = 1; i < ZJAZD.length; i++) { const [ax, az] = ZJAZD[i - 1], [bx, bz] = ZJAZD[i], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), t = Math.max(0, Math.min(l, ((x - ax) * dx + (z - az) * dz) / l)), d = Math.hypot(ax + (dx * t) / l - x, az + (dz * t) / l - z); if (d < best) { best = d; out = L + t; } L += l; } return out; }
function wysokosc(x, z) {
  if (inPolygon(x, z, [KORYTARZ])) return PLAC * Math.max(1 - gladko((wzdluz(x, z) - SPAD[0]) / (SPAD[1] - SPAD[0])), x > 70 ? 1 - gladko(doLinii(x, z, BRZEG) / WSCHOD) : 0);
  if (inPolygon(x, z, [PARK])) return 0; if (inPolygon(x, z, [GORNY])) return PLAC;
  let d = 1e9, wsch = 0; for (let i = 0; i < GORNY.length; i++) { const [ax, az] = GORNY[(i || GORNY.length) - 1], [bx, bz] = GORNY[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), X = x - ax - dx * t, Z = z - az - dz * t, q = Math.hypot(X, Z); if (q < d) { d = q; wsch = q ? Math.max(0, X / q) : 0; } }
  return PLAC * (1 - gladko(d / (BOK + (WSCHOD - BOK) * wsch)));
}
let siatka = null;
// Siatka co 20 cm: uskok mieści się w grubości ściany. Brzeg siatki leży na zerze.
export function wzgorze() {
  if (siatka) return siatka; const T = (siatka = Object.create(Teren.prototype)); Object.assign(T, { x0: 16, z0: -243, krok: 0.2, nx: 421, nz: 366, zero: 0, miejscowy: true }); T.x1 = T.x0 + (T.nx - 1) * T.krok; T.z1 = T.z0 + (T.nz - 1) * T.krok; T.h = new Float32Array(T.nx * T.nz);
  for (let j = 1; j < T.nz - 1; j++) for (let i = 1; i < T.nx - 1; i++) { const h = wysokosc(T.x0 + i * T.krok, T.z0 + j * T.krok); T.h[j * T.nx + i] = h < 0.002 ? 0 : h; }
  const y = T.y, s = T.spad, w = (x, z) => x > T.x0 && x < T.x1 && z > T.z0 && z < T.z1; T.y = (x, z) => (w(x, z) ? y.call(T, x, z) : 0); T.spad = (x, z, out = [0, 0]) => { if (w(x, z)) return s.call(T, x, z, out); out[0] = out[1] = 0; return out; }; return T;
}
// Łamana wygładzona (Catmull–Rom) i podzielona na odcinki ok. `krok` m; zwraca punkty [x, z, nx, nz] z normalną w prawo od kierunku.
export function gladka(L, krok = 1.2) {
  const p = []; for (let i = 0; i < L.length - 1; i++) { const a = L[Math.max(0, i - 1)], b = L[i], c = L[i + 1], d = L[Math.min(L.length - 1, i + 2)]; for (let k = 0; k < 8; k++) { const t = k / 8, w = (n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t); p.push([w(0), w(1)]); } } p.push(L.at(-1));
  const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const n = Math.max(1, Math.round(s.at(-1) / krok)), out = []; let j = 1;
  for (let i = 0; i <= n; i++) { const t = (s.at(-1) * i) / n; while (j < p.length - 1 && s[j] < t) j++; const k = (t - s[j - 1]) / (s[j] - s[j - 1] || 1); out.push([p[j - 1][0] + (p[j][0] - p[j - 1][0]) * k, p[j - 1][1] + (p[j][1] - p[j - 1][1]) * k]); }
  return out.map((q, i) => { const a = out[Math.max(0, i - 1)], b = out[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0], q[1], -(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
}
