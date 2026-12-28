// Pociągi M1: sylwetki Škody Varsovii, Alstomu Metropolis 98B, Siemensa Inspiro i serii 81. Wagon środkowy i czołowy na typ, rysowane instancjami.
// Długość składu 118–119 m, szerokość 2,7 m, wysokość 3,66 m, podłoga 1,1 m nad szyną; rozkład drzwi i czoła przybliżone ze zdjęć.
import * as THREE from 'three';
import { CENTRUM_FRAME, Y } from './metro-frame.js';
import { TRAIN } from './metro-sim.js';
import { mat, ruchomy } from '../world/przedmioty.js';

const HALF = 1.34, FLOOR = TRAIN.floor, ROOF = 3.62, L = TRAIN.car, X = L / 2 - 0.28;
// Pasy ściany od dołu: [górna krawędź, barwa]; `door` barwa skrzydeł, `band` barwa słupków między oknami, `mask` barwa czoła.
const LOOK = {
  varsovia: { body: [[1.35, 0xb51f27], [1.62, 0xb51f27], [1.86, 0xe0b32a], [3.02, 0x0e0f12], [3.3, 0xd8d8d4], [3.5, 0xc9c9c6]], band: 0x0e0f12, door: 0x121317, doorLow: 0x121317, roof: 0x55585c, mask: 0x0c0d10, low: 0xb51f27, slope: 0.55, seat: 0x7a2330, lamp: 'slupki' },
  metropolis: { body: [[1.42, 0xc01a22], [1.56, 0xe6b81f], [1.8, 0xe2e2de], [3.02, 0x1b1c20], [3.5, 0xdcdcd8]], band: 0x1b1c20, door: 0xb21c22, doorLow: 0xb21c22, roof: 0x9a9b9a, mask: 0x15161a, low: 0xb21c22, front: 0xdcdad2, centre: 0xb21c22, slope: 0.45, seat: 0x2c4a78, lamp: 'okragle' },
  inspiro: { body: [[1.5, 0xb5202a], [1.74, 0xe0b32a], [3.02, 0x1a1b1f], [3.5, 0xd6d6d1]], band: 0x1a1b1f, door: 0xb5202a, doorLow: 0xb5202a, roof: 0x6b6e71, mask: 0x101114, low: 0xb5202a, slope: 0.65, seat: 0x97312c, lamp: 'pasy' },
  seria81: { body: [[1.95, 0xa61d20], [2.08, 0xe0b32a], [3.0, 0xd9d6cc], [3.5, 0xd9d6cc]], band: 0xd9d6cc, door: 0xa61d20, doorLow: 0xa61d20, roof: 0xa9a69d, mask: 0xa61d20, low: 0xa61d20, slope: 0.12, seat: 0x6a4a2e, lamp: 'okragle' },
};
const DOORS = [-7.2, -2.4, 2.4, 7.2], DW = 0.66, WIN = [2.02, 2.9]; // środki drzwi, szerokość skrzydła, okna

