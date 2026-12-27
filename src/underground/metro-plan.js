// Stacja metra Centrum (M1) jako dane: podłogi, schody, bramki, windy i lampy. Bez three.js, działa w testach.
// Położenie peronów, schodów, wind i korytarzy: OpenStreetMap; wysokości z liczby stopni; szerokości i układ hal częściowo przyjęte (docs/referencje-metro-centrum.md).
import { P, Y, rect, poly } from './metro-frame.js';
import { MUZEUM, wellAt } from '../landmarks/schody.js';

const pieces = [], solids = [], lamps = [];
const NAME = 'Metro Centrum';
const flat = (id, ring, y, top, more = {}) => pieces.push({ id: `metro ${id}`, ring, y, top, name: NAME, look: null, ...more });
const box = (s0, s1, t0, t1, y0, y1, more = {}) => { const s = { id: 'metro', rings: [rect(s0, s1, t0, t1)], y0, y1, ...more }; solids.push(s); return s; };

// ---------- biegi ----------
// Schody stałe i ruchome: od [s, t] na dole do [s, t] na górze; w = szerokość w świetle, n = liczba stopni, dir = kierunek schodów ruchomych (1 w górę).
export const RUNS = [];
const ESC = 1.0, SPEED = 0.55; // m/s w poziomie; prawdziwe jadą 0,5–0,65 m/s
function run(id, lo, hi, y0, y1, w, { n, dir, sky = false, clear = 2.6 } = {}) {
  const alongS = Math.abs(hi[0] - lo[0]) > Math.abs(hi[1] - lo[1]), h = w / 2;
  const ring = alongS ? rect(Math.min(lo[0], hi[0]), Math.max(lo[0], hi[0]), lo[1] - h, lo[1] + h) : rect(lo[0] - h, lo[0] + h, Math.min(lo[1], hi[1]), Math.max(lo[1], hi[1]));
  const a = P(...lo), b = P(...hi), L = Math.hypot(b[0] - a[0], b[1] - a[1]), ramp = { lo: a, hi: b, y1 };
  if (n) ramp.n = n; if (dir) ramp.carry = [((b[0] - a[0]) / L) * SPEED * dir, ((b[1] - a[1]) / L) * SPEED * dir];
  RUNS.push({ id, lo, hi, a, b, L, y0, y1, w, n, dir, alongS });
  flat(id, ring, y0, undefined, { ramp, ...(sky ? { sky: true } : { clear }), ...(dir ? { walls: false } : {}) });
}
// Schody ruchome stojące obok siebie: jeden szyb, między biegami balustrady (kolizja: pochyła bryła metr nad stopniami).
export const BANKS = [], RAIL = 0.3;
function bank(id, s0, s1, y0, y1, list, more = {}) { // s0 = dół, s1 = góra; list = [[t, kierunek], …] rosnąco po t
  for (const [t, dir] of list) run(`${id} ${t}`, [s0, t], [s1, t], y0, y1, ESC, { dir, ...more });
  const T = list.map((q) => q[0]), a = P(s0, T[0]), b = P(s1, T[0]), L2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, h = ESC / 2;
  const top = (x, z) => y0 + 1 + (y1 - y0) * Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / L2));
  const gaps = [[T[0] - h - RAIL, T[0] - h], ...T.slice(1).map((t, i) => [T[i] + h, t - h]), [T.at(-1) + h, T.at(-1) + h + RAIL]];
  for (const [p, q] of gaps) box(Math.min(s0, s1), Math.max(s0, s1), p, q, Math.min(y0, y1) - 0.2, Math.max(y0, y1) + 1, { ramp: top });
  BANKS.push({ id, s0, s1, y0, y1, list, gaps, sky: !!more.sky });
}

