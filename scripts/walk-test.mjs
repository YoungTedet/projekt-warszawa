// Automatyczny tester chodzenia: ta sama fizyka co w grze, bez przeglądarki.
// 1) trasa Rondo ONZ → Rondo Dmowskiego, 2) losowi piechurzy, 3) podziemia: wyjścia, korytarze, piechurzy, 4) chodniki zasłonięte bryłami.
import { readFile } from 'node:fs/promises';
import { CollisionWorld } from '../src/player/collision.js';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { Mover, PROFILES } from '../src/player/movement.js';
import { underground } from '../src/underground/plan.js';
import { EXITS, LOW } from '../src/underground/przejscie.js';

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

// --- 3. podziemia ---
{
  const { levels } = underground(), low = Math.min(...levels.pieces.map((p) => p.lo)) - 0.1;
  // Idzie po punktach; zwraca opis błędu albo null i wysokość końcową.
  const walk = (pts, y0) => {
    const m = new Mover(world); m.teleport(pts[0][0], pts[0][1], 0, Math.min(0, y0)); // dodatnia wysokość włączyłaby lot
    let best = Infinity, since = 0;
    for (let k = 1; k < pts.length;) {
      const [gx, gz] = pts[k], d = Math.hypot(gx - m.x, gz - m.z); if (d < 0.6) { k++; best = Infinity; since = 0; continue; }
      if (d < best - 0.01) { best = d; since = 0; } else if ((since += 1 / 60) > 2.5) return { why: `zablokowany ${at(m.x, m.z)} y ${m.y.toFixed(1)}`, y: m.y };
      m.yaw = Math.atan2(-(gx - m.x), -(gz - m.z)); m.update({ fwd: 1, side: 0, up: 0, fast: false }, 1 / 60);
      if (world.hits(m.x, m.z, m.y, R, H, 0.05)) return { why: `w ścianie ${at(m.x, m.z)} y ${m.y.toFixed(1)}`, y: m.y };
      if (!(m.y > low)) return { why: `spadł pod mapę ${at(m.x, m.z)}`, y: m.y };
    }
    return { why: null, y: m.y };
  };
  const under = (x, z) => Math.max(...levels.at(x, z).map((p) => (p.ramp ? p.lo : p.y)).filter((y) => y < -1.5), -99); let good = 0, n = 0;
  const both = (name, pts, y0, y1, e0, e1) => { for (const [l, a, b, w] of [[pts, y0, e1, 'w dół'], [[...pts].reverse(), y1, e0, 'w górę']]) { n++; const r = walk(l, a); if (r.why) fail(`podziemia, ${name} ${w}: ${r.why}`); else if (Math.abs(r.y - b) > 0.7) fail(`podziemia, ${name} ${w}: koniec na wysokości ${r.y.toFixed(2)} zamiast ${b.toFixed(2)}`); else good++; } };
  for (const e of [...EXITS, { id: 'tram-e', lo: [432.8, 196.4], hi: [438, 195.6] }]) {
    const L = Math.hypot(e.hi[0] - e.lo[0], e.hi[1] - e.lo[1]), out = [e.hi[0] + ((e.hi[0] - e.lo[0]) / L) * 1.5, e.hi[1] + ((e.hi[1] - e.lo[1]) / L) * 1.5], y = under(...e.lo); both(`wyjście ${e.id}`, [out, e.hi, e.lo], 0, y, 0, y);
  }
  for (const l of LOW) { const y = (p) => { const list = levels.at(...p).map((q) => (q.ramp ? world.under.floor(...p, 0.3) : q.y)); return list.length ? Math.max(...list) : 0; }, a = y(l[0]), b = y(l.at(-1)); both(`trasa ${l[0]} → ${l.at(-1)}`, l, a, b, a, b); }
  // Losowi piechurzy: start na posadzkach, skręty, bieg, także przy 10 kl./s.
  // Murki przy otworach: idący prosto na otwór z boku nie może do niego wpaść.
  for (const e of EXITS) { const mx = (e.lo[0] + e.hi[0]) / 2, mz = (e.lo[1] + e.hi[1]) / 2, L = Math.hypot(e.hi[0] - e.lo[0], e.hi[1] - e.lo[1]), n = [-(e.hi[1] - e.lo[1]) / L, (e.hi[0] - e.lo[0]) / L]; for (const k of [-1, 1]) { const m = new Mover(world); Object.assign(m, { x: mx + n[0] * k * (e.w / 2 + 1), z: mz + n[1] * k * (e.w / 2 + 1), y: 0, yaw: Math.atan2(n[0] * k, n[1] * k) }); for (let i = 0; i < 180; i++) m.update({ fwd: 1, side: 0, up: 0, fast: true }, 1 / 60); if (m.y < -0.3) fail(`podziemia, ${e.id}: da się wpaść przez balustradę ${at(m.x, m.z)}`); } }
  const flat = levels.pieces.filter((p) => !p.ramp && !p.lift), bad = [], size = (p) => (p.box[2] - p.box[0]) * (p.box[3] - p.box[1]), sum = flat.reduce((s, p) => s + size(p), 0); let km = 0, up = 0, N = 0;
  for (let i = 0; N < 300 && i < 20000; i++) {
    let q = rand() * sum, p = flat[0]; for (const f of flat) if ((q -= size(f)) < 0) { p = f; break; }
    const x = p.box[0] + rand() * (p.box[2] - p.box[0]), z = p.box[1] + rand() * (p.box[3] - p.box[1]); if (levels.piece(x, p.y + 0.1, z) !== p || world.hits(x, z, p.y, R + 0.05, H)) continue; N++;
    const m = new Mover(world), dt = i % 3 === 0 ? 0.1 : 1 / 60; m.teleport(x, z, rand() * 6.283, p.y);
    for (let t = 0; t < 60; t += dt) {
      if (rand() < dt / 2) m.yaw += (rand() - 0.5) * 3; const ox = m.x, oz = m.z; m.update({ fwd: 1, side: 0, up: 0, fast: i % 2 === 0 }, dt); km += Math.hypot(m.x - ox, m.z - oz) / 1000;
      if (world.hits(m.x, m.z, m.y, R, H, 0.05)) { bad.push(`przenikanie ${at(m.x, m.z)} y ${m.y.toFixed(1)}`); break; } if (!(m.y > low)) { bad.push(`pod mapą ${at(m.x, m.z)}`); break; }
      if (m.y < -0.3 && !levels.piece(m.x, m.y + 0.1, m.z)) { bad.push(`poza korytarzem ${at(m.x, m.z)} y ${m.y.toFixed(1)}`); break; }
    }
    if (m.y > -0.1) up++;
  }
  if (bad.length) fail('podziemia, piechurzy: ' + bad.slice(0, 8).join('; '));
  console.log(`${bad.length || good < n ? 'BŁĄD' : 'OK '} podziemia: ${good}/${n} przejść w dół i w górę, ${N} piechurów, ${km.toFixed(0)} km, ${up} wyszło na ulicę, błędów ${bad.length}`);
}

