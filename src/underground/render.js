// Wygląd przejścia pod Rondem Dmowskiego i przejścia przy muzeum. Układ: przejscie.js, ściany: levels.js, druk: druk.js, wzory kamienia: metro-mesh.js.
import * as THREE from 'three';
import earcut from 'earcut';
import { Mesh3, K, stationMaterial } from './metro-mesh.js';
import { ST } from './metro-frame.js';
import { Print, CELL, SHOPS } from './druk.js';
import { underground, AREA } from './plan.js';
import { Y, ISLANDS, COLUMNS, LIFTS, BINS, liftBox, strip } from './przejscie.js';
import { PARAPET } from './levels.js';

const C = { floor: 0x5b5d60, edge: 0x2f3134, clad: 0x7b7a78, stair: 0x8a8a88, nose: 0x2a2b2d, plaster: 0x55534f, steel: 0x9aa0a4, black: 0x17181a, slate: 0x2c363c, curb: 0x8d8b86, ring: 0x9a958b, lamp: 0xfff6e6, marble: 0xcdbb9e, brown: 0x5a3a2c, wine: 0x5e1624, slats: 0xb4b5b1, band: 0x3a3b3d, safety: 0xd9b233 };
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const S0 = [[0, 0], [0, 0], [0, 0], [0, 0]];

// Trójkąty wielokąta bez obszarów `holes` (wielokąty wypukłe albo dowolne: dzielone na trójkąty).
const area2 = (r) => r.reduce((s, [x, z], i) => { const [X, Z] = r[(i + 1) % r.length]; return s + x * Z - X * z; }, 0);
const tris = (ring) => { const t = earcut(ring.flat()), out = []; for (let i = 0; i < t.length; i += 3) out.push([ring[t[i]], ring[t[i + 1]], ring[t[i + 2]]]); return out; };
const split = (poly, a, b) => { // [część po lewej, część po prawej] prostej a → b
  const L = [], R = [], d = poly.map(([x, z]) => (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]));
  poly.forEach((p, i) => { const j = (i + 1) % poly.length, q = poly[j]; if (d[i] >= 0) L.push(p); if (d[i] <= 0) R.push(p); if ((d[i] > 0 && d[j] < 0) || (d[i] < 0 && d[j] > 0)) { const m = lerp(p, q, d[i] / (d[i] - d[j])); L.push(m); R.push(m); } });
  return [L, R].map((r) => (r.length > 2 && Math.abs(area2(r)) > 1e-4 ? r : null));
};
export function subtract(ring, holes) {
  let list = tris(ring);
  for (const h of holes) for (let t of tris(h)) {
    if (area2(t) < 0) t = [...t].reverse(); const b = [Math.min(...t.map((p) => p[0])), Math.min(...t.map((p) => p[1])), Math.max(...t.map((p) => p[0])), Math.max(...t.map((p) => p[1]))];
    list = list.flatMap((poly) => {
      if (poly.every((p) => p[0] <= b[0]) || poly.every((p) => p[0] >= b[2]) || poly.every((p) => p[1] <= b[1]) || poly.every((p) => p[1] >= b[3])) return [poly];
      const out = []; let rest = poly; for (let i = 0; i < 3 && rest; i++) { const [inside, outside] = split(rest, t[i], t[(i + 1) % 3]); if (outside) out.push(outside); rest = inside; } return rest ? out : [poly];
    });
  }
  return list;
}

