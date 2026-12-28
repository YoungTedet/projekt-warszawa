// Noski stopni jako krawędzie do ślizgu oraz zeskok z nich. Bez DOM i three.js.
// Stopnie są dwojakie: osobne bryły (Pałac, trybuna placu, teatr, spoty) i biegi zapisane jako gładka pochylnia z liczbą stopni (podziemia, metro, Patelnia, hala dworca).
// Krawędź: { ax, az, bx, bz, y, step: true }. Schodów na Starym Mieście (id „schody”, schody-zbocza.js) na razie tu nie ma.
import { onStairs } from './stand.js';

const SKIP = /^(auto|mebel|płot|taśma|ogrodzenie|podwórko|kebab|schody$|peron|zagroda|siedzisko|ława|ławka|altana)/, LOW = 0.08, TALL = 0.45, FREE = 0.12;
const NOSEK = 0.17; // przybliżona wysokość stopnia w biegu bez podanej liczby

// Odcinek prostej (punkt p, kierunek d) wewnątrz wypukłego lub prawie wypukłego pierścienia: [od, do] w metrach albo null.
function across(ring, p, d) {
  const t = []; for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], ex = b[0] - a[0], ez = b[1] - a[1], q = d[0] * ez - d[1] * ex; if (Math.abs(q) < 1e-9) continue;
    const s = ((a[0] - p[0]) * d[1] - (a[1] - p[1]) * d[0]) / q; if (s >= -1e-6 && s <= 1 + 1e-6) t.push(((a[0] - p[0]) * ez - (a[1] - p[1]) * ex) / q);
  }
  const l = t.filter((q) => q <= 0), r = t.filter((q) => q >= 0); return l.length && r.length ? [Math.max(...l), Math.min(...r)] : null;
}
// Noski jednego biegu: od `lo` (dół, wysokość y0) do `hi` (góra, y1), n stopni. Tak samo rysują je render.js, metro-build.js i decor/patelnia.js.
export function flight(ring, lo, hi, y0, y1, n, place) {
  const L = Math.hypot(hi[0] - lo[0], hi[1] - lo[1]), u = [(hi[0] - lo[0]) / L, (hi[1] - lo[1]) / L], v = [-u[1], u[0]], out = [];
  for (let i = 0; i < n; i++) {
    const t = Math.max(0.02, (L * i) / n), p = [lo[0] + u[0] * t, lo[1] + u[1] * t], w = across(ring, p, v); if (!w || w[1] - w[0] < 1.2) continue;
    out.push({ place, ax: p[0] + v[0] * (w[0] + FREE), az: p[1] + v[1] * (w[0] + FREE), bx: p[0] + v[0] * (w[1] - FREE), bz: p[1] + v[1] * (w[1] - FREE), y: y0 + ((y1 - y0) * (i + 1)) / n, rail: false, step: true });
  }
  return out;
}

export function stepEdges(world) {
  const out = [];
  for (const s of world.solids) {
    if (s.ramp) { // hala dworca: pochylnia bez zapisanej liczby stopni, kierunek i wysokości z funkcji wysokości
      if (s.id !== 'schody hali' || !s.stairs) continue; const r = s.rings[0], h = r.map(([x, z]) => s.ramp(x, z)), lo = Math.min(...h), hi = Math.max(...h), mid = (y) => { const l = r.filter((_, i) => Math.abs(h[i] - y) < 0.05); return [l.reduce((a, q) => a + q[0], 0) / l.length, l.reduce((a, q) => a + q[1], 0) / l.length]; };
      out.push(...flight(r, mid(lo), mid(hi), lo, hi, Math.round((hi - lo) / NOSEK), s.id)); continue;
    }
    if (s.canopy || s.pit || s.line || s.off || SKIP.test(s.id) || s.y1 < LOW || s.y1 > 9) continue;
    const r = s.rings[0], y = s.y1; for (let i = 0; i < r.length; i++) {
      const a = r[i], b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < (r.length > 8 ? 0.05 : 0.8)) continue;
      const nx = (-(b[1] - a[1]) / L) * 0.07, nz = ((b[0] - a[0]) / L) * 0.07, f = (k, q) => { const x = a[0] + (b[0] - a[0]) * q + nx * k, z = a[1] + (b[1] - a[1]) * q + nz * k; return [world.floor(x, z, y + 0.35, 0.02), x, z]; };
      // Nosek: po jednej stronie wierzch tej bryły (nic na nim nie leży), po drugiej podłoga niżej o jeden stopień. Sam próg bez stopni obok zostaje dla innych list, chyba że jest niższy od murka.
      const nose = (k) => [0.15, 0.5, 0.85].filter((q) => { const [h] = f(-k, q), [l, x, z] = f(k, q), d = y - l; return Math.abs(h - y) < 0.02 && d >= LOW && d <= TALL && (s.stairs || d < 0.25 || onStairs(world, x, z, l)); }).length >= 2;
      if (nose(1) || nose(-1)) out.push({ place: s.id, ax: a[0], az: a[1], bx: b[0], bz: b[1], y, rail: false, step: true });
    }
  }
  for (const p of world.under?.pieces ?? []) if (p.ramp?.n) out.push(...flight(p.ring, p.ramp.lo, p.ramp.hi, p.y, p.ramp.y1, p.ramp.n, 'schody'));
  return out;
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
