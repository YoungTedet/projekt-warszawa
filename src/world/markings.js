// Rysowanie oznakowania poziomego: linie, strzałki, linie zatrzymania. Rozmieszczenie: src/data/markings.js. Wszystko trafia do jednej siatki „marks”.
import earcut from 'earcut';
import { ribbon, polygon } from './geometry.js';
import { unpack } from '../data/load.js';
import { LINE, ARROW } from '../data/markings.js';
import { ZNAK, PASEK, paski } from '../data/rowerowe.js';

const W = 0.14;
// Kreski `on` co `on + gap` metrów wzdłuż łamanej, przesunięte o `off` w prawo.
export function dashes(mb, pts, on, gap, width, col, off = 0, lead = 0) {
  const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const total = at.at(-1); if (!(total > 0.05)) return;
  const point = (s) => { let i = 1; while (i < at.length - 1 && at[i] < s) i++; const a = pts[i - 1], b = pts[i], L = at[i] - at[i - 1] || 1, t = (s - at[i - 1]) / L, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; return [a[0] + (b[0] - a[0]) * t - uz * off, a[1] + (b[1] - a[1]) * t + ux * off]; };
  if (!gap) { const p = [point(0)]; for (let i = 1; i < pts.length - 1; i++) if (at[i] - at[i - 1] > 0.02) p.push(point(at[i])); p.push(point(total)); ribbon(mb, p, width, col, false); return; }
  for (let s = lead; s < total - 0.2; s += on + gap) { const e = Math.min(total, s + on); if (e - s < on * 0.4) break; const p = [point(s)]; for (let i = 1; i < pts.length - 1; i++) if (at[i] > s + 0.05 && at[i] < e - 0.05) p.push(point(at[i])); p.push(point(e)); ribbon(mb, p, width, col, false); }
}
// Strzałki P-8 w układzie (u do przodu, v w prawo), 4 m długości: kierunki, grot i trzon.
const HEAD = { [ARROW.THROUGH]: [[[-2, -0.08], [0.95, -0.08], [0.95, 0.08], [-2, 0.08]], [[0.9, -0.36], [2, 0], [0.9, 0.36]]] };
const side = (k) => [[[-2, -0.08], [0.45, -0.08], [0.45, 0.08], [-2, 0.08]], [[0.0, 0], [0.45, 0.08 * k], [1.0, 0.45 * k], [0.7, 0.5 * k], [0.0, 0.08 * k]].map(([u, v], i) => (i === 0 ? [u, -0.08 * k] : [u, v])), [[0.35, 0.42 * k], [1.4, 0.42 * k], [0.95, 0.98 * k]]];
HEAD[ARROW.LEFT] = side(-1); HEAD[ARROW.RIGHT] = side(1);
HEAD[ARROW.REVERSE] = [[[-2, 0.17], [0.9, 0.17], [0.9, 0.33], [-2, 0.33]], [[0.9, 0.33], [1.25, 0.2], [1.25, -0.4], [0.9, -0.53], [0.4, -0.53], [0.4, -0.37], [0.85, -0.37], [1.0, -0.27], [1.0, 0.1], [0.9, 0.17]], [[0.5, -0.8], [0.5, -0.1], [-0.5, -0.45]]];
const LETTERS = [[[0, 0], [0, 1], [0.8, 1], [1, 0.88], [1, 0.62], [0.8, 0.5], [0, 0.5], [0.8, 0.5], [1, 0.38], [1, 0.12], [0.8, 0], [0, 0]], [[0, 1], [0, 0.15], [0.2, 0], [0.8, 0], [1, 0.15], [1, 1]], [[1, 0.88], [0.8, 1], [0.2, 1], [0, 0.88], [0, 0.62], [0.2, 0.5], [0.8, 0.5], [1, 0.38], [1, 0.12], [0.8, 0], [0.2, 0], [0, 0.12]]]; // B U S: x w prawo, y w górę

