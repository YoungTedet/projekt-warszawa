// Rozmieszcza graffiti na ścianach miasta i zapisuje src/data/graffiti.js. Użycie: node scripts/graffiti/rozmiesc.mjs (ok. 15 s, bez sieci).
// Bierze te same ściany, które rysuje buildings.js: omija okna, drzwi, lokale, rury i detale, sprawdza kolizjami, czy da się pod ścianę podejść, i mierzy, skąd ją widać.
// Duże prace na ścianie podwórzowej zamurowują okna parteru, które by zasłoniły (SLEPE; czyta je planFacade w buildings.js).
import fs from 'node:fs';
import { AREA } from '../../config/area.js';
import { bboxToLocal, createProjection } from '../../src/geo/projection.js';
import { FARBY, PRACE } from '../../src/data/graffiti-atlas.js';
import { applyLandmarks } from '../../src/landmarks/registry.js';
import { buildBuildings } from '../../src/world/buildings.js';
import { CollisionWorld } from '../../src/player/collision.js';
import { ERA } from '../../src/data/facades.js';
import { GATES } from '../../src/data/bramy.js';
import { PRINTS, ITEMS, SIZE } from '../../src/data/podworka.js';
import { SITE, hoarding, HOARD_H } from '../../src/landmarks/muzeum-sztuki.js';
import { WEJSCIA, przesla } from '../../src/landmarks/budowa-tr.js';
import { DECKS, DECK, deckHeight, deckWorld } from '../../src/landmarks/wiadukt.js';
import { readProps, PROP, FENCE_WIDTH } from '../../src/data/props.js';
import { KIOSK, toWorld } from '../../src/skate/zagroda.js';
import { PLACES } from '../../config/places.js';
import { SLEPE } from '../../src/data/graffiti.js';

const root = new URL('../../', import.meta.url), city = JSON.parse(fs.readFileSync(new URL('public/data/city.json', root)));
for (const k of Object.keys(SLEPE)) delete SLEPE[k]; // liczymy od nowa, więc wszystkie okna wracają
applyLandmarks(city);
let seed = 20261; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, between = (a, b) => a + (b - a) * R(), TAU = Math.PI * 2;

// --- ściany i to, co z nich wystaje ---
const raw = [], solid = new Map(), stuff = [], GC = 3;
const cellKey = (x, z) => Math.floor(x / GC) * 100003 + Math.floor(z / GC);
for (const t of Object.values(city.tiles)) {
  const o = buildBuildings(t, { near: true, walls: raw }); stuff.push(...o.stuff);
  if (o.near) { // sama siatka detali: opaski, parapety, gzymsy
    const p = o.near.attributes.position.array, ix = o.near.index?.array, n = ix ? ix.length : p.length / 3;
    for (let i = 0; i < n; i += 3) { const v = [0, 1, 2].map((k) => { const j = (ix ? ix[i + k] : i + k) * 3; return [p[j], p[j + 1], p[j + 2]]; }); if (Math.min(v[0][1], v[1][1], v[2][1]) > 5) continue; const k = cellKey((v[0][0] + v[1][0] + v[2][0]) / 3, (v[0][2] + v[1][2] + v[2][2]) / 3); if (!solid.has(k)) solid.set(k, []); solid.get(k).push(v); }
  }
}
const cw = CollisionWorld.fromCity(city), B = city.bounds, W = Math.ceil(B.maxX - B.minX), H = Math.ceil(B.maxZ - B.minZ), at = (x, z) => Math.floor(x - B.minX) + W * Math.floor(z - B.minZ);

// Pola 1 m, do których da się dojść ze startu, i wysokość zabudowy nad każdym polem.
const reach = new Uint8Array(W * H), tall = new Float32Array(W * H);
{ const f = cw.findFree(230, 70), Q = [at(f.x, f.z)]; reach[Q[0]] = 1;
  while (Q.length) { const k = Q.pop(), i = k % W, j = (k - i) / W; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b, n = x + W * y; if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1 || reach[n]) continue; reach[n] = 2; if (!cw.hits(B.minX + x + 0.5, B.minZ + y + 0.5, 0, 0.35, 1.8)) { reach[n] = 1; Q.push(n); } } } }
