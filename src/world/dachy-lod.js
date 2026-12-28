// Siatka prawdziwych dachów (data/dachy.js): połacie, szczyty i uskoki nad poziomem ścian oraz wysokość dachu w punkcie dla kominów.
import * as THREE from 'three';
import earcut from 'earcut';
import { inPolygon } from '../geo/polygon.js';
import { SURFACE } from './facade.js';
import { ROOF } from '../data/facades.js';
const MUR = [SURFACE + 13, 0, 0, 0], RAMA = new THREE.Color('#4a4d50'), SZYBA = new THREE.Color('#8fa6ae');

// Połać: pierścienie w metrach świata, normalna i kierunek okapu (wzdłuż niego układają się rzędy dachówki i rąbki blachy).
function polacie(b) {
  if (b.da.gotowe) return b.da.gotowe; const x0 = b.r[0][0] / 100, z0 = b.r[0][1] / 100;
  const L = b.da.p.map((rings) => {
    const R = rings.map((r) => { const o = []; for (let i = 0; i < r.length; i += 3) o.push([x0 + r[i] / 100, z0 + r[i + 1] / 100, r[i + 2] / 100]); return o; }), n = [0, 0, 0];
    R[0].forEach((a, i) => { const c = R[0][(i + 1) % R[0].length]; n[0] += (a[2] - c[2]) * (a[1] + c[1]); n[1] += (a[1] - c[1]) * (a[0] + c[0]); n[2] += (a[0] - c[0]) * (a[2] + c[2]); });
    const s = n[1] < 0 ? -1 : 1, l = Math.hypot(...n) || 1, N = n.map((v) => (v * s) / l), o = R[0].reduce((q, p) => [q[0] + p[0], q[1] + p[1], q[2] + p[2]], [0, 0, 0]).map((v) => v / R[0].length);
    return { R, N, spad: Math.hypot(N[0], N[2]) / Math.max(0.05, N[1]), o };
  });
  Object.defineProperty(b.da, 'gotowe', { value: L, configurable: true }); return L;
}
const przekroj = (R) => { let s = 0; R[0].forEach((a, i) => { const c = R[0][(i + 1) % R[0].length]; s += (a[0] * c[1] - c[0] * a[1]) / 2; }); return Math.abs(s); };
export const spadek = (b) => { let a = 0, s = 0; for (const q of polacie(b)) { const w = przekroj(q.R); if (q.spad > 0.09) { a += w; s += w * q.spad; } } return a ? s / a : 0; };
export const wysokoscDachu = (b) => { const L = polacie(b); return (x, z) => { const q = L.find((p) => inPolygon(x, z, p.R)); return q ? { h: Math.max(0, q.o[2] - ((x - q.o[0]) * q.N[0] + (z - q.o[1]) * q.N[2]) / q.N[1]), spad: q.spad } : { h: 0, spad: 0 }; }; };

// Ściana, nad którą dach zaczyna się wyżej niż przeważający okap, sięga do swojego okapu zamiast kończyć się ślepym pasem. Klucz `pierścień:krawędź`, n = piętra, fh = wysokość piętra, h = wysokość nad resztą ścian.
export function nadbudowa(b, rings, fh, pieter, slepa) {
  const H = wysokoscDachu(b), o = new Map();
  rings.forEach((r, ri) => r.forEach((p, i) => {
    const q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.3 || slepa(ri, i)) return; const nx = -(q[1] - p[1]) / L * 0.2, nz = (q[0] - p[0]) / L * 0.2, K = Math.max(1, Math.ceil(L / 0.6)); let m = 1e9;
    for (let k = 0; k < K && m > 0.35; k++) { const t = (k + 0.5) / K; m = Math.min(m, H(p[0] + (q[0] - p[0]) * t + nx, p[1] + (q[1] - p[1]) * t + nz).h); }
    if (m <= 0.35) return; const H1 = pieter * fh + m, n = Math.max(pieter, Math.floor(H1 / fh + (pieter < 3 ? 0.4 : 0.25))); o.set(`${ri}:${i}`, { n, fh: H1 / n, h: m, p, q });
  }));
  return o;
}
const przy = (x, z, { p, q }) => { const dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(p[0] + dx * t - x, p[1] + dz * t - z) < 0.06; };

export function dachPrawdziwy(mb, b, y, { dach, sciana, seed, face, pietra }) {
  const flat = [0, y, -1, seed], stala = mb.face;
  for (const q of polacie(b)) {
    const { R, N } = q, stromo = q.spad > 0.09; mb.face = stromo ? [face[0], Math.atan2(-N[0], N[2]), 0, 0] : face;
    const P = R.flat(), dziury = []; R.reduce((k, r) => { if (k) dziury.push(k); return k + r.length; }, 0);
    const T = earcut(P.flatMap((p) => [p[0], p[1]]), dziury.length ? dziury : undefined), V = P.map((p) => mb.vert(p[0], y + p[2], p[1], ...N, dach, ...flat));
    for (let t = 0; t < T.length; t += 3) { const [a, c, d] = [P[T[t]], P[T[t + 1]], P[T[t + 2]]], gora = (c[1] - a[1]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[1] - a[1]) > 0; if (gora) mb.tri(V[T[t]], V[T[t + 1]], V[T[t + 2]]); else mb.tri(V[T[t]], V[T[t + 2]], V[T[t + 1]]); }
  }
  mb.face = MUR; const x0 = b.r[0][0] / 100, z0 = b.r[0][1] / 100, S = b.da.s, wyzej = [...pietra.values()];
  for (let i = 0; i < S.length; i += 8) {
    const ax = x0 + S[i] / 100, az = z0 + S[i + 1] / 100, bx = x0 + S[i + 2] / 100, bz = z0 + S[i + 3] / 100, l = Math.hypot(bx - ax, bz - az); if (l < 0.01) continue; let e0 = S[i + 6], e1 = S[i + 7];
    if (!e0 && !e1 && wyzej.length) { const w = wyzej.find((v) => przy(ax, az, v) && przy(bx, bz, v)); if (w) { e0 = e1 = w.h * 100; if (Math.max(S[i + 4], S[i + 5]) - e0 < 3) continue; } }
    const n = [(bz - az) / l, 0, -(bx - ax) / l], v = (x, h, z) => mb.vert(x, y + h / 100, z, ...n, sciana, ...flat), d0 = v(ax, e0, az), g0 = v(ax, Math.max(e0, S[i + 4]), az), g1 = v(bx, Math.max(e1, S[i + 5]), bz), d1 = v(bx, e1, bz); mb.tri(d0, g0, g1); mb.tri(d0, g1, d1);
  }
  mb.face = stala;
}

