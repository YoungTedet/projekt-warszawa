// Ruchome wyposażenie placu Centralnego i placu Defilad, którego nie ma w OSM: fotele przy trawnikach, leżaki, poidełka, linowe ogrodzenia,
// granitowe słupy z planem dawnych ulic i czerwony napis. Wygląd ze zdjęć z 2025 r., rozmieszczenie przybliżone (docs/referencje-wschod.md).
// Tu tylko dane i kolizje; siatki buduje decor/plac-meble.js.
import { inPolygon } from '../geo/polygon.js';
import { CANDELABRA, RING_BENCHES, BOULDERS, TRIBUNE } from './muzeum-sztuki.js';

export const MEBLE = { chairs: [], deck: [], taps: [], pillars: [], ropes: [], letters: null };
const PILLARS = [[193.5, -51.5, 70], [137.5, -57, 70], [226, -62.5, 70]], TAPS = [[118, -60.5], [207.5, -37.5]], LETTERS = { x: 88.5, z: -47, a: 70 };
const DECK = [[98, -46], [100.5, -44.5], [96.5, -42.4], [106, -50], [70, -28], [72.6, -27], [67.8, -25.4], [84, -22], [86.4, -21.2], [163.5, -40.4], [165.2, -40.9], [186, -86.5], [188.3, -85.6]];

export function furnishPlac(city) {
  for (const k of ['chairs', 'deck', 'taps', 'pillars', 'ropes']) MEBLE[k].length = 0; MEBLE.letters = null;
  const T = city.tileSize, tiles = []; for (let i = Math.floor(40 / T) - 1; i <= Math.floor(262 / T); i++) for (let j = Math.floor(-125 / T); j <= Math.floor(45 / T); j++) if (city.tiles[`${i},${j}`]) tiles.push(city.tiles[`${i},${j}`]);
  if (!city.tiles[`${Math.floor(TRIBUNE.x / T)},${Math.floor(TRIBUNE.z / T)}`]) return; // plac poza pobranym obszarem
  const ring = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; }, taken = [];
  const every = (list, n, r) => { for (let i = 0; i < (list?.length ?? 0); i += n) taken.push([list[i] / 100, list[i + 1] / 100, r]); };
  for (const t of tiles) { every(t.trees, 2, 0.9); every(t.parkLamps, 3, 0.8); for (let i = 0; i < (t.props?.length ?? 0); i += 5) taken.push([t.props[i + 1] / 100, t.props[i + 2] / 100, Math.max(1, t.props[i + 4] / 200)]); }
  for (const [x, z] of CANDELABRA) taken.push([x, z, 1.6]); for (const [x, z] of RING_BENCHES) taken.push([x, z, 2.2]); for (const [x, z] of BOULDERS) taken.push([x, z, 1.2]);
  const free = (x, z, m) => !taken.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + m), lawns = tiles.flatMap((t) => t.areas.filter((a) => a.k === 'grass').map((a) => a.r.map(ring))), onLawn = (x, z) => lawns.some((r) => inPolygon(x, z, r));
  const solids = (city.solids ??= []), box = (id, x, z, h, w) => solids.push({ id, y0: 0, y1: h, rings: [[[x - w, z - w], [x + w, z - w], [x + w, z + w], [x - w, z + w]]] });
  const spot = (x, z, m) => { for (let k = 0; k < 40; k++) { const a = k * 2.4, r = 0.35 * Math.sqrt(k), p = [x + Math.cos(a) * r, z + Math.sin(a) * r]; if (free(...p, m) && !onLawn(...p)) return p; } return null; };

  for (const [x, z, a] of PILLARS) { const p = spot(x, z, 0.8); if (!p) continue; MEBLE.pillars.push([...p, a]); taken.push([...p, 0.8]); box('słup', ...p, 3.1, 0.32); }
  for (const [x, z] of TAPS) { const p = spot(x, z, 0.6); if (!p) continue; MEBLE.taps.push(p); taken.push([...p, 0.6]); box('poidełko', ...p, 1, 0.24); }
  { const p = spot(LETTERS.x, LETTERS.z, 1.2); if (p) { MEBLE.letters = { x: p[0], z: p[1], a: LETTERS.a }; const A = (LETTERS.a * Math.PI) / 180; for (const u of [-3.6, 0, 3.6]) { const q = [p[0] + Math.cos(A) * u, p[1] + Math.sin(A) * u]; taken.push([...q, 1.6]); box('napis', ...q, 1.6, 0.14); } } }
  DECK.forEach(([x, z], i) => { const p = spot(x, z, 0.7); if (!p) return; MEBLE.deck.push([...p, 1.9 + ((i * 37) % 11) * 0.12, i % 3]); taken.push([...p, 0.7]); box('leżak', ...p, 0.8, 0.35); });

  // Fotele po dwa, trzy przy krawędziach dużych trawników, zwrócone do zieleni; lina na słupkach przy trzech z nich.
  const plaza = (x, z) => x > 100 && x < 240 && z > -100 && z < 8, area = (r) => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  const big = lawns.filter((r) => area(r[0]) > 300 && plaza(...r[0][0]));
  big.forEach(([r], k) => {
    const sign = r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1; let left = 9 + (k % 3) * 5, n = 0;
    r.forEach((p, i) => {
      const q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.01) return; const d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], o = [d[1] * sign, -d[0] * sign];
      for (; left < L; left += 24) {
        for (let j = 0; j < 2 + (n % 2); j++) { const s = left + (j - 0.6) * 1.25, w = 1.0 + (j % 2) * 0.35, x = p[0] + d[0] * s + o[0] * w, z = p[1] + d[1] * s + o[1] * w; if (!free(x, z, 0.65) || onLawn(x, z) || !plaza(x, z)) continue; MEBLE.chairs.push([x, z, Math.atan2(-o[1], -o[0]) + (((n * 13 + j * 7) % 9) - 4) * 0.12]); taken.push([x, z, 0.55]); box('fotel', x, z, 0.8, 0.3); }
        n++;
      }
      left -= L;
    });
    if (k % 2 === 0 && MEBLE.ropes.length < 3) { // punkty liny co ok. 3 m, 0,35 m od krawędzi trawnika
      const pts = []; let run = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.01) return; const o = [((q[1] - p[1]) / L) * -sign, (-(q[0] - p[0]) / L) * -sign]; for (; run < L; run += 3) pts.push([p[0] + ((q[0] - p[0]) * run) / L + o[0] * 0.35, p[1] + ((q[1] - p[1]) * run) / L + o[1] * 0.35]); run -= L; });
      if (pts.length > 6) MEBLE.ropes.push(pts);
    }
  });
}