const inside = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
for (const s of cw.solids) { if (s.canopy || s.y1 < 1.8 || s.ramp) continue; for (let j = Math.max(0, Math.floor(s.z0 - B.minZ)); j <= Math.min(H - 1, s.z1 - B.minZ); j++) for (let i = Math.max(0, Math.floor(s.x0 - B.minX)); i <= Math.min(W - 1, s.x1 - B.minX); i++) { const k = i + W * j; if (s.y1 > tall[k] && inside(B.minX + i + 0.5, B.minZ + j + 0.5, s.rings[0])) tall[k] = s.y1; } }
const go = (x, z) => x > B.minX + 1 && z > B.minZ + 1 && x < B.maxX - 1 && z < B.maxZ - 1 && reach[at(x, z)] === 1;
// Skąd widać punkt ściany: wachlarz promieni, liczą się dostępne pola z czystą linią wzroku; bliżej miejsc szybkiego przejścia waga rośnie.
const SPOTS = [...PLACES.map((p) => [p.x, p.z]), [-330, -90], [-370, 60], [490, -45], [127, -258]];
function seen(x, z, y, nx, nz) {
  let sum = 0; const a0 = Math.atan2(nz, nx);
  for (const da of [-1.1, -0.75, -0.4, 0, 0.4, 0.75, 1.1]) { const c = Math.cos(a0 + da), s = Math.sin(a0 + da); let block = 0; // block: najbardziej stromy kąt zasłony
    for (let d = 1.5; d < 60; d += 1.5) { const px = x + c * d, pz = z + s * d; if (px < B.minX + 1 || pz < B.minZ + 1 || px > B.maxX - 1 || pz > B.maxZ - 1) break; const h = tall[at(px, pz)]; if (h > 1.6) { block = Math.max(block, (h - y) / d + 1e-3, h > y ? 1 : -9); if (h >= y) break; }
      if (reach[at(px, pz)] === 1) { let ok = true; if (y > 3) for (let e = 1.5; e < d; e += 1.5) { const q = tall[at(x + c * e, z + s * e)]; if (q > y + ((1.7 - y) * e) / d) { ok = false; break; } } if (ok) sum += (Math.cos(da) * 1.5) / (1 + d / 25); } } }
  return sum * (1 + 1.6 * Math.exp(-Math.min(...SPOTS.map(([a, b]) => Math.hypot(a - x, b - z))) / 160));
}

