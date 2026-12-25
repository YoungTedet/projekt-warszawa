// Druga siatka detali, do 70 m od gracza: rury spustowe, wejścia (stopień, kinkiety), skrzynki gazowe, kratki, parapety od podwórka, a w kwartale także okna trzeciego i czwartego piętra.
// Wyłącza się razem z teksturami (uTex = 0), więc na niskich ustawieniach wygląd się nie zmienia. Rury stoją dokładnie tam, gdzie shader maluje je z daleka: los daje lot() z okna.js.
import * as THREE from 'three';
import { ERA } from '../data/facades.js';
import { worldUniforms } from './shared.js';
import { detail, opening, tools } from './detal.js';
import { lot, PIPE } from './okna.js';

const AT = 70, HIGH = 13.5, c = (...a) => new THREE.Color(...a), frac = (v) => v - Math.floor(v);
const STONE = c(0.30, 0.285, 0.26), IRON = c(0.055, 0.055, 0.06), VENT = c(0.03, 0.03, 0.03), GREY = c(0.36, 0.37, 0.36), GAS = c(0.42, 0.33, 0.07), GLOBE = c(0.80, 0.74, 0.60), ZINC = [c(0.165, 0.17, 0.176), c(0.30, 0.31, 0.32)];

function pipe(tl, t, lo, hi, col, foot) {
  const { quad, box, tx, tz, nx, nz } = tl, { r, off } = PIPE, N = 5;
  for (let i = 0; i < N; i++) {
    const a = -1.75 + (3.5 * i) / N, b = a + 3.5 / N, m = (a + b) / 2, sm = Math.sin(m), cm = Math.cos(m), n = [tx * sm + nx * cm, 0, tz * sm + nz * cm], P = (q, y, o = 0) => [t + r * Math.sin(q), y, off + o + r * Math.cos(q)], y = foot ? lo + 0.30 : lo;
    quad([P(a, y), P(a, hi), P(b, hi), P(b, y)], n, col); if (foot) quad([P(a, lo + 0.08, 0.13), P(a, y), P(b, y), P(b, lo + 0.08, 0.13)], n, col); // wylewka odchodzi od ściany
  }
  for (let y = lo + 1.2; y < hi - 0.3; y += 2.1) box(t - r - 0.018, t + r + 0.018, y, y + 0.04, off + r + 0.012, col, { ends: false, under: false });
}

function sconce(tl, t, y, flat) {
  const { quad, box, F, A, B } = tl, glow = Array(4).fill([flat[0], flat[1], -2, flat[3]]), x0 = t - 0.065, x1 = t + 0.065, o0 = 0.10, o1 = 0.23, y1 = y + 0.22;
  box(t - 0.05, t + 0.05, y - 0.02, y + 0.26, 0.025, IRON); box(t - 0.012, t + 0.012, y + 0.27, y + 0.295, 0.17, IRON); // płytka i ramię
  quad([[x0, y, o1], [x0, y1, o1], [x1, y1, o1], [x1, y, o1]], F, GLOBE, glow); quad([[x0, y, o0], [x0, y1, o0], [x0, y1, o1], [x0, y, o1]], A, GLOBE, glow); quad([[x1, y, o1], [x1, y1, o1], [x1, y1, o0], [x1, y, o0]], B, GLOBE, glow);
  box(x0 - 0.015, x1 + 0.015, y1, y1 + 0.05, o1 + 0.015, IRON, { from: o0 - 0.015 }); box(x0 - 0.01, x1 + 0.01, y - 0.025, y, o1 + 0.01, IRON, { from: o0 - 0.01 });
}

