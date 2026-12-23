// Automatyczny tester chodzenia: ta sama fizyka co w grze, bez przeglądarki.
// 1) trasa Rondo ONZ → Rondo Dmowskiego, 2) losowi piechurzy, 3) chodniki zasłonięte bryłami.
import { readFile } from 'node:fs/promises';
import { CollisionWorld } from '../src/player/collision.js';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { Mover, PROFILES } from '../src/player/movement.js';

const city = JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)));
applyLandmarks(city);
const world = CollisionWorld.fromCity(city);
const { radius: R, height: H } = PROFILES.walk, B = city.bounds;
const at = (x, z) => `(${x.toFixed(1)}, ${z.toFixed(1)})`;
let failed = false;
const fail = (m) => { failed = true; console.log('  BŁĄD:', m); };
let rnd = 12345; const rand = () => (rnd = (rnd * 1103515245 + 12345) % 2147483648) / 2147483648;

// --- 1. trasa ---
const free = new Map();
const isFree = (i, j) => { const k = i * 10007 + j; let v = free.get(k); if (v === undefined) free.set(k, (v = i > B.minX && i < B.maxX && j > B.minZ && j < B.maxZ && !world.hits(i, j, 0, R + 0.15, H))); return v; };
function route(a, b) {
  const s = [a.x, a.z].map(Math.round), g = [b.x, b.z].map(Math.round), key = (i, j) => i * 10007 + j;
  const D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]], cost = new Map([[key(...s), 0]]), prev = new Map(), buckets = [[s]];
  for (let f = 0; f < buckets.length; f++) for (const [i, j] of buckets[f] ?? []) {
    if (i === g[0] && j === g[1]) { const p = [[i, j]]; let c = [i, j]; while ((c = prev.get(key(...c)))) p.push(c); return p.reverse(); }
    const base = cost.get(key(i, j));
    for (const [di, dj] of D) {
      const ni = i + di, nj = j + dj;
      if (!isFree(ni, nj) || (di && dj && (!isFree(i + di, j) || !isFree(i, j + dj)))) continue;
      const c = base + (di && dj ? 1.414 : 1);
      if (c >= (cost.get(key(ni, nj)) ?? Infinity) - 1e-6) continue;
      cost.set(key(ni, nj), c); prev.set(key(ni, nj), [i, j]);
      const b2 = Math.max(f, Math.round(c + Math.hypot(ni - g[0], nj - g[1])));
      (buckets[b2] ||= []).push([ni, nj]);
    }
  }
  return null;
}
function follow(path, fast) {
  const m = new Mover(world); m.teleport(path[0][0], path[0][1]);
  let k = 1, t = 0, best = Infinity, since = 0;
  while (k < path.length && t < 3000) {
    const [gx, gz] = path[k], d = Math.hypot(gx - m.x, gz - m.z);
    if (d < 0.9) { k++; best = Infinity; since = 0; continue; }
    if (d < best - 0.01) { best = d; since = 0; } else since += 1 / 60;
    if (since > 3) return { ok: false, m, t };
    m.yaw = Math.atan2(-(gx - m.x), -(gz - m.z));
    m.update({ fwd: 1, side: 0, up: 0, fast }, 1 / 60); t += 1 / 60;
    if (world.hits(m.x, m.z, m.y, R, H, 0.05)) return { ok: false, m, t, inside: true };
  }
  return { ok: k >= path.length, m, t };
}
for (const [name, a, b] of [['Rondo ONZ → Rondo Dmowskiego', [-489, -135], [376, 253]], ['Rondo Dmowskiego → Rondo ONZ', [376, 253], [-489, -135]]]) {
  const path = route(world.findFree(...a), world.findFree(...b));
  if (!path) { fail(`${name}: brak przejścia`); continue; }
  for (const fast of [false, true]) {
    const r = follow(path, fast);
    if (r.ok) console.log(`OK  ${name} ${fast ? 'biegiem' : 'pieszo'}: ${path.length} pkt, ${Math.round(r.t)} s`);
    else fail(`${name}: ${r.inside ? 'w ścianie' : 'zablokowany'} ${at(r.m.x, r.m.z)}`);
  }
}

// --- 2. losowi piechurzy (także przy 10 kl./s i w biegu) ---
const lines = Object.values(city.tiles).flatMap((t) => [...t.paths, ...t.roads].map((r) => r.p));
const stuck = [], through = []; let meters = 0;
for (let n = 0; n < 600; n++) {
  const l = lines[Math.floor(rand() * lines.length)], i = 2 * Math.floor(rand() * (l.length / 2));
  const m = new Mover(world); m.teleport(l[i] / 100, l[i + 1] / 100, rand() * 6.283);
  const dt = n % 3 === 0 ? 0.1 : 1 / 60;
  for (let t = 0; t < 60; t += dt) {
    if (rand() < dt / 3) m.yaw += (rand() - 0.5) * 3;
    const ox = m.x, oz = m.z;
    m.update({ fwd: 1, side: 0, up: 0, fast: n % 2 === 0 }, dt);
    meters += Math.hypot(m.x - ox, m.z - oz);
    if (world.hits(m.x, m.z, m.y, R, H, 0.05)) { through.push(at(m.x, m.z)); break; }
  }
  // Czy z miejsca, w którym skończył, da się odejść w którąkolwiek stronę?
  let out = 0;
  for (let k = 0; k < 16; k++) { const c = { x: m.x, z: m.z }; for (let s = 0; s < 20; s++) world.move(c, Math.cos(k * 0.3927) * 0.1, Math.sin(k * 0.3927) * 0.1, m.y, R, H); out = Math.max(out, Math.hypot(c.x - m.x, c.z - m.z)); }
  if (out < 1) stuck.push(at(m.x, m.z));
}
console.log(`${through.length || stuck.length ? 'BŁĄD' : 'OK '} 600 piechurów, ${Math.round(meters / 1000)} km: przenikania ${through.length}, zablokowani ${stuck.length}`);
if (through.length) fail('przenikanie: ' + through.slice(0, 10).join(' '));
if (stuck.length) fail('zablokowani: ' + stuck.slice(0, 10).join(' '));

// --- 3. chodniki i jezdnie przecięte bryłami (do przejrzenia, nie błąd) ---
const spots = [];
for (const l of lines) for (let i = 2; i < l.length; i += 2) {
  const ax = l[i - 2] / 100, az = l[i - 1] / 100, dx = l[i] / 100 - ax, dz = l[i + 1] / 100 - az, L = Math.hypot(dx, dz);
  for (let s = 0; s < L; s += 1) {
    const x = ax + (dx * s) / L, z = az + (dz * s) / L;
    if (x < B.minX || x > B.maxX || z < B.minZ || z > B.maxZ || !world.hits(x, z, 0, 0.05, H)) continue;
    const id = world.near(x, z).solids.find((q) => q.y0 < H && q.y1 > 0.4)?.id, o = spots.find((p) => Math.hypot(p.x - x, p.z - z) < 15);
    if (o) o.n++; else spots.push({ x, z, n: 1, id });
  }
}
spots.sort((a, b) => b.n - a.n);
console.log(`Uwaga: ${spots.length} miejsc, gdzie trasa z OSM wchodzi w bryłę; największe:`, spots.slice(0, 8).map((s) => `${at(s.x, s.z)} ${s.n} m ${s.id}`).join(', '));
process.exit(failed ? 1 : 0);