// ---------- peron (−14,5) ----------
const B = Y.platform, A = Y.gallery, H = Y.hall, D = Y.pit, UNDER = A - 0.4;
export const EDGE = 4.85, S0 = 0.3, S1 = 128.2; // krawędź peronu (od osi) i jego końce
export const WALL = { w: 12.3, e: 13.1 }, GAL = { edge: 8.6, w: 12.5, e: 13.0, s0: 3, s1: 107.5 }, BRIDGE = [57, 61];
flat('peron zachodni', rect(S0, S1, -WALL.w, -EDGE), B, UNDER);
flat('peron wschodni', rect(-0.4, 128.4, EDGE, WALL.e), B, UNDER);
flat('dojście NW', rect(11.5, 20.4, -18, -12.1), B, UNDER); flat('dojście NW schody', rect(13.3, 20.4, -21.4, -17.8), B, UNDER); flat('winda NW dół', rect(10.1, 11.7, -15.9, -12.1), B, UNDER);
flat('dojście NE', rect(14.8, 25.5, 12.9, 16.4), B, UNDER); flat('dojście NE schody', rect(18, 25.5, 16.2, 19.9), B, UNDER); flat('dojście NE ruchome', rect(16.7, 25.5, 19.7, 21.8), B, UNDER);
flat('dojście SW', poly([[87.9, -12.1], [92.7, -18.9], [100.1, -18.9], [100.1, -12.1]]), B, UNDER);
flat('dojście SE', poly([[87, 12.9], [91.6, 20], [100.1, 20], [100.1, 12.9]]), B, UNDER);

// ---------- antresola (−10,8) ----------
const G = Y.grid;
flat('galeria zachodnia', rect(3, 108, -GAL.w, -GAL.edge), A, G); flat('galeria wschodnia', rect(3, 108, GAL.edge, GAL.e), A, G);
flat('łącznik', rect(BRIDGE[0], BRIDGE[1], -8.8, 8.8), A, G);
flat('hala północna dolna', rect(-9, 3.2, -13, 13.1), A, G);
flat('narożnik NW', poly([[3, -8.6], [6.4, -8.6], [3, -5.2]]), A, G); flat('narożnik NE', poly([[3, 8.6], [3, 5.2], [6.4, 8.6]]), A, G);
flat('hala północna schody', rect(-14.8, 0, 12.3, 15.9), A, G); flat('hala północna ruchome', rect(-15.7, 0, 15.7, 21.6), A, G);
flat('winda N dół', rect(-18.6, -8.8, 9.2, 11.8), A, G);
flat('bramki NW', rect(-9, 3.9, -21.6, -12.8), A, G); flat('szczyt ruchomych NW', rect(3.7, 5.4, -17.9, -12.9), A, G); flat('winda NW góra', rect(5.2, 8.4, -15.9, -13.4), A, G);
flat('bramki NE', rect(-0.2, 8.6, 13.6, 21.6), A, G); flat('szczyt ruchomych NE', rect(8.4, 10.5, 19.7, 21.6), A, G); flat('winda NE góra', rect(8.4, 13.1, 13.6, 16.2), A, G);
flat('hala południowa', rect(107.4, 116.05, -13.2, 13.2), A, G); flat('hala południowa zach', rect(115.9, 118.9, -13.2, 0.88), A, G); flat('hala południowa wsch', rect(115.9, 118.9, 4.12, 13.2), A, G);
flat('narożnik SW', poly([[107.5, -8.6], [107.5, -5.2], [104.1, -8.6]]), A, G); flat('narożnik SE', poly([[107.5, 8.6], [104.1, 8.6], [107.5, 5.2]]), A, G);

// ---------- poziom patelni (−4) ----------
flat('tuba zachodnia', rect(116.8, 122.3, -19.5, -12.1), D, -1.1); flat('tuba wschodnia', rect(116.8, 122.5, 13, 20.6), D, -1.1);
flat('winda SW góra', rect(115.6, 121.98, -11.2, -6.6), D, -1.3); flat('winda SE góra', rect(115.6, 122.14, 8, 12.1), D, -1.3);
flat('pawilon', rect(133.3, 137, -3.4, 4.4), D, -1.15); flat('pawilon ruchome', rect(130.1, 133.5, -2.6, 0.2), D, -1.15);

