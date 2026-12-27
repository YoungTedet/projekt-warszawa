// Płytki z wypustkami dla niewidomych pod kółkami deski. Bez DOM i three.js. Te same miejsca, które rysują ground.js (pasy przed przejściami, `tile.tact`, i ścieżka prowadząca, `tile.guide`),
// surface.js (żółty pas na peronach tramwajowych) i metro-build.js (pas przy krawędzi peronu metra).
import { readSlabs } from '../data/props.js';
import { SZER } from '../data/sciezka.js';
import { ST, Y } from '../underground/metro-frame.js';

export const WYPUSTKI = 0.0667; // odstęp wypustek w metrach
const PAS = 0.8, PERON = [0.66, 1.06], METRO = { s: [0.3, 128], t: [5.62, 6.22] }, CELL = 8, key = (i, j) => i * 100003 + j;

export class Plytki {
  constructor(tiles) {
    this.cells = new Map(); this.ile = 0;
    const put = (x0, z0, x1, z1, q) => { this.ile++; for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const k = key(i, j); if (!this.cells.has(k)) this.cells.set(k, []); this.cells.get(k).push(q); } };
    for (const t of Object.values(tiles)) {
      for (const [l, W] of [[t.tact, PAS / 2], [t.guide, SZER / 2]]) for (let i = 0; i < (l?.length ?? 0); i += 4) { const x = l[i] / 100, z = l[i + 1] / 100, a = l[i + 2] / 1000, L = l[i + 3] / 200, r = Math.hypot(L, W); put(x - r, z - r, x + r, z + r, { x, z, ux: Math.cos(a), uz: Math.sin(a), u0: -L, u1: L, d0: -W, d1: W, y: 0 }); }
      const slabs = readSlabs(t.slabs); (t.slabs ?? []).forEach((s, n) => { // pas biegnie wzdłuż krawędzi przy torze; `w` = środek peronu, żeby wiedzieć, z której strony leży
        const R = slabs[n].ring, cx = R.reduce((m, p) => m + p[0], 0) / R.length, cz = R.reduce((m, p) => m + p[1], 0) / R.length;
        for (const e of s.e ?? []) { const p = R[e], q = R[(e + 1) % R.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L, k = (cz - p[1]) * ux - (cx - p[0]) * uz > 0 ? 1 : -1, [a, b] = k > 0 ? PERON : [-PERON[1], -PERON[0]];
          put(Math.min(p[0], q[0]) - 1.1, Math.min(p[1], q[1]) - 1.1, Math.max(p[0], q[0]) + 1.1, Math.max(p[1], q[1]) + 1.1, { x: p[0], z: p[1], ux, uz, u0: 0, u1: L, d0: a, d1: b, y: slabs[n].h }); }
      });
    }
  }
  // Czy w tym miejscu, na wysokości y, leżą wypustki.
  at(x, z, y = 0) {
    if (y < Y.platform + 1) { if (Math.abs(y - Y.platform) > 0.1) return false; const [s, t] = ST(x, z), a = Math.abs(t); return s > METRO.s[0] && s < METRO.s[1] && a > METRO.t[0] && a < METRO.t[1]; }
    for (const q of this.cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []) { if (Math.abs(y - q.y) > 0.13) continue; const dx = x - q.x, dz = z - q.z, u = dx * q.ux + dz * q.uz, d = dz * q.ux - dx * q.uz; if (u > q.u0 && u < q.u1 && d > q.d0 && d < q.d1) return true; }
    return false;
  }
}
