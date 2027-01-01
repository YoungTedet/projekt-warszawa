// Jedna reguła dla wszystkiego, co stoi na ulicy: przedmiot nie wchodzi w jezdnię, tor, bryłę, murek ani w inny przedmiot.
// settle() przesuwa rzeczy na najbliższe wolne miejsce, a gdy go nie ma, pomija je; clashes() szuka naruszeń (test geometrii).
// Działa na gotowym mieście, po landmarkach, więc obejmuje dane z OSM, rzeczy wymyślone i ręczne modele naraz. Bez three.js.
import { PROP, fenceSolids } from './props.js';
import { carSolid } from './furniture.js';
import { fountainSolids } from './fountains.js';
import { yardSolids } from './podworka.js';
import { distToSegment, inRing, inPolygon, bounds } from '../geo/polygon.js';
import { zagrodaSolids, hasZagroda } from '../skate/zagroda.js';
import { patelniaSolids, hasPatelnia } from '../landmarks/patelnia.js';
import { Przejscia } from './przejscia.js';
import { boxGrid } from '../geo/grid.js';

const P = PROP, RAIL = 1.45, MARGIN = 0.06; // połowa skrajni tramwaju; zapas przy stawianiu, żeby zaokrąglenie do centymetrów nie psuło testu
// Obrys rysowanego modelu w jego osiach: [od u, do u, od v, do v]; L = długość z danych. Obrys kolizji bywa mniejszy (wiata to tylko tylna ściana).
const FOOT = {
  [P.BENCH]: (L) => [-L / 2, L / 2, -0.32, 0.26], [P.LEDGE]: (L) => [-L / 2, L / 2, -0.35, 0.35], [P.RAIL]: (L) => [-L / 2, L / 2, -0.15, 0.15], [P.BIN]: () => [-0.22, 0.22, -0.22, 0.22],
  [P.BOLLARD]: () => [-0.08, 0.08, -0.08, 0.08], [P.COLUMN]: () => [-0.7, 0.7, -0.7, 0.7], [P.SHELTER]: () => [-2.62, 2.15, -0.12, 1.55], [P.SIGNAL]: (L) => (L > 1 ? [-0.16, 0.16, -0.16, 0.16] : [-0.1, 0.1, -0.1, 0.1]),
  [P.RACK]: () => [-0.43, 0.43, -0.05, 0.05], [P.LOCKER]: (L) => [-L / 2, L / 2, -0.32, 0.42], [P.KIOSK]: (L) => [-L * 0.55, L * 0.55, -1.15, 1.37], [P.POST]: () => [-0.23, 0.23, -0.18, 0.2],
  [P.BILLBOARD]: (L) => [-L * 0.515, L * 0.515, -0.11, 0.11], [P.CAFE]: () => [-0.85, 0.85, -0.85, 0.85], [P.HYDRANT]: () => [-0.2, 0.2, -0.17, 0.17], [P.CABINET]: (L) => [-L / 2, L / 2, -0.22, 0.22],
  [P.PLANTER]: (L) => [-L / 2, L / 2, -0.55, 0.55], [P.METRO]: (L) => [-L / 2, L / 2, -1.6, 1.6], [P.UNDERPASS]: (L) => [-L / 2, L / 2, -1.6, 1.6], [P.RENTAL]: () => [-1.45, 0.42, -0.1, 0.1],
  [P.PEDSIG]: () => [-0.1, 0.1, -0.14, 0.14], [P.BOARD]: () => [-0.12, 0.12, -0.12, 0.12], [P.TOTEM]: () => [-0.31, 0.31, -0.15, 0.15], [P.SCOOTER]: () => [-0.6, 0.6, -0.22, 0.22], [P.ASIGN]: () => [-0.31, 0.31, -0.28, 0.28],
};
const POST = { lamps: 0.12, parkLamps: 0.09, signs: 0.05, plates: 0.06, poles: 0.14 }, STEP = { lamps: 3, parkLamps: 3, signs: 4, plates: 6, poles: 4 };
const FIXED = (k, L) => k === P.METRO || k === P.UNDERPASS || k === P.LEDGE || k === P.RAIL || (k === P.BENCH && L === 240); // zejścia i miejscówka deskorolki zostają tam, gdzie są
// Kto wybiera miejsce pierwszy i jak daleko (w metrach) może się odsunąć. Stojaki w rzędzie się nie przesuwają: zły wypada z rzędu.
const ORDER = [[P.SIGNAL, 1.6], [P.PEDSIG, 1.2], ['poles', 0], [P.SHELTER, 7], [P.BOARD, 2], ['lamps', 2], [P.KIOSK, 6], [P.LOCKER, 5], ['signs', 1.5], ['plates', 1.5], [P.COLUMN, 3], [P.TOTEM, 2], [P.BILLBOARD, 4], [P.CABINET, 1.5], [P.HYDRANT, 1.5],
  [P.RACK, 0], [P.RENTAL, 0], [P.POST, 2], [P.BENCH, 3], [P.PLANTER, 1.5], ['parkLamps', 2], [P.BIN, 1.5], [P.BOLLARD, 0.3], [P.CAFE, 1.2], [P.ASIGN, 0.6], [P.SCOOTER, 0]];
