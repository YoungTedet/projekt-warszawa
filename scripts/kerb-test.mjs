// Krawężniki: wjazd bez wyskoku, zsuwanie, zjazd, obniżenia, manual, ollie, ślizgi i slappy, a potem 100 prawdziwych przejść dla pieszych.
import { readFile } from 'node:fs/promises';
import { CollisionWorld } from '../src/player/collision.js';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { cityEdges } from '../src/skate/edges.js';
import { Kerbs } from '../src/skate/kerbs.js';
import { Skater, LEVELS } from '../src/skate/skater.js';
import { why } from '../src/skate/tricks.js';

const DT = 1 / 60, DEG = Math.PI / 180, none = { fwd: 0, back: 0, side: 0, crouch: 0 };
let failed = 0; const ok = (name, good, info = '') => { if (!good) failed++; console.log(`${good ? 'OK  ' : 'BŁĄD'} ${name}${info !== '' ? `: ${info}` : ''}`); };
const flat = () => new CollisionWorld({ minX: -5000, maxX: 5000, minZ: -5000, maxZ: 5000 });
// Zapis jak w kaflu: [ulica, dx, dz, wysokość, klasa…]; chodnik po prawej stronie łamanej.
const line = (pts) => { const f = [0]; let X = 0, Z = 0; for (const [x, z, h] of pts) { f.push(Math.round(x * 100) - X, Math.round(z * 100) - Z, h, 0); X = Math.round(x * 100); Z = Math.round(z * 100); } return f; };
const world = (pts) => { const kerbs = new Kerbs({ a: { kerbs: [line(pts)] } }); return { kerbs, w: flat(), edges: kerbs.edges() }; };
const straight = world([[-40, 0, 12], [40, 0, 12]]), dipped = world([[-40, 0, 12], [-3, 0, 12], [-2, 0, 2], [2, 0, 2], [3, 0, 12], [40, 0, 12]]), lower = world([[-40, 0, 6], [40, 0, 6]]);
// Jezdnia: z < 0, chodnik: z > 0. ang = kąt do krawężnika.
function ride(S, { ang = 90, v = 5, x = 0, back = 3, from = -1, plan = () => ({}), time = 3, level = 'normalny' }) {
  const a = ang * DEG, dx = Math.cos(a), dz = Math.sin(a) * -from, ev = [], s = new Skater(S.w, S.edges, (t, d) => ev.push({ t, ...d })); s.kerbs = S.kerbs; s.help = LEVELS[level]; s.place(x - dx * back, -dz * back, Math.atan2(-dx, -dz)); s.v = v; let top = 0, slip = 0;
  for (let t = 0; t < time; t += DT) { const oy = s.y, os = s.state; s.update({ ...none, gest: true, ...plan(s, t) }, DT); if (os === 'roll' && s.state === 'roll') slip = Math.max(slip, Math.abs(s.y - oy)); top = Math.max(top, s.y); if (s.state === 'bail') break; }
  return { s, ev, bail: ev.find((q) => q.t === 'bail'), grind: ev.find((q) => q.t === 'grind'), land: ev.find((q) => q.t === 'land'), kerb: ev.filter((q) => q.t === 'kerb'), top, slip };
}
const table = [];
for (const v of [1, 2.5, 4, 6]) for (const ang of [10, 20, 30, 45, 60, 75, 90]) { const r = ride(straight, { ang, v, back: v < 2 ? 0.8 : 3 }), res = r.bail ? 'gleba' : r.s.z > 0.1 ? 'PRZEJECHAŁ' : r.s.v < 0.1 ? 'stop' : 'zsunięcie'; table.push([v, ang, res]); }
for (const v of [1, 2.5, 4, 6]) console.log(`     ${v} m/s: ${table.filter((q) => q[0] === v).map((q) => `${q[1]}° ${q[2]}`).join(', ')}`);
ok('nikt nie wjeżdża na krawężnik bez wyskoku', table.every((q) => q[2] !== 'PRZEJECHAŁ')); ok('szybko i stromo: gleba', table.filter((q) => q[0] >= 4 && q[1] >= 30).every((q) => q[2] === 'gleba')); ok('ostry kąt 10°: zsunięcie', table.filter((q) => q[1] === 10).every((q) => q[2] === 'zsunięcie')); ok('spacerowo: bez gleby', table.filter((q) => q[0] === 1).every((q) => q[2] !== 'gleba'));
{ const r = ride(straight, { ang: 90, v: 5 }); ok('przyczyna i pęd', r.bail?.reason === 'Krawężnik' && r.s.v > 4 && r.s.loose.vz < 0, `${r.bail?.reason}: ${why('Krawężnik', r.bail?.why)} Jeździec leci dalej ${r.s.v.toFixed(1)} m/s, deska odbija się.`); }
{ const r = ride(lower, { ang: 90, v: 5 }); ok('niższy krawężnik 6 cm też zatrzymuje', r.bail?.reason === 'Krawężnik'); }
{ const list = [30, 60, 90].flatMap((ang) => [1.5, 4, 7].map((v) => ride(straight, { ang, v, from: 1 }))); ok('zjazd z chodnika', list.every((r) => !r.bail && r.s.z < -0.2 && r.top > 0.1), `${list.filter((r) => r.kerb.length).length} z ${list.length} ze stukiem kółek`); ok('   bez skoku wysokości', Math.max(...list.map((r) => r.slip)) < 0.06, `${(Math.max(...list.map((r) => r.slip)) * 100).toFixed(1)} cm na klatkę`); }
{ const list = [40, 90].flatMap((ang) => [2, 5].flatMap((v) => [-1, 1].map((from) => ride(dipped, { ang, v, from })))); ok('obniżenie przepuszcza w obie strony', list.every((r) => !r.bail && r.s.z * r.s.fwd()[1] > 0.3)); }
{ const r = ride(straight, { ang: 90, v: 4, back: 4, time: 2, plan: (s, t) => ({ soft: 'manual', tip: 0 }) }); ok('manual z uniesionym nosem wjeżdża', !r.bail && r.s.z > 0.5, r.bail?.reason ?? ''); }
const pop = (at) => { let done = 0; return (s, t) => { if (s.state !== 'roll' || done) return s.state === 'grind' ? { side: s.bal + s.balV * 0.35 > 0.02 ? -1 : s.bal + s.balV * 0.35 < -0.02 ? 1 : 0 } : {}; if (s.v * t < at - s.v * 0.4) return {}; if (s.v * t < at) return { crouch: 1 }; done = 1; return { flick: { k: 1, nollie: false } }; }; };
for (const ang of [45, 65, 90]) { const list = [3, 5, 7].map((v) => ride(straight, { ang, v, back: 6, time: 4, plan: pop(6 - (v * 0.35)) })); ok(`ollie na chodnik pod kątem ${ang}°`, list.every((r) => !r.bail && (r.s.z > 0.3 || r.grind)), list.map((r) => (r.bail ? r.bail.reason : r.grind ? 'ślizg' : `z = ${r.s.z.toFixed(1)}`)).join(', ')); }
for (const [n, end, ids] of [['50-50', null, '5050'], ['5-0', 'manual', '50'], ['nosegrind', 'nose', 'nosegrind']]) { const p = pop(6.2), r = ride(straight, { ang: 14, v: 5, back: 9, time: 3, plan: (s, t) => ({ ...p(s, t), ...(s.state === 'air' && s.airT > 0.2 && end ? { soft: end } : {}) }) }); ok(`${n} na krawężniku`, r.s.ids.includes(ids) || r.land?.ids.includes(ids), r.grind?.name ?? r.bail?.reason); }
{ const p = pop(6.2), r = ride(straight, { ang: 14, v: 5, back: 9, time: 3, plan: (s, t) => ({ ...p(s, t), ...(s.state === 'air' && Math.abs(s.body) + Math.abs(s.spin) / 6 < 1.35 ? { side: 1 } : {}) }) }); ok('boardslide na krawężniku', /slide/.test(r.grind?.name ?? ''), r.grind?.name); }
{ const go = (crouch) => ride(straight, { ang: 22, v: 5, time: 1.5, plan: (s) => (s.state === 'grind' ? { side: s.bal > 0.03 ? -1 : s.bal < -0.03 ? 1 : 0 } : { crouch }) }), a = go(1), b = go(0); ok('slappy: przysiad przy płytkim najeździe', /slappy/.test(a.grind?.name ?? ''), a.grind?.name ?? a.bail?.reason); ok('   bez przysiadu deska się zsuwa albo przewraca, ale nie ślizga', !b.grind); }
{ // narożnik o promieniu 5 m, jezdnia w środku łuku na zewnątrz: ślizg ma przejść cały łuk
  const pts = [[-20, 0, 12], [0, 0, 12]]; for (let i = 1; i <= 12; i++) { const a = (i / 12) * 90 * DEG; pts.push([Math.sin(a) * 5, 5 - Math.cos(a) * 5, 12]); } pts.push([5, 25, 12]); const S = world(pts), p = pop(3.6), r = ride(S, { ang: 12, v: 6.5, x: -5, back: 8, time: 3.2, plan: p }); ok('ślizg po łuku krawężnika', r.grind && (r.s.ids.includes('curve') || r.land?.ids.includes('curve')), r.bail?.reason ?? `${(r.s.best.grind || r.land?.best.grind).toFixed(1)} m`); }

