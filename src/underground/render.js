// Wygląd przejścia pod Rondem Dmowskiego i przejścia przy muzeum. Układ: przejscie.js, ściany: levels.js, druk: druk.js, wzory kamienia: metro-mesh.js.
import * as THREE from 'three';
import earcut from 'earcut';
import { Mesh3, K, stationMaterial } from './metro-mesh.js';
import { ST } from './metro-frame.js';
import { Print, CELL, LOKALE } from './druk.js';
import { Witryny } from './witryny.js';
import { Fit, Parts } from './detale.js';
import * as D2 from './metro-modele.js';
import { fotoFit, fotoOn, LOOK } from '../world/grafiki.js';
import { PLAKATY, SZEROKIE, EKRANY, DOL, hang } from '../data/grafiki.js';
import { underground, AREA } from './plan.js';
import { Y, ISLANDS, COLUMNS, LIFTS, BINS, ATM, liftBox, strip, PERON, PERON2, PILLARS } from './przejscie.js';
import { PARAPET } from './levels.js';

const C = { floor: 0x88847b, edge: 0x3b3a38, clad: 0x8a7f70, stair: 0x8f8b83, rough: 0x878379, nose: 0x5f5c56, plaster: 0xaeaca6, steel: 0xa3a8ab, black: 0x17181a, slate: 0x23272a, curb: 0x8d8b86, light: 0xa39a87, dark: 0x55524d, lamp: 0xfff6e6, marble: 0xcdbb9e, brown: 0x5a3a2c, wine: 0x5e1624, slats: 0xb4b5b1, band: 0x4a4742, sand: 0xb3a68f, cobble: 0x9a958b }; // barwy z filmów z 2025 i 2026 r. (docs/referencje-podziemia.md)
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

// Tablice kierunkowe: [numer w SIGNS, numer z tyłu, środek, dokąd patrzy idący, szerokość]
const BOARDS = [
  [1, 0, [352.5, 178.9], [0.87, 0.5]], [2, 0, [366.5, 184.9], [0.95, 0.3]], [4, 11, [409, 184.7], [1, -0.03]], [9, 14, [355.2, 192.6], [0.05, -1], 3.6], [7, 6, [361.6, 236.5], [-0.2, -1], 3.4], [9, 10, [424.4, 196.5], [-0.15, -1], 3.6],
  [3, 11, [405.5, 247.0], [0.94, -0.35], 3.6], [8, 11, [375.1, 256.6], [-0.24, 0.97], 3.4], [5, 15, [438.4, 242.6], [0, -1], 3.4], [12, 13, [289, -54.3], [-0.94, 0.34], 3.8],
];

