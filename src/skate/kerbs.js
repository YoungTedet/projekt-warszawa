// Krawężniki dla deski. Bez DOM. Te same linie, z których powstaje rysunek (tile.kerbs, buildKerbs w world/ground.js): lico na linii, kamień 17 cm, potem skos do poziomu chodnika.
// Tylko deska je czuje: chodzenie, auta i ludzie dalej jadą po y = 0.
import { simplify } from '../data/kerbs.js';

export const KERB = { top: 0.17, slope: 0.62, trip: 0.05, grind: 0.055, scrape: 20, slappy: 38, soft: 1.3 };
// trip: od tej wysokości blokuje kółka; grind: od tej da się po nim jechać osiami; scrape: do tylu stopni deska zsuwa się wzdłuż;
// slappy: do tylu stopni najazd w przysiadzie wchodzi w ślizg bez wyskoku; soft: wolniejsze uderzenie (m/s w poprzek) tylko zatrzymuje
const CELL = 4, key = (i, j) => i * 100003 + j;

export const readKerb = (f) => { const v = []; let X = 0, Z = 0; for (let i = 1; i < f.length; i += 4) { X += f[i]; Z += f[i + 1]; v.push([X / 100, Z / 100, f[i + 2] / 100]); } return v; };

export class Kerbs {
  constructor(tiles) {
    this.cells = new Map(); this.lines = Object.values(tiles).flatMap((t) => (t.kerbs ?? []).map(readKerb)); this.count = 0;
    for (const v of this.lines) for (let i = 1; i < v.length; i++) {
      const [ax, az, ha] = v[i - 1], [bx, bz, hb] = v[i], L = Math.hypot(bx - ax, bz - az); if (L < 0.01) continue;
      const s = { ax, az, ha, hb, L, ux: (bx - ax) / L, uz: (bz - az) / L }, m = KERB.slope; this.count++; // chodnik leży po prawej stronie odcinka, czyli w kierunku (−uz, ux)
      for (let p = Math.floor((Math.min(ax, bx) - m) / CELL); p <= Math.floor((Math.max(ax, bx) + m) / CELL); p++) for (let q = Math.floor((Math.min(az, bz) - m) / CELL); q <= Math.floor((Math.max(az, bz) + m) / CELL); q++) { const k = key(p, q); if (!this.cells.has(k)) this.cells.set(k, []); this.cells.get(k).push(s); }
    }
  }
  near(x, z) { return this.cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); }
  // Wysokość kamienia i skosu za nim; 0 na jezdni i dalej na chodniku.
  height(x, z) {
    let h = 0; const l = this.near(x, z); if (!l) return 0;
    for (const s of l) { const dx = x - s.ax, dz = z - s.az, t = dx * s.ux + dz * s.uz; if (t < -0.02 || t > s.L + 0.02) continue; const d = dz * s.ux - dx * s.uz; if (d < 0 || d > KERB.slope) continue; const H = s.ha + ((s.hb - s.ha) * Math.min(s.L, Math.max(0, t))) / s.L; h = Math.max(h, d <= KERB.top ? H : (H * (KERB.slope - d)) / (KERB.slope - KERB.top)); }
    return h;
  }
  // Czy ruch z (x0, z0) do (x1, z1) przecina lico od strony jezdni: { h, ux, uz, t, s } albo null.
  cross(x0, z0, x1, z1) {
    for (const l of new Set([this.near(x0, z0), this.near(x1, z1)])) for (const s of l ?? []) {
      const d0 = (z0 - s.az) * s.ux - (x0 - s.ax) * s.uz, d1 = (z1 - s.az) * s.ux - (x1 - s.ax) * s.uz; if (d0 >= 0 || d1 < 0) continue;
      const k = d0 / (d0 - d1), t = (x0 + (x1 - x0) * k - s.ax) * s.ux + (z0 + (z1 - z0) * k - s.az) * s.uz; if (t < -0.01 || t > s.L + 0.01) continue; return { h: s.ha + ((s.hb - s.ha) * t) / s.L, ux: s.ux, uz: s.uz, t, s };
    }
    return null;
  }
  // Krawędzie do ślizgu: odcinki pełnej wysokości, z wygładzonymi drobnymi załamaniami.
  edges() {
    const out = []; for (const v of this.lines) { let run = []; const flush = () => { if (run.length > 1) { const p = simplify(run, 0.03), len = p.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0); if (len > 1.2) for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.03) out.push({ ax: a[0], az: a[1], bx: b[0], bz: b[1], y: (a[2] + b[2]) / 2, rail: false, kerb: true }); } } run = []; }; for (const q of v) if (q[2] >= KERB.grind) run.push(q); else flush(); flush(); }
    return out;
  }
}
