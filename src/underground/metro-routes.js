// Trasy podróżnych na stacji Centrum w osiach (s, t): te same przechodzi bot w scripts/metro-test.mjs. Bez three.js.
import { FLAPS, COLS, RUNS } from './metro-plan.js';
import { CENTRUM_FRAME } from './metro-frame.js';
import { TRAIN } from './metro-sim.js';

const lane = (axis, at, i, y = -10.8) => FLAPS.filter((f) => Math.abs(f.y - y) < 0.1 && f.axis === axis && Math.abs((axis === 's' ? f.s : f.t) - at) < 0.5)[i], nw = lane('t', -13, 3), ne = lane('s', 0.4, 3), pit = FLAPS.filter((f) => Math.abs(f.y + 4) < 0.1 && f.axis === 's'), tw = pit.filter((f) => f.t < 0)[3].t, te = pit.filter((f) => f.t > 0)[3].t; // środkowe przejścia bramek
const down = [[-54, 16.6], [-50, 16.6], [-36.5, 16.6], [-30, 17.4], [-22.6, 17.4], [-15, 17.4], [-11, 17]], up = [[-11, 19.2], [-15, 19.2], [-23, 19.2], [-31, 18.4], [-37, 18.3], [-50.5, 18.3], [-54, 17.6]];
const tube = (t, lane) => [[137, t], [130, t], [125, t], [120, lane], [116.6, lane], [99.4, lane], [96, lane]], back = (t, lane) => [[96, lane], [100.2, lane], [117.4, lane], [122, t], [130, t], [137, t]];
// side: −1 peron zachodni (Kabaty), 1 wschodni (Młociny); y = wysokość początku trasy.
export const IN = [
  { side: -1, y: -4, p: tube(tw, -13.9) }, { side: 1, y: -4, p: tube(te, 18.6) },
  { side: -1, y: 0, p: [...down, [-7, 11], [-7, 0], [nw.s, -10.5], [nw.s, -15.5], [2.6, -19.8], [14.2, -19.8], [16.6, -16], [16.5, -10.5]] },
  { side: 1, y: 0, p: [...down, [-3, ne.t], [3, ne.t], [7.5, 17.9], [18.8, 17.9], [22, 15], [23, 9.5]] },
];
export const OUT = [
  { side: -1, y: -14.5, p: back(tw, -15.5) }, { side: 1, y: -14.5, p: back(te, 15.1) },
  { side: -1, y: -14.5, p: [[16, -13], [13.5, -17], [12.4, -17], [4.4, -17], [nw.s, -15.5], [nw.s, -10.5], [-7, 0], [-7, 11], ...up] },
  { side: 1, y: -14.5, p: [[22, 15], [21, 20.6], [17.4, 20.6], [9.6, 20.6], [6, 19], [3, ne.t], [-3, ne.t], ...up] },
];
// Na obu peronach stoi tu grupka rozmówców (peron-c i metro-peron w rozmowy.json): [s, |t|].
const TALK = [40, 8.3];
// Miejsca czekania między słupami i drzwi stojącego składu.
export const SPOTS = [-1, 1].map((k) => Array.from({ length: 30 }, (_, i) => [24 + i * 2.35, k * (6.2 + ((i * 7) % 5) * 0.42)]).filter(([s, t]) => Math.hypot(s - TALK[0], Math.abs(t) - TALK[1]) > 2));
// Kto przechodzi wzdłuż peronu obok grupki, omija ją od strony torów.
export const past = (from, to) => { const u = (TALK[0] - from) / (to[0] - from), side = Math.sign(to[1]); return u > 0 && u < 1 ? [[TALK[0] - 1.6 * Math.sign(to[0] - from), side * 6], [TALK[0] + 1.6 * Math.sign(to[0] - from), side * 6], to] : [to]; };
export const DOORS = Array.from({ length: TRAIN.cars * 4 }, (_, i) => TRAIN.stop + (Math.floor(i / 4) - (TRAIN.cars - 1) / 2) * TRAIN.car + [-7.2, -2.4, 2.4, 7.2][i % 4]).filter((s) => s > 8 && s < COLS.at(-1));

// Opis stacji dla Passengers (metro-people.js). R(t) = odległość od osi międzytorza w głąb peronu, T(strona, r) odwrotnie; B = poziom peronu.
export const ROUTES = {
  name: 'Centrum', frame: CENTRUM_FRAME, B: -14.5, T: (side, r) => side * r, R: Math.abs, spots: SPOTS, doors: DOORS, lanes: RUNS.filter((r) => r.dir), n: 46, first: 24,
  enter: (side) => IN.filter((e) => e.side === side), last: (e, side, q) => past(e.p.at(-1)[0], q),
  exit: (side, d) => { const o = OUT.filter((e) => e.side === side)[d > 58 ? 0 : 1]; return [[d, side * 5.7], ...past(d, [o.p[0][0], side * 7.4]).slice(0, -1), ...(Math.abs(d - 40) < 2 ? [] : [[d, side * 7.4]]), ...o.p]; },
};