// Meble, które nie mogą stać w pasie przejścia (przejscia.js), i jak daleko wolno je wtedy odsunąć. Znaki, sygnalizatory, słupki, wiaty i zejścia mają swoje miejsce przy ruchu.
const LANE = { [P.BENCH]: 9, [P.BIN]: 5, [P.PLANTER]: 4, [P.COLUMN]: 5, [P.KIOSK]: 6, [P.LOCKER]: 6, [P.CABINET]: 5, [P.HYDRANT]: 4, [P.BILLBOARD]: 5, [P.POST]: 4, [P.TOTEM]: 4, [P.ASIGN]: 3, [P.SCOOTER]: 4, [P.RACK]: 5, [P.RENTAL]: 5, lamps: 5, parkLamps: 5 };
const BIG = (k) => k in LANE && k !== P.HYDRANT && typeof k !== 'string'; // te trzymają się co najmniej 3 m od wejścia na pasy
export const NAME = { ...Object.fromEntries(Object.entries(P).map(([k, v]) => [v, k.toLowerCase()])), lamps: 'latarnia', parkLamps: 'latarnia parkowa', signs: 'znak', plates: 'tablica ulicy', poles: 'słup trakcji', cars: 'auto' };

// ---------- geometria: prostokąt { x, z, c, s, f: [u0, u1, v0, v1] } wobec odcinka i wielokąta ----------
export const rect = (x, z, a, f, m = 0) => ({ x, z, c: Math.cos(a), s: Math.sin(a), f: m ? [f[0] - m, f[1] + m, f[2] - m, f[3] + m] : f });
const loc = (r, x, z) => { const a = x - r.x, b = z - r.z; return [a * r.c + b * r.s, -a * r.s + b * r.c]; };
const ringOf = (r) => { const [a, b, c, d] = r.f; return [[a, c], [b, c], [b, d], [a, d]].map(([u, v]) => [r.x + u * r.c - v * r.s, r.z + u * r.s + v * r.c]); };
const cuts = (f, p, q) => { // czy odcinek (w osiach prostokąta) przechodzi przez jego wnętrze
  let t0 = 0, t1 = 1; for (let i = 0; i < 2; i++) { const d = q[i] - p[i], lo = f[2 * i], hi = f[2 * i + 1]; if (Math.abs(d) < 1e-9) { if (p[i] <= lo || p[i] >= hi) return false; continue; } let a = (lo - p[i]) / d, b = (hi - p[i]) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 >= t1) return false; } return true;
};
const gap = (r, ring, s) => { // odległość prostokąta od odcinka
  const p = loc(r, s[0], s[1]), q = loc(r, s[2], s[3]), f = r.f; if (cuts(f, p, q)) return 0; let d = Infinity; for (const [x, z] of ring) d = Math.min(d, distToSegment(x, z, s[0], s[1], s[2], s[3]));
  for (const [u, v] of [p, q]) d = Math.min(d, Math.hypot(Math.max(f[0] - u, 0, u - f[1]), Math.max(f[2] - v, 0, v - f[3]))); return d;
};
const over = (r, ring, rings) => { for (const g of rings) for (let i = 0, j = g.length - 1; i < g.length; j = i++) if (cuts(r.f, loc(r, ...g[j]), loc(r, ...g[i]))) return true; return inPolygon(ring[0][0], ring[0][1], rings); };