const col = (c) => new THREE.Color(c);
// Powierzchnie wagonu według barwy: podwozie, wózki i przeguby, podłoga oraz siedzenia; reszta to lakierowana blacha. Pasażerowie (loft) i części świecące zostają samą barwą.
const RODZAJ = { 0x1a1a1c: 'zeliwo', 0x1c1c1e: 'zeliwo', 0x222326: 'zeliwo', 0x2c2a29: 'zeliwo', 0x1d1d20: 'guma', 0x55565a: 'guma', ...Object.fromEntries(Object.values(LOOK).map((q) => [q.seat, 'plastik'])) };
export class Car { // klocki wagonu, używa ich też dworzec-pociagi.js
  constructor(szklo = false) { this.szklo = szklo; this.p = []; this.n = []; this.c = []; this.e = []; this.i = []; }
  // e = [świecenie, kierunek drzwi, strona drzwi]; świecenie −1 = światła czołowe lub końcowe.
  quad(q, n, c, e = [0, 0, 0]) {
    const C = this.szklo || e[0] ? col(c).toArray() : mat(RODZAJ[c] ?? 'zwykly', ...col(c).toArray()), b = this.p.length / 3; for (const v of q) { this.p.push(...v); this.n.push(...n); this.c.push(...C); this.e.push(...e); }
    const [A, B, D] = q, u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [D[0] - A[0], D[1] - A[1], D[2] - A[2]], w = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2];
    if (w > 0) this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); else this.i.push(b, b + 2, b + 1, b, b + 3, b + 2);
  }
  side(x0, x1, y0, y1, z, f, c, e) { if (x1 - x0 > 0.001 && y1 - y0 > 0.001) this.quad([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, f], c, e); }
  flat(x0, x1, z0, z1, y, up, c, e) { this.quad([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, up, 0], c, e); }
  end(x, z0, z1, y0, y1, f, c, e) { this.quad([[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], [f, 0, 0], c, e); }
  box(x0, x1, y0, y1, z0, z1, c, e) { this.side(x0, x1, y0, y1, z0, -1, c, e); this.side(x0, x1, y0, y1, z1, 1, c, e); this.end(x0, z0, z1, y0, y1, -1, c, e); this.end(x1, z0, z1, y0, y1, 1, c, e); this.flat(x0, x1, z0, z1, y1, 1, c, e); }
  // Obła rura przez przekroje [x, y, z, promień a, promień b]: a wzdłuż x, b w poprzek osi. Normalne gładkie; along = oś leżąca wzdłuż z (udo), wtedy b liczy się w pionie.
  loft(rings, n, c, along = false) {
    const C = col(c), b = this.p.length / 3, m = rings.length; rings.forEach(([x, y, z, a, d], i) => {
      const p = rings[Math.max(0, i - 1)], q = rings[Math.min(m - 1, i + 1)], dl = (along ? q[2] - p[2] : q[1] - p[1]) || 1e-3, sl = -((q[3] + q[4] - p[3] - p[4]) / 2) / dl; // nachylenie boku
      for (let k = 0; k < n; k++) { const t = (k / n) * Math.PI * 2, u = Math.cos(t), v = Math.sin(t); this.p.push(x + u * a, along ? y + v * d : y, along ? z : z + v * d); const nx = u / Math.max(a, 0.02), nv = v / Math.max(d, 0.02), l = Math.hypot(nx, nv), e = Math.max(-3, Math.min(3, sl)), w = Math.hypot(1, e); this.n.push(nx / l / w, along ? nv / l / w : e / w, along ? e / w : nv / l / w); this.c.push(C.r, C.g, C.b); this.e.push(0, 0, 0); }
    });
    const up = !along || rings[m - 1][2] < rings[0][2]; for (let i = 1; i < m; i++) for (let k = 0; k < n; k++) { const a = b + (i - 1) * n + k, d = b + (i - 1) * n + ((k + 1) % n), A = a + n, D = d + n; if (up) this.i.push(a, A, d, d, A, D); else this.i.push(a, d, A, d, D, A); } // strona trójkąta zgodna z normalną: materiał jest dwustronny i odwraca normalne od tyłu
  }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aCar', new THREE.Float32BufferAttribute(this.e, 3)); g.setIndex(this.i); return g; }
}
export const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const COATS = [0x2e3440, 0x4a5a6c, 0x7c6a55, 0x8c3b34, 0x3e5a45, 0xb8ad97, 0x5b4a6b, 0x20242b, 0xa7a9ac, 0x35507a], SKIN = [0xd2a184, 0xc18f70, 0xe0b79c, 0x9a6b4e], HAIR = [0x2a1e16, 0x4b3423, 0x7a5a36, 0x161414, 0xa58b5a];
// Pasażer w wagonie, widziany przez szybę i w otwartych drzwiach: obłe ciało z kilku przekrojów. dir: strona, w którą patrzy (±z).
export function person(k, x, z, dir, seated, r) {
  const pick = (l) => l[Math.floor(r() * l.length)], coat = pick(COATS), leg = pick([0x23262e, 0x3b4656, 0x4a4138]), skin = pick(SKIN), hair = pick(HAIR), h = 0.94 + r() * 0.1, long = r() < 0.45, w = (long ? 0.172 : 0.2) * (0.94 + r() * 0.14), hip = FLOOR + (seated ? 0.5 : 0.86 * h), T = 0.52 * h, lean = seated ? -0.05 : 0, Z = (d) => z + dir * d;
  k.loft([[x, hip - 0.08, Z(0), w * 0.86, 0.12], [x, hip + 0.06, Z(0), w * 0.9, 0.125], [x, hip + T * 0.45, Z(lean * 0.5), w * 0.84, 0.115], [x, hip + T * 0.82, Z(lean), w * 1.02, 0.115], [x, hip + T * 0.97, Z(lean), w * 0.72, 0.085], [x, hip + T + 0.02, Z(lean), 0.06, 0.055]], 8, coat);
  const y = hip + T, q = Z(lean + 0.02), look = (r() - 0.5) * 0.05; // szyja, głowa, włosy
  k.loft([[x, y - 0.01, Z(lean), 0.052, 0.052], [x + look * 0.3, y + 0.075, q, 0.05, 0.055], [x + look, y + 0.1, Z(lean + 0.045), 0.058, 0.066], [x + look, y + 0.17, Z(lean + 0.03), 0.075, 0.092], [x + look, y + 0.24, Z(lean + 0.025), 0.072, 0.09], [x + look, y + 0.29, q, 0.03, 0.04]], 7, skin);
  k.loft([[x + look, y + (long ? -0.03 : 0.12), Z(lean - 0.055), long ? 0.085 : 0.06, long ? 0.05 : 0.045], [x + look, y + 0.17, Z(lean - 0.03), 0.086, 0.075], [x + look, y + 0.235, Z(lean - 0.005), 0.088, 0.1], [x + look, y + 0.285, Z(lean), 0.064, 0.078], [x + look, y + 0.312, Z(lean), 0.012, 0.014]], 7, hair);
  for (const o of [-1, 1]) { const X = x + o * (w + 0.018), sh = hip + T * 0.86, g = x + o * 0.095; // ręce: u siedzącego dłonie na kolanach
    if (seated) { k.loft([[X - o * 0.03, hip + 0.09, Z(0.03), 0.042, 0.05], [X + o * 0.02, hip + 0.2, Z(0.01), 0.045, 0.05], [X, sh, Z(lean), 0.05, 0.055]], 5, coat); k.loft([[X - o * 0.03, hip + 0.1, Z(0.02), 0.04, 0.042], [X - o * 0.09, hip + 0.09, Z(0.27), 0.034, 0.032]], 5, coat, true); k.loft([[X - o * 0.09, hip + 0.09, Z(0.27), 0.034, 0.026], [X - o * 0.1, hip + 0.08, Z(0.36), 0.028, 0.018]], 5, skin, true);
      k.loft([[g, hip, Z(-0.04), 0.082, 0.08], [g + o * 0.015, hip, Z(0.4), 0.062, 0.062], [g + o * 0.015, hip - 0.02, Z(0.45), 0.03, 0.035]], 5, leg, true); k.loft([[g + o * 0.015, FLOOR + 0.05, Z(0.4), 0.042, 0.046], [g + o * 0.015, hip + 0.03, Z(0.4), 0.058, 0.06]], 5, leg); k.loft([[g + o * 0.015, FLOOR + 0.045, Z(0.34), 0.042, 0.04], [g + o * 0.02, FLOOR + 0.035, Z(0.58), 0.036, 0.025]], 5, 0x1c1b1b, true); }
    else { k.loft([[X + o * 0.01, hip - 0.02, Z(0.04), 0.036, 0.038], [X + o * 0.02, hip + 0.2, Z(-0.01), 0.044, 0.048], [X, sh, Z(0), 0.05, 0.055]], 5, coat); k.loft([[X, hip - 0.11, Z(0.05), 0.022, 0.03], [X + o * 0.01, hip - 0.02, Z(0.04), 0.032, 0.036]], 5, skin);
      k.loft([[g, FLOOR + 0.05, Z(-0.01), 0.042, 0.048], [g, FLOOR + 0.45, Z(0.01), 0.056, 0.062], [g, hip, Z(0), 0.085, 0.09]], 5, leg); k.loft([[g, FLOOR + 0.045, Z(-0.06), 0.042, 0.04], [g + o * 0.01, FLOOR + 0.035, Z(0.17), 0.036, 0.025]], 5, 0x1c1b1b, true); } }
}