// --- jednolity opis ścian ---
// { p, q, L, dx, dz, nx, nz, y0, y1, off, kind, lum, busy: [[t0, t1, y0, y1]…], win: [[t0, t1, y0, y1, przęsło]…], key }
const walls = [], STEP = 0.5;
function wall(p, q, o) {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.9) return null; const dx = (q[0] - p[0]) / L, dz = (q[1] - p[1]) / L, w = { p, q, L, dx, dz, nx: dz, nz: -dx, y0: 0.2, y1: 3, off: 0, lum: 0.45, busy: [], win: [], weight: 1, ...o };
  w.pt = (t, d = 0) => [p[0] + dx * t + w.nx * d, p[1] + dz * t + w.nz * d]; const n = Math.max(1, Math.round(L / STEP)); w.vis = new Float32Array(n + 1); w.front = new Uint8Array(n + 1);
  for (let i = 0; i <= n; i++) { const t = Math.min(L - 0.15, Math.max(0.15, (i * L) / n)), [x, z] = w.pt(t, 0.02); w.front[i] = w.high ? 1 : +(go(...w.pt(t, 0.9)) || go(...w.pt(t, 1.5))); if (w.front[i]) w.vis[i] = seen(x, z, w.high ? w.y0 + 1.5 : 1.6, w.nx, w.nz) * w.weight; }
  walls.push(w); return w;
}
const OPEN = { [ERA.TENEMENT]: [1.16, 1.06, 0.31, 0.8, 0.78], [ERA.MDM]: [1.44, 1.06, 0.31, 0.8, 0.74], [ERA.BLOCK]: [0, 0, 0.31, 0.8, 0.5, 0.74], [ERA.NEW]: [0, 0, 0.31, 0.82, 0.5, 0.66], [ERA.OFFICE]: [0, 0, 0.31, 0.86, 0.5, 0.74], [ERA.UTILITY]: [0.95, 0.95, 0.5, 0.78, 0.5] };
for (const w of raw) {
  if (w.covered || !w.era || w.L < 0.9) continue; const id = `${w.b.id}:${w.ri}:${w.i}`, blind = w.kind === 3, O = OPEN[w.era];
  if (blind && w.L > 4.5) { // szczyt nad niższym sąsiadem: wolna część ściany zaczyna się nad jego dachem
    let roof = 0; const X = (t, d) => [w.p[0] + ((w.q[0] - w.p[0]) * t) / w.L + ((w.q[1] - w.p[1]) / w.L) * d, w.p[1] + ((w.q[1] - w.p[1]) * t) / w.L - ((w.q[0] - w.p[0]) / w.L) * d]; for (let t = 0.5; t < w.L; t += 1) for (const d of [0.7, 1.7]) { const [x, z] = X(t, d); if (x > B.minX && z > B.minZ && x < B.maxX && z < B.maxZ) roof = Math.max(roof, tall[at(x, z)]); }
    const top = w.iv.at(-1) - 0.5; if (roof > 2.5) for (let y = roof + 1; y < Math.min(top - 2.4, 26); y += 3) wall(w.p, w.q, { y0: y, y1: top, kind: 'szczyt', lum: w.wall, key: id, high: true });
  }
  let top = 0; for (let k = 0; k < w.iv.length; k += 2) if (w.iv[k] < 0.4) top = w.iv[k + 1]; if (top < 1.6) continue;
  const o = wall(w.p, w.q, { y0: blind ? 0.15 : O[4], y1: Math.min(top - 0.25, blind ? 6 : w.fh * 1.2), kind: blind ? 'slepa' : w.kind === 1 ? 'ulica' : 'podworko', lum: w.wall, key: id, bay: [w.ua, w.bw] }); if (!o) continue;
  for (const [a, b] of w.mark?.holes ?? []) o.busy.push([a - 0.3, b + 0.3, 0, 9]);
  if (!blind) for (let u = Math.floor(w.ua); u < w.ub; u++) { const g = w.mark?.get(u) ?? 0, m = (u + 0.5 - w.ua) * w.bw, hw = Math.min(O[5] ? O[5] * w.bw : O[w.kind === 1 ? 0 : 1], w.bw - 0.36) / 2 + 0.14; if (g === 2 || g === 3) o.busy.push([m - w.bw / 2, m + w.bw / 2, 0, 9]); else if (g !== 1 && w.bw > 0.9) o.win.push([m - hw, m + hw, O[2] * w.fh - 0.16, O[3] * w.fh + 0.12, u, g]); }
}
// Mury ogrodzeń, blacha budowy muzeum, najazdy wiaduktów, bramy, garaż i stacja transformatorowa.
for (const t of Object.values(city.tiles)) for (const f of t.fences ?? []) if (f.k === 'w' && f.h >= 130) for (let i = 2; i < f.p.length; i += 2) { const a = [f.p[i - 2] / 100, f.p[i - 1] / 100], b = [f.p[i] / 100, f.p[i + 1] / 100]; for (const [p, q] of [[a, b], [b, a]]) wall(p, q, { y0: 0.12, y1: f.h / 100 - 0.12, off: FENCE_WIDTH.w / 2, kind: 'mur', lum: 0.4, weight: 1.6 }); }
SITE.forEach((a, i) => { const b = SITE[(i + 1) % SITE.length], k = hoarding(i); if (k !== 'n') return; for (const g of [0, 1]) { const w = wall(g ? b : a, g ? a : b, { y0: 0.15, y1: HOARD_H[k] - 0.14, off: 0.086, kind: 'mur', lum: 0.07, weight: 1.5 }), { L, M } = przesla(i); if (w) for (const e of WEJSCIA) if (e.i === i) w.busy.push(g ? [L - e.do * M - 0.3, L - e.od * M + 0.3, 0, 9] : [e.od * M - 0.3, e.do * M + 0.3, 0, 9]); } }); // bez otworów wejść na budowę
for (const k of DECKS) for (const [s0, s1] of [[8, DECK.ramp0], [DECK.ramp1, DECK.to - 10]]) for (const g of [1, -1]) for (let s = s0; s < s1; s += 12) { const e = Math.min(s1, s + 12), ends = [deckWorld(k, s, g * (DECK.half - 0.12)), deckWorld(k, e, g * (DECK.half - 0.12))], h = Math.min(deckHeight(s), deckHeight(e)) - 0.55; if (h > 1.3) wall(...(g > 0 ? ends.reverse() : ends), { y0: 0.15, y1: h, off: 0.004, kind: 'mur', lum: 0.4, weight: 1.6 }); }
for (const G of GATES) if (G.ends) { const [A, C] = G.ends, m = [(A.p[0] + C.p[0] + A.q[0] + C.q[0]) / 4, (A.p[1] + C.p[1] + A.q[1] + C.q[1]) / 4], [x0, z0, x1, z1] = G.line, D = Math.hypot(x1 - x0, z1 - z0), off = ([x, z]) => (-(x - x0) * (z1 - z0) + (z - z0) * (x1 - x0)) / D, pair = (E) => (off(E.p) < off(E.q) ? [E.p, E.q] : [E.q, E.p]), a = pair(A), c = pair(C);
  for (const k of [0, 1]) { let p = a[k], q = c[k], turn = false; const L = Math.hypot(q[0] - p[0], q[1] - p[1]); if ((m[0] - p[0]) * ((q[1] - p[1]) / L) - (m[1] - p[1]) * ((q[0] - p[0]) / L) < 0) { [p, q] = [q, p]; turn = true; }
    const w = wall(p, q, { y0: 1.02, y1: G.h - 0.75, off: 0.004, kind: 'brama', lum: 0.5, weight: 2.2 }); if (!w) continue; const no = (t0, t1, y0 = 0, y1 = 9) => w.busy.push(turn ? [L - t1, L - t0, y0, y1] : [t0, t1, y0, y1]);
    if (G.look === 'krata' || G.look === 'łuk') no(0, G.w / 2 + 0.4); no(L * 0.86 - 0.12, L * 0.86 + 0.12); if (!k && G.boxes) no(L * 0.44 - 0.1, L * 0.44 + (G.boxes / 4) * 0.3 + 0.2); if (k) { for (let i = 0; i < G.cases; i++) no(L * (0.2 + 0.42 * i) - 0.1, L * (0.2 + 0.42 * i) + 1.35); no(L * 0.66 - 0.1, L * 0.76 + 0.75); } } }
for (const [name, x, z, a] of ITEMS) { if (name !== 'garaz' && name !== 'trafo') continue; const [l, w, h] = SIZE[name], r = (a * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r), P = (u, v) => [x + u * c - v * s, z + u * s + v * c], q = [P(-l / 2, -w / 2), P(l / 2, -w / 2), P(l / 2, w / 2), P(-l / 2, w / 2)]; q.forEach((p, i) => { if (name === 'trafo' && i % 2 === 0) return; wall(p, q[(i + 1) % 4], { y0: 0.3, y1: h - 0.35, off: name === 'garaz' ? 0.03 : 0.01, kind: 'mur', lum: 0.4, weight: 1.4 }); }); }
{ const [u0, u1, v0, v1, h] = KIOSK, q = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => toWorld(u, v)); q.forEach((p, i) => wall(p, q[(i + 1) % 4], { y0: 0.1, y1: h - 0.1, off: 0.004, kind: 'mur', lum: 0.7, weight: 5, spot: 'zagroda' })); } // pawilonik przy skateparku