// ---------- przeszkody ----------
export class Ground {
  constructor(city) {
    this.cells = new Map(); this.B = city.bounds; const tiles = Object.values(city.tiles), ring = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; };
    const line = (p, h, why) => { for (let i = 2; i < p.length; i += 2) this.strip([p[i - 2] / 100, p[i - 1] / 100, p[i] / 100, p[i + 1] / 100], h, why); };
    for (const t of tiles) {
      for (const r of t.roads) if (!r.up) line(r.p, r.w / 200, r.m ? 'droga wewnętrzna' : 'jezdnia'); for (const r of t.rails) line(r, RAIL, 'tor');
      for (const k of t.kerbs ?? []) { let x = 0, z = 0; const p = []; for (let i = 1; i < k.length; i += 4) p.push((x += k[i]), (z += k[i + 1])); line(p, 0.01, 'krawężnik'); }
      for (const a of t.areas) if (a.k === 'parking') this.solid(a.r.map(ring), 'parking');
      for (const b of t.buildings) if (b.y0 < 220 && !b.k && !b.gate) this.solid(b.r.map(ring), 'budynek');
      for (const f of t.fences ?? []) for (const s of fenceSolids(f)) this.solid(s.rings, f.k === 'h' ? 'żywopłot' : 'płot lub murek');
      for (let i = 0; i < t.trees.length; i += 2) this.solid([ringOf(rect(t.trees[i] / 100, t.trees[i + 1] / 100, 0, [-0.2, 0.2, -0.2, 0.2]))], 'drzewo');
    }
    const more = [...(city.solids ?? []), ...yardSolids(city), ...fountainSolids(city), ...(hasZagroda(city.bounds) ? zagrodaSolids() : []), ...(hasPatelnia(city.bounds) ? patelniaSolids() : [])];
    for (const s of more) if (s.y0 < 2.2 && s.y1 > 0.05 && !s.canopy && !/^(szkło metra)$/.test(s.id)) this.solid(s.rings, `bryła: ${s.id}`);
  }
  put(box, it) { it.n = 0; for (let i = Math.floor(box[0] / 8); i <= Math.floor(box[2] / 8); i++) for (let j = Math.floor(box[1] / 8); j <= Math.floor(box[3] / 8); j++) { const k = i * 100003 + j; if (!this.cells.has(k)) this.cells.set(k, []); this.cells.get(k).push(it); } }
  strip(s, h, why) { this.put([Math.min(s[0], s[2]) - h, Math.min(s[1], s[3]) - h, Math.max(s[0], s[2]) + h, Math.max(s[1], s[3]) + h], { s, h, why }); }
  solid(rings, why) { this.put(bounds(rings[0]), { rings, why, bb: bounds(rings[0]) }); }
  // Pierwsza przeszkoda w prostokącie; skip pomija wybrane rodzaje.
  hit(r, skip) {
    const ring = ringOf(r), b = bounds(ring), mark = (this.mark = (this.mark ?? 0) + 1); if (b[0] < this.B.minX || b[1] < this.B.minZ || b[2] > this.B.maxX || b[3] > this.B.maxZ) return null;
    for (let i = Math.floor(b[0] / 8); i <= Math.floor(b[2] / 8); i++) for (let j = Math.floor(b[1] / 8); j <= Math.floor(b[3] / 8); j++) for (const it of this.cells.get(i * 100003 + j) ?? []) {
      if (it.n === mark || skip?.(it.why)) continue; it.n = mark;
      if (it.s ? gap(r, ring, it.s) < it.h : it.bb[0] < b[2] && it.bb[2] > b[0] && it.bb[1] < b[3] && it.bb[3] > b[1] && over(r, ring, it.rings)) return it.why;
    }
    return null;
  }
}
// Wszystkie przedmioty miasta: { k, x, z, a, L, t, v } (v = zapis z kafla).
function things(city) {
  const out = []; for (const t of Object.values(city.tiles)) {
    const p = t.props ?? []; for (let i = 0; i < p.length; i += 5) out.push({ k: p[i], x: p[i + 1] / 100, z: p[i + 2] / 100, a: p[i + 3] / 1000, L: p[i + 4], t, v: p.slice(i, i + 5) });
    for (const k of Object.keys(POST)) { const l = t[k] ?? [], n = STEP[k]; for (let i = 0; i < l.length; i += n) out.push({ k, x: l[i] / 100, z: l[i + 1] / 100, a: 0, t, v: l.slice(i, i + n) }); }
  } return out;
}
const foot = (o) => (typeof o.k === 'string' ? [-POST[o.k], POST[o.k], -POST[o.k], POST[o.k]] : FOOT[o.k](o.L / 100));
const onAsphalt = (o) => (o.k === 'lamps' || o.k === 'parkLamps' || o.k === P.BOLLARD || o.k === P.RACK || FIXED(o.k, o.L)) ? (why) => why === 'parking' : null; // latarnie, słupki i stojaki rowerowe bywają na parkingach
const ROW = (k) => k === P.RACK || k === P.RENTAL;
// Ławka za ławką: równoległe, jedna zasłania drugiej widok albo plecy; oparcia do siebie są w porządku.
const behind = (a, b) => { const dx = b.x - a.x, dz = b.z - a.z; if (Math.abs(dx) > 3 || Math.abs(dz) > 3 || Math.abs(Math.sin(a.a - b.a)) > 0.35) return false; const c = Math.cos(a.a), s = Math.sin(a.a), u = Math.abs(dx * c + dz * s), v = -dx * s + dz * c; return u < (a.L + b.L) / 333 && Math.abs(v) < 2.4 && !(Math.cos(a.a - b.a) < 0 && v < 0); };
const stacked = (a, b) => behind(a, b) || behind(b, a);
const tight = (a, b) => { const dx = b.x - a.x, dz = b.z - a.z; return Math.hypot(dx, dz) < (a.L + b.L) / 200 + 0.2; };
const carRing = (t, i) => carSolid(t.cars[i] / 100, t.cars[i + 1] / 100, t.cars[i + 2] / 1000).rings;

