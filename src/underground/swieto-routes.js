// Trasy podróżnych na stacji Świętokrzyska: po jednym zestawie na linię, w osiach swojego peronu (s, t). Te same przechodzi bot w scripts/swieto-test.mjs. Bez three.js.
// Peron jest wyspowy, tory leżą po bokach. Odległości od toru liczymy tak jak na Centrum: r = 3,38 to oś toru, 4,86 krawędź peronu.
import { M1, M2, Y, DESC, TUBES, FLAPS, M1P, M2P, M1RUNS, BANKS, M1COLS, M1COL_R, M2COLS, M2COL_R, M1BENCHES, M2BENCHES } from './swieto-plan.js';
import { TRAIN } from './metro-sim.js';

const H = Y.hall, all = [...M1RUNS, ...BANKS.flatMap((b) => b.runs)];
const doors = (keep) => Array.from({ length: TRAIN.cars * 4 }, (_, i) => (Math.floor(i / 4) - (TRAIN.cars - 1) / 2) * TRAIN.car + [-7.2, -2.4, 2.4, 7.2][i % 4]).filter(keep);
const gate = (key, axis, at, i, lo = -1e9, hi = 1e9) => { const L = FLAPS[key].filter((f) => f.axis === axis && Math.abs((axis === 's' ? f.s : f.t) - at) < 0.1 && (axis === 's' ? f.t : f.s) > lo && (axis === 's' ? f.t : f.s) < hi); return axis === 's' ? L[i].t : L[i].s; };
const a = (...p) => p, b = (s, t) => M1.ST(...M2.P(s, t)); // punkt hali M2 w osiach M1

function line({ name, frame, y, half, track, cols, colR, benches, spans, into, out }) {
  const K = track + TRAIN.track, T = (side, r) => side * (K - r), R = (t) => K - Math.abs(t), clear = (s, t) => cols.every(([u, v]) => Math.abs(s - u) > colR + 0.4 || Math.abs(t) + 0.3 < Math.abs(v) - colR) && cols.every(([u, v]) => Math.hypot(s - u, Math.abs(t) - Math.abs(v)) > colR + 0.4) && (Math.abs(t) > 1 || benches.every((u) => Math.abs(s - u) > 2));
  const spots = [-1, 1].map((k) => spans.flatMap(([s0, s1]) => Array.from({ length: Math.floor((s1 - s0) / 1.15) }, (_, i) => [s0 + 0.8 + i * 1.15, k * (half - 1.5 - ((i * 7) % 5) * 0.3)])).filter(([s, t]) => clear(s, t)));
  return { name, frame, B: y, hall: H, T, R, island: true, spots, doors: doors((s) => Math.abs(s) < 57), lanes: all.filter((r) => r.dir), n: 68, first: 32, fala: 7, reach: 85, seed: track * 1e4 | 0,
    // `side` = strona peronu; trasa kończy się przy miejscu czekania q.
    enter: (side) => into.map((e) => ({ side, y: e.y, p: e.p(side) })), last: (e, side, q) => [[e.p.at(-1)[0], T(side, 5.75)], [q[0], T(side, 5.75)], q].slice(Math.abs(e.p.at(-1)[1]) > half - 1.2 ? 1 : 0),
    exit: (side, d) => { const e = out.reduce((m, o) => (Math.abs(o.s - d) < Math.abs(m.s - d) ? o : m)), t = T(side, 5.7); return [[d, t], [e.s, t], ...e.p(side)]; }, exits: out };
}

const lift = (q, lane) => (u) => [q.top + q.dir * u, lane], [N, S] = DESC, dn = lift(N, 1.95), un = lift(N, 0.65), ds = lift(S, 1.95), us = lift(S, 0.65);
const n = (i) => gate('m1', 's', -53, i), s1 = (i) => gate('m1', 's', 60.3, i, -5.6, 0.6), east = b(-80, 30);
// Hala przy wyjściach 7 i 8 łączy się z przejściem pod Marszałkowską.
export const ROUTES1 = line({ name: 'M1', frame: M1, y: Y.m1, half: M1P.half, track: M1P.track, cols: M1COLS.map((s) => [s, 0]), colR: M1COL_R, benches: M1BENCHES, spans: [[-26, 27.5]],
  into: [
    { y: 0, p: () => [a(-55.8, -31.6), a(-55.8, -14), a(-55.8, -8.5), a(-55.4, n(4)), a(-51, n(4)), dn(-1.5), dn(1), dn(11.4), dn(14)] },
    { y: 0, p: () => [b(-66.8, 56.2), b(-66.8, 40), b(-66.8, 32), east, a(62.2, -8.5), a(62.2, s1(1)), a(58.6, s1(1)), ds(-1.5), ds(1), ds(11.4), ds(14)] },
    { y: Y.m1, p: (k) => [a(66.5, -1), a(62.5, -1), a(58, k * 4.6), a(45, k * 4.5), a(29, k * 4.6)] },
  ],
  out: [
    { s: -26.2, p: () => [a(-26.2, 0.65), un(13.5), un(11.4), un(-1.5), a(-51, n(5)), a(-55, n(5)), a(-56.6, -8.5), a(-56.6, -14), a(-56.6, -31.8)] },
    { s: 28.2, p: () => [a(28.2, 0.65), us(13.5), us(11.4), us(-1.5), a(58.6, s1(2)), a(62.8, s1(2)), a(62.8, -8.5), b(-80.6, 30), b(-80.6, 31.6), b(-95, 31.6), b(-111.2, 31.6)] },
  ] });

const [W, E] = TUBES, g = (at, i, lo, hi) => gate('m2', 't', at, i, lo, hi);
const ws = g(-6.3, 3, -76, -60), wn = g(5.9, 2, -76, -60), es = g(-3.7, 2, -9, 1), en = g(2.3, 2, -9, 1);
export const ROUTES2 = line({ name: 'M2', frame: M2, y: Y.m2, half: M2P.half, track: M2P.track, cols: M2COLS, colR: M2COL_R, benches: M2BENCHES, spans: [[-32, 0], [26, 46]],
  into: [
    { y: 0, p: () => [a(-57.15, -49.8), a(-57.15, -34), a(-57.15, -9.5), a(ws, -8.6), a(ws, -4.6), a(-62, -2.5), a(W.top - 1, -2.55), a(W.top + W.L + 2, -2.55), a(-32.4, -2)] },
    { y: 0, p: () => [a(-3.25, -36.4), a(-3.25, -10.5), a(-3.6, -9.6), a(es, -5.6), a(es, -2), a(0, -1.25), a(E.top + 0.8, -1.25), a(E.top + E.L + 1.6, -1.25), a(25.2, -1.25)] },
    { y: Y.m2, p: (k) => [a(-72, 0.5), a(-59, 0.5), a(-54, k * 5.2), a(-32.4, k * 5.2)] },
  ],
  out: [
    { s: -32.4, p: () => [a(-32.4, 0.05), a(W.top + W.L, 0.05), a(W.top - 1.5, 0.05), a(-61.5, 0.6), a(wn, 3.8), a(wn, 8), a(-77, 8.8), a(-79.4, 12), a(-79.4, 30.6), a(-95, 30.6), a(-111.2, 30.6)] },
    { s: 25.2, p: () => [a(25.2, 0.05), a(E.top + E.L, 0.05), a(E.top - 1.5, 0.05), a(en, 0.6), a(en, 4), a(-6, 12), a(0.5, 13.7), a(18.2, 13.7)] },
  ] });