for (const w of walls) w.win0 = w.win.length; // najwyżej 30% okien parteru znika pod graffiti
// Rury, skrzynki, klimatyzatory i detale z siatki: zajęte miejsca na ścianach.
const near = new Map(), trunks = new Map(); for (const t of Object.values(city.tiles)) for (let i = 0; i < t.trees.length; i += 2) { const x = t.trees[i] / 100, z = t.trees[i + 1] / 100, k = cellKey(x, z); if (!trunks.has(k)) trunks.set(k, []); trunks.get(k).push([x, z]); }
const veiled = (w, t0, t1) => { for (let t = t0; t <= t1; t += GC / 2) for (const d of [1, 3.5]) { const [x, z] = w.pt(t, d), i = Math.floor(x / GC), j = Math.floor(z / GC); for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const [u, v] of trunks.get((i + a) * 100003 + j + b) ?? []) { const q = (u - w.p[0]) * w.dx + (v - w.p[1]) * w.dz, o = (u - w.p[0]) * w.nx + (v - w.p[1]) * w.nz; if (o > 0 && o < 5 && q > t0 - 0.2 && q < t1 + 0.2) return true; } } return false; };
// Szczyt nad dachem sąsiada: liczą się miejsca, z których widać naraz oba końce i środek, bez drzew po drodze.
const crowns = (ax, az, ay, bx, bz, by) => { const L = Math.hypot(bx - ax, bz - az); for (let e = 2; e < L; e += 2) { const x = ax + ((bx - ax) * e) / L, z = az + ((bz - az) * e) / L, y = ay + ((by - ay) * e) / L; if (y > 11) return false; if (y < 2.6) continue; for (const [u, v] of trunks.get(cellKey(x, z)) ?? []) if (Math.hypot(u - x, v - z) < 3) return true; } return false; };
const clear = (ax, az, ay, bx, bz, by) => { const L = Math.hypot(bx - ax, bz - az); for (let e = 1.5; e < L - 1; e += 1.5) if (tall[at(ax + ((bx - ax) * e) / L, az + ((bz - az) * e) / L)] > ay + ((by - ay) * e) / L) return false; return !crowns(ax, az, ay, bx, bz, by); };
for (const w of walls) if (w.high) {
  const ends = [0.12, 0.5, 0.88].map((k) => w.pt(w.L * k, 0.05)), y = w.y0 + 2; let sum = 0, top = 0; w.view = null;
  for (let da = -1.05; da <= 1.06; da += 0.15) for (let d = 12; d < 85; d += 3) { const a = Math.atan2(w.nz, w.nx) + da, x = ends[1][0] + Math.cos(a) * d, z = ends[1][1] + Math.sin(a) * d; if (!go(x, z) || !ends.every(([u, v]) => clear(x, z, 1.7, u, v, y))) continue; const v = Math.cos(da) / (1 + (d / 45) ** 2) / (1 + (y / d) ** 2); sum += v; if (v > top) { top = v; w.view = [x, z]; } }
  w.sight = sum; w.vis.fill(sum);
}
for (const w of walls) for (let t = 0; t <= w.L; t += 1) { const [x, z] = w.pt(t), k = cellKey(x, z); if (!near.has(k)) near.set(k, new Set()); near.get(k).add(w); }
const around = (x, z) => { const s = new Set(); for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const w of near.get((Math.floor(x / GC) + i) * 100003 + Math.floor(z / GC) + j) ?? []) s.add(w); return s; };
for (const s of stuff) if (s.y < 5 && (s.on === 'pipe' || s.on === 'ac' || s.on === 'cellar')) for (const w of around(s.x, s.z)) { const t = (s.x - w.p[0]) * w.dx + (s.z - w.p[1]) * w.dz, d = (s.x - w.p[0]) * w.nx + (s.z - w.p[1]) * w.nz; if (Math.abs(d) > 0.3 || t < 0 || t > w.L) continue; w.busy.push(s.on === 'pipe' ? [t - 0.14, t + 0.14, 0, 9] : s.on === 'ac' ? [t - 0.6, t + 0.6, s.y - 0.2, s.y + 1] : [t - 0.5, t + 0.5, 0, 0.75]); }
for (const [cell, x, z, , y, l, h] of PRINTS) if (!cell.startsWith('tag')) for (const w of around(x, z)) { const t = (x - w.p[0]) * w.dx + (z - w.p[1]) * w.dz, d = (x - w.p[0]) * w.nx + (z - w.p[1]) * w.nz; if (Math.abs(d) < 0.4) w.busy.push([t - l / 2 - 0.2, t + l / 2 + 0.2, y - h / 2 - 0.2, y + h / 2 + 0.2]); }
const bumps = (w, t0, t1, y0, y1) => { const keys = new Set(); for (let t = t0 - 1; t <= t1 + 1; t += 1) { const [x, z] = w.pt(t); for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) keys.add((Math.floor(x / GC) + i) * 100003 + Math.floor(z / GC) + j); }
  for (const k of keys) for (const v of solid.get(k) ?? []) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9, e = 1e9, f = -1e9; for (const [x, y, z] of v) { const t = (x - w.p[0]) * w.dx + (z - w.p[1]) * w.dz, o = (x - w.p[0]) * w.nx + (z - w.p[1]) * w.nz; a = Math.min(a, t); b = Math.max(b, t); c = Math.min(c, y); d = Math.max(d, y); e = Math.min(e, o); f = Math.max(f, o); } if (f > w.off + 0.004 && e < 0.4 && b > t0 && a < t1 && d > y0 && c < y1) return true; } return false; };