// Okna w połaci i lukarny: LoD2 ich nie ma, więc są wymyślone, ale stoją równo, nad oknami, i tylko tam, gdzie się mieszczą. Zwraca zajęte miejsca [x, z, promień] dla kominów.
export function oknaWDachu(mb, b, y, { seed, face, lukarna }) {
  const zajete = [], stala = mb.face, los = (k) => { const v = Math.sin(seed * 9127.1 + k * 57.31) * 31415.927; return v - Math.floor(v); }; if (los(1) < 0.34) return zajete;
  polacie(b).forEach((q, nr) => {
    if (q.spad < 0.3 || q.spad > 1.6 || przekroj(q.R) < 16) return; const g = Math.hypot(q.N[0], q.N[2]), d = [q.N[0] / g, q.N[2] / g], t = [-d[1], d[0]], k = q.spad; // d: w dół połaci, t: wzdłuż okapu
    const U = q.R[0].map((p) => p[0] * t[0] + p[1] * t[1]), D = q.R[0].map((p) => p[0] * d[0] + p[1] * d[1]), u0 = Math.min(...U), u1 = Math.max(...U), okap = Math.max(...D), gl = okap - Math.min(...D); if (u1 - u0 < 3 || gl < 2.2) return;
    const na = (u, v) => [t[0] * u + d[0] * v, t[1] * u + d[1] * v], h = (x, z) => q.o[2] - ((x - q.o[0]) * q.N[0] + (z - q.o[1]) * q.N[2]) / q.N[1], w = (P) => P.every(([u, v]) => { const [x, z] = na(u, v); return inPolygon(x, z, q.R); });
    const buda = lukarna && k > 0.62 && gl > 3.2 && los(nr + 11) > 0.35, co = buda ? 3.4 + los(nr + 3) * 1.4 : 2.3 + los(nr + 5) * 2.2, ile = Math.min(14, Math.floor((u1 - u0 - 1.2) / co)); if (ile < 1 || (!buda && los(nr + 20) < 0.3)) return;
    for (let i = 0; i < ile; i++) {
      if (!buda && los(nr * 31 + i + 40) < 0.22) continue; const u = (u0 + u1) / 2 + (i - (ile - 1) / 2) * co;
      if (buda) {
        const v = okap - 0.75, wys = Math.min(1.9, gl * k * 0.55), tyl = (wys + 0.45) / k; if (!w([[u - 1, v], [u + 1, v], [u - 1, v - tyl], [u + 1, v - tyl]])) continue;
        const [x, z] = na(u, v); lukarna([x, z], [-t[0], -t[1]], { k: i, y: y + h(x, z) - 0.05, h: wys, fh: wys + 0.35, inset: (wys + 0.35) / k }); zajete.push([x - d[0], z - d[1], 1.9]); continue;
      }
      const sk = Math.hypot(1, k), v = okap - Math.min(gl * 0.5, 1.9 + los(nr) * 0.8), a = 0.42, l = 0.62 / sk; if (!w([[u - 0.7, v - l - 0.3], [u + 0.7, v - l - 0.3], [u - 0.7, v + l + 0.3], [u + 0.7, v + l + 0.3]])) continue;
      const rog = (du, dv, o) => { const [x, z] = na(u + du, v + dv); return [x + q.N[0] * o, y + h(x, z) + q.N[1] * o, z + q.N[2] * o]; }, plat = (P, n, col, f) => { mb.face = f; const V = P.map((p) => mb.vert(...p, ...n, col, 0, y, -1, seed)); mb.tri(V[0], V[1], V[2]); mb.tri(V[0], V[2], V[3]); };
      const R = [[-a, -l], [a, -l], [a, l], [-a, l]], T = R.map(([x, z]) => rog(x, z, 0.1)), B = R.map(([x, z]) => rog(x, z, -0.02)), W = R.map(([x, z]) => rog(x * 0.82, z * 0.86, 0.108)), znak = t[0] * d[1] - t[1] * d[0] > 0, porz = (P) => (znak ? [P[0], P[3], P[2], P[1]] : P), GL = [SURFACE + 11, 0, 0, 0];
      plat(porz(T), q.N, RAMA, GL); plat(porz(W), q.N, SZYBA, [SURFACE + ROOF.GLASS, face[1], 0, 0]);
      R.forEach((r, j) => { const m = (j + 1) % 4, n = j === 0 ? [-d[0], 0, -d[1]] : j === 1 ? [t[0], 0, t[1]] : j === 2 ? [d[0], 0, d[1]] : [-t[0], 0, -t[1]], P = [B[j], T[j], T[m], B[m]]; plat(znak ? P : [P[3], P[2], P[1], P[0]], n, RAMA, GL); });
      const [x, z] = na(u, v); zajete.push([x, z, 0.9]);
    }
  });
  mb.face = stala; return zajete;
}
