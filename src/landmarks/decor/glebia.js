// Prawdziwa głębia elewacji blisko gracza: pasy i filary wysunięte przed szybę, ościeża, ramy okien i parapety.
// Układ pól jest ten sam co w shaderze skórki (przęsło, kondygnacja, lo, hi, fx), więc z daleka siatka znika, a wzór zostaje w tym samym miejscu.
// Parametry w skórce (landmarks/marszalkowska.js): deep wysunięcie filarów w metrach, band wysunięcie pasów (domyślnie deep), major co który filar jest grubszy,
// fh do jakiej wysokości nad ziemią robić ramy, w RIBBON pełne pola losuje ten sam skrót co w shaderze, frame barwa ramy, sill barwa parapetu, tr wysokość poprzeczki 0…1, clear(x, z) → true tam, gdzie wisi reklama i głębi ma nie być.
import * as THREE from 'three';
import { MODE } from '../skorki.js';

export const DEEP_AT = 110; // z tej odległości (m) siatka się pojawia
const col = (c) => new THREE.Color(c), fr = (v) => v - Math.floor(v);
const h21 = (x, y) => { x = fr(x * 0.1031); y = fr(y * 0.1173); const d = x * (y + 33.33) + y * (x + 33.33); x += d; y += d; return fr((x + y) * x * 7.13); }; // to samo co h21 w decor/skorki.js