// --- układanie ---
const WHERE = {}, out = [], used = {}, hit = (r, t0, t1, y0, y1, m = 0) => r[0] < t1 + m && r[1] > t0 - m && r[2] < y1 + m && r[3] > y0 - m, group = {};
for (const [n, [g]] of Object.entries(PRACE)) (group[g] ??= []).push(+n);
const shuffle = (l) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
// Prace jednokolorowe dostają farbę dobraną do ściany: na jasnej ciemną, na ciemnej jasną. Wagi według kolejności FARBY (czarna, granat, fiolet, czerwona, zielona, brąz, srebrna, biała, żółta, różowa, błękitna, pomarańczowa).
const INKS = { tag: [7, 2, 2, 1.6, 1.2, 0.7, 1.6, 1.6, 0.6, 0.9, 0.9, 0.7], haslo: [6, 1, 0.4, 2.6, 0.8, 0.4, 0.6, 2.5, 0.3, 0.3, 0.3, 0.3], szablon: [6, 0.6, 0, 2, 0.4, 0, 0.5, 2.5, 0, 0, 0, 0], legia: [3, 0, 0, 1.6, 5, 0, 1, 2.5, 0, 0, 0, 0] }, LEGIA = (nr) => nr >= 401 && nr <= 445;
const shine = FARBY.map((c) => (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 255), dye = (nr, wall) => { const [kind, at] = PRACE[nr]; if (at !== 2) return nr; const g = INKS[LEGIA(nr) ? 'legia' : kind].map((v, i) => (Math.abs(shine[i] - wall) > 0.26 ? v : 0)); let r = R() * g.reduce((a, b) => a + b); for (let i = 0; i < g.length; i++) if (g[i] && (r -= g[i]) <= 0) return nr + 1000 * i; return nr; };
/** o: ile sztuk, nr prac, wys(nr) wysokość w m, y [od, do] dół pracy, kinds, gap od tej samej grupy, same od tej samej pracy, blank czy wolno zamurować okna, pull przyciąganie do innych prac, tilt */
function hang(name, o) {
  const C = []; for (const w of walls) if (o.kinds[w.kind] && (!o.spot || w.spot === o.spot)) for (let i = 0; i < w.vis.length; i++) if (w.vis[i] > (o.min ?? 1)) C.push([w.vis[i] ** (o.pow ?? 0.7) * o.kinds[w.kind] * between(0.5, 1.5), w, (i * w.L) / (w.vis.length - 1)]);
  C.sort((a, b) => b[0] - a[0]);
  const mine = [], queue = []; let done = 0, fails = 0;
  while (done < o.n && fails < 40) {
    if (!queue.length) queue.push(...shuffle(o.nr)); const nr = queue.shift(), [, , , , pw, ph, , ink] = PRACE[nr]; let h = o.size(nr), l = (h * pw) / ph; if (o.wide && l > o.wide) { h *= o.wide / l; l = o.wide; } let best = null, bs = 0;
    for (const c of C) {
      const [v, w, tc] = c; if (v * (1 + (o.pull ?? 0)) <= bs) break; if (w.L < l + 0.3) continue; const t0 = tc - l / 2, t1 = tc + l / 2; if (t0 < 0.12 || t1 > w.L - 0.12) continue;
      if (PRACE[nr][1] !== 2 && Math.abs(w.lum ** 0.45 - ink) < (o.contrast ?? 0)) continue; const [x, z] = w.pt(tc); let s = v;
      if (mine.some((m) => Math.hypot(m[0] - x, m[1] - z) < (m[2] === w && o.row ? l / 2 + m[3] / 2 + 0.25 : o.gap)) || (used[nr] ?? []).some((m) => Math.hypot(m[0] - x, m[1] - z) < o.same)) continue;
      if (o.pull) { let d = 1e9; for (const m of out) if (m.w !== undefined) d = Math.min(d, Math.hypot(m.x - x, m.z - z)); s *= 1 + o.pull * Math.exp(-d / 9); } if (s <= bs) continue;
      const lo = Math.max(w.y0, w.high ? w.y0 : o.y[0]), hi = Math.min(w.y1 - h, w.high ? w.y0 + 1.2 : o.y[1]); if (hi < lo) continue;
      let ok = null; for (const f of shuffle([0.5, 0.2, 0.8, 0, 1])) { const y = lo + (hi - lo) * f, pad = o.pad ?? 0.1;
        if (w.busy.some((r) => hit(r, t0, t1, y, y + h, pad))) continue; const win = w.win.filter((r) => hit(r, t0, t1, y, y + h)); if (win.length && (!o.blank || w.kind !== 'podworko' || y + h > w.y1 || (w.gone ?? 0) + win.length > Math.max(2, w.win0 * 0.3))) continue; ok = [y, win]; break; }
      if (!ok) continue; let front = true; for (let t = t0; t <= t1; t += 0.5) if (!w.front[Math.round((t / w.L) * (w.front.length - 1))]) { front = false; break; } if (!front || (o.clear && veiled(w, t0, t1))) continue;
      if ((w.kind === 'ulica' || w.kind === 'podworko') && bumps(w, t0, t1, ok[0], ok[0] + h)) continue; bs = s; best = { w, t: tc, y: ok[0], win: ok[1], x, z, l, h };
    }
    if (!best) { fails++; continue; } fails = 0; const { w, t, y, win, x, z } = best;
    for (const r of win) { const [id, ri, i] = w.key.split(':'); (SLEPE[`${id}:${ri}:${i}`] ??= new Set()).add(r[4]); w.win = w.win.filter((q) => q !== r); w.gone = (w.gone ?? 0) + 1; }
    w.busy.push([t - best.l / 2, t + best.l / 2, y, y + best.h]); mine.push([x, z, w, best.l]); (used[nr] ??= []).push([x, z]); out.push({ nr, w, x: x + w.nx * w.off, z: z + w.nz * w.off, y: y + best.h / 2, a: Math.atan2(w.nx, w.nz), h: best.h, tilt: (o.tilt ?? 0) * (R() + R() - 1), name, kind: w.kind }); done++;
  }
  const by = {}; for (const m of out) if (m.name === name) by[m.kind] = (by[m.kind] ?? 0) + 1; WHERE[name] = mine.map(([x, z, w]) => `${w.kind} x=${(x + w.nx * 6).toFixed(1)}&z=${(z + w.nz * 6).toFixed(1)}&y0=${w.y0.toFixed(0)}&${w.high && w.view ? `ocena=${w.sight.toFixed(1)}&widok=${w.view.map((v) => v.toFixed(0))}&cel=${x.toFixed(0)},${z.toFixed(0)}&` : ''}yaw=${((((Math.atan2(-w.nx, w.nz) * 180) / Math.PI) + 360) % 360).toFixed(0)}`); console.log(name.padEnd(12), done, 'z', o.n, JSON.stringify(by));
}
const W1 = { slepa: 2.6, mur: 1.5, podworko: 1 }, W2 = { slepa: 2.2, mur: 0.8, podworko: 1, brama: 1.5 }, big = (lo, hi) => (nr) => (between(lo, hi) * PRACE[nr][5]) / PRACE[nr][4]; // wysokość z szerokości
hang('zagroda', { n: 3, nr: [45, 48, 296], size: big(4.4, 5), y: [0.35, 0.6], kinds: W1, gap: 5, same: 99, spot: 'zagroda' }); hang('zagroda 2', { n: 1, nr: [53], size: () => 2.4, y: [0.1, 0.3], kinds: W1, gap: 1, same: 99, spot: 'zagroda' });
const upTo = (list, n, copies) => ({ n: Math.min(n, list.length * copies), nr: list }); // tyle sztuk, żeby wzór nie miał za wielu kopii
hang('duże', { clear: true, ...upTo(group.praca, 22, 2), size: big(4.6, 6.4), y: [0.3, 1.2], kinds: W1, gap: 45, same: 260, blank: true, min: 8 });
hang('postacie', { clear: true, ...upTo(group.postac, 16, 2), size: () => between(2.2, 2.7), y: [0.15, 0.8], kinds: W1, gap: 40, same: 260, blank: true, min: 8 });
hang('szczyty', { n: 10, nr: shuffle(group.praca), size: big(6.5, 9), contrast: 0.12, y: [0, 99], kinds: { szczyt: 1 }, gap: 60, same: 200, min: 1.2, pow: 0.6 });
hang('bąble', { clear: true, ...upTo(group.babel, 54, 3), size: big(2.1, 3.4), y: [0.4, 1.3], kinds: W1, gap: 24, same: 250, blank: true, row: true, min: 4 });
hang('hasła', { ...upTo(group.haslo, 48, 2), size: big(1.7, 2.7), y: [0.95, 1.7], kinds: W2, gap: 26, same: 300, blank: true, min: 4, contrast: 0.12, tilt: 0.05 });
hang('wyznania', { ...upTo(group.wyznanie, 16, 2), size: big(1.2, 2), y: [0.95, 1.6], kinds: W2, gap: 40, same: 300, blank: true, min: 4, contrast: 0.12, tilt: 0.07 });
hang('napisy', { ...upTo(group.napis, 24, 2), size: big(1.1, 1.9), y: [0.9, 1.6], kinds: W2, gap: 34, same: 300, blank: true, min: 4, contrast: 0.12, tilt: 0.07 });
hang('szablony', { ...upTo(group.szablon, 44, 3), size: () => between(0.55, 0.85), y: [0.8, 1.35], kinds: { ...W2, ulica: 0.5 }, gap: 26, same: 220, min: 3, tilt: 0.04 });
hang('tagi', { ...upTo(group.tag, 430, 4), size: big(0.5, 1.15), y: [0.7, 1.9], kinds: { ...W2, mur: 1.2, ulica: 0.5 }, gap: 0.5, same: 190, min: 1.5, pull: 2.2, tilt: 0.16, contrast: 0.1, pow: 0.4 });

const sizeOf = (nr, big) => { if (!nr) return 0; const [, , , , w, h] = PRACE[nr]; return (big * h) / Math.max(w, h); }; // wysokość, gdy dłuższy bok ma `big`
hang('tagi z ulicy', { ...upTo(group.tag, 70, 1), size: big(0.45, 0.8), y: [0.85, 1.8], kinds: { ulica: 1 }, gap: 7, same: 170, min: 1.5, tilt: 0.16, contrast: 0.1, pow: 0.5 });
hang('wlepki', { ...upTo(group.wlepka, 170, 2), size: (nr) => sizeOf(nr, between(0.13, 0.2)), y: [0.9, 1.8], kinds: { slepa: 1.5, mur: 0.8, podworko: 1, brama: 5, ulica: 0.6 }, gap: 0.16, same: 110, min: 1.5, pull: 3, pad: 0.02, tilt: 0.3, pow: 0.4 });

// Wlepki i tagi na wyposażeniu ulic: latarnie, słupy sygnalizacji, plecy znaków, skrzynki, kosze, wiaty, paczkomaty, murki zejść. Im bliżej uczęszczanych miejsc, tym gęściej.
const glued = [], F = (p, u, v) => [p.x + u * Math.cos(p.a) - v * Math.sin(p.a), p.z + u * Math.sin(p.a) + v * Math.cos(p.a)], busy = (x, z) => 0.35 + 0.65 * Math.exp(-Math.min(...SPOTS.map(([a, b]) => Math.hypot(a - x, b - z))) / 220);
const APART = { tag: 170, wlepka: 110 }; // m między kopiami; gdy wszystkie wzory wiszą bliżej, miejsce zostaje puste
const fresh = (list, x, z) => { // z całej puli wygrywa praca, której najbliższa kopia wisi najdalej (z odrobiną losu)
  let nr = 0, top = 0; for (const n of list) { let d = 900; for (const [a, b] of used[n] ?? []) d = Math.min(d, Math.hypot(a - x, b - z)); if (d < APART[PRACE[n][0]]) continue; d *= between(0.75, 1); if (d > top) { top = d; nr = n; } } if (nr) (used[nr] ??= []).push([x, z]); return nr; };
const stick = (nr, x, y, z, a, h, tilt = 0, r = 0, wall = 0.62) => nr && glued.push([dye(nr, wall), cm(x), cm(y), cm(z), Math.round(a * 1000), cm(h), Math.round(tilt * 1000), Math.round(r * 1000)]), cm = (v) => Math.round(v * 100);
const pole = (x, z, r, y0, y1, n, big) => { const side = R() * TAU; for (let i = 0; i < n; i++) { const nr = fresh(group.wlepka, x, z), h = sizeOf(nr, between(0.75, 1.1) * big); stick(nr, x, y0 + ((y1 - y0) * (i + R())) / n, z, side + (R() + R() - 1) * 1.6, h, (R() + R() - 1) * 0.16, r); } };
const many = (k) => Math.min(6, Math.floor(-Math.log(1 - R() * 0.98) * k)); // zwykle mało, czasem cała kolekcja
for (const t of Object.values(city.tiles)) {
  for (let i = 0; i < (t.lamps?.length ?? 0); i += 3) { const x = t.lamps[i] / 100, z = t.lamps[i + 1] / 100, n = many(2.6 * busy(x, z)); if (n) pole(x, z, 0.1, 1.25, 1.25 + Math.min(1, 0.24 * n), n, 0.16); }
  for (let i = 0; i < (t.parkLamps?.length ?? 0); i += 3) { const x = t.parkLamps[i] / 100, z = t.parkLamps[i + 1] / 100, n = many(1.3 * busy(x, z)); if (n) pole(x, z, 0.062, 1.1, 1.9, n, 0.12); }
  for (let i = 0; i < (t.signs?.length ?? 0); i += 4) { const x = t.signs[i] / 100, z = t.signs[i + 1] / 100, a = t.signs[i + 2] / 1000, n = many(1.9 * busy(x, z)); // plecy znaku: normalna (cos a, sin a) + 180°
    for (let k = 0; k < n; k++) { const nr = fresh(group.wlepka, x, z), side = (k % 2 ? 1 : -1) * between(0.08, 0.17), up = between(-0.15, 0.15); stick(nr, x + Math.cos(a) * 0.036 - Math.sin(a) * side, 2.6 + up, z + Math.sin(a) * 0.036 + Math.cos(a) * side, Math.atan2(-Math.cos(a), -Math.sin(a)), sizeOf(nr, between(0.13, 0.18)), (R() - 0.5) * 0.5); } }
  for (const p of readProps(t.props)) {
    const b = busy(p.x, p.z), face = (v, off, l, y0, y1, n, big, tags = 0) => { // ściana skrzynki: v = strona lokalnej osi z
      const A = v > 0 ? -p.a : Math.PI - p.a, put = (list, h, tilt) => { const nr = fresh(list, p.x, p.z), H = sizeOf(nr, h), W0 = nr ? (H * PRACE[nr][4]) / PRACE[nr][5] : 0, u = (R() - 0.5) * Math.max(0, l - W0 - 0.06), y = between(y0 + H / 2, Math.max(y0 + H / 2, y1 - H / 2)), [x, z] = F(p, u, v * off); stick(nr, x, y, z, A, H, (R() + R() - 1) * tilt); };
      for (let i = 0; i < tags; i++) put(group.tag, Math.min(l * 0.85, between(0.45, 0.8)), 0.2); for (let i = 0; i < n; i++) put(group.wlepka, big, 0.3); };
    const end = (k, off, d, y0, y1, n) => { for (let i = 0; i < n; i++) { const nr = fresh(group.wlepka, p.x, p.z), H = sizeOf(nr, between(0.13, 0.19)), [x, z] = F(p, k * off, (R() - 0.5) * (d - 0.14)); stick(nr, x, between(y0, y1), z, Math.atan2(k * Math.cos(p.a), k * Math.sin(p.a)), H, (R() - 0.5) * 0.4); } };
    if (p.type === PROP.CABINET) for (const v of [-1, 1]) face(v, 0.183, p.len, 0.24, 1.18, many(3.4 * b), between(0.13, 0.2), R() < 0.55 ? 1 + (R() < 0.3) : 0);
    else if (p.type === PROP.SIGNAL) pole(p.x, p.z, p.len > 1 ? 0.107 : 0.067, 1.3, 2.1, many(2.8 * b), p.len > 1 ? 0.16 : 0.12);
    else if (p.type === PROP.PEDSIG) pole(p.x, p.z, 0.067, 1.35, 2.05, many(2.2 * b), 0.12);
    else if (p.type === PROP.BIN) { const n = many(1.5 * b); if (n) pole(p.x, p.z, 0.208, 0.32, 0.62, Math.min(n, 4), 0.16); }
    else if (p.type === PROP.LOCKER) for (const k of [-1, 1]) end(k, p.len / 2 + 0.004, 0.6, 0.8, 1.7, many(3 * b));
    else if (p.type === PROP.POST) for (const k of [-1, 1]) end(k, 0.229, 0.36, 0.7, 1.2, many(1.8 * b));
    else if (p.type === PROP.SHELTER) { const n = many(3.5 * b); for (let i = 0; i < n; i++) { const nr = fresh(group.wlepka, p.x, p.z), v = R() < 0.5 ? 1 : -1, u = [-1.33, 0, 1.33][Math.floor(R() * 3)] + (R() - 0.5) * 1.0, [x, z] = F(p, u, v * 0.034); stick(nr, x, between(0.75, 1.9), z, v > 0 ? -p.a : Math.PI - p.a, sizeOf(nr, between(0.13, 0.2)), (R() - 0.5) * 0.4); } }
    else if (p.type === PROP.METRO || p.type === PROP.UNDERPASS) for (const v of [-1, 1]) for (let u = -p.len / 2 + 0.7; u < p.len / 2 - 0.6; u += between(1.1, 2.6)) if (R() < 0.45 * b + 0.1) { const tag = R() < 0.55, nr = fresh(tag ? group.tag : group.wlepka, p.x, p.z), [x, z] = F(p, u, v * 1.603), H = sizeOf(nr, tag ? between(0.5, 0.95) : 0.14); stick(nr, x, Math.max(H / 2 + 0.06, tag ? between(0.4, 0.62) : between(0.35, 0.8)), z, v > 0 ? -p.a : Math.PI - p.a, H, (R() - 0.5) * 0.25); }
  }
}
console.log('wyposażenie', glued.length);

// --- zapis ---
let rows = out.map((m) => [dye(m.nr, m.w.lum ** 0.45), cm(m.x), cm(m.y), cm(m.z), Math.round(m.a * 1000), cm(m.h), Math.round(m.tilt * 1000), 0]).concat(glued);
// `--pas`: po poszerzeniu mapy w głębi (`AREA.rdzen`) zostaje to, co już wisi, a z nowego układania biorą się tylko prace z dołożonego pasa.
if (process.argv.includes('--pas')) {
  const dawne = await import(new URL('src/data/graffiti.js?stare', root).href), r = bboxToLocal(AREA.rdzen, createProjection(AREA.origin)), pas = (m) => m[1] < (r.minX - 2) * 100 || m[1] > (r.maxX + 2) * 100 || m[3] < (r.minZ - 2) * 100 || m[3] > (r.maxZ + 2) * 100;
  const stare = []; for (let i = 0; i < dawne.GRAFFITI.length; i += 8) stare.push(dawne.GRAFFITI.slice(i, i + 8)); rows = stare.filter((m) => !pas(m)).concat(rows.filter(pas));
  const zostaje = new Set(out.filter((m) => pas([0, cm(m.x), 0, cm(m.z)]) && m.w.key).map((m) => m.w.key)); for (const k of Object.keys(SLEPE)) if (!zostaje.has(k)) delete SLEPE[k]; for (const [k, v] of Object.entries(dawne.SLEPE)) SLEPE[k] = new Set([...(SLEPE[k] ?? []), ...v]);
}
const blank = Object.entries(SLEPE).map(([k, s]) => `'${k}': [${[...s].sort((a, b) => a - b)}]`);
fs.writeFileSync(new URL('src/data/graffiti.js', root), `// Plik generowany przez scripts/graffiti/rozmiesc.mjs. Graffiti na ścianach miasta, numery prac w graffiti-atlas.js.
// Ósemki: numer, x, wysokość środka, z (cm), kąt·1000 (normalna = sin, cos), wysokość pracy (cm), przechył·1000, promień słupa w mm (0 = płasko).
export const GRAFFITI = [\n${Array.from({ length: Math.ceil(rows.length / 4) }, (_, i) => `  ${rows.slice(i * 4, i * 4 + 4).join(', ')},`).join('\n')}\n];
// Okna parteru zamurowane pod dużymi pracami: bryła:pierścień:krawędź → przęsła (czyta je planFacade w world/buildings.js).
export const SLEPE = {${blank.length ? `\n  ${blank.join(', ')},\n` : ''}};\n`);
console.log('razem', rows.length, 'zamurowane ściany', blank.length);
if (process.argv.includes('--gdzie')) console.log(WHERE);
