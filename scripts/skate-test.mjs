// Tester deskorolki: bot wykonuje każdy trik z dobrym i złym wyczuciem, a potem losowo jeździ po mieście.
import { readFile } from 'node:fs/promises';
import { CollisionWorld } from '../src/player/collision.js';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { propSolid, propEdges, PROP } from '../src/data/props.js';
import { fountains } from '../src/data/fountains.js';
import { cityEdges } from '../src/skate/edges.js';
import { zagrodaSolids, zagrodaEdges, toWorld, toLocal, FRAME } from '../src/skate/zagroda.js';
import { Skater, TUNE } from '../src/skate/skater.js';
import { FLIPS } from '../src/skate/tricks.js';

const DT = 1 / 60, none = { fwd: 0, back: 0, side: 0, crouch: 0 };
let failed = 0;
const flat = () => new CollisionWorld({ minX: -500, maxX: 500, minZ: -500, maxZ: 500 });
// plan(s, t) zwraca wejście; t liczone od startu, s = Skater
function run({ v = 5.5, props = [], x = 0, z = 0, dir = 0, plan, time = 4 }) {
  const w = flat(), ev = [];
  props.forEach((p) => w.add(propSolid(p)));
  const s = new Skater(w, props.flatMap(propEdges), (type, d) => ev.push({ type, ...d }));
  s.place(x, z, dir); s.v = v;
  for (let t = 0; t < time; t += DT) { s.update({ ...none, ...plan(s, t) }, DT); if (ev.some((e) => e.type === 'land' || e.type === 'bail') && s.state !== 'air') break; }
  return { s, ev, land: ev.find((e) => e.type === 'land'), bail: ev.find((e) => e.type === 'bail') };
}
const crouch = (t, len = 0.55) => (t < len ? 1 : 0);
const check = (name, ok, r) => { if (!ok) failed++; console.log(`${ok ? 'OK  ' : 'BŁĄD'} ${name}: ${r.land ? r.land.names.join(' + ') + ` (${r.land.points} pkt${r.land.clean ? ', czysto' : ''})` : r.bail ? 'gleba, ' + r.bail.reason : 'nic'}`); };
const flipPlan = (key, off = 0) => (s, t) => ({ crouch: crouch(t), [key]: (s.state === 'air' && !s.flip && !s.flips.length && s.airT > 0.05) || (s.flip && Math.abs(s.flip.ang - FLIPS[key].period * (1 + off)) < (FLIPS[key].period / FLIPS[key].time) * DT * 0.51) ? 1 : 0 });
const spinPlan = (side, target, wind = 1) => (s, t) => ({ crouch: crouch(t), side: (s.state === 'roll' && t > 0.15 && t < 0.56) ? side * wind : s.state === 'air' && Math.abs(s.body) + Math.abs(s.spin) / 5.5 < target ? side : 0 });

