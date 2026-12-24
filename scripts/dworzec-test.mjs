// Tester podziemi Dworca Centralnego: zejścia z hali, galeria, perony, brak dziur i wpadania, deska na schodach.
import { readFile } from 'node:fs/promises';
import { CollisionWorld } from '../src/player/collision.js';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { Mover, PROFILES } from '../src/player/movement.js';
import { underground } from '../src/underground/plan.js';
import { Skater } from '../src/skate/skater.js';
import { StationTraffic, cars, SIDE, HEADWAY, BODY, DWELL } from '../src/underground/dworzec-ruch.js';
import { PLATFORMS, ESC, Y, PIT, HALF, GAL, U0, U1, toWorld, toLocal, TRACKS, at } from '../src/underground/dworzec-plan.js';

const city = JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url))); applyLandmarks(city);
const world = CollisionWorld.fromCity(city), { levels } = underground(), { radius: R, height: H } = PROFILES.walk;
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  BŁĄD:', m); } return c; }, loc = (m) => `u ${toLocal(m.x, m.z).map((q) => q.toFixed(1)).join(', v ')}, y ${m.y.toFixed(2)}`;
let rnd = 4711; const rand = () => (rnd = (rnd * 1103515245 + 12345) % 2147483648) / 2147483648;

// Idzie po punktach (u, v); zwraca opis błędu albo null.
function walk(pts, y0, fast = false, dt = 1 / 60) {
  const P = pts.map(([u, v]) => toWorld(u, v)), m = new Mover(world); m.teleport(...P[0], 0, y0); let best = Infinity, since = 0;
  for (let k = 1; k < P.length;) {
    const d = Math.hypot(P[k][0] - m.x, P[k][1] - m.z); if (d < 0.6) { k++; best = Infinity; since = 0; continue; }
    if (d < best - 0.01) { best = d; since = 0; } else if ((since += dt) > 2.5) return { why: `zablokowany ${loc(m)}`, y: m.y };
    m.yaw = Math.atan2(-(P[k][0] - m.x), -(P[k][1] - m.z)); m.update({ fwd: 1, side: 0, up: 0, fast }, dt);
    if (world.hits(m.x, m.z, m.y, R, H, 0.05)) return { why: `w ścianie ${loc(m)}`, y: m.y }; if (!(m.y > Y.platform - 0.2)) return { why: `spadł ${loc(m)}`, y: m.y };
  }
  return { why: null, y: m.y };
}

// 1. Hala → każdy peron i z powrotem; w hali każdym z trzech biegów.
let n = 0, good = 0; const DOWN = [['schodami', [[-8, -2.5], [PIT.u0, -2.5], [PIT.u1, -2.5]]], ['ruchomymi', [[-8, PIT.v - PIT.side], [PIT.u1, PIT.v - PIT.side]]]], UP = [['schodami', DOWN[0][1].slice().reverse()], ['ruchomymi', [[PIT.u1, PIT.v + PIT.side], [-8, PIT.v + PIT.side]]]];
for (const p of PLATFORMS) for (const fast of [false, true]) {
  const go = (name, pts, y0, y1) => { n++; const r = walk(pts, y0, fast); if (ok(!r.why && Math.abs(r.y - y1) < 0.3, `peron ${p.no} ${name}: ${r.why ?? 'koniec na wysokości ' + r.y.toFixed(2)}`)) good++; };
  for (const [name, a] of DOWN) go(`w dół ${name}`, [...a, [-29, a.at(-1)[1]], [-29, p.c + ESC.d], [ESC.top, p.c + ESC.d], [ESC.foot, p.c + ESC.d], [-4, p.c]], 0, Y.platform);
  for (const [name, a] of UP) go(`w górę ${name}`, [[-4, p.c], [ESC.foot, p.c - ESC.d], [ESC.top, p.c - ESC.d], [-29, p.c - ESC.d], [-29, a[0][1]], [-25.5, a[0][1]], ...a], Y.platform, 0); // punkt na wprost biegu: w biegu zakręt jest szeroki
  go('wzdłuż', [[U0 + 2, (p.north(U0 + 2) + p.south(U0 + 2)) / 2], [-195, p.south(-195) - 1.2], [-20, p.south(-20) - 1.2], [90, p.south(90) - 1.2], [U1 - 2, (p.north(U1 - 2) + p.south(U1 - 2)) / 2], [90, p.north(90) + 1.2], [-20, p.north(-20) + 1.2], [-195, p.north(-195) + 1.2]], Y.platform, Y.platform);
}
console.log(`${good < n ? 'BŁĄD' : 'OK '} przejścia hala, galeria, perony: ${good}/${n}`);