// ---------- hala północna (−7,2) i korytarz do przejścia przy muzeum ----------
const HT = H + 2.9;
flat('hala górna ruchome', rect(-37.3, -22, 15.5, 20.3), H, HT); flat('hala górna schody', rect(-35.1, -24.9, 11.9, 15.7), H, HT); flat('hala górna', rect(-35.1, -20.4, 6.2, 12.1), H, HT);
flat('korytarz', poly([[-68.2, 9.2], [-66.2, 5.8], [-52, 5.8], [-34.9, 5.9], [-34.9, 10.2], [-63.8, 10.2]]), H, HT);
flat('korytarz skos', poly([[-68.6, 8.4], [-64.2, 9.6], [-69, 21], [-72.8, 19.5]]), H, HT);
{ // schody z przejścia przy muzeum; odcinek ukośny, więc obrys liczony wprost w metrach świata
  const a = P(-70.9, 20.2), b = P(-73.2, 25.7), L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, w = 2.05;
  const at = (u, v) => [a[0] + ux * u - uz * v, a[1] + uz * u + ux * v];
  RUNS.push({ id: 'muzeum', a, b, L, y0: H, y1: Y.museum, w: w * 2, n: 24 });
  flat('schody do muzeum', [at(0, -w), at(L, -w), at(L, w), at(0, w)], H, undefined, { ramp: { lo: a, hi: b, y1: Y.museum, n: 24 }, clear: 2.6 });
}

// ---------- schody ----------
bank('nw ruchome', 11.7, 5.3, B, A, [[-17, 1]]); bank('ne ruchome', 16.9, 10.4, B, A, [[20.6, 1]]);
const MID = A - 12 * 0.148;
run('nw dolne', [13.5, -19.8], [9.2, -19.8], B, MID, 3, { n: 13 }); flat('nw spocznik', rect(7.5, 9.3, -21.3, -18.3), MID, MID + 2.7); run('nw górne', [7.6, -19.8], [3.8, -19.8], MID, A, 3, { n: 12 });
run('ne dolne', [18.2, 17.9], [14.1, 17.9], B, MID, 3, { n: 13 }); flat('ne spocznik', rect(12.4, 14.2, 16.4, 19.4), MID, MID + 2.7); run('ne górne', [12.5, 17.9], [8.5, 17.9], MID, A, 3, { n: 12 });
bank('patelnia zachód', 99.9, 117, B, D, [[-17.2, 1], [-15.5, 1], [-13.9, -1]]); bank('patelnia wschód', 99.9, 117, B, D, [[15.1, 1], [16.8, 1], [18.6, -1]]);
run('pawilon stopnie', [115.1, 2.5], [116.1, 2.5], A, A + 0.6, 3.2, { n: 4, clear: 2.8 }); flat('pawilon spocznik', rect(116, 119, 0.9, 4.1), A + 0.6, G); run('pawilon schody', [118.9, 2.5], [133.4, 2.5], A + 0.6, D, 3.2, { n: 38 });
bank('pawilon ruchome', 118.8, 130.2, A, D, [[-1.2, 1]]);
run('hala schody 1', [-21.1, 13.9], [-25, 13.9], H - 1.8, H, 2.8, { n: 13 }); flat('hala spocznik', rect(-21.2, -19.4, 12.5, 15.3), H - 1.8, H + 0.9); run('hala schody 2', [-14.7, 13.9], [-19.5, 13.9], A, H - 1.8, 2.8, { n: 13 });
bank('hala ruchome', -15.6, -22.1, A, H, [[17.4, -1], [19.2, 1]]);
// Północna tuba: trzy biegi po 15 stopni i dwoje schodów ruchomych.
run('ulica 3', [-35, 13.5], [-37.45, 13.5], H, -5.92, 2.8, { n: 8, clear: 2.2 }); run('ulica 3 góra', [-37.4, 13.5], [-39.6, 13.5], -5.92, -4.8, 2.8, { n: 7, sky: true }); flat('ulica spocznik 2', rect(-41, -39.5, 12.1, 14.9), -4.8, undefined, { sky: true });
run('ulica 2', [-40.9, 13.5], [-45.5, 13.5], -4.8, -2.4, 2.8, { n: 15, sky: true }); flat('ulica spocznik 1', rect(-46.9, -45.4, 12.1, 14.9), -2.4, undefined, { sky: true });
run('ulica 1', [-46.8, 13.5], [-51.5, 13.5], -2.4, 0, 2.8, { n: 15, sky: true });
bank('ulica ruchome', -37.2, -49.9, H, 0, [[16.6, -1], [18.3, 1]], { sky: true });