let r;
r = run({ plan: (s, t) => ({ crouch: crouch(t) }) }); check('ollie', r.land?.ids.includes('ollie') && r.s.score > 0, r); console.log(`     wysokość ${(r.s.peak).toFixed(2)} m`);
r = run({ plan: flipPlan('kick') }); check('kickflip', r.land?.ids.includes('kick') && r.land.clean, r);
r = run({ plan: flipPlan('heel') }); check('heelflip', r.land?.ids.includes('heel'), r);
r = run({ plan: flipPlan('shove') }); check('shove-it', r.land?.ids.includes('shove'), r);
r = run({ plan: flipPlan('varial') }); check('varial kickflip', r.land?.ids.includes('varial'), r);
r = run({ plan: flipPlan('tre') }); check('360 flip', r.land?.ids.includes('tre'), r);
r = run({ plan: (s, t) => ({ crouch: crouch(t), kick: s.state === 'air' && !s.flip && !s.flips.length && s.airT > 0.32 ? 1 : 0, tre: 0 }) }); check('flip zaczęty za późno → gleba', !!r.bail, r);
r = run({ plan: (s, t) => ({ crouch: crouch(t), grab: s.state === 'air' && s.vy > -2.4 ? 1 : 0 }) }); check('grab puszczony na czas', r.land?.ids.includes('grab'), r);
r = run({ plan: (s, t) => ({ crouch: crouch(t), grab: s.state === 'air' ? 1 : 0 }) }); check('grab trzymany do ziemi → gleba', !!r.bail, r);
const hold = (s) => { const m = s.man, q = m.bal + m.balV * 0.35; return { fwd: q < -0.03 ? 1 : 0, back: q > 0.03 ? 1 : 0 }; };
r = run({ time: 6, plan: (s, t) => (s.man ? { ...hold(s), manual: s.man.t > 2 ? 1 : 0 } : { manual: t < 0.02 ? 1 : 0 }) }); check('manual 2 s z balansowaniem', r.land?.ids.includes('manual') && r.land.points > 200, r);
r = run({ time: 6, plan: (s, t) => (s.man ? { back: 1 } : { manual: t < 0.02 ? 1 : 0 }) }); check('manual, sam ogon → gleba', !!r.bail, r);
r = run({ time: 8, plan: (s, t) => (s.man ? { ...hold(s), manual: s.man.t > 1 ? 1 : 0 } : { ...flipPlan('kick')(s, t), manual: s.state === 'air' && s.vy < -1 ? 1 : 0 }) }); check('kickflip do manuala w jednej linii', r.land?.names.length === 2, r);
r = run({ plan: flipPlan('kick', 0.3) }); check('kickflip złapany za późno → gleba', !!r.bail, r);
r = run({ plan: (s) => ({ crouch: s.state === 'roll' && !s.airT && s.charge < 0.5 ? 1 : 0, kick: s.state === 'air' && !s.flip && s.airT > 0.05 ? 1 : 0 }) }); check('kickflip bez łapania → gleba', !!r.bail, r);
r = run({ plan: spinPlan(-1, Math.PI) }); check('frontside 180', r.land?.ids.includes('fs180'), r);
r = run({ plan: spinPlan(1, Math.PI) }); check('backside 180', r.land?.ids.includes('bs180'), r);
r = run({ plan: spinPlan(1, Math.PI * 2) }); check('360 z zamachem', r.land?.ids.includes('spin360'), r);
r = run({ plan: spinPlan(1, Math.PI * 2, 0) }); check('360 bez zamachu → nie wychodzi', !r.land?.ids.includes('spin360'), r);
r = run({ plan: spinPlan(1, Math.PI / 2 - 0.05, 0) }); check('obrót 90° → gleba', !!r.bail, r);

// Wyczucie sterowania.
{ const w = flat(), s = new Skater(w, []), pops = []; s.emit = (e, d) => e === 'pop' && pops.push(d.power); s.place(0, 0, 0); s.v = 5;
  for (let t = 0; t < 2.6; t += DT) s.update({ ...none, crouch: (t < 0.5) || (t > 0.7 && t < 1.9) ? 1 : 0 }, DT);
  const ok = pops.length === 2 && pops[1] > 0.6; if (!ok) failed++; console.log(`${ok ? 'OK  ' : 'BŁĄD'} spacja przytrzymana przed lądowaniem ładuje następne ollie (${pops.map((p) => p.toFixed(2)).join(', ')})`); }
{ const w = flat(), s = new Skater(w, []); s.place(0, 0, 0); s.v = 6.5; let turned = 0; for (let t = 0; t < 0.8; t += DT) { s.update({ ...none, back: 1, side: 1 }, DT); turned = Math.max(turned, Math.abs(s.body)); }
  const ok = s.v < 3 && turned > 1; if (!ok) failed++; console.log(`${ok ? 'OK  ' : 'BŁĄD'} powerslide: 6,5 → ${s.v.toFixed(1)} m/s, deska w poprzek ${(turned * 57.3).toFixed(0)}°`); }

