// Wejścia w ślizg: gracz tylko wyskakuje w stronę krawędzi, bez dodatkowego przycisku. Siatka najazdów mierzy odsetek udanych wejść
// i liczbę fałszywych ślizgów (skok obok, nad, w poprzek albo od krawędzi) dla każdego poziomu.
// node scripts/grind-test.mjs [ścieżka do innego skater.js] porównuje z dawną wersją (bez progów).
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { CollisionWorld } from '../src/player/collision.js';
import { propSolid, propEdges, PROP } from '../src/data/props.js';
import { zagrodaSolids, zagrodaEdges } from '../src/skate/zagroda.js';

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
process.exit(failed ? 1 : 0);