// ---------- klatki łamane w małych tubach: pięć biegów po 13 stopni ----------
export const SHAFTS = [
  { id: 'E', k: 1, a: 39.6, b: 41.5, near: 16.8, far: 19.6, back: 15.1, out: 21.2, gal: GAL.e },
  { id: 'W', k: -1, a: 41.8, b: 40, near: 15.9, far: 18.9, back: 14.4, out: 20.5, gal: GAL.w },
];
export const FL = 10.8 / 5;
for (const q of SHAFTS) {
  const w = 1.55, s0 = Math.min(q.a, q.b) - w / 2, s1 = Math.max(q.a, q.b) + w / 2, R2 = (t0, t1) => rect(s0, s1, Math.min(q.k * t0, q.k * t1), Math.max(q.k * t0, q.k * t1)), n = q.k * q.near, f = q.k * q.far, o = { n: 13 };
  run(`${q.id} 1`, [q.a, n], [q.a, f], -FL, 0, w, { ...o, sky: true }); flat(`${q.id} spocznik 1`, R2(q.back, q.near + 0.05), -FL, undefined, { sky: true });
  run(`${q.id} 2`, [q.b, f], [q.b, n], -2 * FL, -FL, w, { ...o, sky: true }); flat(`${q.id} spocznik 2`, R2(q.far - 0.05, q.out), -2 * FL, -0.4);
  run(`${q.id} 3`, [q.a, n], [q.a, f], -3 * FL, -2 * FL, w, { ...o, clear: 2.3 }); flat(`${q.id} spocznik 3`, R2(q.back, q.near + 0.05), -3 * FL, -FL - 0.3);
  run(`${q.id} 4`, [q.b, f], [q.b, n], -4 * FL, -3 * FL, w, { ...o, clear: 2.3 }); flat(`${q.id} spocznik 4`, R2(q.far - 0.05, q.out), -4 * FL, -2 * FL - 0.3);
  run(`${q.id} 5`, [q.a, n], [q.a, f], A, -4 * FL, w, { ...o, clear: 2.3 }); flat(`${q.id} wyjście`, R2(q.gal - 0.2, q.near + 0.05), A, -3 * FL - 0.3);
}

// ---------- zejścia przy Muzeum Sztuki Nowoczesnej ----------
MUZEUM.forEach((q, i) => { // góra na poziomie chodnika, dół w korytarzu −3,6
  const h = q.w / 2 - 0.05; RUNS.push({ id: `muzeum ${i + 1}`, a: q.b, b: q.a, L: q.L, y0: Y.museum, y1: 0, w: q.w - 0.1, n: q.n });
  pieces.push({ id: `metro zejście muzeum ${i + 1}`, ring: [wellAt(q, 0, -h), wellAt(q, q.L, -h), wellAt(q, q.L, h), wellAt(q, 0, h)], y: Y.museum, sky: true, name: 'Przejście pod Marszałkowską', look: null, ramp: { lo: q.b, hi: q.a, y1: 0, n: q.n } });
});