// Najazd na murek i poręcz: równolegle, z lekkim skosem. Przeszkoda po prawej (frontside dla regular).
const balance = (s) => (s.bal + s.balV * 0.35 > 0.02 ? -1 : s.bal + s.balV * 0.35 < -0.02 ? 1 : 0);
function approach(type, kind, jumpAt, spin = 0, keep = true, tap = {}) {
  const p = { type, x: 0, z: 0, a: Math.PI / 2, len: 8, w: type === PROP.RAIL ? 0.06 : 0.7, h: type === PROP.RAIL ? 0.4 : 0.42 };
  const edgeX = -p.w / 2, skew = 0.16; // start po zachodniej stronie, jazda na północ (−z) z odchyleniem w prawo
  const z0 = 4 + 5, x0 = edgeX - (spin ? 0.28 : 0) - Math.tan(skew) * (z0 - 4 + 0.6 + 0.35);
  return run({ v: 5.5, props: [p], x: x0, z: z0, dir: -skew, time: 6, plan: (s) => {
    if (s.state === 'grind') return { side: keep ? balance(s) : 0 };
    if (s.state === 'air' && s.exitSlide) return {};
    const extra = s.state === 'air' && s.airT > 0.1 ? tap : {};
    const c = s.z > jumpAt && !s.airT ? 1 : 0;
    return { ...extra, crouch: c, side: spin && s.state === 'roll' && s.z < jumpAt + 2.2 && s.z > jumpAt ? spin : spin && s.state === 'air' && Math.abs(s.body) + Math.abs(s.spin) / 6 < Math.PI / 2 ? spin : 0, grind: s.state === 'air' && s.vy < 0.6 && s.y < p.h + 0.3 && s.grindT <= 0 ? 1 : 0 };
  } });
}
r = approach(PROP.LEDGE, '5050', 5.6); check('50-50 na murku', r.land?.ids.includes('5050'), r);
r = approach(PROP.RAIL, '5050', 5.6); check('50-50 na poręczy', r.land?.ids.includes('5050'), r);
r = approach(PROP.RAIL, 'slide', 5.6, 1); check('boardslide na poręczy', r.land?.ids.includes('boardslide'), r);
r = approach(PROP.LEDGE, 'slide', 5.6, 1); check('boardslide na murku', r.land?.ids.includes('boardslide'), r);
r = approach(PROP.LEDGE, '5050', 5.6, 0, true, { back: 1 }); check('5-0 na murku', r.land?.ids.includes('50'), r);
r = approach(PROP.LEDGE, '5050', 5.6, 0, true, { fwd: 1 }); check('nosegrind na murku', r.land?.ids.includes('nosegrind'), r);
r = approach(PROP.LEDGE, 'slide', 5.6, 1, true, { fwd: 1 }); check('noseslide na murku', r.land?.ids.includes('noseslide'), r);
r = approach(PROP.LEDGE, 'slide', 5.6, 1, true, { back: 1 }); check('tailslide na murku', r.land?.ids.includes('tailslide'), r);
r = approach(PROP.RAIL, '5050', 5.6, 0, false); console.log(`     bez balansowania: ${r.bail ? 'gleba, ' + r.bail.reason : 'przejechane'}`);