// Tablice kierunkowe: [numer w SIGNS, środek, dokąd patrzy idący, szerokość]
const BOARDS = [
  [1, [352.5, 178.9], [0.87, 0.5]], [0, [355, 180.2], [-0.87, -0.5]], [2, [361.8, 184.0], [0.9, 0.44]], [11, [378, 185.7], [-1, 0.03]], [0, [404, 184.95], [-1, 0.03]], [4, [409, 184.7], [1, -0.03]], [9, [358.3, 192.5], [-0.05, -1]], [7, [361.6, 236.5], [-0.2, -1], 3.4], [10, [426.5, 189.5], [0.35, 0.94], 3.6],
  [3, [405.5, 247.0], [0.94, -0.35], 3.6], [11, [398, 249.8], [-0.94, 0.35], 3.6], [8, [375.1, 256.6], [-0.24, 0.97], 3.4], [6, [374.3, 260.6], [-0.1, 1], 3.4], [5, [438.4, 242.6], [0, -1], 3.4], [12, [289, -54.3], [-0.94, 0.34], 3.8], [13, [291, -55.0], [0.94, -0.34], 3.8],
];

function build() {
  const { levels, pieces, lamps } = underground(), mine = pieces.filter((p) => p.look === 'rondo' || p.look === 'muzeum');
  const zone = (z) => (z < 0 ? 0 : z < 212 ? 1 : 2), M = [0, 1, 2].map(() => new Mesh3()), T = [0, 1, 2].map(() => new Print()), S = new Mesh3(), far = new Mesh3(); let shopNo = 0;
  const mid = (r) => r.reduce((s, p) => [s[0] + p[0] / r.length, s[1] + p[1] / r.length], [0, 0]);
  const put = (m, a, b, n, y0, y1, c, k = 0, p = 0, out = 0) => { const L = len(a, b); if (L < 0.005) return; const s = ST(...a)[0] + ST(...a)[1], P = (q, y) => [q[0] + n[0] * out, y, q[1] + n[1] * out], A = Array.isArray(y0) ? y0 : [y0, y0], B = Array.isArray(y1) ? y1 : [y1, y1]; m.quad([P(a, A[0]), P(b, A[1]), P(b, B[1]), P(a, B[0])], [n[0], 0, n[1]], c, [[s, A[0]], [s + L, A[1]], [s + L, B[1]], [s, B[0]]], k, p); };
  const flatQ = (m, a, b, c, d, y, col, up = 1, k = 0, p = 0) => m.quad([a, b, c, d].map(([x, z]) => [x, y, z]), [0, up, 0], col, [a, b, c, d], k, p);
  // Listwa: prostopadłościan wystający z linii a → b o d metrów w stronę n.
  const ledge = (m, a, b, n, d, y0, y1, c, k = 0, p = 0) => { const L = len(a, b); if (L < 0.01) return; const o = (q) => [q[0] + n[0] * d, q[1] + n[1] * d], t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; put(m, a, b, n, y0, y1, c, k, p, d); put(m, a, o(a), [-t[0], -t[1]], y0, y1, c, k, p); put(m, b, o(b), t, y0, y1, c, k, p); flatQ(m, a, b, o(b), o(a), y1, c, 1, k, p); flatQ(m, a, b, o(b), o(a), y0, c, -1, k, p); };
  const left = (a, b, n) => (-(b[1] - a[1]) * n[0] + (b[0] - a[0]) * n[1] > 0 ? [a, b] : [b, a]); // kolejność punktów dla Print.wall
  const print = (t, a, b, n, y0, y1, cell, glow, out) => { const [p, q] = left(a, b, n); t.wall(p, q, y0, y1, cell, glow, out); };

  // Ciąg lokali, plakatów i automatów na ścianie; świetlówki pod sufitem przed witrynami.
  const lights = (m, a, b, n, off, top, w = 0.6) => {
    const L = len(a, b); if (L < 1.6) return; const c = Math.max(1, Math.round(L / 1.55)), o = (t, e) => { const p = lerp(a, b, t); return [p[0] + n[0] * (off + e), p[1] + n[1] * (off + e)]; };
    for (let i = 0; i < c; i++) { const t0 = (i + 0.06) / c, t1 = (i + 0.94) / c; flatQ(m, o(t0, -0.13), o(t1, -0.13), o(t1, 0.13), o(t0, 0.13), top - 0.055, 0xd8d8d4, -1); for (const e of [-0.065, 0.065]) flatQ(m, o(t0, e - 0.022), o(t1, e - 0.022), o(t1, e + 0.022), o(t0, e + 0.022), top - 0.065, C.lamp, -1, K.glow, 1.5); if (i % 2 === 0 || c === 1) { const p = o((i + (c > 1 ? 1 : 0.5)) / c > 1 ? 0.5 : (i + 1) / Math.max(c, 1.0001), 0); lamps.push([Math.min(Math.max(p[0], AREA.x), AREA.x + AREA.w), top - 0.1, p[1], w]); } }
  };
  const front = (m, t, a, b, n, y, top, look) => {
    const L = len(a, b), wine = look === 'muzeum', h = Math.min(2.5, top - y - 0.18), cnt = Math.max(1, Math.round((L - 0.3) / 3.5)), at = (i) => lerp(a, b, (0.15 + ((L - 0.3) * i) / cnt) / L);
    for (let i = 0; i < cnt; i++) {
      const p = at(i), q = at(i + 1), w = len(p, q), u = (d) => lerp(p, q, d / w), r = shopNo++;
      if (r % 5 === 3) { // ściana z plakatami, planem albo automatem
        const kind = Math.floor(r / 5) % 4, c = w / 2; if (kind === 2) { ledge(m, u(c - 1.0), u(c - 0.2), n, 0.2, y, y + 1.85, 0xc89a10); print(t, u(c - 1.0), u(c - 0.2), n, y + 0.04, y + 1.84, CELL.machine, 0.3, 0.215); print(t, u(c + 0.15), u(c + 1.15), n, y + 0.75, y + 2.05, CELL.plan, 0.25, 0.05); ledge(m, u(c + 0.1), u(c + 1.2), n, 0.04, y + 0.7, y + 2.1, C.steel, K.steel); } else for (const o of w > 3 ? [-0.8, 0.8] : [0]) { ledge(m, u(c + o - 0.62), u(c + o + 0.62), n, 0.07, y + 0.55, y + 2.25, C.black); print(t, u(c + o - 0.57), u(c + o + 0.57), n, y + 0.6, y + 2.2, CELL.tall((r + (o > 0 ? 3 : 0)) % 6), 0.5, 0.08); }
        continue;
      }
      const s = (r * 7) % SHOPS.length, [x, cy, cw, ch] = CELL.shop(s), f = 66 / ch, yb = y + h * (1 - f); // szyld wystaje przed witrynę
      print(t, u(0.06), u(w - 0.06), n, y + 0.03, yb, [x, cy + 66, cw, ch - 66], 0.55, 0.03); ledge(m, u(0.03), u(w - 0.03), n, 0.16, yb, y + h, C.black); print(t, u(0.05), u(w - 0.05), n, yb + 0.01, y + h - 0.01, [x, cy, cw, 63], 0.6, 0.17);
      for (const e of [0.06, w - 0.06]) ledge(m, u(e - 0.05), u(e + 0.05), n, 0.1, y, yb, wine ? C.wine : 0xb9bcbd, K.steel); if (wine) ledge(m, u(0), u(w), n, 0.12, y, y + 0.28, C.wine);
    }
  };

  // ---------- posadzki i sufity ----------
  const deep = pieces.filter((p) => (p.sky || p.base !== undefined));
  for (const p of mine) {
    const m = M[zone(mid(p.ring)[1])], wine = p.look === 'muzeum';
    if (!p.ramp) m.area(p.ring, p.y, wine ? 0x74716c : C.floor, K.granite);
    if (p.sky) continue; if (p.id === 'tram-e-n' || p.id === 'tram-e-s') { m.area(p.ring, p.top, C.plaster, K.concrete, 0, -1); continue; }
    for (const r of subtract(p.ring, deep.filter((q) => q !== p && q.box[0] < p.box[2] && q.box[2] > p.box[0] && q.box[1] < p.box[3] && q.box[3] > p.box[1]).map((q) => q.ring))) m.area(r, p.top, wine ? C.slats : C.plaster, wine ? K.ribs : K.concrete, 0, -1);
  }

  // ---------- ściany ----------
  const quiet = /winda|tram-e/, own = new Set(mine);
  for (const w of levels.walls) {
    if (!own.has(w.p)) continue; const { p, a, b, n, q } = w, z = zone((a[1] + b[1]) / 2), m = M[z], t = T[z], wine = p.look === 'muzeum', L = len(a, b);
    if (w.open) {
      if (w.street || !q || q.lift) continue;
      const lo = q.topAt(...lerp(a, b, 0.5)), hi = p.sky ? 0 : p.top; if (!(lo < hi - 0.02)) continue; put(m, a, b, n, lo, hi, p.sky ? C.band : C.plaster, p.sky ? K.granite : K.concrete);
      if (p.sky && L > 2.5) { const W = Math.min(L * 0.86, 5) / 2 / L, A = lerp(a, b, 0.5 - W), B = lerp(a, b, 0.5 + W); ledge(m, A, B, n, 0.08, lo + 0.12, -0.06, C.black); print(t, A, B, n, lo + 0.16, -0.1, CELL.wide((shopNo += 2) % 6), 0.35, 0.09); }
      continue;
    }
    const top = p.sky ? 0 : w.y1; put(m, a, b, n, w.y0, top, p.sky ? C.clad : wine ? C.marble : C.clad, p.sky ? K.granite : wine ? K.tile : K.panel, wine ? 0.4 : 0.9);
    if (p.base !== undefined) { const h = levels.at((a[0] + b[0]) / 2 - n[0] * 0.15, (a[1] + b[1]) / 2 - n[1] * 0.15).find((r) => r !== p && !r.sky && !r.ramp); if (h) put(m, a, b, [-n[0], -n[1]], h.y, h.top, C.clad, K.panel, 0.9, 0.01); }
    if (p.sky || p.ramp) continue;
    const e = (q2) => [q2[0] + n[0] * 0.45, q2[1] + n[1] * 0.45]; if (L > 1) { flatQ(m, a, b, e(b), e(a), p.y + 0.004, wine ? 0x4b3b34 : C.edge, 1, K.granite); put(m, a, b, n, p.top - 0.2, p.top, wine ? C.brown : C.band, 0, 0, 0.012); }
    if (L >= 3.2 && !quiet.test(p.id)) front(m, t, a, b, n, p.y, p.top, p.look); if (L > 1.6) lights(m, a, b, n, wine ? 1.1 : 0.85, p.top, quiet.test(p.id) ? 0.9 : 0.62);
    if (wine && L > 8) for (let i = 0, k = Math.round(L / 4.4); i <= k; i++) { const c = lerp(a, b, Math.min(1 - 0.3 / L, Math.max(0.3 / L, i / k))), d = [((b[0] - a[0]) / L) * 0.27, ((b[1] - a[1]) / L) * 0.27]; ledge(m, [c[0] - d[0], c[1] - d[1]], [c[0] + d[0], c[1] + d[1]], n, 0.22, p.y, p.top, C.brown, K.granite); const s = (k2) => [c[0] + d[0] * k2 + n[0] * 0.23, c[1] + d[1] * k2 + n[1] * 0.23], ap = [c[0] + n[0] * 0.38, p.y + 1.85, c[1] + n[1] * 0.38]; m.quad([[s(-0.8)[0], p.y + 2.2, s(-0.8)[1]], [s(0.8)[0], p.y + 2.2, s(0.8)[1]], ap, ap], [n[0], -0.3, n[1]], 0xffe7bd, S0, K.glow, 0.9); }
  }

  // ---------- lokale na wyspach, słupy, windy, kosze ----------
  const round = (r, fn) => { const c = mid(r); r.forEach((a, i) => { const b = r[(i + 1) % r.length], L = len(a, b); if (L < 0.02) return; let n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; const m = lerp(a, b, 0.5); if (n[0] * (m[0] - c[0]) + n[1] * (m[1] - c[1]) < 0) n = [-n[0], -n[1]]; fn(a, b, n, L); }); };
  const TOP = -1.2;
  for (const s of ISLANDS) round(strip(s.line, s.w), (a, b, n, L) => { const z = zone(a[1]); put(M[z], a, b, n, Y, TOP, C.clad, K.panel, 0.9); if (L > 3) { front(M[z], T[z], a, b, n, Y, TOP, 'rondo'); lights(M[z], a, b, n, 0.8, TOP); } else { print(T[z], lerp(a, b, 0.2), lerp(a, b, 0.8), n, Y + 0.6, Y + 2.3, CELL.tall((shopNo += 5) % 6), 0.5, 0.03); } });
  for (const s of COLUMNS) {
    const z = zone(s.c[1]), m = M[z], [x, y] = s.c, [u, v] = ST(x, y);
    if (s.r) { m.cyl(u, v, s.r, Y, TOP, C.black, 0, 0, 24); for (const h of [0.35, 2.35]) m.cyl(u, v, s.r + 0.05, Y + h, Y + h + 0.1, C.steel, K.steel, 0, 24); for (let i = 0; i < 24; i++) { const A = (k) => [x + Math.cos((k / 24) * 6.28319) * (s.r + 0.02), y + Math.sin((k / 24) * 6.28319) * (s.r + 0.02)], c = CELL.tall((Math.floor(i / 6) + z * 2) % 6), N = ((i + 0.5) / 24) * 6.28319, f = 1 - (i % 6) / 6; T[z].quad([[A(i + 1)[0], Y + 0.45, A(i + 1)[1]], [A(i)[0], Y + 0.45, A(i)[1]], [A(i)[0], Y + 2.35, A(i)[1]], [A(i + 1)[0], Y + 2.35, A(i + 1)[1]]], [Math.cos(N), 0, Math.sin(N)], c, 0.45, f - 1 / 6, f); }
      for (const [r0, r1, c] of [[0.8, 1.2, C.ring], [1.6, 2.0, C.edge], [2.4, 2.75, C.ring]]) for (let i = 0; i < 36; i++) { const A = (k, r) => [x + Math.cos((k / 36) * 6.28319) * r, y + Math.sin((k / 36) * 6.28319) * r]; flatQ(m, A(i, r0), A(i + 1, r0), A(i + 1, r1), A(i, r1), Y + 0.006, c, 1, K.granite); }
    } else round([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + i * s.s, y + j * s.s]), (a, b, n) => { put(m, a, b, n, Y, TOP, C.brown, K.granite); put(m, a, b, n, Y, Y + 0.18, C.black, 0, 0, 0.012); });
  }
  for (const l of LIFTS) { const z = zone(l.c[1]), dl = Math.hypot(...l.d); round(liftBox(l), (a, b, n) => { put(M[z], a, b, n, Y, TOP, C.steel, K.steel); if ((n[0] * l.d[0] + n[1] * l.d[1]) / dl > 0.8) { print(T[z], lerp(a, b, 0.17), lerp(a, b, 0.83), n, Y, Y + 2.1, CELL.lift, 0.12, 0.02); ledge(M[z], lerp(a, b, 0.88), lerp(a, b, 0.95), n, 0.03, Y + 0.95, Y + 1.25, C.black); } }); }
  for (const [x, y] of BINS) { const m = M[zone(y)], [u, v] = ST(x, y); m.cyl(u, v, 0.2, Y, Y + 0.85, 0x4b5055, K.steel, 0, 14, true); m.cyl(u, v, 0.215, Y + 0.72, Y + 0.8, C.steel, K.steel, 0, 14); }
  for (const [i, c, d, W = 4.2] of BOARDS) { // tablica podwieszona pod sufitem, czytana przez idącego w stronę d
    const z = zone(c[1]), L = Math.hypot(...d), n = [-d[0] / L, -d[1] / L], s = [n[1], -n[0]], top = z ? TOP : -0.85, A = [c[0] - (s[0] * W) / 2, c[1] - (s[1] * W) / 2], B = [c[0] + (s[0] * W) / 2, c[1] + (s[1] * W) / 2], y0 = top - 0.52, y1 = top - 0.17;
    ledge(M[z], A, B, [-n[0], -n[1]], 0.09, y0, y1, 0xd9dbda); print(T[z], A, B, n, y0, y1, CELL.sign(i), 0.75, 0.01); for (const k of [0.12, 0.88]) { const p = lerp(A, B, k); M[z].bar([p[0], y1, p[1]], [p[0], top, p[1]], 0.012, C.steel, K.steel, 4); }
  }
  for (const p of mine) if (p.sky && p.to) { const d = [p.ramp.hi[0] - p.ramp.lo[0], p.ramp.hi[1] - p.ramp.lo[1]], L = Math.hypot(...d), n = [-d[0] / L, -d[1] / L], s = [n[1], -n[0]], c = [p.ramp.lo[0] + n[0] * 0.5, p.ramp.lo[1] + n[1] * 0.5], z = zone(c[1]); print(T[z], [c[0] - s[0] * 0.5, c[1] - s[1] * 0.5], [c[0] + s[0] * 0.5, c[1] + s[1] * 0.5], n, TOP - 0.36, TOP - 0.02, CELL.exit, 1, 0); ledge(M[z], [c[0] - s[0] * 0.5, c[1] - s[1] * 0.5], [c[0] + s[0] * 0.5, c[1] + s[1] * 0.5], [-n[0], -n[1]], 0.06, TOP - 0.36, TOP - 0.02, C.black); lamps.push([c[0], TOP - 0.1, c[1], 0.8]); }

  // ---------- schody ----------
  for (const p of mine) {
    if (!p.ramp) continue; const { lo, hi, y1, n } = p.ramp, m = M[zone(lo[1])], L = len(lo, hi), d = [(hi[0] - lo[0]) / L, (hi[1] - lo[1]) / L], h = p.w / 2, go = L / n, up = (y1 - p.y) / n, P = (t, o, y) => [lo[0] + d[0] * t - d[1] * o, y, lo[1] + d[1] * t + d[0] * o], uv = (t) => [[t, -h], [t, h], [t + go, h], [t + go, -h]];
    for (let i = 0; i < n; i++) { const y = p.y + i * up, t = i * go, edge = i === 0 || i === n - 1 ? C.safety : C.nose; m.quad([P(t, -h, y), P(t, h, y), P(t, h, y + up), P(t, -h, y + up)], [-d[0], 0, -d[1]], 0x6f6f6e, uv(t), K.granite); m.quad([P(t, -h, y + up), P(t, h, y + up), P(t + 0.05, h, y + up), P(t + 0.05, -h, y + up)], [0, 1, 0], edge, S0); m.quad([P(t + 0.05, -h, y + up), P(t + 0.05, h, y + up), P(t + go, h, y + up), P(t + go, -h, y + up)], [0, 1, 0], C.stair, uv(t), K.granite); }
    for (const o of p.w > 5.8 ? [-h + 0.09, 0, h - 0.09] : [-h + 0.09, h - 0.09]) { m.bar(P(-0.25, o, p.y + 0.92), P(0, o, p.y + 0.92), 0.022, C.black); m.bar(P(0, o, p.y + 0.92), P(L, o, y1 + 0.92), 0.022, C.black); for (let k = 0; k <= 4; k++) { const t = (L * k) / 4, y = p.y + ((y1 - p.y) * k) / 4; if (o) m.bar(P(t, o, y + 0.9), P(t, o + Math.sign(o) * 0.09, y + 0.84), 0.012, C.black, K.steel, 4); else m.bar(P(t, 0, y), P(t, 0, y + 0.92), 0.022, C.black); } }
  }

  // ---------- balustrady na chodniku ----------
  for (const w of levels.walls) {
    if (!own.has(w.p) || !w.p.sky || (w.open && (w.street || !w.q || w.q.sky))) continue; const { a, b, n } = w, L = len(a, b); if (L < 0.15) continue; const o = [-n[0], -n[1]], at = (t, y, d = 0.09) => { const p = lerp(a, b, t); return [p[0] + o[0] * d, y, p[1] + o[1] * d]; };
    if (w.open) { const t = lerp(a, b, 0.5), hi = Math.min(...w.y1); void t; void hi; }
    for (const m of [S, far]) { ledge(m, a, b, o, 0.2, -0.02, 0.2, C.curb, K.granite); put(m, a, b, n, -0.02, 0.2, C.curb, K.granite); m.bar(at(0, PARAPET), at(1, PARAPET), 0.03, C.slate, K.plain, 4); } S.bar(at(0, 0.28), at(1, 0.28), 0.016, C.slate, K.plain, 4);
    const k = Math.max(1, Math.round(L / 0.125)); for (let i = 0; i <= k; i++) { const post = i % 12 === 0 || i === k; if (post) for (const m of [S, far]) m.bar(at(i / k, 0.2), at(i / k, PARAPET), 0.026, C.slate, K.plain, 4); else S.bar(at(i / k, 0.28), at(i / k, PARAPET), 0.008, C.slate, K.plain, 3); }
  }
  return { M, T, S, far };
}

