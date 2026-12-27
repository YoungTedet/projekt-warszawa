// Pałac Kultury z pozostałych stron: Sala Kongresowa, portyki szczytowe, skrzydło z kinem, bramy na dziedzińce i plac budowy 2026.
// Bryły i wymiary: landmarks/palac-kultury.js. Wszystko poza napisami trafia do czterech siatek, po jednej na stronę budynku.
import { Carver } from './rzezbiarz.js';
import { FRAME, FLOOR, ENDS, END_FRONT, END_OUTER, WINGS, WING_COLS, GATES, GATE_V, ARCH, DRUM, HOARDING, CABINS, NETTING, STOCK, SKIP, CHEEK, PORTICOS, SIDE, SIDE_V, SIDE_COLS, onDrum } from '../palac-kultury.js';
import { HUBBA } from '../palac-zachod.js';
import { TAG, tagged, plain, turned, figure, candelabrum, column, arcBand, console as bracket, cartouche } from './palac-rzezba.js';

const WALL = 0xc6b99f, TRIM = 0xdad0bb, PALE = 0xe4dbc7, STATUE = 0xcfc3a7, BRONZE = 0x2b2620, ZINC = 0x8d9493, INNER = 0xb7a98d;
const sgn = (d) => (d === 'S' || d === 'W' ? 1 : -1), along = (d) => d === 'E' || d === 'W';

