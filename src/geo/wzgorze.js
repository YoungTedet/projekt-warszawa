// Miejscowy teren w centrum: plac z obeliskiem przy Pałacu stoi 1,4 m wyżej niż park i Zagroda, a między dwiema ścianami schodzi z niego droga do tunelu pod teatrem i muzeum (zjazd, ok. 8 m w dół).
// Wysokości ze skanu GUGiK (docs/dane/teren-palac.json), wygładzone i opuszczone tak, żeby poza tym miejscem grunt został na y = 0.
// Fizyka i symulacja są płaskie jak w okolicach Zamku (docs/zamek/plan.md): wysokość liczy się od gruntu, a grunt dodaje karta (world/teren-gl.js). Działa też w Node.
import { Teren } from './teren.js';
import { inPolygon, distToSegment } from './polygon.js';
import { wysokoscStawu } from './staw.js';
import { wysokoscPlacu } from './stopnie-placu.js';

export const PLAC = 1.4; // o tyle plac jest wyżej niż Zagroda
export const DOL = -6.6; // poziom drogi w portalu tunelu: ok. 8 m poniżej placu (liczone z rzędów okładziny na zdjęciu z budowy i z rzędnych fundamentów, ±1 m; docs/referencje-filmy.md)
export const MUR = 0.8, GORA = 1.1; // grubość ścian i ich wysokość nad placem
// Osie ścian (obrys z OSM): zewnętrzna od wylotu na placu do otwarcia w stronę Zagrody, wewnętrzna wokół obelisku, niska na przedłużeniu zewnętrznej.
export const ZEWN = [[38, -198.7], [36.6, -202.6], [35.35, -206.3], [34.75, -209.7], [34.65, -213.5], [34.95, -216.4], [35.65, -219.7], [36.75, -222.8], [38.35, -225.7], [40.3, -228.2], [42.6, -230.6], [45.2, -232.8], [48, -234.6], [51.3, -236.1], [54.9, -237.3], [57.75, -238.1], [60.6, -238.6], [63.4, -238.75], [66.8, -238.4], [69.6, -237.7], [72.5, -236.8], [75.3, -235.5], [77.9, -234], [80.1, -232.3], [82.25, -230.25], [84.6, -227], [86.3, -223.9], [87.6, -220.7], [89.05, -216.6], [90, -213.95]];
export const WEWN = [[52.4, -202.2], [51, -206], [49.75, -209.4], [49.45, -212], [49.7, -215], [50.7, -217.8], [52.2, -220], [54.3, -221.8], [56.7, -223.2], [59.7, -224.1], [62.6, -224.3], [65.8, -223.75], [68.6, -222.5], [70.9, -220.6], [72.3, -218.3], [73.6, -214.9], [74.75, -211.9], [76, -211.85], [77.55, -212.35], [78.85, -209.8]];
export const NISKA = [[38, -198.7], [29, -195.25], [20.2, -191.9]];
// Oś zjazdu i jego szerokość; `SPAD` = odcinek (m od wylotu na placu), na którym droga schodzi do zera.
export const ZJAZD = [[46.5, -199.95], [43.95, -207.9], [43.2, -214.35], [44.2, -219.95], [46, -224.2], [49.55, -227.95], [54.95, -230.75], [61.3, -232.05], [67.8, -231.1], [73, -228.9], [77.1, -225.7], [80.3, -221.3], [82.2, -217.8], [83.47, -214.52], [84.4, -211.9]], JEZDNIA = 8.4;
// Portal tunelu: środek uskoku terenu, oś wzdłuż portalu (na wschód) i w stronę drogi, pół szerokości między ścianami. Lico portalu (mur w953602884) leży 2,8 m bliżej drogi.
export const BRAMA = { x: 84.4, z: -211.9, a: [0.937, -0.349], n: [-0.349, -0.937], w: 5.95 };
const SPAD = [3, 14, 62, 78], BOK = 18, WSCHOD = 10; // droga łagodnie zaczyna opadać na 3. metrze, od 14. ma stały spadek, od 62. znów łagodnieje; na ilu metrach plac opada na południe i zachód oraz w stronę Zagrody
const BRZEG = [[78.85, -209.8], [90, -213.95], [90.7, -214.2], [89, -205], [87, -197], [82, -190]]; // brama i wschodni skraj placu
const GORNY = [...WEWN, ...BRZEG.slice(1), [42, -190], [38, -198.7]]; // to, co leży na pełnej wysokości
export const KORYTARZ = [...gladka(ZEWN, 1), ...gladka(WEWN, 0.7).reverse()].map(([x, z]) => [x, z]); // między ścianami, od wylotu na placu do bramy
const PARK = [...ZEWN.slice(0, 26), [84.6, -227], [100, -227], [100, -262], [-20, -262], [-20, -176], [20.2, -191.9], [29, -195.25]];
const gladko = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const doLinii = (x, z, L, pierscien = false) => { let d = 1e9; for (let i = pierscien ? 0 : 1; i < L.length; i++) { const a = L[(i || L.length) - 1], b = L[i]; d = Math.min(d, distToSegment(x, z, a[0], a[1], b[0], b[1])); } return d; };
// Droga od wylotu na placu wzdłuż osi zjazdu.
export function wzdluz(x, z) { let best = 1e9, out = 0, L = 0; for (let i = 1; i < ZJAZD.length; i++) { const [ax, az] = ZJAZD[i - 1], [bx, bz] = ZJAZD[i], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), t = Math.max(0, Math.min(l, ((x - ax) * dx + (z - az) * dz) / l)), d = Math.hypot(ax + (dx * t) / l - x, az + (dz * t) / l - z); if (d < best) { best = d; out = L + t; } L += l; } return out; }
// Część zejścia pokonana po `s` metrach: spadek rośnie do pełnego, jest stały, a przy portalu maleje do połowy.
const POLE = (() => { const [a, b, c, d] = SPAD, f = (s) => (s < a ? 0 : s < b ? (s - a) / (b - a) : s < c ? 1 : s < d ? 1 - 0.5 * ((s - c) / (d - c)) : 0.5), L = [0]; for (let i = 1; i <= 1000; i++) L.push(L[i - 1] + f(i * 0.1 - 0.05)); return L; })(), KONIEC = ZJAZD.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - ZJAZD[i - 1][0], p[1] - ZJAZD[i - 1][1]) : 0), 0);
const opad = (s) => { const w = (v) => { const q = Math.max(0, Math.min(999, v * 10)), i = Math.floor(q); return POLE[i] + (POLE[i + 1] - POLE[i]) * (q - i); }; return w(s) / w(KONIEC); };
function wysokosc(x, z) {
  if (inPolygon(x, z, [KORYTARZ])) return PLAC + (DOL - PLAC) * opad(wzdluz(x, z));
  if (inPolygon(x, z, [PARK])) return 0; if (inPolygon(x, z, [GORNY])) return PLAC;
  let d = 1e9, wsch = 0; for (let i = 0; i < GORNY.length; i++) { const [ax, az] = GORNY[(i || GORNY.length) - 1], [bx, bz] = GORNY[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), X = x - ax - dx * t, Z = z - az - dz * t, q = Math.hypot(X, Z); if (q < d) { d = q; wsch = q ? Math.max(0, X / q, -Z / q) : 0; } }
  return PLAC * (1 - gladko(d / (BOK + (WSCHOD - BOK) * wsch)));
}
// Miejscowe łaty terenu, każda siatką co 20 cm: uskok mieści się w grubości ściany. Brzeg łaty leży na zerze. Pierwsza to plac z obeliskiem, druga staw na placu Grzybowskim (staw.js), trzecia niższa część placu Centralnego (stopnie-placu.js). Łaty nie mogą na siebie zachodzić.
const LATY = [[16, -243, 421, 366, wysokosc], [-212, -494, 266, 306, wysokoscStawu], [76, -96, 461, 596, wysokoscPlacu]];
let siatka = null;
export function wzgorze() {
  if (siatka) return siatka; const laty = LATY.map(([x0, z0, nx, nz, f]) => {
    const T = Object.create(Teren.prototype); Object.assign(T, { x0, z0, krok: 0.2, nx, nz, zero: 0 }); T.x1 = T.x0 + (nx - 1) * T.krok; T.z1 = T.z0 + (nz - 1) * T.krok; T.h = new Float32Array(nx * nz);
    for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const h = f(T.x0 + i * T.krok, T.z0 + j * T.krok); T.h[j * nx + i] = Math.abs(h) < 0.002 ? 0 : h; } return T;
  });
  // Całość udaje jeden teren: pola pierwszej łaty zostają na wierzchu, a `y` i `spad` pytają tę łatę, w której leży punkt.
  const T = (siatka = Object.create(Teren.prototype)), y = T.y, s = T.spad, w = (x, z) => { for (const q of laty) if (x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1) return q; return null; };
  return Object.assign(T, laty[0], { laty, miejscowy: true, y: (x, z) => { const q = w(x, z); return q ? y.call(q, x, z) : 0; }, spad: (x, z, out = [0, 0]) => { const q = w(x, z); if (q) return s.call(q, x, z, out); out[0] = out[1] = 0; return out; } });
}
// Łamana wygładzona (Catmull–Rom) i podzielona na odcinki ok. `krok` m; zwraca punkty [x, z, nx, nz] z normalną w prawo od kierunku.
export function gladka(L, krok = 1.2) {
  const p = []; for (let i = 0; i < L.length - 1; i++) { const a = L[Math.max(0, i - 1)], b = L[i], c = L[i + 1], d = L[Math.min(L.length - 1, i + 2)]; for (let k = 0; k < 8; k++) { const t = k / 8, w = (n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t); p.push([w(0), w(1)]); } } p.push(L.at(-1));
  const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const n = Math.max(1, Math.round(s.at(-1) / krok)), out = []; let j = 1;
  for (let i = 0; i <= n; i++) { const t = (s.at(-1) * i) / n; while (j < p.length - 1 && s[j] < t) j++; const k = (t - s[j - 1]) / (s[j] - s[j - 1] || 1); out.push([p[j - 1][0] + (p[j][0] - p[j - 1][0]) * k, p[j - 1][1] + (p[j][1] - p[j - 1][1]) * k]); }
  return out.map((q, i) => { const a = out[Math.max(0, i - 1)], b = out[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0], q[1], -(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
}
// Uskok w świetle portalu: tam widać wnętrze tunelu, więc powierzchnia ziemi ma w nim otwór.
export const wPortalu = (x, z) => { const dx = x - BRAMA.x, dz = z - BRAMA.z; return Math.abs(dx * BRAMA.a[0] + dz * BRAMA.a[1]) < BRAMA.w - 0.2 && Math.abs(dx * BRAMA.n[0] + dz * BRAMA.n[1]) < 0.7; };
