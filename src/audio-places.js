import { unpack } from './data/load.js';
import { distToSegment, inPolygon } from './geo/polygon.js';
import { hasZagroda, toLocal, SLAB, OUTLINE } from './skate/zagroda.js';

// Co jest pod stopami i jak zielona jest okolica. Kolejność jak w ground.js: tory nad jezdnią, jezdnia nad chodnikiem, chodnik nad trawą.
const CELL = 24, RANK = { szyna: 5, asfalt: 4, chodnik: 3, kostka: 2, trawa: 1 };
export class Places {
  constructor(city) {
    this.deski = (city.deski ?? []).map((d) => ({ ...d, c: Math.cos(d.a), s: Math.sin(d.a) })); // drewno położone przez spoty: { x, z, a, len, w }
    this.cells = new Map(); this.green = new Map(); this.park = hasZagroda(city.bounds);
    const put = (x0, z0, x1, z1, it) => { for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const k = i * 4099 + j; if (!this.cells.has(k)) this.cells.set(k, []); this.cells.get(k).push(it); } };
    const line = (f, h, kind) => { const p = unpack(f); for (let i = 1; i < p.length; i++) { const s = [...p[i - 1], ...p[i]]; put(Math.min(s[0], s[2]) - h, Math.min(s[1], s[3]) - h, Math.max(s[0], s[2]) + h, Math.max(s[1], s[3]) + h, { kind, s, h }); } };
    for (const t of Object.values(city.tiles)) {
      for (const r of t.roads) line(r.p, r.w / 200, 'asfalt'); for (const r of t.rails) line(r, 0.85, 'szyna'); for (const p of t.paths) line(p.p, p.w / 200, p.k === 'c' ? 'asfalt' : 'chodnik');
      for (const a of t.areas) { const kind = { grass: 'trawa', pitch: 'trawa', plaza: 'kostka', parking: 'asfalt' }[a.k]; if (!kind) continue; const r = a.r.map(unpack), xs = r[0].map((p) => p[0]), zs = r[0].map((p) => p[1]); put(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), { kind: a.k === 'parking' ? 'kostka' : kind, r }); }
      for (let i = 0; i < t.trees.length; i += 2) { const k = Math.floor(t.trees[i] / 4000) * 4099 + Math.floor(t.trees[i + 1] / 4000); this.green.set(k, (this.green.get(k) || 0) + 1); }
    }
  }
  at(x, z) {
    if (this.plyta?.(x, z)) return 'drewno'; // drewniana płyta położona przez gracza
    for (const d of this.deski) { const u = (x - d.x) * d.c + (z - d.z) * d.s, v = (z - d.z) * d.c - (x - d.x) * d.s; if (Math.abs(u) < d.len / 2 && Math.abs(v) < d.w / 2) return d.co ?? 'drewno'; }
    if (this.park && inPolygon(x, z, [OUTLINE])) { const [u, v] = toLocal(x, z); return u > SLAB.u0 && u < SLAB.u1 && v > SLAB.v0 && v < SLAB.v1 ? 'beton' : 'drewno'; }
    let best = 'plyty', rank = 0; for (const c of this.cells.get(Math.floor(x / CELL) * 4099 + Math.floor(z / CELL)) ?? []) { const k = RANK[c.kind]; if (k > rank && (c.s ? distToSegment(x, z, ...c.s) < c.h : inPolygon(x, z, c.r))) { rank = k; best = c.kind; } } return best;
  }
  // Zieleń w promieniu ok. 60 m, 0…1.
  trees(x, z) { let n = 0; const i = Math.floor(x / 40), j = Math.floor(z / 40); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) n += this.green.get((i + a) * 4099 + j + b) || 0; return Math.min(1, n / 45); }
}