// w jak w detail(), a do tego: kind 1 ulica albo 2 podwórko, quarter = ściana w obszarze z drobiazgami.
export function closeup(mb, w) {
  const { p, q, ua, ub, bw, fh, era, seed, y0, iv, mark, finish, floors, kind, quarter } = w, L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (!era || L < 1.2 || ub - ua < 0.8 || bw < 1 || finish > 4.5) return;
  const tx = (q[0] - p[0]) / L, tz = (q[1] - p[1]) / L, nx = tz, nz = -tx, flat = [0, y0, -1, seed], tl = { ...tools(mb, w, { p, q, L, tx, tz, nx, nz, flat }), tx, tz, nx, nz }, { box } = tl, yard = kind === 2, look = frac(seed * 23.7);
  const T = (k) => (k - ua) * bw, first = Math.ceil(ua - 0.01), last = Math.floor(ub + 0.01) - 1, g = (k) => mark?.get(k) ?? 0, free = (lo, hi) => { for (let k = 0; k < iv.length; k += 2) if (iv[k] <= lo + 0.01 && iv[k + 1] >= hi - 0.01) return true; return false; };
  mb.face = [0, 0, 0, 0]; const top = y0 + floors * fh, busy = (k) => g(k) > 0.5 && g(k) < 3.5, piped = new Set();

  // --- rury spustowe na granicach przęseł ---
  const own = quarter && (era === ERA.TENEMENT || era === ERA.BLOCK), taken = (t) => own && ((L > 9 && t < 0.9) || (L > 26 && Math.abs(t - L / 2) < bw * 0.6)); // tu rurę daje już drobiazgi.js
  if (era < 3.5) for (let k = first; k <= last + 1; k++) {
    if (taken(T(k)) || !(lot(k, seed) > (yard ? PIPE.yard : PIPE.street))) continue; piped.add(k);
    const t = Math.min(L - 0.14, Math.max(0.14, T(k))), low = busy(k - 1) || busy(k) ? y0 + fh + 0.25 : y0, col = ZINC[lot(k + PIPE.tone, seed) > 0.5 ? 1 : 0]; // nad lokalem i bramą rura wchodzi w mur
    for (let i = 0; i < iv.length; i += 2) { const lo = Math.max(low, iv[i]), hi = Math.min(top - 0.05, iv[i + 1]); if (hi - lo > 0.8) pipe(tl, t, lo, hi, col, lo < 0.1); }
  }

  // --- wejścia; miary otworu jak w cityWall, obramienie, daszek, domofon i numer daje signs.js ---
  if (y0 < 0.1) for (let k = first; k <= last; k++) if (g(k) === 3 && free(0.1, 2.4)) {
    const gate = era === ERA.TENEMENT && !yard, half = yard || era === ERA.UTILITY ? 0.575 : gate ? 1.1 : 0.85, t = T(k + 0.5);
    if (gate) box(t - half, t + half, 0, 0.04, 0.20, STONE, { under: false }); else box(Math.max(0, t - half - 0.22), Math.min(L, t + half + 0.22), 0, 0.14, 0.30, STONE, { under: false });
    if (yard || era === ERA.UTILITY) continue;
    for (const s of gate ? [-1, 1] : [1]) { const x = t + s * (half + (gate ? 0.40 : 0.42)); if (x > 0.2 && x < L - 0.2 && !(g(k + s) > 0.5 && g(k + s) < 2.5)) sconce(tl, x, 2.12, flat); }
  }

  // --- skrzynki gazowe i kratki wentylacyjne między oknami parteru ---
  if (y0 < 0.1 && era < 3.5 && bw > 1.9) for (let k = first + 1; k <= last; k++) {
    if (busy(k - 1) || busy(k) || piped.has(k) || !free(0.1, 1.6)) continue; const r = lot(k + 900, seed), t = T(k);
    if (r > 0.90) { const col = r > 0.95 ? GAS : GREY; box(t - 0.25, t + 0.25, 0.62, 1.24, 0.11, col); box(t - 0.225, t + 0.225, 0.645, 1.215, 0.12, col.clone().multiplyScalar(1.12)); for (let i = 0; i < 3; i++) box(t - 0.12, t + 0.12, 1.10 + i * 0.032, 1.114 + i * 0.032, 0.123, VENT, { ends: false, under: false, over: false }); box(t + 0.16, t + 0.185, 0.88, 0.96, 0.135, IRON); }
    else if (r < 0.10) { box(t - 0.11, t + 0.11, 0.84, 1.06, 0.065, GREY); for (let i = 0; i < 4; i++) box(t - 0.09, t + 0.09, 0.868 + i * 0.045, 0.888 + i * 0.045, 0.068, VENT, { ends: false, under: false, over: false }); }
  }

  // --- parapety od podwórka; zamurowane okno też mogło zachować parapet ---
  if (yard && quarter) {
    const col = c(0.17, 0.165, 0.16).multiplyScalar(frac(look * 9) > 0.5 ? 1 : 2.6), sill = (t, a, y) => { if (free(y - 0.1, y + 0.4)) box(t - a - 0.10, t + a + 0.10, y - 0.07, y, 0.09, col); };
    for (let k = first; k <= last; k++) { const t = T(k + 0.5);
      if (g(k) === 3) { for (let n = 0; n < floors - 1 && (n + 0.94) * fh < HIGH; n++) sill(t, Math.min(0.95, bw - 0.36) / 2, y0 + (n + 0.94) * fh); continue; } // okna klatki leżą na półpiętrach
      if (g(k) === 4) continue; // balkon ma okno do podłogi
      for (let f = 0; f < floors && f * fh + 1 < HIGH; f++) { if (!f && busy(k)) continue; const o = opening(era, look, bw, fh, !f, f > floors - 1.5, false); if (!o) break; const old = era < 2.5; sill(t, old ? Math.min(1.06, bw - 0.36) / 2 : o.a, y0 + f * fh + (old ? (f ? 0.27 : 0.31) * fh : o.y0)); }
    }
  }
  if (!yard && quarter) detail(mb, w, 8, HIGH); // dalszy ciąg opasek, gzymsów i parapetów z detal.js
}

export function closeMesh(geometry, material) {
  const m = new THREE.Mesh(geometry, material); m.name = 'przyziemie'; m.castShadow = m.receiveShadow = true; m.boundingSphere = geometry.boundingSphere;
  m.userData.lod = { get at() { return worldUniforms.uTex.value > 0.5 ? AT : -1e9; }, near: geometry, far: null, own: true }; return m; // własny zasięg: shader chowa malowaną rurę dokładnie tam, gdzie stoi prawdziwa
}
