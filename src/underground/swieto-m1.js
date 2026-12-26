// Wygląd peronu M1 stacji Świętokrzyska według zdjęć: granatowy sufit, fioletowe kratownice nad krawędzią, ciemnozielona ściana zatorowa z białym pasem,
// grube słupy w jasnozielonych płytkach z kwadratem świetlówek, jasna posadzka z ciemnymi pasami i czerwonymi strzałkami do M2.
// Dane: M1P, DESC, M1COLS, M1RUNS w swieto-plan.js.
import { Mesh3, K } from './metro-mesh.js';
import { M1, Y, TOP, M1P, DESC, M1RUNS, M1COLS, M1COL_R, M1BENCHES, LIFTS } from './swieto-plan.js';
import { stairs } from './metro-build.js';
import { print, Prints } from './metro-print.js';

const B = Y.m1, H = Y.hall, { end: E, half: W, top: C, rail: R, bed: BED, track: T, wall: ZW, box: BOX } = M1P;
const c = { light: 0xa7a39c, dark: 0x4a4e52, ceil: 0x141a2c, green: 0x0e5a40, band: 0xdcdcd6, ochre: 0x8a6d2c, violet: 0x5d3a68, heather: 0x86608f, tile: 0x93ab98, end: 0xa59a98, yellow: 0xd8ab1e, orange: 0xb8401c, bed: 0x3a3430, rail: 0x8a7f76, concrete: 0x77746e, steel: 0xa3a6a8, black: 0x17181a, tube: 0xeaf0ff, step: 0x85837e, rubber: 0x1a1a1c };

