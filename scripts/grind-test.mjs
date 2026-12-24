// Wejścia w ślizg: gracz tylko wyskakuje w stronę krawędzi, bez dodatkowego przycisku. Siatka najazdów mierzy odsetek udanych wejść
// i liczbę fałszywych ślizgów (skok obok, nad, w poprzek albo od krawędzi) dla każdego poziomu.
// node scripts/grind-test.mjs [ścieżka do innego skater.js] porównuje z dawną wersją (bez progów).
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { readFile } from 'node:fs/promises';
import { applyLandmarks } from '../src/landmarks/registry.js';
import { cityEdges } from '../src/skate/edges.js';
import { Kerbs } from '../src/skate/kerbs.js';
import { stand } from '../src/skate/stand.js';
import { Mover } from '../src/player/movement.js';
import { underground } from '../src/underground/plan.js';
import { CollisionWorld } from '../src/player/collision.js';
import { propSolid, propEdges, PROP } from '../src/data/props.js';
import { zagrodaSolids, zagrodaEdges, toWorld, FRAME } from '../src/skate/zagroda.js';

const old = process.argv[2], { Skater, LEVELS, SIMPLE } = await import(old ? pathToFileURL(resolve(old)).href : '../src/skate/skater.js');
const DT = 1 / 60, DEG = Math.PI / 180, none = { fwd: 0, back: 0, side: 0, crouch: 0 };
const flat = () => new CollisionWorld({ minX: -500, maxX: 500, minZ: -500, maxZ: 500 });
const prop = (type, w, h, len) => { const p = { type, x: 0, z: 0, a: 0, len, w, h }, W = flat(); W.add(propSolid(p)); return { world: W, edges: propEdges(p) }; };
const low = (w, h, len) => { const W = flat(), a = -len / 2, b = len / 2, v = w / 2; W.add({ id: 'murek', y0: 0, y1: h, rings: [[[a, -v], [b, -v], [b, v], [a, v]]] }); return { world: W, edges: [-v, v].map((z) => ({ ax: a, az: z, bx: b, bz: z, y: h, rail: false })) }; };
const park = () => { const W = flat(); zagrodaSolids().forEach((s) => W.add(s)); return { world: W, edges: zagrodaEdges() }; };
const P = park(), pad = P.edges[0];
export const PLACES = {
  'ławka': { ...prop(PROP.LEDGE, 0.7, 0.42, 8), y: 0.42 }, 'murek miejski': { ...low(0.25, 0.5, 12), y: 0.5 }, 'poręcz': { ...prop(PROP.RAIL, 0.06, 0.4, 8), y: 0.4 }, 'pad Zagrody': { ...P, y: pad.y, edge: P.edges[1] },
};
// Skok z ustawionego miejsca: kąt do krawędzi (0 = wzdłuż), błąd trafienia off (m w poprzek, + = za daleko), siła wybicia 0–1, prędkość.
export function jump(place, { ang, off = 0, pow = 1, v = 5, mode = 'gesty', level = 'normalny', part = 0.3, spin = 0, plan = null, time = 1.6, high = null, from = null }) {
  const e = place.edge ?? place.edges[0], L = Math.hypot(e.bx - e.ax, e.bz - e.az), ux = (e.bx - e.ax) / L, uz = (e.bz - e.az) / L;
  let nx = uz, nz = -ux; { const mx = (e.ax + e.bx) / 2, mz = (e.az + e.bz) / 2; if (place.world.floor(mx + nx * 0.2, mz + nz * 0.2, 2) > 0.1) { nx = -nx; nz = -nz; } } // n: strona, z której się najeżdża
  const help = mode === 'proste' ? (level === 'normalny' ? SIMPLE : LEVELS[level]) : LEVELS[level], ev = [], s = new Skater(place.world, place.edges, (t, d) => ev.push({ t, ...d, x: s.x, y: s.y, z: s.z })); s.help = help;
  const vy = 4.1 * help.pop, y = high ?? e.y, T = (vy + Math.sqrt(Math.max(0, vy * vy - 2 * 9.4 * y))) / 9.4, a = ang * DEG, c = Math.cos(a), q = Math.sin(a); // czas lotu pełnego wybicia do wysokości krawędzi
  const X = e.ax + ux * L * part, Z = e.az + uz * L * part, dx = ux * c - nx * q, dz = uz * c - nz * q, lat = from ?? v * T * q - off; // punkt wybicia w poprzek
  s.place(X - ux * c * v * T + nx * lat, Z - uz * c * v * T + nz * lat, Math.atan2(-dx, -dz)); s.v = v; if (place.world.hits(s.x, s.z, 0, 0.3, 1.75, 0, 0.09)) return null;
  const hold = 0.42 * pow; s.charging = true; s.charge = hold; s.prevCrouch = true; const sets = []; let prev = null, leap = 0;
  for (let t = 0; t < time; t += DT) {
    const extra = plan?.(s, t) ?? {}, inp = { ...none, side: s.state === 'grind' ? (s.bal + s.balV * 0.35 > 0.02 ? -1 : s.bal + s.balV * 0.35 < -0.02 ? 1 : 0) : spin && s.state === 'air' && Math.abs(s.body) + Math.abs(s.spin) / 6 < Math.abs(spin) * DEG ? Math.sign(spin) : 0, ...(mode === 'gesty' ? { gest: true, flick: t === 0 ? { k: 1, nollie: false } : null } : {}), ...extra };
    const bx = s.x, bz = s.z, by = s.y; s.update(inp, DT); sets.push(s.state); const st = Math.hypot(s.x - bx, s.z - bz) - s.v * DT; if (s.state === 'grind' || prev === 'air') leap = Math.max(leap, st, Math.abs(s.y - by) - 5 * DT); prev = s.state;
    if (!plan && ev.some((q) => q.t === 'grind' || q.t === 'bail' || q.t === 'touch') && s.state !== 'air' && (s.state !== 'grind' || s.grind.time > 0.4)) break;
  }
  return { s, ev, leap, grind: ev.find((q) => q.t === 'grind'), bail: ev.find((q) => q.t === 'bail'), land: ev.find((q) => q.t === 'land') };
}
// Wysokość nad krawędzią w chwili, gdy tor ją przecina.
const crossing = (level, v, o, y) => { const vy = 4.1 * LEVELS[level].pop, d = Math.sqrt(vy * vy - 2 * 9.4 * y), t = o.off / (v * Math.sin(o.ang * DEG)); return d * t - 4.7 * t * t; };
const pct = (a, b) => `${((a / Math.max(1, b)) * 100).toFixed(0)}%`;
const out = {}, why = {}; let leapMax = 0;
for (const mode of ['gesty', 'proste']) for (const level of Object.keys(LEVELS)) {
  const R = { n: 0, ok: 0, place: {}, ang: {}, off: {}, pow: {}, v: {} }, tick = (k, v, g) => { const r = (R[k][v] ??= [0, 0]); r[1]++; if (g) r[0]++; };
  for (const [name, place] of Object.entries(PLACES)) for (const ang of [6, 15, 30, 45, 58]) for (const off of [-0.5, -0.3, -0.1, 0.1, 0.3, 0.5]) for (const pow of [0.45, 0.7, 1]) for (const v of [3, 5, 7]) {
    const r = jump(place, { ang, off, pow, v, mode, level }); if (!r) continue; const g = !!r.grind; R.n++; if (g) { R.ok++; leapMax = Math.max(leapMax, r.leap); } else { const w = r.bail ? `gleba: ${r.bail.reason}` : 'przeskok lub lądowanie obok'; (why[mode + ' ' + level] ??= {})[w] = (why[mode + ' ' + level][w] ?? 0) + 1; }
    tick('place', name, g); tick('ang', ang, g); tick('off', off, g); tick('pow', pow, g); tick('v', v, g);
  }
  // Fałszywe: równolegle w odległości, od krawędzi, w poprzek, wysoko nad krawędzią z lądowaniem dalej.
  const F = { n: 0, bad: 0, list: {} };
  for (const [name, place] of Object.entries(PLACES)) for (const v of [3, 5, 7]) for (const pow of [0.7, 1]) {
    // „Wysoko” liczy się tylko przy wyraźnym zapasie nad krawędzią i bez drugiej krawędzi obok.
    const T = { 'równolegle obok 0,9 m': { ang: 0, off: -0.9 }, 'równolegle obok 1,3 m': { ang: 0, off: -1.3 }, 'w bok od krawędzi': { ang: -20, from: 0.45 }, 'w poprzek 75°': { ang: 75, off: 0.6 }, 'w poprzek 90°': { ang: 90, off: 0.3 }, 'w poprzek nad krawędzią': { ang: 85, off: 1.2 }, 'daleko przed krawędzią': { ang: 30, off: -1.2 }, 'wysoko nad krawędzią': { ang: 40, off: 1.4, pow: 1 } };
    for (const [k, o] of Object.entries(T)) { const r = jump(place, { v, pow, mode, level, ...o }); if (!r || (o.pow && (o.pow !== pow || v < 5 || !name.match(/miejski|poręcz/) || crossing(level, v, o, place.y) < 0.3))) continue; F.n++; if (r.grind) { F.bad++; const q = `${k} (${name})`; F.list[q] = (F.list[q] ?? 0) + 1; } }
  }
  out[`${mode} ${level}`] = { R, F };
  console.log(`${mode}, ${level}: wejścia ${pct(R.ok, R.n)} z ${R.n}, fałszywe ${F.bad} z ${F.n}`);
  for (const k of ['place', 'ang', 'off', 'pow', 'v']) console.log(`     ${{ place: 'miejsce', ang: 'kąt', off: 'chybienie m', pow: 'przysiad', v: 'm/s' }[k]}: ${Object.entries(R[k]).sort((a, b) => a[0] - b[0]).map(([q, [a, b]]) => `${q} ${pct(a, b)}`).join(', ')}`);
  if (F.bad) console.log('     fałszywe:', JSON.stringify(F.list)); console.log('     nieudane:', JSON.stringify(why[`${mode} ${level}`] ?? {}));
}
console.log(`największy przeskok deski w klatce przy wejściu: ${(leapMax * 100).toFixed(0)} cm ponad ruch`);

