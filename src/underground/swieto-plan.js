// Stacja Świętokrzyska jako dane: wspólna antresola (−7,0), zejścia z ulicy, bramki, windy, lokale i lampy. Bez three.js, działa w testach.
// Położenie pomieszczeń, zejść, wind i kasowników: OpenStreetMap (docs/dane/osm-swietokrzyska.json); wysokości i wyposażenie przyjęte (docs/referencje-metro-swietokrzyska.md).
//
// Dwie osie: M1 (s na południe, t na wschód) dla przejścia pod Marszałkowską i M2 (s na wschód, t na północ) dla hali pod Świętokrzyską.
// Peron dopisuje się tu osobno: posadzki i biegi przez `flat` i `run`, a otwór w posadzce antresoli powstaje sam, bo bieg wycina płaską podłogę.
import { lineFrame } from './metro-frame.js';

export const M1 = lineFrame(98.6, -453.9, 70), M2 = lineFrame(207.3, -390.3, -18.4);
export const Y = { street: 0, hall: -7, m1: -12, link: -17, m2: -19 };
export const NAME = 'Metro Świętokrzyska', TOP = Y.hall + 3; // sufit antresoli
const pieces = [], solids = [], lamps = [], H = Y.hall;
const flat = (F, id, box, more = {}) => { const p = { id: `swieto ${id}`, ring: F.rect(...box), y: H, top: TOP, name: NAME, look: null, F, ...more }; pieces.push(p); return p; };
const block = (F, box, y0, y1, more = {}) => { const s = { id: 'swieto', rings: [F.rect(...box)], y0, y1, ...more }; solids.push(s); return s; };
const lamp = (F, s, t, y, m = 1) => { const [x, z] = F.P(s, t); lamps.push([x, y, z, m]); };

// ---------- antresola: strona M2 ----------
flat(M2, 'hala zachodnia', [-92.6, -54.6, -14.6, 11.1]); flat(M2, 'hala środkowa', [-54.8, -16.7, -10.9, 11.4]); flat(M2, 'hala wschodnia', [-16.9, 4.1, -10.6, 12.2]);
flat(M2, 'hala przy wyjściu 3', [3.9, 17, -6.9, 9.4]); flat(M2, 'hala końcowa', [16.8, 47.9, -6.9, 5.3]); flat(M2, 'zatoka przy wyjściu 2', [-10.3, 1.9, 12, 15.3]);
flat(M2, 'hala południowa', [-92.5, -79.8, -22.3, -14.4]); flat(M2, 'korytarz 1', [-21.7, -16.8, 11.2, 25.6]); flat(M2, 'korytarz 5', [-59.7, -54.6, -36, -10.7]); flat(M2, 'korytarz 6', [-97.6, -92.4, -19.7, -14.7]);
flat(M2, 'dojście do windy', [-0.3, 2.3, -16.6, -10.4]); flat(M2, 'łącznik antresoli', [-86.3, -75.9, 10.9, 26.9]);
// ---------- antresola: strona M1 ----------
flat(M2, 'skrzyżowanie', [-93, -64.4, 26.7, 34.4]); flat(M2, 'korytarz 7', [-96.6, -92.8, 28.4, 33.8]); flat(M2, 'korytarz 8', [-69.2, -64.4, 34.2, 41.8]);
flat(M1, 'pasaż', [-58.2, 62, -11.4, -5.5]); flat(M1, 'korytarz 9', [-58.2, -53.4, -15.1, -11.2]); flat(M1, 'hala północna', [-58.2, -52.9, -5.7, 11.9]);
flat(M1, 'bramki M1 północ', [-53.1, -41.2, -5.7, 6.1]); flat(M1, 'bramki M1 południe', [43, 60.5, -5.7, 10.2]);

