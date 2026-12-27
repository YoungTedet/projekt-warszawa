// Test stacji Świętokrzyska: bot schodzi i wychodzi każdym z 9 wejść, przechodzi antresolę z końca w koniec, bramki, jeździ windami i próbuje przeniknąć przez ściany.
import { ROUTES1, ROUTES2 } from '../src/underground/swieto-routes.js';
import { readFile } from 'node:fs/promises';
import { CollisionWorld } from '../src/player/collision.js';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { Mover, PROFILES } from '../src/player/movement.js';
import { M1, M2, Y, ENTRANCES, LINE1, LINE2, FLAPS, GATES, DESC, M1P, TUBES, BANKS, M2P, LINKRUNS } from '../src/underground/swieto-plan.js';
import { MetroSim } from '../src/underground/metro-sim.js';
import { underground, AREA3 } from '../src/underground/plan.js';

const city = JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url))); applyLandmarks(city);
const world = CollisionWorld.fromCity(city), { radius: R, height: H } = PROFILES.walk, sims = [new MetroSim(LINE1), new MetroSim(LINE2)], U = 0, A = Y.hall; let bad = 0;
const say = (ok, name, more = '') => { if (!ok) bad++; if (!ok || process.argv.includes('-v')) console.log(`${ok ? 'ok ' : 'ŹLE'} ${name}${more ? ': ' + more : ''}`); };
const where = (m) => `(M1 ${M1.ST(m.x, m.z).map((v) => v.toFixed(1))}; M2 ${M2.ST(m.x, m.z).map((v) => v.toFixed(1))}; y ${m.y.toFixed(2)}; x ${m.x.toFixed(1)}, z ${m.z.toFixed(1)})`, a = (...p) => M1.P(...p), b = (...p) => M2.P(...p);
function walk(name, to, y0, y1) {
  const m = new Mover(world); m.teleport(...to[0], 0, y0); let k = 1, best = 1e9, since = 0, time = 0;
  while (k < to.length && time < 400) {
    const [gx, gz] = to[k], d = Math.hypot(gx - m.x, gz - m.z); if (d < 0.45) { k++; best = 1e9; since = 0; continue; }
    if (d < best - 0.01) { best = d; since = 0; } else since += 1 / 60; if (since > 3) { say(false, name, `stoi w ${where(m)} w drodze do punktu ${k}`); return m; }
    m.yaw = Math.atan2(-(gx - m.x), -(gz - m.z)); for (const s of sims) s.update(1 / 60, m); m.update({ fwd: 1, side: 0, up: 0, fast: false }, 1 / 60); time += 1 / 60;
    if (world.hits(m.x, m.z, m.y, R, H, 0.05)) { say(false, name, `w ścianie ${where(m)}`); return m; }
  }
  say(Math.abs(m.y - y1) < 0.25, name, `${where(m)}, ${time.toFixed(0)} s`); return m;
}
// Każde wejście: środkiem i przy obu poręczach, w dół i w górę; deska musi rozpoznać stopnie.
for (const e of ENTRANCES) {
  const at = (u, v) => e.F.P(e.lo[0] + e.dir[0] * u + e.dir[1] * v, e.lo[1] + e.dir[1] * u + e.dir[0] * v);
  for (const v of [0, -e.w / 2 + 0.6, e.w / 2 - 0.6]) { const line = [at(e.L + 1.6, v), at(e.L - 0.5, v), at(-1, v)]; walk(`wejście ${e.nr} w dół (${v.toFixed(1)})`, line, U, A); walk(`wejście ${e.nr} w górę (${v.toFixed(1)})`, [...line].reverse(), A, U); }
  let n = 0; for (const r of e.runs) for (let i = 1; i < 10; i++) { const x = r.a[0] + ((r.b[0] - r.a[0]) * i) / 10, z = r.a[1] + ((r.b[1] - r.a[1]) * i) / 10; if (!world.stairs(x, z, r.y0 + ((r.y1 - r.y0) * i) / 10)) n++; } say(!n, `wejście ${e.nr}: stopnie dla deski`, `${n} punktów bez stopni`);
}
// Z każdego wejścia do każdego: przez środek antresoli.
const HUB = { 1: [b(-19.3, 24), b(-19.3, 9.9)], 2: [b(0.5, 13.7), b(-6, 12), b(-9, 9.9)], 3: [b(2.5, -9.3), b(-9.5, -9.4), b(-10.2, 0), b(-10.2, 9.8)], 4: [b(-3.6, -9.6), b(-10, -9), b(-10.2, 9.8)], 5: [b(-57.15, -34), b(-57.15, -9.5), b(-45, -5.4), b(-44.5, 9.8)], 6: [b(-96, -17.2), b(-86, -17), b(-78, -8), b(-45, -7), b(-44.5, 6)], 7: [b(-95, 31.1), b(-80, 31.1), b(-80, 12), b(-77, 8.8), b(-45, 7)], 8: [b(-66.8, 40), b(-66.8, 32), b(-80, 30), b(-80, 12), b(-77, 8.8), b(-45, 7)], 9: [a(-55.8, -14), a(-55.8, -8.5), a(62, -8.5), b(-80, 30), b(-80, 12), b(-77, 8.8), b(-45, 7)] };
for (const [nr, p] of Object.entries(HUB)) { walk(`od wejścia ${nr} do środka hali`, [...p, b(-24, 6.8)], A, A); walk(`ze środka hali do wejścia ${nr}`, [b(-24, 6.8), ...[...p].reverse()], A, A); }
// Bramki: każda przepuszcza w obie strony.
for (const g of GATES) for (const f of FLAPS[g.F === M1 ? 'm1' : 'm2'].filter((q) => Math.abs((q.axis === 's' ? q.s : q.t) - g.at) < 0.01 && q.axis === g.axis && (q.axis === 's' ? q.t : q.s) > g.from && (q.axis === 's' ? q.t : q.s) < g.to)) { const p = (d) => (f.axis === 's' ? g.F.P(f.s + d, f.t) : g.F.P(f.s, f.t + d)); walk(`bramka ${g.id}`, [p(-1.6), p(1.6)], A, A); walk(`bramka ${g.id} z powrotem`, [p(1.6), p(-1.6)], A, A); }
// Peron M1: schody stałe w obie strony przy obu ścianach, ruchome zgodnie z kierunkiem, przejście z końca w koniec obok tuneli.
for (const q of DESC) { const at = (u, t) => a(q.top + q.dir * u, t); for (const t of [-2.4, -1.5, -0.6]) { const L = [at(-1.5, t), at(q.run + 1.5, t)]; walk(`M1 ${q.id}, schody w dół (${t})`, L, A, Y.m1); walk(`M1 ${q.id}, schody w górę (${t})`, [...L].reverse(), Y.m1, A); }
  for (const [t, dir] of q.lanes) { const L = [at(-1.5, t), at(1, t), at(q.run - 0.6, t), at(q.run + 1.5, t)]; if (dir < 0) walk(`M1 ${q.id}, ruchome w dół`, L, A, Y.m1); else walk(`M1 ${q.id}, ruchome w górę`, L.reverse(), Y.m1, A); }
  let n = 0; for (let u = 0.6; u < q.run - 0.4; u += 0.7) if (!world.stairs(...at(u, -1.5), A - (u * (A - Y.m1)) / q.run)) n++; say(!n, `M1 ${q.id}: stopnie dla deski`, `${n} punktów bez stopni`); }
