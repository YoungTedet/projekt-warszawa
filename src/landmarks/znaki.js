// Drobiazgi ulic ze spacerów (docs/referencje-filmy.md), których nie ma w OSM: falująca ławka przy Domach Centrum, drogowskazy, tablice U-21 przy drodze rowerowej
// i kamery miejskie na latarniach przy dużych skrzyżowaniach. Bez three.js; rysuje decor/znaki.js. Kamery na ścianach domów: src/world/przyziemie.js.
import { PROP } from '../data/props.js';
import { SIGNS } from '../data/streetscape.js';
import { signedArea } from '../geo/polygon.js';
import { os } from './palac-plac.js';

// Ławka: betonowy cokół i siedzisko z poprzecznych desek, wije się wzdłuż rzędu drzew między dwoma ciągami pieszymi. u wzdłuż rzędu (na południe), v w bok (dodatnie na zachód).
export const FALA = { ...os(331.1, -6.45, 69.45), u0: -9.4, u1: 19.3, dl: 7.75, h: 0.45, W: 0.28 };
const srodek = (u) => -0.78 + 1.56 * Math.cos((u * 2 * Math.PI) / FALA.dl);
// Punkty osi co ok. `krok` metra długości, z kierunkiem w bok: [u, v, nu, nv].
export function osLawki(krok = 0.4) {
  const o = []; for (let u = FALA.u0; u <= FALA.u1; ) { const d = (srodek(u + 0.01) - srodek(u - 0.01)) / 0.02, L = Math.hypot(1, d); o.push([u, srodek(u), -d / L, 1 / L]); u += krok / L; } return o;
}
const obrys = (W) => { const p = osLawki(0.3), r = [...p.map(([u, v, a, b]) => FALA.w(u + a * W, v + b * W)), ...p.reverse().map(([u, v, a, b]) => FALA.w(u - a * W, v - b * W))]; return signedArea(r) > 0 ? r : r.reverse(); };

// Kuliste drzewka w zakolach ławki: [u, v].
export const KULE = [-3.9, 3.9, 11.6].map((u) => [...FALA.w(u, -0.55)]);

// Drogowskazy dla pieszych: miejsce i cele. Kierunek tabliczki i odległość wynikają z położenia celu w grze, więc zawsze się zgadzają.
export const CELE = {
  palac: ['Pałac Kultury i Nauki', 62, -20], dworzec: ['Dworzec Centralny', -190, 330], swieto: ['Metro Świętokrzyska', 160, -372], centrum: ['Metro Centrum', 300, 110],
  muzeum: ['Muzeum Sztuki', 235, -60], stare: ['Stare Miasto', 590, -1780], nowy: ['Nowy Świat', 910, -190], tarasy: ['Złote Tarasy', -330, 170], park: ['Park Świętokrzyski', -20, -270], chmielna: ['ul. Chmielna', 470, 20],
};
export const DROGOWSKAZY = [
  [306.3, -112.6, ['stare', 'nowy', 'palac', 'swieto']], [283.2, 44.6, ['dworzec', 'palac', 'chmielna', 'stare']], [139.5, -352.5, ['stare', 'park', 'palac', 'nowy']], [-176.4, 208.6, ['dworzec', 'tarasy', 'palac', 'swieto']],
];
export const SLUP = { h: 3.05, r: 0.038 };

// Zielona tablica informacyjna na stojaku, przy narożnej kamienicy na Złotej; lico i tył wzdłuż osi ulicy.
export const INFO = { ...os(441.3, -132.75, -19), w2: 0.46, y0: 0.72, y1: 1.98 };

// Tablice U-21 wzdłuż drogi rowerowej przy placu, na gumowych podstawach co ok. 3 m: [x, z, kąt]. Kamery miejskie: [x, z, kąt wysięgnika].
export const TABLICE = [], KAMERY = [];
const ROW = [[274.9, -20.6], [277.7, -14.4], [281.6, -9.4], [284.9, -4.5], [288.7, -0.6]]; // zachodnia krawędź drogi rowerowej