// ---------- zejścia z ulicy ----------
// lo = dół, hi = góra; `open` = długość odcinka pod gołym niebem (albo pod zadaszeniem z landmarks/metro-centrum.js), licząc od góry; land = liczba spoczników.
export const RUNS = [], ENTRANCES = [];
const LAND = 1.8;
function entrance(nr, F, lo, hi, w, { n = 42, land = 0, open }) {
  const L = Math.hypot(hi[0] - lo[0], hi[1] - lo[1]), us = (hi[0] - lo[0]) / L, ut = (hi[1] - lo[1]) / L, a = [us, ut], d = (L - land * LAND) / n, rise = -H / n, per = n / (land + 1), h = w / 2;
  const at = (u) => [lo[0] + us * u, lo[1] + ut * u], box = (u0, u1) => { const p = at(u0), q = at(u1); return us ? [Math.min(p[0], q[0]), Math.max(p[0], q[0]), lo[1] - h, lo[1] + h] : [lo[0] - h, lo[0] + h, Math.min(p[1], q[1]), Math.max(p[1], q[1])]; };
  const e = { nr, F, lo, hi, w, L, dir: a, n, d, rise, runs: [], open }; ENTRANCES.push(e); let u = 0, y = H, k = 0;
  const flight = (count, sky, tag) => {
    const u1 = u + count * d, y1 = y + count * rise, A = F.P(...at(u)), B = F.P(...at(u1)), r = { id: `${nr} ${tag}`, a: A, b: B, L: count * d, y0: y, y1, w, n: count, sky }; RUNS.push(r); e.runs.push(r);
    flat(F, `wejście ${nr} ${tag}`, box(u, u1), { y, top: undefined, w, ramp: { lo: A, hi: B, y1, n: count }, ...(sky ? { sky: true } : { clear: 2.6 }) }); u = u1; y = y1;
  };
  for (let i = 0; i <= land; i++) {
    const count = i === land ? n - k : Math.round(per * (i + 1)) - k; let cover = Math.max(0, Math.min(count, Math.round((L - open - u) / d))); if (cover < 4) cover = 0; if (count - cover < 4) cover = count; k += count; // granica zadaszenia wypada na krawędzi stopnia
    if (cover) flight(cover, false, `bieg ${i + 1}`); if (count - cover) flight(count - cover, true, `bieg ${i + 1} góra`);
    if (i < land) { const sky = L - u - LAND / 2 < open; flat(F, `wejście ${nr} spocznik ${i + 1}`, box(u, u + LAND), sky ? { y, top: undefined, sky: true } : { y, top: y + 2.6 }); u += LAND; }
  }
}
entrance(1, M2, [-19.3, 25.5], [-19.3, 42.4], 4.9, { land: 1, open: 9.1 });
entrance(2, M2, [1.8, 13.75], [16.7, 13.75], 3.1, { land: 1, open: 9.3 });
entrance(3, M2, [4, -9.3], [22.6, -9.3], 2.6, { land: 1, open: 10.6 });
entrance(4, M2, [-3.25, -10.5], [-3.25, -34.9], 5.2, { land: 4, open: 19 });
entrance(5, M2, [-57.15, -35.9], [-57.15, -48.4], 5.1, { open: 9.5 });
entrance(6, M2, [-97.5, -17.2], [-110.6, -17.2], 5, { open: 9.4 });
entrance(7, M2, [-96.5, 31.1], [-109.5, 31.1], 5.1, { n: 44, open: 8.5 });
entrance(8, M2, [-66.8, 41.7], [-66.8, 54.8], 4.8, { open: 9 });
entrance(9, M1, [-55.8, -15], [-55.8, -30.2], 4.8, { land: 1, open: 9.5 });

