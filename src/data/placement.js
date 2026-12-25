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
export const NAME = { ...Object.fromEntries(Object.entries(P).map(([k, v]) => [v, k.toLowerCase()])), lamps: 'latarnia', parkLamps: 'latarnia parkowa', signs: 'znak', plates: 'tablica ulicy', poles: 'słup trakcji', cars: 'auto' };

// ---------- geometria: prostokąt { x, z, c, s, f: [u0, u1, v0, v1] } wobec odcinka i wielokąta ----------
const rect = (x, z, a, f, m = 0) => ({ x, z, c: Math.cos(a), s: Math.sin(a), f: m ? [f[0] - m, f[1] + m, f[2] - m, f[3] + m] : f });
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
class Ground {
  constructor(city) {
    this.cells = new Map(); this.B = city.bounds; const tiles = Object.values(city.tiles), ring = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 100, f[i + 1] / 100]); return o; };
    const line = (p, h, why) => { for (let i = 2; i < p.length; i += 2) this.strip([p[i - 2] / 100, p[i - 1] / 100, p[i] / 100, p[i + 1] / 100], h, why); };
    for (const t of tiles) {
      for (const r of t.roads) if (!r.up) line(r.p, r.w / 200, r.m ? 'droga wewnętrzna' : 'jezdnia'); for (const r of t.rails) line(r, RAIL, 'tor');
      for (const k of t.kerbs ?? []) { let x = 0, z = 0; const p = []; for (let i = 1; i < k.length; i += 4) p.push((x += k[i]), (z += k[i + 1])); line(p, 0.01, 'krawężnik'); }
      for (const a of t.areas) if (a.k === 'parking') this.solid(a.r.map(ring), 'parking');
      for (const b of t.buildings) if (b.y0 < 220 && !b.k && !b.gaps) this.solid(b.r.map(ring), 'budynek');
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

export function settle(city) {
  const T = city.tileSize, g = new Ground(city), report = { moved: 0, dropped: 0, cars: 0, by: {} }, note = (o, why) => { const k = `${NAME[o.k]}: ${why}`; report.by[k] = (report.by[k] ?? 0) + 1; };
  pushShelters(city, g, report); plantPoles(city, g); const all = things(city), kinds = new Map(); for (const o of all) { const k = FIXED(o.k, o.L) ? 'fixed' : o.k; if (!kinds.has(k)) kinds.set(k, []); kinds.get(k).push(o); }
  const keep = [], add = (o) => { keep.push(o); g.solid([ringOf(rect(o.x, o.z, o.a, foot(o)))], NAME[o.k]); };
  for (const o of kinds.get('fixed') ?? []) add(o);
  for (const t of Object.values(city.tiles)) { const cars = []; for (let i = 0; i < (t.cars?.length ?? 0); i += 3) { const r = carRing(t, i), q = rect(t.cars[i] / 100, t.cars[i + 1] / 100, t.cars[i + 2] / 1000, [-2.15, 2.15, -0.9, 0.9]); if (g.hit(q, (w) => /jezdnia|droga|krawężnik|parking/.test(w))) { report.cars++; continue; } cars.push(...t.cars.slice(i, i + 3)); g.solid(r, 'auto'); } t.cars = cars; }
  for (const [k, reach] of ORDER) for (const o of kinds.get(k) ?? []) {
    const f = foot(o), skip = onAsphalt(o), why = k === 'poles' ? null : g.hit(rect(o.x, o.z, o.a, f), skip); if (!why) { add(o); continue; }
    let done = false; for (let d = 0.1; !done && d <= reach; d += d < 1 ? 0.1 : 0.25) for (let i = 0; i < 16; i++) { const w = o.a + (i * Math.PI) / 8, x = o.x + Math.cos(w) * d, z = o.z + Math.sin(w) * d; if (g.hit(rect(x, z, o.a, f, MARGIN), skip)) continue; o.x = x; o.z = z; o.v = o.v.slice(); const at = typeof k === 'string' ? 0 : 1; o.v[at] = Math.round(x * 100); o.v[at + 1] = Math.round(z * 100); done = true; break; }
    note(o, why); if (done) { report.moved++; add(o); } else report.dropped++;
  }
  for (const t of Object.values(city.tiles)) { t.props = []; for (const k of Object.keys(POST)) t[k] = []; }
  const kept = new Set(keep); for (const o of all) if (kept.has(o)) { const t = city.tiles[`${Math.floor(o.x / T)},${Math.floor(o.z / T)}`] ?? o.t; t[typeof o.k === 'string' ? o.k : 'props'].push(...o.v); }
  return report;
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
