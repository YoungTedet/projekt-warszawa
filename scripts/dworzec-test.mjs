// Tester podziemi Dworca Centralnego: zejścia z hali, galeria, perony, brak dziur i wpadania, deska na schodach.
import { readFile } from 'node:fs/promises';
import { CollisionWorld } from '../src/player/collision.js';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { Mover, PROFILES } from '../src/player/movement.js';
import { underground } from '../src/underground/plan.js';
import { Skater } from '../src/skate/skater.js';
import { StationTraffic, cars, SIDE, HEADWAY, BODY, DWELL } from '../src/underground/dworzec-ruch.js';
import { PLATFORMS, ESC, Y, PIT, HALF, GAL, U0, U1, toWorld, toLocal, TRACKS, at } from '../src/underground/dworzec-plan.js';
import { cone, SLACK } from '../src/underground/okna.js';
import { Travellers, COUNT } from '../src/underground/dworzec-podrozni.js';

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
// 8. Tablica w hali: kolejne odjazdy po czasie, te same pociągi, godziny i perony co na ekranach, a godzina nie zmienia się w czasie.
{ let now = 1e6; const sim = new StationTraffic(0, () => now), seen = new Map(); let wrong = 0, rows = 0;
  for (let t = 0; t < 900; t += 0.5) { sim.update(0.5); now += 0.5; const l = sim.departures(18); if (l.length !== 18) wrong++; l.forEach((k, i) => { rows++; if (i && k.left - k.late * 60 < l[i - 1].left - l[i - 1].late * 60) wrong++; const id = `${k.tor}/${k.n}`; if (seen.has(id) && seen.get(id) !== k.at) wrong++; seen.set(id, k.at); }); for (let tor = 1; tor <= 8; tor++) { const a = sim.board(tor)[0], b = sim.departures(60).find((k) => k.tor === tor && k.n === a.n); if (!b || b.name !== a.name || b.at !== a.at || b.to !== a.to) wrong++; } }
  ok(!wrong, `tablica w hali niezgodna z ekranami: ${wrong} razy`); console.log(`tablica w hali: ${rows} wierszy, niezgodności ${wrong}`); }