// ---------- szyby schodów: wspólne wnętrze biegu stałego i ruchomych (film „WARSZAWA 2026: Metro Centrum”, 0:56–1:50) ----------
// t = ściany boczne, park = murek z płytek między schodami stałymi a ruchomymi, steps = odcinki stropu [s od, s do, wysokość], heads = czoła stropu [s, dół, góra, strona, ekrany]
const PZ = (y) => y + 2.45, seg = (n, at) => PZ(D - ((D - B) * (n - at)) / n);
export const WELL_ROOMS = [
  { id: 'nw', bank: 'nw ruchome', runs: ['nw dolne', 'nw spocznik', 'nw górne'], t: [-21.3, -16.2], park: [-18.3, -17.8], steps: [[3.9, 12, G], [12, 13.5, UNDER]], heads: [[12, UNDER, G, -1, 0]] },
  { id: 'ne', bank: 'ne ruchome', runs: ['ne dolne', 'ne spocznik', 'ne górne'], t: [16.4, 21.4], park: [19.4, 19.8], steps: [[8.6, 16.6, G], [16.6, 18.2, UNDER]], heads: [[16.6, UNDER, G, -1, 0]] },
  { id: 'hala', bank: 'hala ruchome', runs: ['hala schody 1', 'hala spocznik', 'hala schody 2'], t: [12.5, 20], park: [15.3, 16.6], steps: [[-24.9, -16.4, HT], [-16.4, -14.7, G]], heads: [[-16.4, G, HT, -1, 3]] },
  { id: 'ulica', bank: 'ulica ruchome', runs: ['ulica 3', 'ulica 3 góra', 'ulica spocznik 2', 'ulica 2', 'ulica spocznik 1', 'ulica 1'], t: [12.1, 19.1], park: [14.9, 15.8], steps: [[-37.42, -35, -3.7]], heads: [[-37.42, -3.7, 0, -1, 3], [-35.05, HT, -3.7, -1, 0]] },
  { id: 'pawilon', bank: null, runs: ['pawilon schody'], t: [0.9, 4.1], floor: D, steps: [[118.9, 122.8, -6.1], [122.8, 127, D - 0.3]], heads: [[122.8, -6.1, D - 0.3, 1, 0, 'pasaż'], [127, D - 0.3, D, 1, 0]] },
  { id: 'pawilon ruchome', bank: 'pawilon ruchome', runs: [], t: [-2, -0.4], floor: D, steps: [[118.8, 122, -6.4], [122, 125.4, D - 0.35]], heads: [[122, -6.4, D - 0.35, 1, 0], [125.4, D - 0.35, D, 1, 0]] },
  ...[['patelnia zachód', -18, -13.1], ['patelnia wschód', 14.3, 19.4]].map(([bank, a, b]) => ({ id: bank, bank, runs: [], t: [a, b], steps: [[111.3, 117, seg(3, 3)], [105.6, 111.3, seg(3, 2)], [99.9, 105.6, seg(3, 1)]], heads: [[117, seg(3, 3), -1.1, 1, 0], [111.3, seg(3, 2), seg(3, 3), 1, 3], [105.6, seg(3, 1), seg(3, 2), 1, 3], [99.9, UNDER, seg(3, 1), 1, 3]] })),
];
for (const q of WELL_ROOMS) { const v = RUNS.filter((r) => q.runs.includes(r.id) || r.id.startsWith(q.bank)).flatMap((r) => [r.lo[0], r.hi[0]]); q.span = [Math.min(...v), Math.max(...v)]; }
// Ściana boczna szybu sięga do końca dłuższego z biegów, więc przy krótszym wystaje w halę albo dojście. Bez tej kolizji przechodziło się przez narysowaną ścianę.
for (const q of WELL_ROOMS) {
  const b = BANKS.find((r) => r.id === q.bank), rs = RUNS.filter((r) => q.runs.includes(r.id)); if (!b || !rs.length) continue; const first = rs[0].lo[1] < b.list[0][0], runs = rs.flatMap((r) => [[r.lo[0], r.y0], [r.hi[0], r.y1]]), esc = [[b.s0, b.y0], [b.s1, b.y1]];
  for (const [t, own] of [[q.t[0], first ? runs : esc], [q.t[1], first ? esc : runs]]) { const o = [...own].sort((c, d) => c[0] - d[0]); for (const [s0, s1, y] of [[q.span[0], o[0][0], o[0][1]], [o.at(-1)[0], q.span[1], o.at(-1)[1]]]) if (s1 - s0 > 0.1) solids.push({ id: 'metro ściana szybu', line: true, rings: [[P(s0, t), P(s1, t)]], y0: y - 0.2, y1: y + 2.4 }); }
}
// Otwory w posadzce patelni nad schodami pawilonu, [s od, s do, t od, t do]; wycina je decor/patelnia.js.
export const PAVILION_WELLS = [[127, 133.4, 0.9, 4.1], [125.4, 130.2, -2, -0.4]].map(([a, b, c, d]) => rect(a, b, c, d));
// Czerwone przeszklone ścianki z drzwiami między słupami dolnej hali północnej (ten sam film, 1:46–2:00): [s, t od, t do]; drzwi stoją otwarte
export const RED_WALLS = [[-4.6, -8.8, -7.3], [-4.6, -5.4, -4], [-4.6, -2.4, -1.4], [-4.6, 1.4, 2.4], [-4.6, 4, 5.4], [-4.6, 7.3, 8.8]];
for (const [s, a, b] of RED_WALLS) box(s - 0.06, s + 0.06, a, b, A, A + 2.4);