// 2. Podłoga bez dziur: siatka co 0,5 m na każdym poziomie.
let spots = 0, holes = 0; const mine = levels.pieces.filter((p) => p.id.startsWith('dworzec '));
for (const p of mine) for (let x = p.box[0]; x < p.box[2]; x += 0.5) for (let z = p.box[1]; z < p.box[3]; z += 0.5) if (levels.at(x, z).includes(p)) { spots++; const y = p.floorAt(x, z), f = world.floor(x, z, y + 0.05); if (!(Math.abs(f - y) < 0.5 || world.hits(x, z, y, 0.05, H))) { if (holes++ < 5) ok(false, `dziura: ${p.id}, u ${toLocal(x, z).map((q) => q.toFixed(1)).join(', v ')}, podłoga ${f.toFixed(2)} zamiast ${y.toFixed(2)}`); } }
console.log(`${holes ? 'BŁĄD' : 'OK '} podłogi: ${spots} punktów, dziur ${holes}`);

// 3. Losowi piechurzy na każdym poziomie, także w biegu i przy 10 kl./s.
let km = 0, wrong = 0; const flat = mine.filter((p) => !p.ramp && !p.sky);
for (let i = 0; i < 240; i++) {
  const p = flat[i % flat.length], m = new Mover(world), dt = i % 3 ? 1 / 60 : 0.1; let x, z, k = 0; do { x = p.box[0] + rand() * (p.box[2] - p.box[0]); z = p.box[1] + rand() * (p.box[3] - p.box[1]); } while (++k < 4000 && (levels.piece(x, p.y + 0.1, z) !== p || world.hits(x, z, p.y, R + 0.05, H)));
  m.teleport(x, z, rand() * 6.283, p.y);
  for (let t = 0; t < 45; t += dt) {
    if (rand() < dt / 2) m.yaw += (rand() - 0.5) * 3; const ox = m.x, oz = m.z; m.update({ fwd: 1, side: 0, up: 0, fast: i % 2 === 0 }, dt); km += Math.hypot(m.x - ox, m.z - oz) / 1000;
    const why = world.hits(m.x, m.z, m.y, R, H, 0.05) ? 'przenikanie' : !(m.y > Y.platform - 0.2) ? 'spadł' : m.y < -0.3 && !levels.piece(m.x, m.y + 0.1, m.z) ? 'poza podłogą' : null; if (why) { if (wrong++ < 6) ok(false, `${why} ${loc(m)}`); break; }
  }
}
console.log(`${wrong ? 'BŁĄD' : 'OK '} 240 piechurów, ${km.toFixed(1)} km, błędów ${wrong}`);

// 4. Krawędź peronu: nikt nie spada na tor, a krawędź leży 1,72 m od jego osi.
let over = 0; for (const p of PLATFORMS) for (let u = U0 + 5; u < U1 - 5; u += 9) for (const s of [-1, 1]) { const edge = s < 0 ? p.north(u) : p.south(u), m = new Mover(world), [x, z] = toWorld(u, edge - s * 1.1); if (world.hits(x, z, Y.platform, R, H)) continue; const [tx, tz] = toWorld(u, edge + s * 3); m.teleport(x, z, Math.atan2(-(tx - x), -(tz - z)), Y.platform); for (let i = 0; i < 90; i++) m.update({ fwd: 1, side: 0, up: 0, fast: true }, 1 / 60); if (Math.abs(m.y - Y.platform) > 0.05 || (toLocal(m.x, m.z)[1] - edge) * s > 0) over++; }
ok(!over, `${over} razy przekroczona krawędź peronu`); for (const p of PLATFORMS) for (const u of [-200, 0, 100]) ok(Math.abs(p.north(u) - at(TRACKS[p.n], u) - 1.72) < 0.01, 'krawędź za blisko toru');