if (old) process.exit(0);

let failed = 0; const ok = (name, good, info = '') => { if (!good) failed++; console.log(`${good ? 'OK  ' : 'BŁĄD'} ${name}${info ? `: ${info}` : ''}`); };
const rate = (k) => out[k].R.ok / out[k].R.n;
for (const m of ['gesty', 'proste']) {
  ok(`${m}: udane wejścia według poziomu`, rate(`${m} latwy`) > 0.95 && rate(`${m} normalny`) > 0.85 && rate(`${m} hardcore`) > 0.3 && rate(`${m} hardcore`) < 0.65, ['latwy', 'normalny', 'hardcore'].map((l) => `${l} ${pct(out[`${m} ${l}`].R.ok, out[`${m} ${l}`].R.n)}`).join(', '));
  ok(`${m}: bez fałszywych ślizgów`, ['latwy', 'normalny', 'hardcore'].every((l) => out[`${m} ${l}`].F.bad === 0), JSON.stringify(['latwy', 'normalny', 'hardcore'].map((l) => out[`${m} ${l}`].F.list)));
}
ok('deska nie przeskakuje na krawędź', leapMax < 0.12, `${(leapMax * 100).toFixed(0)} cm`);
const L0 = PLACES['ławka'], tell = (r) => (r.grind ? r.grind.name : r.bail ? `gleba, ${r.bail.reason}` : r.land ? r.land.names.join(' + ') : 'nic') + (r.land && r.grind ? ` → ${r.land.names.join(' + ')}` : '');
// Rodzaj ślizgu z ustawienia deski w chwili kontaktu.
for (const mode of ['gesty', 'proste']) {
  const set = (spin, end) => jump(L0, { ang: 15, mode, spin, time: 5, plan: (s) => (s.state === 'air' && s.airT > 0.15 && end && !s.left ? (mode === 'gesty' ? { soft: end > 0 ? 'nose' : 'manual' } : { fwd: end > 0 ? 1 : 0, back: end < 0 ? 1 : 0 }) : {}) });
  for (const [n, spin, end, ids] of [['wzdłuż', 0, 0, ['5050']], ['wzdłuż na ogonie', 0, -1, ['50']], ['wzdłuż na nosie', 0, 1, ['nosegrind']], ['w poprzek w prawo', 80, 0, ['boardslide', 'lipslide']], ['w poprzek w lewo', -80, 0, ['boardslide', 'lipslide']], ['w poprzek, ogon', 80, -1, ['tailslide']], ['w poprzek, nos', 80, 1, ['noseslide']]]) { const r = set(spin, end); ok(`${mode}, ${n}`, r.land?.ids.some((i) => ids.includes(i)), tell(r)); }
}
{ let miss = 0, n = 0; for (let a = 0; a <= 180; a += 10) for (const d of [1, -1]) { n++; const r = jump(L0, { ang: 15, plan: (s) => { if (s.state === 'air' && s.airT > 0.2 && !s.left) { s.body = a * DEG * d; s.spin = 0; } return {}; }, time: 1.4 }); if (!r.grind) miss++; } ok('żadne ustawienie deski nie jest odrzucane', miss === 0, `${n - miss} z ${n} kątów`); }
// W ślizgu gra się dalej: zmiana rodzaju, zeskok, flip na zejściu, linia.
{ const swap = (mode, p) => jump(L0, { ang: 15, mode, time: 5, v: 5, plan: (s) => (s.state === 'grind' && s.grind.time > 0.35 ? p(s) : {}) });
  let r = swap('gesty', (s) => ({ soft: 'manual' })); ok('gałka w dół w ślizgu: 5-0', r.land?.ids.includes('50') && r.land.ids.includes('5050'), tell(r));
  r = swap('gesty', (s) => ({ turn: s.grind.time < 0.8 ? 1 : 0 })); ok('gałka w bok w ślizgu: deska w poprzek', r.land?.ids.some((i) => /slide/.test(i)), tell(r));
  r = swap('gesty', (s) => ({ turn: s.grind.time < 0.7 || s.grind.time > 0.85 ? 1 : 0 })); ok('i z powrotem wzdłuż', r.s.grind === null && r.land && !r.bail, tell(r));
  r = swap('proste', (s) => ({ fwd: 1 })); ok('proste: W w ślizgu to nosegrind', r.land?.ids.includes('nosegrind'), tell(r));
  r = swap('proste', (s) => ({ grind: s.grind.time < 0.37 ? 1 : 0 })); ok('proste: E w ślizgu obraca deskę', r.land?.ids.some((i) => /slide/.test(i)), tell(r)); }
{ const out2 = (plan, o = {}) => jump(L0, { ang: 15, v: 4.5, time: 5, part: 0.2, plan, ...o }); let done = 0;
  let r = out2((s, t) => { if (s.state === 'grind' && s.grind.time > 0.4 && !done) { done = 1; s.charging = true; s.charge = 0.4; s.prevCrouch = true; return { flick: { k: 1, nollie: false } }; } return {}; }); ok('zeskok ollie ze środka krawędzi nie wraca na nią', r.ev.filter((q) => q.t === 'grind').length === 1 && r.land && !r.bail, tell(r)); ok('   i ląduje obok murku', r.s.y === 0 && !L0.world.hits(r.s.x, r.s.z, 0, 0.28, 1.7), `y = ${r.s.y.toFixed(2)}`);
  done = 0; r = out2((s) => { if (s.state === 'grind' && s.grind.time > 0.4 && !done) { done = 1; s.charging = true; s.charge = 0.42; s.prevCrouch = true; return { flick: { k: 1, nollie: false }, trick: { id: 'kick', q: 1 } }; } return {}; }); ok('kickflip na zejściu', r.land?.ids.includes('kick') && r.land.ids.includes('5050'), tell(r));
  done = 0; r = out2((s) => { if (s.state === 'grind' && s.grind.time > 0.4 && !done) { done = 1; s.charging = true; s.charge = 0.42; s.prevCrouch = true; return { flick: { k: 1, nollie: false } }; } return s.state === 'air' && s.left && Math.abs(s.body) + Math.abs(s.spin) / 5.5 < Math.PI ? { side: 1 } : {}; }); ok('obrót 180 na zejściu', r.land?.ids.includes('bs180') || r.land?.ids.includes('fs180'), tell(r));
  done = 0; r = jump(L0, { ang: 15, v: 5, time: 5, plan: (s) => { if (s.state === 'air' && !done) { done = 1; return { trick: { id: 'kick', q: 1 } }; } return {}; } }); ok('kickflip na krawędź', r.land?.ids.includes('kick') && r.land.ids.includes('5050'), tell(r)); }
{ const r = jump(L0, { ang: 20, pow: 0.02, v: 6, time: 2 }); ok('za niskie wybicie: gleba mówi dlaczego', r.bail?.why.near === 'nisko' || (!r.grind && !r.bail), r.bail ? `${r.bail.reason}, ${r.bail.why.near}` : 'odbicie od boku'); }
// ---------- schody, poręcze i poziomy w prawdziwym mieście ----------
if (!old) {
  const city = applyLandmarks(JSON.parse(await readFile(new URL('../public/data/city.json', import.meta.url)))), W = CollisionWorld.fromCity(city), kerbs = new Kerbs(city.tiles), edges = cityEdges(city, W, kerbs), none = { fwd: 0, back: 0, side: 0, crouch: 0 }, dt = 1 / 60;
  const make = (x, z, dir, y) => { const ev = [], s = new Skater(W, edges, (t, d) => ev.push({ t, ...d })); s.kerbs = kerbs; s.help = LEVELS.normalny; s.place(x, z, dir, y); return { s, ev }; };
  const flights = underground().pieces.filter((p) => p.ramp).map((p) => { const { lo, hi, y1 } = p.ramp, L = Math.hypot(hi[0] - lo[0], hi[1] - lo[1]); return { id: p.id, stairs: !!(p.ramp.n || p.ramp.carry), lo, hi, y0: p.y, y1, u: [(hi[0] - lo[0]) / L, (hi[1] - lo[1]) / L] }; });
  const go = (f, up, v = 4) => { const a = up ? f.lo : f.hi, k = up ? 1 : -1, y = up ? f.y0 : f.y1, x = a[0] - f.u[0] * k, z = a[1] - f.u[1] * k, g = W.floor(x, z, y, 0.4); if (Math.abs(g - y) > 0.05 || W.hits(x, z, g, 0.3, 1.75)) return null; const r = make(x, z, Math.atan2(-f.u[0] * k, -f.u[1] * k), g); r.s.v = v; return r; };
  let n = 0; const bad = [], loop = [], off = [];
  for (const f of flights.filter((q) => q.stairs)) for (const up of [false, true]) {
    const r = go(f, up); if (!r) continue; const { s, ev } = r; let i = 0; while (i++ < 700 && !ev.some((q) => q.t === 'recover')) s.update(none, dt);
    const b = ev.find((q) => q.t === 'bail'); if (!b) { if (!ev.some((q) => q.t === 'touch')) bad.push(f.id); continue; } n++; if (b.reason !== 'Schody') bad.push(`${f.id}: ${b.reason}`);
    if (W.stairs(s.x, s.z, s.y) || Math.abs(W.floor(s.x, s.z, s.y) - s.y) > 0.01 || Math.abs(W.under.floor(s.x, s.z, s.y, 0.1) - s.y) > 0.1 && s.y < -0.3) off.push(f.id);
    ev.length = 0; for (i = 0; i < 60; i++) s.update({ ...none, fwd: 1 }, dt); if (ev.some((q) => q.t === 'bail' && q.reason === 'Schody')) loop.push(f.id);
  }
  ok('schody: zjazd i podjazd kończą się glebą „Schody”', n > 100 && !bad.length, `${n} prób ${bad.join(', ')}`); ok('   postać wstaje na podłodze poza stopniami', !off.length, off.join(', ')); ok('   i po wstaniu jedzie dalej, bez powtórki', !loop.length, loop.join(', '));
  { const f = flights.find((q) => !q.stairs), r = go(f, false), u = go(f, true, 7); for (let i = 0; i < 90; i++) { r.s.update(none, dt); u.s.update(none, dt); } ok('pochylnia bez stopni przejezdna w obie strony', !r.ev.some((q) => q.t === 'bail') && !u.ev.some((q) => q.t === 'bail') && r.s.y < -0.3 && u.s.y > -3.8, `${r.s.y.toFixed(2)} i ${u.s.y.toFixed(2)} m`); }
  { let k = 0; const miss = []; for (const f of flights.filter((q) => q.stairs && q.id.match(/^(tram|rotunda|novotel|metropol|marsz|jeroz|srod|patelnia)/))) for (const [a, y, Y, c] of [[f.lo, f.y0, f.y1, 1], [f.hi, f.y1, f.y0, -1]]) { const m = new Mover(W); Object.assign(m, { x: a[0], z: a[1], y, yaw: Math.atan2(-f.u[0] * c, -f.u[1] * c) }); for (let i = 0; i < 900 && Math.abs(m.y - Y) > 0.1; i++) m.update({ fwd: 1, side: 0 }, dt); k++; if (Math.abs(m.y - Y) > 0.15) miss.push(f.id); } ok('pieszo schody działają jak dotąd', !miss.length, `${k} przejść ${miss.join(', ')}`); }
  // Skok nad całymi schodami: krótki bieg 2 m w dół na dziedziniec Dworca Śródmieście i lądowanie na stopniach przy małej prędkości.
  { const f = flights.find((q) => q.id === 'srod-s'), jump = (v) => { const a = f.hi, x = a[0] + f.u[0] * 2.2, z = a[1] + f.u[1] * 2.2, r = make(x, z, Math.atan2(f.u[0], f.u[1]), W.floor(x, z, 0)); r.s.v = v; let up = false; for (let i = 0; i < 200; i++) { const d = (r.s.x - a[0]) * f.u[0] + (r.s.z - a[1]) * f.u[1], pop = !up && d < 0.35; r.s.charge = up ? r.s.charge : 0.42; if (pop) up = true; r.s.update({ ...none, gest: true, crouch: up ? 0 : 1, ...(pop ? { flick: { k: 1 } } : {}) }, dt); if (up && r.s.state !== 'air') break; } return r; }, far = jump(7.4), near = jump(2.2);
    ok('skok nad całymi schodami przechodzi', !far.ev.some((q) => q.t === 'bail') && far.s.y < -1.9, far.ev.find((q) => q.t === 'bail')?.reason ?? `lądowanie na ${far.s.y.toFixed(1)} m`); ok('lądowanie na stopniach to gleba', near.ev.some((q) => q.t === 'bail' && q.reason === 'Schody')); }
  // Duża wysokość: do 6 m różnicy poziomów da się ustać, z węższym kątem im wyżej; schody do przejścia przeskoczone w całości.
  { const drop = (h, lv, body = 0) => { const D = flat(); D.add({ id: 'dach', y0: 0, y1: h, rings: [[[-5, 0], [5, 0], [5, 12], [-5, 12]]] }); const ev = [], s = new Skater(D, [], (t, d) => ev.push({ t, ...d })); s.help = { ...LEVELS[lv], fix: 0 }; s.place(0, 0.6, 0, h); s.v = 5; s.charge = 0.42; s.update({ ...none, gest: true, crouch: 1 }, dt); s.charge = 0.42; s.update({ ...none, gest: true, flick: { k: 1 } }, dt); for (let i = 0; i < 200 && s.state === 'air'; i++) { s.spin = 0; s.body = body; s.update({ ...none, gest: true }, dt); } return { peak: s.peak - h, ok: s.state === 'roll' && !ev.some((q) => q.t === 'bail'), why: ev.find((q) => q.t === 'bail')?.reason, deep: s.deep }; };
    for (const lv of Object.keys(LEVELS)) { const a = drop(5.9, lv), b = drop(6.1, lv), edge = LEVELS[lv].land, near = drop(1.5, lv, edge * 0.8), far = drop(5.9, lv, edge * 0.8), low = drop(5.9, lv, edge * 0.4); ok(`${LEVELS[lv].name}: 5,9 m ustane, 6,1 m „Za wysoko”`, a.ok && a.deep > 0.9 && !b.ok && b.why === 'Za wysoko', `${a.why ?? 'ustane'}, ${b.why ?? 'ustane'}, trudność ${a.deep.toFixed(2)}, wybicie ${a.peak.toFixed(2)} m`); ok('   krzywe lądowanie przechodzi z 1,5 m, a z 5,9 m tylko prawie proste', near.ok && !near.deep && !far.ok && low.ok, `${near.why ?? 'ustane'}, ${far.why ?? 'ustane'}, ${low.why ?? 'ustane'}`); }
    const leap = (id, lv, v) => { const f = flights.find((q) => q.id === id && q.stairs), x = f.hi[0] + f.u[0] * 0.4, z = f.hi[1] + f.u[1] * 0.4, r = make(x, z, Math.atan2(f.u[0], f.u[1]), 0); r.s.help = LEVELS[lv]; r.s.v = v; r.s.charge = 0.42; r.s.update({ ...none, gest: true, crouch: 1 }, dt); r.s.charge = 0.42; r.s.update({ ...none, gest: true, flick: { k: 1 } }, dt); for (let i = 0; i < 200 && r.s.state === 'air'; i++) r.s.update({ ...none, gest: true }, dt); return r; };
    for (const lv of Object.keys(LEVELS)) { const l = ['rotunda-wschod', 'jerozolimskie-wschod', 'novotel', 'metropol'].map((id) => [id, leap(id, lv, lv === 'hardcore' ? 7 : 6.5), leap(id, lv, 3.2)]), bad = l.filter(([, a, b]) => a.s.state !== 'roll' || a.s.y > -3.9 || !(a.s.deep > 0.3) || b.ev.find((q) => q.t === 'bail')?.reason !== 'Schody').map(([id, a]) => `${id} ${a.ev.find((q) => q.t === 'bail')?.reason ?? a.s.y.toFixed(1)}`); ok(`${LEVELS[lv].name}: skok nad całymi schodami do przejścia przy ${lv === 'hardcore' ? '7,0' : '6,5'} m/s, za wolny kończy się na stopniach`, !bad.length, bad.join(', ')); } }
  // To samo z rozbiegu samym odpychaniem: pomoc dodaje brakującą prędkość tylko po czystym wybiciu tuż przed schodami.
  { const ride = (id, lv, run, { late = -0.25, top = 99, charge = 0.42 } = {}) => { const f = flights.find((q) => q.id === id && q.stairs), u = [-f.u[0], -f.u[1]], r = make(f.hi[0] - u[0] * run, f.hi[1] - u[1] * run, Math.atan2(-u[0], -u[1]), 0), s = r.s; s.help = LEVELS[lv]; let up = false, jerk = 0, was = 0; for (let i = 0; i < 900; i++) { const d = (s.x - f.hi[0]) * u[0] + (s.z - f.hi[1]) * u[1], load = d > -s.v * 0.5 - 0.3, pop = !up && d > late; if (load && !up) s.charge = Math.min(s.charge, charge); if (pop) { up = true; r.v = s.v; } was = s.v; s.update({ ...none, gest: true, fwd: load || s.v > top ? 0 : 1, crouch: load && !up ? 1 : 0, ...(pop ? { flick: { k: charge < 0.4 ? 0.5 : 1 } } : {}) }, dt); if (s.state === 'air') jerk = Math.max(jerk, s.v - was); if (up && s.state !== 'air' && i > 5) break; } r.jerk = jerk; r.why = r.ev.find((q) => q.t === 'bail')?.reason; r.ok = !r.why && s.y < -3.9; return r; };
    const IDS = ['rotunda-wschod', 'jerozolimskie-wschod', 'novotel', 'metropol'], runs = (id) => (id === 'jerozolimskie-wschod' ? [11.5] : [14, 15, 16]);
    for (const lv of Object.keys(LEVELS)) { const L = IDS.flatMap((id) => runs(id).map((m) => [id, m, ride(id, lv, m)])), bad = L.filter(([, , r]) => !r.ok).map(([id, m, r]) => `${id} ${m} m: ${r.v?.toFixed(1)} ${r.why ?? r.s.y.toFixed(1)}`); ok(`${LEVELS[lv].name}: skok nad schodami z rozbiegu 14–16 m samym odpychaniem`, !bad.length, bad.join(', ') || `wybicie przy ${Math.min(...L.map((q) => q[2].v)).toFixed(1)}–${Math.max(...L.map((q) => q[2].v)).toFixed(1)} m/s, najwięcej ${Math.max(...L.map((q) => q[2].jerk)).toFixed(2)} m/s na klatkę`);
      const no = [['za wolno', { top: 2.6 }], ['spóźnione', { late: 0.3 }], ['za wcześnie', { late: -2 }], ['słabe wybicie', { charge: 0.1 }]].flatMap(([k, o]) => ['rotunda-wschod', 'metropol'].map((id) => [k, ride(id, lv, 15, o)])).filter(([k, r]) => !(lv === 'latwy' && k === 'słabe wybicie') && (r.ok || r.why === undefined || r.s.leap?.add)); ok('   za wolno, za wcześnie, za późno lub za słabo: bez pomocy, gleba', !no.length, no.map((q) => q[0]).join(', ')); } }
  { const f = flights.find((q) => q.id === 'rotunda-wschod' && q.stairs), far = make(f.hi[0] + f.u[0] * 8, f.hi[1] + f.u[1] * 8, Math.atan2(f.u[0], f.u[1]), 0).s; far.v = 5; far.charge = 0.42; far.update({ ...none, gest: true, crouch: 1 }, dt); far.charge = 0.42; far.update({ ...none, gest: true, flick: { k: 1 } }, dt); let v = far.v; for (let i = 0; i < 60 && far.state === 'air'; i++) { far.update({ ...none, gest: true }, dt); v = Math.max(v, far.state === 'air' ? far.v : 0); } ok('ollie z dala od schodów nie zmienia prędkości', v <= 5.001 && !far.leap, v.toFixed(2)); }
  // Quarter i pozostałe rampy Zagrody to nie schody: skok w górę, w dół i z podestu leci bez dodatku prędkości.
  { let n = 0, bad = 0, fast = 0; const a = (FRAME.angle * Math.PI) / 180, w = P.world;
    for (const lv of Object.keys(LEVELS)) for (const east of [true, false]) for (const v of [3.5, 5, 7]) for (let u = -16; u < -5; u += 0.4) {
      const [x, z] = toWorld(u, -5), s = new Skater(w, [], () => {}); s.help = LEVELS[lv]; s.place(x, z, Math.atan2(-Math.cos(a), -Math.sin(a)) + (east ? 0 : Math.PI)); s.y = w.floor(x, z, 2); s.v = v;
      s.charge = 0.42; s.update({ ...none, gest: true, crouch: 1 }, dt); s.charge = 0.42; s.update({ ...none, gest: true, flick: { k: 1 } }, dt); if (s.state !== 'air') continue; n++; const v0 = s.v; let help = !!s.leap, top = v0;
      for (let i = 0; i < 150 && s.state === 'air'; i++) { s.update({ ...none, gest: true }, dt); help ||= !!s.leap; if (s.state === 'air') top = Math.max(top, s.v); } if (help) bad++; if (top > v0 + 0.001) fast++;
    }
    ok('pomoc przy schodach nie działa na quarterze', n > 100 && !bad && !fast, `${n} skoków, z pomocą ${bad}, przyspieszonych ${fast}`); }
  // Pochyła poręcz pośrodku zejścia: ślizg w dół rozpędza, w górę hamuje, deska leży na linii poręczy.
  { const e = edges.find((q) => q.place === 'przejście pod Rondem'), L = Math.hypot(e.bx - e.ax, e.bz - e.az), u = [(e.bx - e.ax) / L, (e.bz - e.az) / L], slide = (down, v) => { const c = down ? -1 : 1, k = down ? 0.95 : 0.1, x = e.ax + (e.bx - e.ax) * k, z = e.az + (e.bz - e.az) * k, r = make(x, z, Math.atan2(-u[0] * c, -u[1] * c), e.y + (e.y2 - e.y) * k); r.s.v = v; r.s.startAir(); r.s.startGrind({ e, L, ux: u[0], uz: u[1], sgn: c, miss: 0, t: L * k, grade: (e.y2 - e.y) / L }); let gap = 0, end = v, pitch = 0; for (let i = 0; i < 200 && r.s.state === 'grind'; i++) { r.s.bal = r.s.balV = 0; r.s.update(none, dt); if (r.s.state === 'grind') { end = r.s.v; if (r.s.grind.time > 0.3) { pitch = r.s.pitch; gap = Math.max(gap, Math.abs(r.s.y - (e.y + ((e.y2 - e.y) * r.s.grind.t) / L))); } } } return { ...r, gap, end, pitch }; }, a = slide(true, 4), b = slide(false, 5), want = Math.atan((e.y2 - e.y) / L);
    ok('ślizg w dół po poręczy rozpędza, w górę hamuje', a.end > 6 && b.end < 3, `4,0 → ${a.end.toFixed(1)} i 5,0 → ${b.end.toFixed(1)} m/s`); ok('   deska leży na linii poręczy i jest pochylona jak ona', a.gap < 0.02 && Math.abs(a.pitch + want) < 0.05 && Math.abs(b.pitch - want) < 0.05, `odchyłka ${(a.gap * 100).toFixed(1)} cm, ${(a.pitch / DEG).toFixed(0)}° i ${(b.pitch / DEG).toFixed(0)}°`);
    for (let i = 0; i < 120 && a.s.state === 'air'; i++) a.s.update(none, dt); ok('   zeskok na dole przechodzi', a.s.state === 'roll' && a.s.y < -3.9, a.ev.find((q) => q.t === 'bail')?.reason ?? ''); }
  { const l = edges.filter((e) => e.stair), by = {}; for (const e of l) { const k = (e.place ?? '').replace(/\/.*/, ''); by[k] = (by[k] ?? 0) + 1; } ok('krawędzie przy schodach i na podestach', l.length > 150 && by['hala Dworca'] >= 8 && by['metro, schody ruchome'] >= 8 && by.pkin >= 80, JSON.stringify(by)); }
  { const list = [['przejście pod Rondem', 412, 185, -4], ['patelnia', 311, 160, -4], ['peron metra', 296, 95, -14.5], ['hala Dworca', -193, 345, 0], ['antresola', -187.34, 317.75, 5], ['ulica', 95, -20, 0]], bad = []; for (const [k, x, z, y] of list) { const p = stand(W, x, z, y); if (Math.abs(p.y - y) > 0.05 || Math.hypot(p.x - x, p.z - z) > 6) { bad.push(`${k} ${p.y.toFixed(1)}`); continue; } const r = make(p.x, p.z, 0, p.y); r.s.v = 3; r.s.bail('Uderzenie'); for (let i = 0; i < 400 && !r.ev.some((q) => q.t === 'recover'); i++) r.s.update(none, dt); if (Math.abs(r.s.y - y) > 0.4) bad.push(`${k} po glebie ${r.s.y.toFixed(1)}`); } ok('wejście na deskę i gleba zostają na tym samym poziomie', !bad.length, `${list.length} miejsc ${bad.join(', ')}`); }
  { let k = 0, hit = 0; for (const [x, z] of kerbs.lines.map((v) => v[0])) { if (W.under.floor(x, z, -4, 0.3) !== -4 || W.hits(x, z, -4, 0.3, 1.7)) continue; k++; for (const d of [0, 1.57, 3.14, 4.71]) { const r = make(x + Math.sin(d) * 0.6, z + Math.cos(d) * 0.6, d, -4); r.s.v = 5; for (let i = 0; i < 20; i++) r.s.update(none, dt); if (r.ev.some((q) => q.t === 'bail' && q.reason === 'Krawężnik')) hit++; } } ok('krawężniki z ulicy nie działają pod ziemią', !hit, `${k} miejsc pod krawężnikami`); }
}
process.exit(failed ? 1 : 0);
