// Patelnia: zagłębiony plac przed południowym wyjściem metra Centrum. Położenie, kolizje i ścieżki; bez three.js (działa w testach).
// Obrys, mury, schody i wejścia: OpenStreetMap (w30241278, w159298023, w687862075, w237250896/897). Głębokość przyjęta z liczby stopni.
import { inPolygon } from '../geo/polygon.js';
import { underground, hasStation } from '../underground/plan.js';

export const FRAME = { x: 311, z: 144.9, angle: -25.62 }; // u wzdłuż budynku metra (na wschód), v na południe
export const DEPTH = 4;
const A = (FRAME.angle * Math.PI) / 180, C = Math.cos(A), S = Math.sin(A);
export const toWorld = (u, v) => [FRAME.x + u * C - v * S, FRAME.z + u * S + v * C];
export const toLocal = (x, z) => { const a = x - FRAME.x, b = z - FRAME.z; return [a * C + b * S, -a * S + b * C]; };

// Mury od strony placu, w kolejności obrysu.
export const EAST = [[31, -7.1], [29, 1.5], [25, 18.7], [19, 25.2], [19, 26.5], [17.2, 33.7]];
export const SOUTH = [[12.8, 47.6], [11, 46.5], [8.2, 45.2], [5.5, 44.1], [2.8, 43.4], [-3.7, 41.9], [-6.2, 41.1], [-10.2, 39.2], [-14.1, 36.4], [-18.5, 32.2], [-22.2, 29.1], [-26.6, 26.4], [-31.1, 24.5], [-35, 23.8], [-48.6, 22.2]];
export const WEST = [[-48.3, 16.1], [-34.3, 17.5], [-32.3, 17], [-31, 15.7], [-30.3, 14], [-30.2, 12.4], [-30.4, -24.2]];
export const RAMPWALL = [[-25, -24.2], [-24.8, 12.4]]; // mur między pochylnią a placem
export const FRONT = -0.1; // lico budynku metra
export const GATE = { a: [16.55, 36], b: [14.35, 44.8] }; // wejście z placu do przejścia podziemnego
// Otwory w ziemi: plac ze schodami zachodnimi, północno-wschodnimi i pochylnią oraz dwa zejścia z chodnika Marszałkowskiej.
export const HOLES = [
  [...EAST, GATE.a, GATE.b, ...SOUTH, ...WEST, [-25, -24.2], [-24.8, FRONT], [25.7, FRONT], [27.7, -7.9]],
  [[19.4, 26.5], [24.6, 27.7], [22.5, 34.7], [17.6, 33.8]],
  [[13.3, 47.9], [17.8, 50.6], [13.4, 58.1], [8.9, 55.4]],
];
// Zadaszony przedsionek przejścia pod Marszałkowską; dalej na wschód zamknięty ścianą, bo tam biegnie jezdnia.
export const HALL = [[17.2, 33.7], [22.5, 34.7], [25.5, 36.5], [24.4, 42.5], [17.8, 50.6], [12.8, 47.6], GATE.b, GATE.a];
// Schody i pochylnia: dół, góra, liczba stopni, szerokość.
export const STAIRS = [
  { lo: [-34.6, 20.7], hi: [-48.6, 19.15], n: 28, w: 6.1, ring: [[-34.3, 17.5], [-34.9, 23.8], [-48.7, 22.2], [-48.3, 16.1]] },
  { lo: [27.35, 1], hi: [29.35, -7.5], n: 21, w: 3.3, ring: [[25.7, 0.6], [27.7, -7.9], [31, -7.1], [29, 1.5]] },
  { lo: [19.95, 34.25], hi: [22, 27.1], n: 23, w: 5, ring: HOLES[1] },
  { lo: [15.55, 49.25], hi: [11.15, 56.75], n: 26, w: 5.1, ring: HOLES[2] },
  { lo: [-27.6, 12.3], hi: [-27.7, -24.2], n: 0, w: 5.3, ring: [[-30.2, 12.4], [-30.4, -24.2], [-25, -24.2], [-24.9, 12.4]] },
];
export const SIDES = [[[24.6, 26.5], [22.5, 34.7]], [[17.8, 50.6], [13, 58.8]], [[12.8, 47.6], [13.3, 47.9], [8.9, 55.4]]]; // mury zejść z chodnika; lico leży na brzegu otworu z HOLES, bo szpara między schodami a murem jest czarna
export const TUBES = [{ u0: -19.4, u1: -11.5, v0: FRONT, v1: 15.5 }, { u0: 12.9, u1: 20.9, v0: FRONT, v1: 15.5 }];
// Odcinki ściany metra między otworami: tuby, pawilon i dwoje drzwi do korytarza wind (u ok. −7,6 i 9,2).
export const FACE = [[-25, TUBES[0].u0], [TUBES[0].u1, -8.6], [-6.6, -3.5], [5, 8.2], [10.2, TUBES[1].u0], [TUBES[1].u1, 25.7]];
export const PAVILION = { u0: -3.5, u1: 5, v0: FRONT, v1: 14.6, h: 2.95 };
export const LIFTS = [{ u0: -11, u1: -8.8, v0: -9.8, v1: -6.6 }, { u0: 9.8, u1: 12.1, v0: -9.7, v1: -6.6 }];
// Pawilon: rzędy lokali wzdłuż boków. Od zachodu głębokie, od wschodu płytkie, bo tuż obok jest otwór nad schodami metra; środkiem idzie się do schodów.
export const STALLS = [{ u0: -3.5, u1: -2.25, v0: 0.2, v1: 14.4 }, { u0: 4.52, u1: 5, v0: 0.2, v1: 14.4 }], POSTS = [[-0.7, 14.45], [2.1, 14.45]];
export const CABIN = [[11, 46.6], [12.7, 47.6], [11.2, 50], [9.5, 48.9]]; // winda na poziom chodnika
export const BOARD = { u0: -7.4, u1: 8.4, v: -8.2, y0: 1.7, y1: 6.2 };