// ---------- słupy trakcji co 34 m, przesuwane wzdłuż toru albo dalej od niego (dłuższy wysięgnik), gdy miejsce jest zajęte: x, z, kąt, odległość od osi ----------
function plantPoles(city, g) {
  for (const t of Object.values(city.tiles)) {
    const poles = [], slabs = (t.guard ?? []).map((f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; });
    for (const f of t.rails) { let carry = 6; for (let i = 2; i < f.length; i += 2) {
      const ax = f[i - 2] / 100, az = f[i - 1] / 100, L = Math.hypot(f[i] / 100 - ax, f[i + 1] / 100 - az); if (L < 0.05) continue; const ux = (f[i] / 100 - ax) / L, uz = (f[i + 1] / 100 - az) / L;
      for (; carry < L; carry += 34) seek: for (const d of [0, 2, -2, 4, -4, 7, -7]) for (const off of [2.4, 1.8, 3.1, 3.9, 4.8]) for (const side of [1, -1]) {
        const x = ax + ux * (carry + d) - uz * off * side, z = az + uz * (carry + d) + ux * off * side; if (poles.some((q) => Math.hypot(q[0] - x, q[1] - z) < 12)) { if (d === 0 && off === 2.4) break seek; continue; }
        if (slabs.some((q) => inRing(x, z, q)) || g.hit(rect(x, z, 0, [-0.14, 0.14, -0.14, 0.14], MARGIN))) continue; poles.push([x, z, Math.atan2(uz, ux) + (side > 0 ? Math.PI : 0), off]); break seek; // wysięgnik (+z lokalne) nad tor
      } carry -= L; } }
    t.poles = poles.flatMap(([x, z, a, off]) => [Math.round(x * 100), Math.round(z * 100), Math.round(a * 1000), Math.round(off * 100)]);
  }
}

// Wiaty przystankowe z OSM są bryłami: gdy obrys zachodzi na ulicę lub tor, odsuwamy całą.
const BAD = (w) => w === 'jezdnia' || w === 'tor', shelters = (city) => Object.values(city.tiles).flatMap((t) => t.buildings).filter((b) => b.k && b.y0 <= 300 && b.r.length === 1).map((b) => {
  const r = b.r[0], n = r.length / 2; let L = 0, a = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = r[2 * j] - r[2 * i], dz = r[2 * j + 1] - r[2 * i + 1], l = Math.hypot(dx, dz); if (l > L) { L = l; a = Math.atan2(dz, dx); } }
  const o = rect(r[0] / 100, r[1] / 100, a, [0, 0, 0, 0]), q = []; for (let i = 0; i < n; i++) q.push(loc(o, r[2 * i] / 100, r[2 * i + 1] / 100)); const [u0, v0, u1, v1] = bounds(q); return { b, o: { ...o, f: [u0, u1, v0, v1] }, ok: u1 - u0 < 25 && v1 - v0 < 6 };
}).filter((q) => q.ok);
const shove = (o, m) => ({ ...o, f: [o.f[0] - m, o.f[1] + m, o.f[2] - m, o.f[3] + m] });
function pushShelters(city, g, report) {
  for (const { b, o } of shelters(city)) {
    if (!g.hit(o, (w) => !BAD(w))) continue;
    find: for (let d = 0.1; d <= 3; d += 0.1) for (const [i, j] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const dx = (i * o.c - j * o.s) * d, dz = (i * o.s + j * o.c) * d; if (g.hit(shove({ ...o, x: o.x + dx, z: o.z + dz }, MARGIN), (w) => !BAD(w) && w !== 'budynek' && w !== 'krawężnik')) continue; b.r = b.r.map((r) => r.map((v, k) => v + Math.round((k % 2 ? dz : dx) * 100))); report.moved++; report.by['wiata z OSM: jezdnia'] = (report.by['wiata z OSM: jezdnia'] ?? 0) + 1; break find; }
  }
}