// Zagroda: najazd na rampy i pady, każdy z dobrą i złą prędkością.
function park({ u, v, east = true, speed, plan = () => ({}), time = 5 }) {
  const w = flat(), ev = [], [x, z] = toWorld(u, v), a = (FRAME.angle * Math.PI) / 180, tr = [];
  zagrodaSolids().forEach((q) => w.add(q));
  const s = new Skater(w, zagrodaEdges(), (type, d) => ev.push({ type, ...d }));
  s.place(x, z, Math.atan2(-Math.cos(a), -Math.sin(a)) + (east ? 0 : Math.PI)); s.v = speed; s.y = w.floor(x, z, 0);
  let top = 0;
  for (let t = 0; t < time; t += DT) { s.update({ ...none, ...plan(s, t, toLocal(s.x, s.z)) }, DT); top = Math.max(top, s.y); tr.push(toLocal(s.x, s.z)); if (w.hits(s.x, s.z, s.y, 0.12, 1.7, 0, 0.5)) ev.push({ type: 'inside' }); }
  return { s, ev, top, end: tr.at(-1), land: ev.find((e) => e.type === 'land' && e.points), bail: ev.find((e) => e.type === 'bail'), in: ev.some((e) => e.type === 'inside') };
}
const ride = (name, ok, q) => { if (!ok || q.in) failed++; console.log(`${ok && !q.in ? 'OK  ' : 'BŁĄD'} Zagroda, ${name}: szczyt ${q.top.toFixed(2)} m, koniec u=${q.end[0].toFixed(1)}, ${q.s.v.toFixed(1)} m/s${q.land ? ', ' + q.land.names.join(' + ') : ''}${q.bail ? ', gleba: ' + q.bail.reason : ''}${q.in ? ', W PRZESZKODZIE' : ''}`); };
let z = park({ u: -20, v: -7.2, speed: 3.4 }); ride('quarter powoli: zjazd tyłem', z.ev.some((e) => e.type === 'fakie') && z.top > 0.2 && z.top < 1.1 && !z.bail && z.end[0] < -11, z);
z = park({ u: -20, v: -7.2, speed: 7.2, time: 2.2, plan: (s) => ({ fwd: s.y > 0.3 ? 1 : 0 }) }); ride('quarter szybko z W: przelot na deski', z.top > 1.25 && !z.bail && z.end[0] > -9, z);
z = park({ u: -20, v: -7.2, speed: 7.2, time: 3.2 }); ride('quarter szybko bez W: lot i powrót na rampę', z.top > 1.25 && !z.bail && z.end[0] < -11 && z.land?.ids.includes('air'), z);
z = park({ u: -20, v: -7.2, speed: 7.2, time: 3.2, plan: (s) => ({ side: s.state === 'air' && Math.abs(s.body) + Math.abs(s.spin) / 5.5 < Math.PI ? -1 : 0 }) }); ride('quarter z obrotem 180', !z.bail && z.land?.ids.includes('fs180') && !z.s.switched, z);
z = park({ u: -27, v: -7.2, east: false, speed: 6.4, time: 2.6 }); ride('bank z rozpędu: przelot za rampę', z.top > 1 && !z.bail && z.end[0] < -36.6 && z.s.y === 0, z);
z = park({ u: -27, v: -7.2, east: false, speed: 2.8 }); ride('bank za wolno: powrót', z.ev.some((e) => e.type === 'fakie') && z.end[0] > -34.3 && !z.bail, z);
z = park({ u: -27, v: -7.2, east: false, speed: 6.6, time: 3, plan: (s) => ({ kick: s.state === 'air' && s.airT > 0.02 && ((!s.flip && !s.flips.length) || (s.flip && s.flip.ang > Math.PI * 2 - 0.15)) ? 1 : 0, crouch: s.state === 'roll' && s.y > 0 && s.y < 0.7 && s.popY === 0 ? 1 : 0 }) }); ride('kickflip z banku', z.land?.ids.includes('kick') && !z.bail, z);
z = park({ u: -6.5, v: 2, speed: 3, time: 1.6 }); ride('zjazd do niecki', z.s.y < -0.35 && !z.bail && z.end[0] < 2.9, z);
z = park({ u: -3.5, v: 2, speed: 5, time: 2.2, plan: (s, t, [u]) => ({ crouch: s.state === 'roll' && u < 0.4 && s.popY === 0 ? 1 : 0 }) }); ride('ollie z niecki', z.s.y === 0 && !z.bail && z.end[0] > 2.9, z);
z = park({ u: -14.5, v: -6, east: false, speed: 6, time: 2.6, plan: (s, t, [u]) => (s.state === 'grind' ? { side: s.bal > 0.03 ? -1 : s.bal < -0.03 ? 1 : 0 } : { crouch: s.state === 'roll' && u > -19.2 ? 1 : 0, grindHold: s.state === 'air' }) }); ride('ślizg po padzie, przytrzymane E', z.ev.some((e) => e.type === 'grind') && !z.bail, z);
z = park({ u: -3.5, v: -9.3, speed: 0 }); ride('postój obok', z.top === 0, z);

