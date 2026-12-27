// Stacja Świętokrzyska jako dane: wspólna antresola (−7,0), zejścia z ulicy, bramki, windy, lokale i lampy. Bez three.js, działa w testach.
// Położenie pomieszczeń, zejść, wind i kasowników: OpenStreetMap (docs/dane/osm-swietokrzyska.json); wysokości i wyposażenie przyjęte (docs/referencje-metro-swietokrzyska.md).
//
// Dwie osie: M1 (s na południe, t na wschód) dla przejścia pod Marszałkowską i M2 (s na wschód, t na północ) dla hali pod Świętokrzyską.
// Peron dopisuje się tu osobno: posadzki i biegi przez `flat` i `run`, a otwór w posadzce antresoli powstaje sam, bo bieg wycina płaską podłogę.
import { lineFrame } from './metro-frame.js';
import { CENTRUM } from './metro-sim.js';

export const M1 = lineFrame(98.6, -453.9, 70), M2 = lineFrame(207.3, -390.3, -18.4);
export const Y = { street: 0, hall: -7, m1: -12, link: -17, m2: -19 };
export const NAME = 'Metro Świętokrzyska', TOP = Y.hall + 3; // sufit antresoli
const pieces = [], solids = [], lamps = [], H = Y.hall;
const flat = (F, id, box, more = {}) => { const p = { id: `swieto ${id}`, ring: F.rect(...box), st: box, y: H, top: TOP, name: NAME, look: null, F, ...more }; pieces.push(p); return p; };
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
flat(M1, 'bramki M1 północ', [-53.1, -41.2, -5.7, 6.1]); flat(M1, 'bramki M1 południe', [43, 60.8, -5.7, 10.2]);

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