// Stojaki rowerowe w rzędzie odsuwa się z przejścia całym rzędem, a dopiero potem pojedynczo sprawdza.
const line = (l) => { const out = []; for (const o of l) { const p = out.at(-1)?.at(-1); if (p && Math.abs(p.a - o.a) < 0.01 && Math.hypot(p.x - o.x, p.z - o.z) < 1.1) out.at(-1).push(o); else out.push([o]); } return out; };

// Płotek nie przecina niskiego murka, bo zatrzymuje ślizg: krótki znika cały, długi traci kawałek przy murku.
export function freeWalls(city) {
  const pts = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; }, tiles = Object.values(city.tiles), walls = [], GAP = 0.6; let n = 0;
  for (const t of tiles) for (const f of t.fences ?? []) if (f.k === 'w' && f.h <= 80) { const p = pts(f.p); for (let i = 1; i < p.length; i++) walls.push([...p[i - 1], ...p[i]]); }
  const grid = boxGrid(walls, (w) => [Math.min(w[0], w[2]) - GAP, Math.min(w[1], w[3]) - GAP, Math.max(w[0], w[2]) + GAP, Math.max(w[1], w[3]) + GAP], 0, 10), by = (x, z) => grid.at(x, z).some((w) => distToSegment(x, z, ...w) < GAP);
  for (const t of tiles) if (t.fences) t.fences = t.fences.flatMap((f) => {
    if (f.k !== 'f') return [f]; const p = pts(f.p), runs = []; let run = [], all = 0, cut = false; const flush = () => { if (run.length > 1) runs.push(run); run = []; };
    for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(L / 0.3)); all += L; let last = null;
      for (let k = i > 1 ? 1 : 0; k <= m; k++) { const q = [a[0] + ((b[0] - a[0]) * k) / m, a[1] + ((b[1] - a[1]) * k) / m]; if (by(...q)) { cut = true; if (last) run.push(last); last = null; flush(); } else if (!run.length || k === m) { run.push(q); last = null; } else last = q; } }
    flush(); if (!cut) return [f]; n++; const len = (r) => r.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - r[i - 1][0], q[1] - r[i - 1][1]) : 0), 0);
    return all < 10 ? [] : runs.filter((r) => len(r) > 3).map((r) => ({ ...f, p: r.flatMap(([x, z]) => [Math.round(x * 100), Math.round(z * 100)]) }));
  });
  return n;
}