export function boki(sign) {
  const c = new Carver(FRAME);
  // Prostopadłościan na ścianie d o licu p: od t0 do t1, y0…y1, grubość out.
  const on = (k, d, p, t0, t1, y0, y1, out, col, o = { bottom: out > 0.25 && y0 > 1.7 }) => (along(d) ? k.box(t0, t1, p - sgn(d) * 0.05, p + sgn(d) * out, y0, y1, col, o) : k.box(p - sgn(d) * 0.05, p + sgn(d) * out, t0, t1, y0, y1, col, o));
  // Okno z ramą z brązu i kamienną opaską.
  const pane = (k, d, p, t, y0, y1, w, { rows = 1, cols = 2, frame = 0.16, glass = 0.1 } = {}) => {
    k.win(d, p, t, y0, y1, w, { rows, cols, out: glass });
    plain(k, () => { for (let i = 0; i <= cols; i++) { const x = t - w / 2 + (w * i) / cols; on(k, d, p, x - 0.05, x + 0.05, y0, y1, glass + 0.07, BRONZE); } for (let i = 0; i <= rows; i++) { const y = y0 + ((y1 - y0) * i) / rows; on(k, d, p, t - w / 2, t + w / 2, y - 0.05, y + 0.05, glass + 0.06, BRONZE); } });
    if (frame) { on(k, d, p, t - w / 2 - frame * 1.6, t - w / 2, y0, y1, frame, TRIM); on(k, d, p, t + w / 2, t + w / 2 + frame * 1.6, y0, y1, frame, TRIM); on(k, d, p, t - w / 2 - frame * 1.6, t + w / 2 + frame * 1.6, y1, y1 + 0.3, frame + 0.06, TRIM); }
  };
  // Drzwi: ciemne skrzydła z jasnymi szybami, nad nimi nadświetle.
  const door = (k, d, p, t, y0, y1, w) => { pane(k, d, p, t, y0 + 0.02, y1, w, { rows: 3, cols: 4, frame: 0.14 }); plain(k, () => { on(k, d, p, t - w / 2, t + w / 2, y0, y0 + 0.75, 0.2, BRONZE); for (const s of [-0.1, 0.1]) on(k, d, p, t + s - 0.02, t + s + 0.02, y0 + 0.95, y0 + 1.6, 0.26, 0xa98a4c); }); };
  // Wypełnienie łuku nad prostokątnym otworem: lico w płaszczyźnie p, podniebienie na głębokość deep.
  const arch = (k, d, p, t, r, spring, top, deep, col) => {
    const s = sgn(d), P = (x, y, o) => (along(d) ? [t + x, y, p + s * o] : [p + s * o, y, t + x]), n = 14, O = along(d) ? [0, 0, s] : [s, 0, 0], q = (i) => { const a = Math.PI * (i / n); return [-Math.cos(a) * r, spring + Math.sin(a) * r]; };
    for (let i = 0; i < n; i++) { const a = q(i), b = q(i + 1); k.face([P(a[0], a[1], 0), P(b[0], b[1], 0), P(b[0], top, 0), P(a[0], top, 0)], col, O); k.face([P(a[0], a[1], 0), P(b[0], b[1], 0), P(b[0], b[1], -deep), P(a[0], a[1], -deep)], col, along(d) ? [-(a[0] + b[0]), -1, 0] : [0, -1, -(a[0] + b[0])]); }
  };
  const ceiling = (k, u0, u1, v0, v1, y, nu, nv) => tagged(k, TAG.PORCH, () => {
    k.face([[u0, y, v0], [u1, y, v0], [u1, y, v1], [u0, y, v1]], 0x9c9078, [0, -1, 0]);
    for (let i = 0; i <= nu; i++) { const u = u0 + ((u1 - u0) * i) / nu; k.box(u - 0.2, u + 0.2, v0, v1, y - 0.22, y, INNER, { bottom: true }); } for (let j = 0; j <= nv; j++) { const v = v0 + ((v1 - v0) * j) / nv; k.box(u0, u1, v - 0.2, v + 0.2, y - 0.22, y, INNER, { bottom: true }); }
  });
  const urn = (u, v, y, s = 1) => { c.box(u - 0.62 * s, u + 0.62 * s, v - 0.62 * s, v + 0.62 * s, y, y + 1.1 * s, TRIM); plain(c, () => c.lathe(u, v, [[0.5, 0], [0.5, 0.12], [0.24, 0.35], [0.46, 0.95], [0.56, 1.35], [0.4, 1.6], [0.22, 1.7], [0.3, 1.95], [0.16, 2.3], [0, 2.6]].map(([r, h]) => [r * s, y + (1.1 + h) * s]), 10, PALE)); };

  // --- Sala Kongresowa ---
  const D = DRUM, [dx, dz] = c.world(D.u, D.v), K = (deg) => turned(c, { x: dx, z: dz, angle: FRAME.angle - deg }), F = FLOOR.terrace, deg = (m, r = D.r) => (Math.asin(m / r) * 180) / Math.PI;
  for (const a of D.portals) {
    const k = K(a), n = D.r - 5.2;
    for (const t of D.cols) column(k, t, 39.6, 0.72, F, 10.7, PALE);
    tagged(k, TAG.PORCH, () => { k.panel('W', n, -6.6, 6.6, F, 10.7, INNER, null, 0.04); k.panel('S', -6.6, n, 40.3, F, 10.7, INNER, null, 0.03); k.panel('N', 6.6, n, 40.3, F, 10.7, INNER, null, 0.03); });
    ceiling(k, -6.6, 6.6, n, 40.5, 10.68, 6, 2);
    for (const t of [-4.15, 0, 4.15]) { door(k, 'W', n, t, F, 4.1, 3); pane(k, 'W', n, t, 4.5, 9.4, 3, { rows: 3, cols: 3 }); }
    for (const t of [-2.08, 2.08, -6.1, 6.1]) on(k, 'W', n, t - 0.36, t + 0.36, F, 10.2, 0.3, TRIM);
    for (const [d, p] of [['S', -6.6], ['N', 6.6]]) pane(k, d, p, 38.2, 4.6, 8.4, 1.5, { rows: 3 });
    for (const e of [-12.6, 12.6]) { const [u, v] = onDrum(a + e, 0, D.terrace + 0.9); candelabrum(c, u, F + CHEEK + 0.02, v); }
    sign.arc(c, 'sala', D.u, D.v, D.r + 0.12, a, 11.38, 1.55);
    for (const e of [-1, 1]) plain(k, () => { const s = e * 9.1; for (const y of [0.5, 0.95]) k.bar([s, y + F, 46.6], [s, y, 49.6], 0.05, BRONZE); for (const [q, y] of [[46.7, F], [48.1, 0.7], [49.5, 0]]) k.bar([s, y, q], [s, y + 0.97, q], 0.05, BRONZE); });
  }
  for (const a of D.windows) {
    const k = K(a), n = D.r - 0.45;
    pane(k, 'W', n, 0, 5.5, 10.1, 2.7, { rows: 3, cols: 2, frame: 0 }); if (Math.abs(a) < 40) door(k, 'W', n, 0, F, 4.1, 2.7); else pane(k, 'W', n, 0, 2.1, 4.1, 2.7, { rows: 1, cols: 2, frame: 0 });
    k.box(-1.5, 1.5, n - 0.1, D.r + 0.06, 4.1, 4.5, TRIM); k.box(-1.5, 1.5, n - 0.1, D.r - 0.12, 4.5, 5.2, WALL); k.box(-1.2, 1.2, n, D.r - 0.02, 4.62, 5.06, PALE); k.box(-1.6, 1.6, n - 0.1, D.r + 0.1, 5.2, 5.5, TRIM); k.box(-1.5, 1.5, n - 0.1, D.r - 0.05, 10.1, 10.7, TRIM);
    for (const t of [-2.35, 2.35]) { k.box(t - 0.68, t + 0.68, 40.6, D.r + 0.34, F, 10.05, PALE); k.box(t - 0.8, t + 0.8, 40.6, D.r + 0.46, F, F + 0.55, PALE); k.box(t - 0.76, t + 0.76, 40.6, D.r + 0.44, 10.05, 10.2, TRIM); k.box(t - 0.84, t + 0.84, 40.6, D.r + 0.54, 10.36, 10.7, PALE, { bottom: true }); }
  }
  D.niches.forEach((a, i) => { const k = K(a), p = Math.sqrt(D.r ** 2 - 0.85 ** 2); arch(k, 'W', p + 0.01, 0, 0.85, 4.05, 4.92, 0.8, WALL); k.box(-1.05, 1.05, D.r - 0.1, D.r + 0.16, 2.12, 2.3, TRIM); figure(k, 0, 2.3, D.r - 0.36, i % 4, STATUE); });
  sign.arc(c, 'restauracja', D.u, D.v, D.r + 0.08, 35, 6.9, 0.95); sign.arc(c, 'klub', D.u, D.v, D.r + 0.08, 15, 6.9, 0.95);
  // Cokół i pas pod belkowaniem w przerwach między portalami i oknami.
  const gaps = [...D.portals.map((a) => [a, deg(6.6)]), ...D.windows.map((a) => [a, deg(3.2)])].sort((p, q) => p[0] - q[0]); let from = -84;
  for (const [a, h] of [...gaps, [84, 0]]) { if (a - h > from + 0.5) arcBand(c, D.u, D.v, [[D.r, F], [D.r + 0.14, F], [D.r + 0.14, F + 0.5], [D.r, F + 0.62]], from, a - h, 2.25, TRIM); from = a + h; }
  const B = (P, col, step = 2.25) => arcBand(c, D.u, D.v, P, -90, 90, step, col);
  B([[41.02, 11.85], [41.28, 11.9], [41.34, 12.0], [41.7, 12.12]], TRIM); B([[42, 13.16], [42, 13.24], [38.4, 13.55]], ZINC); B([[38.42, 15.5], [38.62, 15.55], [38.62, 15.75], [38.42, 15.8]], TRIM); B([[40.05, 17.66], [40.05, 17.74], [39.2, 17.9]], ZINC); B([[39.24, 18.86], [39.24, 18.94], [38.9, 18.95]], ZINC);
  for (let i = 0; i < 118; i++) bracket(K(-88.5 + i * 1.513), 0, 38.4, 16.9, 1.2, 1.3, 0.46, TRIM);
  for (let i = 0; i < 24; i++) pane(K(-82.8 + i * 7.2), 'W', 38.4, 0, 13.95, 14.95, 1.35, { cols: 2, frame: 0.1 });
  for (const [r, y] of [[26.5, 22.6], [23.8, 24.5], [21.6, 25.7]]) arcBand(c, D.u, D.v, [[r, y - 0.35], [r + 0.2, y - 0.3], [r + 0.3, y - 0.05], [r + 0.3, y + 0.05]], 0, 360, 4, TRIM);
  plain(c, () => { // świetlik na środku i kominki wentylacji
    c.lathe(D.u, D.v, [[1.7, 26.3], [1.7, 27.1], [1.5, 27.3], [0, 27.6]], 20, 0xa9b1b3); for (let i = 0; i < 9; i++) { const a = -70 + i * 17.5 + (i % 3) * 3, [u, v] = onDrum(a, 0, 31.5 + (i % 2) * 2.6); c.box(u - 0.6, u + 0.6, v - 0.45, v + 0.45, 18.9, 19.5 + (i % 3) * 0.25, 0x9ba0a0); }
    // Zielone świetliki ogrodu zimowego między wieżą a salą.
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const u = -14.6 + i * 3.2, v = 36.4 + j * 2.9; c.taper(u, v, 1.45, 0.05, 18.05, 19.9, (i + j) % 2 ? 0x3f6b3c : 0x557f49); }
  });
  for (const u of [39.4, -42.6]) for (const v of [81.4, 69]) urn(u, v, 18.35, 1.35);

  // --- portyki szczytowe ---
  const NAMES = [['mlodziez'], ['muzeum'], ['dramat'], ['lalki', [4, 1, 5]]];
  ENDS.forEach(([d, wall, v, front], e) => {
    const W = d > 0 ? 'S' : 'N', F = FLOOR.end, back = front - d * 2.2, lo = Math.min(wall, front - d * 0.3), hi = Math.max(wall, front - d * 0.3);
    for (const o of END_FRONT) column(c, front - d, v + o, 0.72, F, 10.7, PALE); for (const o of END_OUTER) column(c, back - d, v + o, 0.72, F, 10.7, PALE);
    tagged(c, TAG.PORCH, () => c.panel(W, wall, v - 11.3, v + 11.3, F, 10.7, INNER, null, 0.04)); ceiling(c, lo, hi, v - 7.2, v + 7.2, 10.68, 2, 4); ceiling(c, Math.min(wall, back - d * 0.3), Math.max(wall, back - d * 0.3), v - 11.3, v + 11.3, 10.66, 1, 6);
    for (const o of [-4.13, 0, 4.13]) { door(c, W, wall, v + o, F, 4.5, 2.1); pane(c, W, wall, v + o, 6.3, 9.7, 2.1, { rows: 2 }); }
    for (const o of [-10.2, -6.2, -2.07, 2.07, 6.2, 10.2]) { on(c, W, wall, v + o - 0.6, v + o + 0.6, F, 10.3, 0.35, TRIM); on(c, W, wall, v + o - 0.72, v + o + 0.72, 10.3, 10.7, 0.5, TRIM); }
    sign.flat(c, NAMES[e][0], W, front, v, 11.85, 1.7, 0.16); (NAMES[e][1] ?? []).forEach((n, i) => sign.poster(c, n, W, front - d * 1.0, v - 4.13 + i * 4.13, 4.9, 9.1, 1.75));
    for (const [r, h] of [[0.18, 11.05], [0.1, 12.7]]) on(c, W, front, v - 7.4, v + 7.4, h, h + 0.16, r, TRIM);
    for (const e of [-1, 1]) candelabrum(c, front + d * 1.45, F + CHEEK, v + e * 10.95);
  });

  // --- skrzydła środkowe ---
  for (const w of WINGS) {
    const W = w.d > 0 ? 'S' : 'N', d = w.d, F = FLOOR.end, [a, b] = w.face, [p, q] = w.side;
    for (const o of WING_COLS) column(c, w.front - d * 1.05, w.v + o, 0.8, 1.9, 14.2, PALE, true);
    tagged(c, TAG.PORCH, () => c.panel(W, w.wall, w.v - 7.7, w.v + 7.7, F, 14.2, INNER, null, 0.04)); ceiling(c, Math.min(w.wall, w.front - d * 0.2), Math.max(w.wall, w.front - d * 0.2), w.v - 7.6, w.v + 7.6, 14.16, 1, 6);
    for (const o of [-4.5, 0, 4.5]) {
      door(c, W, w.wall, w.v + o, F, 4.4, 2.4); pane(c, W, w.wall, w.v + o, 5.6, 7.8, 2.2, { rows: 2 }); pane(c, W, w.wall, w.v + o, 9.6, 13.4, 2.6, { rows: 3, cols: 3 }); on(c, W, w.wall, w.v + o - 1.1, w.v + o + 1.1, 8.3, 9.1, 0.16, 0x8f7a4e);
      pane(c, W, w.wall, w.v + o, 20.4, 22.7, 2.2, { frame: 0.28 });
    }
    if (d > 0) { sign.flat(c, 'kino', W, w.front, w.v, 16, 2, 0.16); for (const [i, o] of [[1, -4.47], [2, 4.47]]) sign.poster(c, i, W, w.front - d, w.v + o, 6.6, 12.4, 2.4); }
    on(c, W, w.front, w.v - 7.75, w.v + 7.75, 14.95, 15.15, 0.14, TRIM);
    // Gzyms na konsolach: czoło, jego boki i cofnięte skrzydełka.
    const row = (dir, plane, t0, t1, y, h, out) => { const s = sgn(dir), k = turned(c, along(dir) ? { x: c.world(0, plane)[0], z: c.world(0, plane)[1], angle: FRAME.angle + (s > 0 ? 0 : 180) } : { x: c.world(plane, 0)[0], z: c.world(plane, 0)[1], angle: FRAME.angle + (s > 0 ? -90 : 90) }), n = Math.max(1, Math.round((t1 - t0) / 1.2)), way = along(dir) ? s : -s; for (let i = 0; i < n; i++) bracket(k, way * (t0 + ((i + 0.5) * (t1 - t0)) / n), 0, y, h, out, 0.52, TRIM); };
    row(W, w.wall, a, b, 27.6, 1.5, 0.95); row(W, w.flank, p, a, 25.4, 1.3, 0.75); row(W, w.flank, b, q, 25.4, 1.3, 0.75); for (const [dir, plane] of [['E', a], ['W', b]]) row(dir, plane, Math.min(w.flank, w.wall), Math.max(w.flank, w.wall), 27.6, 1.5, 0.95); for (const [dir, plane] of [['E', p], ['W', q]]) row(dir, plane, Math.min(d * 40, w.flank), Math.max(d * 40, w.flank), 25.4, 1.3, 0.75);
    on(c, W, w.wall, a, b, 18.3, 18.7, 0.16, TRIM); on(c, W, w.wall, a, b, 25.5, 25.8, 0.14, TRIM);
    for (const t of [(p + a) / 2, (b + q) / 2]) for (const y of [2.8, 7, 11.2, 15.4, 20]) pane(c, W, w.flank, t, y, y + 2.1, 1.8, { frame: 0.12 });
    // Attyka: płyta z ramą, trzy szczyty, urny.
    const pl = w.wall - d * 2.2, T = 33, P = (x, y, o) => [pl - d * 0.6 + o, y, w.v + x];
    on(c, W, pl, w.v - 2.3, w.v + 2.3, 29.2, 32, 0.22, TRIM); on(c, W, pl, w.v - 1.9, w.v + 1.9, 29.6, 31.6, 0.28, PALE); for (const o of [-6.4, 6.4]) on(c, W, pl, w.v + o - 2.6, w.v + o + 2.6, 29.8, 31.6, 0.14, PALE);
    for (const [o, r, h] of [[0, 3.1, 4.2], [-7.4, 1.9, 2.6], [7.4, 1.9, 2.6]]) {
      const n = 16, R = (i) => { const f = Math.PI * (i / n), k = 1 + 0.07 * Math.cos(f * 14); return [o - Math.cos(f) * r * k, T + Math.sin(f) ** 0.8 * h * k]; };
      for (const s of [0.35, -0.35]) c.face([P(o, T, s), ...Array.from({ length: n + 1 }, (_, i) => P(...R(i), s))], TRIM, [s, 0, 0]);
      for (let i = 0; i < n; i++) { const A = R(i), Z = R(i + 1); c.face([P(...A, -0.35), P(...Z, -0.35), P(...Z, 0.35), P(...A, 0.35)], TRIM, [0, A[1] + Z[1] - 2 * T + 0.01, A[0] + Z[0] - 2 * o]); }
      c.lathe(P(0, 0, 0)[0], w.v + o, [[0.34 * r / 3, T + h * 0.98], [0.5 * r / 3, T + h * 1.1], [0.26 * r / 3, T + h * 1.24], [0.4 * r / 3, T + h * 1.34], [0, T + h * 1.62]], 8, TRIM);
    }
    for (const o of [-10.2, -4.5, 4.5, 10.2]) urn(P(0, 0, 0)[0], w.v + o, T, Math.abs(o) > 9 ? 1.15 : 0.95);
    for (const e of [-1, 1]) candelabrum(c, w.front + d * 1.45, F + CHEEK, w.v + e * 9.1);
  }

  // --- bramy na dziedzińce ---
  for (const { u, w, year } of GATES) {
    const [v0, v1] = GATE_V, top = ARCH.spring + ARCH.r;
    for (const s of [-1, 1]) { arch(c, 'W', v1 + 0.01, u + s * ARCH.at, ARCH.r, ARCH.spring, top + 0.02, (v1 - v0) / 2 + 0.02, WALL); arch(c, 'E', v0 - 0.01, u + s * ARCH.at, ARCH.r, ARCH.spring, top + 0.02, (v1 - v0) / 2 + 0.02, WALL); c.box(u + s * ARCH.at - 0.35, u + s * ARCH.at + 0.35, v1, v1 + 0.22, top - 0.25, top + 0.75, TRIM, { bottom: true }); }
    for (const o of [-7.3, -0.85, 0.85, 7.3]) column(c, u + o, v1 + 1.05, 0.62, 0.35, 10.7, PALE);
    c.face([[u - 8.6, 10.69, v1], [u + 8.6, 10.69, v1], [u + 8.6, 10.69, v1 + 1.9], [u - 8.6, 10.69, v1 + 1.9]], INNER, [0, -1, 0]);
    c.box(u - w, u + w, v1, v1 + 0.16, 13.3, 13.6, TRIM); cartouche(c, u, v1 + 0.5, 15.2, 1.12, 0xd2bf97); sign.flat(c, 'y' + year, 'W', v1 + 0.5 + 0.56, u, 15.75, 1, 0.03);
  }

  // --- drobne portyki i kolumnady od placu ---
  for (const [u, v, d] of PORTICOS) {
    const E = d < 0 ? 'E' : 'W', wall = v - d * 5.1; for (const o of [-4.7, -1.75, 1.75, 4.7]) column(c, u + o, v - d * 1.1, 0.6, FLOOR.small, 9.6, PALE, false, d > 0 && u === HUBBA.u ? [HUBBA.base.r, HUBBA.base.h, 0x4c4843] : null);
    tagged(c, TAG.PORCH, () => c.panel(E, wall, u - 5.9, u + 5.9, FLOOR.small, 9.6, INNER, null, 0.03)); ceiling(c, u - 5.9, u + 5.9, Math.min(wall, v - d * 0.2), Math.max(wall, v - d * 0.2), 9.58, 4, 1);
    for (const o of [-3.2, 0, 3.2]) { door(c, E, wall, u + o, FLOOR.small, 4.2, 1.9); pane(c, E, wall, u + o, 5.2, 8.4, 1.9, { rows: 2 }); }
    const key = v < 0 ? (u > 0 ? 'dramat' : 'teatr') : u === 70 ? 'info' : u === -75 ? 'technika' : null; if (key) sign.flat(c, key, E, v, u, 11.1, key === 'teatr' ? 1.5 : 1.05, 0.12);
  }
  SIDE.forEach(([u, d], e) => {
    const S = d > 0 ? 'S' : 'N', wall = u - d * 4.05; for (const o of SIDE_COLS) column(c, u - d, SIDE_V + o, 0.68, FLOOR.side, 9.6, PALE);
    tagged(c, TAG.PORCH, () => c.panel(S, wall, SIDE_V - 10.4, SIDE_V + 10.4, FLOOR.side, 9.6, INNER, null, 0.03)); ceiling(c, Math.min(wall, u - d * 0.2), Math.max(wall, u - d * 0.2), SIDE_V - 10.4, SIDE_V + 10.4, 9.58, 1, 5);
    for (const o of [-4.13, 0, 4.13]) { door(c, S, wall, SIDE_V + o, FLOOR.side, 4.2, 2.4); pane(c, S, wall, SIDE_V + o, 5.4, 8.6, 2.4, { rows: 2 }); if (!e) sign.poster(c, [0, 3, 5][Math.round(o / 4.13) + 1], S, u - d, SIDE_V + o, 4, 8, 1.7); }
    sign.flat(c, e ? 'dramat' : 'teatr', S, u, SIDE_V, 11.1, 1.5, 0.12);
  });
  // Posągi w edykułach na długich ścianach pawilonów, między oknami.
  [[-86.25, -85.6, 'E'], [-107.65, -85.6, 'E'], [81.32, -86, 'E'], [102.58, -86, 'E'], [-85.4, 85.45, 'W'], [-107, 85.45, 'W'], [82.92, 85.1, 'W'], [105.4, 85.1, 'W']].forEach(([u, v, d], i) => {
    const k = turned(c, { x: c.world(u, v)[0], z: c.world(u, v)[1], angle: FRAME.angle + (d === 'W' ? 0 : 180) }), y = 2.2;
    k.box(-1, 1, 0, 0.75, y - 0.7, y, TRIM, { bottom: true }); for (const s of [-1, 1]) k.box(s * 0.72, s * 0.94, 0, 0.6, y, y + 2.95, TRIM); arch(k, 'W', 0.6, 0, 0.72, y + 2.15, y + 2.95, 0.6, WALL); k.box(-1, 1, 0, 0.72, y + 2.95, y + 3.2, TRIM); k.panel('W', 0, -0.72, 0.72, y, y + 2.95, 0x9a8d74, null, 0.03); figure(k, 0, y, 0.38, (i + 1) % 4, STATUE);
  });
  for (const [u0, u1] of [[-122, -73], [68, 118]]) for (const [v0, v1] of [[-81, -56], [53, 79]]) for (const [u, v] of [[u0 + 0.6, v0 + 0.6], [u1 - 0.6, v0 + 0.6], [u1 - 0.6, v1 - 0.6], [u0 + 0.6, v1 - 0.6]]) urn(u, v, 23.5, 1.2);

  // --- remont Sali Kongresowej: płot, siatka, materiały, kontenery zaplecza ---
  plain(c, () => {
    for (let i = 1; i < HOARDING.length; i++) {
      const [a, b] = [HOARDING[i - 1], HOARDING[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 2.4)), at = (s, o = 0) => [a[0] + ((b[0] - a[0]) * s) / L - ((b[1] - a[1]) / L) * o, a[1] + ((b[1] - a[1]) * s) / L + ((b[0] - a[0]) / L) * o];
      for (let j = 0; j < n; j++) { const p = at((j * L) / n + 0.03), q = at(((j + 1) * L) / n - 0.03), col = (i + j) % 5 === 2 ? 0x9fa6a8 : 0xd9dbd8; for (const o of [0.05, -0.05]) { const P = at((j * L) / n + 0.03, o), Q = at(((j + 1) * L) / n - 0.03, o); c.face([[P[0], 0.12, P[1]], [Q[0], 0.12, Q[1]], [Q[0], 2.1, Q[1]], [P[0], 2.1, P[1]]], o > 0 ? col : 0xb9bcba, [P[0] - p[0], 0, P[1] - p[1]]); } c.bar([p[0], 2.12, p[1]], [q[0], 2.12, q[1]], 0.09, 0x7d8486); const m = at((j * L) / n); c.bar([m[0], 0, m[1]], [m[0], 2.2, m[1]], 0.09, 0x6f7678); c.box(m[0] - 0.3, m[0] + 0.3, m[1] - 0.3, m[1] + 0.3, 0, 0.14, 0x8c8c88); }
    }
    // Pomarańczowa siatka na tarasie po stronie robót.
    const mesh = (a0, a1) => { for (let a = a0; a < a1 - 0.1; a += 3) { const p = onDrum(a, 0, 45.9), q = onDrum(Math.min(a1, a + 3), 0, 45.9); for (let r = 0; r < 7; r++) c.bar([p[0], F + 0.12 + r * 0.15, p[1]], [q[0], F + 0.12 + r * 0.15, q[1]], 0.045, 0xd9601f); c.bar([p[0], F, p[1]], [p[0], F + 1.15, p[1]], 0.07, 0x9a5a30); } }; for (const n of NETTING) mesh(...n);
    // Palety, worki, rury i kontener na gruz między tarasem a płotem.
    STOCK.forEach(([u, v, r], i) => { const k = turned(c, { x: c.world(u, v)[0], z: c.world(u, v)[1], angle: 70 + r * 40 }), h = 0.7 + (i % 3) * 0.35; k.box(-0.75, 0.75, -0.55, 0.55, 0, 0.14, 0x9a7a50); if (i % 2) { for (const s of [-0.38, 0.38]) k.box(s - 0.34, s + 0.34, -0.45, 0.45, 0.14, h, 0xe3e1da); } else k.box(-0.65, 0.65, -0.48, 0.48, 0.14, h, [0xb39f7c, 0xa8a39a, 0x8f5a3e][(i / 2) % 3]); });
    { const k = turned(c, { x: c.world(...SKIP)[0], z: c.world(...SKIP)[1], angle: 118 }); k.box(-2.2, 2.2, -1, 1, 0.12, 1.5, 0xb8892b, { top: 0x6f675a }); for (const s of [-1.4, 0, 1.4]) k.box(s - 0.06, s + 0.06, -1.07, 1.07, 0.12, 1.5, 0x93701f); }
    for (const [u0, u1, v0, v1] of CABINS) for (const y of [0.1, 2.77]) {
      c.box(u0, u1, v0, v1, y, y + 2.65, 0xe1e4e4); for (const u of [u0, (u0 + u1) / 2, u1]) for (const v of [v0, v1]) c.box(u - 0.09, u + 0.09, v - 0.09, v + 0.09, y, y + 2.68, 0x7f97a8);
      for (const q of [y, y + 2.55]) c.box(u0 - 0.03, u1 + 0.03, v0 - 0.03, v1 + 0.03, q, q + 0.13, 0x7f97a8);
      for (const [d, p] of [['E', v0], ['W', v1]]) for (let i = 0; i < 4; i++) { const t = u0 + ((i + 0.5) * (u1 - u0)) / 4; if (d === 'E' && i % 2 && y < 1) c.panel(d, p, t - 0.45, t + 0.45, y + 0.15, y + 2.2, 0x9fb0b8); else c.win(d, p, t, y + 1, y + 2.1, 1.5, { cols: 2, out: 0.05 }); }
    }
  });
  return split(c);
}

