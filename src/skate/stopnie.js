// Krawędzie stopni: każdy stopień schodów to osobna krawędź do ślizgu. Bez three.js.
// Schody z brył (Pałac, trybuna, spoty) mają prawdziwe stopnie i krawędzie czytamy z ich obrysów. Biegi podziemi i schody hali Dworca są dla kolizji
// pochylnią, więc krawędzie liczymy tak samo, jak rysują je render.js, metro-build.js i decor/{patelnia,dworzec-hala}.js: stopień i zaczyna się po i/n biegu i leży (i + 1)/n wyżej.
import { onStairs } from './stand.js';
import { HALL, STAIRS as HALL_STAIRS, DECK, toWorld as hallWorld } from '../landmarks/dworzec-hala.js';

export const STEP = { min: 0.07, max: 0.31, short: 0.9, deep: 0.45, rail: 0.35, angle: 0.7 };
// min–max: wysokość stopnia; short: najkrótsza krawędź; deep: płytszy stopień ma za plecami następny, więc w poprzek mieści się tylko koniec deski;
// rail: odstęp od poręczy, która przecina stopnie; angle: najostrzejszy najazd łapany przez lock.js (rad)

const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const edge = (step, a, b, y, wall = 0) => ({ place: 'stopień', step, ax: a[0], az: a[1], bx: b[0], bz: b[1], y, rail: false, ...(wall ? { wall } : {}) });

// Bieg od lo (dół) do hi (góra), szeroki na [w0, w1] w poprzek. wall = −1: wyższy stopień leży po lewej, patrząc od a do b.
function run(step, lo, hi, w0, w1, y0, y1, n) {
  const L = len(lo, hi), ux = (hi[0] - lo[0]) / L, uz = (hi[1] - lo[1]) / L, at = (t, o) => [lo[0] + ux * t - uz * o, lo[1] + uz * t + ux * o];
  return Array.from({ length: n }, (_, i) => edge(step, at((L * i) / n, w0), at((L * i) / n, w1), y0 + ((y1 - y0) * (i + 1)) / n, i < n - 1 && L / n < STEP.deep ? -1 : 0));
}

function runs(world, city) {
  const out = [], B = city.bounds;
  for (const p of world.under?.pieces ?? []) if (p.ramp?.n && !p.ramp.carry) {
    const { lo, hi, y1, n } = p.ramp, L = len(lo, hi), o = p.ring.map(([x, z]) => (-(x - lo[0]) * (hi[1] - lo[1]) + (z - lo[1]) * (hi[0] - lo[0])) / L); out.push(...run(p.id, lo, hi, Math.min(...o), Math.max(...o), p.y, y1, n));
  }
  if (HALL.x > B.minX && HALL.x < B.maxX && HALL.z > B.minZ && HALL.z < B.maxZ) for (const t of HALL_STAIRS) {
    const flight = (a, b, w, y0, y1, n) => { const lo = hallWorld(...a), hi = hallWorld(...b); out.push(...run('schody hali', lo, hi, -w / 2, w / 2, y0, y1, n)); }, u = (t.u0 + t.u1) / 2, v = ((t.vb + t.vc) / 2) * t.s;
    flight([u, t.va * t.s], [u, t.vb * t.s], t.u1 - t.u0, 0, t.mid, 12); flight([t.u1, v], [t.u2, v], t.vc - t.vb, t.mid, DECK, 18);
  }
  return out;
}

// Stopnie z brył. Górny podest nie ma znacznika `stairs`, ale jego krawędź nad pierwszym stopniem też się liczy.
function solids(world) {
  const out = [], close = (x, z) => world.near(x, z)?.solids.some((q) => q.stairs) || world.under?.at(x, z)?.length; // bez schodów obok nie ma czego liczyć
  for (const s of world.solids) {
    if (s.canopy || s.ramp || s.line || s.pit || s.off || !(s.y1 > STEP.min && s.y1 < 8)) continue; const R = s.rings[0], own = s.stairs || /taras/.test(s.id);
    for (let i = 0; i < R.length; i++) {
      const a = R[i], b = R[(i + 1) % R.length], L = len(a, b); if (L < STEP.short) continue; const nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
      const low = (k) => [0.1, 0.3, 0.5, 0.7, 0.9].some((t) => { // k = 1: niżej jest po prawej, patrząc od a do b
        const x = a[0] + (b[0] - a[0]) * t + nx * k * 0.12, z = a[1] + (b[1] - a[1]) * t + nz * k * 0.12; if (!own && !close(x, z)) return false; const f = world.floor(x, z, s.y1, 0.02), d = s.y1 - f; return d > STEP.min && d < STEP.max && (own || world.stairs(x, z, f)) && !world.hits(x, z, s.y1, 0.02, 1.2, 0, 0.02);
      }), k = low(1) ? 1 : low(-1) ? -1 : 0; if (!k) continue;
      const back = [0.25, 0.5, 0.75].some((t) => world.floor(a[0] + (b[0] - a[0]) * t - nx * k * STEP.deep, a[1] + (b[1] - a[1]) * t - nz * k * STEP.deep, s.y1, STEP.max) > s.y1 + STEP.min); // następny stopień tuż za krawędzią
      out.push(edge(s.id.split('/')[0], a, b, s.y1, back ? -k : 0));
    }
  }
  return out;
}