export function settle(city) {
  const T = city.tileSize, g = new Ground(city), report = { moved: 0, dropped: 0, cars: 0, by: {} }, note = (o, why) => { const k = `${NAME[o.k]}: ${why}`; report.by[k] = (report.by[k] ?? 0) + 1; };
  pushShelters(city, g, report); plantPoles(city, g); const all = things(city), kinds = new Map(); for (const o of all) { const k = FIXED(o.k, o.L) ? 'fixed' : o.k; if (!kinds.has(k)) kinds.set(k, []); kinds.get(k).push(o); }
  const keep = [], add = (o) => { keep.push(o); g.solid([ringOf(rect(o.x, o.z, o.a, foot(o)))], NAME[o.k]); };
  for (const o of kinds.get('fixed') ?? []) add(o);
  for (const t of Object.values(city.tiles)) { const cars = []; for (let i = 0; i < (t.cars?.length ?? 0); i += 3) { const r = carRing(t, i), q = rect(t.cars[i] / 100, t.cars[i + 1] / 100, t.cars[i + 2] / 1000, [-2.15, 2.15, -0.9, 0.9]); if (g.hit(q, (w) => /jezdnia|droga|krawężnik|parking/.test(w))) { report.cars++; continue; } cars.push(...t.cars.slice(i, i + 3)); g.solid(r, 'auto'); } t.cars = cars; }
  const lanes = new Przejscia(city), inLane = (o, x, z, a, f) => { if (!(o.k in LANE) || o.cel) return false; const r = ringOf(rect(x, z, a, f)); return lanes.hit(x, z, r) !== null || (BIG(o.k) && lanes.wejscie(x, z, r) > 0.03); }, benches = [];
  const move = (o, x, z, a = o.a) => { o.x = Math.round(x * 100) / 100; o.z = Math.round(z * 100) / 100; o.v = o.v.slice(); const at = typeof o.k === 'string' ? 0 : 1; o.v[at] = Math.round(x * 100); o.v[at + 1] = Math.round(z * 100); if (a !== o.a) { o.v[3] = Math.round(a * 1000); o.a = o.v[3] / 1000; } };
  for (const o of all) o.cel = o.k in LANE && lanes.celowe(o.x, o.z) !== null;
  for (const [k, reach] of ORDER) {
    let list = kinds.get(k) ?? [];
    if (ROW(k)) for (const row of line(list)) {
      if (!row.some((o) => inLane(o, o.x, o.z, o.a, foot(o)))) continue;
      find: for (let d = 0.25; d <= LANE[k]; d += 0.25) for (let i = 0; i < 16; i++) { const w = row[0].a + (i * Math.PI) / 8, dx = Math.cos(w) * d, dz = Math.sin(w) * d; if (row.some((o) => g.hit(rect(o.x + dx, o.z + dz, o.a, foot(o), MARGIN), onAsphalt(o)) || inLane(o, o.x + dx, o.z + dz, o.a, foot(o)))) continue; for (const o of row) move(o, o.x + dx, o.z + dz); report.moved += row.length; note(row[0], 'przejście (rząd)'); break find; }
    }
    if (k === P.BENCH) { const ok = [], bad = []; for (const o of list) (g.hit(rect(o.x, o.z, o.a, foot(o)), onAsphalt(o)) || inLane(o, o.x, o.z, o.a, foot(o)) ? bad : ok).push(o); list = [...ok.filter((o) => o.cel), ...ok.filter((o) => !o.cel), ...bad]; } // najpierw te, które stoją dobrze
    for (const o of list) {
      const f = foot(o), skip = onAsphalt(o), lane = inLane(o, o.x, o.z, o.a, f), pile = k === P.BENCH && !o.cel && benches.some((b) => stacked(b, o)), why = k === 'poles' ? null : g.hit(rect(o.x, o.z, o.a, f), skip) ?? (ROW(k) && keep.some((q) => q.k === k && Math.abs(q.x - o.x) < 0.05 && Math.abs(q.z - o.z) < 0.05) ? NAME[k] : null) /* dwa identyczne obrysy: przecięcia boków nie widać */ ?? (lane ? 'przejście' : pile ? 'ławka przed ławką' : null);
      if (!why) { add(o); if (k === P.BENCH) benches.push(o); continue; }
      let done = false; if (k === P.BENCH && (lane || pile)) { // przy krawędzi alejki, z miejscem na nogi
        const l = [f[0], f[1], f[2], 0.75], q = lanes.brzeg(o.x, o.z, f[3], LANE[k]).find((c) => !lanes.celowe(c.x, c.z) && !benches.some((b) => tight(b, { ...c, L: o.L }) || stacked(b, { ...c, L: o.L })) && !g.hit(rect(c.x, c.z, c.a, l, MARGIN)) && !inLane(o, c.x, c.z, c.a, f)); if (q) { move(o, q.x, q.z, q.a); done = true; }
      }
      if (k === P.BIN && lane) for (const b of benches.filter((q) => Math.hypot(q.x - o.x, q.z - o.z) < 4.5).sort((p, q) => Math.hypot(p.x - o.x, p.z - o.z) - Math.hypot(q.x - o.x, q.z - o.z))) for (const e of [1, -1]) { // kosz przy końcu ławki
        const u = e * (b.L / 200 + 0.5), x = b.x + Math.cos(b.a) * u, z = b.z + Math.sin(b.a) * u; if (done || g.hit(rect(x, z, b.a, f, MARGIN)) || inLane(o, x, z, b.a, f)) continue; move(o, x, z, b.a); done = true;
      }
      const far = lane ? LANE[k] : reach; if (k !== P.BENCH || !(lane || pile)) for (let d = 0.1; !done && d <= far; d += d < 1 ? 0.1 : 0.25) for (let i = 0; i < 16; i++) { const w = o.a + (i * Math.PI) / 8, x = o.x + Math.cos(w) * d, z = o.z + Math.sin(w) * d; if (g.hit(rect(x, z, o.a, f, MARGIN), skip) || inLane(o, x, z, o.a, f) || (k === P.BENCH && !o.cel && benches.some((b) => stacked(b, { x, z, a: o.a, L: o.L })))) continue; move(o, x, z); done = true; break; }
      note(o, why); if (done) { report.moved++; add(o); if (k === P.BENCH) benches.push(o); } else report.dropped++;
    }
  }
  for (const t of Object.values(city.tiles)) { t.props = []; for (const k of Object.keys(POST)) t[k] = []; }
  const kept = new Set(keep); for (const o of all) if (kept.has(o)) { const t = city.tiles[`${Math.floor(o.x / T)},${Math.floor(o.z / T)}`] ?? o.t; t[typeof o.k === 'string' ? o.k : 'props'].push(...o.v); }
  report.ground = g; return report; // ground: przeszkody po ustawieniu wszystkiego, czyta je kaluze.js
}

