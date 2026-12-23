import { Crowd } from './crowd.js';
import { readProps, readSlabs, PROP } from '../data/props.js';
import { inPolygon } from '../geo/polygon.js';

const POOL = 90, RANGE = 120;
const rnd = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };

// Ludzie, którzy nie idą: goście ogródków i czekający na przystankach. Stała pula postaci obsadza miejsca najbliższe graczowi.
export class Idlers {
  constructor(scene, city) {
    this.spots = [];
    const slabs = Object.values(city.tiles).flatMap((t) => readSlabs(t.slabs)), floor = (x, z) => slabs.find((q) => inPolygon(x, z, [q.ring]))?.h ?? 0;
    for (const t of Object.values(city.tiles)) for (const p of readProps(t.props)) {
      if (p.type === PROP.CAFE) for (let k = 0; k < 4; k++) {
        if (rnd(p.x + k, p.z) > 0.42) continue;
        const f = p.a - (k * Math.PI) / 2 - Math.PI / 4; this.spots.push({ x: p.x + Math.cos(f) * 0.68, z: p.z + Math.sin(f) * 0.68, ang: f + Math.PI, sit: true });
      }
      if (p.type === PROP.SHELTER) for (let k = 0, n = 2 + Math.floor(rnd(p.x, p.z) * 4); k < n; k++) {
        const base = floor(p.x, p.z), u = (rnd(p.x + k, 3) - 0.5) * 6, v = 0.7 + rnd(p.z + k, 5) * 1.1, c = Math.cos(p.a), s = Math.sin(p.a); // przód wiaty to lokalna oś +z
        const x = p.x + u * c - v * s, z = p.z + u * s + v * c, y = floor(x + Math.sign(-s) * 0.2, z + Math.sign(c) * 0.2);
        if (y === base) this.spots.push({ x, z, y, ang: p.a + Math.PI / 2 + (rnd(k, p.x) - 0.5) * 2.4, sit: false });
      }
      if (p.type === PROP.BENCH && rnd(p.x, p.z) < 0.3) this.spots.push({ x: p.x, z: p.z, ang: p.a + (rnd(p.z, 1) > 0.5 ? 1 : -1) * Math.PI / 2, sit: true });
    }
    this.people = Array.from({ length: POOL }, (_, i) => ({ x: 0, y: 0, z: 0, ang: 0, v: 0, phase: 0, tall: 0.94 + rnd(i, 9) * 0.12, seed: rnd(i, 7), live: false, spot: null }));
    this.crowd = new Crowd(scene, this.people); this.crowd.update();
  }
  refresh(x, z) {
    const want = new Set(this.spots.map((s) => [Math.hypot(s.x - x, s.z - z), s]).filter((q) => q[0] < RANGE).sort((a, b) => a[0] - b[0]).slice(0, POOL).map((q) => q[1]));
    const free = []; let changed = false;
    for (const p of this.people) if (p.spot && want.has(p.spot)) want.delete(p.spot); else free.push(p);
    for (const p of free) { const s = want.values().next().value; if (s) want.delete(s); if (s || p.live) changed = true; p.spot = s ?? null; p.live = !!s; if (s) Object.assign(p, { x: s.x, y: s.y ?? 0, z: s.z, ang: s.ang, v: s.sit ? -1 : 0 }); }
    if (changed) this.crowd.update();
  }
}