// Zadaszone zejścia po północnej stronie stacji: ta sama niebieska tuba. Początek układu leży na zamkniętym końcu, v biegnie ku wejściu.
export const METROS = [
  { osm: 'w221934527', x: 265.45, z: -7.85, angle: 161.25, len: 17.1, w: 7.9, spring: 1.05, rise: 3.95 },
  { osm: 'w221936390', x: 290.9, z: 65.15, angle: -112.9, len: 10.4, w: 3.9, spring: 2.1, rise: 1.9 },
  { osm: 'w237663663', x: 265.25, z: 75.75, angle: 67.2, len: 10.46, w: 3.9, spring: 2.1, rise: 1.9 },
];
export const at = (m, u, v) => { const a = (m.angle * Math.PI) / 180; return [m.x + u * Math.cos(a) - v * Math.sin(a), m.z + u * Math.sin(a) + v * Math.cos(a)]; };
export const shaft = (m) => ({ u: m.w / 2 - 0.3, v0: 0.4, foot: m.len * 0.2, top: m.len - 1.9 }); // otwór ze schodami wewnątrz tuby

const climb = (s) => { const dx = s.hi[0] - s.lo[0], dz = s.hi[1] - s.lo[1], L2 = dx * dx + dz * dz; return (u, v) => -DEPTH + DEPTH * Math.max(0, Math.min(1, ((u - s.lo[0]) * dx + (v - s.lo[1]) * dz) / L2)); };
const RISE = STAIRS.map(climb);

// Wysokość dna w punkcie świata; 0 poza placem. `under`: także zadaszony przedsionek (nad nim jest chodnik).
// Obejmuje też całe przejście podziemne (src/underground): z `under` najwyższa podłoga pod ulicą, bez niego tylko otwory w ziemi.
export function pitY(x, z, under = false) {
  if ((x < 4 || x > 460 || z < -92 || z > 328) && (x < 36 || x > 276 || z < -524 || z > -312) && (x < -206 || x > -126 || z < 216 || z > 261)) return 0; // AREA i AREA3 z underground/plan.js oraz plac przy Złotych Tarasach
  const l = underground().levels; if (!under && !l.hole(x, z)) return 0;
  const f = l.floor(x, z, 0.3); return f === -Infinity ? 0 : f;
}

const near = (box) => FRAME.x - 60 > box.minX && FRAME.x + 60 < box.maxX && FRAME.z - 60 > box.minZ && FRAME.z + 80 < box.maxZ;
export const hasPatelnia = near;

