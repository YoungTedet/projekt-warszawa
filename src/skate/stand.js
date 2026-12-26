// Miejsce, w którym da się stanąć z deską: płaskie (jezdnia i pochylnia do ok. 11%), wolne, poza stopniami i na tym samym poziomie. Bez DOM i three.js.
const DIRS = Array.from({ length: 16 }, (_, k) => [Math.cos((k / 16) * 2 * Math.PI), Math.sin((k / 16) * 2 * Math.PI)]);
// Podłoga pod stopami albo NaN. Pod ziemią poza korytarzem floor() oddaje samą wysokość gracza, a to nie jest podłoga.
export const ground = (world, x, z, y, step) => { const f = world.floor(x, z, y, step); return f < -0.3 && !(Math.abs((world.under?.floor(x, z, f, 0.05) ?? f) - f) < 0.1) ? NaN : f; };
export const onStairs = (world, x, z, y) => !!world.stairs?.(x, z, y);

function good(world, x, z, y, r, h) {
  const B = world.box; if (B && (x < B.minX + 1 || x > B.maxX - 1 || z < B.minZ + 1 || z > B.maxZ - 1)) return null;
  const f = ground(world, x, z, y, 0.3); if (!Number.isFinite(f) || Math.abs(f - y) > 0.5 || onStairs(world, x, z, f)) return null;
  for (const [a, b] of [[0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]]) if (!(Math.abs(ground(world, x + a, z + b, f, 0.09) - f) < 0.07) || onStairs(world, x + a, z + b, f)) return null;
  return world.hits(x, z, f, r, h) || world.water?.(x, z) ? null : { x, y: f, z };
}
// Zejście po stopniach krok po kroku, zawsze tam, gdzie jest niżej (dir = 1) albo wyżej (dir = -1).
function follow(world, x, z, y, r, h, dir, step = 0.25) {
  let go = null, off = 0, first = null;
  for (let i = 0; i < 130 && off < 8; i++) {
    const g = onStairs(world, x, z, y) ? world.slope(x, z, y) : null, G = g ? Math.hypot(g[0], g[1]) : 0; let best = G > 0.05 ? [(-g[0] / G) * dir, (-g[1] / G) * dir] : null, bh = y; if (!best) for (const [a, b] of DIRS) { const f = ground(world, x + a * 0.45, z + b * 0.45, y, 0.36); if (Number.isFinite(f) && Math.abs(f - y) < 0.6 && (f - bh) * dir < -0.01) { bh = f; best = [a, b]; } }
    if (best) go = best; if (!go) return first; x += go[0] * step; z += go[1] * step; const f = ground(world, x, z, y, 0.36); if (!Number.isFinite(f)) return first; y = f;
    if (onStairs(world, x, z, y)) { off = 0; continue; } off++; const q = off > 2 && good(world, x, z, y, r, h); if (q && clearDir(world, q, 0) !== null) return q; first ??= q || null; // spocznik za krótki do jazdy: dalej, na koniec schodów
  }
  return first;
}
export function stand(world, x, z, y = 0, r = 0.4, h = 1.8) {
  const here = good(world, x, z, y, r, h); if (here) return here;
  const f = ground(world, x, z, y, 0.4); if (Number.isFinite(f) && onStairs(world, x, z, f)) { const q = [[1, 0.25], [1, 0.17], [-1, 0.25], [-1, 0.17]].reduce((o, [dir, step]) => o ?? follow(world, x, z, f, r, h, dir, step), null); if (q) return q; }
  for (const lv of Number.isFinite(f) && y - f > 0.3 ? [f, y] : [y]) for (let d = 0.4; d < 14; d += 0.4) for (let k = 0, n = Math.ceil(d * 5) + 4; k < n; k++) { const t = (k / n) * 2 * Math.PI, q = good(world, x + Math.cos(t) * d, z + Math.sin(t) * d, lv, r, h); if (q) return q; }
  const p = world.findFree(x, z, r, h, Math.min(y, 0)), g = world.floor(p.x, p.z, Math.min(y, 0), 0.6); return { x: p.x, y: Number.isFinite(g) ? g : 0, z: p.z };
}
// Kierunek jazdy po wstaniu: sześć, a w ciasnocie trzy metry bez stopni i ścian, najchętniej na wprost. null, gdy nigdzie nie ma tyle miejsca (wąski spocznik).
export function clearDir(world, { x, y, z }, dir) {
  const back = (d) => [0.7, 1.3, 1.9].every((k) => !world.hits(x + Math.sin(d) * k, z + Math.cos(d) * k, y + 0.9, 0.2, 0.6, 0, 0)); // miejsce na kamerę za plecami
  for (const [far, cam] of [[6, 1], [3, 1], [6, 0], [3, 0]]) for (const a of [0, 0.5, -0.5, Math.PI, 1, -1, Math.PI / 2, -Math.PI / 2, 2.4, -2.4]) { const d = dir + a, fx = -Math.sin(d), fz = -Math.cos(d); if (Array.from({ length: far * 2 }, (_, i) => (i + 1) / 2).every((k) => { const f = ground(world, x + fx * k, z + fz * k, y, 0.09); return Number.isFinite(f) && !onStairs(world, x + fx * k, z + fz * k, f) && !world.hits(x + fx * k, z + fz * k, f, 0.3, 1.75, 0, 0.09); }) && (!cam || back(d))) return d; }
  return null;
}
// Po glebie na schodach: miejsce i kierunek, z których da się ruszyć. Z wąskiego spocznika postać schodzi na koniec schodów.
export function restart(world, x, z, y, dir) {
  let p = stand(world, x, z, y), d = clearDir(world, p, dir);
  if (d === null) for (let r = 0.5; r < 2.6 && d === null; r += 0.35) for (const [a, b] of DIRS) {
    const X = p.x + a * r, Z = p.z + b * r, f = ground(world, X, Z, p.y, 0.09); if (!(f < p.y - 0.1) || !onStairs(world, X, Z, f)) continue;
    const q = follow(world, X, Z, f, 0.4, 1.8, 1), e = q && clearDir(world, q, dir); if (q && e !== null) { p = q; d = e; break; }
  }
  if (d === null) { // nigdzie nie ma trzech metrów: tam, gdzie wolnego miejsca jest najwięcej
    let far = -1; for (let i = 0; i < 16; i++) {
      const a = dir + (i * Math.PI) / 8, fx = -Math.sin(a), fz = -Math.cos(a); let k = 0;
      while (k < 3) { const X = p.x + fx * (k + 0.25), Z = p.z + fz * (k + 0.25), f = ground(world, X, Z, p.y, 0.09); if (!Number.isFinite(f) || onStairs(world, X, Z, f) || world.hits(X, Z, f, 0.3, 1.75, 0, 0.09)) break; k += 0.25; }
      if (k > far + 0.01) { far = k; d = a; }
    }
  }
  return { ...p, dir: d ?? dir };
}
