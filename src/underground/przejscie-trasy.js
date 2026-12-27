// Kto chodzi i kto stoi w przejściach pod Rondem Dmowskiego i pod Marszałkowską (przy muzeum). Same dane, bez three.js: rysuje przejscie-ludzie.js, drogę sprawdza scripts/przejscie-test.mjs.
import { EXITS, Y, MUZEUM } from './przejscie.js';

// Węzły na środku korytarzy: [x, z]; w wąskich miejscach przy słupach trzecia liczba to największe zejście w bok (domyślnie 1 m).
const RONDO = {
  nw: [364.2, 184.6], w1: [361.4, 191.5], w2: [361.4, 206], w3: [362.4, 221], w4: [361.6, 228.5], w5: [361.3, 236.5, 0.6], v1: [355.4, 192.5], v2: [355.3, 206], v3: [356.4, 221], v4: [359.6, 226.5, 0.7],
  sw: [362.4, 242.6], s1: [368, 249], s2: [375, 253.6], s3: [386, 253.8], s4: [400, 249.3], s5: [412, 244.6], se: [430.4, 237.4], e4: [431.4, 229.8, 0.6], e3: [426.6, 221, 0.7], e2: [425, 205.5], f3: [434.2, 218.5], f2: [432.4, 204.4], e1: [424.9, 200, 0.7], e0: [423.6, 188.2, 0.4], ne: [422.4, 183.6], n1: [400, 185.3], n2: [378, 186],
  srod: [350, 176.6], kosmos: [344.5, 174.4],
};
const RONDO_E = 'nw-w1 w1-w2 w2-w3 w3-w4 w4-w5 nw-v1 v1-v2 v2-v3 v3-v4 v4-w5 w5-sw sw-s1 s1-s2 s2-s3 s3-s4 s4-s5 s5-se se-e4 e4-e3 e3-e2 e4-f3 f3-f2 f2-e1 e2-e1 e1-e0 e0-ne ne-n1 n1-n2 n2-nw nw-srod srod-kosmos';
// Skąd wchodzi się na schody: [węzeł, punkt przed schodami]. Tramwajowe zejście „w stronę Pragi” ma podest i dwa krótkie biegi, więc je pomijamy.
const FOOT = { 'tram-marszalkowska-n': ['nw', [365.3, 180.6]], 'rotunda-zachod': ['ne', [418.2, 178.4, 0.4]], 'rotunda-wschod': ['ne', [424.4, 176.6]], 'jerozolimskie-wschod': ['se', [440.4, 236.4]], novotel: ['se', [437.6, 242.4]], 'tram-marszalkowska-s': ['s5', [415.2, 250.4]], 'marszalkowska-poludnie': ['s2', [373.4, 265.8, 0.5]], metropol: ['s2', [371.2, 263.2]], 'tram-jerozolimskie-w': ['sw', [358, 242.9]] };
const beyond = (lo, hi, d) => { const L = Math.hypot(hi[0] - lo[0], hi[1] - lo[1]); return [hi[0] + ((hi[0] - lo[0]) / L) * d, hi[1] + ((hi[1] - lo[1]) / L) * d]; };

const MUZ = { a: [272.4, -48.2], b: [290, -54.7], c: [306.6, -60.8, 0.8], m: [266.6, -45.2, 0.8] }, MUZ_E = 'a-b b-c a-m';
const STAIRS_M = [['c', [306.1, -66], [303.8, -74.9]], ['a', [267.3, -58.4], [263.9, -67.5]], ['c', [309.4, -56.4], [312.7, -47.7]], ['a', [275.1, -37], [278.3, -28.1]]]; // te same biegi co MUZEUM w landmarks/schody.js

function graph(nodes, edges, gates) {
  const N = { ...nodes }, near = {}, link = (a, b) => { (near[a] ??= []).push(b); (near[b] ??= []).push(a); }; for (const e of edges.split(' ')) link(...e.split('-'));
  const ends = gates.map((g, i) => { const names = g.pts.map((p, k) => `${i}:${k}`); names.forEach((q, k) => { N[q] = g.pts[k]; link(q, k ? names[k - 1] : g.from); }); return { to: names.at(-1), y: g.y, id: g.id }; });
  return { N, near, ends };
}
// Najkrótsza droga między węzłami; `r` losuje, którą stroną wyspy ktoś idzie.
export function route({ N, near }, from, to, r = () => 0.5) {
  const cost = { [from]: 0 }, back = {}, open = new Set([from]), done = new Set();
  while (open.size) {
    let q = null; for (const o of open) if (q === null || cost[o] < cost[q]) q = o; if (q === to) break; open.delete(q); done.add(q);
    for (const o of near[q]) { if (done.has(o)) continue; const c = cost[q] + Math.hypot(N[o][0] - N[q][0], N[o][1] - N[q][1]) * (0.85 + 0.3 * r()); if (!(c >= cost[o])) { cost[o] = c; back[o] = q; open.add(o); } }
  }
  const out = [to]; while (out[0] !== from) { const b = back[out[0]]; if (b === undefined) return null; out.unshift(b); } return out;
}
// Ta sama droga przesunięta w prawo od osi o `o` metrów (ruch prawostronny), węższa przy słupach i na schodach.
export function shifted(N, names, o) {
  const P = names.map((q) => N[q]);
  return P.map((p, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], unit = (q) => { const L = Math.hypot(...q); return L ? [q[0] / L, q[1] / L] : null; }, A = unit(u) ?? unit(v), B = unit(v) ?? A, m = unit([A[0] + B[0], A[1] + B[1]]) ?? B, k = Math.min(o, p[2] ?? 1) / Math.max(0.75, m[0] * B[0] + m[1] * B[1]);
    return [p[0] - m[1] * k, p[1] + m[0] * k];
  });
}