// Cienka ściana po zewnętrznej stronie odcinka (lewa strona kierunku a → b, gdy t > 0).
const slab = (a, b, t) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (-(b[1] - a[1]) / L) * t, z = ((b[0] - a[0]) / L) * t; return [a, b, [b[0] + x, b[1] + z], [a[0] + x, a[1] + z]]; };
const box = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
export function patelniaSolids() {
  const out = [], D = DEPTH, W = (ring) => ring.map(([u, v]) => toWorld(u, v)), add = (ring, y0, y1, more = {}) => out.push({ id: 'patelnia', rings: [W(ring)], y0, y1, ...more });
  STAIRS.forEach((s, i) => { add(s.ring, -D, 0, { stairs: s.n > 0, ramp: (x, z) => RISE[i](...toLocal(x, z)) }); });
  const wall = (line, t, y0 = -D, y1 = 1.05) => { for (let i = 1; i < line.length; i++) add(slab(line[i - 1], line[i], t), y0, y1); };
  wall(EAST, -0.35); wall(SOUTH, -0.35); wall(WEST, -0.35); wall(RAMPWALL, 0.25);
  const open = hasStation(); // wnętrza tub, pawilonu, wind i północnych zejść daje plan stacji (src/underground/metro-plan.js)
  if (open) for (const l of FACE) wall(l.map((u) => [u, FRONT]), -0.3); else wall([[-25, FRONT], [25.7, FRONT]], -0.3);
  wall([[25.7, FRONT], [27.7, -7.9]], -0.3);
  wall([EAST.at(-1), GATE.a], -0.35); wall([GATE.b, SOUTH[0]], -0.35); wall([GATE.a, GATE.b], -0.35, -1.15);
  wall(SIDES[0], -0.3); wall(SIDES[1], -0.3); wall(SIDES[2], 0.3); // ściany przedsionka daje plan podziemi, tu są tylko nadproża zejść
  wall([[17.2, 33.7], [22.5, 34.7]], -0.25, -1.15); wall([[17.8, 50.6], [12.8, 47.6]], -0.25, -1.15);
  for (const { u0, u1, v0, v1 } of TUBES) { add(box(u0, u0 + 0.25, v0, v1), -D, 0.3); add(box(u1 - 0.25, u1, v0, v1), -D, 0.3); add(box(u0, u1, v0, v1), -0.95, 0.5); if (!open) add(box(u0, u1, 4.4, 5.2), -D, 0.3); }
  { const p = PAVILION; add(box(p.u0, p.u1, p.v0, p.v1), open ? -D + p.h - 0.5 : -D, -D + p.h + 0.95); if (open) { for (const q of STALLS) add(box(q.u0, q.u1, q.v0, q.v1), -D, -D + p.h - 0.5); for (const [u, v] of POSTS) add(box(u - 0.12, u + 0.12, v - 0.12, v + 0.12), -D, -D + p.h - 0.5); } }
  if (!open) for (const p of LIFTS) add(box(p.u0, p.u1, p.v0, p.v1), 0, 3.5);
  add(CABIN, -D, 2.6);
  for (const u of [BOARD.u0 + 1.2, 0.5, BOARD.u1 - 1.2]) add(box(u - 0.15, u + 0.15, BOARD.v - 0.15, BOARD.v + 0.15), 0, BOARD.y0);
  if (!open) for (const m of METROS) {
    const h = m.w / 2, q = shaft(m), put = (u0, u1, v0, v1, y0, y1, more = {}) => out.push({ id: 'metro', rings: [box(u0, u1, v0, v1).map(([u, v]) => at(m, u, v))], y0, y1, ...more }), a = (m.angle * Math.PI) / 180, s = -Math.sin(a), c = Math.cos(a);
    put(-q.u, q.u, q.v0, q.top, -D, -D, { pit: D }); put(-q.u, q.u, q.foot, q.top, -D, 0, { ramp: (x, z) => -D + D * Math.max(0, Math.min(1, ((x - m.x) * s + (z - m.z) * c - q.foot) / (q.top - q.foot))) });
    for (const k of [-1, 1]) put(k * h - (k > 0 ? 0.35 : 0), k * h + (k > 0 ? 0 : 0.35), 0, m.len, -D, m.spring + 1); put(-h, h, 0, 0.4, -D, m.spring + 1.5); put(-h, h, 0, m.len, m.spring + 1.2, m.spring + m.rise);
  }
  return out;
}