// ---------- słupy ----------
export const COLS = Array.from({ length: 17 }, (_, i) => 7.5 + i * 6); // rytm przęseł: słupy przy ścianach i między torami
export const COL_T = { w: -11.9, e: 12.4 }, COL_R = 0.6;
export const HALL_COLS = [[-4.6, -9.6], [-4.6, -3.2], [-4.6, 3.2], [-4.6, 9.6], [-6.5, 17.6], [-5.5, -17.4], [111.6, -4.6], [111.6, 4.6]];
const round = (s, t, r, y0, y1) => { const [x, z] = P(s, t); solids.push({ id: 'metro słup', rings: [Array.from({ length: 12 }, (_, k) => [x + Math.cos(k * 0.5236) * r, z + Math.sin(k * 0.5236) * r])], y0, y1 }); };
for (const s of COLS) for (const t of [COL_T.w, COL_T.e]) round(s, t, COL_R, B, G);
for (const [s, t] of HALL_COLS) round(s, t, 0.75, A, G);

// ---------- bramki ----------
// Rząd bramek od `from` do `to` w poprzek przejścia: korpusy co 1,06 m, między nimi skrzydełka, reszta szkło. axis 's' = przechodzi się wzdłuż s.
export const GATES = [
  { id: 'tuba zachodnia', y: D, axis: 's', at: 127.6, from: -19.4, to: -12.1, lanes: 6 }, { id: 'tuba wschodnia', y: D, axis: 's', at: 127.6, from: 12.9, to: 20.4, lanes: 6 },
  { id: 'hala NW', y: A, axis: 't', at: -13, from: -9, to: 3.2, lanes: 7 }, { id: 'hala NE', y: A, axis: 's', at: 0.4, from: 13.6, to: 21.6, lanes: 7 },
  { id: 'winda SW', y: A, axis: 't', at: -8.4, from: 115.7, to: 118.9, lanes: 1 }, { id: 'winda SE', y: A, axis: 't', at: 8.6, from: 115.7, to: 118.9, lanes: 1 },
  { id: 'winda SW góra', y: D, axis: 's', at: 119.4, from: -11.2, to: -6.6, lanes: 1 }, { id: 'winda SE góra', y: D, axis: 's', at: 119.4, from: 8, to: 12.1, lanes: 1 },
];
export const GATE = { pitch: 1.06, body: 0.25, half: 0.75, h: 1.02 };
export const FLAPS = []; // { solid, x, z, y, s, t, axis, w, open }; stan prowadzi metro-sim.js
for (const g of GATES) {
  const span = g.to - g.from, wide = g.lanes === 1 ? 1.15 : GATE.pitch, used = g.lanes * wide + GATE.body, start = g.from + (span - used) / 2 + GATE.body / 2;
  const put = (l0, l1, h, y1) => (g.axis === 's' ? box(g.at - h, g.at + h, l0, l1, g.y, g.y + y1) : box(l0, l1, g.at - h, g.at + h, g.y, g.y + y1));
  g.bodies = []; g.glass = [];
  for (let i = 0; i <= g.lanes; i++) { const c = start + i * wide; g.bodies.push(c); put(c - GATE.body / 2, c + GATE.body / 2, GATE.half, GATE.h); }
  for (let i = 0; i < g.lanes; i++) {
    const c = start + (i + 0.5) * wide, st = g.axis === 's' ? [g.at, c] : [c, g.at], [x, z] = P(...st);
    FLAPS.push({ solid: put(c - wide / 2 + GATE.body / 2, c + wide / 2 - GATE.body / 2, 0.08, 1.1), x, z, y: g.y, s: st[0], t: st[1], axis: g.axis, w: wide - GATE.body, open: 0 });
  }
  for (const [a, b] of [[g.from, start - GATE.body / 2], [start + g.lanes * wide + GATE.body / 2, g.to]]) if (b - a > 0.02) { put(a, b, 0.06, 1.7); if (b - a > 0.15) g.glass.push([a, b]); }
}

