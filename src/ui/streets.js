import { unpack } from '../data/load.js';
import { distToSegment, inRing } from '../geo/polygon.js';

// Nazwa najbliższej ulicy. Odległość liczona od krawędzi jezdni; obecna nazwa ma lekką przewagę, żeby nie migała.
export class StreetIndex {
  constructor(city, cell = 60) {
    this.cell = cell; this.map = new Map(); this.current = '';
    this.squares = Object.values(city.tiles).flatMap((t) => t.squares ?? []).map((q) => ({ n: q.n, r: unpack(q.r) }));
    for (const t of Object.values(city.tiles)) for (const l of [...t.roads, ...t.paths]) {
      if (!l.n) continue;
      const p = unpack(l.p);
      for (let i = 1; i < p.length; i++) this.add({ n: l.n, h: l.w / 200, s: [...p[i - 1], ...p[i]] });
    }
  }
  add(e) {
    const [ax, az, bx, bz] = e.s, c = this.cell;
    for (let i = Math.floor((Math.min(ax, bx) - c) / c); i <= Math.floor((Math.max(ax, bx) + c) / c); i++)
      for (let j = Math.floor((Math.min(az, bz) - c) / c); j <= Math.floor((Math.max(az, bz) + c) / c); j++) {
        const k = `${i},${j}`;
        if (!this.map.has(k)) this.map.set(k, []);
        this.map.get(k).push(e);
      }
  }
  at(x, z) {
    let best = '', bd = 60;
    for (const e of this.map.get(`${Math.floor(x / this.cell)},${Math.floor(z / this.cell)}`) ?? []) {
      const d = distToSegment(x, z, ...e.s) - e.h - (e.n === this.current ? 3 : 0);
      if (d < bd) { bd = d; best = e.n; }
    }
    // Na placu, z dala od jezdni, ważniejsza jest nazwa placu.
    if (bd > 6) best = this.squares.find((q) => inRing(x, z, q.r))?.n ?? best;
    if (!best) { // daleko od ulic: najbliższy plac do 120 m
      let sd = 120;
      for (const q of this.squares) q.r.forEach((p, i) => {
        const d = distToSegment(x, z, ...p, ...q.r[(i + 1) % q.r.length]);
        if (d < sd) { sd = d; best = q.n; }
      });
    }
    return (this.current = best);
  }
}