// --- 4. chodniki i jezdnie przecięte bryłami (do przejrzenia, nie błąd) ---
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
// --- skok ---
{
  const box = (h) => { const w = new CollisionWorld({ minX: -50, maxX: 50, minZ: -50, maxZ: 50 }); w.add({ id: 'murek', y0: 0, y1: h, rings: [[[-5, -9], [5, -9], [5, -3], [-5, -3]]] }); return w; };
  const jump = (h, run) => { const m = new Mover(box(h)); m.teleport(0, run ? 9 : -2.4, 0); m.yaw = 0; let top = 0, on = false; for (let t = 0; t < 4; t += 1 / 60) { const go = run ? m.z < -0.5 : t > 0.1; m.update({ fwd: 1, side: 0, up: 0, fast: !!run, jump: go && t < 3.5 && !on }, 1 / 60); top = Math.max(top, m.y); on ||= m.ground && m.y > h - 0.01; if (on) break; } return [on, top]; };
  for (const [h, run, want] of [[0.5, 0, true], [0.55, 0, true], [0.8, 1, true], [1.0, 0, false], [1.0, 1, false]]) { const [on, top] = jump(h, run); console.log(`skok ${run ? 'z biegu' : 'z miejsca'} na ${h.toFixed(2)} m: ${on ? 'wskoczył' : 'nie wskoczył'}, najwyżej ${top.toFixed(2)} m`); if (on !== want) fail(`skok na ${h} m`); }
}

process.exit(failed ? 1 : 0);
