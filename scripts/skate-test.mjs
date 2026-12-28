// Tester deskorolki: bot wykonuje każdy trik z dobrym i złym wyczuciem, a potem losowo jeździ po mieście.
import { readFile } from 'node:fs/promises';
import { CollisionWorld } from '../src/player/collision.js';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { propSolid, propEdges, PROP } from '../src/data/props.js';
import { fountains } from '../src/data/fountains.js';
import { cityEdges } from '../src/skate/edges.js';
import { Kerbs } from '../src/skate/kerbs.js';
import { zagrodaSolids, zagrodaEdges, toWorld, toLocal, FRAME } from '../src/skate/zagroda.js';
import { Skater, TUNE } from '../src/skate/skater.js';
import { FLIPS, why } from '../src/skate/tricks.js';
import { SkateCam, CAM, trunks } from '../src/skate/camera.js';
import { placeSpots } from '../src/skate/spots.js';
import { Odskok } from '../src/people/odskok.js';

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

// Linie: revert i manual przedłużają linię po lądowaniu, a powtórki dają mniej punktów.
const all = (plan, { v = 6, time = 5, ...o } = {}) => { const w = flat(), ev = [], s = new Skater(w, [], (type, d) => ev.push({ type, ...d })); s.place(0, 0, 0); s.v = v; Object.assign(s, o); for (let t = 0; t < time; t += DT) s.update({ ...none, ...plan(s, t) }, DT); return { s, ev, lands: ev.filter((e) => e.type === 'land'), commits: ev.filter((e) => e.type === 'commit'), bail: ev.find((e) => e.type === 'bail') }; };
const tell = (name, ok, info) => { if (!ok) failed++; console.log(`${ok ? 'OK  ' : 'BŁĄD'} ${name}: ${info}`); };
{ let used = 0; const q = all((s, t) => ({ ...flipPlan('kick')(s, t), kick: used ? 0 : flipPlan('kick')(s, t).kick, revert: s.tail && !used ? (used = 1) : 0 })); const last = q.lands.at(-1); tell('kickflip, potem revert w jednej linii', last?.ids.includes('revert') && last.ids.includes('kick') && q.commits.length === 1 && q.s.switched, last?.names.join(' + ')); tell('punkty linii liczą się raz', q.s.score === last?.points, `${q.s.score} = ${last?.points}`); }
{ let used = 0; const q = all((s, t) => ({ ...flipPlan('heel')(s, t), revert: s.tail && s.linkT < 0.1 && !used && s.state === 'roll' && (used = 1) ? 0 : t > 3 && !s.rev ? 0 : 0 })); tell('bez revertu linia zamyka się sama', q.commits.length === 1, `${q.lands.length} lądowanie, ${q.commits.length} zamknięcie`); }
{ const q = all((s, t) => ({ crouch: (t % 1.4) < 0.5 ? 1 : 0, manual: s.state === 'air' && s.vy < -1 ? 1 : 0, ...(s.man ? hold(s) : {}) }), { time: 4 }); tell('powtórki trików w linii są warte mniej', q.s.fresh(['x']) === 1 && (() => { q.s.ids = ['ollie']; return q.s.fresh(['ollie']) === 0.5; })(), 'drugi raz połowa punktów'); }
{ const b = run({ plan: spinPlan(1, Math.PI / 2 - 0.05, 0) }).bail, c = run({ plan: flipPlan('kick', 0.3) }).bail; tell('każda gleba podaje przyczynę', !!why(b.reason, b.why) && !!why(c.reason, c.why), `„${why(b.reason, b.why)}” / „${why(c.reason, c.why)}”`); }
{ const q = all((s, t) => ({ fwd: 1 }), { v: 0, time: 6 }), g = all((s, t) => ({ fwd: 1 }), { v: 0, time: 6, surface: () => 2.4 }); tell('trawa hamuje', g.s.v < q.s.v * 0.65 && g.s.v > 0.5, `${q.s.v.toFixed(1)} m/s po betonie, ${g.s.v.toFixed(1)} m/s po trawie`); }
{ let at = 0; const q = all((s, t) => ({ crouch: crouch(t), kick: s.state === 'air' && s.airT > 0.3 && !s.flip ? 1 : 0, skip: s.state === 'bail' && s.bailT > 0.8 && !at ? (at = t) : 0 }), { time: 4 }); tell('po glebie skrót stawia na nogi, a na deskę nikt nie wchodzi sam', q.bail && q.s.state === 'off' && q.ev.filter((e) => e.type === 'recover').length === 1 && q.s.loose?.fell, `gleba „${q.bail?.reason}”, stan ${q.s.state}`); q.s.place(q.s.x, q.s.z, 0); tell('   place() stawia z powrotem na desce', q.s.state === 'roll' && !q.s.loose, q.s.state); }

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

