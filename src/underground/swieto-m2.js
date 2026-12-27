// Wygląd peronu M2 stacji Świętokrzyska i łącznika M1 – M2 według zdjęć (docs/referencje-metro-swietokrzyska.md).
// Peron: żółty falujący sufit z rusztu, okrągłe świecące wnęki, betonowe kielichy, pomarańczowa ściana z pasem wielkich liter (własny projekt), mleczny tunel schodów.
// Łącznik: czarny polerowany kamień, jasna posadzka, ukośne linie świetlówek. Dane: M2P, TUBES, BANKS, LINKRUNS w swieto-plan.js.
import { Color } from 'three';
import { Mesh3, K } from './metro-mesh.js';
import { M1, M2, Y, TOP, swieto, M2P, M2COLS, M2COL_R, M2BENCHES, ROUNDS, TUBES, BANKS, LINKRUNS } from './swieto-plan.js';
import { stairs } from './metro-build.js';
import { minus } from './swieto-build.js';
import { underground } from './plan.js';
import { print, Prints } from './metro-print.js';

const B = Y.m2, H = Y.hall, { end: E, half: W, top: C, rail: R, bed: BED, track: T, wall: ZW, door: D } = M2P;
const c = { floor: 0xc4c0b8, edge: 0xd9b321, dark: 0x5b5b5a, concrete: 0xbdbab3, yellow: new Color(1.9, 1.32, 0.05), rim: 0xffd21f, orange: new Color(1.15, 0.42, 0.012), black: 0x17181a, white: 0xf1f3f2, tube: 0xeef3ff, warm: 0xfff2cf, steel: 0xa9adaf, rubber: 0x1a1a1c, bed: 0x3a3632, rail: 0x8a7f76, stone: 0x3a3c41, wood: 0x7a5a3a, step: 0x9a9890, ceil: 0x8f8d88 };
const ord = (a, b) => [Math.min(a, b), Math.max(a, b)], round = (m, s, t, r, y, n = 28) => Array.from({ length: n }, (_, i) => m.f.P(s + Math.cos((i / n) * 6.28319) * r, t + Math.sin((i / n) * 6.28319) * r));

// Powierzchnia obrotowa: profil [[promień, y]…]; inside = widziana od środka.
function lathe(m, s, t, prof, col, k = 0, a = 0, n = 24, inside = false) {
  for (let j = 1; j < prof.length; j++) { const [r0, y0] = prof[j - 1], [r1, y1] = prof[j], L = Math.hypot(y1 - y0, r1 - r0) || 1, q = inside ? -1 : 1, ny = ((r0 - r1) / L) * q, nr = ((y1 - y0) / L) * q;
    for (let i = 0; i < n; i++) { const [p, z] = [i, i + 1].map((v) => (v / n) * 6.28319), w = (p + z) / 2, at = (v, r, y) => m.at(s + Math.cos(v) * r, t + Math.sin(v) * r, y), [ax, az] = m.f.along(s), [bx, bz] = m.f.across(s), f = Math.cos(w) * nr, g = Math.sin(w) * nr; m.quad([at(p, r0, y0), at(z, r0, y0), at(z, r1, y1), at(p, r1, y1)], [ax * f + bx * g, ny, az * f + bz * g], col, [[p * r0, y0], [z * r0, y0], [z * r1, y1], [p * r1, y1]], k, a); } }
}
// Balustrady schodów ruchomych: stalowy fartuch, gumowa poręcz, słupki na końcach.
function rails(m, b, ground) {
  const { top, L, y0, y1, gaps } = b, e = top + L;
  m.slab(top, e, b.t[0], b.t[1], y1 - 0.28, c.black, 0, 0, 1, y0 - 0.28);
  for (const [a, z] of gaps) {
    for (const [t, f] of [[a, -1], [z, 1]]) { m.wallS(t, top, e, y1 - 0.3, y1 + 0.88, f, c.steel, K.steel, 0, y0 - 0.3, y0 + 0.88); for (const [s0, s1, y] of [[top - 0.75, top, y1], [e, e + 0.75, y0]]) m.wallS(t, s0, s1, y, y + 0.88, f, c.steel, K.steel); }
    m.slab(top, e, a, z, y1 + 0.88, c.steel, K.steel, 0, 1, y0 + 0.88); m.slab(top - 0.75, top, a, z, y1 + 0.88, c.steel, K.steel); m.slab(e, e + 0.75, a, z, y0 + 0.88, c.steel, K.steel); m.wallT(top - 0.75, a, z, y1, y1 + 0.88, -1, c.steel, K.steel); m.wallT(e + 0.75, a, z, y0, y0 + 0.88, 1, c.steel, K.steel);
    for (const t of z - a > 0.4 ? [a + 0.09, z - 0.09] : [(a + z) / 2]) { m.bar(m.at(top, t, y1 + 0.95), m.at(e, t, y0 + 0.95), 0.05, c.rubber, 0); m.bar(m.at(top - 0.75, t, y1 + 0.95), m.at(top, t, y1 + 0.95), 0.05, c.rubber, 0); m.bar(m.at(e, t, y0 + 0.95), m.at(e + 0.75, t, y0 + 0.95), 0.05, c.rubber, 0); }
  }
}