// ---------- windy ----------
// Kabina ma jedną ruchomą podłogę (kawałek z polem lift); drzwi na każdym przystanku po stronie `door`: 's1' = południowej, 's0' = północnej.
export const LIFTS = [
  { id: 'NW', s: [8.4, 10.1], t: [-15.8, -13.8], stops: [{ y: B, door: 's1' }, { y: A, door: 's0' }] },
  { id: 'NE', s: [13.1, 14.8], t: [14, 16], stops: [{ y: B, door: 's1' }, { y: A, door: 's0' }] },
  { id: 'N', s: [-20.4, -18.6], t: [9.4, 11.6], stops: [{ y: A, door: 's1' }, { y: H, door: 's0' }] },
  { id: 'SW', s: [112.3, 115.6], t: [-11.1, -8.9], stops: [{ y: B, door: 's1' }, { y: A, door: 's1' }, { y: D, door: 's1' }] },
  { id: 'SE', s: [112.4, 115.6], t: [9.7, 12], stops: [{ y: B, door: 's1' }, { y: A, door: 's1' }, { y: D, door: 's1' }] },
];
for (const l of LIFTS) {
  const [s0, s1] = l.s, [t0, t1] = l.t, lo = l.stops[0].y, hi = l.stops.at(-1).y + 2.7, th = 0.12;
  l.floor = { id: `metro winda ${l.id}`, ring: rect(s0 - 0.1, s1 + 0.1, t0 + th, t1 - th), y: lo, lift: true, name: NAME, look: null }; pieces.push(l.floor);
  box(s0, s1, t0, t0 + th, lo, hi); box(s0, s1, t1 - th, t1, lo, hi);
  const m = (t0 + t1) / 2, w = 0.6; // drzwi 1,2 m
  for (const [side, s] of [['s0', s0 - 0.02], ['s1', s1 - 0.1]]) {
    let y = lo;
    for (const q of l.stops.filter((v) => v.door === side)) {
      if (q.y > y) box(s, s + 0.12, t0, t1, y, q.y);
      box(s, s + 0.12, t0, m - w, q.y, q.y + 2.7); box(s, s + 0.12, m + w, t1, q.y, q.y + 2.7); box(s, s + 0.12, m - w, m + w, q.y + 2.2, q.y + 2.7);
      q.solid = box(s, s + 0.12, m - w, m + w, q.y, q.y + 2.2); q.s = s + 0.06; y = q.y + 2.7;
    }
    if (y < hi) box(s, s + 0.12, t0, t1, y, hi);
  }
  l.mid = [(s0 + s1) / 2, m];
}

// ---------- wyposażenie z kolizją ----------
export const BENCHES = []; // [s, t, poziom, strona]: ławki przy ścianach peronu, między słupami
for (const i of [3, 4, 7, 8, 10, 12]) BENCHES.push([COLS[i] + 3, -WALL.w + 0.35, B, -1], [COLS[i] + 3, WALL.e - 0.35, B, 1]);
for (const [s, t, y] of BENCHES) box(s - 0.95, s + 0.95, t - 0.32, t + 0.32, y, y + 0.85);
export const TICKETS = [[-8.6, -6], [-8.6, -7.2], [-8.6, 6], [118.4, 6.6]]; // automaty biletowe przy ścianach hal na antresoli
for (const [s, t] of TICKETS) box(s - 0.35, s + 0.35, t - 0.5, t + 0.5, A, A + 1.9);
export const BINS = [[COLS[2], -10.9], [COLS[6], -10.9], [COLS[11], -10.9], [COLS[2], 11.4], [COLS[6], 11.4], [COLS[11], 11.4]];
for (const [s, t] of BINS) box(s - 0.25, s + 0.25, t - 0.25, t + 0.25, B, B + 0.95);