// Człowiek na drodze: szybko gleba przed nim, wolno deska staje, a odjechać można.
{
  const go = (v, side = 0, frame = 1 / 60, dir = 0) => { const p = { x: side, z: -4 }, ev = [], s = new Skater(new CollisionWorld({ minX: -99, maxX: 99, minZ: -99, maxZ: 99 }), [], (t, d) => ev.push(d?.reason ?? t)); s.people = (x, z) => (Math.hypot(x - p.x, z - p.z) < 0.32 ? p : null); s.place(0, dir ? -3.75 : 0, dir); s.v = v; let near = 9; for (let t = 0; t < 4; t += frame) { s.update(none, frame); near = Math.min(near, Math.hypot(s.x - p.x, s.z - p.z)); } return { s, near, hit: ev.includes('Zderzenie z człowiekiem'), rub: ev.filter((e) => e === 'brush').length }; };
  const fast = [2, 6, 9.7, 14].flatMap((v) => [1 / 60, 1 / 15].map((f) => go(v, 0, f))), slow = go(1.3), by = go(9.7, 0.6), away = go(1, 0, 1 / 60, Math.PI), good = fast.every((r) => r.hit && r.s.z > -14 /* potrącony też się przewraca, więc ciało leci dalej razem z nim */) && !slow.hit && slow.s.v === 0 && slow.near > 0.3 && !by.hit && by.s.state === 'roll' && !away.hit && away.s.z > -3.2; if (!good) failed++;
  console.log(`${good ? 'OK  ' : 'BŁĄD'} człowiek na drodze: ${fast.length} zderzeń z glebą, ciało najbliżej ${Math.min(...fast.map((r) => r.near)).toFixed(2)} m; przy 1,3 m/s staje ${slow.near.toFixed(2)} m przed nim; 60 cm obok przejeżdża`);
  const rub = [2.5, 6, 9.7, 13].flatMap((v) => [-0.24, 0.24].flatMap((x) => [1 / 60, 1 / 15].map((f) => [v, x, go(v, x, f)]))), soft = rub.every(([v, x, r]) => !r.hit && r.rub === 1 && r.s.state === 'roll' && r.s.v < v * 0.85 && r.s.v > v * 0.4 && r.s.x * x < 0), full = [-0.08, 0.08].every((x) => go(6, x).hit); if (!soft || !full) failed++;
  console.log(`${soft && full ? 'OK  ' : 'BŁĄD'} otarcie barkiem: ${rub.filter(([, , r]) => r.rub === 1 && !r.hit).length} z ${rub.length} tylko zwalnia (o ${Math.round(Math.max(...rub.map(([v, , r]) => 100 - (r.s.v / v) * 100)))}% najwyżej) i odpycha od człowieka; 8 cm od środka nadal gleba`);
}