// Stojący: x, z, kąt w (x, z), ruch, opis wyglądu dla person(). `idle` = co robi między ruchami.
const at = (x, z, tx, tz, clip, opt = {}, more = {}) => ({ x, z, ang: Math.atan2(tz - z, tx - x), clip, opt, ...more });
export const PLACES = [
  {
    id: 'rondo', y: Y, c: [398, 215], reach: 105, n: 28, seed: 7, ...graph(RONDO, RONDO_E, [...EXITS.map((e) => ({ id: e.id, from: FOOT[e.id][0], y: e.h ?? 0, pts: [FOOT[e.id][1], e.lo, e.hi, beyond(e.lo, e.hi, 2.5)].map((p, i) => [p[0], p[1], p[2] ?? (i ? 0.8 : 0.7)]) }))]),
    stand: [
      at(388.2, 187.9, 388.2, 190, 'window', { woman: true, age: 0.35, with: ['tote'] }), at(389.3, 187.8, 389.4, 190, 'window', { woman: true, age: 0.3 }), at(396.8, 187.7, 396.8, 190, 'phone', { woman: false, age: 0.3, with: ['phone'] }), // przed witrynami korytarza północnego
      at(409.2, 182.2, 409.2, 180, 'window', { woman: false, age: 0.62 }), at(354.4, 199.2, 357, 199.6, 'phone', { woman: false, age: 0.22, with: ['phone'] }), at(424.5, 214.6, 427, 214.4, 'call', { woman: true, age: 0.4, with: ['phone'] }), // telefon pod ścianą
      at(364.6, 233, 362, 233.2, 'crossed', { woman: false, age: 0.55 }), at(436.75, 228.8, 438, 228.8, 'phone', { woman: true, age: 0.45, with: ['phone'] }), at(435.5, 229.5, 437, 228.9, 'wait', { woman: false, age: 0.35 }), // bankomat i następny w kolejce
      at(404.8, 250.2, 404.2, 252.2, 'window', { woman: true, age: 0.7 }), at(391.8, 249.5, 392.9, 249.7, 'talk', { woman: false, age: 0.3 }), at(393.1, 249.7, 392, 249.5, 'listen', { woman: true, age: 0.3 }),
      at(372.3, 256.6, 374.6, 255.4, 'ulotkaCzeka', { woman: true, age: 0.25, with: ['book'] }, { role: 'ulotki' }),
      at(353.9, 213.4, 356.4, 213.2, 'barista', { woman: true, age: 0.8 }, { role: 'sprzedawca' }), at(356.3, 212.6, 354.4, 213.3, 'talk', { woman: true, age: 0.5, with: ['tote'] }),
    ],
    stalls: [{ x: 354.75, z: 213.35, ang: -0.08 }], // kwiaty przy ścianie ramienia zachodniego
  },
  {
    id: 'muzeum', y: MUZEUM, c: [288, -52], reach: 60, n: 16, seed: 31, ...graph(MUZ, MUZ_E, [...STAIRS_M.map(([from, lo, hi], i) => ({ id: `muzeum ${i + 1}`, from, y: 0, pts: [lo, hi, beyond(lo, hi, 2.5)].map((p) => [...p, 0.7]) })), { id: 'metro', from: 'm', y: -7.2, pts: [[265.2, -44.2, 0.8], [260.5, -40.5, 0.8], [258.4, -38.9, 0.8]] }]),
    stand: [
      at(283.3, -54.5, 282.7, -56.2, 'window', { woman: true, age: 0.4, with: ['tote'] }), at(284.6, -54.9, 284, -56.6, 'listen', { woman: false, age: 0.42 }), at(296.4, -53.9, 295.6, -56, 'phone', { woman: true, age: 0.24, with: ['phone'] }),
      at(301.4, -61.2, 302.2, -58.8, 'crossed', { woman: false, age: 0.66 }), at(277.4, -47.3, 276.6, -49.6, 'ulotkaCzeka', { woman: false, age: 0.24, with: ['book'] }, { role: 'ulotki' }),
    ],
    stalls: [],
  },
];