// 5. Schody dla deski: stopnie rozpoznane na każdym biegu, a spocznik i posadzki nie.
const st = (u, v, y) => world.stairs(...toWorld(u, v), world.floor(...toWorld(u, v), y + 0.3)); ok(st((PIT.u0 + HALF.u0) / 2, -3, HALF.y / 2), 'górny bieg bez stopni'); ok(st((PIT.u1 + HALF.u1) / 2, -3, (HALF.y + Y.gallery) / 2), 'dolny bieg bez stopni'); ok(!st((HALF.u0 + HALF.u1) / 2, -3, HALF.y), 'spocznik uznany za stopnie'); ok(!st(-29, 0, Y.gallery), 'galeria uznana za stopnie');
for (const p of PLATFORMS) for (const k of [-1, 1]) ok(st((ESC.top + ESC.foot) / 2, p.c + k * ESC.d, (Y.gallery + Y.platform) / 2), `schody ruchome na peron ${p.no} bez stopni`);
// 6. Pociągi: pudło nie zachodzi na peron ani na sąsiedni tor, drzwi otwierają się tylko na postoju, ruch jest ciągły, a tablica podaje prawdziwy odjazd.
{ const sim = new StationTraffic(), dt = 0.25, last = {}, due = {}; let gap = 9, side = 9, jump = 0, doors = 0, late = 0, gone = 0;
  for (let t = 0; t < HEADWAY * 7; t += dt) {
    sim.update(dt); for (const q of sim.trains) {
      const b = sim.board(q.tor)[0]; if (q.phase === 'stoi' && last[q.tor]?.phase === 'stoi' && b.n !== q.n) late++; if (due[q.tor] && q.phase === 'odjeżdża' && last[q.tor]?.phase === 'stoi') { gone++; if (due[q.tor].n !== q.n || due[q.tor].min > 1) late++; } due[q.tor] = b;
      if (q.on && q.door > 0 && q.v > 0) doors++; const o = last[q.tor]; if (o && o.on && q.on && o.n === q.n) jump = Math.max(jump, Math.abs(q.s - o.s) / dt); last[q.tor] = { on: q.on, n: q.n, s: q.s, phase: q.phase }; if (!q.on) continue;
      for (const c of cars(q, [])) for (const e of [-1, -0.5, 0, 0.5, 1]) for (const f of [-1, 1]) {
        const u = c.u + (c.du * e * c.len) / 2 - c.dv * f * BODY.half, v = c.v + (c.dv * e * c.len) / 2 + c.du * f * BODY.half, pl = PLATFORMS.find((w) => w.n === q.tor || w.s === q.tor); if (u < -290 || u > 210) continue;
        if (u > U0 && u < U1) gap = Math.min(gap, SIDE[q.tor] > 0 ? pl.north(u) - v : v - pl.south(u)); for (const k in TRACKS) if (+k !== q.tor) side = Math.min(side, Math.abs(at(TRACKS[k], u) - v)); } } }
  ok(gap > 0, `pudło zachodzi na peron: ${gap.toFixed(2)} m`); ok(side > BODY.half + 0.2, `pudło za blisko sąsiedniego toru: ${side.toFixed(2)} m`); ok(!doors, 'drzwi otwarte w ruchu'); ok(jump < 12.5, `skok składu: ${jump.toFixed(1)} m/s`); ok(!late && gone >= 40, `tablica niezgodna z odjazdem: ${late} z ${gone}`);
  console.log(`pociągi: ${gone} odjazdów, szczelina przy peronie od ${gap.toFixed(2)} m`); }
// 7. Deska: rozpędzona ze skokiem nie przelatuje przez krawędź na tor.
{ let n = 0, off = 0; const none = { fwd: 0, back: 0, side: 0, crouch: 0 };
  for (const p of PLATFORMS) for (const s of [-1, 1]) for (const v of [4, 8]) for (const a of [0, 0.5]) for (const pop of [0, 1]) { const u = 30, c = s < 0 ? p.north(u) : p.south(u), [x, z] = toWorld(u, c - s * 4), [X, Z] = toWorld(u + 4 * Math.tan(a), c), k = new Skater(world, [], () => {}); k.place(x, z, Math.atan2(-(X - x), -(Z - z)), Y.platform); k.v = v; n++;
    for (let i = 0; i < 240; i++) { if (pop && i === Math.round((3 / v) * 60) - 12) { k.charge = 0.42; k.update({ ...none, gest: true, crouch: 1 }, 1 / 60); k.charge = 0.42; k.update({ ...none, gest: true, flick: { k: 1 } }, 1 / 60); } else k.update(none, 1 / 60); const w = toLocal(k.x, k.z)[1]; if (k.y < Y.platform - 0.1 || (w - (s < 0 ? p.north(toLocal(k.x, k.z)[0]) : p.south(toLocal(k.x, k.z)[0]))) * s > 0.02) { off++; break; } } }
  ok(!off, `deska za krawędzią peronu: ${off} z ${n}`); console.log(`deska przy krawędzi: ${n} prób, za krawędzią ${off}`); }
console.log(bad ? `BŁĄD: ${bad} usterek` : 'OK  dworzec: krawędzie peronów i stopnie dla deski'); process.exit(bad ? 1 : 0);