for (const t of [-4.6, 4.4]) { const L = [a(-59, t), a(59, t)]; walk(`peron M1 wzdłuż (${t})`, L, Y.m1, Y.m1); walk(`peron M1 z powrotem (${t})`, L.reverse(), Y.m1, Y.m1); }
// Peron M2: każdy bieg ruchomy zgodnie z kierunkiem, od bramek; przejście wzdłuż peronu przy obu krawędziach, środkiem i pod schodami.
for (const q of TUBES) for (const [t, dir] of q.lanes) { const L = [b(q.top - 1.2, t), b(q.top + 0.8, t), b(q.top + q.L - 0.6, t), b(q.top + q.L + 2, t)]; walk(`${q.id}, ruchome ${t.toFixed(2)}`, dir < 0 ? L : L.reverse(), dir < 0 ? A : Y.m2, dir < 0 ? Y.m2 : A); }
for (const t of [-5.4, 5.4, 2.9]) { const L = [b(-59, t), b(59, t)]; walk(`peron M2 wzdłuż (${t})`, L, Y.m2, Y.m2); walk(`peron M2 z powrotem (${t})`, L.reverse(), Y.m2, Y.m2); }
walk('od bramek M2 na peron', [b(-68, 8), b(-67.7, 4.8), b(-62, -2.5), b(-58, -2.55), b(-33, -2.55), b(-30, 0)], A, Y.m2);
// Łącznik: z peronu M1 na peron M2 i z powrotem, bez bramek; schody stałe na całej szerokości.
{ const q = BANKS.find((v) => v.id === 'łącznik'), e = q.top + q.L, mid = [b(-82, 1), b(-81, -0.6), b(-70, -0.4), b(-57.6, 0)]; for (const [t, dir] of q.lanes) { const up = [a(50, -4.4), a(58, -4.4), a(62.5, -3), a(70, t), a(72, t), a(e - 0.6, t), a(e + 1.5, t), a(88.6, -1.6), ...mid]; walk(`łącznik, ruchome ${t}`, dir < 0 ? up : up.reverse(), dir < 0 ? Y.m1 : Y.m2, dir < 0 ? Y.m2 : Y.m1); }
  walk('galeria do windy', [a(62.5, 0), a(66.6, 3.6), b(-77.2, 24), b(-77.2, 5.5), b(-79.7, 5.5), b(-79.7, 3.4)], Y.m1, Y.m1); walk('galeria z powrotem', [b(-79.7, 3.4), b(-79.7, 5.5), b(-77.2, 5.5), b(-77.2, 24), a(66.6, 3.6), a(62.5, 0)], Y.m1, Y.m1);
  for (const s of [-85, -82, -79.5]) { const L = [b(s, 5.4), b(s, 1.2)]; walk(`łącznik, schody górne (${s})`, L, Y.link, LINKRUNS[0].y0); walk(`łącznik, schody górne w górę (${s})`, L.reverse(), LINKRUNS[0].y0, Y.link); } for (const t of [-2.8, 0, 1.8]) { const L = [b(-79.6, t), b(-74.3, t)]; walk(`łącznik, schody dolne (${t})`, L, LINKRUNS[0].y0, Y.m2); walk(`łącznik, schody dolne w górę (${t})`, L.reverse(), Y.m2, LINKRUNS[0].y0); } }