// Naruszenia reguły w gotowym mieście: [{ what, why, x, z }].
export function clashes(city) {
  const g = new Ground(city), out = [], done = [];
  for (const t of Object.values(city.tiles)) for (let i = 0; i < (t.cars?.length ?? 0); i += 3) g.solid(carRing(t, i), 'auto');
  for (const o of things(city)) { const f = foot(o); done.push([o, f]); if (typeof o.k !== 'string' && FIXED(o.k, o.L) && o.k !== P.BENCH) continue; const why = g.hit(rect(o.x, o.z, o.a, f, -0.01), onAsphalt(o)); if (why) out.push({ what: NAME[o.k], why, x: +o.x.toFixed(1), z: +o.z.toFixed(1) }); }
  for (const { b, o } of shelters(city)) { const why = g.hit(shove(o, -0.01), (w) => !BAD(w)); if (why) out.push({ what: `wiata z OSM ${b.id}`, why, x: Math.round(o.x), z: Math.round(o.z) }); }
  const pairs = new Ground({ bounds: city.bounds, tiles: {} }); // dwa biegi jednego wejścia do metra stykają się celowo
  done.forEach(([o, f]) => { const r = rect(o.x, o.z, o.a, f, -0.01), why = pairs.hit(r, (w) => o.k === P.METRO && w === 'metro'); if (why) out.push({ what: NAME[o.k], why, x: +o.x.toFixed(1), z: +o.z.toFixed(1) }); pairs.solid([ringOf(rect(o.x, o.z, o.a, f))], NAME[o.k]); });
  return out;
}

// Meble w pasie przejścia i ławki ustawione jedna za drugą: { zle, celowe }; `celowe` to miejsca urządzone ręcznie, których reguła nie rusza.
export function blocked(city) {
  const lanes = new Przejscia(city), out = { zle: [], celowe: [] }, benches = [];
  for (const o of things(city)) {
    if (!(o.k in LANE) || FIXED(o.k, o.L)) continue; const pasy = BIG(o.k) ? lanes.wejscie(o.x, o.z, ringOf(rect(o.x, o.z, o.a, foot(o)))) : 0, w = lanes.hit(o.x, o.z, ringOf(rect(o.x, o.z, o.a, foot(o))), 0.05), cel = lanes.celowe(o.x, o.z), pile = o.k === P.BENCH && !cel && benches.some((b) => stacked(b, o)); if (o.k === P.BENCH && !cel) benches.push(o);
    if (w || pile || pasy > 0.05) (cel ? out.celowe : out.zle).push({ what: NAME[o.k], why: cel ?? (w ? `przejście ${w.deep.toFixed(2)} m` : pasy > 0.05 ? `za blisko pasów o ${pasy.toFixed(2)} m` : 'ławka przed ławką'), x: +o.x.toFixed(1), z: +o.z.toFixed(1) });
  }
  return out;
}
