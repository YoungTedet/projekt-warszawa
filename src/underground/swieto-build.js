// Wygląd antresoli i zejść stacji Świętokrzyska: ciemny kamień, czarny bazalt, betonowe kielichy, szklane ścianki z żółtym pasem, świecące ściany z reklamami.
// Dane: swieto-plan.js, klocki: metro-mesh.js. Zdjęcia, z których pochodzi opis: docs/referencje-metro-swietokrzyska.md.
import { Mesh3, K } from './metro-mesh.js';
import { M1, M2, Y, TOP, swieto, ENTRANCES, GATES, GATE, GLASS, LIFTS, HOLES, COLS, COL_R, CORES, SHOPS, TICKETS, BENCHES, SPOTS, WALL_LIGHTS } from './swieto-plan.js';
import { stairs } from './metro-build.js';
import { underground } from './plan.js';
import { print, Prints } from './metro-print.js';
import { Witryny } from './witryny.js';

const H = Y.hall;
const C = { floor: 0x4e4c49, light: 0x8d8b86, basalt: 0x3b3c40, ceil: 0x8f8d88, strip: 0x4b4b4c, concrete: 0xa5a29b, stone: 0x8b8984, step: 0x85837e, steel: 0xa3a6a8, dark: 0x1d1e20, yellow: 0xe0b41c, glow: 0xfff1d8, glass: 0xc4d2d2, wood: 0x6d4a30 };

