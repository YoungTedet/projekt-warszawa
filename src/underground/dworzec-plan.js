// Podziemia Dworca Centralnego jako dane: zejście z hali, galeria środkowa, schody ruchome i cztery perony. Bez three.js, działa w testach.
// Osie jak w hali (landmarks/dworzec-hala.js): u na wschód wzdłuż torów, v na południe. Tory, perony, biegi i liczba stopni: OpenStreetMap; źródła i przybliżenia: docs/referencje-dworzec-perony.md.
import { toWorld, toLocal, PIT, PITWALLS } from '../landmarks/dworzec-hala.js';

export { toWorld, toLocal };
export const Y = { gallery: -4, gtop: -1.0, platform: -9.4, ptop: -4.9, rail: -10.16, bed: -10.36, roof: -4.3 };
export const LIGHT = { u: -300, v: -70, w: 520, h: 140 }; // obrys światła podziemi w osiach dworca (light.js)
const NAME = 'Warszawa Centralna';

// Tory 1–8 z OSM: [u, v]. Perony leżą między nimi.
export const TRACKS = {
  1: [[-295, 14], [-261, 8.4], [-241.5, 6], [-217, 4], [-198, 3], [-176, 2.75], [-65, 2.9], [51, 2.9], [215, 2.95]],
  2: [[-295, 6], [-273, 2.5], [-254, 0.1], [-241.6, -1.2], [-229, -2], [-207, -2.75], [-134, -2.8], [-7, -2.7], [215, -2.5]],
  3: [[-295, 18.1], [-198, 18.1], [-7, 18.3], [69, 18.3], [94, 17.9], [113, 17], [135, 15.2], [157.6, 12.8], [215, 6.4]],
  4: [[-295, -0.3], [-277.5, -4.7], [-254, -9.6], [-229, -13.7], [-206.6, -16.2], [-184, -17.8], [-161, -18.2], [100, -18], [128, -17.9], [148, -17.1], [175, -15], [215, -10.4]],
  5: [[-295, 23.9], [-198, 23.7], [51, 24], [87, 23.9], [107, 23.2], [130, 21.4], [157.5, 18.4], [215, 12]],
  6: [[-295, -6.5], [-273, -11.9], [-250, -16.3], [-227, -19.9], [-200, -22.6], [-179, -23.6], [-134, -23.9], [100, -23.6], [131, -23.4], [158, -22.2], [185, -19.5], [215, -16.2]],
  7: [[-295, 30.2], [-263, 33.1], [-228, 36.2], [-198, 38], [-168, 39], [-65, 39.2], [60, 39.2], [82, 38.6], [100, 37.4], [118, 35.5], [138.6, 32.7], [154.5, 30], [175, 25.7], [215, 16.9]],
  8: [[-295, -15], [-264, -24.4], [-241, -29.8], [-218.5, -33.9], [-195, -37], [-172.6, -38.6], [-143, -39.2], [51, -39], [100, -38.9], [126, -38.1], [146, -36.6], [165, -34.4], [187, -30.9], [215, -24.9]],
};
export const at = (line, u) => { let i = 1; while (i < line.length - 1 && line[i][0] < u) i++; const [a, b] = [line[i - 1], line[i]], t = (u - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; };

// Perony od południa: numer, tory po stronie północnej i południowej, środek przy schodach. Krawędź 1,72 m od osi toru.
const GAP = 1.72;
export const U0 = -239.6, U1 = 149.6;
export const PLATFORMS = [{ no: 1, n: 5, s: 7, c: 31.55 }, { no: 2, n: 1, s: 3, c: 10.55 }, { no: 3, n: 4, s: 2, c: -10.45 }, { no: 4, n: 8, s: 6, c: -31.45 }].map((p) => {
  const us = [...new Set([U0, U1, ...[...TRACKS[p.n], ...TRACKS[p.s]].map((q) => q[0]).filter((u) => u > U0 + 1 && u < U1 - 1)])].sort((a, b) => a - b);
  return { ...p, us, north: (u) => at(TRACKS[p.n], u) + GAP, south: (u) => at(TRACKS[p.s], u) - GAP };
});

const pieces = [], solids = [], lamps = [];
const ring = (r) => r.map(([u, v]) => toWorld(u, v)), rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
const flat = (id, r, y, top, more = {}) => pieces.push({ id: `dworzec ${id}`, ring: ring(r), y, top, name: NAME, look: null, ...more });
const box = (id, r, y0, y1, more = {}) => solids.push({ id, rings: [ring(r)], y0, y1, ...more });

// Biegi wzdłuż u: lo = dół, hi = góra, v = oś, w = szerokość, n = liczba stopni albo dir = kierunek schodów ruchomych (1 w górę).
export const FLIGHTS = [], SPEED = 0.55;
function run(id, lo, hi, v, w, y0, y1, { n, dir, ...more }) {
  const k = Math.sign(hi - lo), a = toWorld(lo, v), b = toWorld(hi, v), L = Math.abs(hi - lo), ramp = { lo: a, hi: b, y1 }, e = lo - k * 0.12;
  if (n) ramp.n = n; if (dir) ramp.carry = [((b[0] - a[0]) / L) * SPEED * dir, ((b[1] - a[1]) / L) * SPEED * dir];
  FLIGHTS.push({ id, lo, hi, v, a, b, L, w, y0, y1, n, dir, sky: !!more.sky });
  flat(id, rect(Math.min(e, hi), Math.max(e, hi), v - w / 2, v + w / 2), y0, undefined, { ramp, w, ...more });
}

// ---------- zejście z hali ----------
const G = Y.gallery, STEP = G / 29; // 13 stopni, spocznik i 16 stopni
export const HALF = { u0: PIT.u0 - 4.1, u1: PIT.u0 - 5.5, y: STEP * 13 }; // spocznik
run('schody z hali góra', HALF.u0, PIT.u0, PIT.v, PIT.w, HALF.y, 0, { n: 13, sky: true, base: G });
flat('spocznik', rect(HALF.u1 - 0.02, HALF.u0 + 0.02, PIT.v - PIT.w / 2, PIT.v + PIT.w / 2), HALF.y, undefined, { sky: true, base: G });
run('schody z hali dół', PIT.u1, HALF.u1, PIT.v, PIT.w, G, HALF.y, { n: 16, sky: true, base: G });
for (const [s, dir] of [[-1, -1], [1, 1]]) run(`ruchome z hali ${s < 0 ? 'w dół' : 'w górę'}`, PIT.u1, PIT.u0, PIT.v + s * PIT.side, PIT.sw, G, 0, { dir, sky: true });

// ---------- galeria środkowa ----------
export const GAL = { u0: -34.1, u1: -24.9, v0: -44, v1: 40, lobby: 7.6 }, BAY = { u: -20.4, w: 2.4 };
const L0 = PIT.v - GAL.lobby, L1 = PIT.v + GAL.lobby;
flat('galeria', [[GAL.u0, GAL.v0], [GAL.u1, GAL.v0], [GAL.u1, L0], [PIT.u1 + 0.1, L0], [PIT.u1 + 0.1, L1], [GAL.u1, L1], [GAL.u1, GAL.v1], [GAL.u0, GAL.v1]], G, Y.gtop);

// ---------- schody ruchome na perony i perony ----------
export const ESC = { top: -20.5, foot: -10.4, w: 1.0, d: 0.78, rail: 0.3, well: -13.6, newel: 0.8 }; // well: koniec otworu w stropie nad peronem
export const PILLARS = [], BANKS = [];
for (const p of PLATFORMS) {
  flat(`peron ${p.no}`, [...p.us.map((u) => [u, p.north(u)]), ...[...p.us].reverse().map((u) => [u, p.south(u)])], Y.platform, Y.ptop, { deep: true, name: `Warszawa Centralna, peron ${p.no}` });
  flat(`wnęka ${p.no}`, rect(GAL.u1 - 0.1, BAY.u, p.c - BAY.w, p.c + BAY.w), G, Y.gtop, { name: `Warszawa Centralna, na peron ${p.no}` });
  for (const [k, dir] of [[-1, 1], [1, -1]]) run(`ruchome peron ${p.no} ${dir > 0 ? 'w górę' : 'w dół'}`, ESC.foot, ESC.top, p.c + k * ESC.d, ESC.w, Y.platform, G, { dir, clear: 2.5, walls: false, deep: true });
  const h = ESC.w / 2, gaps = [[-ESC.d - h - ESC.rail, -ESC.d - h], [-ESC.d + h, ESC.d - h], [ESC.d + h, ESC.d + h + ESC.rail]].map(([a, b]) => [p.c + a, p.c + b]);
  const top = (x, z) => Y.platform + 1 + (G - Y.platform) * Math.max(0, Math.min(1, (ESC.foot - toLocal(x, z)[0]) / (ESC.foot - ESC.top)));
  for (const [a, b] of gaps) box('schody ruchome', rect(ESC.top, ESC.foot, a, b), Y.platform - 0.2, G + 1, { ramp: top });
  for (const [a, b] of gaps) { box('schody ruchome', rect(ESC.foot, ESC.foot + ESC.newel, a, b), Y.platform, Y.platform + 1); box('schody ruchome', rect(ESC.top - ESC.newel, ESC.top, a, b), G, G + 1); } // poziome końce balustrad
  BANKS.push({ no: p.no, c: p.c, gaps });
  box('mur pod schodami', rect(ESC.top - 0.4, ESC.top, gaps[0][0], gaps[2][1]), Y.platform - 0.2, G - 0.05);
  for (const k of [-1, 1]) PILLARS.push([ESC.well + 0.4, p.c + k * 2.45, 0.4]);
}
for (const [u, v, r] of PILLARS) box('słup', rect(u - r, u + r, v - r, v + r), Y.platform - 0.2, Y.ptop + 0.2);

// Ławki i kosze na peronach z OSM: u środka grupy (ławki parami po obu stronach osi ruchu) i kosz obok.
export const BENCHES = [], BINS = [];
for (const p of PLATFORMS) {
  for (const u of [-213.9, -209, -97, -91.8, -74.4, -69.4, 39.4, 114.4, 119.4, 133.2, 138.4]) { const c = (p.north(u) + p.south(u)) / 2; BENCHES.push([u, c]); box('ławka', rect(u - 1.5, u + 1.5, c - 0.55, c + 0.55), Y.platform, Y.platform + 0.46); }
  for (const u of [-160.6, -94.3, -72, -49.7, 35.4, 89.4, 116, 134.4]) { const c = (p.north(u) + p.south(u)) / 2 - (u === -72 ? 0 : 0.9); BINS.push([u, c]); box('kosz', rect(u - 0.28, u + 0.28, c - 0.28, c + 0.28), Y.platform, Y.platform + 1); }
}

// ---------- światło ----------
const lamp = (u, y, v, w) => { const [x, z] = toWorld(u, v); lamps.push([x, y, z, w]); };
for (let v = GAL.v0 + 1.5; v < GAL.v1; v += 3) lamp(-29.5, Y.gtop - 0.1, v, 1.1);
for (const p of PLATFORMS) {
  lamp(-22.6, Y.gtop - 0.1, p.c, 0.9); lamp(-17.5, Y.gtop - 0.1, p.c, 1);
  for (let u = U0 + 2; u < U1; u += 4) for (const k of [-0.27, 0.27]) { const n = p.north(u), s = p.south(u); lamp(u, Y.ptop - 0.1, (n + s) / 2 + (s - n) * k, 0.75); }
}
for (const u of [-19.6, -16, -12.6]) for (const v of [-3.2, 3.2]) lamp(u, 0.4, PIT.v + v, 1.3); // światło hali nad stopniami
for (const v of [-5, 5]) lamp(-23.4, Y.gtop - 0.1, PIT.v + v, 0.8);

export const dworzec = { pieces, solids, lamps };
export { PIT, PITWALLS };
