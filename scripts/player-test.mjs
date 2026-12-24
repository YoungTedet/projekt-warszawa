// Gracz pieszo: rozpędzanie, hamowanie, skręty, skok, rytm kroku i kamera; potem bieg i skoki po schodach, przejściach i metrze. Bez przeglądarki.
import { readFile } from 'node:fs/promises';
import { CollisionWorld } from '../src/player/collision.js';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { Mover, PROFILES } from '../src/player/movement.js';
import { Stride, stepLength, cadence } from '../src/player/stride.js';
import { Legs } from '../src/player/legs.js';
import { solve, ROW } from '../src/people/rig.js';
import { underground } from '../src/underground/plan.js';

let bad = 0; const ok = (name, v, x = '') => { if (!v) bad++; console.log(v ? 'OK  ' : 'BŁĄD', name, x); };
const P = PROFILES.walk, F = { fwd: 1, side: 0, up: 0, fast: true }, W = { ...F, fast: false }, N = { ...W, fwd: 0 }, near = (a, b, e) => Math.abs(a - b) <= e;
const flat = { move(p, dx, dz) { p.x += dx; p.z += dz; }, floor: () => 0, hits: () => false, findFree: (x, z) => ({ x, z }) };
const go = (m, i, dt, done, max = 9) => { let t = 0; const x = m.x, z = m.z; while (t < max && !done(m)) { m.update(i, dt); t += dt; } return [t, Math.hypot(m.x - x, m.z - z)]; };

// --- 1. masa ---
for (const dt of [1 / 120, 1 / 60, 1 / 30]) {
  const m = new Mover(flat), n = `przy ${Math.round(1 / dt)} kl./s`; m.update(W, dt); ok(`pierwszy krok od razu ${n}`, m.speed > 0.02);
  const [a] = go(m, W, dt, () => m.speed > 0.95 * P.speed); ok(`chód: pełne tempo po ${a.toFixed(2)} s ${n}`, a > 0.2 && a < 0.55);
  const [b] = go(m, F, dt, () => m.speed > 0.95 * P.fast); ok(`bieg: pełne tempo po ${(a + b).toFixed(2)} s ${n}`, a + b > 1.4 && a + b < 2.2);
  const [c, d] = go(m, N, dt, () => m.speed < 0.05); ok(`hamowanie z biegu ${c.toFixed(2)} s, ${d.toFixed(1)} m ${n}`, c > 0.7 && c < 1.4 && d > 2.2 && d < 4.5);
}
{ const m = new Mover(flat), dt = 1 / 60; go(m, F, dt, () => false, 4); m.yaw = Math.PI; let min = 9; const [t] = go(m, F, dt, () => { min = Math.min(min, m.speed); return m.vz > 0.9 * P.fast; }); ok(`zwrot w biegu: ${t.toFixed(2)} s, najwolniej ${min.toFixed(1)} m/s`, t > 1.5 && t < 3 && min < 0.6); }
{ const r = (i) => { const m = new Mover(flat); go(m, i, 1 / 60, () => false, 5); return m.speed; }; const back = r({ ...F, fwd: -1 }), side = r({ ...F, fwd: 0, side: 1 }); ok(`wolniej bokiem (${side.toFixed(1)}) i tyłem (${back.toFixed(1)})`, back < side && side < 0.75 * P.fast); }
{ const hill = { ...flat, floor: (x, z) => Math.max(0, -z) * 0.5 }, m = new Mover(hill); go(m, F, 1 / 60, () => false, 6); ok(`bieg po schodach w górę ${m.speed.toFixed(1)} m/s`, m.speed < 0.75 * P.fast && m.speed > 2.5 && m.ground); m.yaw = Math.PI; go(m, F, 1 / 60, () => false, 3); ok('w dół stopy zostają na stopniach', m.ground && near(m.y, -m.z * 0.5, 0.02)); }
{ const jump = (i) => { const m = new Mover(flat); go(m, i, 1 / 60, () => false, 4); let top = 0; const z = m.z; m.update({ ...i, jump: true }, 1 / 60); while (!m.ground) { m.update({ ...i, jump: true }, 1 / 60); top = Math.max(top, m.y); } const land = m.land; m.update({ ...i, jump: true }, 1 / 60); return [top, z - m.z, land, m.ground]; }, a = jump(N), b = jump(F);
  ok(`skok z miejsca ${a[0].toFixed(2)} m, z biegu ${b[0].toFixed(2)} m wysoko i ${b[1].toFixed(1)} m daleko`, near(a[0], P.jump, 0.04) && near(b[0], P.jump + P.leap, 0.05) && b[1] > 3 && b[1] < 5.5); ok('przytrzymany klawisz nie skacze w kółko', a[3] && b[3]); }