const kwadrat = (x, z, r) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];
// Okrągłe niebieskie znaki drogi rowerowej: na obu końcach dłuższych odcinków i co ok. 110 m, po prawej stronie jadącego. W danych stały tylko cztery w całym mieście; miejsca poprawia settle().
function znakiRowerowe(city) {
  const T = city.tileSize, cm = (v) => Math.round(v * 100), stoi = []; for (const t of Object.values(city.tiles)) for (let i = 0; i < (t.signs?.length ?? 0); i += 4) stoi.push([t.signs[i] / 100, t.signs[i + 1] / 100, t.signs[i + 3] === SIGNS.BIKES ? 32 : 3]);
  const wolne = (x, z) => { const t = city.tiles[`${Math.floor(x / T)},${Math.floor(z / T)}`]; if (!t || stoi.some(([a, b, r]) => Math.hypot(a - x, b - z) < r)) return null; for (let i = 0; i < t.trees.length; i += 2) if (Math.hypot(t.trees[i] / 100 - x, t.trees[i + 1] / 100 - z) < 0.8) return null; return t; };
  for (const c of Object.values(city.tiles)) for (const w of c.paths) {
    if (w.k !== 'c') continue; const p = []; for (let i = 0; i < w.p.length; i += 2) p.push([w.p[i] / 100, w.p[i + 1] / 100]); let L = 0; const s = [0]; for (let i = 1; i < p.length; i++) s.push((L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]))); if (L < 40) continue;
    const gdzie = [[2.5, 1], [L - 2.5, -1]]; for (let d = 110; d < L - 60; d += 110) gdzie.push([d, 1]);
    for (const [d, k] of gdzie) {
      const i = Math.max(1, s.findIndex((q) => q >= d)), l = s[i] - s[i - 1] || 1, f = (d - s[i - 1]) / l, u = [((p[i][0] - p[i - 1][0]) / l) * k, ((p[i][1] - p[i - 1][1]) / l) * k], x = p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, z = p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f;
      for (const h of [w.w / 200 + 0.4, w.w / 200 + 0.9]) { const X = x - u[1] * h, Z = z + u[0] * h, t = wolne(X, Z); if (!t) continue; (t.signs ??= []).push(cm(X), cm(Z), Math.round(Math.atan2(-u[1], -u[0]) * 1000), SIGNS.BIKES); stoi.push([X, Z, 32]); break; }
    }
  }
}
// Przed settle(): meble i rośliny ustępują ławce i słupkom.
export function furnishZnaki(city) {
  const s = (city.solids ??= []), T = city.tileSize; TABLICE.length = 0;
  s.push({ id: 'ławka falująca', y0: 0, y1: FALA.h, luk: 0.3, rings: [obrys(FALA.W)] }); (city.omijaj ??= []).push(...osLawki(0.8).map(([u, v]) => [...FALA.w(u, v), 0.5]));
  for (const [x, z] of KULE) (city.tiles[`${Math.floor(x / T)},${Math.floor(z / T)}`]?.trees ?? []).push(Math.round(x * 100), Math.round(z * 100));
  for (const [x, z] of DROGOWSKAZY) { s.push({ id: 'drogowskaz', y0: 0, y1: SLUP.h, rings: [kwadrat(x, z, 0.06)] }); city.omijaj.push([x, z, 0.35]); }
  s.push({ id: 'tablica informacyjna', y0: 0, y1: 2, rings: [[[-0.5, -0.04], [0.5, -0.04], [0.5, 0.04], [-0.5, 0.04]].map(([u, v]) => INFO.w(u, v))] }); city.omijaj.push([INFO.x, INFO.z, 0.75]);
  znakiRowerowe(city);
  let zostalo = 0; for (let i = 1; i < ROW.length; i++) { const [a, b] = [ROW[i - 1], ROW[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.atan2(b[1] - a[1], b[0] - a[0]); for (; zostalo < L; zostalo += 2.9) TABLICE.push([a[0] + ((b[0] - a[0]) * zostalo) / L, a[1] + ((b[1] - a[1]) * zostalo) / L, k]); zostalo -= L; }
  for (const [x, z] of TABLICE) { s.push({ id: 'tablica U-21', y0: 0, y1: 1.02, rings: [kwadrat(x, z, 0.15)] }); city.omijaj.push([x, z, 0.4]); }
}
// Po settle(), bo dopiero wtedy latarnie i światła stoją na swoich miejscach: jedna kamera na skrzyżowanie, na latarni najbliższej światłom.
export function ustawKamery(city) {
  const swiatla = [], lampy = []; KAMERY.length = 0;
  for (const t of Object.values(city.tiles)) {
    const p = t.props ?? [], l = t.lamps ?? []; for (let i = 0; i < p.length; i += 5) if (p[i] === PROP.SIGNAL) swiatla.push([p[i + 1] / 100, p[i + 2] / 100]);
    for (let i = 0; i < l.length; i += 3) lampy.push([l[i] / 100, l[i + 1] / 100, l[i + 2] / 1000]);
  }
  for (const [x, z] of swiatla) {
    let best = null, d = 26; for (const q of lampy) { const e = Math.hypot(q[0] - x, q[1] - z); if (e < d) [best, d] = [q, e]; }
    if (best && !KAMERY.some((q) => Math.hypot(q[0] - best[0], q[1] - best[1]) < 55)) KAMERY.push([best[0], best[1], Math.atan2(z - best[1], x - best[0])]); // wysięgnik w stronę skrzyżowania
  }
}