// ---------- peron M1 (−12) ----------
// Peron wyspowy 120 × 11,6 m. Przy obu końcach tunel schodów: stałe po stronie zachodniej, dwoje ruchomych po wschodniej. Kawałki peronu omijają tunel, bo pod biegami jest pełna ściana.
export const M1P = { end: 60.15, half: 5.8, top: Y.m1 + 4, rail: Y.m1 - 1.1, bed: Y.m1 - 1.4, track: 7.28, wall: 9.3, box: [-3.1, 3] };
// top = górna krawędź schodów (s), dir = w którą stronę schodzą; run = długość tunelu; esc = początek i koniec biegu ruchomego liczony od góry.
export const DESC = [{ id: 'północ', top: -41.2, dir: 1 }, { id: 'południe', top: 43, dir: -1 }].map((q) => ({ ...q, run: 12, esc: [1.8, 10.5], stair: { t: -1.5, w: 2.7, n: 30 }, lanes: [[0.65, 1], [1.95, -1]] }));
export const M1RUNS = [], LINKRUNS = [];
{
  const { end, half, top, box } = M1P, y = Y.m1, D = { y, top, name: NAME, m1: true }, [N, S] = DESC.map((q) => q.top + q.dir * q.run);
  flat(M1, 'peron M1 północ', [-end, DESC[0].top, -half, half], D); flat(M1, 'peron M1 środek', [N, S, -half, half], D); flat(M1, 'peron M1 południe', [DESC[1].top, end, -half, half], D);
  for (const q of DESC) {
    const at = (u) => q.top + q.dir * u, span = (a, b) => [Math.min(at(a), at(b)), Math.max(at(a), at(b))], [e0, e1] = q.esc;
    flat(M1, `peron M1 ${q.id}, bok zachodni`, [...span(0, q.run), -half, box[0]], D); flat(M1, `peron M1 ${q.id}, bok wschodni`, [...span(0, q.run), box[1], half], D);
    const flight = (id, u0, u1, t, w, more) => { // u0 = góra, u1 = dół
      const a = M1.P(at(u1), t), b = M1.P(at(u0), t), L = Math.abs(u1 - u0), { n, dir } = more, r = { id: `M1 ${q.id} ${id}`, a, b, L, y0: y, y1: H, w, n, dir, lo: [at(u1), t], hi: [at(u0), t] }; M1RUNS.push(r);
      const ramp = { lo: a, hi: b, y1: H }; if (n) ramp.n = n; if (dir) ramp.carry = [((b[0] - a[0]) / L) * 0.55 * dir, ((b[1] - a[1]) / L) * 0.55 * dir];
      flat(M1, `M1 ${q.id} ${id}`, [...span(u0, u1), t - w / 2, t + w / 2], { y, top: undefined, clear: 2.6, ramp, walls: false, m1: true });
    };
    flight('schody', 0, q.run, q.stair.t, q.stair.w, { n: q.stair.n }); q.lanes.forEach(([t, dir], i) => flight(`ruchome ${i + 1}`, e0, e1, t, 1, { dir }));
    flat(M1, `M1 ${q.id} przed ruchomymi, góra`, [...span(0, e0), -0.15, 2.45], { y: H, top: TOP - 0.4, walls: false, m1: true }); flat(M1, `M1 ${q.id} przed ruchomymi, dół`, [...span(e1, q.run), -0.15, 2.45], { ...D, walls: false });
    // Ściany tunelu na całą wysokość, między biegami balustrady metr nad stopniami.
    block(M1, [...span(0, q.run), box[0], box[0] + 0.25], y - 0.3, TOP); block(M1, [...span(0, q.run), box[1] - 0.25, box[1]], y - 0.3, TOP);
    q.gaps = [[-0.15, 0.15], [1.15, 1.45], [2.45, 2.75]]; const [ax, az] = M1.P(at(e1), 0), [bx, bz] = M1.P(at(e0), 0), L2 = (bx - ax) ** 2 + (bz - az) ** 2, ramp = (x, z) => y + 1 + (H - y) * Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L2));
    const down = (x, z) => Math.abs(M1.ST(x, z)[0] - q.top); // metry od góry tunelu
    block(M1, [...span(0, q.run), ...q.gaps[0]], y - 0.2, H + 1, { ramp: (x, z) => Math.max(ramp(x, z), H + 1 - ((H - y) * Math.min(q.run, down(x, z))) / q.run) }); // między stałymi a ruchomymi: metr nad wyższym biegiem
    for (const [a, b] of q.gaps.slice(1)) block(M1, [...span(e0, e1), a, b], y - 0.2, H + 1, { ramp });
    for (const [a, b] of [q.gaps[2]]) { block(M1, [...span(0, e0), a, b], y, H + 1); block(M1, [...span(e1, q.run), a, b], y, y + 1); }
    for (const u of [1.4, 4.4, 7.4, 10.4]) lamp(M1, at(u), -0.3, H + 2.4 - (Math.max(0, u - 1) * 5) / 13, 0.9);
  }
}
// Grube okrągłe słupy w jednym rzędzie; rozstaw przyjęty (6 m).
export const M1COLS = [-55, -48.5, ...Array.from({ length: 9 }, (_, i) => -23.1 + i * 6), 49.5], M1COL_R = 0.9;
for (const s of M1COLS) { const [x, z] = M1.P(s, 0); solids.push({ id: 'swieto słup', rings: [Array.from({ length: 14 }, (_, k) => [x + Math.cos(k * 0.4488) * M1COL_R, z + Math.sin(k * 0.4488) * M1COL_R])], y0: Y.m1, y1: M1P.top }); }
export const M1BENCHES = [-20.1, -8.1, 3.9, 15.9]; // ławki w osi peronu między słupami
for (const s of M1BENCHES) block(M1, [s - 1, s + 1, -0.35, 0.35], Y.m1, Y.m1 + 0.45);
for (const s of M1COLS) for (const k of [-1, 1]) lamp(M1, s, k * 1.5, M1P.top - 1.3, 0.9); for (let s = -58; s < 60; s += 4) for (const k of [-1, 1]) lamp(M1, s, k * 6, M1P.top - 1.4, 0.75);