// Prawdziwe miasto: z jezdni na chodnik po zebrach.
const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), W = CollisionWorld.fromCity(city), t0 = performance.now(), kerbs = new Kerbs(city.tiles), edges = cityEdges(city, W, kerbs); console.log(`     krawężniki: ${kerbs.count} odcinków, krawędzi razem ${edges.length}, przygotowanie ${(performance.now() - t0).toFixed(0)} ms`);
{ const seen = [], bars = Object.values(city.tiles).flatMap((t) => { const o = []; for (let i = 0; i < t.zebra.length; i += 3) o.push([t.zebra[i] / 100, t.zebra[i + 1] / 100, t.zebra[i + 2] / 1000]); return o; }); let n = 0, falls = [], stops = [];
  for (const [x, z, a] of bars) { if (n >= 100) break; if (seen.some((q) => Math.hypot(q[0] - x, q[1] - z) < 14)) continue; for (const k of [1, -1]) { const dx = Math.cos(a) * k, dz = Math.sin(a) * k, q = kerbs.cross(x, z, x + dx * 9, z + dz * 9); let c = null; for (let d = 0; d < 9 && !c; d += 0.5) c = kerbs.cross(x + dx * d, z + dz * d, x + dx * (d + 0.5), z + dz * (d + 0.5)); if (!c || W.hits(x, z, 0, 0.3, 1.7)) continue; seen.push([x, z]); n++; const s = new Skater(W, edges, (t, d) => { if (t === 'bail') falls.push(`(${x.toFixed(0)}, ${z.toFixed(0)}) ${d.reason}`); }); s.kerbs = kerbs; s.place(x, z, Math.atan2(-dx, -dz)); s.v = 4; for (let t = 0; t < 2; t += DT) { s.update(none, DT); if (s.state === 'bail') break; } if (s.state !== 'bail' && s.v < 0.3) stops.push(`(${x.toFixed(0)}, ${z.toFixed(0)})`); break; } }
  const own = falls.filter((f) => /Krawężnik/.test(f)); ok(`${n} przejść dla pieszych bez gleby na krawężniku`, n >= 100 && !own.length && !stops.length, `${own.join(' ')} ${stops.join(' ')}${falls.length ? ` inne: ${falls.length} (${falls.slice(0, 3).join(' ')})` : ''}`); }
{ const s = new Skater(W, edges); s.kerbs = kerbs; const time = (k) => { s.kerbs = k; let t = 0, n = 0; for (let i = 0; i < 60; i++) { const v = kerbs.lines[(i * 17) % kerbs.lines.length][0]; s.place(v[0], v[1], i); s.v = 4; const a = performance.now(); for (let j = 0; j < 200; j++) { s.update({ ...none, fwd: 1 }, DT); n++; } t += performance.now() - a; } return t / n; }; time(kerbs); const a = time(null), b = time(kerbs); console.log(`     koszt fizyki na klatkę: ${a.toFixed(4)} ms bez krawężników, ${b.toFixed(4)} ms z nimi`); }
process.exit(failed ? 1 : 0);