// Wyświetlacz na czole: litery 5 × 7 z pomarańczowych diod. Świecenie 1,61 = napis dla jazdy w stronę rosnącego s, 1,62 = w przeciwną; pokazuje je shader według aRun.z.
const LITERY = { A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 11110 10001 10001 10001 11110', C: '01110 10001 10000 10000 10000 10001 01110', D: '11110 10001 10001 10001 10001 10001 11110', E: '11111 10000 11110 10000 10000 10000 11111', I: '111 010 010 010 010 010 111', K: '10001 10010 10100 11000 10100 10010 10001', Ł: '01000 01000 01010 01100 11000 01000 01111', M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10011 10001 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110', Ó: '00010 00100 01110 10001 10001 10001 01110', R: '11110 10001 10001 11110 10100 10010 10001', T: '11111 00100 00100 00100 00100 00100 00100', W: '10001 10001 10001 10101 10101 11011 10001', Y: '10001 10001 01010 00100 00100 00100 00100' };
function diody(napis, put) { // put(z od lewej, y od dołu, długość): rzędy zapalonych diod scalone w odcinki
  const D = 0.0205, l = [...napis].map((q) => (LITERY[q] ?? '00').split(' ')), W = l.reduce((a, g) => a + g[0].length + 1, -1); let x = -W / 2;
  for (const g of l) { g.forEach((r, i) => { for (const m of r.matchAll(/1+/g)) put((x + m.index) * D, (6 - i) * D, m[0].length * D); }); x += g[0].length + 1; }
}