// ---------- bramki ----------
// Rząd `lanes` bramek od from do to; przechodzi się wzdłuż osi `axis`. Resztę rzędu zamyka szkło.
export const GATE = { pitch: 1.06, body: 0.25, half: 0.75, h: 1.02 };
export const GATES = [
  { F: M2, id: 'M2 zachód, południe', axis: 't', at: -6.3, from: -75.7, to: -60.4, lanes: 7 }, { F: M2, id: 'M2 zachód, północ', axis: 't', at: 5.9, from: -75.7, to: -60.4, lanes: 5 },
  { F: M2, id: 'M2 wschód, południe', axis: 't', at: -3.7, from: -8.3, to: 0.1, lanes: 5 }, { F: M2, id: 'M2 wschód, północ', axis: 't', at: 2.3, from: -8.3, to: 0.1, lanes: 5 },
  { F: M1, id: 'M1 północ', axis: 's', at: -53, from: -5.6, to: 6.1, lanes: 7 }, { F: M1, id: 'M1 północ, pasaż', axis: 't', at: -5.6, from: -53, to: -41.2, lanes: 4 },
  { F: M1, id: 'M1 południe', axis: 's', at: 60.3, from: -5.6, to: 0.6, lanes: 4 }, { F: M1, id: 'M1 południe, wschód', axis: 's', at: 60.3, from: 3.3, to: 10.2, lanes: 5 },
];
// Szklane ścianki bez bramek: [rama, a, b] w osiach (s, t).
export const GLASS = [
  [M2, [-75.7, -6.3], [-75.7, 5.9]], [M2, [-60.4, -6.3], [-60.4, 5.9]], [M2, [-60.4, -4.6], [-47.4, -4.6]], [M2, [-60.4, 3.4], [-47.4, 3.4]], [M2, [-47.4, -4.6], [-46.6, -0.6]], [M2, [-46.6, -0.6], [-47.4, 3.4]],
  [M2, [-8.3, -3.7], [-8.3, 2.3]], [M2, [0.1, -3.7], [0.1, 2.3]], [M2, [0.1, -3.7], [7.5, -3.7]], [M2, [0.1, 2.3], [7.5, 2.3]], [M2, [7.5, -3.7], [8.4, -0.7]], [M2, [8.4, -0.7], [7.5, 2.3]], [M1, [43, -5.6], [60.3, -5.6]],
];
export const FLAPS = { m1: [], m2: [] };
for (const [F, a, b] of GLASS) solids.push({ id: 'swieto szkło', line: true, rings: [[F.P(...a), F.P(...b)]], y0: H, y1: H + 2.4 });
for (const g of GATES) {
  const wide = GATE.pitch, used = g.lanes * wide + GATE.body, start = g.from + (g.to - g.from - used) / 2 + GATE.body / 2; g.y = H; g.bodies = []; g.glass = [];
  const put = (l0, l1, h, y1) => block(g.F, g.axis === 's' ? [g.at - h, g.at + h, l0, l1] : [l0, l1, g.at - h, g.at + h], H, H + y1);
  for (let i = 0; i <= g.lanes; i++) { const c = start + i * wide; g.bodies.push(c); put(c - GATE.body / 2, c + GATE.body / 2, GATE.half, GATE.h); }
  for (let i = 0; i < g.lanes; i++) { const c = start + (i + 0.5) * wide, st = g.axis === 's' ? [g.at, c] : [c, g.at], [x, z] = g.F.P(...st); FLAPS[g.F === M1 ? 'm1' : 'm2'].push({ solid: put(c - wide / 2 + GATE.body / 2, c + wide / 2 - GATE.body / 2, 0.08, 1.1), x, z, y: H, s: st[0], t: st[1], axis: g.axis, w: wide - GATE.body, open: 0 }); }
  for (const [a, b] of [[g.from, start - GATE.body / 2], [start + g.lanes * wide + GATE.body / 2, g.to]]) if (b - a > 0.02) { put(a, b, 0.06, 2.4); if (b - a > 0.15) g.glass.push([a, b]); }
}