// 9. Podróżni: idą po podłodze, nie wchodzą w ściany ani meble, wsiadają i wysiadają tylko przez otwarte drzwi, pojawiają się i znikają poza wzrokiem.
{ const sim = new StationTraffic(), go = new Travellers(sim), dt = 0.1, was = go.list.map(() => ({ live: false })), n = { air: 0, wall: 0, track: 0, door: 0, pop: 0, jump: 0 }, first = {}, done = { board: 0, alight: 0, up: 0, down: 0 }; let slow = 0, few = 99, near = 0;
  const views = [[-4, 10.5, Y.platform], [-60, 13, Y.platform], [30, -10, Y.platform], [-29, 0, Y.gallery], [6, 9, 0], [-80, -31, Y.platform], [-40, 31, Y.platform]], fail = (k, p, why = '') => { n[k]++; first[k] ??= `${p.mode} ${p.u.toFixed(1)}, ${p.v.toFixed(1)}, y ${p.y.toFixed(2)} ${why}`; };
  for (let t = 0, f = 0; t < 1750; t += dt, f++) {
    const [u, v, y] = views[Math.floor(t / 150) % views.length], a = t * 0.21, me = { u, v, y }, cam = { u, v, y: y + 1.7, fu: Math.cos(a), fv: Math.sin(a) }, switched = t % 150 < 0.35; sim.update(dt); go.update(dt, me, cam);
    if (t > 60 && t % 150 > 60) { const c = go.crew(go.near); if (y < -6) few = Math.min(few, c); }
    go.list.forEach((p, i) => {
      const o = was[i], s = SIDE[p.tor], q = sim.trains[p.tor - 1], pl = PLATFORMS.find((w) => w.no === p.home), inside = pl && p.y > Y.platform - 0.01 && p.y < -9.05 && (p.v < pl.north(p.u) || p.v > pl.south(p.u));
      if (p.live && !o.live) { if (p.mode === 'out') done.alight++; else if (p.mode === 'in') done.down++; if (!inside && !switched && !go.hidden(p.u, p.v, p.y)) fail('pop', p, 'pojawia się'); }
      if (!p.live && o.live) { if (o.inside) done.board++; else if (o.mode === 'out') done.up++; if (!o.inside && !switched && !go.hidden(o.u, o.v, o.y) && o.t < 400) fail('pop', { ...o }, 'znika'); }
      if (p.live && o.live && Math.hypot(p.u - o.u, p.v - o.v) > 2.2 * dt) fail('jump', p);
      if (p.live && o.live && inside !== o.inside && (q.phase !== 'stoi' || q.door < 0.55)) fail('door', p, `drzwi ${q.door.toFixed(2)}`); if (p.live && !inside && p.mode === 'wait' && p.y < Y.platform - 0.05) fail('track', p);
      if (p.live && !inside && (f + i) % 4 === 0) { const [x, z] = toWorld(p.u, p.v), h = levels.floor(x, z, p.y + 0.3); const nearSill = pl && p.y < -9.05 && Math.min(p.v - pl.north(p.u), pl.south(p.u) - p.v) < 0.9; if (p.y < -0.05 && Math.abs(h - p.y) > 0.3 && !nearSill) fail('air', p, `podłoga ${h.toFixed(2)}`); if (!nearSill && world.hits(x, z, p.y + 0.02, 0.2, 1.6)) fail('wall', p); }
      if ((p.mode === 'in' || p.mode === 'out') && p.live) slow = Math.max(slow, p.t); was[i] = { live: p.live, mode: p.mode, u: p.u, v: p.v, y: p.y, inside, t: p.t };
    });
  }
  for (const k in n) ok(!n[k], `podróżni, ${k}: ${n[k]} razy, np. ${first[k]}`); ok(done.board > 60 && done.alight > 60 && done.up > 40 && done.down > 40 && few > 5, `za mało ruchu: ${JSON.stringify(done)}`); ok(slow < 400, `ktoś utknął na ${slow.toFixed(0)} s`);
  console.log(`podróżni (${COUNT}): wsiadło ${done.board}, wysiadło ${done.alight}, wyszło z dworca ${done.up}, przyszło ${done.down}, najdłuższa droga ${slow.toFixed(0)} s, najmniej na bliskim peronie ${few}`); }
// 10. Okna hali: punkt widziany przez okno z dowolnego miejsca w promieniu SLACK od oka zawsze leży w ostrosłupie, a to, co daleko z boku, odpada.
{ let seed = 7, lost = 0, n = 0, cut = 0; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, win = [[-5, 0, 0], [5, 0, 0], [5, 3, 0], [-5, 3, 0]];
  for (let k = 0; k < 4000; k++) {
    const eye = [R() * 30 - 15, R() * 10 - 5, R() * 21 - 22], c = cone(eye, win), has = (q) => c.every((a) => a[0] * q[0] + a[1] * q[1] + a[2] * q[2] + a[3] >= -1e-6);
    for (let i = 0; i < 20; i++) { let d; do d = [R() * 2 - 1, R() * 2 - 1, R() * 2 - 1]; while (Math.hypot(...d) > 1); const e = eye.map((q, j) => q + d[j] * SLACK * 0.99), p = [R() * 10 - 5, R() * 3, 0], t = 1 + R() * 200; if (e[2] >= -1e-3) continue; n++; if (!has(e.map((q, j) => q + (p[j] - q) * t))) lost++; }
    if (eye[2] < -4 && !has([0, 400, 20])) cut++;
  }
  ok(!lost, `okna hali: ${lost} z ${n} widocznych punktów poza ostrosłupem`); ok(cut > 2000, `okna hali niczego nie odcinają: ${cut}`); console.log(`okna hali: ${n} promieni, zgubionych ${lost}`); }
console.log(bad ? `BŁĄD: ${bad} usterek` : 'OK  dworzec: krawędzie peronów i stopnie dla deski'); process.exit(bad ? 1 : 0);
