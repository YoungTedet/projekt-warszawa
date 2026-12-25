// Kabel słuchawek: dwie żyły od uszu łączą się na mostku i schodzą do kieszeni. Lina z punktów (całkowanie Verleta, stałe odcinki), bez three.js poza wektorem; działa w Node.
import * as THREE from 'three';
const UCHO = 9, DOL = 18, G = 9.8, R = 0.0016; export const PUNKTY = UCHO * 2 + DOL;
const at = (D, b, p) => { const o = b * 12; return [0, 1, 2].map((r) => D[o + r * 4] * p[0] + D[o + r * 4 + 1] * p[1] + D[o + r * 4 + 2] * p[2] + D[o + r * 4 + 3]); };
const back = (D, b, p) => { const o = b * 12, d = [0, 1, 2].map((r) => p[r] - D[o + r * 4 + 3]); return [0, 1, 2].map((c) => D[o + c] * d[0] + D[o + 4 + c] * d[1] + D[o + 8 + c] * d[2]); };

export class Kabel {
  // ucha: punkty zaczepu na głowie [lewy, prawy], mostek: spinka na zamku kurtki, kieszen: punkt na miednicy, obrys: owale tułowia [kość, y, przód, tył, bok], dlugosci: [żyła, dół] w metrach.
  constructor({ ucha, kieszen, obrys, dlugosci }) {
    Object.assign(this, { ucha, kieszen, obrys }); this.mostek = [Math.max(...obrys.filter((O) => O[0] === 2 && Math.abs(O[1] - 1.27) < 0.05).map((O) => O[2])) + 0.004, 1.265, 0.004]; this.points = Array.from({ length: PUNKTY }, () => new THREE.Vector3()); this.x = this.points.map(() => [0, 0, 0]); this.o = this.points.map(() => [0, 0, 0]); this.on = false; this.links = [];
    const [a, b] = dlugosci, row = (from, n, to, len) => { const L = len / n; for (let i = 0; i < n - 1; i++) this.links.push([from + i, from + i + 1, L]); if (to !== null) this.links.push([from + n - 1, to, L]); }, j = UCHO * 2; row(0, UCHO, j, a); row(UCHO, UCHO, j, a); row(j, DOL, null, b); this.dol = b; this.luz = b / DOL;
  }
  fixed(D) { return [[UCHO * 2, at(D, 2, this.mostek)], [0, at(D, 3, this.ucha[0])], [UCHO, at(D, 3, this.ucha[1])], [PUNKTY - 1, at(D, 0, this.kieszen)]]; }
  reset(D) { const F = this.fixed(D), line = (a, b, n, from, whole) => { for (let i = 0; i < n; i++) { const t = i / (whole ? n - 1 : n); this.x[from + i] = a.map((v, k) => v + (b[k] - v) * t); this.o[from + i] = [...this.x[from + i]]; } }; line(F[1][1], F[0][1], UCHO, 0); line(F[2][1], F[0][1], UCHO, UCHO); line(F[0][1], F[3][1], DOL, UCHO * 2, true); this.on = true; }
  update(dt, D) {
    if (!Number.isFinite(D[3])) return; const F = this.fixed(D); if (!this.on || F.some(([i, p]) => Math.hypot(p[0] - this.x[i][0], p[1] - this.x[i][1], p[2] - this.x[i][2]) > 0.6)) { this.reset(D); dt = 0.016; } if (!(dt > 0)) { this.write(); return; }
    const od = F[0][1], do_ = F[3][1], cel = Math.min(this.dol, Math.hypot(od[0] - do_[0], od[1] - do_[1], od[2] - do_[2]) * 1.1 + 0.02) / (DOL - 1); /* w przysiadzie nadmiar kabla chowa się do kieszeni */
    this.luz += (cel - this.luz) * Math.min(1, dt * 14); for (const l of this.links) if (l[0] >= UCHO * 2) l[2] = this.luz;
    const n = Math.min(3, Math.ceil(dt / 0.011)), h = Math.min(dt, 0.033) / n, keep = Math.exp(-h * 3.2), was = F.map(([i]) => [...this.x[i]]);
    for (let s = 1; s <= n; s++) {
      for (let i = 0; i < PUNKTY; i++) { const x = this.x[i], o = this.o[i]; for (let k = 0; k < 3; k++) { const v = (x[k] - o[k]) * keep; o[k] = x[k]; x[k] += v - (k === 1 ? G * h * h : 0); } }
      for (let it = 0; it < 10; it++) {
        F.forEach(([i, p], q) => { for (let k = 0; k < 3; k++) this.x[i][k] = was[q][k] + (p[k] - was[q][k]) * (s / n); });
        for (const [a, b, L] of this.links) { const A = this.x[a], B = this.x[b], d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(...d) || 1e-6; if (l <= L) continue; const e = ((l - L) / l) * 0.5; for (let k = 0; k < 3; k++) { A[k] += d[k] * e; B[k] -= d[k] * e; } }
        if (it % 3 === 2 || it === 9) for (let i = 1; i < PUNKTY - 1; i++) if (i !== UCHO && i !== UCHO * 2) this.out(D, this.x[i], i);
      }
    }
    this.write();
  }
  // Wypchnięcie poza ubranie: przekrój tułowia w wysokości punktu, liczony w układzie najbliższej kości.
  out(D, x, i = 0) {
    let best = null; for (const O of this.obrys) { const p = back(D, O[0], x), d = Math.abs(p[1] - O[1]); if (!best || d < best.d) best = { d, p, O }; } if (!best || best.d > 0.06) return;
    const { p, O } = best, a = (p[0] > 0 ? O[2] : O[3]) + 0.004, b = O[4] + 0.004, r = Math.hypot(p[0] / a, p[2] / b); if (r >= 1 && (i <= UCHO * 2 || r > 2.2)) return; const k = r < 0.05 ? null : r < 1 ? 1 / r : 1 + (1 / r - 1) * 0.3; /* dolna żyła lgnie do ubrania, zamiast wisieć pętlą w powietrzu */ if (k) { p[0] *= k; p[2] *= k; } else p[0] = a; const q = at(D, O[0], p); for (let j = 0; j < 3; j++) x[j] = q[j];
  }
  // Do rysowania łuk jest wygładzony wzdłuż każdej żyły; sama lina zostaje nietknięta.
  write() {
    const J = UCHO * 2; this.points.forEach((v, i) => v.fromArray(this.x[i]));
    for (let k = 0; k < 3; k++) for (const [from, to, end] of [[0, UCHO, J], [UCHO, J, J], [J, PUNKTY, null]]) { let px = this.points[from].x, py = this.points[from].y, pz = this.points[from].z; for (let i = from + 1; i < to; i++) { const v = this.points[i], b = i + 1 < to ? this.points[i + 1] : end === null ? null : this.points[end]; if (!b) break; const x = v.x, y = v.y, z = v.z; v.set((px + 2 * x + b.x) / 4, (py + 2 * y + b.y) / 4, (pz + 2 * z + b.z) / 4); px = x; py = y; pz = z; } }
  }
}
export { UCHO, DOL, R };