function build(type, cab, seed, kierunki) {
  const q = LOOK[type], k = new Car(), g = new Car(true), r = seeded(seed), old = type === 'seria81', x1 = cab ? X - 1.0 : X, gap = [];
  // odcinki ściany między drzwiami
  let a = -X; for (const d of DOORS) { gap.push([a, d - DW]); a = d + DW; } gap.push([a, x1]);
  for (const f of [-1, 1]) {
    const z = f * HALF;
    for (const [p, e] of gap) {
      if (e - p < 0.05) continue; const w = e - p > 1.4 ? [p + 0.32, e - 0.32] : null; let y = 0.95;
      for (const [top, c] of q.body) { // okno wycina pas
        if (w && top > WIN[0] && y < WIN[1]) { k.side(p, w[0], y, top, z, f, c); k.side(w[1], e, y, top, z, f, c); k.side(w[0], w[1], y, Math.min(top, WIN[0]), z, f, c); k.side(w[0], w[1], Math.max(y, WIN[1]), top, z, f, c); } else k.side(p, e, y, top, z, f, c); y = top;
      }
      if (w) { g.side(w[0], w[1], WIN[0], WIN[1], z - f * 0.02, f, 0x8a9698); if (w[1] - w[0] > 2.2) { const m = (w[0] + w[1]) / 2; k.side(m - 0.05, m + 0.05, WIN[0], WIN[1], z, f, q.band); } }
      if (old) for (const h of [1.2, 1.45, 1.7]) k.box(p, e, h, h + 0.03, Math.min(z, z + f * 0.015), Math.max(z, z + f * 0.015), q.low); // przetłoczenia blach serii 81
      k.side(p, e, FLOOR, 1.98, z - f * 0.1, -f, 0xc9c4b6); k.side(p, e, 2.94, 3.3, z - f * 0.1, -f, 0xdad6ca); if (w) { k.side(p, w[0], 1.98, 2.94, z - f * 0.1, -f, 0xd4d0c4); k.side(w[1], e, 1.98, 2.94, z - f * 0.1, -f, 0xd4d0c4); }
    }
    for (const d of DOORS) { // dwa skrzydła odskokowo-przesuwne
      k.side(d - DW, d + DW, 0.95, FLOOR, z, f, 0x3a3c3f); k.side(d - DW, d + DW, 3.08, 3.5, z, f, q.body.at(-1)[1]); k.box(d - 0.5, d + 0.5, 3.1, 3.13, Math.min(z, z + f * 0.03), Math.max(z, z + f * 0.03), 0xe8a33a, [0.8, 0, 0]);
      for (const o of [-1, 1]) {
        const p = o < 0 ? d - DW : d + 0.012, e = o < 0 ? d - 0.012 : d + DW, s = [0, o, f], zz = z + f * 0.012, cut = type === 'varsovia' ? 1.55 : 1.85; const w = [p + 0.12, e - 0.12];
        k.side(p, e, FLOOR, cut, zz, f, q.doorLow, s); k.side(p, w[0], cut, 2.92, zz, f, q.door, s); k.side(w[1], e, cut, 2.92, zz, f, q.door, s); k.side(p, e, 2.92, 3.08, zz, f, q.door, s); g.side(w[0], w[1], cut, 2.92, zz - f * 0.01, f, 0x8a9698, s); k.side(p, e, FLOOR, cut, zz - f * 0.05, -f, 0xb9b4a6, s);
        if (type === 'metropolis' || type === 'inspiro') k.side(p, e, FLOOR + 0.42, FLOOR + 0.6, zz + f * 0.003, f, 0xe0b32a, s);
      }
    }
  }
  // dach z obłym bokiem, podwozie, wózki
  const arc = [[HALF, 3.5], [1.28, 3.6], [1.0, 3.68], [0.5, 3.72], [0, 3.73]]; for (const f of [-1, 1]) for (let i = 1; i < arc.length; i++) { const [z0, y0] = arc[i - 1], [z1, y1] = arc[i], l = Math.hypot(z1 - z0, y1 - y0); k.quad([[-X, y0, z0 * f], [x1, y0, z0 * f], [x1, y1, z1 * f], [-X, y1, z1 * f]], [0, (z0 - z1) / l, (f * (y1 - y0)) / l], i === 1 ? q.body.at(-1)[1] : q.roof); }
  for (const p of [-5, 4.2]) k.box(p - 1.5, p + 1.5, 3.68, 3.9, -0.8, 0.8, 0x6a6c6e); k.flat(-X, x1, -HALF, HALF, 0.95, -1, 0x1c1c1e); k.box(-3.4, 3.4, 0.35, 0.95, -1.15, 1.15, 0x222326);
  for (const p of [-6.6, 6.6]) { k.box(p - 1.4, p + 1.4, 0.3, 0.72, -1.05, 1.05, 0x1a1a1c); for (const d of [-1.05, 1.05]) for (const z of [-0.78, 0.78]) k.box(p + d - 0.4, p + d + 0.4, 0.02, 0.84, z - 0.06, z + 0.06, 0x2c2a29); }
  // wnętrze: podłoga, świecący sufit, siedzenia bokiem do okien, poręcze, pasażerowie
  k.flat(-X, x1, -1.24, 1.24, FLOOR, 1, 0x55565a); k.flat(-X, x1, -1.24, 1.24, 3.32, -1, 0xd8d5cb, [0.35, 0, 0]); for (const z of [-0.62, 0.62]) k.flat(-X + 0.3, x1 - 0.3, z - 0.13, z + 0.13, 3.3, -1, 0xfff3dc, [2.2, 0, 0]);
  for (const [p, e] of gap) if (e - p > 1.6) for (const f of [-1, 1]) {
    const s = [p + 0.2, e - 0.2]; k.box(s[0], s[1], FLOOR + 0.3, FLOOR + 0.45, Math.min(f * 1.22, f * 0.78), Math.max(f * 1.22, f * 0.78), q.seat); k.box(s[0], s[1], FLOOR + 0.45, FLOOR + 0.95, Math.min(f * 1.23, f * 1.15), Math.max(f * 1.23, f * 1.15), q.seat);
    const n = Math.floor((s[1] - s[0]) / 0.52); for (let i = 0; i < n; i++) if (r() < 0.72) person(k, s[0] + 0.28 + i * 0.52, f * 0.98, -f, true, r);
  }
  for (const d of DOORS) { for (const o of [-1, 1]) for (const z of [-0.75, 0.75]) k.box(d + o * 0.8 - 0.018, d + o * 0.8 + 0.018, FLOOR, 3.3, z - 0.018, z + 0.018, 0xe0b32a); for (let i = 0; i < 2; i++) if (r() < 0.75) person(k, d + (r() - 0.5) * 1.4, (r() - 0.5) * 1.1, r() < 0.5 ? 1 : -1, false, r); }
  // końce: przegub albo czoło
  const bellows = (x, f) => { k.end(x, -HALF, HALF, 0.95, 3.5, f, q.body.at(-1)[1]); k.box(Math.min(x, x + f * 0.3), Math.max(x, x + f * 0.3), 1.0, 3.42, -1.12, 1.12, 0x1d1d20); };
  bellows(-X, -1); if (!cab) bellows(X, 1); else {
    const rows = [[0.55, 0, 1.22], [0.95, 0.05, 1.3], [1.75, 0, 1.32], [2.0, -0.04, 1.3], [3.05, -q.slope, 1.2], [3.5, -q.slope - 0.28, 1.02], [3.7, -q.slope - 0.6, 0.6]], base = X + 0.2, cols = [q.low, q.low, q.front ?? (old ? q.low : q.mask), old ? 0xd9d6cc : q.front ?? q.mask, old ? 0xd9d6cc : q.front ?? q.mask, q.roof], R = 0.42;
    for (let i = 1; i < rows.length; i++) {
      const [y0, d0, w0] = rows[i - 1], [y1, d1, w1] = rows[i], c = cols[i - 1], n = [y1 - y0, d0 - d1], l = Math.hypot(...n), N = [n[0] / l, n[1] / l]; k.quad([[base + d0, y0, -w0 + R], [base + d0, y0, w0 - R], [base + d1, y1, w1 - R], [base + d1, y1, -w1 + R]], [N[0], N[1], 0], c);
      for (const f of [-1, 1]) { const b0 = Math.min(HALF, w0 + 0.02), b1 = Math.min(HALF, w1 + 0.02); k.quad([[base + d0, y0, f * (w0 - R)], [base + d0 - 0.32, y0, f * b0], [base + d1 - 0.32, y1, f * b1], [base + d1, y1, f * (w1 - R)]], [0.72 * N[0], N[1], f * 0.69], c); k.quad([[base + d0 - 0.32, y0, f * b0], [x1, y0, f * HALF], [x1, y1, f * (y1 > 3.55 ? 1.0 : HALF)], [base + d1 - 0.32, y1, f * b1]], [0.1, 0, f], y0 >= 2 && !old ? q.front ?? q.mask : i === 1 ? q.low : q.body.find((v) => v[0] >= y1)?.[1] ?? q.roof); }
    }
    const at = (y) => { let i = 1; while (i < rows.length - 1 && rows[i][0] < y) i++; const t = (y - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0]); return base + rows[i - 1][1] + (rows[i][1] - rows[i - 1][1]) * t + 0.012; };
    const face = (z0, z1, y0, y1, c, e, o = 0) => k.quad([[at(y0) + o, y0, z0], [at(y0) + o, y0, z1], [at(y1) + o, y1, z1], [at(y1) + o, y1, z0]], [0.96, 0.2, 0], c, e), lamp = [-1, 0, 0];
    const kolo = (z, y, r, c, e, o = 0) => { const p = Array.from({ length: 12 }, (_, i) => { const b = (i + 0.5) * Math.PI / 6, yy = y + r * Math.sin(b); return [at(yy) + o, yy, z + r * Math.cos(b)]; }); for (let i = 0; i < 5; i++) k.quad([p[i], p[i + 1], p[10 - i], p[11 - i]], [0.96, 0.2, 0], c, e); };
    if (old) { for (const [a, b] of [[-0.88, -0.36], [-0.3, 0.3], [0.36, 0.88]]) face(a, b, 2.12, 2.98, 0x14181b); face(-0.3, 0.3, 1.0, 2.05, 0x941a1d); } else if (q.centre) { for (const [a, b] of [[-1.0, -0.4], [0.4, 1.0]]) face(a, b, 1.95, 3.0, 0x14181b); face(-0.36, 0.36, 1.05, 3.02, q.centre); face(-0.24, 0.24, 2.1, 2.9, 0x14181b, undefined, 0.02); face(-1.0, 1.0, 1.46, 1.64, 0xe0b32a); } else face(-0.86, 0.86, 2.05, 3.0, 0x171c21);
    face(-0.5, 0.5, 3.08, 3.26, 0x0c0c0e); kierunki.forEach((n, i) => diody(n, (u, v, w) => face(-u - w + 0.003, -u - 0.003, 3.0985 + v + 0.0015, 3.0985 + v + 0.019, 0xf0953a, [1.61 + i / 100, 0, 0], 0.02)));
    if (q.lamp === 'okragle') for (const f of [-1, 1]) for (const d of [0.62, 0.84]) { kolo(f * d, 1.4, 0.098, 0x2a2b2e, undefined, 0.004); kolo(f * d, 1.4, 0.074, 0xffffff, lamp, 0.012); } else if (q.lamp === 'slupki') for (const f of [-1, 1]) face(Math.min(f * 0.8, f * 0.88), Math.max(f * 0.8, f * 0.88), 1.2, 1.95, 0xffffff, lamp); else for (const f of [-1, 1]) face(Math.min(f * 0.5, f * 0.9), Math.max(f * 0.5, f * 0.9), 1.5, 1.6, 0xffffff, lamp);
    face(-0.14, 0.14, 1.18, 1.46, old ? 0xd9d6cc : q.low); k.box(base - 0.1, base + 0.22, 0.6, 0.8, -0.18, 0.18, 0x1a1a1c); k.end(x1 - 0.05, -1.24, 1.24, FLOOR, 3.3, -1, 0xbab6aa);
  }
  return [k.geometry(), g.geometry()];
}

