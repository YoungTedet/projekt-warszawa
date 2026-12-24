// Zejścia do stacji Świętokrzyska (żółtozielone szklane budki ze skośnym dachem) i szklane windy metra. Obrysy, kolory i wysokości z OSM,
// podziały szkła przybliżone. Bryły z OSM znikają: dostawały witryny sklepowe z manekinami. Rysuje decor/metro-centrum.js.
import { PROP, ENTRANCE_WIDTH } from '../data/props.js';

// Oś od otwartego, wyższego końca do murka z tyłu; w = szerokość, h = wysokość z przodu (z tyłu zawsze 3,5 m).
const shed = (id, ax, az, bx, bz, w, h) => { const L = Math.hypot(bx - ax, bz - az); return { id, x: ax, z: az, ux: (bx - ax) / L, uz: (bz - az) / L, L, w, h, half: w / 2 + 0.4 }; };
export const SHEDS = [shed('w311957690', 168.15, -326.8, 164.96, -335.6, 6.3, 6), shed('w311957683', 107.4, -338.9, 117.1, -342.2, 6.0, 6), shed('w311957681', 218.5, -408.6, 209.6, -405.6, 3.8, 5), shed('w311957687', 175.4, -424.5, 178.6, -415.5, 6.4, 6), shed('w311957685', 230.0, -388.2, 221.2, -385.3, 3.6, 5)];
export const shedAt = (x, z) => SHEDS.find((g) => { const a = x - g.x, b = z - g.z, u = a * g.ux + b * g.uz, v = -a * g.uz + b * g.ux; return u > -2 && u < g.L + 1 && Math.abs(v) < g.half; });
const LIFT_IDS = new Map([['w977421942', 1], ['w977421941', 1], ['w365349095', 0], ['w365427498', 0], ['w365427497', 0], ['w1409283281', 0]]); // 1 = żółtozielone szkło
export const LIFTS = []; // { x, z, a, w, d, tint } wypełnia furnishMetro
const SHAFTS = new Set(['w647260986', 'w462613793']); // czerpnie: gładkie ściany z żaluzjami zamiast okien mieszkań
export const VENTS = [];

export function furnishMetro(city) {
  const gone = new Set(SHEDS.map((s) => s.id)), T = city.tileSize; LIFTS.length = VENTS.length = 0; let any = false; city.solids ??= [];
  const rect = (b) => { // prostokąt z najdłuższego boku obrysu
    const r = b.r[0], n = r.length / 2; let best = 0, a = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = r[2 * j] - r[2 * i], dz = r[2 * j + 1] - r[2 * i + 1], L = Math.hypot(dx, dz); if (L > best) { best = L; a = Math.atan2(dz, dx); } }
    const c = Math.cos(a), s = Math.sin(a), U = [], V = []; for (let i = 0; i < n; i++) { U.push((r[2 * i] * c + r[2 * i + 1] * s) / 100); V.push((-r[2 * i] * s + r[2 * i + 1] * c) / 100); }
    const u = (Math.min(...U) + Math.max(...U)) / 2, v = (Math.min(...V) + Math.max(...V)) / 2; return { x: u * c - v * s, z: u * s + v * c, a, w: Math.max(...U) - Math.min(...U), d: Math.max(...V) - Math.min(...V) };
  };
  for (const t of Object.values(city.tiles)) t.buildings = t.buildings.filter((b) => {
    if (LIFT_IDS.has(b.id)) { const q = { ...rect(b), tint: LIFT_IDS.get(b.id) }; LIFTS.push(q); city.solids.push({ id: 'winda', y0: 0, y1: 3.2, rings: [quad(q)] }); return false; }
    if (SHAFTS.has(b.id)) { b.s = -1; delete b.f; VENTS.push({ ...rect(b), h: b.y1 / 100 }); }
    if (gone.has(b.g)) { any = true; return false; } return true;
  });
  if (!any) return;
  for (const g of SHEDS) {
    const n = g.w > 5 ? 2 : 1, len = g.L - 0.5, a = Math.atan2(g.uz, g.ux), P = (u, v) => [g.x + g.ux * u - g.uz * v, g.z + g.uz * u + g.ux * v]; // dwa biegi obok siebie: schody i schody ruchome
    for (let i = 0; i < n; i++) { const [x, z] = P(len / 2 + 0.45, (i - (n - 1) / 2) * (ENTRANCE_WIDTH - 0.2)); city.tiles[`${Math.floor(x / T)},${Math.floor(z / T)}`]?.props.push(PROP.METRO, Math.round(x * 100), Math.round(z * 100), Math.round(a * 1000), Math.round(len * 100)); }
    for (const k of [-1, 1]) { const v = k * (g.w / 2 + 0.05); city.solids.push({ id: 'szkło metra', y0: 0, y1: 3.5, rings: [[P(0, v - 0.08), P(g.L, v - 0.08), P(g.L, v + 0.08), P(0, v + 0.08)]] }); }
  }
}
const quad = ({ x, z, a, w, d }) => { const c = Math.cos(a), s = Math.sin(a); return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => [x + (u * c - v * s) / 2, z + (u * s + v * c) / 2]); };
