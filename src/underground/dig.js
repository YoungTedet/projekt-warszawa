// Porządki w danych miasta wokół otworów w ziemi: to, co stałoby w powietrzu nad schodami, znika; dochodzą ścieżki pieszych pod ziemią.
import { inRing, bounds, distToSegment } from '../geo/polygon.js';
import { underground, hasUnderground } from './plan.js';
import { LOW } from './przejscie.js';
import { toWorld } from '../landmarks/patelnia.js';

export function digUnderground(city) {
  if (!hasUnderground(city.bounds)) return;
  const holes = underground().levels.holes.filter((p) => !/^patelnia/.test(p.id)).map((p) => ({ r: p.ring, b: bounds(p.ring) }));
  const by = (x, z, m) => holes.some(({ r, b }) => x > b[0] - m && x < b[2] + m && z > b[1] - m && z < b[3] + m && (inRing(x, z, r) || r.some((a, i) => distToSegment(x, z, ...a, ...r[(i + 1) % r.length]) < m)));
  const strip = (list, n, m, o = 0) => { if (!list) return list; const out = []; for (let i = 0; i < list.length; i += n) if (!by(list[i + o] / 100, list[i + o + 1] / 100, m)) for (let j = 0; j < n; j++) out.push(list[i + j]); return out; };
  const near = (p, m) => { let n = 0; for (let i = 0; i < p.length; i += 2) if (by(p[i] / 100, p[i + 1] / 100, m)) n++; return n / (p.length / 2); };
  const ends = new Map();
  for (const t of Object.values(city.tiles)) {
    t.fences = (t.fences ?? []).filter((f) => near(f.p, 0.45) < 0.7);
    t.props = strip(t.props, 5, 0.9, 1); t.trees = strip(t.trees, 2, 1.2); t.lamps = strip(t.lamps, 3, 0.6); t.parkLamps = strip(t.parkLamps, 3, 0.6); t.signs = strip(t.signs, 4, 0.5); t.cars = strip(t.cars, 3, 2);
    if (t.covers) t.covers = strip(t.covers, 4, 0.6, 1); t.poles = strip(t.poles, 4, 0.4);
    t.paths = t.paths.filter((p) => !(p.k === 'f' && p.p.length === 4 && near(p.p, 0.3) > 0.7) && !(p.k === 'f' && p.p.length > 4 && near(p.p, 0) > 0.5));
    for (const p of t.paths) if (p.k === 'f') for (let i = 0; i < p.p.length; i += 2) ends.set(`${p.p[i]},${p.p[i + 1]}`, [p.p[i], p.p[i + 1]]);
  }
  const { levels } = underground(), last = (l) => l.at(-1);
  for (const line of LOW) {
    const p = line.map(([x, z]) => [Math.round(x * 100), Math.round(z * 100)]), [x, z] = last(p);
    if (levels.floor(x / 100, z / 100, 0.3) > -0.6) { let best = 200, to = null; for (const [a, b] of ends.values()) { const d = Math.hypot(a - x, b - z); if (d < best) { best = d; to = [a, b]; } } if (to) p[p.length - 1] = to; }
    (city.lowPaths ??= []).push({ k: 'f', w: 300, p: p.flat() });
  }
  city.lowPaths.push({ k: 'f', w: 300, p: [toWorld(19, 42.4), LOW[0][0]].flat().map((v) => Math.round(v * 100)) }); // przedsionek patelni → korytarz
}