// ---------- schody ruchome obok siebie (peron M2, łącznik) ----------
// Bieg schodzi od s = top w stronę rosnącego s; lanes = [t, kierunek jazdy: 1 w górę, −1 w dół], gaps = balustrady między nimi.
// under = sufit pomieszczenia pod górną częścią tunelu: od niego w dół zaczyna się osobny kawałek, więc pod schodami da się przejść.
export const BANKS = [];
const TAN = 1 / Math.sqrt(3); // schody ruchome mają 30°
function bank(F, id, { top, y1, y0, lanes, gaps, clear, under, more }) {
  const L = (y1 - y0) / TAN, cut = under === undefined ? 0 : (y1 - under) / TAN, parts = cut ? [[0, cut], [cut, L]] : [[0, L]], yAt = (u) => y1 - u * TAN, runs = [];
  const b = { F, id, top, y1, y0, L, cut, lanes, gaps, clear, runs, t: [gaps[0][0], gaps.at(-1)[1]], yAt }; BANKS.push(b);
  lanes.forEach(([t, dir], i) => {
    const A = F.P(top + L, t), B = F.P(top, t), v = [((B[0] - A[0]) / L) * 0.55 * dir, ((B[1] - A[1]) / L) * 0.55 * dir]; runs.push({ id: `${id} ruchome ${i + 1}`, a: A, b: B, L, y0, y1, w: 1, dir, lo: [top + L, t], hi: [top, t] });
    parts.forEach(([p, q], k) => flat(F, `${id} ruchome ${i + 1}${k ? ' dół' : ''}`, [top + p, top + q, t - 0.5, t + 0.5], { y: yAt(q), top: undefined, clear: k ? 3.6 : clear, walls: false, ...more, ramp: { lo: F.P(top + q, t), hi: F.P(top + p, t), y1: yAt(p), carry: v } }));
  });
  const ramp = (x, z) => yAt(Math.max(0, Math.min(L, F.ST(x, z)[0] - top))) + 1;
  for (const [a, c] of gaps) parts.forEach(([p, q], k) => block(F, [top + p, top + q, a, c], (k || !cut ? y0 : under) - 0.2, yAt(p) + 1, { ramp }));
  return b;
}
export const HOLES = []; // otwory w posadzce antresoli nad schodami do M2: [s0, s1, t0, t1] w osiach M2