// Rower P-23 według rys. 5.2.9.1 (Dz.U. 2015 poz. 1314): 2,00 × 1,10 m w układzie jak strzałki, najpierw obrys, potem dziury. 83 trójkąty, podział liczony raz.
const ROWER = [[[1, -0.12], [0.9, -0.21], [0.17, -0.28], [0.2, -0.35], [0.17, -0.41], [-0.07, -0.52], [-0.4, -0.55], [-0.74, -0.52], [-0.92, -0.45], [-1, -0.37], [-0.96, -0.28], [-0.81, -0.2], [-0.57, -0.16], [-0.33, -0.15], [0.16, -0.23], [-0.33, -0.01], [-0.57, 0.01], [-0.6, 0.05], [-0.57, 0.16], [-0.89, 0.24], [-0.98, 0.3], [-1, 0.37], [-0.89, 0.46], [-0.64, 0.53], [-0.34, 0.55], [-0.05, 0.51], [0.17, 0.41], [0.2, 0.35], [0.18, 0.28], [0.53, 0.22], [0.86, 0.28], [0.86, 0.14], [0.82, 0.14], [0.76, 0.2], [0.65, 0.18], [0.65, -0.18], [0.84, -0.16], [0.86, -0.05], [1, -0.05]],
  [[0.5, -0.19], [0.5, 0.16], [-0.3, 0.05], [0.25, -0.21]],
  [[0.35, 0.2], [0.11, 0.24], [-0.06, 0.18], [-0.29, 0.15], [-0.3, 0.11]],
  [[0.05, -0.36], [0.02, -0.29], [-0.43, -0.36], [-0.43, -0.33], [-0.35, -0.29], [-0.07, -0.25], [-0.41, -0.2], [-0.71, -0.24], [-0.81, -0.29], [-0.85, -0.35], [-0.81, -0.41], [-0.72, -0.46], [-0.4, -0.5], [-0.09, -0.46], [0.01, -0.42]],
  [[0.05, 0.34], [0.03, 0.4], [-0.06, 0.45], [-0.38, 0.5], [-0.71, 0.46], [-0.81, 0.41], [-0.85, 0.35], [-0.77, 0.27], [-0.56, 0.21], [-0.48, 0.37], [-0.33, 0.4], [-0.3, 0.36], [-0.29, 0.2], [-0.05, 0.25]]];
const wzor = (rings) => { const v = rings.flat(), holes = []; let n = 0; for (const r of rings) { if (n) holes.push(n); n += r.length; } const t = earcut(v.flat(), holes); for (let i = 0; i < t.length; i += 3) { const [a, b, c] = [v[t[i]], v[t[i + 1]], v[t[i + 2]]]; if ((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) > 0) [t[i + 1], t[i + 2]] = [t[i + 2], t[i + 1]]; } return { v, t }; }; // trójkąty patrzą w górę
let rowerek = null;
const stempel = (mb, { v, t }, m, at, col) => { const n = mb.count; for (const [u, w] of v) { const [x, z] = at([u * m, w * m]); mb.vert(x, 0, z, 0, 1, 0, col); } for (let i = 0; i < t.length; i += 3) mb.tri(n + t[i], n + t[i + 1], n + t[i + 2]); };

export function drawMarkings(mb, tile, col, stop) { // stop(x, z, kąt, długość) rysuje linię zatrzymania
  for (const l of tile.paint ?? []) {
    const p = unpack(l.slice(1));
    if (l[0] === LINE.DOUBLE) for (const o of [-0.13, 0.13]) dashes(mb, p, 1, 0, W, col, o);
    else if (l[0] === LINE.SOLID) dashes(mb, p, 1, 0, W, col);
    else dashes(mb, p, ...{ [LINE.DASH]: [2, 4], [LINE.WARN]: [4, 2], [LINE.GUIDE]: [1, 1] }[l[0]], W, col, 0, l[0] === LINE.DASH ? 1 : 0);
  }
  const A = tile.arrows ?? [], S = tile.stops ?? [];
  for (let i = 0; i < S.length; i += 4) stop(S[i] / 100, S[i + 1] / 100, S[i + 2] / 1000, S[i + 3] / 100);
  for (let i = 0; i < A.length; i += 4) {
    const x = A[i] / 100, z = A[i + 1] / 100, a = A[i + 2] / 1000, c = Math.cos(a), s = Math.sin(a), at = ([u, v]) => [x + u * c - v * s, z + u * s + v * c];
    for (const k of [ARROW.LEFT, ARROW.THROUGH, ARROW.RIGHT, ARROW.REVERSE]) if (A[i + 3] & k) for (const f of HEAD[k]) polygon(mb, earcut, [f.map(at)], 0, col);
    if (A[i + 3] & ARROW.BUS) LETTERS.forEach((l, j) => { for (let q = 1; q < l.length; q++) ribbon(mb, [l[q - 1], l[q]].map(([p, y]) => at([(A[i + 3] & 7 ? -5.6 : -1.1) + y * 2.2, (j - 1) * 0.72 - 0.24 + p * 0.48])), 0.12, col, false); });
  }
  const R = tile.rowerowe ?? []; // drogi rowerowe: rower, strzałka mini i pasy dla pieszych (data/rowerowe.js)
  for (let i = 0; i < R.length; i += 6) {
    const x = R[i + 1] / 100, z = R[i + 2] / 100, a = R[i + 3] / 1000, c = Math.cos(a), s = Math.sin(a), at = ([u, v]) => [x + u * c - v * s, z + u * s + v * c], p = R[i + 4];
    if (R[i] === ZNAK.ROWER) stempel(mb, (rowerek ??= wzor(ROWER)), p / 1000, at, col);
    else if (R[i] === ZNAK.STRZALKA) for (const f of HEAD[ARROW.THROUGH]) polygon(mb, earcut, [f.map(([u, v]) => at([(u * p) / 1000, (v * p) / 1000]))], 0, col);
    else for (const v of paski(R[i + 5] / 100)) ribbon(mb, [at([-p / 200, v]), at([p / 200, v])], PASEK, col, false);
  }
}