export function buildM2() {
  const m = new Mesh3(M2), pr = new Prints(M2), bd = new Prints(M2), { at: U } = print();

  // ---------- posadzka, krawędź, tory ----------
  m.slab(-E, E, -W + 1.35, W - 1.35, B, c.floor, K.granite, 0.45);
  for (const k of [-1, 1]) {
    const S = (a, b) => (k > 0 ? [a, b] : [-b, -a]), strip = (a, b, col, kind, z = 0) => m.slab(-E, E, ...S(a, b), B, col, kind, z);
    strip(W - 0.1, W, c.edge, K.plain); strip(W - 0.75, W - 0.1, c.floor, K.granite, 0.45); strip(W - 0.85, W - 0.75, c.edge, K.plain); strip(W - 1.35, W - 0.85, 0xa9a69e, K.dots);
    m.wallS(k * W, -E, E, B - 0.25, B, k, 0xc9c7c0, K.concrete); m.slab(-E, E, ...S(W - 0.4, W), B - 0.25, c.concrete, K.plain, 0, -1); m.wallS(k * (W - 0.4), -E, E, BED, B - 0.25, k, 0x35302b, K.concrete); m.slab(-E, E, ...S(W - 0.4, ZW), BED, c.bed, K.bed, T);
    for (const d of [-0.72, 0.72]) { m.box(-E, E, k * T + d - 0.035, k * T + d + 0.035, BED + 0.12, R, c.rail, K.steel); m.box(-E, E, k * T + d - 0.17, k * T + d + 0.17, BED, BED + 0.12, 0x4a4742, K.ribs, 1); }
    m.box(-E, E, ...S(ZW - 0.42, ZW - 0.2), R + 0.1, R + 0.42, c.edge, K.plain, 0, { bottom: true });
    // Ściana zatorowa: pomarańczowe panele z emalii, na nich pas liter i tabliczki z nazwą.
    const side = k > 0 ? 't0' : 't1', wall = (y0, y1, col, kind = K.plain, z = 0) => m.wallS(k * ZW, -E, E, y0, y1, -k, col, kind, z); wall(BED, B + 0.1, 0x2c2a28, K.concrete); wall(B + 0.1, C + 0.4, c.orange, K.panel, 1.8);
    for (const s of [-45, -15, 15, 45]) pr.sign(U['sw-litery'], s, k * (ZW - 0.015), B + 2.2, side, 2.05, 0.3); for (let s = -55; s < 58; s += 5) pr.sign(U['sw-nazwa2'], s, k * (ZW - 0.02), B + 0.75, side, 0.22, 0.35);
    m.box(-E, E, ...S(W + 0.32, W + 0.42), C - 0.12, C - 0.02, c.tube, K.glow, 1.9, { bottom: true }); m.box(-E, E, ...S(W + 0.24, W + 0.5), C - 0.02, C + 0.1, c.white, K.plain);
  }

  // ---------- sufit: falujący ruszt z okrągłymi wnękami ----------
  const Q = 0.75, RR = 2.6, wave = (s, t) => C + 0.16 + 0.12 * Math.sin(s * 0.62) * Math.cos(t * 0.5), tubes = TUBES.map((b) => [b.shut, b.top + b.L, ...b.box]), ns = Math.round((2 * E) / Q), nt = Math.round((2 * ZW) / Q);
  for (let i = 0; i < ns; i++) for (let j = 0; j < nt; j++) {
    const s0 = -E + (i * 2 * E) / ns, s1 = -E + ((i + 1) * 2 * E) / ns, t0 = -ZW + (j * 2 * ZW) / nt, t1 = -ZW + ((j + 1) * 2 * ZW) / nt, q = [[s0, t0], [s1, t0], [s1, t1], [s0, t1]]; if (q.some(([s, t]) => ROUNDS.some((o) => Math.hypot(s - o, t) < RR))) continue;
    for (const [a, b, d, g] of minus([s0, s1, t0, t1], tubes)) { const r = [[a, d], [b, d], [b, g], [a, g]]; m.quad(r.map(([s, t]) => m.at(s, t, wave(s, t))), [0, -1, 0], c.yellow, r, K.tile, 0.15); }
  }
  for (const s of ROUNDS) { lathe(m, s, 0, [[RR, C - 0.1], [RR + 0.25, C - 0.14], [RR + 1.15, C + 0.02]], c.rim, K.glow, 0.34, 40); lathe(m, s, 0, [[RR, C - 0.1], [RR, C + 0.75]], c.rim, K.glow, 0.7, 40, true); m.area(round(m, s, 0, RR, 0, 40), C + 0.75, c.white, K.glow, 0.95, -1); }

  // ---------- kielichy ze świecącym pierścieniem, ławki, tablice ----------
  M2COLS.forEach(([s, t]) => {
    lathe(m, s, t, [[M2COL_R, B], [M2COL_R + 0.02, B + 1.6], [M2COL_R + 0.12, B + 2.5], [M2COL_R + 0.32, B + 3.15], [M2COL_R + 0.68, B + 3.62]], c.concrete, K.concrete); m.cyl(s, t, M2COL_R + 0.015, B, B + 0.1, c.steel, K.steel, 0, 24);
    m.area(round(m, s, t, 1.5, 0), C - 0.14, c.warm, K.glow, 1.15, -1); lathe(m, s, t, [[1.5, C - 0.18], [1.62, C - 0.18], [1.68, C + 0.1]], c.rim, K.glow, 0.25);
  });
  for (const s of M2BENCHES) { m.box(s - 1.1, s + 1.1, -0.3, 0.3, B + 0.37, B + 0.45, c.wood, K.plain, 0, { bottom: true }); for (const d of [-0.85, 0.85]) m.box(s + d - 0.04, s + d + 0.04, -0.26, 0.26, B, B + 0.37, c.steel, K.steel); }
  const board = (i, s, t) => { const y = C - 0.95, h = 0.62, w = h * 2.56, uv = [0.004, i ? 0.004 : 0.504, 0.996, i ? 0.496 : 0.996, 2.56]; m.box(s - 0.09, s + 0.09, t - w / 2 - 0.04, t + w / 2 + 0.04, y - h / 2 - 0.04, y + h / 2 + 0.04, c.black, 0, 0, { bottom: true }); for (const k of [-1, 1]) { bd.sign(uv, s + k * 0.1, t, y, k > 0 ? 's1' : 's0', h, 1.3, w); m.bar(m.at(s, t + k * 0.6, y + h / 2), m.at(s, t + k * 0.6, C + 0.1), 0.02, c.black, 0, 4); } };
  for (const s of [-18, 11]) { board(0, s, -3.2); board(1, s, 3.2); }
  const hang = (s, t, y, side, key, w) => { const h = w / U[key][4], n = side === 's1' ? 1 : -1; m.box(s - 0.05, s + 0.05, t - w / 2, t + w / 2, y - h / 2 - 0.02, y + h / 2 + 0.02, c.black, K.plain, 0, { bottom: true }); pr.sign(U[key], s + n * 0.06, t, y, side, h, 0.5); };

  // ---------- tunele schodów ----------
  for (const b of TUBES) {
    rails(m, b); const { top, L, box: [t0, t1], hole, cut, clear } = b, e = top + L, mid = (t0 + t1) / 2, A = (t1 - t0) / 2 - 0.02, N = 14, spring = 0.95, u0 = hole - top, rise = (u) => Math.min(3.3, clear - spring - 0.25 + Math.max(0, u - u0) * 0.4);
    // Sklepienie z mlecznych paneli: łuk eliptyczny nad stopniami, co 1,2 m stalowy szew.
    const ring = (u, k = 1) => Array.from({ length: N + 1 }, (_, i) => { const v = (i / N) * Math.PI; return [top + u, mid - Math.cos(v) * A * k, b.yAt(u) + spring + Math.sin(v) * rise(u) * k]; }), n = Math.round((L - u0) / 1.2);
    for (let j = 0; j < n; j++) { const p = ring(u0 + ((L - u0) * j) / n), q = ring(u0 + ((L - u0) * (j + 1)) / n);
      for (let i = 0; i < N; i++) { const v = ((i + 0.5) / N) * Math.PI, [x, z] = M2.across(0), g = Math.cos(v), bright = (i * 7 + j * 11) % 17 === 0 ? 1.5 : 0.52 + 0.05 * ((i * 3 + j * 5) % 4); m.quad([p[i], q[i], q[i + 1], p[i + 1]].map((o) => m.at(...o)), [x * g, -Math.sin(v), z * g], c.white, [[0, 0], [1, 0], [1, 1], [0, 1]], K.glow, bright); }
      if (j) for (let i = 0; i < N; i++) m.bar(m.at(...p[i]), m.at(...p[i + 1]), 0.012, c.steel, K.plain, 3);
    }
    for (const k of [-1, 1]) { const t = mid + k * A, y = (u) => b.yAt(u); m.wallS(t, hole, e, y(u0) - 0.3, y(u0) + spring, -k, c.white, K.panel, 1.2, y(L) - 0.3, y(L) + spring); m.bar(m.at(hole, mid + k * A * 0.72, y(u0) + spring + rise(u0) * 0.62), m.at(e, mid + k * A * 0.72, y(L) + spring + rise(L) * 0.62), 0.05, c.tube, K.glow, 4); }
    { const p = ring(L), q = p.map(([s, t, y]) => [s, t, y]), f = (o) => m.at(o[0], o[1], C + 0.35); for (let i = 0; i < N; i++) { m.quad([m.at(...q[i]), m.at(...q[i + 1]), f(q[i + 1]), f(q[i])], M2.along(0).flatMap((v, i) => (i ? [0, v] : [v])), c.white, [[0, 0], [1, 0], [1, 1], [0, 1]], K.plain); m.bar(m.at(...p[i]), m.at(...p[i + 1]), 0.06, c.rim, K.glow, 5); } } // czoło nad wylotem
    // Od strony peronu: jasne ściany pod schodami, z ekranami.
    for (const [t, k] of [[t0, -1], [t1, 1]]) { m.wallS(t, b.shut, e, B, C + 0.35, k, c.concrete, K.panel, 1.2); m.box(...ord(e, e + 0.02), ...ord(t, t - k * 0.27), B, B + 1.02, c.concrete, K.concrete); const s = top + cut + 2.4; m.box(s - 1.42, s + 1.42, ...ord(t, t + k * 0.06), B + 1.05, B + 2.55, c.black, K.plain, 0, { bottom: true }); pr.sign(U[`reklama${(TUBES.indexOf(b) * 2 + (k > 0)) % 6}`], s, t + k * 0.07, B + 1.8, k > 0 ? 't1' : 't0', 1.38, 0.8, 2.72); }
    m.wallT(b.shut, t0, t1, B, C + 0.35, -1, c.concrete, K.panel, 1.2);
    // Od strony antresoli: ściany otworu i murek.
    for (const k of [-1, 1]) { const o = k < 0 ? t0 : t1, i = k < 0 ? b.t[0] : b.t[1]; m.wallS(i, top, hole, H - 0.3, H + 1, -k, c.concrete, K.concrete, 0, b.yAt(u0) - 0.3, H + 1); m.wallS(o, top, hole, H, H + 1, k, c.concrete, K.concrete); m.slab(top, hole, ...ord(o, i), H + 1, c.steel, K.steel); m.wallT(top, ...ord(o, i), H, H + 1, -1, c.concrete, K.concrete); }
    m.box(hole, hole + 0.1, t0, t1, H - 0.4, H + 1, c.concrete, K.concrete, 0, { bottom: true }); { const p = ring(u0); for (let i = 0; i < N; i++) m.quad([m.at(...p[i]), m.at(...p[i + 1]), m.at(hole, p[i + 1][1], H - 0.05), m.at(hole, p[i][1], H - 0.05)], [-M2.along(0)[0], 0, -M2.along(0)[1]], c.concrete, [[0, 0], [1, 0], [1, 1], [0, 1]], K.concrete); }
    hang(e + 0.6, mid, B + 3.35, 's1', top < 0 ? 'sw-wyjścia5–9' : 'sw-wyjścia1–4', 3.4);
  }

  // ---------- czoła i tunele ----------
  for (const f of [-1, 1]) {
    const s = f * E, i0 = T - 2.02, y1 = B + 2.75, face = (a, b, y, z, col, k = K.panel) => m.wallT(s, a, b, y, z, -f, col, k, 1.2); if (f < 0) { face(-i0, D[0], B, C + 0.4, c.concrete); face(D[1], i0, B, C + 0.4, c.concrete); face(...D, B + 3.2, C + 0.4, c.concrete); } else face(-i0, i0, B, C + 0.4, c.concrete);
    for (const k of [-1, 1]) { const S = (a, b) => (k > 0 ? [a, b] : [-b, -a]); face(...S(i0, ZW), y1, C + 0.4, c.orange); face(...S(W - 0.4, i0), BED, B, 0x35302b, K.concrete);
      for (let j = 0; j < 5; j++) { const a = s + f * j * 7, b = s + f * (j + 1) * 7, [p, q] = ord(a, b), z = 0.5 * 0.55 ** j, dim = (h) => (Math.round(((h >> 16) & 255) * z) << 16) | (Math.round(((h >> 8) & 255) * z) << 8) | Math.round((h & 255) * z), G = 0x6a675f; m.slab(p, q, ...S(i0, ZW), BED, dim(c.bed), K.bed); m.slab(p, q, ...S(i0, ZW), y1, dim(G), K.concrete, 0, -1); m.wallS(k * i0, p, q, BED, y1, k, dim(G), K.concrete); m.wallS(k * ZW, p, q, BED, y1, -k, dim(G), K.concrete); for (const d of [-0.72, 0.72]) m.box(p, q, k * T + d - 0.035, k * T + d + 0.035, BED + 0.02, R, dim(c.rail), K.steel); if (j === 4) m.wallT(b, ...S(i0, ZW), BED, y1, -f, 0x000000); } }
  }
  hang(-E + 0.12, 0.5, B + 2.9, 's1', 'sw-doM1ł', 3.4);
  return { solid: m, prints: pr, boards: bd };
}