// Losowa jazda po mieście: bez przenikania i bez zawieszeń.
const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), world = CollisionWorld.fromCity(city);
const edges = cityEdges(city, world), paths = Object.values(city.tiles).flatMap((t) => t.paths.map((p) => p.p));
// Ślizg po okrągłej cembrowinie: przejście przez wiele krótkich krawędzi bez zeskoku, i lądowanie w wodzie.
{
  const f = fountains(city).reduce((a, b) => (Math.hypot(b.x + 71, b.z + 220) < Math.hypot(a.x + 71, a.z + 220) ? b : a)), ring = f.ring, e = edges.find((q) => q.y === 0.5 && Math.hypot(q.ax - ring[0][0], q.az - ring[0][1]) < 0.01), L = Math.hypot(e.bx - e.ax, e.bz - e.az), ux = (e.bx - e.ax) / L, uz = (e.bz - e.az) / L, seen = new Set();
  const s = new Skater(world, edges); s.place(e.ax + ux * 0.2, e.az + uz * 0.2, Math.atan2(-ux, -uz)); s.v = 6; s.y = 0.6; s.startAir(); s.vy = 0; s.grindT = 0.3; let t = 0;
  for (; t < 3 && (s.state === 'grind' || t < 0.3); t += DT) { s.update({ ...none, side: s.bal > 0.03 ? -1 : s.bal < -0.03 ? 1 : 0 }, DT); if (s.grind) seen.add(s.grind.e); }
  const good = seen.size > 6; if (!good) failed++; console.log(`${good ? 'OK  ' : 'BŁĄD'} ślizg po cembrowinie fontanny: ${seen.size} krawędzi, ${t.toFixed(1)} s`);
  let why = ''; const w = new Skater(world, edges, (k, d) => { if (k === 'bail') why = d.reason; }); w.place(f.x + 3, f.z + 3, 0); w.y = 1.2; w.startAir(); w.vy = 0; for (let i = 0; i < 180; i++) w.update(none, DT);
  const wet = why === 'Kąpiel w fontannie' && !world.water(w.x, w.z); if (!wet) failed++; console.log(`${wet ? 'OK  ' : 'BŁĄD'} wpadnięcie do fontanny: „${why}”, potem powrót na brzeg`);
}
console.log(`krawędzie do ślizgu: ${edges.length}, razem ${(edges.reduce((a, q) => a + Math.hypot(q.bx - q.ax, q.bz - q.az), 0) / 1000).toFixed(1)} km`);
let seed = 99; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const bad = [], count = {}; let km = 0;
for (let i = 0; i < 300; i++) {
  const p = paths[Math.floor(rand() * paths.length)], q = i % 5 ? [p[0] / 100, p[1] / 100] : toWorld(rand() * 60 - 36, rand() * 14 - 8), f = world.findFree(q[0], q[1]), s = new Skater(world, edges, (e) => { count[e] = (count[e] || 0) + 1; });
  s.place(f.x, f.z, rand() * 6.28);
  let side = 0, cr = 0;
  for (let t = 0; t < 40; t += DT) {
    if (rand() < 0.03) side = Math.floor(rand() * 3) - 1;
    if (rand() < 0.03) cr = 1 - cr;
    const ox = s.x, oz = s.z;
    s.update({ fwd: 1, back: 0, side, crouch: cr, kick: rand() < 0.05, heel: rand() < 0.02, shove: rand() < 0.02, varial: rand() < 0.01, tre: rand() < 0.01, manual: rand() < 0.02, grab: rand() < 0.3, grind: rand() < 0.1 }, DT);
    km += Math.hypot(s.x - ox, s.z - oz) / 1000;
    if (!Number.isFinite(s.x + s.y + s.v) || world.hits(s.x, s.z, s.y, 0.12, 1.7, 0, 0.5)) { bad.push(`(${s.x.toFixed(1)}, ${s.z.toFixed(1)}) ${s.state}`); break; }
  }
}
if (bad.length) failed++;
console.log(`${bad.length ? 'BŁĄD' : 'OK  '} 300 losowych przejazdów, ${km.toFixed(0)} km: przenikania ${bad.length}`, bad.slice(0, 6).join(' '), JSON.stringify(count));
process.exit(failed ? 1 : 0);