// Losowa jazda po mieście: bez przenikania i bez zawieszeń.
const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), world = CollisionWorld.fromCity(city);
const kerbs = new Kerbs(city.tiles), rider = (...a) => Object.assign(new Skater(...a), { kerbs }), edges = cityEdges(city, world, kerbs), paths = Object.values(city.tiles).flatMap((t) => t.paths.map((p) => p.p));
// Ślizg po okrągłej cembrowinie: przejście przez wiele krótkich krawędzi bez zeskoku, i lądowanie w wodzie.
{
  const f = fountains(city).reduce((a, b) => (Math.hypot(b.x + 71, b.z + 220) < Math.hypot(a.x + 71, a.z + 220) ? b : a)), ring = f.ring, e = edges.find((q) => q.y === 0.5 && Math.hypot(q.ax - ring[0][0], q.az - ring[0][1]) < 0.01), L = Math.hypot(e.bx - e.ax, e.bz - e.az), ux = (e.bx - e.ax) / L, uz = (e.bz - e.az) / L, seen = new Set();
  const s = rider(world, edges); s.place(e.ax + ux * 0.2, e.az + uz * 0.2, Math.atan2(-ux, -uz)); s.v = 6; s.y = 0.6; s.startAir(); s.vy = 0; s.grindT = 0.3; let t = 0;
  for (; t < 3 && (s.state === 'grind' || t < 0.3); t += DT) { s.update({ ...none, side: s.bal > 0.03 ? -1 : s.bal < -0.03 ? 1 : 0 }, DT); if (s.grind) seen.add(s.grind.e); }
  const good = seen.size > 6; if (!good) failed++; console.log(`${good ? 'OK  ' : 'BŁĄD'} ślizg po cembrowinie fontanny: ${seen.size} krawędzi, ${t.toFixed(1)} s`);
  let why = ''; const w = rider(world, edges, (k, d) => { if (k === 'bail') why = d.reason; }); w.place(f.x + 3, f.z + 3, 0); w.y = 1.2; w.startAir(); w.vy = 0; for (let i = 0; i < 420 && w.state !== 'off'; i++) w.update(none, DT);
  const wet = why === 'Kąpiel w fontannie' && w.state === 'off' && !world.water(w.x, w.z); if (!wet) failed++; console.log(`${wet ? 'OK  ' : 'BŁĄD'} wpadnięcie do fontanny: „${why}”, potem powrót na brzeg`);
}
// Wyzwania w terenie: start wolny, a bot potrafi z niego wejść w ślizg.
{
  const spots = placeSpots({ toWorld, angle: FRAME.angle }), bad = [], info = [];
  for (const q of spots) {
    const [x, z, yaw] = q.start; if (world.hits(x, z, 0, 0.34, 1.75)) bad.push(`${q.id}: start w przeszkodzie`);
    if (q.zagroda || q.id === 'fontanna') continue; let best = 0, why2 = '';
    for (const at of [9.5, 10.5, 11.5, 12.5]) for (const turn of [-0.26, -0.2, -0.14, 0.14, 0.2, 0.26]) { if (best) break; let went = 0; const s = rider(world, edges, (k, d) => { if (k === 'land' && d.best?.grind > best) best = d.best.grind; if (k === 'bail') why2 = d.reason; }); s.place(x, z, yaw); s.v = 6; for (let t = 0; t < 9; t += DT) { const d = Math.hypot(s.x - x, s.z - z); if (d > at - 0.4 && !went) { went = 1; s.dir += turn; } s.update({ ...none, crouch: d > at - 3.4 && d < at ? 1 : 0, grindHold: s.state === 'air', side: s.state === 'grind' ? balance(s) : 0 }, DT); } }
    if (!best) bad.push(`${q.id}: brak ślizgu (${why2})`); else info.push(`${q.id} ${best.toFixed(1)} m`);
  }
  if (bad.length) failed++; console.log(`${bad.length ? 'BŁĄD' : 'OK  '} ${spots.length} wyzwań w terenie: ${bad.join('; ') || info.join(', ')}`);
}
// Kamera: nie wchodzi w ściany ani pnie, nie szarpie, także na quarterze.
{
  const trees = trunks(city.tiles); let inside = 0, wood = 0, jerk = 0, turn = 0, n = 0, sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, W0 = [];
  for (let i = 0; i < 60; i++) {
    const p = paths[Math.floor(rnd() * paths.length)], q = i % 4 ? [p[0] / 100, p[1] / 100] : toWorld(-31, -7.2), f = i % 4 ? world.findFree(q[0], q[1]) : { x: q[0], z: q[1] }, s = rider(world, edges), cam = new SkateCam(world, trees), a = (FRAME.angle * Math.PI) / 180; s.place(f.x, f.z, i % 4 ? rnd() * 6.28 : Math.atan2(-Math.cos(a), -Math.sin(a))); s.v = 6; cam.reset(s); let side = 0, last = null, py = cam.yaw;
    for (let t = 0; t < 20; t += DT) {
      if (rnd() < 0.03) side = Math.floor(rnd() * 3) - 1; const ox = s.x, oz = s.z; s.update({ ...none, fwd: 1, side: i % 4 ? side : 0, crouch: t % 2 < 0.5 ? 1 : 0 }, DT); const c = cam.update(s, DT), jump = Math.hypot(s.x - ox, s.z - oz) > 1; n++;
      if (world.hits(c.x, c.z, c.y - 0.05, 0.06, 0.1)) { inside++; if (W0.length < 4) W0.push(`(${c.x.toFixed(1)}, ${c.z.toFixed(1)})`); }
      for (const l of [trees.get(Math.floor(c.x / 8) * 4099 + Math.floor(c.z / 8)) ?? []]) for (let k = 0; k < l.length; k += 2) if (Math.hypot(c.x - l[k], c.z - l[k + 1]) < 0.3) wood++;
      turn = Math.max(turn, Math.abs(cam.yaw - py) / DT); py = cam.yaw; if (last && !jump) { const e = Math.hypot(c.x - last.x - (s.x - ox), c.y - last.y, c.z - last.z - (s.z - oz)); if (e > 0.35) jerk++; } last = c; if (!Number.isFinite(c.x + c.y + c.z + c.yaw + c.pitch)) inside += 999;
    }
  }
  const good = inside === 0 && wood / n < 0.002 && turn <= CAM.turn + 0.01 && jerk / n < 0.004; if (!good) failed++; console.log(`${good ? 'OK  ' : 'BŁĄD'} kamera, ${n} klatek: w ścianie ${inside} ${W0.join(' ')}, w pniu ${wood}, skoki ponad 35 cm ${jerk}, najszybszy obrót ${turn.toFixed(1)} rad/s`);
}
// Zjazd do przejść podziemnych: deska i kamera schodzą po biegach bez wchodzenia w ściany i strop.
if (world.under) {
  let n = 0, deep = 0, runs = 0, first = ''; const wall = {};
  for (const p of world.under.pieces) if (p.ramp && p.sky && Math.max(p.y, p.ramp.y1) > -0.5) {
    const up = p.ramp.y1 > p.y ? p.ramp.hi : p.ramp.lo, down = p.ramp.y1 > p.y ? p.ramp.lo : p.ramp.hi, L = Math.hypot(down[0] - up[0], down[1] - up[1]), dx = (down[0] - up[0]) / L, dz = (down[1] - up[1]) / L;
    const x = up[0] - dx * 1.5, z = up[1] - dz * 1.5; if (world.hits(x, z, 0, 0.34, 1.75)) continue; runs++;
    const s = rider(world, edges), cam = new SkateCam(world); s.place(x, z, Math.atan2(-dx, -dz)); s.v = 3; cam.reset(s);
    for (let t = 0; t < 8; t += DT) { s.update(none, DT); const c = cam.update(s, DT); n++; deep = Math.min(deep, s.y); if (world.hits(c.x, c.z, c.y - 0.05, 0.06, 0.1) || c.y > world.under.ceil(c.x, c.z, c.y - 0.6)) { const k = p.id ?? p.name; wall[k] = (wall[k] ?? 0) + 1; first ||= `(${c.x.toFixed(1)}, ${c.y.toFixed(1)}, ${c.z.toFixed(1)}) deska ${s.y.toFixed(1)}`; } }
  }
  const good = !Object.keys(wall).length; if (!good) failed++; console.log(`${good ? 'OK  ' : 'BŁĄD'} kamera na ${runs} zejściach pod ziemię, ${n} klatek, najniżej ${deep.toFixed(1)} m: w ścianie ${JSON.stringify(wall)} ${first}`);
}
console.log(`krawędzie do ślizgu: ${edges.length}, razem ${(edges.reduce((a, q) => a + Math.hypot(q.bx - q.ax, q.bz - q.az), 0) / 1000).toFixed(1)} km`);
let seed = 99; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const bad = [], count = {}; let km = 0;
for (let i = 0; i < 300; i++) {
  const p = paths[Math.floor(rand() * paths.length)], q = i % 5 ? [p[0] / 100, p[1] / 100] : toWorld(rand() * 60 - 36, rand() * 14 - 8), f = world.findFree(q[0], q[1]), s = rider(world, edges, (e) => { count[e] = (count[e] || 0) + 1; });
  s.place(f.x, f.z, rand() * 6.28);
  let side = 0, cr = 0;
  for (let t = 0; t < 40; t += DT) {
    if (rand() < 0.03) side = Math.floor(rand() * 3) - 1;
    if (rand() < 0.03) cr = 1 - cr;
    const ox = s.x, oz = s.z;
    s.update({ fwd: 1, back: 0, side, crouch: cr, kick: rand() < 0.05, heel: rand() < 0.02, shove: rand() < 0.02, varial: rand() < 0.01, tre: rand() < 0.01, manual: rand() < 0.02, grab: rand() < 0.3, grind: rand() < 0.1 }, DT);
    km += Math.hypot(s.x - ox, s.z - oz) / 1000;
    const rag = s.state === 'bail' && s.fall.rag; // bezwładne ciało może przelecieć nad płotem: liczą się biodra, jak w grind-test
    if (!Number.isFinite(s.x + s.y + s.v) || (rag ? world.hits(s.x, s.z, rag.S.hip[1] - 0.06, 0.05, 0.2, 0, 0.03) : world.hits(s.x, s.z, s.y, 0.12, 1.7, 0, 0.5))) { bad.push(`(${s.x.toFixed(1)}, ${s.z.toFixed(1)}) ${s.state}`); break; }
  }
}
if (bad.length) failed++;
console.log(`${bad.length ? 'BŁĄD' : 'OK  '} 300 losowych przejazdów, ${km.toFixed(0)} km: przenikania ${bad.length}`, bad.slice(0, 6).join(' '), JSON.stringify(count));
// Deska pyta pieszych o zderzenie przez `walkers.fright.touch()` (session.js): brak metody zatrzymuje grę zaraz po wejściu na deskę.
const linked = typeof Odskok.prototype.touch === 'function';
if (!linked) failed++;
console.log(`${linked ? 'OK  ' : 'BŁĄD'} deska i piesi: odskok.js ma metodę touch()`);
// Człowiek na ławce jest twardy: skok nad siedzeniem kończy się na nim, a dopiero lot nad głową przechodzi. Stoi tak samo ktoś, kto czeka w stałym miejscu.
{ const W = { me: null, close: () => [] }, F = Object.create(Odskok.prototype); F.W = W; const kto = (o) => ({ x: 0, z: 0, y: 0, ang: 0, live: true, spot: {}, dodge: null, ...o }), t = (o, x, z, y) => ((F.still = [kto(o)]), !!F.touch(x, z, y));
  const dobrze = [[{ clip: 'sitTalk' }, 0, 0, 0.5, 1], [{ clip: 'sitTalk' }, 0, 0.2, 1.1, 1], [{ clip: 'sitTalk' }, 0.6, 0, 0, 1], [{ clip: 'sitTalk' }, 0.6, 0, 0.9, 0], [{ clip: 'sitTalk' }, 0, 0, 1.4, 0], [{ clip: 'sitTalk' }, 0, 0.5, 0.5, 0], [{ clip: 'phone' }, 0.1, 0, 1.3, 1], [{ clip: 'lie' }, 0, 0, 0.1, 1], [{ clip: 'lie' }, 0, 0, 0.6, 0], [{ clip: 'phone', spot: true }, 0, 0, 0, 0], [{ clip: 'mix', rest: 'sit' }, 0, 0, 0.8, 1]].filter(([o, x, z, y, w]) => t(o, x, z, y) !== !!w);
  if (dobrze.length) failed++; console.log(`${dobrze.length ? 'BŁĄD' : 'OK  '} ludzie na ławkach i w stałych miejscach są twardzi`, JSON.stringify(dobrze)); }
process.exit(failed ? 1 : 0);