// e: { A, B: końce ściany [x, z], n: normalna [x, z], l: długość, ua, ub: numery przęseł, a, b: dół i góra, b0: poziom 0, fl: kondygnacja, c0, c1: czy narożnik wypukły i też głęboki }
export function relief(mb, e, o) {
  const { A, B, n, l, ua, ub, a, b, b0, fl } = e, d = o.deep, dh = o.band ?? d, fx = o.fx, bay = l / Math.max(1e-6, ub - ua), S = { ...o, mode: MODE.DEEP, gap: 0 }, R = { ...S, gap: 1 };
  if (l < 0.5 || ub - ua < 0.2) return;
  const T = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], U = (t) => ua + t / bay, P = (t, y, k) => [A[0] + T[0] * t + n[0] * k, y, A[1] + T[1] * t + n[1] * k];
  const face = (q, N, spec, pc) => { // q: cztery punkty [t, y, wysunięcie, jasność]; kolejność dobiera się sama do normalnej
    const w = q.map(([t, y, k]) => P(t, y, k)), x = [0, 1, 2].map((i) => w[1][i] - w[0][i]), y = [0, 1, 2].map((i) => w[2][i] - w[0][i]), c = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
    const id = q.map(([t, h, , s = 1], i) => mb.vert(w[i], N, U(t), (h - b0) / fl, { ...spec, pc: { r: pc.r * s, g: pc.g * s, b: pc.b * s } }));
    if (c[0] * N[0] + c[1] * N[1] + c[2] * N[2] > 0) { mb.tri(id[0], id[1], id[2]); mb.tri(id[0], id[2], id[3]); } else { mb.tri(id[0], id[2], id[1]); mb.tri(id[0], id[3], id[2]); }
  };
  const F = [n[0], 0, n[1]], L = [-T[0], 0, -T[1]], Rr = [T[0], 0, T[1]], UP = [0, 1, 0], DN = [0, -1, 0], pc = o.pc, D = 0.55; // D: przyciemnienie ościeża przy szybie
  const front = (t0, t1, y0, y1, k, spec, c) => face([[t0, y0, k], [t0, y1, k], [t1, y1, k], [t1, y0, k]], F, spec, c);
  const flat = (t0, t1, y, k0, k1, N, spec, c, s = D) => face([[t0, y, k0, s], [t1, y, k0, s], [t1, y, k1], [t0, y, k1]], N, spec, c);
  const side = (t, y0, y1, k0, k1, N, spec, c, s = D) => face([[t, y0, k0, s], [t, y1, k0, s], [t, y1, k1], [t, y0, k1]], N, spec, c);
  const bar = (t0, t1, y0, y1, k, c, v) => { front(t0, t1, y0, y1, k, R, c); if (v) { side(t0, y0, y1, 0, k, L, R, c, 0.7); side(t1, y0, y1, 0, k, Rr, R, c, 0.7); } else { flat(t0, t1, y1, 0, k, UP, R, c, 0.7); flat(t0, t1, y0, 0, k, DN, R, c, 0.7); } };
  // Odcinki bez reklam: ciągi przęseł, w których nie ma przeszkody.
  const i0 = Math.floor(ua + 1e-4), i1 = Math.ceil(ub - 1e-4), t = (u) => Math.min(l, Math.max(0, (u - ua) * bay)), free = (i) => !o.clear || ![0.02, 0.5, 0.98].some((q) => { const p = P(t(i + q), 0, 0); return o.clear(p[0], p[2]); });
  const runs = []; for (let i = i0; i < i1; i++) if (free(i)) { const r = runs.at(-1); if (r && r[1] === i) r[1] = i + 1; else runs.push([i, i + 1]); }
  const rows = []; for (let r = Math.floor((a - b0) / fl) - 1; b0 + r * fl < b; r++) { const y0 = Math.max(a, b0 + (r + o.lo) * fl), y1 = Math.min(b, b0 + (r + o.hi) * fl); if (y1 - y0 > 0.25) rows.push([y0, y1, r]); }
  if (!rows.length) return;
  for (const [ra, rb] of runs) {
    const open0 = ra === i0 && e.c0, open1 = rb === i1 && e.c1, h0 = t(ra) - (open0 ? dh : 0), h1 = t(rb) + (open1 ? dh : 0);
    // pasy między oknami: lico, spód (nadproże) i wierzch (parapet)
    let y = a; for (let k = 0; k <= rows.length; k++) { const top = k < rows.length ? rows[k][0] : b; if (top - y > 0.01) { front(h0, h1, y, top, dh, S, pc); if (y > a + 0.01) flat(h0, h1, y, 0, dh, DN, S, pc); if (top < b - 0.01) flat(h0, h1, top, 0, dh, UP, S, pc); if (!open0) side(h0, y, top, 0, dh, L, S, pc); if (!open1) side(h1, y, top, 0, dh, Rr, S, pc); } if (k < rows.length) y = rows[k][1]; }
    // filary: gdy pasy są równie głębokie, tylko w świetle okien, inaczej na całą wysokość
    const spans = d > dh + 0.01 ? [[a, b]] : rows;
    for (let i = ra; i <= rb; i++) {
      const big = o.major && (i - i0) % o.major === 0, w = big ? fx * 1.5 : fx, k = big ? d : o.major ? d * 0.6 : d, p0 = i === ra ? t(ra) - (open0 ? k : 0) : t(i - w), p1 = i === rb ? t(rb) + (open1 ? k : 0) : t(i + w); if (p1 - p0 < 0.015) continue;
      for (const [y0, y1] of spans) { front(p0, p1, y0, y1, k, S, pc); if (!(i === ra && open0)) side(p0, y0, y1, 0, k, L, S, pc); if (!(i === rb && open1)) side(p1, y0, y1, 0, k, Rr, S, pc); }
    }
    const full = (i, r) => o.mode === MODE.RIBBON && o.gap > 0 && h21(i + o.seed * 917, r + o.seed * 917) <= o.gap;
    if (o.mode === MODE.RIBBON && o.gap > 0) for (let i = ra; i < rb; i++) for (const [y0, y1, r] of rows) if (full(i, r)) { const w0 = t(i + fx), w1 = t(i + 1 - fx); if (w1 - w0 > 0.05) front(w0, w1, y0, y1, d, S, pc); }
    if (!o.fr) continue;
    // ramy: obwód, środkowy słupek, poprzeczka; parapet z blachy wystaje przed ścianę
    for (let i = ra; i < rb; i++) { const w0 = t(i + fx), w1 = t(i + 1 - fx), f = 0.06; if (w1 - w0 < 0.4) continue;
      for (const [y0, y1, r] of rows) { if (y0 > (o.fh ?? 1e9) || full(i, r)) continue;
        bar(w0, w0 + f, y0, y1, 0.05, o.fr, 1); bar(w1 - f, w1, y0, y1, 0.05, o.fr, 1); bar(w0 + f, w1 - f, y0, y0 + f, 0.05, o.fr, 0); bar(w0 + f, w1 - f, y1 - f, y1, 0.05, o.fr, 0);
        if (o.mode === MODE.PUNCH && w1 - w0 > 1) { const m = (w0 + w1) / 2; bar(m - 0.045, m + 0.045, y0 + f, y1 - f, 0.06, o.fr, 1); }
        if (o.tr) { const h = y0 + (y1 - y0) * o.tr; bar(w0 + f, w1 - f, h - 0.03, h + 0.03, 0.045, o.fr, 0); }
        if (o.si) { const q0 = w0 - 0.04, q1 = w1 + 0.04, h = y0 + 0.03, k = dh + 0.06; face([[q0, h + 0.02, 0.04], [q1, h + 0.02, 0.04], [q1, h, k], [q0, h, k]], UP, R, o.si); front(q0, q1, y0 - 0.02, h, k, R, o.si); flat(q0, q1, y0 - 0.02, dh, k, DN, R, o.si, 0.6); }
      } }
  }
}
export const dress = (o) => ({ ...o, fr: o.frame === undefined ? null : col(o.frame), si: o.sill === undefined ? null : col(o.sill) });