// Cztery strony w osobnych siatkach: z chodnika widać naraz jedną lub dwie, a resztę odrzuca kamera.
function split(c) {
  const { p, n, c: col, e, i: idx } = c.mb, parts = [0, 1, 2, 3].map(() => { const k = new Carver(FRAME); k.seen = new Map(); return k; });
  for (let t = 0; t < idx.length; t += 3) {
    let u = 0, v = 0; for (let j = 0; j < 3; j++) { const [a, b] = c.local(p[idx[t + j] * 3], p[idx[t + j] * 3 + 2]); u += a / 3; v += b / 3; }
    const k = parts[v > 62 && Math.abs(u) < 66 ? 0 : u < 0 ? (v < 0 ? 1 : 2) : 3], m = k.mb;
    const id = [0, 1, 2].map((j) => { const q = idx[t + j]; let w = k.seen.get(q); if (w === undefined) { w = m.count; k.seen.set(q, w); for (let x = 0; x < 3; x++) { m.p.push(p[q * 3 + x]); m.n.push(n[q * 3 + x]); m.c.push(col[q * 3 + x]); } for (let x = 0; x < 4; x++) m.e.push(e[q * 4 + x]); } return w; });
    m.tri(...id);
  }
  return parts.filter((k) => k.mb.i.length);
}