const VERT = 'attribute vec3 aCar; attribute vec3 aRun; varying float vCar; varying float vEnd;', MOVE = 'vCar = aCar.x; vEnd = aRun.z; if (abs(aCar.x - 1.615) < .008 && (aRun.z < 0. || abs(aRun.z - (aCar.x < 1.615 ? 1. : 2.)) > .5)) transformed = vec3(0.); { float o = aCar.z > 0. ? aRun.y : aRun.x; transformed.x += aCar.y * o * .62; transformed.z += aCar.z * min(o * 8., 1.) * .05; }';
// Pył z hamulców na dole pudła, zacieki spod okien i połysk lakieru; z daleka znika. Dwa odczyty tekstur na piksel: faktura i odbicie opraw.
const PYL = `#include <color_fragment>
  { float px = length(fwidth(oP)), near = 1. - smoothstep(.02, .14, px); int id = int(oK + .5) & 31; if (id == 0) oSmooth *= 1.9;
    if (near > 0. && oK > .5) { float wall = step(abs(oN.y), .6), at = abs(oN.x) > .7 ? oP.z : oP.x, low = 1. - smoothstep(.7, 1.75, oP.y), run = smoothstep(.55, .92, nVal(vec2(at * 9., oP.y * .7))) * smoothstep(2.3, 1.5, oP.y);
      float d = near * (wall * (.42 * low * (.35 + .9 * nVal(vec2(at * 1.1, oP.y * 2.3))) + .20 * run) + (1. - wall) * step(3.3, oP.y) * .35 * nVal(oP.xz * 1.7)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.085, .066, .050), d); oSmooth *= 1. - 1.6 * min(d, .5); } }`;
