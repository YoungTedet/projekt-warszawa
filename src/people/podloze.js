// Na czym stoi człowiek: jezdnia, torowisko, przejście. Bez three.js; czytają to piesi, sceny i scripts/traffic-test.mjs.
import { pitY } from '../landmarks/patelnia.js';

export const FREE = 0, STREET = 1, YARD = 2, TRACK = 3; // chodnik, jezdnia, droga wewnętrzna (tag m), torowisko
const C = 8, key = (i, j) => (i + 4096) * 8192 + j + 4096;
const FINE = 0.5, NF = C / FINE, SAFE = 0.3; // drobna siatka: pola 0,5 m, w których na pewno jest chodnik (także z zapasem do 0,3 m)
const boxed = (r) => { r.x0 = r.z0 = Infinity; r.x1 = r.z1 = -Infinity; for (const [x, z] of r) { r.x0 = Math.min(r.x0, x); r.x1 = Math.max(r.x1, x); r.z0 = Math.min(r.z0, z); r.z1 = Math.max(r.z1, z); } return r; }, inBox = (r, x, z, m = 0) => x >= r.x0 - m && x <= r.x1 + m && z >= r.z0 - m && z <= r.z1 + m;
const nearEdge = (r, x, z, m) => { for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [ax, az] = r[j], dx = r[i][0] - ax, dz = r[i][1] - az, q = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / q)); if ((x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2 < m * m) return true; } return false; };
// To samo co inRing, ale na zwartej tablicy liczb zapamiętanej przy pierścieniu.
const inside = (r, x, z) => { const F = (r.nums ??= Float64Array.from([].concat(...r))); let c = false; for (let i = 0, n = F.length, j = n - 2; i < n; j = i, i += 2) { const zi = F[i + 1], zj = F[j + 1]; if (zi > z !== zj > z && x < ((F[j] - F[i]) * (z - zi)) / (zj - zi) + F[i]) c = !c; } return c; };
const DRY = { sure: 1, seg: [], fill: [], slab: [] }, ROAD = { sure: 3, seg: [], fill: [], slab: [] };
export class Ground {
  static of(city) { return (city.ground ??= new Ground(city)); }
  constructor(city) {
    this.cells = new Map(); this.decks = city.lowPaths?.length > 0;
    const put = (p, half, kind, flat = 0) => { for (let i = 2; i < p.length; i += 2) {
      const s = { ax: p[i - 2] / 100, az: p[i - 1] / 100, bx: p[i] / 100, bz: p[i + 1] / 100, half, kind, a: flat & 1 && i === 2, b: flat & 2 && i === p.length - 2 }, R = half + 0.6, x0 = Math.floor((Math.min(s.ax, s.bx) - R) / C), x1 = Math.floor((Math.max(s.ax, s.bx) + R) / C), z0 = Math.floor((Math.min(s.az, s.bz) - R) / C), z1 = Math.floor((Math.max(s.az, s.bz) + R) / C);
      s.dx = s.bx - s.ax; s.dz = s.bz - s.az; s.q = s.dx * s.dx + s.dz * s.dz; if (!(s.q > 1e-6)) continue; const L = Math.sqrt(s.q);
      for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const mx = (i + 0.5) * C - s.ax, mz = (j + 0.5) * C - s.az; if (Math.abs(mz * s.dx - mx * s.dz) / L > R + C * 0.71) continue; this.cell(i, j).seg.push(s); }
    } };
    for (const t of Object.values(city.tiles)) {
      for (const r of t.roads) if (!r.up) put(r.p, r.w / 200, r.m ? YARD : STREET, r.f ?? 0);
      for (const r of t.rails) put(r, 1.25, TRACK); // skrajnia wagonu
      for (const p of t.paths) if (p.x && p.k === 'f') put(p.p, p.w / 200 + 0.45, -1);
      for (const s of t.slabs ?? []) { const r = []; for (let i = 0; i < s.r.length; i += 2) r.push([s.r[i] / 100, s.r[i + 1] / 100]); r.h = s.h / 100; this.area(r, 'slab'); }
      for (const f of t.fillers ?? []) { const l = f.r ?? f, r = []; if (!Array.isArray(l) || typeof l[0] !== 'number') continue; for (let i = 0; i < l.length; i += 2) r.push([l[i] / 100, l[i + 1] / 100]); if (r.length > 2) this.area(r, 'fill'); }
    }
  }
  cell(i, j) { const k = key(i, j); let c = this.cells.get(k); if (!c) this.cells.set(k, (c = { seg: [], slab: [], fill: [], spots: null })); return c; }
  area(r, what) { boxed(r); const M = what === 'fill' ? 0.5 : 0, X = r.map((p) => p[0]), Z = r.map((p) => p[1]), xs = [Math.min(...X) - M, Math.max(...X) + M], zs = [Math.min(...Z) - M, Math.max(...Z) + M]; for (let i = Math.floor(Math.min(...xs) / C); i <= Math.floor(Math.max(...xs) / C); i++) for (let j = Math.floor(Math.min(...zs) / C); j <= Math.floor(Math.max(...zs) / C); j++) this.cell(i, j)[what].push(r); }
  // Łata asfaltu w szczelinie między jezdnią a chodnikiem należy do najbliższej drogi.
  nearest(r) { const x = r.reduce((s, p) => s + p[0], 0) / r.length, z = r.reduce((s, p) => s + p[1], 0) / r.length, c = this.cells.get(key(Math.floor(x / C), Math.floor(z / C))); let best = 1e9, kind = STREET; for (const s of c?.seg ?? []) { if (s.kind !== STREET && s.kind !== YARD) continue; const t = Math.max(0, Math.min(1, ((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.q)), d = Math.hypot(x - s.ax - s.dx * t, z - s.az - s.dz * t) - s.half; if (d < best) { best = d; kind = s.kind; } } return kind; }
  // Wysokość peronu pod punktem (0 poza peronem).
  height(x, z) { const c = this.cells.get(key(Math.floor(x / C), Math.floor(z / C))); if (!c || !c.slab.length) return 0; for (const r of this.spot(c, x, z).slab) if (inBox(r, x, z) && inside(r, x, z)) return r.h; return 0; }
  // Pole 0,5 m pod punktem, policzone raz: `sure` 1 = na pewno chodnik dalej niż SAFE od jezdni, torów i łat asfaltu, 3 = na pewno środek jezdni bez pasów i peronu, 2 = trzeba sprawdzić,
  // ale tylko to, co do tego pola sięga: `seg`, `fill` (z zapasem SAFE) i `slab`.
  spot(c, x, z) {
    const i = Math.floor(x / FINE), j = Math.floor(z / FINE), k = (((j % NF) + NF) % NF) * NF + (((i % NF) + NF) % NF), S = (c.spots ??= new Array(NF * NF).fill(null)); if (S[k]) return S[k];
    const X = (i + 0.5) * FINE, Z = (j + 0.5) * FINE, H = FINE * Math.SQRT1_2 + 0.001, M = SAFE + H, touch = (r, m) => inBox(r, X, Z, m) && (inside(r, X, Z) || nearEdge(r, X, Z, m));
    const seg = c.seg.filter((s) => this.off(s, X, Z) <= s.half + (s.kind > 0 ? M : H)), slab = c.slab.filter((r) => touch(r, H)), fill = c.fill.filter((r) => touch(r, M));
    const dry = !fill.length && !seg.some((s) => s.kind > 0), street = !slab.length && !seg.some((s) => s.kind < 0) && seg.some((s) => s.kind === STREET && !s.a && !s.b && this.off(s, X, Z) <= s.half - H);
    return (S[k] = !slab.length && dry ? DRY : !slab.length && street ? ROAD : { sure: dry ? 1 : 2, seg, fill, slab });
  }
  off(s, x, z) { const t = Math.max(0, Math.min(1, ((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.q)); return Math.hypot(x - s.ax - s.dx * t, z - s.az - s.dz * t); }
  // Rodzaj podłoża pod punktem; `m` poszerza jezdnię (dodatnie = trzymaj się dalej od krawężnika). Na pasach, peronie i pod ziemią jest FREE.
  at(x, z, m = 0, zebra = true) {
    const c = this.cells.get(key(Math.floor(x / C), Math.floor(z / C))); if (!c) return FREE; const near = m >= 0 && m <= SAFE, q = near ? this.spot(c, x, z) : c; if (q.sure === 1) return FREE; if (q.sure === 3) return this.decks && pitY(x, z) < -0.5 ? FREE : STREET; let kind = FREE;
    for (const s of q.seg) {
      const u = ((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.q; if ((s.a && u < 0) || (s.b && u > 1)) continue; const t = u < 0 ? 0 : u > 1 ? 1 : u, ex = x - s.ax - s.dx * t, ez = z - s.az - s.dz * t, R = s.half + (s.kind > 0 ? m : 0); if (R <= 0 || ex * ex + ez * ez > R * R) continue;
      if (s.kind < 0) { if (zebra) return FREE; } else if (kind === FREE || s.kind === STREET || (s.kind === TRACK && kind === YARD)) kind = s.kind;
    }
    if (kind === FREE) for (const r of q.fill) if (inBox(r, x, z, Math.max(0, m)) && (inside(r, x, z) || (m > 0 && nearEdge(r, x, z, m)))) { kind = r.kind ??= this.nearest(r); break; }
    if (kind !== FREE) for (const r of q.slab) if (inBox(r, x, z) && inside(r, x, z)) return FREE;
    return kind && this.decks && pitY(x, z) < -0.5 ? FREE : kind;
  }
}
