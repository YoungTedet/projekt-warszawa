// Kolizje 2,5D: krawędzie brył w siatce przestrzennej. Bez three.js, działa też w Node (tester).
import { carSolid } from '../data/furniture.js';
import { fountains, fountainSolids, COPING } from '../data/fountains.js';
import { readProps, propSolid, fenceSolids, readSlabs, slabHeight } from '../data/props.js';
import { zagrodaSolids, hasZagroda } from '../skate/zagroda.js';
import { patelniaSolids, hasPatelnia } from '../landmarks/patelnia.js';
import { yardSolids } from '../data/podworka.js';
import { splitGate } from '../data/bramy.js';
import { inPolygon, bounds } from '../geo/polygon.js';
import { underground, hasUnderground } from '../underground/plan.js';
import { wallSolids } from '../underground/levels.js';

const CELL = 8;
const STEP_UP = 0.4; // na tyle niskie rzeczy po prostu się wchodzi

export class CollisionWorld {
  constructor(box) { this.box = box; this.cells = new Map(); this.solids = []; }

  static fromCity(city) {
    const w = new CollisionWorld(city.bounds);
    for (const t of Object.values(city.tiles)) for (const b of t.buildings) {
      const rings = b.r.map((f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; });
      if (b.gaps) { for (const s of splitGate(b, rings[0])) w.add(s); continue; } // otwarta brama
      w.add({ id: b.id, rings, y0: b.y0 / 100, y1: (b.y1 - (b.rh || 0)) / 100, canopy: !!b.k });
    }
    for (const t of Object.values(city.tiles)) for (let i = 0; i < (t.cars?.length ?? 0); i += 3) w.add(carSolid(t.cars[i] / 100, t.cars[i + 1] / 100, t.cars[i + 2] / 1000, 'auto'));
    const slabs = Object.values(city.tiles).flatMap((t) => readSlabs(t.slabs));
    for (const t of Object.values(city.tiles)) for (const p of readProps(t.props)) { const q = propSolid(p); 
      // mebel na peronie albo tuż przy nim liczymy od poziomu peronu, żeby nie dało się z peronu wejść na ławkę
      const spots = [[p.x, p.z]], r = q.rings[0];
      r.forEach(([ax, az], k) => { const [bx, bz] = r[(k + 1) % r.length], nx = (ax + bx) / 2 - p.x, nz = (az + bz) / 2 - p.z, n = 0.35 / (Math.hypot(nx, nz) || 1); for (const t of [0.05, 0.5, 0.95]) spots.push([ax + (bx - ax) * t + nx * n, az + (bz - az) * t + nz * n]); });
      q.y1 += Math.max(...spots.map(([x, z]) => slabHeight(slabs, x, z)));
      w.add(q);
    }
    for (const t of Object.values(city.tiles)) {
      for (const f of t.fences ?? []) for (const s of fenceSolids(f)) w.add(s);
      for (const s of readSlabs(t.slabs)) w.add({ id: 'peron', rings: [s.ring], y0: 0, y1: s.h });
    }
    for (const s of fountainSolids(city)) w.add(s); w.pools = fountains(city);
    for (const s of yardSolids(city)) w.add(s);
    for (const s of city.solids ?? []) w.add(s); // pomosty wiaduktów i inne bryły bez siatki
    if (hasZagroda(city.bounds)) for (const s of zagrodaSolids()) w.add(s);
    if (hasPatelnia(city.bounds)) for (const s of patelniaSolids()) w.add(s);
    if (hasUnderground(city.bounds)) { const u = underground(); w.under = u.levels; for (const s of [...wallSolids(u.levels), ...u.solids]) w.add(s); }
    return w;
  }

