// Wygląd stacji Centrum: ściany, posadzki, sufity, tory, słupy, galerie, balustrady, tablice i wyposażenie. Dane: metro-plan.js, klocki: metro-mesh.js.
// Zwraca zwykłe zbiory wierzchołków: `solid` (wspólny materiał), `glass` (szkło), `prints` (atlas) i `boards` (tablice odjazdów)
// oraz `parts`: wyposażenie w dwóch wersjach (detale.js), dokładne modele są w metro-modele.js. Nadruki i szkło obie wersje mają wspólne.
import { Mesh3, K } from './metro-mesh.js';
import { P, ST, Y, along, across } from './metro-frame.js';
import { station, RUNS, BANKS, COLS, COL_T, COL_R, HALL_COLS, GATES, GATE, LIFTS, SHAFTS, BENCHES, TICKETS, BINS, WALL, GAL, BRIDGE, EDGE, WELL_ROOMS, RED_WALLS, PAVILION_WELLS } from './metro-plan.js';
import { underground } from './plan.js';
import { print, Prints } from './metro-print.js';
import { Witryny } from './witryny.js';
import { Fit, Parts } from './detale.js';
import * as M from './metro-modele.js';

// Branże lokali 0–6 z `SHOPS` w metro-print.js: od słowa zależy towar za szybą.
const LOKAL = ['Papiernia', 'Telefony', 'Księgarnia', 'Bank', 'Kwiaty', 'Krawiec', 'Optyk'];
const A = Y.gallery, B = Y.platform, G = Y.grid, N = Y.navy, BED = Y.bed, UNDER = A - 0.4;
// Barwy ze zdjęć z 2025 i 2026 r.
const C = {
  granite: 0xa39c8f, dark: 0x35312c, yellow: 0xc79a34, brown: 0x7a4632, beige: 0xb7a48c, pink: 0xb59a86, sand: 0xae9368, tan: 0xae8038, brick: 0xab8a76, white: 0xcdc8bb, navy: 0x14205c, pier: 0x232c55, black: 0x0b0b14,
  steel: 0xa3a6a8, panel: 0x9a9da3, door: 0xd9a21a, ochre: 0x9c7444, band: 0x9a6b52, frame: 0xa3282c, orange: 0xc2481c, rail: 0x8a7f76, bed: 0x4a4038, line: 0xd9a92c, tactile: 0xb4ab9a, concrete: 0xa8a293, step: 0x9b958a, rubber: 0x18181a, red: 0xb3242c,
};
const E = 107.5, HB = 8.6; // koniec pustki nad torami i krawędź galerii
// Pustka nad torami: między galeriami, bez łącznika, ze ściętymi narożnikami.
export function inVoid(s, t) { const a = Math.abs(t); return s > 3 && s < E && a < HB && !(s > BRIDGE[0] && s < BRIDGE[1]) && a < 5.2 + (s - 3) && a < 5.2 + (E - s); }
const VOID_EDGES = [ // [s, t] → [s, t], pustka po lewej lub prawej; liczone znakiem
  [[3, -5.2], [3, 5.2]], [[3, 5.2], [6.4, HB]], [[3, -5.2], [6.4, -HB]], [[6.4, HB], [BRIDGE[0], HB]], [[6.4, -HB], [BRIDGE[0], -HB]], [[BRIDGE[0], -HB], [BRIDGE[0], HB]], [[BRIDGE[1], -HB], [BRIDGE[1], HB]],
  [[BRIDGE[1], HB], [104.1, HB]], [[BRIDGE[1], -HB], [104.1, -HB]], [[104.1, HB], [E, 5.2]], [[104.1, -HB], [E, -5.2]], [[E, -5.2], [E, 5.2]],
];

// Schody stałe z prawdziwych stopni: od a (dół) do b (góra) w metrach świata.
export function stairs(m, a, b, L, y0, y1, w, n, col = C.step, D = null) {
  const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, h = w / 2, at = (u, v, y) => [a[0] + ux * u - uz * v, y, a[1] + uz * u + ux * v], d = L / n, r = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    const y = y0 + (i + 1) * r, u = i * d, edge = i === 0 || i === n - 1;
    m.quad([at(u, -h, y - r), at(u, h, y - r), at(u, h, y), at(u, -h, y)], [-ux, 0, -uz], col, [[-h, 0], [h, 0], [h, r], [-h, r]], K.granite);
    m.quad([at(u + 0.05, -h, y), at(u + d, -h, y), at(u + d, h, y), at(u + 0.05, h, y)], [0, 1, 0], col, [[u, -h], [u + d, -h], [u + d, h], [u, h]], K.granite);
    m.quad([at(u, -h, y), at(u + 0.05, -h, y), at(u + 0.05, h, y), at(u, h, y)], [0, 1, 0], edge ? C.line : C.dark, [[0, 0], [0, 0], [0, 0], [0, 0]]);
  }
  const posts = Array.from({ length: 4 }, (_, i) => (L * (i + 0.15)) / 3.3); // poręcze na dwóch wysokościach
  const low = (q) => { for (const k of [-1, 1]) { for (const e of [0.95, 0.68]) q.bar(at(0, k * (h - 0.08), y0 + e), at(L, k * (h - 0.08), y1 + e), 0.022, C.steel); for (const u of posts) { const y = y0 + ((y1 - y0) * u) / L; q.bar(at(u, k * (h - 0.08), y), at(u, k * (h - 0.08), y + 0.95), 0.018, C.steel); } } };
  if (D) D.put(at(L / 2, 0, (y0 + y1) / 2), low, (q) => { const f = new Fit(q, [a[0], 0, a[1]], [ux, uz]); for (const k of [-1, 1]) M.handrail(f, k * (h - 0.08), 0, y0, L, y1, { posts }); }); else low(m);
}