let kit = null;
const make = () => (kit ??= { ...build(), mat: stationMaterial() });
// Siatki leżące pod ziemią (trzy strefy po dwie siatki).
export function buildPassage() {
  const { M, T, mat } = make(), out = []; M.forEach((m, i) => { const a = new THREE.Mesh(m.build(), mat), b = T[i].mesh(); for (const o of [a, b]) { o.receiveShadow = true; o.name = 'przejście'; out.push(o); } }); return out;
}
// Murki i balustrady wokół zejść, widoczne z ulicy.
export function buildRailings() {
  const { S, far, mat } = make(), near = S.build(), o = new THREE.Mesh(near, mat); o.userData.lod = { at: 130, near, far: far.build(), gone: 700 }; o.castShadow = o.receiveShadow = true; o.boundingSphere = near.boundingSphere; o.name = 'przejście-balustrady'; return o;
}

// Maska głębi: nawierzchnie nie zapisują głębi, więc bez niej podziemia byłoby widać przez jezdnię. Otwory: wszystkie kawałki pod gołym niebem.
export function buildMask() {
  const N = 72, O = [AREA.x + AREA.w / 2, AREA.z + AREA.h / 2], ring = (r) => Array.from({ length: N }, (_, k) => [O[0] + Math.cos((k / N) * 2 * Math.PI) * r, O[1] + Math.sin((k / N) * 2 * Math.PI) * r]);
  const pos = [], put = (p, y) => pos.push(p[0], y, p[1]); for (const poly of subtract(ring(270), underground().levels.holes.map((p) => p.ring))) for (let i = 1; i < poly.length - 1; i++) { put(poly[0], -0.008); put(poly[i], -0.008); put(poly[i + 1], -0.008); }
  const step = [[270, -0.008], [380, -0.6], [460, -3], [1100, -3.95]]; for (let i = 1; i < step.length; i++) { const A = ring(step[i - 1][0]), B = ring(step[i][0]); for (let k = 0; k < N; k++) { const j = (k + 1) % N; put(A[k], step[i - 1][1]); put(A[j], step[i - 1][1]); put(B[j], step[i][1]); put(A[k], step[i - 1][1]); put(B[j], step[i][1]); put(B[k], step[i][1]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeBoundingSphere(); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })); o.renderOrder = -1; o.name = 'maska-ziemi'; return o;
}
