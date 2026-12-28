// Zagłębiony plac przed Złotymi Tarasami: miejsca, kolizje i ścieżki, bez three.js. Rysuje decor/tarasy-plac.js.
// Obrys z OSM (balustrada, murek trawnika i wieżyczka windy w334255808); głębokość, schody i wyposażenie według filmu, na oko (docs/referencje-filmy-2.md).
import { inPolygon } from '../geo/polygon.js';

export const GLEB = 4.2, BALUSTRADA = 1.12;
// Krawędź placu od północnego końca schodów przez taras i windę do południowego końca schodów.
const POLNOC = [[-139.95, 225.95], [-143, 225.7], [-150.1, 224.9], [-156, 223.6], [-160.4, 221.7], [-164.7, 220.2], [-168.7, 218.9], [-173.3, 217.9], [-176.6, 218.4], [-180.4, 220], [-184.3, 222.5], [-186.6, 224.9], [-189.8, 228.2], [-192.2, 230.8], [-195, 232.8], [-199.2, 235.1], [-201.8, 236.1], [-203.8, 236.8], [-204.7, 237.8], [-205.1, 239.1], [-205, 240.9], [-204.3, 242.5], [-203.1, 243.9], [-199.6, 246.9], [-194.9, 249.9], [-190.4, 251.7]];
const POLUDNIE = [[-186.6, 251.7], [-186.4, 256.4], [-183.6, 258.9], [-175.6, 256.2], [-170, 254.3], [-164.8, 251.4], [-159.8, 248.3], [-154.1, 245.1], [-147.1, 241.5], [-138.3, 237.8]];
export const SCHODY = { lo: [-138.94, 232.26], hi: [-127.85, 230.75], n: 28, polnoc: [[-128.3, 227.4], [-135.6, 226.2], [-139.95, 225.95]], poludnie: [[-138.3, 237.8], [-136, 236.9], [-132.2, 235.6], [-127.4, 234.1]] };
export const KRAWEDZ = [...SCHODY.polnoc.slice(0, -1), ...POLNOC, ...POLUDNIE, ...SCHODY.poludnie.slice(1)]; // cała balustrada
export const DOL = [...POLNOC, ...POLUDNIE];
const BIEG = [...SCHODY.polnoc, ...SCHODY.poludnie];
export const naDole = (x, z) => x > -206 && x < -126 && z > 216 && z < 261 && (inPolygon(x, z, [DOL]) || inPolygon(x, z, [BIEG]));

// Poręcze schodów: przy obu ścianach i podwójnie szeroki przejazd pośrodku.
const d = [SCHODY.hi[0] - SCHODY.lo[0], SCHODY.hi[1] - SCHODY.lo[1]], L = Math.hypot(...d), bok = [-d[1] / L, d[0] / L];
export const naBiegu = (t, o) => [SCHODY.lo[0] + d[0] * t + bok[0] * o, SCHODY.lo[1] + d[1] * t + bok[1] * o]; // t: 0 na dole, 1 u góry; o: metry w bok (dodatnie na południe)
export const PORECZE = [-1.2, 1.2].map((o) => [naBiegu(0, o), naBiegu(1, o)]);

// Łuk wody przy trawniku (OSM: basen), niski murek dookoła.
export const BASEN = [[-181.1, 250.3], [-178.3, 250.5], [-174.8, 250.3], [-171.6, 249.6], [-168.3, 248.4], [-165.7, 246.9], [-164.9, 248], [-167.1, 249.5], [-169.3, 250.7], [-173.2, 252.1], [-175.9, 252.9], [-179.3, 253.4], [-182.2, 253.6], [-184.4, 253.2]], CEMBROWINA = 0.45;
export const LAWKI = [[-158, 231.5, 8], [-168, 228, 14], [-181, 231, -40], [-194, 241, 60], [-160, 241.5, -28]].map(([x, z, a]) => ({ x, z, a, w: 3.2, g: 0.6, h: 0.46 })); // granitowe siedziska: x, z, kąt
export const WINDA = { x: -188.53, z: 253.86, w: 2.95, d: 3.7, angle: 11.1, h: 6.4 }; // środek, boki i obrót wieżyczki z OSM
export const GITARA = { x: -127.6, z: 215.6 }; // neon Soft Rock Cafe przy wejściu od Emilii Plater

