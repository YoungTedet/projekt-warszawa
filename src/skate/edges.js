// Wszystkie krawędzie do ślizgu w mieście: poręcze, ławki, perony, skatepark, a także niskie murki, cokoły i cembrowiny fontann.
import { readProps, propEdges, readSlabs, slabEdges, FENCE_WIDTH } from '../data/props.js';
import { fountains } from '../data/fountains.js';
import { zagrodaEdges, hasZagroda } from './zagroda.js';

const LOW = 0.25, HIGH = 0.8, PIECE = 16; // wysokości, na które da się wskoczyć; długie krawędzie dzielimy, a ślizg sam przechodzi na następny kawałek
const cut = (e) => { const dx = e.bx - e.ax, dz = e.bz - e.az, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / PIECE)); return Array.from({ length: n }, (_, i) => ({ ...e, ax: e.ax + (dx * i) / n, az: e.az + (dz * i) / n, bx: e.ax + (dx * (i + 1)) / n, bz: e.az + (dz * (i + 1)) / n })); };
const around = (ring, y, min) => ring.map((a, i) => [a, ring[(i + 1) % ring.length]]).filter(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]) > min).map(([a, b]) => ({ ax: a[0], az: a[1], bx: b[0], bz: b[1], y, rail: false }));
const pairs = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; };
const ok = (h) => h >= LOW && h <= HIGH;

function wallEdges(city) {
  const out = [];
  for (const t of Object.values(city.tiles)) {
    for (const b of t.buildings) if (!(b.y0 > 0) && !b.k && !b.pit && !b.ramp && ok(b.y1 / 100)) out.push(...around(pairs(b.r[0]), b.y1 / 100, 1.5));
    for (const f of t.fences ?? []) if (f.k === 'w' && ok(f.h / 100)) { const p = pairs(f.p), w = FENCE_WIDTH.w / 2;
      for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) continue; const nx = (-(b[1] - a[1]) / L) * w, nz = ((b[0] - a[0]) / L) * w; for (const s of [-1, 1]) out.push({ ax: a[0] + nx * s, az: a[1] + nz * s, bx: b[0] + nx * s, bz: b[1] + nz * s, y: f.h / 100, rail: false }); } }
  }
  for (const s of city.solids ?? []) if (s.y0 === 0 && !s.ramp && !s.pit && ok(s.y1)) out.push(...around(s.rings[0], s.y1, 1.5));
  for (const f of fountains(city)) out.push(...around(f.ring, 0.5, 0.05));
  return out;
}

export function cityEdges(city, world, kerbs = null) {
  const base = [...Object.values(city.tiles).flatMap((t) => [...readProps(t.props).flatMap(propEdges), ...readSlabs(t.slabs).flatMap(slabEdges)]), ...(hasZagroda(city.bounds) ? zagrodaEdges() : [])];
  // Krawędź przy ścianie albo pod inną bryłą odpada, bo w ślizgu nie liczymy kolizji.
  const free = (e) => [0.02, 0.25, 0.5, 0.75, 0.98].every((k) => !world.hits(e.ax + (e.bx - e.ax) * k, e.az + (e.bz - e.az) * k, e.y, 0.16, 1.7, 0, 0.5));
  return [...base.flatMap(cut), ...wallEdges(city).flatMap(cut).filter((e) => !world || free(e)), ...(kerbs?.edges().flatMap(cut) ?? [])];
}