export function material(glass) {
  const wagon = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${VERT}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${MOVE}`); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCar; varying float vEnd;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (vCar > 0.) totalEmissiveRadiance += diffuseColor.rgb * vCar; else if (vCar < -.5) totalEmissiveRadiance += vEnd > 0. ? vec3(5., 4.8, 4.3) : vec3(2.2, .06, .03);'); if (!glass) sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', PYL); };
  if (!glass) return ruchomy('metro wagon', { side: THREE.DoubleSide }, wagon);
  const m = new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: 0.2, depthWrite: false, shininess: 80, side: THREE.DoubleSide }); m.onBeforeCompile = wagon;
  m.customProgramCacheKey = () => `metro wagon ${glass}`; return m;
}

// Wagony wszystkich typów: dla każdego typu dwie siatki instancji (środkowy, czołowy), osobno blacha i szyby.
export class Trains {
  // rail = wysokość główki szyny; tracks[i].side: po której stronie toru jest peron (1 = rosnące t); bez niego po zewnętrznej, jak na stacji Centrum
  constructor(group, { frame = CENTRUM_FRAME, rail = Y.rail, kierunki = ['KABATY', 'MŁOCINY'] } = {}) {
    this.f = frame; this.rail = rail; this.sets = {}; const solid = material(false), glass = material(true), n = TRAIN.cars * 2; let seed = 11;
    for (const type of Object.keys(LOOK)) this.sets[type] = [false, true].map((cab) => build(type, cab, (seed += 97), kierunki).map((geo, i) => {
      const run = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); run.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aRun', run); const o = new THREE.InstancedMesh(geo, i ? glass : solid, n); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      o.frustumCulled = false; o.count = 0; o.visible = false; o.renderOrder = i ? 3 : 0; o.name = `metro ${type}`; o.matrixAutoUpdate = false; group.add(o); return o;
    }));
    this.m = new THREE.Matrix4();
  }
  update(sim) {
    const used = new Map(); for (const t in this.sets) for (const k of [0, 1]) used.set(this.sets[t][k], 0);
    for (const q of sim.trains) {
      if (!q.on) continue; const west = (q.side ?? (q.t > 0 ? 1 : -1)) < 0;
      for (let i = 0; i < TRAIN.cars; i++) {
        const head = i === 0, tail = i === TRAIN.cars - 1, s = q.s + q.dir * (TRAIN.length / 2 - L * (i + 0.5)), pair = this.sets[q.type][head || tail ? 1 : 0], j = used.get(pair), f = q.dir * (tail ? -1 : 1);
        const [x, z] = this.f.P(s, q.t), [ax, az] = this.f.along(s), dx = ax * f, dz = az * f; this.m.set(dx, 0, -dz, x, 0, 1, 0, this.rail, dz, 0, dx, z, 0, 0, 0, 1);
        // lokalne +z wagonu: przy f = 1 to strona zachodnia (malejące t)
        const plus = f > 0 ? west : !west;
        for (const o of pair) { o.setMatrixAt(j, this.m); o.geometry.attributes.aRun.setXYZ(j, plus ? 0 : q.door, plus ? q.door : 0, head ? (q.dir > 0 ? 1 : 2) : -1); } used.set(pair, j + 1);
      }
    }
    for (const [pair, j] of used) for (const o of pair) { o.visible = j > 0; if (!j) continue; o.count = j; o.instanceMatrix.needsUpdate = true; o.geometry.attributes.aRun.needsUpdate = true; }
  }
}