// Podróżni: każda trasa z ulicy lub łącznika do najbliższych i najdalszych miejsc czekania oraz od każdych drzwi do wyjścia.
for (const R of [ROUTES1, ROUTES2]) for (const side of [-1, 1]) {
  const P = (L) => L.map((p) => R.frame.P(...p)), Q = R.spots[side > 0 ? 1 : 0].map((q, i, L) => (i % 5 === 0 || i === L.length - 1 ? q : null)).filter(Boolean);
  R.enter(side).forEach((e, i) => { const y = R.B; walk(`${R.name} podróżny ${side}, zejście ${i + 1}`, P(e.p), e.y, y); for (const q of Q) walk(`${R.name} podróżny ${side}, zejście ${i + 1} do ${q.map((v) => v.toFixed(1))}`, P([e.p.at(-1), ...R.last(e, side, q)]), y, y); });
  for (const o of R.exits) { const p = [[o.s, R.T(side, 5.7)], ...o.p(side)]; walk(`${R.name} podróżny ${side}, wyjście z ${o.s}`, P(p), R.B, 0); }
  for (const d of R.doors) { const L = R.exit(side, d); walk(`${R.name} podróżny ${side}, drzwi ${d.toFixed(1)}`, P(L.slice(0, 2)), R.B, R.B); }
  for (const q of Q) { const d = R.doors.reduce((m, v) => (Math.abs(v - q[0]) < Math.abs(m - q[0]) ? v : m)), t = R.T(side, 5.7); walk(`${R.name} podróżny ${side}, wsiadanie z ${q.map((v) => v.toFixed(1))}`, P([q, [q[0], t], [d, t]]), R.B, R.B); }
}
// Pociągi: stają na peronie, a drzwi są po stronie peronu.
for (const [l, p] of [[LINE1, M1P], [LINE2, M2P]]) for (const k of l.tracks) say(Math.sign(-k.t) === k.side && Math.abs(Math.abs(k.t) - 1.34 - p.half - 0.14) < 0.03, `tor do ${k.to} przy krawędzi peronu`);
for (const l of [LINE1, LINE2]) { const s = new MetroSim(l), seen = [0, 0]; for (let i = 0; i < 200 * 30; i++) { s.update(1 / 30, null); s.trains.forEach((q, j) => { if (q.on && q.v === 0 && q.door > 0.9 && Math.abs(q.s) < 0.1) seen[j]++; }); } say(seen.every((n) => n > 300), `${l.name}: pociągi stają i otwierają drzwi`, seen.join()); }
// Windy: na każdym sąsiednim poziomie da się wejść, wjechać i wysiąść.
for (const st of [LINE1, LINE2]) for (const l of st.lifts) for (const [from, to] of l.stops.slice(1).flatMap((v, i) => [[l.stops[i].y, v.y], [v.y, l.stops[i].y]])) {
  const sim = sims[st === LINE1 ? 0 : 1], q = l.stops.find((v) => v.y === from), k = q.door === 's1' ? 1 : -1, end = l.stops.find((v) => v.y === to).door === 's1' ? 1 : -1, out0 = st.frame.P(l.s[k > 0 ? 1 : 0] + k * 1.4, l.mid[1]), out1 = st.frame.P(l.s[end > 0 ? 1 : 0] + end * 1.4, l.mid[1]), mid = st.frame.P(...l.mid), m = new Mover(world); m.teleport(...out0, 0, from); let stage = 0;
  for (let i = 0; i < 60 * 60 && stage < 2; i++) { const [gx, gz] = stage ? out1 : mid, d = Math.hypot(gx - m.x, gz - m.z); if (!stage && Math.abs(m.y - to) < 0.02 && d < 0.6) stage = 1; if (stage && d < 0.4) stage = 2; m.yaw = Math.atan2(-(gx - m.x), -(gz - m.z)); sim.update(1 / 60, m); m.update({ fwd: d > 0.2 ? 1 : 0, side: 0, up: 0, fast: false }, 1 / 60); if (world.hits(m.x, m.z, m.y, R, H, 0.05)) { say(false, `winda ${l.id}`, `w ścianie ${where(m)}`); break; } }
  say(stage === 2 && Math.abs(m.y - to) < 0.05, `winda ${l.id} ${from} → ${to}`, where(m));
}
// Losowe błądzenie: nikt nie wypada poza posadzki ani nie wchodzi w ścianę.
{ const { levels } = underground(); let r = 5, out = 0; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, rooms = levels.pieces.filter((p) => /^swieto (hala|korytarz|pasaż|skrzyż|bramki|łącznik|zatoka|peron)/.test(p.id));
  for (let i = 0; i < 160; i++) { const p = rooms[i % rooms.length], [x0, z0, x1, z1] = p.box; let x, z, n = 0; do { x = x0 + rnd() * (x1 - x0); z = z0 + rnd() * (z1 - z0); } while ((levels.piece(x, p.y + 0.1, z) !== p || world.hits(x, z, p.y, R + 0.05, H, 0.05)) && n++ < 400); if (n >= 400) continue;
    const m = new Mover(world); m.teleport(x, z, 0, p.y); let yaw = rnd() * 6.28; for (let k = 0; k < 60 * 12; k++) { if (k % 50 === 0) yaw += (rnd() - 0.5) * 2.4; m.yaw = yaw; for (const s of sims) s.update(1 / 60, m); m.update({ fwd: 1, side: 0, up: 0, fast: i % 2 === 0 }, 1 / 60); if ([LINE1, LINE2].some((l) => l.lifts.some((q) => Math.hypot(...l.frame.P(...q.mid).map((v, j) => v - (j ? m.z : m.x))) < 2.6))) break; /* windy sprawdza osobny test */ if (m.y < Y.m2 - 0.1 || world.hits(m.x, m.z, m.y, R, H, 0.05) || (m.y < -0.5 && !levels.piece(m.x, m.y + 0.1, m.z))) { out++; say(false, `błądzenie z „${p.id}”`, where(m)); break; } } }
  say(!out, 'losowe błądzenie'); const far = levels.pieces.filter((p) => p.id.startsWith('swieto') && !(p.box[0] > AREA3.x + 2 && p.box[1] > AREA3.z + 2 && p.box[2] < AREA3.x + AREA3.w - 2 && p.box[3] < AREA3.z + AREA3.h - 2)); say(!far.length, 'zasięg światła', far.map((p) => p.id).join()); }
console.log(bad ? `Świętokrzyska: ${bad} błędów` : 'Świętokrzyska: wszystko w porządku'); process.exit(bad ? 1 : 0);