export function buildM1() {
  const m = new Mesh3(M1), pr = new Prints(M1), bd = new Prints(M1), { at: U } = print(), lift = LIFTS.m1.find((l) => l.id === 'M1');
  const tunnels = DESC.map((q) => { const e = q.top + q.dir * q.run; return [Math.min(q.top, e), Math.max(q.top, e)]; }), inTunnel = (s) => tunnels.some(([a, b]) => s > a && s < b);

  // ---------- posadzka: pas ostrzegawczy przy krawędzi, w środku ciemne pola przy słupach ----------
  const cross = [-E, ...tunnels.flat(), lift.s[0], lift.s[1], E, ...M1COLS.flatMap((s) => [s - 1.15, s + 1.15])].filter((s) => Math.abs(s) <= E).sort((a, b) => a - b), floor = (s0, s1, t0, t1, col, k = K.granite, a = 0.7) => m.slab(s0, s1, t0, t1, B, col, k, a);
  for (const k of [-1, 1]) { const strip = (a, b, col, kind, z) => floor(-E, E, ...(k > 0 ? [a, b] : [-b, -a]), col, kind, z); strip(W - 0.12, W, c.yellow, K.plain, 0); strip(W - 0.75, W - 0.12, c.light); strip(W - 0.85, W - 0.75, c.ochre, K.plain, 0); strip(W - 1.35, W - 0.85, 0x8d8a84, K.dots); }
  const I = W - 1.35; for (let i = 1; i < cross.length; i++) {
    const a = cross[i - 1], b = cross[i], s = (a + b) / 2; if (b - a < 0.01) continue; const dark = M1COLS.some((q) => Math.abs(q - s) < 1.15), holes = inTunnel(s) ? BOX : s > lift.s[0] && s < lift.s[1] ? lift.t : null;
    for (const [p, q] of holes ? [[-I, holes[0]], [holes[1], I]] : dark ? [[-I, -2.9], [-2.9, 2.9], [2.9, I]] : [[-I, I]]) floor(a, b, p, q, dark && Math.abs(p) < 2.95 && Math.abs(q) < 2.95 ? c.dark : c.light);
  }
  const mark = (key, s, t, w, h) => { const u = U[key], y = B + 0.012, b = pr.p.length / 3; for (const [a, d, x, v] of [[-1, -1, u[0], u[1]], [1, -1, u[2], u[1]], [1, 1, u[2], u[3]], [-1, 1, u[0], u[3]]]) { const [X, Z] = M1.P(s + (d * h) / 2, t - (a * w) / 2); pr.p.push(X, y, Z); pr.n.push(0, 1, 0); pr.uv.push(x, v); pr.g.push(0); } pr.i.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  for (let s = -56; s < 54; s += 5.5) for (const t of [-3.75, 3.75]) mark('sw-strzałka', s, t, 0.62, 2.1);

  // ---------- krawędź, tory, ściana zatorowa ----------
  for (const k of [-1, 1]) {
    const S = (a, b) => (k > 0 ? [a, b] : [-b, -a]);
    m.wallS(k * W, -E, E, B - 0.25, B, k, 0xc9c7c0, K.concrete); m.slab(-E, E, ...S(W - 0.4, W), B - 0.25, c.concrete, K.plain, 0, -1); m.wallS(k * (W - 0.4), -E, E, BED, B - 0.25, k, 0x35302b, K.concrete);
    m.slab(-E, E, ...S(W - 0.4, ZW), BED, c.bed, K.bed, T);
    for (const d of [-0.72, 0.72]) { m.box(-E, E, k * T + d - 0.035, k * T + d + 0.035, BED + 0.12, R, c.rail, K.steel); m.box(-E, E, k * T + d - 0.17, k * T + d + 0.17, BED, BED + 0.12, 0x352c26, K.ribs, 1); }
    m.box(-E, E, ...S(ZW - 0.42, ZW - 0.2), R + 0.1, R + 0.42, c.orange, K.plain, 0, { bottom: true }); for (let s = -E + 1; s < E; s += 5) m.box(s - 0.05, s + 0.05, ...S(ZW - 0.36, ZW - 0.26), BED, R + 0.1, c.black);
    const wall = (y0, y1, col, kind = K.plain, z = 0) => m.wallS(k * ZW, -E, E, y0, y1, -k, col, kind, z);
    wall(BED, B + 0.1, 0x2c2a28, K.concrete); wall(B + 0.1, B + 1.3, c.green, K.panel, 3); wall(B + 1.3, B + 1.52, c.band); wall(B + 1.52, B + 2.75, c.green, K.panel, 3); wall(B + 2.75, B + 2.87, c.ochre); wall(B + 2.87, C, c.ceil, K.concrete);
    const side = k > 0 ? 't0' : 't1'; for (let s = -55; s < 58; s += 5.2) pr.sign(U['sw-pas'], s, k * (ZW - 0.012), B + 1.41, side, 0.17, 0.35);
    let i = 0; for (const s of [-48, -28, -8, 12, 32, 52]) { m.box(s - 2.1, s + 2.1, ...S(ZW - 0.06, ZW), B + 0.15, B + 2.6, 0x8e9294, K.steel, 0, { bottom: true }); for (const d of [-1.36, 0, 1.36]) pr.sign(U[`ekran${(i++ * 2 + (k > 0)) % 6}`], s + d, k * (ZW - 0.07), B + 1.375, side, 2.24, 0.55, 1.28); }
    // Kratownica z fioletowych rur, pod nią ciągła linia świetlówek.
    const p = (s, t, y) => m.at(s, k * t, y), a = W - 0.35, b = W + 0.45, y0 = C - 1.15, y1 = C - 0.2, rod = (A, D, r = 0.028) => m.bar(A, D, r, c.violet, K.plain, 4);
    for (const [t, y] of [[a, y1], [b, y1], [(a + b) / 2, y0]]) rod(p(-E, t, y), p(E, t, y), 0.045);
    for (let s = -E, j = 0; s < E - 0.5; s += 1.504, j++) { const n = Math.min(E, s + 1.504), q = (s + n) / 2; for (const t of [a, b]) { rod(p(s, t, y1), p(q, (a + b) / 2, y0)); rod(p(q, (a + b) / 2, y0), p(n, t, y1)); } if (j % 2) rod(p(s, a, y1), p(s, b, y1)); }
    for (let s = -E + 0.3; s < E - 2; s += 2.5) m.box(s, s + 2.32, ...S((a + b) / 2 - 0.05, (a + b) / 2 + 0.05), y0 - 0.17, y0 - 0.08, c.tube, K.glow, 1.9, { bottom: true });
  }

  // ---------- sufit; nad schodami otwarty ----------
  const cuts = [-E, ...tunnels.flat(), lift.s[0], lift.s[1], E].sort((x, y) => x - y);
  for (let i = 1; i < cuts.length; i++) { const a = cuts[i - 1], b = cuts[i], s = (a + b) / 2, hole = inTunnel(s) ? BOX : s > lift.s[0] && s < lift.s[1] ? lift.t : null; for (const [p, q] of hole ? [[-ZW, hole[0]], [hole[1], ZW]] : [[-ZW, ZW]]) m.slab(a, b, p, q, C, c.ceil, K.concrete, 0, -1); }

  // ---------- tunele schodów ----------
  for (const q of DESC) {
    const at = (u) => q.top + q.dir * u, [lo, hi] = [Math.min(at(0), at(q.run)), Math.max(at(0), at(q.run))], [w0, w1] = [BOX[0] + 0.25, BOX[1] - 0.25], [e0, e1] = q.esc, ord = (a, b) => [Math.min(a, b), Math.max(a, b)];
    for (const [o, i, k] of [[BOX[0], w0, -1], [BOX[1], w1, 1]]) { // z zewnątrz płytki, wewnątrz sięga antresoli
      m.wallS(o, lo, hi, B, C, k, c.end, K.tile, 0.3); const ya = (s) => (q.dir > 0 ? s - lo : hi - s) / q.run, low = (s) => H - (H - B) * ya(s) - 0.3, up = (s) => TOP - 0.4 - (TOP - 0.4 - C) * ya(s); m.wallS(i, lo, hi, low(lo), up(lo), -k, c.end, K.tile, 0.3, low(hi), up(hi));
      m.wallT(at(q.run), ...ord(o, i), B, C, q.dir, c.end, K.tile, 0.3);
    }
    const yt = TOP - 0.4; m.slab(lo, hi, w0, w1, q.dir > 0 ? yt : C, 0x8f8d88, K.concrete, 0, -1, q.dir > 0 ? C : yt);
    for (const u of [1.4, 4.4, 7.4, 10.4]) { const y = yt - ((yt - C) * u) / q.run - 0.1, s = at(u); m.box(s - 0.09, s + 0.09, w0 + 0.5, w1 - 0.5, y - 0.05, y + 0.03, c.tube, K.glow, 1.5, { bottom: true }); }
    // Podesty przed schodami ruchomymi.
    m.slab(...ord(at(0), at(e0)), -0.15, w1, H, 0x4e4c49, K.granite, 0.6); m.slab(...ord(at(e1), at(q.run)), -0.15, w1, B, c.light, K.granite, 0.7);
    // Balustrady: wzór ze stacji Centrum, z gumową poręczą.
    const s0 = Math.min(at(e0), at(e1)), s1 = Math.max(at(e0), at(e1)), up = q.dir < 0, ya = up ? B : H, yb = up ? H : B; m.slab(s0, s1, q.gaps[0][0], q.gaps[2][1], ya - 0.28, c.black, 0, 0, 1, yb - 0.28);
    for (const [a, b] of q.gaps) {
      m.slab(s0, s1, a, b, ya + 0.16, c.steel, K.steel, 0, 1, yb + 0.16); for (const [t, f] of [[a, -1], [b, 1]]) m.wallS(t, s0, s1, ya - 0.3, ya + 0.88, f, c.steel, K.steel, 0, yb - 0.3, yb + 0.88); m.slab(s0, s1, a, b, ya + 0.88, c.steel, K.steel, 0, 1, yb + 0.88);
      m.bar(m.at(s0, (a + b) / 2, ya + 0.95), m.at(s1, (a + b) / 2, yb + 0.95), 0.05, c.rubber, 0);
      for (const [u0, u1, y] of [[e0 - 0.75, e0, H], [e1, e1 + 0.75, B]]) { const [p, r] = ord(at(u0), at(u1)); m.box(p, r, a, b, y, y + 0.88, c.steel, K.steel); m.bar(m.at(p, (a + b) / 2, y + 0.95), m.at(r, (a + b) / 2, y + 0.95), 0.05, c.rubber, 0); }
    }
    for (const [u0, u1, y] of [[0, e0 - 0.75, H], [e1 + 0.75, q.run, B]]) for (const [a, b] of [q.gaps[0], q.gaps[2]]) m.box(...ord(at(u0), at(u1)), a, b, y - (y > B ? 0.8 : 0), y + 0.95, c.end, K.tile, 0.3);
    { const key = 'sw-antresola', h = 0.42, w = h * U[key][4], n = q.dir, y = C - 0.42, x = at(q.run) + n * 0.12; m.box(x - 0.05, x + 0.05, -w / 2, w / 2, y - h / 2 - 0.02, y + h / 2 + 0.02, c.black, K.plain, 0, { bottom: true }); pr.sign(U[key], x + n * 0.06, 0, y, n > 0 ? 's1' : 's0', h, 0.5); }
  }
  for (const r of M1RUNS) if (r.n) stairs(m, r.a, r.b, r.L, r.y0, r.y1, r.w, r.n, c.step);

  // ---------- słupy z lampami, ławki, tablice ----------
  const PIPE = 0.045, Q = 1.45, YL = C - 1.12;
  M1COLS.forEach((s, i) => {
    m.cyl(s, 0, M1COL_R, B, C, c.tile, K.tile, 0.3, 28); m.cyl(s, 0, M1COL_R + 0.015, B, B + 0.1, c.black, K.plain, 0, 28);
    for (const k of [-1, 1]) { m.box(s - Q, s + Q, k * Q - PIPE, k * Q + PIPE, YL - 0.05, YL + 0.05, c.tube, K.glow, 1.9, { bottom: true }); m.box(s + k * Q - PIPE, s + k * Q + PIPE, -Q + 0.12, Q - 0.12, YL - 0.05, YL + 0.05, c.tube, K.glow, 1.9, { bottom: true }); for (const j of [-1, 1]) m.bar(m.at(s + k * Q, j * Q, YL), m.at(s + k * 0.62, j * 0.62, YL + 0.12), 0.02, c.black, 0, 4); }
    for (const k of [-1, 1]) { const t = k * (M1COL_R + 0.05), f = k > 0 ? 't1' : 't0'; if (i % 2) { m.box(s - 0.36, s + 0.36, Math.min(t, k * 0.8), Math.max(t, k * 0.8), B + 1.68, B + 2.12, 0xb8182a, K.plain, 0, { bottom: true }); pr.sign(U['sw-m2słup'], s, t + k * 0.01, B + 1.9, f, 0.4, 0.4); } else { m.box(s - 0.82, s + 0.82, Math.min(t, k * 0.8), Math.max(t, k * 0.8), B + 2.02, B + 2.4, 0xe4e4df, K.plain, 0, { bottom: true }); pr.sign(U['sw-nazwa'], s, t + k * 0.01, B + 2.21, f, 0.34, 0.4); } }
  });
  for (const s of M1BENCHES) { m.box(s - 1, s + 1, -0.32, 0.32, B + 0.38, B + 0.45, c.heather, K.dots, 0, { bottom: true }); m.box(s - 1, s + 1, -0.03, 0.03, B + 0.45, B + 0.9, c.heather, K.dots); for (const d of [-0.8, 0.8]) m.box(s + d - 0.04, s + d + 0.04, -0.26, 0.26, B, B + 0.38, c.violet); }
  const board = (i, s, t) => { const y = C - 1.25, h = 0.62, w = h * 2.56, uv = [0.004, i ? 0.004 : 0.504, 0.996, i ? 0.496 : 0.996, 2.56]; m.box(s - 0.09, s + 0.09, t - w / 2 - 0.04, t + w / 2 + 0.04, y - h / 2 - 0.04, y + h / 2 + 0.04, c.black, 0, 0, { bottom: true }); for (const k of [-1, 1]) { bd.sign(uv, s + k * 0.1, t, y, k > 0 ? 's1' : 's0', h, 1.3, w); m.bar(m.at(s, t + k * 0.6, y + h / 2), m.at(s, t + k * 0.6, C), 0.02, c.black, 0, 4); } };
  for (const s of [-17, 19]) { board(0, s, -3.6); board(1, s, 3.6); }

  // ---------- czoła i tunele ----------
  for (const f of [-1, 1]) {
    const s = f * E, i0 = T - 2.02, y1 = B + 2.75, face = (a, b, y, z, col, k) => m.wallT(s, a, b, y, z, -f, col, k, 0.3); if (f < 0) face(-i0, i0, B, C, c.end, K.tile); else { face(-i0, -4.5, B, C, c.end, K.tile); face(4.5, i0, B, C, c.end, K.tile); face(-4.5, 4.5, B + 3, C, c.end, K.tile); } /* na południu wejście do łącznika */ for (const k of [-1, 1]) { const S = (a, b) => (k > 0 ? [a, b] : [-b, -a]); face(...S(i0, ZW), y1, C, 0x35343a, K.concrete); face(...S(W - 0.4, i0), BED, B, 0x35302b, K.concrete); }
    if (f < 0) for (const t of [-1.6, 1.6]) { m.box(Math.min(s, s - f * 0.05), Math.max(s, s - f * 0.05), t - 0.95, t + 0.95, B, B + 2.15, c.heather, K.ribs, 1); m.box(Math.min(s, s - f * 0.09), Math.max(s, s - f * 0.09), t - 0.012, t + 0.012, B, B + 2.15, c.violet); }
    for (const k of [-1, 1]) for (let j = 0; j < 5; j++) { // rura tunelu ciemnieje w głąb
      const a = s + f * j * 7, b = s + f * (j + 1) * 7, [p, q] = a < b ? [a, b] : [b, a], z = 0.5 * 0.55 ** j, dim = (h) => (Math.round(((h >> 16) & 255) * z) << 16) | (Math.round(((h >> 8) & 255) * z) << 8) | Math.round((h & 255) * z), S = (x, y) => (k > 0 ? [x, y] : [-y, -x]), L = i0, N = ZW;
      m.slab(p, q, ...S(L, N), BED, dim(c.bed), K.bed); m.slab(p, q, ...S(L, N), y1, dim(0x5a564f), K.concrete, 0, -1); m.wallS(k * L, p, q, BED, y1, k, dim(0x5a564f), K.concrete); m.wallS(k * N, p, q, BED, y1, -k, dim(0x5a564f), K.concrete);
      for (const d of [-0.72, 0.72]) m.box(p, q, k * T + d - 0.035, k * T + d + 0.035, BED + 0.02, R, dim(c.rail), K.steel); m.box(p, q, ...S(N - 0.42, N - 0.2), R + 0.1, R + 0.42, dim(c.orange)); if (j === 4) m.wallT(b, ...S(L, N), BED, y1, -f, 0x000000);
    }
  }
  return { solid: m, prints: pr, boards: bd };
}