export function buildStation() {
  const m = new Mesh3(), g = new Mesh3(), { at: U, ads } = print(), pr = new Prints(), shops = new Witryny(), bd = new Prints(), all = underground().levels.walls, D = new Parts(32);
  // Para modeli w punkcie (s, t, y). `U`, `V`: osie przedmiotu w świecie; bez nich u biegnie wzdłuż torów, a v w bok.
  const pair = (s, t, y, low, high, U = along(s), V = across(s)) => D.put(m.at(s, t, y), low, (q) => high(new Fit(q, m.at(s, t, y), U, V))), turn = (v, k) => [v[0] * k, v[1] * k];
  const both = (s0, s1, t0, t1, y0, y1, c, k = 0, a = 0, r = 0.008) => pair((s0 + s1) / 2, (t0 + t1) / 2, y0, (q) => q.box(s0, s1, t0, t1, y0, y1, c, k, a, { bottom: true }), (f) => { const u = (s1 - s0) / 2, v = (t1 - t0) / 2; f.box(-u, u, -v, v, 0, y1 - y0, c, { k, a, r }); }); // skrzynka ostra i ta sama z zaokrąglonymi krawędziami
  const lamp = (s, t, y, L, W, h, a, rod = 0) => pair(s, t, y, (q) => q.box(s - L / 2, s + L / 2, t - W / 2, t + W / 2, y, y + h, 0xfff0d2, K.glow, a, { bottom: true }), (f) => { M.fluorescent(f, L, W, h, a); if (rod) for (const u of [-0.45, 0.45]) f.tube([[u, h, 0], [u, h + rod, 0]], 0.006, C.steel, { n: 6, caps: false }); });
  const mine = station.pieces.filter((p) => !p.lift), peron = (p) => /peron/.test(p.id), byId = (p) => p.id.startsWith('metro ');

  // ---------- posadzki i sufity kawałków ----------
  for (const p of mine) {
    if (p.ramp) continue;
    m.area(p.ring, p.y, /spocznik/.test(p.id) ? C.step : C.granite, K.granite);
    if (p.sky || peron(p)) continue; const grid = p.y === A || /hala górna/.test(p.id);
    m.area(p.ring, p.top, grid ? 0xd8cdb4 : C.white, grid ? K.grid : K.concrete, 3, -1);
  }

  // ---------- ściany z obrysów ----------
  const railing = (a, b, y, high = false) => { // stal nierdzewna i szkło; słupki parami co 3 m
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.3) return; const n = Math.max(1, Math.round(L / 1.5)), pt = (u, h) => [a[0] + ((b[0] - a[0]) * u) / L, y + h, a[1] + ((b[1] - a[1]) * u) / L], h = high ? 2.3 : 1.08, nn = [-(b[1] - a[1]) / L, 0, (b[0] - a[0]) / L];
    const posts = []; for (let i = 0; i <= n; i++) { const u = Math.min(L - 0.05, Math.max(0.05, (L * i) / n)); posts.push(u); if (i % 2 && u + 0.14 < L) posts.push(u + 0.13); }
    D.put(pt(L / 2, 0), (q) => { q.bar(pt(0, 1.08), pt(L, 1.08), 0.034, C.steel); q.bar(pt(0, 0.08), pt(L, 0.08), 0.025, C.steel); if (high) q.bar(pt(0, h), pt(L, h), 0.025, C.steel); for (const u of posts) q.bar(pt(u, 0), pt(u, h), 0.026, C.steel); },
      (q) => M.balustrade(new Fit(q, [a[0], y, a[1]], [(b[0] - a[0]) / L, (b[1] - a[1]) / L]), L, posts, h, high));
    g.quad([pt(0, 0.12), pt(L, 0.12), pt(L, high ? 2.25 : 0.98), pt(0, high ? 2.25 : 0.98)], nn, 0xbfd2d2, [[0, 0], [0, 0], [0, 0], [0, 0]]);
  };
  const inRoom = new Set(WELL_ROOMS.flatMap((r) => r.runs.map((q) => `metro ${q}`))), stairOf = (p) => inRoom.has(p.id);
  // Ściana hal i szybów: różowawe kafle z ceglastym pasem (północ, tuby), ugrowe w hali południowej.
  const clad = (w, y, top, s) => {
    const L = (q) => [y[0] + q, y[1] + q], seg2 = (a, b, c) => m.wall(w.a, w.b, w.n, [Math.min(a[0], top[0]), Math.min(a[1], top[1])], [Math.min(b[0], top[0]), Math.min(b[1], top[1])], c, K.tile, 0.3);
    if (s > 108 && !/tuba/.test(w.p.id)) return seg2(L(0), top, C.ochre); if (s > 3 && s < 108) return m.wall(w.a, w.b, w.n, y, top, C.beige, K.tile, 0.62); seg2(L(0), L(1.15), C.beige); seg2(L(1.15), L(2.05), C.band); seg2(L(2.05), top, C.beige);
  };
  const bank = (s, t) => BANKS.some((q) => s > Math.min(q.s0, q.s1) - 0.4 && s < Math.max(q.s0, q.s1) + 0.4 && t > q.gaps[0][0] - 0.05 && t < q.gaps.at(-1)[1] + 0.05);
  for (const w of all) {
    if (!byId(w.p) || w.p.look !== null) continue;
    const mx = (w.a[0] + w.b[0]) / 2, mz = (w.a[1] + w.b[1]) / 2, [s, t] = ST(mx, mz), [so, to] = ST(mx - w.n[0] * 0.25, mz - w.n[1] * 0.25), y = w.y0[0], p = w.p;
    if (w.open) { // nadproże między różnymi sufitami
      if (!w.q || w.q.lift || p.sky || w.q.sky || peron(p) || stairOf(p) || stairOf(w.q)) continue; const a = [w.q.topAt(...w.a), w.q.topAt(...w.b)], b = [Math.min(w.y1[0], 0), Math.min(w.y1[1], 0)]; if (a[0] < b[0] - 0.05 || a[1] < b[1] - 0.05) m.wall(w.a, w.b, w.n, [Math.min(a[0], b[0]), Math.min(a[1], b[1])], b, C.white, K.concrete); continue;
    }
    if (peron(p) && Math.abs(t) < 5.4) continue; // krawędź peronu
    { const R = WELL_ROOMS.find((q) => q.park && to > q.park[0] - 0.35 && to < q.park[1] + 0.35 && so > q.span[0] - 0.6 && so < q.span[1] + 0.6); if (R && !p.ramp && Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) < 1.7) { m.wall(w.a, w.b, w.n, w.y0, [y + 0.95, y + 0.95], C.beige, K.tile, 0.3); continue; } } // koniec murka, nie filar
    if (!p.ramp && p.y === A && inVoid(so, to)) { railing(w.a, w.b, A, Math.abs(s - 59) < 2.2 && Math.abs(t) < 6.2); continue; }
    if (!p.ramp && bank(so, to)) continue; // nad szybem schodów ruchomych
    if (stairOf(p)) continue; // rysuje je szyb
    const top = p.sky ? [0, 0] : peron(p) ? [UNDER, UNDER] : w.y1, put = (h0, h1, c, k, a) => m.wall(w.a, w.b, w.n, h0, h1, c, k, a);
    if (p.ramp || p.sky || /spocznik/.test(p.id)) put(w.y0, top, p.id.includes('muzeum') ? C.concrete : C.beige, p.id.includes('muzeum') ? K.concrete : K.tile, 0.3);
    else if (p.y === B) { // peron: żółte kafle z brązowym pasem, w dojściach do schodów różowawe
      const lo = [y, y], v = (q) => [y + q, y + q]; put(lo, v(0.14), C.dark, K.plain);
      if (peron(p) && Math.abs(t) > 6) { put(v(0.14), v(1.05), C.yellow, K.tile, 0.15); put(v(1.05), v(1.65), C.brown, K.tile, 0.15); put(v(1.65), top, C.yellow, K.tile, 0.15); } else put(v(0.14), top, C.pink, K.tile, 0.3);
    } else { put([y, y], [y + 0.14, y + 0.14], C.dark, K.plain); clad(w, [y + 0.14, y + 0.14], top, s); }
  }

  // ---------- pustka nad torami ----------
  for (const [a, b] of [[3, BRIDGE[0]], [BRIDGE[1], E]]) m.slab(a, b, -HB - 0.15, HB + 0.15, N, C.navy, K.navy, 0, -1);
  for (const [q, r] of VOID_EDGES) {
    const a = P(...q), b = P(...r), L = Math.hypot(b[0] - a[0], b[1] - a[1]), c = [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2], [cx, cz] = P(...c); let n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; const [ts, tt] = ST(cx + n[0] * 0.3, cz + n[1] * 0.3); if (!inVoid(ts, tt)) n = [-n[0], -n[1]];
    const k = Math.max(1, Math.round(L / 6)), pts = Array.from({ length: k + 1 }, (_, i) => P(q[0] + ((r[0] - q[0]) * i) / k, q[1] + ((r[1] - q[1]) * i) / k));
    for (let i = 1; i <= k; i++) {
      const f = (h0, h1, col, kk, z = 0, out = 0) => { const o = (v) => [v[0] + n[0] * out, v[1] + n[1] * out]; m.wall(o(pts[i - 1]), o(pts[i]), n, [h0, h0], [h1, h1], col, kk, z); };
      f(UNDER - 0.42, A + 0.07, C.panel, K.panel, 1.5, 0.06); f(G - 0.1, N, C.white, K.plain, 0, 0.04); // lico galerii z blachy i listwa sufitu
      const w2 = (v, d) => [v[0] + n[0] * d, v[1] + n[1] * d], lip = (y, d0, d1, col, up) => { const [p0, p1] = [w2(pts[i - 1], d0), w2(pts[i], d0)], [p2, p3] = [w2(pts[i], d1), w2(pts[i - 1], d1)]; m.quad([[p0[0], y, p0[1]], [p1[0], y, p1[1]], [p2[0], y, p2[1]], [p3[0], y, p3[1]]], [0, up, 0], col, [[0, 0], [0, 0], [0, 0], [0, 0]]); };
      lip(UNDER - 0.42, -0.25, 0.06, C.panel, -1); lip(A + 0.07, -0.12, 0.06, C.steel, 1); lip(G - 0.1, -0.12, 0.04, C.white, -1);
      const back = (v) => w2(v, -0.25); m.wall(back(pts[i - 1]), back(pts[i]), [-n[0], -n[1]], [UNDER - 0.42, UNDER - 0.42], [UNDER, UNDER], C.white, K.concrete); const up = (v) => w2(v, -0.12); m.wall(up(pts[i - 1]), up(pts[i]), [-n[0], -n[1]], [G - 0.1, G - 0.1], [G, G], C.white, K.plain);
    }
  }
  // Sufit nad peronami pod galeriami i halami: jasny beton z żebrami.
  const ceil = (s0, s1, t0, t1) => m.slab(s0, s1, t0, t1, UNDER, C.white, K.concrete, 0, -1), tri = (list) => m.area(list.map((q) => P(...q)), UNDER, C.white, K.concrete, 0, -1);
  ceil(-1, 3, -12.6, 13.3); ceil(3, E, -12.6, -HB); ceil(3, E, HB, 13.3); ceil(BRIDGE[0], BRIDGE[1], -HB, HB); ceil(E, 129, -12.6, 13.3);
  tri([[3, -HB], [6.4, -HB], [3, -5.2]]); tri([[3, HB], [6.4, HB], [3, 5.2]]); tri([[E, -HB], [E, -5.2], [104.1, -HB]]); tri([[E, HB], [E, 5.2], [104.1, HB]]);
  for (let s = 9; s < 105; s += 3) for (const [a, b] of [[-12.4, -HB - 0.3], [HB + 0.3, 13]]) m.box(s - 0.12, s + 0.12, a, b, UNDER - 0.3, UNDER, C.white, K.concrete, 0, { bottom: true, top: false });

  // Betonowa belka przed południowym końcem pustki (zdjęcia 13 i 14 z 2026 r.) i żebra stropu hali.
  m.box(103.2, 104.4, -12.5, 13, G - 0.75, G + 0.4, 0x8d7550, K.concrete, 0, { bottom: true, top: false });

  // ---------- tory ----------
  m.slab(-1, 129, -5.35, 5.35, BED, C.bed, K.bed);
  for (const k of [-1, 1]) {
    const R = (a, b) => (k > 0 ? [a, b] : [-b, -a]), edge = k * EDGE, S = [k < 0 ? 0.3 : -0.4, k < 0 ? 128.2 : 128.4];
    m.wallS(k * 5.3, S[0], S[1], BED, B - 0.28, -k, 0x3a332d, K.concrete); m.slab(S[0], S[1], ...R(EDGE, 5.35), B - 0.28, C.concrete, K.plain, 0, -1); m.wallS(edge, S[0], S[1], B - 0.28, B, -k, C.concrete, K.concrete);
    const y = B + 0.004, strip = (a, b, c, kk = 0, z = 0) => m.slab(S[0] + 0.1, S[1] - 0.1, ...R(a, b), y, c, kk, z);
    strip(4.86, 4.98, C.line); strip(5.42, 5.56, C.dark); strip(5.56, 5.62, C.line); strip(5.62, 6.22, C.tactile, K.dots); strip(9.3, 9.6, C.tactile, K.ribs, 0);
    for (const s of [16, 59.5, 95]) m.slab(s, s + 0.3, ...R(6.22, 9.3), y, C.tactile, K.ribs, 1);
    const c = 3.38; for (const d of [-0.72, 0.72]) { m.box(-1, 129, k * c + d - 0.035, k * c + d + 0.035, BED + 0.12, Y.rail, C.rail, K.steel); m.box(-1, 129, k * c + d - 0.17, k * c + d + 0.17, BED, BED + 0.12, 0x352c26, K.ribs, 1); }
    m.box(-1, 129, ...R(1.72, 1.94), Y.rail + 0.12, Y.rail + 0.24, C.orange, K.plain, 0, { bottom: true }); for (let s = 1; s < 129; s += 4) m.box(s - 0.05, s + 0.05, ...R(1.78, 1.9), BED, Y.rail + 0.12, C.black);
  }
  // Czoła hali i tunele: dwie osobne rury, ciemniejsze w głąb.
  for (const [s, f] of [[-1, 1], [129, -1]]) {
    for (const [a, b] of [[-12.6, -5.75], [-1.05, 1.05], [5.75, 13.3]]) m.wallT(s, a, b, BED, UNDER, f, 0x4a4540, K.concrete); m.wallT(s, -5.75, 5.75, -11.35, UNDER, f, 0x4a4540, K.concrete);
    for (const k of [-1, 1]) for (let i = 0; i < 17; i++) {
      const s0 = s - f * i * 10, s1 = s0 - f * 10, e = Math.pow(0.86, i), dim = (c) => { const v = (q) => Math.round(((c >> q) & 255) * e); return (v(16) << 16) | (v(8) << 8) | v(0); }, a = Math.min(s0, s1), b = Math.max(s0, s1), c = k * 3.4, col = dim(0x3b3733), n = 8;
      m.slab(a, b, c - 2.35, c + 2.35, BED, dim(C.bed), K.bed); for (const d of [-0.72, 0.72]) m.box(a, b, k * 3.38 + d - 0.035, k * 3.38 + d + 0.035, BED + 0.02, Y.rail, dim(0x8a7f76), K.steel); m.box(a, b, k > 0 ? 1.72 : -1.94, k > 0 ? 1.94 : -1.72, Y.rail + 0.12, Y.rail + 0.24, dim(C.orange));
      m.wallS(c - 2.35, a, b, BED, -12.6, 1, col, K.concrete); m.wallS(c + 2.35, a, b, BED, -12.6, -1, col, K.concrete);
      for (let j = 0; j < n; j++) { const q = (v) => [c - Math.cos((v / n) * Math.PI) * 2.35, -12.6 + Math.sin((v / n) * Math.PI) * 1.25], [t0, h0] = q(j), [t1, h1] = q(j + 1), am = ((j + 0.5) / n) * Math.PI, [vx, vz] = across((a + b) / 2), pt = (S, T, h) => { const [x, z] = P(S, T); return [x, h, z]; }; m.quad([pt(a, t0, h0), pt(b, t0, h0), pt(b, t1, h1), pt(a, t1, h1)], [Math.cos(am) * vx, -Math.sin(am), Math.cos(am) * vz], col, [[a, t0], [b, t0], [b, t1], [a, t1]], K.concrete); }
      if (i % 2) m.box((a + b) / 2 - 0.35, (a + b) / 2 + 0.35, c + k * 2.24, c + k * 2.32, -12.9, -12.8, 0xfff0cf, K.glow, 1.6 * e);
    }
  }

  // ---------- słupy ----------
  for (const s of COLS) {
    const hole = inVoid(s, 0); m.cyl(s, 0, 0.5, BED, hole ? N : UNDER, C.pier, K.navy, 0, 18);
    for (const t of [COL_T.w, COL_T.e]) { m.cyl(s, t, COL_R, B, UNDER, C.tan, K.stripes, 2, 22); m.cyl(s, t, COL_R, A, G, C.sand, K.stripes, 0, 22); m.slab(s - 0.85, s + 0.85, t - 0.75, t + 0.75, B + 0.003, C.dark, K.granite); }
  }
  for (const s of [-0.2, 113.5, 119.5, 125.5]) m.cyl(s, 0, 0.5, BED, UNDER, C.pier, K.navy, 0, 18);
  for (const [s, t] of HALL_COLS) { m.cyl(s, t, 0.75, A, G - 0.02, C.brick, K.stripes, 1, 26); m.slab(s - 1, s + 1, t - 1, t + 1, A + 0.003, C.dark, K.granite); m.cyl(s, t, 1.05, G - 0.1, G, C.white, 0, 0, 20); }

  // ---------- peron: lampy na wysięgnikach, drzwi, tablice ----------
  for (const s of COLS) for (const k of [-1, 1]) {
    if (!inVoid(s, k * 8)) continue; const p = (ds, t, y) => m.at(s + ds, k * t, y), steel = 0xb9b7ad;
    pair(s, k * HB, A, (m) => {
    for (const h of [0.42, 0.52]) m.bar(p(0, HB, A + h), p(0, 6.9, A + h), 0.03, steel, 0); m.bar(p(0.04, 7.35, A + 0.7), p(0.04, 7.35, -11.75), 0.045, steel, 0); m.bar(p(-0.75, 7.35, -11.72), p(0.75, 7.35, -11.72), 0.035, steel, 0); m.bar(p(0, HB, A + 1.02), p(0, 7.4, A + 0.55), 0.015, steel, 0);
    for (const q of [-1, 1]) { // dwuspadowe odbłyśniki
      const [a, b] = [s + q * 0.22, s + q * 0.88].sort((u, v) => u - v), c = (a + b) / 2, y0 = -12.02, y1 = -11.68, [ax, az] = along(s), pt = (S, T, y) => m.at(S, k * T, y), uv = [[0, 0], [0, 0], [0, 0], [0, 0]];
      m.quad([pt(a, 7.05, y0), pt(a, 7.65, y0), pt(c, 7.65, y1), pt(c, 7.05, y1)], [-ax * 0.72, 0.69, -az * 0.72], steel, uv); m.quad([pt(b, 7.05, y0), pt(b, 7.65, y0), pt(c, 7.65, y1), pt(c, 7.05, y1)], [ax * 0.72, 0.69, az * 0.72], steel, uv);
      for (const T of [7.05, 7.65]) { const [vx, vz] = across(s), f = (T < 7.3 ? -1 : 1) * k; m.quad([pt(a, T, y0), pt(b, T, y0), pt(c, T, y1), pt(c, T, y1)], [vx * f, 0, vz * f], steel, uv); }
      m.quad([pt(a, 7.05, y0 + 0.02), pt(b, 7.05, y0 + 0.02), pt(b, 7.65, y0 + 0.02), pt(a, 7.65, y0 + 0.02)], [0, -1, 0], 0xfff1d6, uv, K.glow, 4.5);
    }
    }, (f) => M.arcLamp(f, { reach: HB - 7.35, drop: -11.75 - A, bar: -11.72 - A, bottom: -12.02 - A, top: -11.68 - A }), along(s), turn(across(s), -k));
  }
  const openW = (s) => (s > 9 && s < 21.5) || (s > 87 && s < 101) || (s > 111 && s < 118), openE = (s) => (s > 14 && s < 26.5) || (s > 86 && s < 101) || (s > 111 && s < 118);
  const doubleDoor = (s, t, f, y, w = 1.9) => pair(s, t, y, (q) => { q.box(s - w / 2, s + w / 2, t - 0.03, t + 0.03, y, y + 2.15, C.door, K.ribs, 1); q.box(s - 0.012, s + 0.012, t - 0.045, t + 0.045, y, y + 2.15, 0x6e5110); q.box(s + 0.12, s + 0.24, t - 0.07, t + 0.07, y + 1, y + 1.04, C.black); }, (q) => M.doubleDoor(q, w, C.door), along(s), turn(across(s), f));
  COLS.forEach((c, i) => {
    const s = c + 3; for (const [t, k, open] of [[-WALL.w, -1, openW], [WALL.e, 1, openE]]) {
      if (open(s)) continue; const f = k > 0 ? 't0' : 't1', bench = BENCHES.some((b) => b[0] === s);
      if (bench) { pr.sign(i % 3 ? U.linia : U['rozkład'], s, t - k * 0.03, B + 1.75, f, i % 3 ? 0.42 : 1.2, 0.25); if (!(i % 3)) pr.sign(U['rozkład'], s + 1, t - k * 0.03, B + 1.75, f, 1.2, 0.25); } else if (i % 2) { doubleDoor(s - 1.05, t - k * 0.02, k, B); doubleDoor(s + 1.05, t - k * 0.02, k, B); } else { pr.sign(U[`reklama${i % ads}`], s, t - k * 0.09, B + 1.55, f, 1.35, 0.8); both(s - 1.27, s + 1.27, t - 0.08, t + 0.08, B + 0.82, B + 2.28, C.black, 0, 0, 0.02); }
    }
    if (i % 2 === 0 && inVoid(s, 0)) { m.box(s - 1.5, s + 1.5, -0.2, 0.2, -12.55, -10.85, 0x8f9196, K.steel, 0, { bottom: true }); m.bar(m.at(s, 0, BED), m.at(s, 0, -12.5), 0.06, C.black, 0); for (const [d, f] of [[0.21, 't1'], [-0.21, 't0']]) pr.sign(U[`reklama${(i / 2 + (d > 0 ? 0 : 3)) % ads}`], s, d, -11.7, f, 1.58, 1.25, 2.86); }
    for (const [d, f, key] of [[0.53, 't1', 'tor1'], [-0.53, 't0', 'tor2']]) { both(c - 0.42, c + 0.42, d - 0.02, d + 0.02, B + 1.5, B + 1.72, 0x1b3a73); pr.sign(U.centrum, c, d * 1.05, B + 1.61, f, 0.2, 0.3); if (i % 3 === 0) { both(c - 0.25, c + 0.25, d - 0.02, d + 0.02, B + 1.74, B + 1.96, 0x1b3a73); pr.sign(U[key], c, d * 1.05, B + 1.85, f, 0.2, 0.3); } }
  });
  for (const s of [19, 45, 76, 97]) for (const k of [-1, 1]) { const t = k * (HB - 0.1); both(s - 1.6, s + 1.6, t - 0.03, t + 0.03, UNDER - 0.38, UNDER + 0.18, 0xe9e9e6); pr.sign(U[k < 0 ? 'nazwa-s' : 'nazwa-n'], s, t - k * 0.04, UNDER - 0.1, k > 0 ? 't0' : 't1', 0.53, 0.35, 3.16); }
  // Tablice wiszące w poprzek: k0 od północy, k1 od południa.
  const hang = (s, t, y, w, h, n0, n1, roof) => { pair(s, t, y, (q) => { q.box(s - 0.05, s + 0.05, t - w / 2, t + w / 2, y - h / 2, y + h / 2, 0xd9d8d2, 0, 0, { bottom: true }); for (const d of [-w * 0.35, w * 0.35]) q.bar(m.at(s, t + d, y + h / 2), m.at(s, t + d, roof), 0.015, C.steel); }, (f) => M.board(f, w, h, 0.05, roof - y - h / 2), across(s), along(s)); if (n1) pr.sign(U[n1], s + 0.06, t, y, 's1', h, 0.35, w); if (n0) pr.sign(U[n0], s - 0.06, t, y, 's0', h, 0.35, w); };
  const hangT = (s, t, y, w, h, n0, n1, roof) => { pair(s, t, y, (q) => { q.box(s - w / 2, s + w / 2, t - 0.05, t + 0.05, y - h / 2, y + h / 2, 0xd9d8d2, 0, 0, { bottom: true }); for (const d of [-w * 0.35, w * 0.35]) q.bar(m.at(s + d, t, y + h / 2), m.at(s + d, t, roof), 0.015, C.steel); }, (f) => M.board(f, w, h, 0.05, roof - y - h / 2)); if (n1) pr.sign(U[n1], s, t + 0.06, y, 't1', h, 0.35, w); if (n0) pr.sign(U[n0], s, t - 0.06, y, 't0', h, 0.35, w); };
  for (const [s, a, b] of [[27.5, 1, -1], [85, -1, 1]]) for (const k of [-1, 1]) hang(s, k * 10.1, UNDER - 0.55, 1.65, 0.38, `wyjście${k * a}`, `wyjście${k * b}`, UNDER); // strzałka ku ścianie: tam są schody
  // Tablice odjazdów: na peronach i w halach.
  const board = (i, s, t, y, side, h = 0.62) => { const uv = [0.004, i ? 0.004 : 0.504, 0.996, i ? 0.496 : 0.996, 2.56], w = h * 2.56; const box = (f) => M.board(f, w + 0.08, h + 0.08, 0.09, 0, { c: C.black, frame: 0x2c2f33, rods: [] }); if (side === 's') { pair(s, t, y, (q) => q.box(s - 0.09, s + 0.09, t - w / 2 - 0.04, t + w / 2 + 0.04, y - h / 2 - 0.04, y + h / 2 + 0.04, C.black, 0, 0, { bottom: true }), box, across(s), along(s)); bd.sign(uv, s + 0.1, t, y, 's1', h, 1.3, w); bd.sign(uv, s - 0.1, t, y, 's0', h, 1.3, w); } else { pair(s, t, y, (q) => q.box(s - w / 2 - 0.04, s + w / 2 + 0.04, t - 0.09, t + 0.09, y - h / 2 - 0.04, y + h / 2 + 0.04, C.black, 0, 0, { bottom: true }), box); bd.sign(uv, s, t + 0.1, y, 't1', h, 1.3, w); bd.sign(uv, s, t - 0.1, y, 't0', h, 1.3, w); } };
  for (const s of [36, 58.9, 82]) { board(0, s, -7.6, s === 58.9 ? -11.95 : -11.85, 's'); board(1, s, 7.6, s === 58.9 ? -11.95 : -11.85, 's'); if (s !== 58.9) for (const k of [-1, 1]) m.bar(m.at(s, k * 7.6, -11.5), m.at(s, k * 7.6, N), 0.03, C.steel, 0); }
  board(0, -2.6, -11.2, G - 0.75, 't', 0.5); board(1, -3.2, 13, G - 0.75, 's', 0.5); board(0, 113, -7, G - 0.75, 's', 0.5); board(1, 113, 7, G - 0.75, 's', 0.5); board(0, 125.6, -15.8, -1.75, 's', 0.5); board(1, 125.6, 16.7, -1.75, 's', 0.5);

  // ---------- galerie: lokale za żółtymi ramami, drzwi, kafle ----------
  let shop = 0; COLS.forEach((c, i) => {
    const s = c + 3; for (const [t, k] of [[-GAL.w, -1], [GAL.e, 1]]) {
      const f = k > 0 ? 't0' : 't1', q = t - k * 0.02; if (s > 37 && s < 44) continue; m.slab(s - 2.3, s + 2.3, k > 0 ? 11.9 : -GAL.w, k > 0 ? GAL.e : -11.4, A + 0.003, C.dark, K.granite);
      if (k > 0 && s > 57 && s < 72) { m.box(s - 2.95, s + 2.95, q - 0.05, q + 0.05, A, A + 3.1, C.black); pr.sign(U.moda, s, q - k * 0.07, A + 1.55, f, 2.6, 0.55, 5.5); continue; } // długi czarny front (film 2026, 4:58)
      if ((i + (k > 0 ? 1 : 0)) % 5 === 4) { doubleDoor(s - 0.8, q, k, A, 1); pr.sign(U.wc, s + 0.9, q - k * 0.03, A + 1.95, f, 0.42, 0.2); continue; }
      const j = k > 0 && s < 57 ? [1, 3][shop++ % 2] : [0, 2, 4, 5, 6][shop++ % 5];  m.box(s - 2.25, s + 2.25, q - 0.06, q + 0.06, A + 2.12, A + 2.22, C.door);
      { const a = P(s - 2.25 * k, q - k * 0.03), b = P(s + 2.25 * k, q - k * 0.03); shops.add(a, b, A, A + 2.14, LOKAL[j], { parts: 3, door: 1, nr: i * 2 + (k > 0 ? 1 : 0), frame: C.door, closed: false }); } m.box(s - 2.25, s + 2.25, q - 0.12, q + 0.12, A + 2.24, A + 2.84, C.black); pr.sign(U[`szyld${j}`], s, q - k * 0.13, A + 2.54, f, 0.56, 0.8, 4.46);
    }
  });
  hang(24, -10.2, G - 0.45, 2.4, 0.5, 'jerozolimskie1', 'defilad-1', G); hang(24, 10.5, G - 0.45, 2.4, 0.5, 'jerozolimskie-1', 'defilad1', G); hang(92, -10.2, G - 0.45, 2.4, 0.5, 'jerozolimskie1', 'defilad-1', G); hang(92, 10.5, G - 0.45, 2.4, 0.5, 'jerozolimskie-1', 'defilad1', G);
  hangT(-2.9, -8.4, G - 0.45, 2.4, 0.5, 'mlociny1', 'kabaty-1', G); hang(-4.4, 14.6, G - 0.45, 2.4, 0.5, 'mlociny-1', 'defilad1', G); hang(-24.5, 13.9, Y.hall + 2.45, 2.4, 0.5, 'defilad1', 'kabaty1', Y.hall + 2.9);
  for (const [s, t, key, k] of [[2.6, 2.4, 'Pasaż wschodni', 's0'], [2.6, -2.4, 'Pasaż zachodni', 's0'], [E + 0.4, 2.4, 'Pasaż wschodni', 's1'], [E + 0.4, -2.4, 'Pasaż zachodni', 's1']]) { both(s - 0.04, s + 0.04, t - 0.62, t + 0.62, A + 1.15, A + 2.65, 0x1b3a73, 0, 0, 0.012); pr.sign(U[key], s + (k === 's0' ? -0.05 : 0.05), t, A + 1.9, k, 1.45, 0.4); for (const d of [-0.66, 0.66]) pair(s, t + d, A, (q) => q.bar(m.at(s, t + d, A), m.at(s, t + d, A + 2.7), 0.03, C.steel), (f) => { f.tube([[0, 0, 0], [0, 2.7, 0]], 0.03, C.steel, { n: 14 }); f.lathe(0, 0, [[0.075, 0], [0.075, 0.01], [0.032, 0.03]], C.steel, { k: K.steel, n: 16 }); }); }
  // Ścieżki prowadzące w posadzce hal i odwodnienie.
  m.slab(-3.1, -2.7, -20, 20, A + 0.005, C.tactile, K.ribs, 1); m.slab(-8.6, 0, 13, 13.35, A + 0.004, C.tactile, K.ribs, 0); m.slab(-7.6, -7.45, -20, 12, A + 0.004, 0x453a30, K.ribs, 0); m.slab(110, 110.4, -12, 12, A + 0.004, C.tactile, K.ribs, 1); m.slab(-36.8, -36.45, 12.5, 20, Y.hall + 0.004, C.tactile, K.ribs, 1);
  for (const [t0, t1] of [[-19.4, -12.2], [13, 20.4]]) m.slab(121, 121.4, t0, t1, Y.pit + 0.004, C.tactile, K.ribs, 1);

  // ---------- schody ----------
  for (const r of RUNS) if (r.n) stairs(m, r.a, r.b, r.L, r.y0, r.y1, r.w, r.n, r.id.startsWith('muzeum') ? C.concrete : C.step, D);
  for (const p of mine) if (p.ramp && !p.sky && !p.ramp.carry && !stairOf(p)) { // pochyły sufit nad biegiem
    const { lo, hi, y1 } = p.ramp, r = RUNS.find((q) => q.a === lo && q.b === hi); if (!r) continue; const L = r.L, ux = (hi[0] - lo[0]) / L, uz = (hi[1] - lo[1]) / L, h = r.w / 2, q = p.clear, at = (u, v, y) => [lo[0] + ux * u - uz * v, y, lo[1] + uz * u + ux * v];
    m.quad([at(0, -h, p.y + q), at(L, -h, y1 + q), at(L, h, y1 + q), at(0, h, p.y + q)], [0, -1, 0], C.white, [[0, -h], [L, -h], [L, h], [0, h]], K.concrete);
  }
  // Szyby: strop schodkowy z białym czołem i trzema ekranami, ściany po obu stronach, linia świetlówek wzdłuż biegu, murek z płytek.
  const screens = (s, t, y, side) => { const f = side > 0 ? 's1' : 's0', d = side * 0.05; for (const i of [-1, 0, 1]) { m.box(s, s + d * 1.6, t + i * 0.86 - 0.4, t + i * 0.86 + 0.4, y - 0.68, y + 0.68, C.black, 0, 0, { bottom: true }); pr.sign(U[`ekran${(i + 7 + Math.round(Math.abs(s))) % ads}`], s + d * 1.8, t + i * 0.86, y, f, 1.28, 1.2, 0.74); } };
  for (const R of WELL_ROOMS) {
    const b = BANKS.find((q) => q.id === R.bank), rs = R.runs.map((id) => RUNS.find((q) => q.id === id)).filter(Boolean), [ta, tb] = R.t, ks = [], ceil2 = (s) => { const q = R.steps.find(([p, e]) => s >= p - 1e-6 && s <= e + 1e-6); return q ? q[2] : R.floor ?? 0; };
    const ey = (s) => { if (!b) return sy(s); const f = Math.max(0, Math.min(1, (s - b.s0) / (b.s1 - b.s0))); return b.y0 + (b.y1 - b.y0) * f; }, sy = (s) => { if (!rs.length) return ey(s); const o = rs.map((q) => ({ lo: q.lo[0], hi: q.hi[0], y0: q.y0, y1: q.y1 })).sort((p, q) => p.y0 - q.y0), dir = Math.sign(o[0].hi - o[0].lo); let y = o[0].y0; for (const q of o) { const f = ((s - q.lo) * dir) / Math.abs(q.hi - q.lo); if (f >= 0) y = q.y0 + (q.y1 - q.y0) * Math.min(1, f); } return y; };
    const bs = b ? [b.s0, b.s1] : [], all2 = [...bs, ...rs.flatMap((q) => [q.lo[0], q.hi[0]])], lo = Math.min(...all2), hi = Math.max(...all2); ks.push(lo, hi, ...bs, ...rs.flatMap((q) => [q.lo[0], q.hi[0]]), ...R.steps.flatMap((q) => [q[0], q[1]])); const S = [...new Set(ks.map((v) => +v.toFixed(3)))].filter((v) => v >= lo - 1e-3 && v <= hi + 1e-3).sort((p, q) => p - q);
    const leftStairs = rs.length && (!b || rs[0].lo[1] < b.list[0][0]);
    for (let i = 1; i < S.length; i++) {
      const p = S[i - 1], q = S[i]; if (q - p < 0.02) continue; const c = ceil2((p + q) / 2), fa = leftStairs || !rs.length ? sy : ey, fb = leftStairs ? ey : rs.length ? sy : ey;
      for (const [t, f, y] of [[ta, 1, fa], [tb, -1, fb]]) { const yp = y(p + 1e-3), yq = y(q - 1e-3), cap = (v, h) => Math.min(v + h, c); m.wallS(t, p, q, yp, cap(yp, 1.15), f, C.beige, K.tile, 0.3, yq, cap(yq, 1.15)); m.wallS(t, p, q, cap(yp, 1.15), cap(yp, 2.05), f, C.band, K.tile, 0.3, cap(yq, 1.15), cap(yq, 2.05)); m.wallS(t, p, q, cap(yp, 2.05), c, f, C.beige, K.tile, 0.3, cap(yq, 2.05), c); }
      if (R.park) for (const [t, f, y] of [[R.park[0], -1, leftStairs ? sy : ey], [R.park[1], 1, leftStairs ? ey : sy]]) { const top = (s) => Math.min(c || 0.95, Math.max(sy(s), ey(s)) + 0.95); m.wallS(t, p, q, y(p + 1e-3) - 0.3, top(p + 1e-3), f, C.beige, K.tile, 0.3, y(q - 1e-3) - 0.3, top(q - 1e-3)); if (f < 0) m.slab(p, q, R.park[0], R.park[1], top(p + 1e-3), C.white, K.granite, 0, 1, top(q - 1e-3)); }
    }
    for (const [p, q, y] of R.steps) m.slab(p, q, ta, tb, y, C.white, y === G ? K.grid : K.concrete, y === G ? 3 : 0, -1);
    for (const [s, y0, y1, side, n, sign] of R.heads) { if (sign) pr.sign(U[sign], s + side * 0.03, (ta + tb) / 2, (y0 + y1) / 2, side > 0 ? 's1' : 's0', 0.9, 0.5, 2.8); m.wallT(s, ta, tb, y0, y1, side, 0xf6f3ec, K.plain); if (n) screens(s, R.park && b ? (b.gaps[0][0] + b.gaps.at(-1)[1]) / 2 : (ta + tb) / 2, Math.min(y1 - 0.85, y0 + 1.05), side); }
    // świetlówki na ścianach, równolegle do biegu
    for (const [t, k, y] of [[ta, 1, leftStairs || !rs.length ? sy : ey], [tb, -1, leftStairs ? ey : rs.length ? sy : ey]]) { const n = Math.max(1, Math.round((hi - lo) / 1.7)); for (let i = 0; i < n; i++) { const p = lo + ((hi - lo) * (i + 0.06)) / n, q = lo + ((hi - lo) * (i + 0.94)) / n, c = ceil2((p + q) / 2), h = (s) => Math.min(y(s) + 2.3, (c || 9) - 0.12); if (R.floor && c === R.floor) continue; m.slab(p, q, ...(k > 0 ? [t, t + 0.16] : [t - 0.16, t]), h(p), 0xfff0d2, K.glow, 1.7, -1, h(q)); m.slab(p, q, ...(k > 0 ? [t, t + 0.16] : [t - 0.16, t]), h(p) + 0.05, C.steel, K.plain, 0, 1, h(q) + 0.05); m.wallS(t + k * 0.16, p, q, h(p), h(p) + 0.05, k, 0xfff0d2, K.glow, 1.2, h(q), h(q) + 0.05); } }
  }
  // Schody ruchome: balustrady ze stali; stopnie rusza metro-view.js.
  for (const b of BANKS) {
    const up = b.s1 > b.s0, s0 = Math.min(b.s0, b.s1), s1 = Math.max(b.s0, b.s1), ya = up ? b.y0 : b.y1, yb = up ? b.y1 : b.y0, t0 = b.gaps[0][0], t1 = b.gaps.at(-1)[1];
    m.slab(s0, s1, t0, t1, ya - 0.28, C.black, 0, 0, 1, yb - 0.28); // podstawa pod stopniami
    for (const [p, q] of b.gaps) {
      m.slab(s0 - 0.45, s1 + 0.45, p, q, ya + 0.16 - (0.45 * (yb - ya)) / (s1 - s0), C.steel, K.steel, 0, 1, yb + 0.16 + (0.45 * (yb - ya)) / (s1 - s0));
      for (const [t, f] of [[p, -1], [q, 1]]) m.wallS(t, s0, s1, ya - 0.3, ya + 0.16, f, C.steel, K.steel, 0, yb - 0.3, yb + 0.16);
      const c = (p + q) / 2, dy = (0.45 * (yb - ya)) / (s1 - s0); for (const [t, f] of [[p + 0.02, -1], [q - 0.02, 1]]) m.wallS(t, s0 - 0.3, s1 + 0.3, ya + 0.16, ya + 0.88, f, C.steel, K.steel, 0, yb + 0.16, yb + 0.88); m.slab(s0 - 0.3, s1 + 0.3, p + 0.02, q - 0.02, ya + 0.88, C.steel, K.steel, 0, 1, yb + 0.88);
      const X = P(s0, c), Z = P(s1, c), L = Math.hypot(Z[0] - X[0], Z[1] - X[1]); D.put(m.at((s0 + s1) / 2, c, (ya + yb) / 2), (w) => {
        w.bar(m.at(s0 - 0.45, c, ya + 0.94 - dy * 0.4), m.at(s1 + 0.45, c, yb + 0.94 + dy * 0.4), 0.045, C.rubber, 0); for (const [s, y] of [[s0 - 0.45, ya], [s1 + 0.45, yb]]) w.box(s - 0.12, s + 0.12, p, q, y, y + 0.96, 0x55585a, K.steel);
      }, (w) => M.movingRail(new Fit(w, [X[0], 0, X[1]], [(Z[0] - X[0]) / L, (Z[1] - X[1]) / L]), L, ya, yb, q - p));
    }
  }
  // Balustrady wokół otworów na poziomie ulicy w małych tubach i między biegami w północnej.
  const low = (a, b, c, d) => m.box(a, b, c, d, 0, 0.95, C.beige, K.tile, 0.3); low(-51.5, -37.75, 14.92, 16.05); low(-49.9, -37.75, 17.15, 17.75);
  for (const q of SHAFTS) { const w = 0.79, a = q.b - w, b = q.b + w; railing(P(a, q.k * (q.far + 0.04)), P(b, q.k * (q.far + 0.04)), 0); }

  // Spody wyższych biegów nad niższymi i czoła nad spocznikami w klatkach małych tub.
  for (const r of RUNS.filter((q) => /^[EW] [345]$/.test(q.id))) {
    const ux = (r.b[0] - r.a[0]) / r.L, uz = (r.b[1] - r.a[1]) / r.L, h = r.w / 2 + 0.02, at = (e, k, y) => [e[0] - uz * h * k, y, e[1] + ux * h * k], [lo, hi, up, top] = [r.y0 + 2.3, r.y1 + 2.3, r.y0 + 4.02, r.y1 + 4.02];
    m.quad([at(r.a, -1, lo), at(r.b, -1, hi), at(r.b, 1, hi), at(r.a, 1, lo)], [ux * 0.4, -1, uz * 0.4], C.white, [[0, 0], [r.L, 0], [r.L, r.w], [0, r.w]], K.plain);
    for (const [e, y0, y1, f] of [[r.a, lo, up, -1], [r.b, hi, top, 1]]) m.quad([at(e, -1, y0), at(e, 1, y0), at(e, 1, y1), at(e, -1, y1)], [ux * f, 0, uz * f], C.white, [[0, y0], [r.w, y0], [r.w, y1], [0, y1]], K.plain);
  }

  // Czerwone ścianki w hali północnej: ramy, szyby z żółtą naklejką, skrzydła drzwi otwarte na bok.
  for (const [s, a, b] of RED_WALLS) {
    const post = (S, T, h = 2.4, w = 0.045) => pair(S, T, A, (q) => q.box(S - w, S + w, T - w, T + w, A, A + h, C.frame), (f) => M.post(f, w, h, C.frame)), bar = (s0, s1, t0, t1, y0, y1) => both(s0, s1, t0, t1, A + y0, A + y1, C.frame, 0, 0, 0.01);
    post(s, a); post(s, b); for (const y of [0.05, 1.0, 2.34]) bar(s - 0.035, s + 0.035, a, b, y, y + 0.07); g.wallT(s, a, b, A + 0.1, A + 2.34, 1, 0xc9d6d4); m.box(s - 0.012, s + 0.012, a + 0.1, b - 0.1, A + 1.42, A + 1.52, C.line, 0, 0, { bottom: true });
    for (const t of [a, b]) { bar(s + 0.05, s + 0.95, t - 0.03, t + 0.03, 0.04, 0.12); bar(s + 0.05, s + 0.95, t - 0.03, t + 0.03, 2.1, 2.2); post(s + 0.95, t, 2.2, 0.035); g.wallS(t, s + 0.05, s + 0.93, A + 0.12, A + 2.1, 1, 0xc9d6d4); m.box(s + 0.12, s + 0.9, t - 0.034, t + 0.034, A + 1.42, A + 1.52, C.line, 0, 0, { bottom: true });
      pair(s + 0.9, t, A, () => {}, M.doorPull); }
  }
  both(-4.68, -4.52, -8.85, 8.85, A + 2.4, A + 2.52, C.frame);

  m.wallT(122.42, -3.6, 5, Y.pit, -1.1, 1, C.beige, K.tile, 0.3); // północna ściana pawilonu
  for (const [a, b, c, d] of PAVILION_WELLS) for (const [p, q] of [[a, b], [a, d], [d, c]]) { const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; D.put([p[0], Y.pit, p[1]], (w) => { for (const h of [0.35, 0.7, 1]) w.bar([p[0], Y.pit + h, p[1]], [q[0], Y.pit + h, q[1]], h === 1 ? 0.028 : 0.014, C.steel); for (const e of [p, q]) w.bar([e[0], Y.pit, e[1]], [e[0], Y.pit + 1, e[1]], 0.02, C.steel); }, (w) => M.barrier(new Fit(w, [p[0], Y.pit, p[1]], [(q[0] - p[0]) / L, (q[1] - p[1]) / L]), L)); } // barierki przy otworach nad schodami
  // Pawilon: balustrady wokół otworów w posadzce patelni. Tuby: czoło nad stropem z planem linii.
  for (const [a, b, c, d, y] of [[127, 133.4, 0.9, 4.1, Y.pit], [125.4, 130.2, -2, -0.4, Y.pit]]) { railing(P(a, c), P(b, c), y); railing(P(a, d), P(b, d), y); railing(P(a, c), P(a, d), y); }
  for (const [a, b] of [[-19.5, -12.1], [13, 20.6]]) { m.wallT(122.42, a, b, -1.1, -0.5, 1, 0xf2f0ea, K.plain); pr.sign(U.linia, 122.45, (a + b) / 2, -0.8, 's1', 0.5, 0.35, 3.6); }

  // ---------- bramki biletowe ----------
  for (const q of GATES) {
    let lowMesh = null; const put = (l0, l1, h, y0, y1, c, k = 0, m = lowMesh) => (q.axis === 's' ? m.box(q.at - h, q.at + h, l0, l1, q.y + y0, q.y + y1, c, k, 0, { bottom: true }) : m.box(l0, l1, q.at - h, q.at + h, q.y + y0, q.y + y1, c, k, 0, { bottom: true })), h = GATE.half, d = GATE.body / 2;
    for (const c of q.bodies) pair(...(q.axis === 's' ? [q.at, c] : [c, q.at]), q.y, (m) => { lowMesh = m; put(c - d, c + d, h, 0, 0.94, C.steel, K.steel); put(c - d - 0.01, c + d + 0.01, h + 0.02, 0.94, GATE.h, q.y === Y.pit ? C.steel : 0x3a3d40, q.y === Y.pit ? K.steel : 0); if (q.y === Y.pit) for (const k of [-1, 1]) { const p = (l, u) => (q.axis === 's' ? P(u, l) : P(l, u)), [x, z] = p(c + k * d, q.at), [x2, z2] = p(c + k * (d + 0.2), q.at + 0.14); m.bar([x, q.y + 0.93, z], [x2, q.y + 0.5, z2], 0.018, 0x26282a); } /* ramiona kołowrotu */ for (const e of [-1, 1]) { const u = q.at + e * (h - 0.16), box = q.axis === 's' ? [u - 0.09, u + 0.09, c - 0.07, c + 0.07] : [c - 0.07, c + 0.07, u - 0.09, u + 0.09]; m.box(...box, q.y + GATE.h, q.y + GATE.h + 0.02, 0xc0202a); const v = q.at + e * (h + 0.005); m.box(...(q.axis === 's' ? [v - 0.004, v + 0.004, c - 0.05, c + 0.05] : [c - 0.05, c + 0.05, v - 0.004, v + 0.004]), q.y + 0.7, q.y + 0.8, 0x35d06a, K.glow, 0.9); } }, (f) => M.gate(f, h, d, GATE.h, q.y === Y.pit ? { lid: C.steel, steel: true, arms: true } : {}), ...(q.axis === 's' ? [] : [across(c), along(c)]));
    for (const [a, b] of q.glass) { const A0 = q.axis === 's' ? P(q.at, a) : P(a, q.at), B0 = q.axis === 's' ? P(q.at, b) : P(b, q.at); railing(A0, B0, q.y); }
  }

  // ---------- windy ----------
  for (const l of LIFTS) {
    const [s0, s1] = l.s, [t0, t1] = l.t, lo = l.stops[0].y, hi = l.stops.at(-1).y + 2.7;
    // Za szybą, gdzie nie ma sąsiedniej posadzki, jest obudowa szybu z płytek, a nie pustka.
    { const cut = [...new Set(l.stops.map((q) => q.y))], L = underground().levels, near = (S, T, y) => { const [x, z] = P(S, T); return !!L.piece(x, y + 0.1, z) || inVoid(S, T); };
      cut.forEach((y, i) => { const end = cut[i + 1] ?? y + (y === Y.pit ? 2.8 : 3.6); for (const [y0, y1, slab] of [[y, Math.min(end, y + 2.7), 0], [y + 2.7, end, 1]]) if (y1 - y0 > 0.05) { const o = 0.09;
        for (const [t, f] of [[t0 - o, 1], [t1 + o, -1]]) if (slab ? !inVoid((s0 + s1) / 2, t) : ![0.25, 0.75].some((k) => near(s0 + (s1 - s0) * k, t - f * 0.35, y))) m.wallS(t, s0 - o, s1 + o, y0, y1, f, C.beige, K.tile, 0.3);
        for (const [s, f] of [[s0 - o, 1], [s1 + o, -1]]) if (slab ? !inVoid(s, (t0 + t1) / 2) : ![0.25, 0.75].some((k) => near(s - f * 0.35, t0 + (t1 - t0) * k, y))) m.wallT(s, t0 - o, t1 + o, y0, y1, f, C.beige, K.tile, 0.3); } }); }
    for (const s of [s0, s1]) for (const t of [t0, t1]) { const S = l.stops.map((q) => q.y); [...S, hi].slice(1).forEach((y, i) => both(s - 0.06, s + 0.06, t - 0.06, t + 0.06, S[i], y, C.steel, K.steel, 0, 0.014)); } // słup dzielony na kondygnacje, żeby każda miała własny wybór modelu

    for (const t of [t0, t1]) g.wallS(t, s0, s1, lo, hi, 1, 0xa9bcbe); for (const [side, s] of [['s0', s0], ['s1', s1]]) for (const q of l.stops) {
      const has = q.door === side, md = (t0 + t1) / 2; if (has) { for (const [a, b] of [[t0, md - 0.6], [md + 0.6, t1]]) g.wallT(s, a, b, q.y, q.y + 2.7, 1, 0xa9bcbe); both(s - 0.07, s + 0.07, md - 0.66, md + 0.66, q.y + 2.2, q.y + 2.32, C.steel, K.steel, 0, 0.014); const f = side === 's1' ? 1 : -1; pair(s + f * 0.08, md + 0.78, q.y + 1.11, (w) => w.box(s + f * 0.08 - 0.02, s + f * 0.08 + 0.02, md + 0.72, md + 0.84, q.y + 1, q.y + 1.22, 0x2f3235), M.callPanel, across(s), turn(along(s), -f)); pr.sign(U.winda, s + f * 0.1, md + 0.95, q.y + 2.45, side, 0.36, 0.3); } else g.wallT(s, t0, t1, q.y, q.y + 2.7, 1, 0xa9bcbe);
      m.box(s - 0.05, s + 0.05, t0, t1, q.y - 0.12, q.y, C.steel, K.steel, 0, { bottom: true });
    }
  }

  // ---------- drobiazgi ----------
  for (const [s, t, y, k] of BENCHES) pair(s, t, y, (m) => { for (const d of [-0.7, 0.7]) m.box(s + d - 0.03, s + d + 0.03, t - 0.24, t + 0.24, y, y + 0.42, C.steel, K.steel); for (let i = 0; i < 4; i++) m.box(s - 0.9, s + 0.9, t - k * (0.22 - i * 0.12) - 0.05, t - k * (0.22 - i * 0.12) + 0.05, y + 0.42, y + 0.46, 0x7a4a2a, 0, 0, { bottom: true }); for (let i = 0; i < 3; i++) m.box(s - 0.9, s + 0.9, t + k * 0.24 - 0.02, t + k * 0.24 + 0.02, y + 0.55 + i * 0.12, y + 0.64 + i * 0.12, 0x7a4a2a, 0, 0, { bottom: true }); }, M.bench, along(s), turn(across(s), k));
  for (const [s, t] of BINS) pair(s, t, B, (m) => { m.cyl(s, t, 0.21, B, B + 0.85, 0x5a5d60, K.steel, 0, 12); m.slab(s - 0.15, s + 0.15, t - 0.15, t + 0.15, B + 0.851, C.black); }, (f) => M.bin(f, 0.21, 0.85), along(s), turn(across(s), Math.sign(t)));
  for (const [s, t] of TICKETS) { const f = s < 50 ? 1 : -1; pair(s, t, A, (q) => q.box(s - 0.33, s + 0.33, t - 0.48, t + 0.48, A, A + 1.85, 0x8c8f92, K.steel), M.ticketMachine, across(s), turn(along(s), f)); pr.sign(U.bilety, s + f * 0.335, t, A + 1.05, f > 0 ? 's1' : 's0', 1.5, 0.35, 0.93); }
  // Oprawy pod galeriami i w korytarzach.
  for (const c of COLS) for (const k of [-1, 1]) lamp(c + 3, k * 10.4, UNDER - 0.38, 1.4, 0.16, 0.08, 1.7, 0.3);
  for (const s of [-62, -56, -50, -44, -38]) lamp(s, 8, Y.hall + 2.82, 1.4, 0.2, 0.06, 1.6);
  for (const [s, t] of [[14.5, -15], [17, -19], [19, 15], [22, 19], [94, -15.4], [98, -15.4], [94, 16.2], [98, 16.2]]) lamp(s, t, UNDER - 0.08, 1.4, 0.2, 0.08, 1.7);
  for (const q of SHAFTS) for (let i = 1; i < 5; i++) { const s = (q.a + q.b) / 2, t = q.k * (i % 2 ? q.near - 0.7 : q.far + 0.7), y = -i * 2.16 + (i === 1 ? 1.95 : 2.0); lamp(s, t, y - 0.05, 1, 0.12, 0.05, 1.6); }
  return { solid: m, glass: g, prints: pr, boards: bd, shops, parts: D };
}