// ---------- windy z ulicy ----------
// Drzwi na końcach osi s swojej ramy. Szyb jest otworem w ziemi: jego dno leży pod najniższym przystankiem, żeby kabina go nie wycinała.
export const LIFTS = {
  m1: [
    { id: 'przy wyjściu 4', s: [17.4, 20.3], t: [208.4, 210.4], stops: [{ y: H, door: 's0' }, { y: 0, door: 's0' }] },
    { id: 'M1', s: [56.8, 59.9], t: [0.8, 3.1], stops: [{ y: H, door: 's1' }, { y: 0, door: 's1' }] },
  ],
  m2: [{ id: 'przy wyjściu 2', s: [-13.2, -10.2], t: [13.2, 15.4], stops: [{ y: H, door: 's1' }, { y: 0, door: 's1' }] }],
};
{ // winda przy wyjściu 4 stoi w osiach hali, a drzwi ma od północy: w osiach M1 to koniec s0
  const l = LIFTS.m1[0], [s, t] = M1.ST(...M2.P(0.83, -17.57)); l.s = [s - 1.5, s + 1.5]; l.t = [t - 1.1, t + 1.1];
}
for (const [F, list] of [[M1, LIFTS.m1], [M2, LIFTS.m2]]) for (const l of list) {
  const [s0, s1] = l.s, [t0, t1] = l.t, lo = l.stops[0].y, hi = l.stops.at(-1).y + 2.7, th = 0.12, m = (t0 + t1) / 2, w = 0.6; l.F = F; l.mid = [(s0 + s1) / 2, m];
  l.floor = flat(F, `winda ${l.id}`, [s0 - 0.1, s1 + 0.1, t0 + th, t1 - th], { y: lo, top: undefined, lift: true });
  flat(F, `szyb windy ${l.id}`, [s0, s1, t0, t1], { y: lo - 0.6, top: undefined, sky: true, walls: false, shaft: true });
  block(F, [s0, s1, t0, t0 + th], lo - 0.6, hi); block(F, [s0, s1, t1 - th, t1], lo - 0.6, hi);
  for (const [side, s] of [['s0', s0 - 0.02], ['s1', s1 - 0.1]]) {
    let y = lo - 0.6;
    for (const q of l.stops.filter((v) => v.door === side)) {
      if (q.y > y) block(F, [s, s + 0.12, t0, t1], y, q.y);
      block(F, [s, s + 0.12, t0, m - w], q.y, q.y + 2.7); block(F, [s, s + 0.12, m + w, t1], q.y, q.y + 2.7); block(F, [s, s + 0.12, m - w, m + w], q.y + 2.2, q.y + 2.7);
      q.solid = block(F, [s, s + 0.12, m - w, m + w], q.y, q.y + 2.2); q.s = s + 0.06; y = q.y + 2.7;
    }
    if (y < hi) block(F, [s, s + 0.12, t0, t1], y, hi);
  }
}

// ---------- słupy kielichowe i trzony ----------
export const COL_R = 0.42;
export const COLS = [...[-50, -42, -34, -26, -12.5].flatMap((s) => [[s, -8.4], [s, 8.4]]), [-38, -3], [-38, 3], [-30, -3], [-30, 3], [-14, 0], [-88, -4], [-80.5, -9.5], [-86.5, -10.5], [-66, -10.5], [13, 6], [13, -4.6], [26, -4.6], [26, 3], [36, -4.6], [36, 3], [-72, 30.6], [-88.6, 30.6]];
for (const [s, t] of COLS) { const [x, z] = M2.P(s, t); solids.push({ id: 'swieto słup', rings: [Array.from({ length: 12 }, (_, k) => [x + Math.cos(k * 0.5236) * COL_R, z + Math.sin(k * 0.5236) * COL_R])], y0: H, y1: TOP }); }
export const CORES = [[M2, -25.3, -20, -1.6, 1]]; // szyb windy do peronu M2, na razie zamknięty
for (const [F, ...b] of CORES) block(F, b, H, TOP);

// ---------- lokale ----------
// [rama, oś ściany, położenie ściany, od, do, strona wnętrza, nazwa, numer szyldu]; miejsca i branże z OSM, nazwy zmyślone.
export const SHOPS = [
  [M1, 's', -5.5, 24, 34, -1, 'Pamiątki', 0], [M1, 's', -5.5, 36.5, 42.5, -1, 'Fotografia', 1], [M1, 's', -5.5, 10, 20, -1, 'Bank', 3], [M1, 's', -5.5, -18, -10, -1, 'Piekarnia', 2], [M1, 's', -5.5, -27.5, -21, -1, 'Papiernia', 0],
  [M2, 's', 11.1, -74, -60.5, -1, 'Szewc', 5], [M2, 's', 5.3, 18, 27, -1, 'Prasa', 2], [M2, 's', 5.3, 29, 38, -1, 'Kwiaty', 4], [M2, 's', -6.9, 27, 36, 1, 'Optyk', 6], [M2, 's', -6.9, 38, 46.5, 1, 'Odzież', 7],
];
export const TICKETS = [[M2, -73, -14.25, 1], [M2, -71.4, -14.25, 1], [M2, 20.2, 5, -1], [M2, -92.3, 30.5, 0], [M2, -50.5, -10.55, 1]].filter((q) => q[3]); // automaty biletowe przy ścianach: [rama, s, t, strona]
for (const [F, s, t] of TICKETS) block(F, [s - 0.5, s + 0.5, t - 0.35, t + 0.35], H, H + 1.9);
export const BENCHES = [[M2, -34, 10.8, -1], [M2, -42, -10.3, 1], [M2, -30, -10.3, 1], [M1, 0, -11, 1], [M1, -30, -11, 1]];
for (const [F, s, t] of BENCHES) block(F, [s - 1, s + 1, t - 0.3, t + 0.3], H, H + 0.45);

