// Tester deskorolki: bot wykonuje każdy trik z dobrym i złym wyczuciem, a potem losowo jeździ po mieście.
import { readFile } from 'node:fs/promises';
import { CollisionWorld } from '../src/player/collision.js';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { readProps, propSolid, propEdges, readSlabs, slabEdges, PROP } from '../src/data/props.js';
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
r = run({ plan: flipPlan('kick', 0.3) }); check('kickflip złapany za późno → gleba', !!r.bail, r);
r = run({ plan: (s) => ({ crouch: s.state === 'roll' && !s.airT && s.charge < 0.5 ? 1 : 0, kick: s.state === 'air' && !s.flip && s.airT > 0.05 ? 1 : 0 }) }); check('kickflip bez łapania → gleba', !!r.bail, r);
r = run({ plan: spinPlan(-1, Math.PI) }); check('frontside 180', r.land?.ids.includes('fs180'), r);
r = run({ plan: spinPlan(1, Math.PI) }); check('backside 180', r.land?.ids.includes('bs180'), r);
r = run({ plan: spinPlan(1, Math.PI * 2) }); check('360 z zamachem', r.land?.ids.includes('spin360'), r);
r = run({ plan: spinPlan(1, Math.PI * 2, 0) }); check('360 bez zamachu → nie wychodzi', !r.land?.ids.includes('spin360'), r);
r = run({ plan: spinPlan(1, Math.PI / 2 - 0.05, 0) }); check('obrót 90° → gleba', !!r.bail, r);

// Najazd na murek i poręcz: równolegle, z lekkim skosem. Przeszkoda po prawej (frontside dla regular).
const balance = (s) => (s.bal + s.balV * 0.35 > 0.02 ? -1 : s.bal + s.balV * 0.35 < -0.02 ? 1 : 0);
function approach(type, kind, jumpAt, spin = 0, keep = true) {
  const p = { type, x: 0, z: 0, a: Math.PI / 2, len: 8, w: type === PROP.RAIL ? 0.06 : 0.7, h: type === PROP.RAIL ? 0.4 : 0.42 };
  const edgeX = -p.w / 2, skew = 0.16; // start po zachodniej stronie, jazda na północ (−z) z odchyleniem w prawo
  const z0 = 4 + 5, x0 = edgeX - (spin ? 0.28 : 0) - Math.tan(skew) * (z0 - 4 + 0.6 + 0.35);
  return run({ v: 5.5, props: [p], x: x0, z: z0, dir: -skew, time: 6, plan: (s) => {
    if (s.state === 'grind') return { side: keep ? balance(s) : 0 };
    if (s.state === 'air' && s.exitSlide) return {};
    const c = s.z > jumpAt && !s.airT ? 1 : 0;
    return { crouch: c, side: spin && s.state === 'roll' && s.z < jumpAt + 2.2 && s.z > jumpAt ? spin : spin && s.state === 'air' && Math.abs(s.body) + Math.abs(s.spin) / 6 < Math.PI / 2 ? spin : 0, grind: s.state === 'air' && s.vy < 0.6 && s.y < p.h + 0.3 && s.grindT <= 0 ? 1 : 0 };
  } });
}
r = approach(PROP.LEDGE, '5050', 5.6); check('50-50 na murku', r.land?.ids.includes('5050'), r);
r = approach(PROP.RAIL, '5050', 5.6); check('50-50 na poręczy', r.land?.ids.includes('5050'), r);
r = approach(PROP.RAIL, 'slide', 5.6, 1); check('boardslide na poręczy', r.land?.ids.includes('boardslide'), r);
r = approach(PROP.LEDGE, 'slide', 5.6, 1); check('boardslide na murku', r.land?.ids.includes('boardslide'), r);
r = approach(PROP.RAIL, '5050', 5.6, 0, false); console.log(`     bez balansowania: ${r.bail ? 'gleba, ' + r.bail.reason : 'przejechane'}`);

// Losowa jazda po mieście: bez przenikania i bez zawieszeń.
const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), world = CollisionWorld.fromCity(city);
const edges = Object.values(city.tiles).flatMap((t) => [...readProps(t.props).flatMap(propEdges), ...readSlabs(t.slabs).flatMap(slabEdges)]), paths = Object.values(city.tiles).flatMap((t) => t.paths.map((p) => p.p));
let seed = 99; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const bad = [], count = {}; let km = 0;
for (let i = 0; i < 300; i++) {
  const p = paths[Math.floor(rand() * paths.length)], f = world.findFree(p[0] / 100, p[1] / 100), s = new Skater(world, edges, (e) => { count[e] = (count[e] || 0) + 1; });
  s.place(f.x, f.z, rand() * 6.28);
  let side = 0, cr = 0;
  for (let t = 0; t < 40; t += DT) {
    if (rand() < 0.03) side = Math.floor(rand() * 3) - 1;
    if (rand() < 0.03) cr = 1 - cr;
    const ox = s.x, oz = s.z;
    s.update({ fwd: 1, back: 0, side, crouch: cr, kick: rand() < 0.05, heel: rand() < 0.02, shove: rand() < 0.02, grind: rand() < 0.1 }, DT);
    km += Math.hypot(s.x - ox, s.z - oz) / 1000;
    if (!Number.isFinite(s.x + s.y + s.v) || world.hits(s.x, s.z, s.y, 0.12, 1.7, 0, 0.5)) { bad.push(`(${s.x.toFixed(1)}, ${s.z.toFixed(1)}) ${s.state}`); break; }
  }
}
if (bad.length) failed++;
console.log(`${bad.length ? 'BŁĄD' : 'OK  '} 300 losowych przejazdów, ${km.toFixed(0)} km: przenikania ${bad.length}`, bad.slice(0, 6).join(' '), JSON.stringify(count));
process.exit(failed ? 1 : 0);