// ---------- peron M2 (−19) ----------
// Peron wyspowy 121 × 12 m, nad nim 34 słupy kielichowe w dwóch rzędach. Z obu hal schodzą po cztery biegi ruchome w okrągłym tunelu.
export const M2P = { end: 60.45, half: 6, top: Y.m2 + 4, rail: Y.m2 - 1.1, bed: Y.m2 - 1.4, track: 7.48, wall: 9.5, door: [-3.4, 4.4] };
flat(M2, 'peron M2', [-M2P.end, M2P.end, -M2P.half, M2P.half], { y: Y.m2, top: M2P.top, own: true });
// shut = ściana pod schodami, stoi tam, gdzie stopnie schodzą poniżej sufitu peronu; mouth = koniec pełnych ścian przy wylocie.
export const TUBES = [['M2 zachód', -57, 4.5], ['M2 wschód', 2, 3]].map(([id, top, clear]) => {
  const c = -0.6, b = bank(M2, id, { top, y1: H, y0: Y.m2, under: M2P.top, clear, more: { own: true }, lanes: [[c - 1.95, -1], [c - 0.65, -1], [c + 0.65, 1], [c + 1.95, 1]], gaps: [-2.6, -1.3, 0, 1.3, 2.6].map((d) => [c + d - 0.15, c + d + 0.15]) });
  b.hole = top + clear / TAN + 0.1; b.box = [b.t[0] - 0.25, b.t[1] + 0.25]; b.mouth = top + b.L - 1.6; b.shut = top + b.cut - 0.9; HOLES.push([top, b.hole, ...b.box]);
  for (const [t0, t1] of [[b.box[0], b.t[0]], [b.t[1], b.box[1]]]) { block(M2, [top, b.hole, t0, t1], M2P.top, H + 1); block(M2, [b.hole, top + b.cut, t0, t1], M2P.top, H - 0.3); block(M2, [b.shut, b.mouth, t0, t1], Y.m2 - 0.2, M2P.top); block(M2, [b.mouth, top + b.L, t0, t1], Y.m2 - 0.2, Y.m2 + 1); }
  block(M2, [b.hole, b.hole + 0.1, ...b.box], H - 0.4, H + 1); block(M2, [b.shut, b.shut + 0.15, ...b.box], Y.m2 - 0.2, M2P.top - 0.05); // koniec otworu na antresoli, ściana pod schodami
  for (let u = 2; u < b.L; u += 3) lamp(M2, top + u, c, b.yAt(u) + 2.6, 1.2);
  return b;
});
export const M2COLS = Array.from({ length: 17 }, (_, i) => -57.6 + i * 7.2).flatMap((s) => [[s, -4.2], [s, 4.2]]), M2COL_R = 0.45;
for (const [s, t] of M2COLS) { const [x, z] = M2.P(s, t); solids.push({ id: 'swieto słup', rings: [Array.from({ length: 12 }, (_, k) => [x + Math.cos(k * 0.5236) * M2COL_R, z + Math.sin(k * 0.5236) * M2COL_R])], y0: Y.m2, y1: M2P.top }); }
export const M2BENCHES = [-13, -5, 3, 33, 41]; for (const s of M2BENCHES) block(M2, [s - 1.1, s + 1.1, -0.3, 0.3], Y.m2, Y.m2 + 0.45);
export const ROUNDS = [-50.4, -28, -9.4, 6.2, 30.6, 42.4, 55.4]; // okrągłe wnęki w suficie: s środka; omijają tunele schodów i szyby wind
for (let s = -58; s < 60; s += 4) for (const t of [-5.4, -2, 2, 5.4]) lamp(M2, s, t, M2P.top - 0.4, 0.8);