// ---------- lampy ----------
// Oczka w suficie: te same punkty rysuje swieto-build.js.
export const SPOTS = [];
const spots = (F, s0, s1, ds, ts, m = 0.8) => { const n = Math.max(1, Math.round((s1 - s0) / ds)); for (let i = 0; i < n; i++) for (const t of ts) { const s = s0 + ((s1 - s0) * (i + 0.5)) / n; SPOTS.push([F, s, t]); lamp(F, s, t, TOP - 0.1, m); } };
spots(M2, -92.5, -54.7, 4.2, [-12.4, -8.2, -2, 2.6, 8.6]); spots(M2, -54.7, 4, 4.2, [-8, -5.6, 0, 5.6, 9.4]); spots(M2, 4, 17, 4.2, [-5, 0, 6.6]); spots(M2, 17, 47.9, 4.2, [-5, 0, 4]); spots(M2, -10, 1.8, 4, [13.7]);
spots(M2, -92.4, -80, 4.2, [-16.6, -20.4]); spots(M2, -97.4, -92.6, 4, [-17.2]); spots(M2, -86, -76, 3.4, [13.5, 17.5, 21.5, 25]); spots(M2, -96.4, -64.6, 4, [28.6, 32.6]);
spots(M1, -58, 60, 4, [-10, -7]); spots(M1, -57.6, -53.6, 4, [-13.4, -3, 1.5, 6, 10]); spots(M1, -52.8, -41.4, 4, [-3.4, 0.2, 3.8]); spots(M1, 43.2, 60, 4, [-3.4, 0.4, 5, 8.6]);
for (const t of [13.4, 17.4, 21.4, 24.6]) { SPOTS.push([M2, -19.3, t]); lamp(M2, -19.3, t, TOP - 0.1, 0.9); } for (const t of [-13, -17.4, -21.8, -26.2, -30.6, -34.6]) { SPOTS.push([M2, -57.15, t]); lamp(M2, -57.15, t, TOP - 0.1, 0.9); } for (const t of [36, 40]) { SPOTS.push([M2, -66.8, t]); lamp(M2, -66.8, t, TOP - 0.1, 0.9); } SPOTS.push([M2, 1, -14]); lamp(M2, 1, -14, TOP - 0.1, 0.8);
// Oprawy na ścianach zejść, po obu stronach.
export const WALL_LIGHTS = [];
for (const e of ENTRANCES) for (let u = 1.2; u < e.L; u += 2.4) for (const k of [-1, 1]) {
  const v = k * (e.w / 2 - 0.12), s = e.lo[0] + e.dir[0] * u + e.dir[1] * v, t = e.lo[1] + e.dir[1] * u + e.dir[0] * v, p = pieces.find((q) => q.id.startsWith(`swieto wejście ${e.nr} `) && within(q, e.F.P(e.lo[0] + e.dir[0] * u, e.lo[1] + e.dir[1] * u)));
  const y = (p?.ramp ? along(p, e.F.P(s, t)) : p?.y ?? H) + 2.25; if (y > -0.5) continue; WALL_LIGHTS.push([e, s, t, y, k]); lamp(e.F, s, t, y, 0.5);
}
function within(p, [x, z]) { let c = false; const r = p.ring; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; }
function along(p, [x, z]) { const { lo, hi, y1 } = p.ramp, dx = hi[0] - lo[0], dz = hi[1] - lo[1]; return p.y + ((y1 - p.y) * ((x - lo[0]) * dx + (z - lo[1]) * dz)) / (dx * dx + dz * dz); }

export const swieto = { pieces, solids, lamps };
// Układy dla MetroSim: po jednym na linię. Tory dojdą razem z peronami.
const TYPES = { types: ['varsovia'], share: [1], deep: -9, low: -11 };
export const LINE1 = { name: `${NAME} M1`, frame: M1, tracks: [], stop: 0, flaps: FLAPS.m1, lifts: LIFTS.m1, ...TYPES };
export const LINE2 = { name: `${NAME} M2`, frame: M2, tracks: [], stop: 0, flaps: FLAPS.m2, lifts: LIFTS.m2, ...TYPES };