  cell(i, j) {
    const k = i * 100003 + j;
    let c = this.cells.get(k);
    if (!c) this.cells.set(k, (c = { edges: [], solids: [] }));
    return c;
  }
  // solid: { id, rings: [[x,z]…][], y0, y1, canopy?, ramp?, line?, off? }; ramp(x, z) = wysokość pochyłej powierzchni, y1 = jej szczyt;
  // line: ściana bez grubości, jeden odcinek; off: chwilowo bez kolizji (otwarte drzwi, bramka)
  add(s) {
    const [x0, z0, x1, z1] = bounds(s.rings[0]);
    this.solids.push(s);
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) this.cell(i, j).solids.push(s);
    if (s.canopy) return; // wiata nie ma ścian
    for (const r of s.rings) r.forEach((a, k) => {
      if (s.line && k) return;
      const b = r[(k + 1) % r.length], e = { ax: a[0], az: a[1], bx: b[0], bz: b[1], s };
      const i0 = Math.floor((Math.min(a[0], b[0]) - 1) / CELL), i1 = Math.floor((Math.max(a[0], b[0]) + 1) / CELL);
      const j0 = Math.floor((Math.min(a[1], b[1]) - 1) / CELL), j1 = Math.floor((Math.max(a[1], b[1]) + 1) / CELL);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) this.cell(i, j).edges.push(e);
    });
  }
  near(x, z) { return this.cells.get(Math.floor(x / CELL) * 100003 + Math.floor(z / CELL)); }
  static blocks(s, y, h, step = STEP_UP) { return !s.off && s.y0 < y + h && s.y1 > y + step; }

  // Rampa blokuje tylko z boku: krawędź jest ścianą, gdy środek stoi poza rampą, a powierzchnia w tym miejscu wystaje ponad krok.
  static wall(e, q, x, z, y, h, step) { return CollisionWorld.blocks(e.s, y, h, step) && (!e.s.ramp || (e.s.ramp(q.x, q.z) > y + step && !inPolygon(x, z, e.s.rings))); }

  // Czy walec (środek x,z, stopy y) w coś wchodzi? margin > 0 łagodzi test.
  hits(x, z, y, r, h, margin = 0, step = STEP_UP) {
    const c = this.near(x, z);
    if (!c) return false;
    for (const s of c.solids) if (!s.canopy && CollisionWorld.blocks(s, y, h, step) && inPolygon(x, z, s.rings) && (!s.ramp || s.ramp(x, z) > y + Math.max(step, 0.35))) return true;
    const lim = (r - margin) ** 2;
    for (const e of c.edges) { if (!CollisionWorld.blocks(e.s, y, h, step)) continue; const q = closest(e, x, z); if (q.d2 < lim && CollisionWorld.wall(e, q, x, z, y, h, step)) return true; }
    return false;
  }

  // Przesuwa walec o (dx,dz) z poślizgiem wzdłuż ścian. Kroki krótsze niż promień wykluczają przeskoczenie ściany.
  move(p, dx, dz, y, r, h, step = STEP_UP) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (r * 0.6)));
    for (let k = 0; k < n; k++) {
      let x = p.x + dx / n, z = p.z + dz / n;
      for (let it = 0; it < 5; it++) {
        const c = this.near(x, z);
        let best = null, bd = r * r - 1e-6;
        if (c) for (const e of c.edges) {
          if (!CollisionWorld.blocks(e.s, y, h, step)) continue;
          const q = closest(e, x, z);
          if (q.d2 < bd && CollisionWorld.wall(e, q, x, z, y, h, step)) { bd = q.d2; best = q; }
        }
        if (!best) break;
        const d = Math.sqrt(best.d2) || 1e-6, push = (r - d + 1e-4) / d;
        x += (x - best.x) * push; z += (z - best.z) * push;
      }
      x = Math.min(this.box.maxX, Math.max(this.box.minX, x));
      z = Math.min(this.box.maxZ, Math.max(this.box.minZ, z));
      if (this.hits(x, z, y, r, h, 0.02, step)) return; // ciasny narożnik: zostajemy na ostatniej dobrej pozycji
      p.x = x; p.z = z;
    }
  }

  // Najwyższa powierzchnia pod stopami, nie wyżej niż krok (ziemia = 0, dachy po wylądowaniu z lotu, podłogi podziemi).
  // Ziemia nie liczy się w otworze ani komuś, kto już jest pod nią.
  floor(x, z, y, step = STEP_UP) {
    const list = this.near(x, z)?.solids ?? [], low = this.under?.at(x, z), top = y + Math.max(step, 0.3); let f = y > -0.6 && !low?.some((p) => p.sky) ? 0 : -Infinity;
    for (const s of list) if (s.pit && inPolygon(x, z, s.rings)) f = -s.pit; // niecka skateparku
    if (low?.length) f = Math.max(f, this.under.floor(x, z, y, Math.max(step, 0.3)));
    for (const s of list) {
      if (s.pit || s.off || s.y1 <= f || s.line) continue;
      if (s.ramp) { if (s.y0 <= y + step && inPolygon(x, z, s.rings)) { const r = s.ramp(x, z); if (r > f && r <= top) f = r; } } else if (s.y1 <= y + step && inPolygon(x, z, s.rings)) f = s.y1;
    }
    return f === -Infinity ? Math.min(y, 0) : f; // pod ziemią poza podłogą (nie powinno się zdarzyć): zostaje na swojej wysokości zamiast spadać
  }
  // Nachylenie rampy pod stopami [dh/dx, dh/dz]; null na płaskim.
  slope(x, z, y) {
    for (const s of this.near(x, z)?.solids ?? []) if (s.ramp && inPolygon(x, z, s.rings) && Math.abs(s.ramp(x, z) - y) < 0.12) { const e = 0.03; return [(s.ramp(x + e, z) - s.ramp(x - e, z)) / (2 * e), (s.ramp(x, z + e) - s.ramp(x, z - e)) / (2 * e), s.coping]; }
    return this.under?.slope(x, z, y) ?? null;
  }
  // Woda w fontannie: wewnątrz cembrowiny.
  water(x, z) { return (this.pools ?? []).some((f) => Math.hypot(x - f.x, z - f.z) < f.r - COPING - 0.1 && inPolygon(x, z, [f.ring])); }

  // y < 0: szuka miejsca na podłodze podziemi leżącej na tej wysokości.
  findFree(x, z, r = 0.4, h = 1.8, y = 0) {
    const stands = (a, b) => y > -0.5 || Math.abs((this.under?.floor(a, b, y, 0.6) ?? 0) - y) < 0.7;
    const B = this.box;
    x = Math.min(B.maxX - 1, Math.max(B.minX + 1, x)); z = Math.min(B.maxZ - 1, Math.max(B.minZ + 1, z));
    for (let d = 0; d < 80; d += 0.75) for (let k = 0, n = Math.max(1, Math.ceil(d * 4)); k < n; k++) {
      const t = (k / n) * Math.PI * 2, px = x + Math.cos(t) * d, pz = z + Math.sin(t) * d;
      if (px > B.minX && px < B.maxX && pz > B.minZ && pz < B.maxZ && stands(px, pz) && !this.hits(px, pz, Math.min(y, 0), r, h)) return { x: px, z: pz };
    }
    return { x, z };
  }
}

function closest(e, x, z) {
  const dx = e.bx - e.ax, dz = e.bz - e.az, t = Math.max(0, Math.min(1, ((x - e.ax) * dx + (z - e.az) * dz) / (dx * dx + dz * dz)));
  const qx = e.ax + dx * t, qz = e.az + dz * t;
  return { x: qx, z: qz, d2: (x - qx) ** 2 + (z - qz) ** 2 };
}