// Poręcz pośrodku szerokich schodów dzieli stopień na dwa, a przy boku go skraca.
function split(e, rails) {
  const L = Math.hypot(e.bx - e.ax, e.bz - e.az), ux = (e.bx - e.ax) / L, uz = (e.bz - e.az) / L, at = (t) => [e.ax + ux * t, e.az + uz * t], cuts = [];
  for (const r of rails) {
    const dx = r.bx - r.ax, dz = r.bz - r.az, D = ux * dz - uz * dx; if (Math.abs(D) < 0.3 * Math.hypot(dx, dz)) continue;
    const t = ((r.ax - e.ax) * dz - (r.az - e.az) * dx) / D, k = ((r.ax - e.ax) * uz - (r.az - e.az) * ux) / D; if (k < -0.02 || k > 1.02 || t < -STEP.rail || t > L + STEP.rail) continue;
    const h = r.y + ((r.y2 ?? r.y) - r.y) * k - e.y; if (h > 0.3 && h < 1.4) cuts.push(t);
  }
  cuts.sort((a, b) => a - b); const out = []; let from = 0; for (const t of [...cuts, L + STEP.rail]) { const to = Math.min(L, t - STEP.rail); if (to - from >= STEP.short) { const [a, b] = [at(from), at(to)]; out.push({ ...e, ax: a[0], az: a[1], bx: b[0], bz: b[1] }); } from = Math.max(from, t + STEP.rail); }
  return out;
}

export function stepEdges(city, world, rails = []) {
  if (!world.stairs) return [];
  const all = [...runs(world, city), ...solids(world)].filter((e) => Math.hypot(e.bx - e.ax, e.bz - e.az) >= STEP.short), near = rails.map((r) => [Math.min(r.ax, r.bx) - 1, Math.min(r.az, r.bz) - 1, Math.max(r.ax, r.bx) + 1, Math.max(r.az, r.bz) + 1, r]);
  return all.flatMap((e) => { const x0 = Math.min(e.ax, e.bx), x1 = Math.max(e.ax, e.bx), z0 = Math.min(e.az, e.bz), z1 = Math.max(e.az, e.bz); return split(e, near.filter((q) => q[0] < x1 && q[2] > x0 && q[1] < z1 && q[3] > z0).map((q) => q[4])); });
}

// Zeskok ze stopnia: najłagodniejszy lot, który kończy się poza schodami i ma dokąd odjechać. k: −1 lub 1 = strona względem kierunku jazdy, vy: najmniejsze wybicie.
// straight: sprawdza tylko lot na wprost. Zwraca { dir, v, vy } albo null, gdy schody są za długie, żeby zeskoczyć z nich jednym lotem.
const G = 9.4, DT = 1 / 30, VY = [0, 0.6, 1.2, 1.8, 2.5], SIDE = [0, 0.7, 1.15, 1.6, 2.05, 2.5, 2.95];
export function hopOff(world, s, k, { vy: least = 0.6, radius = 0.3, straight = false } = {}) {
  const fx = -Math.sin(s.dir), fz = -Math.cos(s.dir), rx = Math.cos(s.dir) * k, rz = -Math.sin(s.dir) * k;
  for (const up of straight ? [0] : VY) for (const side of straight ? [0] : SIDE) for (const go of straight ? [1] : [1, 0.6]) {
    const v = Math.max(1, s.v * go), mx = fx * v + rx * side, mz = fz * v + rz * side, V = Math.hypot(mx, mz); let { x, y, z } = s, w = least + up, ok = null; if (w > Math.max(3.4, least)) continue;
    for (let t = DT; t < 1.3 && ok === null; t += DT) {
      w -= G * DT; y += w * DT; x += mx * DT; z += mz * DT; const f = world.floor(x, z, y - w * DT, 0.02), free = (d) => !onStairs(world, x + rx * d, z + rz * d, world.floor(x + rx * d, z + rz * d, f, 0.05));
      if (w < 0 && y <= f) ok = Math.abs(f - s.y) < 2.6 && free(0) && free(0.18) && free(-0.14) && ![0.05, 0.5, 1, 1.6].some((d) => { const X = x + (mx / V) * d, Z = z + (mz / V) * d; return world.hits(X, Z, f, radius, 1.7, 0, 0.12) || onStairs(world, X, Z, world.floor(X, Z, f, 0.26)); }); // miejsce na odjazd
      else if (t > 0.08 && world.hits(x, z, y, radius * 0.7, 1.7, 0, 0.12)) ok = false;
    }
    if (ok) return { dir: Math.atan2(-mx, -mz), v: V, vy: least + up };
  }
  return null;
}