function build() {
  const { levels, pieces, lamps } = underground(), mine = pieces.filter((p) => p.look && p.look !== 'metro');
  const zone = (z, x = 400) => (x < 255 ? 3 : z < 0 ? 0 : z < 212 ? 1 : 2), M = [0, 1, 2, 3].map(() => new Mesh3()), T = [0, 1, 2, 3].map(() => new Print()), G = [0, 1, 2, 3].map(() => new Witryny()), S = new Mesh3(), far = new Mesh3(), D = [0, 1, 2, 3].map(() => new Parts()); let shopNo = 0, lokal = 0;
  const mid = (r) => r.reduce((s, p) => [s[0] + p[0] / r.length, s[1] + p[1] / r.length], [0, 0]);
  const put = (m, a, b, n, y0, y1, c, k = 0, p = 0, out = 0) => { const L = len(a, b); if (L < 0.005) return; const s = ST(...a)[0] + ST(...a)[1], P = (q, y) => [q[0] + n[0] * out, y, q[1] + n[1] * out], A = Array.isArray(y0) ? y0 : [y0, y0], B = Array.isArray(y1) ? y1 : [y1, y1]; m.quad([P(a, A[0]), P(b, A[1]), P(b, B[1]), P(a, B[0])], [n[0], 0, n[1]], c, [[s, A[0]], [s + L, A[1]], [s + L, B[1]], [s, B[0]]], k, p); };
  const flatQ = (m, a, b, c, d, y, col, up = 1, k = 0, p = 0) => m.quad([a, b, c, d].map(([x, z]) => [x, y, z]), [0, up, 0], col, [a, b, c, d], k, p);
  // Listwa: prostopadłościan wystający z linii a → b o d metrów w stronę n.
  const ledge = (m, a, b, n, d, y0, y1, c, k = 0, p = 0) => { const L = len(a, b); if (L < 0.01) return; const o = (q) => [q[0] + n[0] * d, q[1] + n[1] * d], t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; put(m, a, b, n, y0, y1, c, k, p, d); put(m, a, o(a), [-t[0], -t[1]], y0, y1, c, k, p); put(m, b, o(b), t, y0, y1, c, k, p); flatQ(m, a, b, o(b), o(a), y1, c, 1, k, p); flatQ(m, a, b, o(b), o(a), y0, c, -1, k, p); };
  // Para modeli w punkcie [x, z]: U i V to osie przedmiotu w świecie (V domyślnie w lewo od U).
  const pair = (x, y, z, low, high, u, v) => D[zone(z, x)].put([x, y, z], low, (q) => high(new Fit(q, [x, y, z], u, v))), unit = (a, b) => { const L = len(a, b) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; }, neg = (v) => [-v[0], -v[1]];
  const left = (a, b, n) => (-(b[1] - a[1]) * n[0] + (b[0] - a[0]) * n[1] > 0 ? [a, b] : [b, a]); // kolejność punktów dla Print.wall
  const print = (t, a, b, n, y0, y1, cell, glow, out, foto) => { const [p, q] = left(a, b, n); t.wall(p, q, y0, y1, cell, glow, out, undefined, undefined, foto); };
  let nr = 0; const pick = (pool, x, z) => DOL.reduce((b, p) => { const d = Math.hypot(p[0] - x, p[1] - z); return pool.includes(p[2]) && d < b[0] ? [d, p[2]] : b; }, [1.5])[1], tallFoto = ([x, z]) => pick(PLAKATY, x, z) ?? hang(PLAKATY, x, z + 1e4, 50 + (nr++ % 7)), wideFoto = (aspect, [x, z]) => { const pool = aspect < 1.8 ? EKRANY : SZEROKIE; return pick(pool, x, z) ?? hang(pool, x, z + 1e4, 50); }; // kolejne nośniki dostają różne zdjęcia

  // Ciąg lokali, plakatów i automatów na ścianie; świetlówki pod sufitem przed witrynami.
  const lights = (m, a, b, n, off, top, w = 0.6) => {
    const L = len(a, b); if (L < 1.6) return; const c = Math.max(1, Math.round(L / 1.55)), o = (t, e) => { const p = lerp(a, b, t); return [p[0] + n[0] * (off + e), p[1] + n[1] * (off + e)]; };
    for (let i = 0; i < c; i++) { const t0 = (i + 0.06) / c, t1 = (i + 0.94) / c, q = o((t0 + t1) / 2, 0); pair(q[0], top - 0.065, q[1], (m) => { flatQ(m, o(t0, -0.13), o(t1, -0.13), o(t1, 0.13), o(t0, 0.13), top - 0.055, 0xd8d8d4, -1); for (const e of [-0.065, 0.065]) flatQ(m, o(t0, e - 0.022), o(t1, e - 0.022), o(t1, e + 0.022), o(t0, e + 0.022), top - 0.065, C.lamp, -1, K.glow, 1.5); }, (f) => D2.twinTube(f, (t1 - t0) * L, 0.26, 0.065, C.lamp, 1.5), unit(a, b)); if (i % 2 === 0 || c === 1) { const p = o((i + (c > 1 ? 1 : 0.5)) / c > 1 ? 0.5 : (i + 1) / Math.max(c, 1.0001), 0); lamps.push([Math.min(Math.max(p[0], AREA.x), AREA.x + AREA.w), top - 0.1, p[1], w]); } }
  };
  // Co stoi na ścianie w danym miejscu, według filmów: lokale, reklama na całej ścianie albo granit z ekranami.
  const what = (x, z, n, look) => {
    if (look !== 'rondo') return look === 'muzeum' ? 'shop' : 'plain';
    if (x > 442 && Math.abs(z - 242.2) < 2.6) return 'plain'; // toalety
    if (x > 436 && Math.abs(z - ATM[1]) < 1.6) return 'plain';
    if (z < 191 && x > 372 && x < 416.5) return n[1] < 0 || x < 382 || x > 403 ? 'shop' : 'granite'; // korytarz północny: lokale po południowej stronie, po północnej tylko na końcach
    if (x < 369 && z > 189 && z < 231) return z < 221.5 ? 'mural' : n[0] < 0 ? 'shop' : 'granite'; // ramię zachodnie
    if (x > 384 && x < 429.5 && z > 236) return 'shop'; // korytarz południowy: lokale po obu stronach
    if (x > 416 && z > 189 && z < 231) return z < 202 ? (n[0] > 0 ? 'shop' : 'granite') : z < 219 ? 'mural' : 'granite'; // ramię wschodnie
    return 'granite';
  };
  // Lokal od u(0) do u(w). Przy muzeum (wine) jest to światło między filarami, które wystają 5 cm przed szyld.
  const shop = (m, t, u, w, n, y, h, wine) => {
    shopNo++; const id = (lokal++ * 17) % LOKALE.length, { name, foto, znak, tablica } = LOKALE[id], f = 66 / 344, yb = y + h * (1 - f), [p, q] = left(u(0), u(w), n), at = (d) => lerp(p, q, d / w); // szyld wystaje przed witrynę
    ledge(m, u(0.01), u(w - 0.01), n, 0.16, yb, y + h, C.black);
    // Napis zajmuje najwyżej tyle szyldu, żeby filar nie zasłonił go patrzącemu z ukosa.
    print(t, u(0.03), u(w - 0.03), n, yb + 0.01, y + h - 0.01, CELL.band(id), 0.5, 0.17); if (znak) { const e = Math.min(w * 0.42, (h * f - 0.03) * 2); t.wall(at(w / 2 - e), at(w / 2 + e), yb + 0.015, y + h - 0.015, CELL.white, 0.5, 0.176, 0, 1, znak); }
    const parts = Math.min(5, Math.max(2, Math.round(w / 1.05) - (id % 3 === 0 ? 1 : 0))), door = id % parts, seg = (w - 0.12) / parts, mid = (k) => 0.06 + (k + 0.5) * seg, y0 = y + (wine ? 0.28 : 0.03), closed = name === 'DO WYNAJĘCIA';
    G[M.indexOf(m)].add(at(0.06), at(w - 0.06), y0, yb, name, { parts, door, nr: id, frame: [0xd5d7d6, 0x2b2d2f, 0xb9bdbf, 0x3b2a20][id % 4], closed });
    if (foto && (parts > 2 || tablica === undefined)) { const k = door === 0 ? parts - 1 : 0, e = Math.min(0.40, seg * 0.40), c = y0 + 0.16 + e * 1.5; t.wall(at(mid(k) - e), at(mid(k) + e), c - e * 1.5, c + e * 1.5, CELL.tall(id % 6), 0.42, 0.045, 0, 1, foto); } // plakat na szybie, z dala od drzwi
    if (tablica !== undefined) { const k = [0, 1, 2, 3, 4].find((i) => i < parts && i !== door && (parts < 3 || i !== (door === 0 ? parts - 1 : 0))), e = Math.min(0.42, seg * 0.42); t.wall(at(mid(k) - e), at(mid(k) + e), y0 + 0.62, y0 + 0.62 + e * 2.3, CELL.board(tablica), 0.5, 0.045); } // kursy walut, przelewy
    for (const e of [0.03, w - 0.03]) ledge(m, u(e - 0.03), u(e + 0.03), n, 0.1, y, yb, wine ? C.wine : 0xd5d7d6, K.steel); if (wine) ledge(m, u(0), u(w), n, 0.12, y, y0, C.wine);
  };
  const front = (m, t, a, b, n, y, top, look) => { // przy muzeum lokale stoją między filarami
    const L = len(a, b), h = Math.min(2.45, top - y - 0.22), cnt = look === 'muzeum' && L > 8 ? Math.round(L / 4.4) : Math.max(1, Math.round((L - 0.2) / 3.6)), w = (L - 0.2) / cnt, runs = []; let k = 0;
    for (let i = 0; i < cnt; i++) { const c = lerp(a, b, (0.1 + (i + 0.5) * w) / L), kind = what(c[0], c[1], n, look), last = runs.at(-1); if (last?.kind === kind) last.n++; else runs.push({ kind, i, n: 1 }); }
    for (const run of runs) {
      const from = 0.1 + run.i * w, W = run.n * w, u = (d) => lerp(a, b, (from + d) / L);
      if (run.kind === 'mural') { const c = Math.max(1, Math.floor(W / 3.9)), z = (a[0] + b[0]) / 2 < 390 ? 2 : 0, w = Math.min(W / c, 4.8) / 2, h = Math.min(1.05, w / 2.09); put(m, u(0), u(W), n, y + 0.1, y + 2.2, C.black, 0, 0, 0.02); for (let q = 0; q < c; q++) { const o = (W * (q + 0.5)) / c; if ((q + (a[0] > b[0] ? 1 : 0)) % 2 && w > 1.75) for (const e of [-1, 0, 1]) print(t, u(o + e * 1.2 - 0.57), u(o + e * 1.2 + 0.57), n, y + 0.3, y + 2.0, CELL.wide(z), 0.12, 0.03, tallFoto(u(o + e * 1.2))); else print(t, u(o - w + 0.03), u(o + w - 0.03), n, y + 1.15 - h, y + 1.15 + h, CELL.wide(z), 0.12, 0.03, wideFoto(w / h, u(o))); } ledge(m, u(0), u(W), n, 0.05, y, y + 0.1, C.black); ledge(m, u(0), u(W), n, 0.06, y + 2.2, y + 2.26, C.black); continue; }
      for (let i = 0; i < run.n; i++) {
        const v = (d) => u(i * w + d); if (run.kind === 'shop') { // między filarami: od krawędzi do krawędzi, jak w pętli filarów niżej
          if (look === 'muzeum' && L > 8) { const c = (k) => Math.min(L - 0.3, Math.max(0.3, (L * k) / cnt)), d0 = c(run.i + i) + 0.27, d1 = c(run.i + i + 1) - 0.27; shop(m, t, (d) => lerp(a, b, (d0 + d) / L), d1 - d0, n, y, h, true); } else shop(m, t, v, w, n, y, h, look === 'muzeum'); continue; } if (run.kind !== 'granite') continue;
        const r = k++ % 3, c = w / 2; if (r === 2 || w < 1.6) continue; const wide = r === 0 && w > 2.9, half = wide ? 1.3 : 0.62, y0 = y + (wide ? 0.55 : 0.4), y1 = y + 2.1; // ekrany w czarnych ramach
        ledge(m, v(c - half - 0.07), v(c + half + 0.07), n, 0.12, y0 - 0.07, y1 + 0.07, C.black); print(t, v(c - half), v(c + half), n, y0, y1, wide ? CELL.half((shopNo += 5) % 6) : CELL.tall((shopNo += 5) % 6), 0.95, 0.13, wide ? wideFoto(2.6 / 1.55, v(c)) : tallFoto(v(c)));
      }
    }
  };

  // ---------- posadzki i sufity ----------
  const deep = pieces.filter((p) => (p.sky || p.base !== undefined));
  for (const p of mine) {
    const m = M[zone(mid(p.ring)[1], p.ring[0][0])], wine = p.look === 'muzeum';
    if (!p.ramp) m.area(p.ring, p.y, wine ? 0x74716c : p.sky ? C.cobble : C.floor, p.sky ? K.tile : K.granite, p.sky ? 0.11 : 0.6);
    if (p.sky) continue; if (p.id === 'tram-e-n' || p.id === 'tram-e-s') { m.area(p.ring, p.top, C.plaster, K.plaster, 0, -1); continue; }
    for (const r of subtract(p.ring, deep.filter((q) => q !== p && q.box[0] < p.box[2] && q.box[2] > p.box[0] && q.box[1] < p.box[3] && q.box[3] > p.box[1]).map((q) => q.ring))) m.area(r, p.top, wine || p.id === 'srod-peron-2' ? C.slats : C.plaster, wine || p.id === 'srod-peron-2' ? K.ribs : K.plaster, 0, -1);
  }

  // ---------- ściany ----------
  const quiet = /winda|tram-e/, own = new Set(mine);
  for (const w of levels.walls) {
    if (!own.has(w.p)) continue; const { p, a, b, n, q } = w, z = zone((a[1] + b[1]) / 2, a[0]), m = M[z], t = T[z], wine = p.look === 'muzeum', L = len(a, b);
    if (w.open) {
      if (w.street || !q || q.lift) continue;
      if (p.id === 'srod-peron-2' && !p.sky) continue; const lo = q.topAt(...lerp(a, b, 0.5)), hi = p.sky ? 0 : p.top; if (!(lo < hi - 0.02)) continue; put(m, a, b, n, lo, hi, p.sky ? C.band : C.plaster, p.sky ? K.granite : 0);
      if (p.sky && L > 2.5 && p.look !== 'srod') { const W = Math.min(L * 0.86, 5, 2.3 * (-0.26 - lo)) / 2 / L, A = lerp(a, b, 0.5 - W), B = lerp(a, b, 0.5 + W); ledge(m, A, B, n, 0.08, lo + 0.12, -0.06, C.black); print(t, A, B, n, lo + 0.16, -0.1, CELL.wide((shopNo += 2) % 6), 0.8, 0.09, wideFoto(len(A, B) / (-0.26 - lo), lerp(a, b, 0.5))); }
      continue;
    }
    const srod = p.look === 'srod'; if (p.id === 'srod-peron-2' && L > 11.5 && a[0] < 203 && b[0] < 203) continue; // krawędzie peronu przy torach
    const top = p.sky ? 0 : w.y1; put(m, a, b, n, w.y0, top, p.sky ? C.rough : wine ? C.marble : srod ? C.sand : C.clad, p.sky ? K.granite : wine ? K.tile : srod ? K.panel : K.granite, p.sky ? 0.8 : wine ? 0.4 : srod ? 1.2 : 0.4);
    if (p.base !== undefined) { const h = levels.at((a[0] + b[0]) / 2 - n[0] * 0.15, (a[1] + b[1]) / 2 - n[1] * 0.15).find((r) => r !== p && !r.sky && !r.ramp); if (h) put(m, a, b, [-n[0], -n[1]], h.y, h.top, C.clad, K.granite, 0.9, 0.01); }
    if (p.sky || p.ramp) continue;
    const e = (q2) => [q2[0] + n[0] * 0.25, q2[1] + n[1] * 0.25]; if (L > 1) { flatQ(m, a, b, e(b), e(a), p.y + 0.004, wine ? 0x4b3b34 : C.edge, 1, K.granite); put(m, a, b, n, p.top - 0.2, p.top, wine ? C.brown : C.band, 0, 0, 0.012); }
    if (L >= 3.2 && !srod && !quiet.test(p.id)) front(m, t, a, b, n, p.y, p.top, p.look); if (L > 1.6 && !srod) lights(m, a, b, n, wine ? 1.1 : 0.85, p.top, quiet.test(p.id) ? 0.9 : 0.62);
    if (wine && L > 8) for (let i = 0, k = Math.round(L / 4.4); i <= k; i++) { const c = lerp(a, b, Math.min(1 - 0.3 / L, Math.max(0.3 / L, i / k))), d = [((b[0] - a[0]) / L) * 0.27, ((b[1] - a[1]) / L) * 0.27]; ledge(m, [c[0] - d[0], c[1] - d[1]], [c[0] + d[0], c[1] + d[1]], n, 0.22, p.y, p.top, C.brown, K.granite); const s = (k2) => [c[0] + d[0] * k2 + n[0] * 0.23, c[1] + d[1] * k2 + n[1] * 0.23], ap = [c[0] + n[0] * 0.38, p.y + 1.85, c[1] + n[1] * 0.38]; m.quad([[s(-0.8)[0], p.y + 2.2, s(-0.8)[1]], [s(0.8)[0], p.y + 2.2, s(0.8)[1]], ap, ap], [n[0], -0.3, n[1]], 0xffe7bd, S0, K.glow, 0.9); }
  }

  // ---------- lokale na wyspach, słupy, windy, kosze ----------
  const round = (r, fn) => { const c = mid(r); r.forEach((a, i) => { const b = r[(i + 1) % r.length], L = len(a, b); if (L < 0.02) return; let n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; const m = lerp(a, b, 0.5); if (n[0] * (m[0] - c[0]) + n[1] * (m[1] - c[1]) < 0) n = [-n[0], -n[1]]; fn(a, b, n, L); }); };
  const TOP = -1.2, dome = (m, x, z, top, globe) => { // okrągła oprawa sufitowa
    const R = globe ? 0.17 : 0.15, n = 12, ring = (q, r, h) => [x + Math.cos((q / n) * 6.28319) * r, top - h, z + Math.sin((q / n) * 6.28319) * r], col = globe ? 0xffd9a0 : C.lamp;
    pair(x, top, z, (m) => { for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * 6.28319, N = [Math.cos(a), -0.6, Math.sin(a)]; m.quad([ring(i, R + 0.03, 0), ring(i + 1, R + 0.03, 0), ring(i + 1, R + 0.03, 0.035), ring(i, R + 0.03, 0.035)], [N[0], 0, N[2]], 0x8f8874, S0); const h = globe ? 0.11 : 0.036; m.quad([ring(i, R + 0.03, 0.035), ring(i + 1, R + 0.03, 0.035), ring(i + 1, R * 0.55, h), ring(i, R * 0.55, h)], N, col, S0, K.glow, globe ? 1.1 : 1.6); m.quad([ring(i, R * 0.55, h), ring(i + 1, R * 0.55, h), ring(i + 1, 0, h), ring(i, 0, h)], [0, -1, 0], col, S0, K.glow, globe ? 1.3 : 1.6); } }, (f) => D2.dome(f, R + 0.03, globe ? 0.11 : 0.036, col, globe ? 1.2 : 1.6));
  };
  for (const s of ISLANDS) round(strip(s.line, s.w), (a, b, n, L) => { const z = zone(a[1]); put(M[z], a, b, n, Y, TOP, C.clad, K.granite, 0.9); if (L > 3) { front(M[z], T[z], a, b, n, Y, TOP, 'rondo'); lights(M[z], a, b, n, 0.5, TOP); } else { const w = Math.min(0.45, 0.57 / L); print(T[z], lerp(a, b, 0.5 - w), lerp(a, b, 0.5 + w), n, Y + 0.6, Y + 2.3, CELL.tall((shopNo += 5) % 6), 0.5, 0.03, tallFoto(a)); } });
  for (const s of COLUMNS) {
    const z = zone(s.c[1]), m = M[z], [x, y] = s.c, [u, v] = ST(x, y);
    if (s.r) { m.cyl(u, v, s.r, Y, TOP, C.black, 0, 0, 24); for (const h of [0.35, 2.35]) pair(x, Y, y, (q) => q.cyl(u, v, s.r + 0.05, Y + h, Y + h + 0.1, C.steel, K.steel, 0, 24), (f) => D2.hoop(f, s.r + 0.05, h, h + 0.1, C.steel)); const parts = s.r > 0.7 ? 4 : 3, seg = 24 / parts, kin = Array.from({ length: parts }, (_, i) => fotoOn(fotoFit(tallFoto([x, y]), (s.r * 6.28319) / parts / 1.9), LOOK.FOLIA, x + i, y)); for (let i = 0; i < 24; i++) { const A = (k) => [x + Math.cos((k / 24) * 6.28319) * (s.r + 0.02), y + Math.sin((k / 24) * 6.28319) * (s.r + 0.02)], c = CELL.tall((Math.floor(i / seg) + z * 2) % 6), N = ((i + 0.5) / 24) * 6.28319, f = 1 - (i % seg) / seg; T[z].quad([[A(i + 1)[0], Y + 0.45, A(i + 1)[1]], [A(i)[0], Y + 0.45, A(i)[1]], [A(i)[0], Y + 2.35, A(i)[1]], [A(i + 1)[0], Y + 2.35, A(i + 1)[1]]], [Math.cos(N), 0, Math.sin(N)], c, 0.45, f - 1 / seg, f, kin[Math.floor(i / seg)]); }
      const Rm = s.rings, bands = [[0.95, 1.45, C.light], [1.45, 2.3, C.dark], [2.9, 3.4, C.light], [3.4, 4.0, C.dark], [Rm - 1.1, Rm - 0.55, C.light], [Rm - 0.55, Rm, C.dark]]; // jasne i ciemne kręgi z granitu
      if (Rm) for (const [r0, r1, c] of bands) { if (r1 > Rm + 0.01 || (r1 > Rm - 1.1 && r1 < Rm - 0.56)) continue; for (let i = 0; i < 48; i++) { const A = (k, r) => [x + Math.cos((k / 48) * 6.28319) * r, y + Math.sin((k / 48) * 6.28319) * r], c0 = A(i + 0.5, (r0 + r1) / 2); if (levels.at(...c0).some((q) => !q.ramp && !q.sky && Math.abs(q.y - Y) < 0.1)) flatQ(m, A(i, r0), A(i + 1, r0), A(i + 1, r1), A(i, r1), Y + 0.006, c, 1, K.granite); } }
      // Oprawy nad skrzyżowaniem: na północy płaskie krążki, na południu mleczne klosze.
      if (Rm) for (const [R2, k2] of [[1.7, 6], [3.3, 11], [4.9, 15]]) for (let i = 0; i < k2; i++) { const q = ((i + 0.3) / k2) * 6.28319, X = x + Math.cos(q) * R2, Z = y + Math.sin(q) * R2; if (!levels.at(X, Z).some((v) => !v.ramp && !v.sky && v.top === TOP && Math.abs(v.y - Y) < 0.1) || levels.at(X, Z).some((v) => v.sky)) continue; dome(m, X, Z, TOP, y > 212); if (i % 3 === 0) lamps.push([X, TOP - 0.1, Z, 0.55]); }
    } else round([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + i * s.s, y + j * s.s]), (a, b, n) => { put(m, a, b, n, Y, TOP, C.clad, K.granite); put(m, a, b, n, Y, Y + 0.12, C.edge, 0, 0, 0.012); });
  }
  for (const l of LIFTS) { const z = zone(l.c[1]), dl = Math.hypot(...l.d); round(liftBox(l), (a, b, n) => { put(M[z], a, b, n, Y, TOP, C.steel, K.steel); if ((n[0] * l.d[0] + n[1] * l.d[1]) / dl > 0.8) { print(T[z], lerp(a, b, 0.17), lerp(a, b, 0.83), n, Y, Y + 2.1, CELL.lift, 0.12, 0.02); { const q = lerp(a, b, 0.915), c = lerp(a, b, 0.5); pair(q[0] + n[0] * 0.02, Y + 1.1, q[1] + n[1] * 0.02, (w) => ledge(w, lerp(a, b, 0.88), lerp(a, b, 0.95), n, 0.03, Y + 0.95, Y + 1.25, C.black), D2.callPanel, unit(a, b), neg(n)); pair(c[0], Y, c[1], () => {}, (f) => D2.liftFrame(f, len(a, b) * 0.66, 2.1), unit(a, b), neg(n)); } } }); }
  { const [x, z] = ATM, e = 0.42, f = 0.36, a = [x - f, z - e], b = [x - f, z + e], c = [x + f, z + e], d = [x + f, z - e], q = Y + 1.9; pair(x, Y, z, (m) => { put(m, a, b, [-1, 0], Y, q, 0xe5b317); put(m, d, a, [0, -1], Y, q, 0x26292d); put(m, c, b, [0, 1], Y, q, 0x26292d); flatQ(m, a, b, c, d, q, 0x26292d, 1); }, D2.atm, [0, 1]); print(T[2], a, b, [-1, 0], Y + 0.02, q - 0.02, CELL.machine, 0.8, 0.01); }
  for (const [x, y] of BINS) { const [u, v] = ST(x, y); pair(x, Y, y, (m) => { m.cyl(u, v, 0.2, Y, Y + 0.85, 0x4b5055, K.steel, 0, 14, true); m.cyl(u, v, 0.215, Y + 0.72, Y + 0.8, C.steel, K.steel, 0, 14); }, (f) => D2.bin(f, 0.2, 0.85, 0x4b5055), [Math.cos(x * 7), Math.sin(x * 7)]); }
  for (const [i, back, c, d, W = 4.2] of BOARDS) { // tablica podwieszona pod sufitem, czytana przez idącego w stronę d
    const z = zone(c[1]), L = Math.hypot(...d), n = [-d[0] / L, -d[1] / L], s = [n[1], -n[0]], top = z ? TOP : -0.85, A = [c[0] - (s[0] * W) / 2, c[1] - (s[1] * W) / 2], B = [c[0] + (s[0] * W) / 2, c[1] + (s[1] * W) / 2], y0 = top - 0.52, y1 = top - 0.17;
    pair(c[0] - n[0] * 0.045, (y0 + y1) / 2, c[1] - n[1] * 0.045, (m) => { ledge(m, A, B, [-n[0], -n[1]], 0.09, y0, y1, 0xd9dbda); for (const k of [0.12, 0.88]) { const p = lerp(A, B, k); m.bar([p[0], y1, p[1]], [p[0], top, p[1]], 0.012, C.steel, K.steel, 4); } }, (f) => D2.board(f, W, y1 - y0, 0.045, top - y1, { rods: [-0.38 * W, 0.38 * W], r: 0.012 }), s, n);
    print(T[z], A, B, n, y0, y1, CELL.sign(i), 0.7, 0.01); print(T[z], A, B, [-n[0], -n[1]], y0, y1, CELL.sign(back), 0.7, 0.1);
  }
  { const a = [442.7, 241.0], b = [442.7, 243.4], n = [-1, 0]; put(M[2], a, b, n, Y, Y + 2.1, 0x141517, 0, 0, 0.02); ledge(M[2], a, b, n, 0.12, Y + 2.15, Y + 2.6, 0x1c3f94); print(T[2], a, b, n, Y + 2.16, Y + 2.59, CELL.exit, 1, 0.13); // toalety: drzwi i szyld, wnętrza nie ma
    for (const z of [241.0, 242.2, 243.4]) pair(442.66, Y, z, (m) => m.bar([442.66, Y, z], [442.66, Y + 2.12, z], 0.03, C.steel, K.steel, 4), (f) => { f.tube([[0, 0, 0], [0, 2.12, 0]], 0.03, C.steel, { n: 14 }); f.lathe(0, 0, [[0.06, 0], [0.06, 0.01], [0.031, 0.03]], C.steel, { k: K.steel, n: 16 }); }); lamps.push([442.4, TOP - 0.1, 242.2, 0.6]); }

  // ---------- schody ----------
  for (const p of mine) {
    if (!p.ramp) continue; const { lo, hi, y1, n } = p.ramp, m = M[zone(lo[1], lo[0])], L = len(lo, hi), d = [(hi[0] - lo[0]) / L, (hi[1] - lo[1]) / L], h = p.w / 2, go = L / n, up = (y1 - p.y) / n, P = (t, o, y) => [lo[0] + d[0] * t - d[1] * o, y, lo[1] + d[1] * t + d[0] * o], uv = (t) => [[t, -h], [t, h], [t + go, h], [t + go, -h]];
    for (let i = 0; i < n; i++) { const y = p.y + i * up, t = i * go, edge = p.look === 'srod' && !p.sky && (i === 0 || i === n - 1) ? 0xd98a1f : C.nose; m.quad([P(t, -h, y), P(t, h, y), P(t, h, y + up), P(t, -h, y + up)], [-d[0], 0, -d[1]], 0x77736b, uv(t), K.granite); m.quad([P(t, -h, y + up), P(t, h, y + up), P(t + 0.05, h, y + up), P(t + 0.05, -h, y + up)], [0, 1, 0], edge, S0); m.quad([P(t + 0.05, -h, y + up), P(t + 0.05, h, y + up), P(t + go, h, y + up), P(t + go, -h, y + up)], [0, 1, 0], C.stair, uv(t), K.granite); }
    if (p.gutter) { const o = h - 0.42, col = p.id.includes('novotel') ? 0xe5b317 : C.steel, a = up / Math.hypot(up, go), f = go / Math.hypot(up, go), N = [-d[0] * a, f, -d[1] * a], q = (t, e, k2) => P(t, e, p.y + (t / L) * (y1 - p.y) + up + k2); // rynna do rowerów i wózków
      const g = P(L / 2, o, (p.y + y1) / 2), base = p.y + up; pair(g[0], g[1], g[2], (m) => { m.quad([q(-0.35, o - 0.13, -0.17), q(-0.35, o + 0.13, -0.17), q(L - go, o + 0.13, 0.02), q(L - go, o - 0.13, 0.02)], N, col, uv(0), K.steel); for (const e of [-0.13, 0.13]) m.bar(q(-0.35, o + e, -0.15), q(L - go, o + e, 0.045), 0.025, col, K.steel, 4); }, (f) => { const Q = [[-0.35, p.y + 0.012], [0, base + 0.025], [L - go, y1 + 0.025]].map(([t, y]) => [t - L / 2, y - g[1]]); for (let i = 1; i < 3; i++) D2.gutter(f, 0, ...Q[i - 1], ...Q[i], 0.13, col); }, d); /* dokładna leży na noskach stopni */ }
    for (const o of p.w > 5.8 ? [-h + 0.09, 0, h - 0.09] : [-h + 0.09, h - 0.09]) { const g = P(L / 2, o, (p.y + y1) / 2), t = [0, 1, 2, 3, 4].map((k) => (L * k) / 4); pair(g[0], g[1], g[2], (m) => {
      m.bar(P(-0.25, o, p.y + 0.92), P(0, o, p.y + 0.92), 0.024, C.steel); m.bar(P(0, o, p.y + 0.92), P(L, o, y1 + 0.92), 0.024, C.steel); for (let k = 0; k <= 4; k++) { const t = (L * k) / 4, y = p.y + ((y1 - p.y) * k) / 4; if (o) m.bar(P(t, o, y + 0.9), P(t, o + Math.sign(o) * 0.09, y + 0.84), 0.013, C.steel, K.steel, 4); else m.bar(P(t, 0, y), P(t, 0, y + 0.92), 0.024, C.steel); }
    }, (f) => { const hy = (y1 - p.y) / 2, at = (q) => -hy + (q / L) * 2 * hy; D2.handrail(f, 0, -L / 2, -hy, L / 2, hy, { high: [0.92], r: 0.024, out: 0.25, out1: 0.12, posts: o ? [] : t.map((q) => q - L / 2) }); if (o) for (const q of t) D2.wallBracket(f, q - L / 2, at(q) + 0.92, 0, Math.sign(o)); }, d); }
  }

  // ---------- Dworzec Śródmieście: tory i perony boczne po obu stronach peronu 2 ----------
  { const m = M[3], N2 = [[213.5, 221.9]].concat([PERON2[2], PERON2[1], PERON2[0], PERON2[16], PERON2[15], PERON2[14], PERON2[13], PERON2[12]]), S2 = [[220.5, 236.5], ...PERON2.slice(8, 12)].filter((q, i) => i !== 1), top = PERON + 4.2, bed = PERON - 1.15;
    for (const [l, s] of [[N2, -1], [S2, 1]]) for (const [o0, o1, y, c, k] of [[0, 4.2, bed, 0x4a443c, K.bed], [4.2, 9, PERON, C.floor, K.granite], [0, 9, top, C.slats, K.ribs]]) for (let i = 1; i < l.length; i++) {
      const off = (j, o) => { const d = (p, q) => { const L = len(p, q); return [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; }, u = d(l[Math.max(0, j - 1)], l[Math.max(1, j)]), v = d(l[Math.min(l.length - 2, j)], l[Math.min(l.length - 1, j + 1)]), e = 1 + u[0] * v[0] + u[1] * v[1]; return [l[j][0] + ((u[1] + v[1]) / e) * o * s, l[j][1] - ((u[0] + v[0]) / e) * o * s]; }, a0 = off(i - 1, o0), b0 = off(i, o0), a1 = off(i - 1, o1), b1 = off(i, o1), L = len(a0, b0), n = [(a0[0] - a1[0]) / (o1 - o0), (a0[1] - a1[1]) / (o1 - o0)], up = y === top ? -1 : 1; if (L < 0.1) continue;
      flatQ(m, a0, b0, b1, a1, y, c, up, k); if (y !== bed) { if (up > 0) { put(m, a1, b1, n, PERON, top, C.sand, K.panel, 1.2); } continue; }
      if (i === 1 || i === l.length - 1) { const [p, q] = i === 1 ? [a0, a1] : [b0, b1], e = i === 1 ? b0 : a0, k = [(e[0] - p[0]) / L, (e[1] - p[1]) / L]; put(m, p, q, k, bed, top, 0x15151a); } // wloty tuneli
      put(m, a0, b0, [-n[0], -n[1]], bed, PERON, 0x5b574f, K.concrete); put(m, a1, b1, n, bed, PERON, 0x5b574f, K.concrete);
      for (const o of [1.38, 2.82]) { const p = off(i - 1, o), q = off(i, o); m.bar([p[0], bed + 0.12, p[1]], [q[0], bed + 0.12, q[1]], 0.045, 0x8d8780, K.steel, 4); }
      for (const [o, w] of [[-0.95, 0.12]]) { const A = off(i - 1, o), B = off(i, o), D = off(i - 1, o - w), E = off(i, o - w); flatQ(m, A, B, E, D, PERON + 0.005, 0xe39a1c, 1); }
      for (let j = 0, c2 = Math.max(1, Math.round(L / 6)); j < c2; j++) for (const o of [-1.6, 6.2]) { const q = (t, e) => { const A = off(i - 1, o + e), B = off(i, o + e); return lerp(A, B, t); }, t0 = (j + 0.2) / c2, t1 = (j + 0.8) / c2; flatQ(m, q(t0, -0.1), q(t1, -0.1), q(t1, 0.1), q(t0, 0.1), top - 0.05, C.lamp, -1, K.glow, 1.4); if (o < 0 || j % 2) lamps.push([...[q((j + 0.5) / c2, 0)].flatMap(([x, z]) => [x, top - 0.1, z]), 0.8]); }
    }
    for (const c of PILLARS) round([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [c[0] + i * 0.32, c[1] + j * 0.32]), (a, b, n) => put(m, a, b, n, PERON, top, 0xb9bab6, K.panel, 0.7));
    { const a = PERON2[11], b = PERON2[12], L = len(a, b), n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L], k = n[0] > 0 ? n : [-n[0], -n[1]]; put(m, lerp(a, b, -9 / L), lerp(a, b, 1 + 9 / L), k, bed, top, 0x3a3834, K.concrete, 0, -0.02); }
    for (const [x, z, y] of [[230, 224.4, -0.9], [230, 228.6, -0.9], [224.5, 226, -0.9], [224.5, 229.6, -0.9], [216, 227, -0.9], [216.4, 232, -0.9], [210.5, 227, -0.9], [213, 234.6, -0.9]]) { pair(x, y - 0.03, z, (m) => flatQ(m, [x - 0.6, z - 0.15], [x + 0.6, z - 0.15], [x + 0.6, z + 0.15], [x - 0.6, z + 0.15], y - 0.03, C.lamp, -1, K.glow, 1.5), (f) => D2.fluorescent(f, 1.2, 0.3, 0.03, 1.5, C.lamp)); lamps.push([x, y - 0.1, z, 0.9]); }
  }

  // ---------- balustrady na chodniku ----------
  for (const w of levels.walls) {
    if (!own.has(w.p) || !w.p.sky || (w.open && (w.street || !w.q || w.q.sky))) continue; if (w.p.look === 'srod') { for (const m of [S, far]) ledge(m, w.a, w.b, [-w.n[0], -w.n[1]], 0.35, -0.02, PARAPET, C.rough, K.granite), put(m, w.a, w.b, w.n, -0.02, PARAPET, C.rough, K.granite); continue; } const { a, b, n } = w, L = len(a, b); if (L < 0.15) continue; const o = [-n[0], -n[1]], at = (t, y, d = 0.09) => { const p = lerp(a, b, t); return [p[0] + o[0] * d, y, p[1] + o[1] * d]; };
    if (w.open) { const t = lerp(a, b, 0.5), hi = Math.min(...w.y1); void t; void hi; }
    for (const m of [S, far]) { ledge(m, a, b, o, 0.2, -0.02, 0.2, C.curb, K.granite); put(m, a, b, n, -0.02, 0.2, C.curb, K.granite); m.bar(at(0, PARAPET), at(1, PARAPET), 0.03, C.slate, K.plain, 4); } S.bar(at(0, 0.28), at(1, 0.28), 0.016, C.slate, K.plain, 4);
    const k = Math.max(1, Math.round(L / 0.125)), g = at(0, 0); { const c = at(0.5, 0.6); D[zone(c[2], c[0])].put(c, () => {}, (q) => D2.parapet(new Fit(q, g, unit(a, b)), L, k, PARAPET, C.slate), [g, at(1, PARAPET)]); } for (let i = 0; i <= k; i++) { const post = i % 12 === 0 || i === k; if (post) for (const m of [S, far]) m.bar(at(i / k, 0.2), at(i / k, PARAPET), 0.026, C.slate, K.plain, 4); else S.bar(at(i / k, 0.28), at(i / k, PARAPET), 0.008, C.slate, K.plain, 3); }
  }
  return { M, T, G, S, far, D };
}

let kit = null;
const make = () => (kit ??= { ...build(), mat: stationMaterial() });
// Siatki leżące pod ziemią (cztery strefy po dwie siatki); `parts` trzeba co klatkę wywołać z choose(me), bo wybiera dokładne modele.
export function buildPassage(group) {
  const { M, T, G, D, mat } = make(); M.forEach((m, i) => { const a = D[i].join(m, mat, group, 'przejście dokładne'), b = T[i].i.length ? T[i].mesh() : null; for (const o of [a, b, G[i].i.length ? G[i].mesh() : null].filter(Boolean)) { o.receiveShadow = true; o.name = 'przejście'; group.add(o); } }); return D;
}
// Murki i balustrady wokół zejść, widoczne z ulicy.
export function buildRailings() {
  const { S, far, mat } = make(), near = S.build(), o = new THREE.Mesh(near, mat); o.userData.lod = { at: 130, near, far: far.build(), gone: 700 }; o.castShadow = o.receiveShadow = true; o.boundingSphere = near.boundingSphere; o.name = 'przejście-balustrady'; return o;
}