// --- 2. krok i kamera ---
for (const [name, i] of [['chód', W], ['bieg', F]]) {
  const m = new Mover(flat), s = new Stride(), dt = 1 / 60; for (let k = 0; k < 240; k++) { m.update(i, dt); s.update(m, dt); }
  let hits = 0, lo = 9, hi = -9, x0 = 9, x1 = -9, jerk = 0, was = null, low = 0, at = 0; const from = s.s, z = m.z; for (let k = 0; k < 600; k++) { m.update(i, dt); const o = s.update(m, dt); if (s.hit) hits++; if (o.y < lo) { lo = o.y; low = s.s % 1; } hi = Math.max(hi, o.y); x0 = Math.min(x0, o.x); x1 = Math.max(x1, o.x); if (was !== null) jerk = Math.max(jerk, Math.abs(o.y - was)); was = o.y; at = Math.max(at, Math.abs(o.roll)); }
  const v = m.speed, road = z - m.z; ok(`${name}: ${(hits / 10).toFixed(1)} kroku/s, faza zgodna z drogą`, near(s.s - from, road / stepLength(v), 0.02) && near(hits / 10, cadence(v), 0.11));
  ok(`${name}: głowa ${((hi - lo) * 100).toFixed(1)} cm w pionie, ${((x1 - x0) * 100).toFixed(1)} cm na boki`, name === 'chód' ? near(hi - lo, 0.048, 0.01) : near(hi - lo, 0.088, 0.012)); ok(`${name}: najniżej tuż po dotknięciu ziemi (${low.toFixed(2)} kroku), bez szarpnięć, horyzont równy`, low < 0.3 && jerk < 0.02 && at < 0.003);
  go(m, N, dt, () => { s.update(m, dt); return m.speed < 0.01; }); for (let k = 0; k < 90; k++) { m.update(N, dt); s.update(m, dt); } let still = 0; for (let k = 0; k < 120; k++) { m.update(N, dt); const o = s.update(m, dt); still = Math.max(still, Math.abs(o.x), Math.abs(o.y), Math.abs(o.roll), Math.abs(o.pitch)); } ok(`${name}: w bezruchu kamera stoi (${(still * 1000).toFixed(2)} mm)`, still < 0.0008);
}
{ const m = new Mover(flat), s = new Stride(); s.amount = 0; let q = 0; for (let k = 0; k < 300; k++) { m.update({ ...F, jump: k % 90 === 5, side: k % 50 > 25 ? 1 : 0 }, 1 / 60); const o = s.update(m, 1 / 60); q = Math.max(q, ...Object.values(o).map(Math.abs)); } ok('ruch kamery 0%: żadnego wychylenia', q < 1e-9); }
{ const dip = (h) => { const m = new Mover(flat), s = new Stride(); m.y = h; m.ground = false; let d = 0; for (let k = 0; k < 200; k++) { m.update(N, 1 / 60); d = Math.min(d, s.update(m, 1 / 60).y); } return -d; }, a = dip(0.5), b = dip(3), c = dip(30); ok(`ugięcie po lądowaniu z 0,5 / 3 / 30 m: ${[a, b, c].map((v) => Math.round(v * 100)).join(' / ')} cm`, a > 0.03 && b > 1.8 * a && c >= b && c <= 0.45); }
{ const m = new Mover(flat), s = new Stride(); for (let k = 0; k < 1500; k++) { m.update(F, 1 / 60); s.update(m, 1 / 60); } const tired = s.effort; for (let k = 0; k < 1500; k++) { m.update(N, 1 / 60); s.update(m, 1 / 60); } ok(`oddech: po 25 s biegu ${tired.toFixed(2)}, po 25 s odpoczynku ${s.effort.toFixed(2)}`, tired > 0.8 && s.effort < 0.05); }

// --- 3. nogi: stopa w podporze stoi w miejscu, a noga do niej sięga ---
const out = new Float32Array(ROW * 4);
function legs(name, floor, drive, time = 8, dt = 1 / 60) {
  const m = new Mover({ ...flat, floor }), s = new Stride(), g = new Legs(m.world); let slip = 0, gap = 0, under = 0, head = -9, jump = 0, was = null, both = 0; const prev = [null, null];
  for (let t = 0; t < time; t += dt) {
    const i = drive(t, m); m.update(i, dt); s.update(m, dt); g.update(m, s, dt); const P = g.pose(m, s, 0.12), j = solve(P, out), si = Math.sin(g.yaw), c = Math.cos(g.yaw), feet = [j.footL, j.footR], plan = [P.footL.p, P.footR.p];
    g.feet.forEach((f, k) => { if (f.mode === 'stand') { if (prev[k]) slip = Math.max(slip, Math.hypot(f.x - prev[k][0], f.z - prev[k][1])); prev[k] = [f.x, f.z]; gap = Math.max(gap, Math.hypot(...feet[k].map((v, n) => v - plan[k][n]))); } else prev[k] = null; under = Math.min(under, f.y - floor(f.x, f.z, m.y)); });
    const w = feet.map((p) => [m.x - si * p[0] + c * p[2], m.y + p[1], m.z - c * p[0] - si * p[2]]); if (was) jump = Math.max(jump, ...w.map((p, k) => Math.hypot(...p.map((v, n) => v - was[k][n])))); was = w; head = Math.max(head, m.y + j.neck[1] - (m.y + P_EYE + s.out.y)); both += g.feet.every((f) => f.mode === 'stand') ? 1 : 0;
  }
  ok(`nogi, ${name}: poślizg ${(slip * 1000).toFixed(1)} mm, brak do ziemi ${(gap * 100).toFixed(1)} cm, najszybciej ${(jump / dt).toFixed(1)} m/s, najniżej ${(under * 100).toFixed(1)} cm, szyja ${(head * 100).toFixed(0)} cm od oczu`, slip < 0.001 && gap < 0.03 && under > -0.02 && jump / dt < 22 && head < -0.1);
}
const P_EYE = P.eye, stairs = (x, z) => Math.max(0, Math.floor(Math.max(0, -z - 2) / 0.3) * 0.15), zero = () => 0;
legs('chód', zero, () => W); legs('bieg', zero, () => F); legs('ruszanie i stawanie', zero, (t) => (t % 2 < 1 ? F : N)); legs('chód bokiem', zero, () => ({ ...W, fwd: 0, side: 1 })); legs('bieg w zakręcie', zero, (t, m) => ((m.yaw = t * 0.8), F)); legs('obrót w miejscu', zero, (t, m) => ((m.yaw = t), N));
legs('schody w górę', stairs, () => W); legs('schody w górę biegiem', stairs, () => F); legs('skoki w biegu', zero, (t) => ({ ...F, jump: t % 1.5 > 1.4 })); legs('10 kl./s', zero, () => F, 8, 0.1);