// ---------- osłony otworów na ulicy: szklane ściany tub i balustrady między biegami ----------
export const TUBE_WALLS = [
  [-55.1, -37.7, 11.1, 11.45], [-55.1, -37.7, 18.85, 19.2], [-38.1, -37.7, 11.1, 19.2], [-51.5, -37.7, 14.95, 16.05], [-49.9, -37.7, 17.15, 17.75], // północ
  [38.55, 38.8, 14.1, 24.5], [42.3, 42.6, 14.1, 24.5], [38.55, 42.6, 14.1, 14.45], [40.4, 42.4, 19.55, 19.75], [40.4, 40.7, 16.8, 19.7], // przy Marszałkowskiej
  [38.95, 39.2, -24.1, -13.7], [42.6, 42.8, -24.1, -13.7], [38.95, 42.8, -14.05, -13.7], [39.1, 41, -19.05, -18.85], [40.78, 41.02, -19, -15.9], // od strony Pałacu
];
for (const [a, b, c, d] of TUBE_WALLS) box(a, b, c, d, 0, 2.2);

// ---------- lampy ----------
const lamp = (s, t, y, m = 1) => { const [x, z] = P(s, t); lamps.push([x, y, z, m]); };
for (const s of COLS) for (const k of [-1, 1]) { lamp(s, k * 7.7, B + 3.6, 1.5); lamp(s + 3, k * 10.4, UNDER - 0.1, 0.7); lamp(s, k * 10.3, G, 0.8); lamp(s + 3, k * 10.3, G, 0.8); }
for (const t of [-18, -14, -10, -5, 0, 5, 10, 15, 19]) for (const s of [-6, -1.5]) lamp(s, t, G, 0.9);
for (const [s, t] of [[-12, 13.6], [-12, 18.4], [6, 18], [6, -14.5], [12, 15]]) lamp(s, t, G, 0.8);
for (const t of [-9, -3, 3, 9]) for (const s of [110, 115.5]) lamp(s, t, G, 0.9);
for (const t of [-5, 0, 5]) lamp(59, t, G, 0.8);
for (const [s, t] of [[14.5, -15], [17, -19], [19, 15], [22, 19], [94, -15.4], [98, -15.4], [94, 16.2], [98, 16.2]]) lamp(s, t, UNDER, 0.9);
for (const q of WELL_ROOMS) for (const [s, y0, , side] of q.heads) for (const t of [q.t[0] + 1, q.t[1] - 1]) lamp(s + side * 0.9, t, y0 + 1.6, 0.6);
for (const t of [-15.5, 16.8]) { for (const s of [101.5, 104, 106.5, 109, 111.5, 114, 116.5]) for (const d of [-2.2, 2.2]) lamp(s, t + d, B + ((s - 99.9) / 17.1) * 10.5 + 2.2, 0.85); lamp(120, t, -1.2, 0.9); }
for (const s of [121, 125, 129, 133]) lamp(s, 0.8, A + 0.6 + ((s - 118.9) / 14.5) * 6.2 + 2.6, 0.8);
for (const s of [-33, -29, -25]) for (const t of [9, 14, 18]) lamp(s, t, HT, 0.9);
for (const s of [-62, -56, -50, -44, -38]) lamp(s, 8, HT, 0.8);
lamp(-68.5, 15, HT, 0.8); lamp(-72, 23, -2.5, 0.8);
for (const s of [-24, -21, -18, -15.5]) for (const t of [12.8, 19.7]) lamp(s, t, A + ((-15 - s) / 9) * 3.6 + 2.3, 0.7);
for (const s of [-36, -39, -42, -45, -48]) for (const t of [12.4, 18.8]) lamp(s, t, H + ((-36 - s) / 14) * 7.2 + 2.3, 0.7);
for (const q of SHAFTS) for (let i = 1; i < 5; i++) lamp((q.a + q.b) / 2, q.k * (i % 2 ? q.near - 0.7 : q.far + 0.7), -i * FL + 1.9, 0.6);

export const station = { pieces, solids, lamps };