// Ścieżki pieszych na dolnym poziomie; końce schodów trafiają w wierzchołki ścieżek z OSM.
const LOW = [
  [[-48.8, 19.1], [-34.6, 20.6], [-27.7, 21.4], [-15.5, 25.5]], [[-15.5, 25.5], [-7.3, 28.7], [1.2, 31.9], [9.3, 35.5]], [[9.3, 35.5], [15, 40.4], [19, 42.4]],
  [[19, 42.4], [16.2, 48.2], [15.4, 49.1], [11.1, 56.4]], [[19, 42.4], [20.2, 36.5], [19.8, 34.2], [21.5, 27]], [[29.3, -7.5], [27.3, 1], [23.6, 17], [15.8, 21.5]],
  [[15.8, 21.5], [12.2, 30], [9.3, 35.5]], [[16.9, 8.5], [16.9, 18], [15.8, 21.5]], [[-15.5, 8.5], [-15.5, 18], [-15.5, 25.5]], [[-15.5, 25.5], [0.5, 20.5], [15.8, 21.5]],
];

// Porządki w danych: bryły metra, murki, śmietniki i ścieżki z OSM ustępują modelowi; dochodzą ścieżki dolnego poziomu.
export function digPatelnia(city) {
  if (!near(city.bounds)) return;
  const inside = (x, z) => { if (x < 262 || x > 352 || z < 104 || z > 212) return false; const [u, v] = toLocal(x, z); return HOLES.some((h) => inPolygon(u, v, [h])) || STAIRS.some((s) => inPolygon(u, v, [s.ring])); };
  const by = (x, z, m) => { for (let k = 0; k < 8; k++) if (inside(x + Math.cos(k * 0.785) * m, z + Math.sin(k * 0.785) * m)) return true; return inside(x, z); };
  const lift = (x, z) => { const [u, v] = toLocal(x, z); return u > -12 && u < 13.5 && v > -11 && v < -5.5; };
  const strip = (list, n, bad, o = 0) => { if (!list) return list; const out = []; for (let i = 0; i < list.length; i += n) if (!bad(list[i + o] / 100, list[i + o + 1] / 100)) for (let j = 0; j < n; j++) out.push(list[i + j]); return out; };
  const ends = new Map();
  for (const t of Object.values(city.tiles)) {
    const pit = (p) => { for (let i = 0; i < p.length; i += 2) if (inside(p[i] / 100, p[i + 1] / 100)) return true; return false; };
    t.buildings = t.buildings.filter((b) => b.g !== 'w159298023' && b.g !== 'w365348825' && !METROS.some((m) => m.osm === b.g));
    t.fences = (t.fences ?? []).filter((f) => { let n = 0; for (let i = 0; i < f.p.length; i += 2) if (by(f.p[i] / 100, f.p[i + 1] / 100, 0.8)) n++; return n < f.p.length / 4; });
    t.props = strip(t.props, 5, (x, z) => by(x, z, 1.2) || lift(x, z), 1); t.trees = strip(t.trees, 2, (x, z) => by(x, z, 1.5)); t.lamps = strip(t.lamps, 3, (x, z) => by(x, z, 0.7));
    t.parkLamps = strip(t.parkLamps, 3, (x, z) => by(x, z, 1)); t.signs = strip(t.signs, 4, (x, z) => by(x, z, 0.6)); if (t.covers) t.covers = strip(t.covers, 4, (x, z) => by(x, z, 0.8), 1);
    t.paths = t.paths.filter((p) => !(p.k === 'f' && p.p.length <= 8 && pit(p.p) && p.p.length < 8));
    for (const p of t.paths) if (p.k === 'f') for (let i = 0; i < p.p.length; i += 2) ends.set(`${p.p[i]},${p.p[i + 1]}`, [p.p[i], p.p[i + 1]]);
  }
  city.lowPaths = LOW.map((line) => { const p = []; for (const [u, v] of line) { let [x, z] = toWorld(u, v).map((q) => Math.round(q * 100)); if (pitY(x / 100, z / 100, true) > -0.6) for (const [a, b] of ends.values()) if (Math.hypot(a - x, b - z) < 120) { [x, z] = [a, b]; break; } p.push(x, z); } return { k: 'f', w: 300, p }; });
}

// Kto stoi na dnie: [u, v, kąt, animacja].
export const PEOPLE = [
  [-13, 18.5, 1.1, 'wait'], [11.6, 19, 2.2, 'phone'], [21.6, 14.4, -2.6, 'crossed'], [10.6, 38.5, -1.7, 'phone'], [-20.4, 23, -0.4, 'idle'], [3.2, 18, 0.2, 'bag'], [14.8, 24.6, 3, 'phone'],
];