// ---------- łącznik M1 – M2 ----------
// Z południowego czoła peronu M1: hol, trzy biegi ruchome między tunelami M1, płyta (−17), dwa krótkie biegi stałe i korytarz pod wschodnim tunelem M1 do zachodniego czoła peronu M2.
// Obok schodów galeria na poziomie peronu M1 prowadzi do windy łączącej antresolę, M1 i M2.
{
  const o = { own: true, link: true }, y1 = Y.m1, y2 = Y.link, up = { ...o, y: y1, top: y1 + 3 }, low = { ...o, y: y2, top: y2 + 3.7 };
  flat(M1, 'łącznik portal', [60, 61, -4.5, 4.5], up); flat(M1, 'łącznik hol', [60.9, 68.1, -5.35, 5.1], up); flat(M1, 'łącznik przed schodami', [68, 71.7, -5.35, 2.05], up);
  flat(M2, 'łącznik galeria', [-78.5, -75.9, 4.35, 27.1], up); flat(M2, 'łącznik galeria przy windzie', [-80.7, -78.4, 2.5, 6.6], up);
  const b = bank(M1, 'łącznik', { top: 71.6, y1, y0: y2, clear: 3.2, more: o, lanes: [[-3.25, -1], [-1.65, 1], [-0.05, 1]], gaps: [[-4.05, -3.75], [-2.75, -2.15], [-1.15, -0.55], [0.45, 0.75]] }), e = b.top + b.L;
  for (const [t0, t1, w] of [[-5.35, -4.05, -5.35], [0.75, 2.05, 2.05]]) { block(M1, [b.top, e, t0, t1], y2 - 0.2, y1 + 1, { ramp: (x, z) => b.yAt(Math.max(0, Math.min(b.L, M1.ST(x, z)[0] - b.top))) + 1 }); block(M1, [b.top, e, Math.min(w, w + Math.sign(w) * 0.12), Math.max(w, w + Math.sign(w) * 0.12)], y2 - 0.2, y1 + 3); }
  flat(M1, 'łącznik płyta', [e - 0.1, 90.5, -5.35, 2.05], low);
  const n = 13, r = (Y.m2 - y2) / n, y3 = y2 + 5 * r, st = (id, box, lo, hi, a, c, k, w) => { const A = M2.P(...lo), B = M2.P(...hi); flat(M2, id, box, { ...o, y: a, top: undefined, clear: 3.2, w, ramp: { lo: A, hi: B, y1: c, n: k } }); LINKRUNS.push({ id, a: A, b: B, L: Math.hypot(lo[0] - hi[0], lo[1] - hi[1]), y0: a, y1: c, w, n: k }); };
  st('łącznik schody górne', [-85.8, -78.75, 2.5, 4.3], [-82.27, 2.5], [-82.27, 4.3], y3, y2, 5, 7.05); flat(M2, 'łącznik spocznik', [-85.8, -78.4, -3.4, 2.55], { ...o, y: y3, top: y3 + 3.4 });
  st('łącznik schody dolne', [-78.45, -75.5, -3.4, 2.4], [-75.5, -0.5], [-78.45, -0.5], Y.m2, y3, 8, 5.8); flat(M2, 'łącznik korytarz', [-75.55, -60.3, ...M2P.door], { ...o, y: Y.m2, top: Y.m2 + 3.2 });
  for (const [s, t] of [[62.6, -2.6], [62.6, 2.6], [66.4, -2.6], [66.4, 2.6], [70, -1.6]]) lamp(M1, s, t, y1 + 2.8, 1); for (const u of [1.5, 4.5, 7.5]) lamp(M1, b.top + u, -1.65, b.yAt(u) + 2.8, 1);
  for (const [s, t] of [[82.4, -3.4], [82.4, 0.2], [86, -3.4], [86, 0.2], [89, -1.6]]) lamp(M1, s, t, y2 + 3.4, 1); for (const t of [7, 11, 15, 19, 23]) lamp(M2, -77.2, t, y1 + 2.8, 0.8); lamp(M2, -79.6, 4.4, y1 + 2.8, 0.8);
  for (const [s, t] of [[-84, -0.5], [-80.6, -0.5], [-77, -0.5]]) lamp(M2, s, t, y3 + 3, 1); for (const s of [-73.6, -70, -66.4, -62.8]) for (const t of [-1.5, 2.5]) lamp(M2, s, t, Y.m2 + 3, 0.9);
}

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
  [M2, [-75.7, -6.3], [-75.7, 2.4]], [M2, [-75.7, 4.4], [-75.7, 5.9]], [M2, [-60.4, -6.3], [-60.4, -4.6]], [M2, [-60.4, 3.4], [-60.4, 5.9]], [M2, [-60.4, -4.6], [-47.4, -4.6]], [M2, [-60.4, 3.4], [-47.4, 3.4]], [M2, [-47.4, -4.6], [-46.6, -0.6]], [M2, [-46.6, -0.6], [-47.4, 3.4]],
  [M2, [-8.3, -3.7], [-8.3, 2.3]], [M2, [0.1, -3.7], [7.5, -3.7]], [M2, [0.1, 2.3], [7.5, 2.3]], [M2, [7.5, -3.7], [8.4, -0.7]], [M2, [8.4, -0.7], [7.5, 2.3]], [M1, [43, -5.6], [60.3, -5.6]],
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
// Trzy windy do M2 nie wychodzą na ulicę, więc nie mają otworu w ziemi.
// Drzwi na końcach osi s swojej ramy. Szyb jest otworem w ziemi: jego dno leży pod najniższym przystankiem, żeby kabina go nie wycinała.
export const LIFTS = {
  m1: [
    { id: 'przy wyjściu 4', s: [17.4, 20.3], t: [208.4, 210.4], stops: [{ y: H, door: 's0' }, { y: 0, door: 's0' }] },
    { id: 'M1', s: [56.8, 59.9], t: [0.8, 3.1], stops: [{ y: Y.m1, door: 's0' }, { y: H, door: 's1' }, { y: 0, door: 's1' }] },
  ],
  m2: [
    { id: 'przy wyjściu 2', s: [-13.2, -10.2], t: [13.2, 15.4], stops: [{ y: H, door: 's1' }, { y: 0, door: 's1' }] },
    { id: 'M2 zachód', s: [-23, -20], t: [-1.6, 1], stops: [{ y: Y.m2, door: 's1' }, { y: H, door: 's1' }] },
    { id: 'M2 wschód', s: [48, 51.4], t: [-2.8, -0.1], stops: [{ y: Y.m2, door: 's0' }, { y: H, door: 's0' }] },
    { id: 'łącznik', s: [-78.6, -75.6], t: [2.5, 4.3], stops: [{ y: Y.m2, door: 's1' }, { y: Y.m1, door: 's0' }, { y: H, door: 's1' }] },
  ],
};
{ // winda przy wyjściu 4 stoi w osiach hali, a drzwi ma od północy: w osiach M1 to koniec s0
  const l = LIFTS.m1[0], [s, t] = M1.ST(...M2.P(0.83, -17.57)); l.s = [s - 1.5, s + 1.5]; l.t = [t - 1.1, t + 1.1];
}
for (const [F, list] of [[M1, LIFTS.m1], [M2, LIFTS.m2]]) for (const l of list) {
  const [s0, s1] = l.s, [t0, t1] = l.t, lo = l.stops[0].y, hi = l.stops.at(-1).y + 2.7, th = 0.12, m = (t0 + t1) / 2, w = 0.6; l.F = F; l.mid = [(s0 + s1) / 2, m];
  l.floor = flat(F, `winda ${l.id}`, [s0 - 0.1, s1 + 0.1, t0 + th, t1 - th], { y: lo, top: undefined, lift: true });
  if (l.stops.at(-1).y === 0) flat(F, `szyb windy ${l.id}`, [s0, s1, t0, t1], { y: lo - 0.6, top: undefined, sky: true, walls: false, shaft: -2.6 });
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
export const CORES = [[M2, -25.3, -23, -1.6, 1]]; // maszynownia obok windy do peronu M2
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
// Układy dla MetroSim: po jednym na linię.
const TYPES = { types: ['varsovia'], share: [1], deep: -9, low: -11 };
// Do Kabat jedzie się po zachodniej stronie peronu. Przesunięcia: ok. 90 s jazdy od i do stacji Centrum (TRACKS w metro-sim.js).
export const LINE1 = { y: Y.m1, area: [-70, 90, 26], name: `${NAME} M1`, frame: M1, tracks: [{ dir: 1, t: -M1P.track, side: 1, to: 'KABATY', shift: 218 }, { dir: -1, t: M1P.track, side: -1, to: 'MŁOCINY', shift: 120 }], stop: 0, flaps: FLAPS.m1, lifts: LIFTS.m1, ...TYPES, types: CENTRUM.types, share: CENTRUM.share };
export const LINE2 = { y: Y.m2, area: [-100, 70, 26], name: `${NAME} M2`, frame: M2, tracks: [{ dir: 1, t: -M2P.track, side: 1, to: 'BRÓDNO', shift: 60 }, { dir: -1, t: M2P.track, side: -1, to: 'BEMOWO', shift: 165 }], stop: 0, flaps: FLAPS.m2, lifts: LIFTS.m2, ...TYPES, deep: -16, low: -18 };