export const obrysLawki = ({ x, z, a, w, g }) => { const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180); return [[-w, -g], [w, -g], [w, g], [-w, g]].map(([u, v]) => [x + (u * c - v * s) / 2, z + (u * s + v * c) / 2]); };
// Kawałki dla underground/plan.js. `plac`: dół jest pod gołym niebem i rysuje go miasto, więc przy nim nie trzeba włączać podziemi.
export const kawalki = () => [{ id: 'tarasy-plac', ring: DOL, y: -GLEB, sky: true, plac: true, rail: BALUSTRADA, look: null, name: 'Złote Tarasy' }, { id: 'tarasy-schody', ring: BIEG, y: -GLEB, sky: true, plac: true, rail: BALUSTRADA, look: null, name: 'Złote Tarasy', ramp: { lo: SCHODY.lo, hi: SCHODY.hi, y1: 0, n: SCHODY.n } }];
export const placSolids = () => [
  ...BASEN.map((a, i) => ({ id: 'basen przy Tarasach', line: true, rings: [[a, BASEN[(i + 1) % BASEN.length]]], y0: -GLEB, y1: -GLEB + CEMBROWINA })),
  ...LAWKI.map((l) => ({ id: 'siedzisko przy Tarasach', rings: [obrysLawki(l)], y0: -GLEB, y1: -GLEB + l.h })),
];

const DOLNE = [[[-126.6, 230.6], [-139.6, 232.35], [-150, 234.5]], [[-150, 234.5], [-163, 233], [-176, 225.5]], [[-150, 234.5], [-164, 241.5], [-176, 243.5], [-188, 240]], [[-176, 225.5], [-186, 232], [-188, 240]], [[-188, 240], [-198, 239.5]]];
export function furnishTarasy(city) {
  let jest = false; const cm = (v) => Math.round(v * 100);
  for (const t of Object.values(city.tiles)) {
    t.areas = t.areas.filter((a) => { if (a.k !== 'water' || !naDole(a.r[0][0] / 100, a.r[0][1] / 100 + 0.3)) return true; jest = true; return false; }); // basen z OSM leży na dole, rysuje go decor
    t.fences = (t.fences ?? []).filter((f) => { let n = 0; for (let i = 0; i < f.p.length; i += 2) { const x = f.p[i] / 100, z = f.p[i + 1] / 100; if (x > -207 && x < -114 && z > 216 && z < 262 && (naDole(x, z) || KRAWEDZ.some((a) => Math.hypot(a[0] - x, a[1] - z) < 1.2) || (f.k === 'w' && x < -127))) n++; } return n < f.p.length / 4; });
    for (const p of t.paths) if (p.k === 'f') for (const i of [0, p.p.length - 2]) if (p.p.length === 4 && Math.hypot(p.p[i] + 12900, p.p[i + 1] - 23100) < 160 && p.p[2 - i] > -12500) { p.p[i] = cm(DOLNE[0][0][0]); p.p[i + 1] = cm(DOLNE[0][0][1]); }
  }
  if (!jest) return; (city.solids ??= []).push(...placSolids(), { id: 'słup neonu', rings: [[[-0.22, -0.22], [0.22, -0.22], [0.22, 0.22], [-0.22, 0.22]].map(([u, v]) => [GITARA.x + u, GITARA.z + v])], y0: 0, y1: 9.6 });
  (city.lowPaths ??= []).push(...DOLNE.map((l) => ({ k: 'f', w: 300, p: l.flatMap(([x, z]) => [cm(x), cm(z)]) })));
}