// --- 4. miasto: bieg ze skokami po ulicach, schodach, przejściach i stacji ---
const city = JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url))); applyLandmarks(city);
const world = CollisionWorld.fromCity(city), { levels } = underground(), low = Math.min(...levels.pieces.map((p) => p.lo)) - 0.1, at = (m) => `(${m.x.toFixed(1)}, ${m.z.toFixed(1)}) y ${m.y.toFixed(1)}`;
let seed = 4711; const rand = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
function wander(m, dt, time) {
  for (let t = 0; t < time; t += dt) {
    if (rand() < dt / 2) m.yaw += (rand() - 0.5) * 3; m.update({ ...F, fast: rand() < 0.8, jump: rand() < dt * 1.2 }, dt);
    if (![m.x, m.y, m.z, m.vx, m.vz, m.vy].every(Number.isFinite)) return `NaN ${at(m)}`; if (m.y < low) return `pod mapą ${at(m)}`; if (world.hits(m.x, m.z, m.y, P.radius, P.height, 0.05)) return `w ścianie ${at(m)}`;
  }
  for (let k = 0; k < 90 && !m.ground; k++) m.update(N, 1 / 60); let out = 0; // czy da się stąd odejść, w razie potrzeby skokiem
  for (let k = 0; k < 16 && out < 1; k++) { const c = new Mover(world); Object.assign(c, { x: m.x, y: m.y, z: m.z, yaw: k * 0.3927 }); c.calm(); for (let i = 0; i < 120; i++) c.update({ ...F, jump: i % 45 === 30 }, 1 / 60); out = Math.max(out, Math.hypot(c.x - m.x, c.z - m.z)); } return out < 1 ? `utknął ${at(m)}` : null;
}
const list = (name, starts, time) => { const err = []; for (const [i, s] of starts.entries()) { const m = new Mover(world); m.teleport(s[0], s[1], rand() * 6.283, Math.min(0, s[2])); const e = wander(m, i % 4 === 0 ? 0.1 : 1 / 60, time); if (e) err.push(e); } ok(`${name}: ${starts.length} biegaczy ze skokami`, !err.length, err.slice(0, 6).join('; ')); };
const free = (x, z, y) => !world.hits(x, z, y, P.radius + 0.05, P.height), inside = (p) => [p.box[0] + rand() * (p.box[2] - p.box[0]), p.box[1] + rand() * (p.box[3] - p.box[1])], pick = (L, n) => { const o = []; for (let i = 0; i < 40000 && o.length < n; i++) { const p = L[Math.floor(rand() * L.length)], [x, z] = inside(p), y = p.ramp ? world.under.floor(x, z, p.y ?? p.hi ?? 0, 0.6) : p.y; if (y < -0.4 && Number.isFinite(y) && levels.piece(x, y + 0.1, z) === p && free(x, z, y)) o.push([x, z, y]); } return o; };
const roads = Object.values(city.tiles).flatMap((t) => [...t.paths, ...t.roads].map((r) => r.p));
list('ulice i chodniki', Array.from({ length: 300 }, () => { const l = roads[Math.floor(rand() * roads.length)], i = 2 * Math.floor(rand() * (l.length / 2)); return [l[i] / 100, l[i + 1] / 100, 0]; }), 40);
list('przejścia i metro', pick(levels.pieces.filter((p) => !p.ramp && !p.lift), 200), 40); list('schody w dół', pick(levels.pieces.filter((p) => p.ramp), 160), 30);
console.log(bad ? `Błędy: ${bad}` : 'Gracz pieszo: wszystko w porządku'); process.exit(bad ? 1 : 0);