export function buildLink() {
  const a = new Mesh3(M1), b = new Mesh3(M2), pa = new Prints(M1), pb = new Prints(M2), { at: U } = print(), of = (F) => (F === M1 ? a : b), pieces = swieto.pieces.filter((p) => p.link);
  for (const p of pieces) { if (p.ramp) continue; const m = of(p.F), d = p.F === M1 ? 0.004 : 0; m.area(p.ring, p.y - d, c.floor, K.granite, 0.5); m.area(p.ring, p.top + d, c.ceil, K.concrete, 0, -1); }
  const q = BANKS.find((v) => v.id === 'łącznik'), e = q.top + q.L, [x0, x1] = [-5.35, 2.05];
  // Ściany z czarnego kamienia, nadproża tam, gdzie sufit opada.
  for (const w of underground().levels.walls) {
    const p = w.p, [ws, wt] = M1.ST((w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2); if (!p.link || (wt > -5.3 && wt < 2 && [71.7, e - 0.1].some((v) => Math.abs(ws - v) < 0.12))) continue; /* czoła balustrad rysuje rails */ const m = of(p.F), put = (y0, y1, col, k, z) => m.wall(w.a, w.b, w.n, y0, y1, col, k, z);
    if (w.open) { if (!w.q || w.q.lift) continue; const q = [w.q.topAt(...w.a), w.q.topAt(...w.b)]; if (Math.max(w.y1[0] - q[0], w.y1[1] - q[1]) > 0.04) put(q, w.y1, c.stone, K.granite, 0.35); continue; }
    put(w.y0.map((y) => y - 0.02), w.y0.map((y) => y + 0.14), c.steel, K.steel); put(w.y0.map((y) => y + 0.14), w.y1, c.stone, K.granite, 0.35);
  }
  // Schody ruchome między pochyłymi licami z kamienia.
  rails(a, q);
  for (const [t0, t1] of [[x0, q.t[0]], [q.t[1], x1]]) { a.slab(q.top, e, t0, t1, q.y1 + 0.88, c.dark, K.granite, 0.5, 1, q.y0 + 0.88); a.wallT(q.top, t0, t1, q.y1, q.y1 + 0.88, -1, c.stone, K.granite, 0.35); a.wallT(e, t0, t1, q.y0, q.y0 + 0.88, 1, c.stone, K.granite, 0.35); }
  a.wallS(x0, q.top, e, q.y1 + 0.8, q.y1 + 3.2, 1, c.stone, K.granite, 0.35, q.y0 + 0.8, q.y0 + 3.75); a.wallS(x1, q.top, e, q.y1 + 0.8, q.y1 + 3.2, -1, c.stone, K.granite, 0.35, q.y0 + 0.8, q.y0 + 3.75); a.slab(q.top, e, x0, x1, q.y1 + 3, c.ceil, K.concrete, 0, -1, q.y0 + 3.7);
  // Schody stałe z poręczą pośrodku szerokiego biegu i sufitem równoległym do stopni.
  for (const r of LINKRUNS) { stairs(b, r.a, r.b, r.L, r.y0, r.y1, r.w, r.n, c.step); const at = (u, y) => [r.a[0] + (r.b[0] - r.a[0]) * u, r.y0 + (r.y1 - r.y0) * u + y, r.a[1] + (r.b[1] - r.a[1]) * u]; b.bar(at(0, 0.95), at(1, 0.95), 0.022, c.steel); for (const u of [0.05, 0.95]) b.bar(at(u, 0), at(u, 0.95), 0.02, c.steel); }
  b.wallS(4.3, -85.8, -78.75, Y.link + 3.2, Y.link + 3.72, 1, c.stone, K.granite, 0.35); b.wallS(2.52, -85.8, -78.4, LINKRUNS[0].y0 + 3.4, Y.link + 3.22, 1, c.stone, K.granite, 0.35); // czoła stropu nad stopniami
  b.slab(-85.8, -78.75, 2.5, 4.3, Y.link + 3.2, c.ceil, K.concrete, 0, -1); b.slab(-78.45, -75.5, -3.4, 2.4, Y.link + 2.6, c.ceil, K.concrete, 0, -1, Y.m2 + 3.2);
  // Świetlówki: ukośne linie na suficie.
  const line = (m, A, C2) => m.bar(m.at(...A), m.at(...C2), 0.05, c.tube, K.glow, 4); const glow = (m, A, C2) => { const i = m.e.length; line(m, A, C2); for (let k = i + 3; k < m.e.length; k += 4) m.e[k] = 1.8; };
  for (const [s, t, s1, t1] of [[61.4, -4, 67.6, -1.6], [61.4, 1.2, 67.6, 3.8], [68.6, -3.2, 71.4, -0.8]]) glow(a, [s, t, Y.m1 + 2.95], [s1, t1, Y.m1 + 2.95]);
  for (const t of [-3.6, 0.3]) glow(a, [q.top, t, q.y1 + 2.92], [e, t + 0.6, q.y0 + 3.62]); for (const [s, t, s1, t1] of [[81, -4.6, 89.6, -2.4], [81, -1.2, 89.6, 1.2]]) glow(a, [s, t, Y.link + 3.62], [s1, t1, Y.link + 3.62]);
  glow(b, [-77.6, 5, Y.m1 + 2.95], [-76.8, 26, Y.m1 + 2.95]); for (const t of [-2.2, 0.8]) { glow(b, [-85, t, LINKRUNS[0].y0 + 3.35], [-79, t + 1, LINKRUNS[0].y0 + 3.35]); glow(b, [-75, t, B + 3.14], [-61, t + 1.8, B + 3.14]); }
  // Portal w czole peronu M1 i tablice.
  const hang = (F, s, t, y, side, key, w, back) => { const m = of(F), h = w / U[key][4], S = side[0] === 's', n = side[1] === '1' ? 1 : -1; m.box(...(S ? [s - 0.05, s + 0.05, t - w / 2, t + w / 2] : [s - w / 2, s + w / 2, t - 0.05, t + 0.05]), y - h / 2 - 0.02, y + h / 2 + 0.02, c.black, K.plain, 0, { bottom: true }); (F === M1 ? pa : pb).sign(U[key], S ? s + n * 0.06 : s, S ? t : t + n * 0.06, y, side, h, 0.5); if (back) (F === M1 ? pa : pb).sign(U[back], S ? s - n * 0.06 : s, S ? t : t - n * 0.06, y, side[0] + (n > 0 ? 0 : 1), h, 0.5); };
  hang(M1, 61.6, -1.6, Y.m1 + 2.6, 's0', 'sw-m2', 2.6); hang(M1, 71.2, -1.65, Y.m1 + 2.6, 's0', 'sw-m2', 2.6); hang(M1, 81, -1.65, Y.link + 3, 's1', 'sw-m1', 2.6); hang(M2, -82, 2.2, LINKRUNS[0].y0 + 2.9, 't0', 'sw-m1', 2.6); hang(M2, -75.2, 0.5, B + 2.8, 's1', 'sw-m1', 2.6, 'sw-m2'); hang(M2, -78.8, -0.5, LINKRUNS[0].y0 + 2.8, 's0', 'sw-m2', 2.6);
  return { solids: [a, b], prints: [pa, pb] };
}