export function buildSwieto() {
  const a = new Mesh3(M1), b = new Mesh3(M2), ga = new Mesh3(M1), gb = new Mesh3(M2), pa = new Prints(M1), pb = new Prints(M2), shops = new Witryny(), { at: U } = print();
  const of = (F) => (F === M1 ? a : b), gl = (F) => (F === M1 ? ga : gb), pr = (F) => (F === M1 ? pa : pb), drop = (F) => (F === M1 ? 0.004 : 0); // osie M1 i M2 mają różne płyty: na styku jedna leży 4 mm niżej

  // ---------- posadzki, sufity, stropy biegów ----------
  const cuts = [...HOLES, ...LIFTS.m2.filter((l) => l.stops[0].y < H).map((l) => [...l.s, ...l.t])]; // nad schodami i windami do M2 posadzki nie ma
  for (const p of swieto.pieces) {
    if (p.lift || p.shaft || p.m1 || p.own) continue; const m = of(p.F), d = drop(p.F), r = p.ramp;
    if (!r) { const hit = p.F === M2 && p.y === H ? cuts.filter((q) => q[0] < p.st[1] && q[1] > p.st[0] && q[2] < p.st[3] && q[3] > p.st[2]) : []; if (hit.length) for (const q of minus(p.st, hit)) m.slab(...q, p.y - d, C.floor, K.granite, 0.6); else m.area(p.ring, p.y - d, /spocznik/.test(p.id) ? C.step : C.floor, K.granite, 0.6); if (!p.sky) m.area(p.ring, p.top + d, C.ceil, K.concrete, 0, -1); continue; }
    if (p.sky) continue; const dx = r.hi[0] - r.lo[0], dz = r.hi[1] - r.lo[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, h = p.w / 2, at = (e, k, y) => [e[0] - uz * h * k, y + p.clear, e[1] + ux * h * k], k = (r.y1 - p.y) / L;
    m.quad([at(r.lo, -1, p.y), at(r.hi, -1, r.y1), at(r.hi, 1, r.y1), at(r.lo, 1, p.y)], [ux * k, -1, uz * k], C.ceil, [[0, 0], [L, 0], [L, p.w], [0, p.w]], K.concrete);
  }
  // Chropowate pasy akustyczne między rzędami lamp i oczka lamp.
  const strip = (F, s0, s1, t0, t1) => of(F).box(s0, s1, t0, t1, TOP - 0.05, TOP - 0.005, C.strip, K.bed, 0, { bottom: true, top: false });
  for (const [t0, t1] of [[-10.4, -9.1], [-7, -6.6], [-4.4, -1.2], [1.2, 4.4], [6.7, 7.3], [10.1, 10.9]]) { strip(M2, -54, -22.5, t0, t1); strip(M2, -91.5, -55.5, t0, t1); } for (const [t0, t1] of [[-4, -1.2], [1.2, 3.2]]) strip(M2, 5, 47, t0, t1); strip(M1, -51, 59, -9, -8);
  for (const [F, s, t] of SPOTS) { const [x, z] = F.P(s, t), c = (r) => Array.from({ length: 10 }, (_, i) => [x + Math.cos(i * 0.6283) * r, z + Math.sin(i * 0.6283) * r]); of(F).area(c(0.27), TOP - 0.052, C.dark, K.plain, 0, -1); of(F).area(c(0.21), TOP - 0.056, C.glow, K.glow, 1.7, -1); }

  // ---------- ściany ----------
  for (const w of underground().levels.walls) {
    const p = w.p; if (!p.id.startsWith('swieto ') || p.m1 || p.own) continue; const m = of(p.F), stair = p.id.startsWith('swieto wejście'), top = p.sky ? [0, 0] : w.y1, put = (y0, y1, c, k, z) => m.wall(w.a, w.b, w.n, y0, y1, c, k, z);
    if (w.open) { // nadproże nad niższym przejściem
      if (!w.q || w.q.lift || w.q.sky) continue; const q = [w.q.topAt(...w.a), w.q.topAt(...w.b)]; if (Math.max(top[0] - q[0], top[1] - q[1]) > 0.04) put(q, top, stair ? C.concrete : C.basalt, stair ? K.concrete : K.plain, 0);
      else if (p.ramp && Math.max(q[0] - top[0], q[1] - top[1]) > 0.04) m.wall(w.a, w.b, [-w.n[0], -w.n[1]], top, q, C.concrete, K.concrete, 0); // bieg zachodzi na korytarz, więc korytarz nie ma tu swojej krawędzi: czoło stropu rysuje bieg
      if (p.sky) parapet(m, w); continue;
    }
    if (stair) { const lo = w.y0.map((y) => y - 0.25), s = [Math.min(lo[0] + 1.35, top[0]), Math.min(lo[1] + 1.35, top[1])]; put(lo, s, C.stone, K.panel, 1.2); put(s, top, C.concrete, K.concrete); if (p.sky) parapet(m, w); } else { const v = (h) => [H + h, H + h]; put(v(-0.02), v(0.16), C.dark, K.plain); put(v(0.16), top, C.basalt, K.panel, 1.2); }
  }
  // Murek na chodniku: na zewnątrz ściany szybu, żeby otwór miał kamienną krawędź.
  function parapet(m, w) {
    const o = (q, d) => [q[0] - w.n[0] * d, q[1] - w.n[1] * d], h = 1.02, T = 0.2, A = w.a, B = w.b, L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 0.05) return;
    m.wall(A, B, w.n, [0, 0], [h, h], C.stone, K.concrete); m.wall(o(A, T), o(B, T), [-w.n[0], -w.n[1]], [0, 0], [h, h], C.stone, K.concrete);
    const [p, q, r, s] = [A, B, o(B, T), o(A, T)]; m.quad([p, q, r, s].map(([x, z]) => [x, h, z]), [0, 1, 0], C.light, [[0, 0], [L, 0], [L, T], [0, T]], K.plain);
    const ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L; m.wall(A, o(A, T), [-ux, -uz], [0, 0], [h, h], C.stone, K.plain); m.wall(B, o(B, T), [ux, uz], [0, 0], [h, h], C.stone, K.plain);
  }

  // ---------- schody ----------
  for (const e of ENTRANCES) for (const r of e.runs) {
    stairs(of(e.F), r.a, r.b, r.L, r.y0, r.y1, e.w, r.n, C.step);
    if (e.w > 4) { const q = (u, y) => [r.a[0] + ((r.b[0] - r.a[0]) * u) / r.L, r.y0 + ((r.y1 - r.y0) * u) / r.L + y, r.a[1] + ((r.b[1] - r.a[1]) * u) / r.L]; for (const h of [0.95, 0.68]) of(e.F).bar(q(0, h), q(r.L, h), 0.022, C.steel); for (let i = 0; i < 3; i++) { const u = (r.L * (i + 0.5)) / 3; of(e.F).bar(q(u, 0), q(u, 0.95), 0.02, C.steel); } } // poręcz pośrodku szerokich zejść
  }
  for (const [e, s, t, y] of WALL_LIGHTS) { const l = 0.55, d = e.dir[0] ? [l, 0.05] : [0.05, l]; of(e.F).box(s - d[0], s + d[0], t - d[1], t + d[1], y - 0.05, y + 0.05, C.glow, K.glow, 1.5, { bottom: true }); }

  // ---------- szkło i bramki ----------
  const pane = (F, A, B) => { // tafle ze stalowymi słupkami i żółtym pasem na wysokości oczu
    const m = of(F), g = gl(F), p = F.P(...A), q = F.P(...B), L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / L, (q[0] - p[0]) / L], k = Math.max(1, Math.round(L / 1.6)), at = (u, y, o = 0) => [p[0] + ((q[0] - p[0]) * u) / L + n[0] * o, H + y, p[1] + ((q[1] - p[1]) * u) / L + n[1] * o], uv = [[0, 0], [0, 0], [0, 0], [0, 0]];
    for (let i = 0; i <= k; i++) m.bar(at((L * i) / k, 0), at((L * i) / k, 2.4), 0.03, C.steel); for (const y of [0.05, 2.4]) m.bar(at(0, y), at(L, y), 0.03, C.steel);
    g.quad([at(0, 0.08), at(L, 0.08), at(L, 2.37), at(0, 2.37)], [n[0], 0, n[1]], C.glass, uv); for (const s of [-1, 1]) m.quad([at(0, 1.34, s * 0.012), at(L, 1.34, s * 0.012), at(L, 1.5, s * 0.012), at(0, 1.5, s * 0.012)], [n[0] * s, 0, n[1] * s], C.yellow, uv);
  };
  for (const [F, A, B] of GLASS) pane(F, A, B);
  for (const q of GATES) {
    const m = of(q.F), h = GATE.half, d = GATE.body / 2, put = (l0, l1, u0, u1, y0, y1, c, k = 0, z = 0) => m.box(...(q.axis === 's' ? [u0, u1, l0, l1] : [l0, l1, u0, u1]), H + y0, H + y1, c, k, z, { bottom: true });
    for (const c of q.bodies) { put(c - d, c + d, q.at - h, q.at + h, 0, 0.94, C.steel, K.steel); put(c - d - 0.01, c + d + 0.01, q.at - h - 0.02, q.at + h + 0.02, 0.94, GATE.h, C.dark); for (const e of [-1, 1]) { const u = q.at + e * (h - 0.16), v = q.at + e * (h + 0.005); put(c - 0.07, c + 0.07, u - 0.09, u + 0.09, GATE.h, GATE.h + 0.02, C.yellow); put(c - 0.05, c + 0.05, v - 0.004, v + 0.004, 0.7, 0.8, 0x35d06a, K.glow, 0.9); } }
    for (const [l0, l1] of q.glass) pane(q.F, q.axis === 's' ? [q.at, l0] : [l0, q.at], q.axis === 's' ? [q.at, l1] : [l1, q.at]);
  }

  // ---------- słupy kielichowe i trzony ----------
  const lathe = (m, s, t, prof, n = 18) => { const [x, z] = m.f.P(s, t); for (let j = 1; j < prof.length; j++) { const [r0, y0] = prof[j - 1], [r1, y1] = prof[j], ny = (r0 - r1) / Math.hypot(y1 - y0, r1 - r0), nr = (y1 - y0) / Math.hypot(y1 - y0, r1 - r0); for (let i = 0; i < n; i++) { const [p, q] = [i, i + 1].map((v) => (v / n) * Math.PI * 2), c = (p + q) / 2, at = (v, r, y) => [x + Math.cos(v) * r, y, z + Math.sin(v) * r]; m.quad([at(p, r0, y0), at(q, r0, y0), at(q, r1, y1), at(p, r1, y1)], [Math.cos(c) * nr, ny, Math.sin(c) * nr], C.concrete, [[p * r0, y0], [q * r0, y0], [q * r0, y1], [p * r0, y1]], K.concrete); } } };
  for (const [s, t] of COLS) { lathe(b, s, t, [[COL_R, H], [COL_R, TOP - 1], [COL_R + 0.1, TOP - 0.62], [COL_R + 0.36, TOP - 0.26], [COL_R + 0.85, TOP - 0.05]]); b.cyl(s, t, COL_R + 0.02, H, H + 0.14, C.dark, K.plain, 0, 18); }
  for (const [F, ...q] of CORES) of(F).box(...q, H, TOP, C.concrete, K.concrete, 0, { top: false });

  // ---------- windy ----------
  for (const l of [...LIFTS.m1, ...LIFTS.m2]) { // betonowy szyb z otworem drzwi na każdym poziomie pod ziemią
    const roof = l.stops.at(-1).y === 0 ? -0.01 : TOP, m = of(l.F), g = gl(l.F), [s0, s1] = l.s, [t0, t1] = l.t, lo = l.stops[0].y - 0.6, md = l.mid[1];
    m.slab(s0, s1, t0, t1, lo, C.dark); for (const t of [t0 - 0.1, t1]) m.box(s0, s1, t, t + 0.1, lo, roof, C.concrete, K.concrete, 0, { top: false });
    for (const [side, e, f] of [['s0', s0, -1], ['s1', s1, 1]]) {
      const put = (a, b, y0, y1, c, k) => m.box(Math.min(e, e + f * 0.1), Math.max(e, e + f * 0.1), a, b, y0, y1, c, k, 0, { top: false, bottom: true }); let y = lo;
      for (const q of l.stops.filter((v) => v.door === side && v.y < -1)) {
        put(t0 - 0.1, t1 + 0.1, y, q.y, C.concrete, K.concrete); for (const [a, b] of [[t0 - 0.1, md - 0.6], [md + 0.6, t1 + 0.1]]) put(a, b, q.y, q.y + 2.3, C.steel, K.steel); g.wallT(e, md - 0.6, md + 0.6, q.y + 2.2, q.y + 2.3, f, C.glass); y = q.y + 2.3;
        m.box(e + f * 0.12 - 0.02, e + f * 0.12 + 0.02, md + 0.72, md + 0.84, q.y + 1, q.y + 1.22, C.dark); pr(l.F).sign(U.winda, e + f * 0.115, md, q.y + 2.62, side, 0.46, 0.35);
      }
      put(t0 - 0.1, t1 + 0.1, y, roof, C.concrete, K.concrete);
    }
  }

  // ---------- lokale, reklamy, automaty, ławki ----------
  SHOPS.forEach(([F, , t, s0, s1, side, name, i], nr) => { // side = strona, z której się patrzy: 1 = większe t
    const y1 = H + 2.6, k = side, [A, B] = [F.P(s0, t + k * 0.03), F.P(s1, t + k * 0.03)], [nx, nz] = F.across(0), n = [-(B[1] - A[1]), B[0] - A[0]], flip = n[0] * nx * k + n[1] * nz * k < 0, parts = Math.max(3, Math.round((s1 - s0) / 1.7));
    shops.add(...(flip ? [B, A] : [A, B]), H, y1, name, { parts, door: Math.floor(parts / 2), nr: nr + 11, frame: 0x2b2d30 }); pr(F).sign(U[`szyld${i}`], (s0 + s1) / 2, t + k * 0.05, y1 + 0.2, k > 0 ? 't1' : 't0', 0.36, 0.45);
  });
  const lit = (F, s, t, side, w, h, i, y = 1.45) => { const m = of(F), n = side[1] === '1' ? 1 : -1, S = side[0] === 's', x = S ? [s, s + n * 0.07] : [s - w / 2 - 0.08, s + w / 2 + 0.08], z = S ? [t - w / 2 - 0.08, t + w / 2 + 0.08] : [t, t + n * 0.07]; m.box(Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z), H + y - h / 2 - 0.08, H + y + h / 2 + 0.08, C.dark, K.plain, 0, { bottom: true }); pr(F).sign(U[`${w > h ? 'reklama' : 'ekran'}${i % 6}`], S ? s + n * 0.08 : s, S ? t : t + n * 0.08, H + y, side, h, 0.8, w); };
  [[M2, -48, -10.9, 't1'], [M2, -37, -10.9, 't1'], [M2, -25, -10.9, 't1'], [M2, -48, 11.4, 't0'], [M2, -39, 11.4, 't0'], [M2, -28, 11.4, 't0'], [M2, -86, -22.3, 't1'], [M2, 12, 9.4, 't0'], [M2, 12, -6.9, 't1']].forEach((q, i) => lit(...q, 3.4, 1.65, i));
  [[M1, -46, -11.4, 't1'], [M1, -34, -11.4, 't1'], [M1, -18, -11.4, 't1'], [M1, 6, -11.4, 't1'], [M1, 14, -11.4, 't1'], [M1, 28, -11.4, 't1'], [M1, 40, -11.4, 't1'], [M1, 52, -11.4, 't1'], [M2, -86.3, 18, 's1'], [M2, -86.3, 22, 's1'], [M2, -75.9, 20, 's0'], [M2, -16.8, 18, 's0'], [M2, -21.7, 21, 's1'], [M2, -59.7, -20, 's1'], [M2, -54.6, -27, 's0'], [M2, -20, -0.3, 's1'], [M2, -25.3, -0.3, 's0']].forEach((q, i) => lit(...q, 1.15, 1.95, i));
  for (const [F, s, t, k] of TICKETS) { of(F).box(s - 0.48, s + 0.48, t - 0.33, t + 0.33, H, H + 1.85, 0x8c8f92, K.steel); pr(F).sign(U.bilety, s, t + k * 0.335, H + 1.05, k > 0 ? 't1' : 't0', 1.5, 0.35, 0.93); }
  for (const [F, s, t] of BENCHES) { of(F).box(s - 1, s + 1, t - 0.25, t + 0.25, H + 0.36, H + 0.45, C.wood, K.plain, 0, { bottom: true }); for (const d of [-0.8, 0.8]) of(F).box(s + d - 0.05, s + d + 0.05, t - 0.22, t + 0.22, H, H + 0.36, C.steel, K.steel); }

  // ---------- tablice ----------
  for (const [nr, F, s, t, side] of [[1, M2, -19.3, 11.32, 't0'], [2, M2, 1.86, 13.75, 's0'], [3, M2, 4.04, -9.3, 's0'], [4, M2, -3.25, -10.56, 't1'], [5, M2, -57.15, -10.8, 't1'], [6, M2, -92.4, -17.2, 's1'], [7, M2, -92.8, 31.1, 's1'], [8, M2, -66.8, 34.3, 't0'], [9, M1, -55.8, -11.3, 't1']]) hang(F, s, t, side, `sw-wyjście${nr}`, 1.9);
  for (const [F, s, t, side, key] of [[M1, -53, 0.2, 's0', 'sw-m1'], [M1, 60.3, 5.8, 's1', 'sw-m1'], [M1, 60.3, -2.6, 's1', 'sw-m1'], [M1, -47.1, -5.6, 't0', 'sw-m1'], [M2, -68, -6.3, 't0', 'sw-m2'], [M2, -68, 5.9, 't1', 'sw-m2'], [M2, -4.1, -3.7, 't0', 'sw-m2'], [M2, -4.1, 2.3, 't1', 'sw-m2']]) hang(F, s, t, side, key, 2.6);
  hang(M2, -81, 11, 't0', 'sw-doM1', 3.2); hang(M2, -81, 26.8, 't1', 'sw-doM2', 3.2);
  function hang(F, s, t, side, key, w) { const h = w / U[key][4], y = TOP - 0.12 - h / 2, S = side[0] === 's', n = side[1] === '1' ? 1 : -1, d = 0.05; of(F).box(...(S ? [s - d, s + d, t - w / 2, t + w / 2] : [s - w / 2, s + w / 2, t - d, t + d]), y - h / 2 - 0.02, y + h / 2 + 0.02, C.dark, K.plain, 0, { bottom: true }); pr(F).sign(U[key], S ? s + n * (d + 0.01) : s, S ? t : t + n * (d + 0.01), y, side, h, 0.5); }

  return { solid: join(b, a), glass: join(gb, ga), prints: [pa, pb], shops };
}
// Prostokąt bez podanych prostokątów, jako lista prostokątów.
export function minus(box, holes) { let out = [box]; for (const [a, b, c, d] of holes) out = out.flatMap(([s0, s1, t0, t1]) => (a >= s1 || b <= s0 || c >= t1 || d <= t0 ? [[s0, s1, t0, t1]] : [[s0, a, t0, t1], [b, s1, t0, t1], [Math.max(s0, a), Math.min(s1, b), t0, c], [Math.max(s0, a), Math.min(s1, b), d, t1]].filter((q) => q[1] - q[0] > 0.01 && q[3] - q[2] > 0.01))); return out; }
// Dokleja drugą siatkę do pierwszej: wierzchołki są już w metrach świata, więc osie nie grają roli.
function join(m, o) { const n = m.count, add = (x, y) => { for (const v of y) x.push(v); }; for (const k of ['p', 'n', 'c', 'e']) add(m[k], o[k]); for (const i of o.i) m.i.push(i + n); return m; }
