// Surowe kafle OSM z data/raw/far → public/data/far.bin (dalekie tło). Wymaga public/data/city.json:
// wszystko, co jest na mapie szczegółowej, tutaj wypada, więc budynek na granicy stoi tylko po jednej stronie.
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { AREA } from '../config/area.js';
import { FAR, WALLS, ROOFS, KINDS, ROADS, REPLACED } from '../config/far.js';
import { createProjection, bboxToLocal } from '../src/geo/projection.js';
import { signedArea, inPolygon, innerPoint, bounds, distToSegment } from '../src/geo/polygon.js';
import { boxGrid } from '../src/geo/grid.js';
import { buildingHeights } from '../src/data/normalize.js';

const root = new URL('../', import.meta.url), rawDir = new URL('data/raw/far/', root);
const proj = createProjection(AREA.origin), box = bboxToLocal(AREA.bbox, proj), R = FAR.radius, T = FAR.tile;
const num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : undefined; };
const hash = (a, b = 0) => { let h = Math.imul(Math.round(a * 10), 374761393) ^ Math.imul(Math.round(b * 10), 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const toBox = (x, z) => Math.hypot(Math.max(box.minX - x, x - box.maxX, 0), Math.max(box.minZ - z, z - box.maxZ, 0));
const pick = (list, h) => list[Math.floor(h * list.length)];

// ---------- wczytanie ----------
const seen = new Set(), raw = { budynki: [], teren: [], drzewa: [] };
for (const f of (await readdir(rawDir)).sort()) for (const e of JSON.parse(await readFile(new URL(f, rawDir)))) {
  const k = e.type + e.id; if (seen.has(k)) continue;
  seen.add(k); raw[f.split('_')[0]].push(e);
}
const line = (g) => (g ?? []).filter(Boolean).map((p) => proj.toLocal(p.lat, p.lon));
function polygons(e) {
  const same = (a, b) => Math.abs(a[0] - b[0]) < 0.02 && Math.abs(a[1] - b[1]) < 0.02;
  const join = (segs) => {
    const rest = segs.filter((s) => s.length > 1), out = [];
    while (rest.length) {
      const r = [...rest.pop()];
      for (let guard = 0; !same(r[0], r.at(-1)) && guard < 3000; guard++) {
        const i = rest.findIndex((s) => same(s[0], r.at(-1)) || same(s.at(-1), r.at(-1))); if (i < 0) break;
        const s = [...rest.splice(i, 1)[0]]; if (!same(s[0], r.at(-1))) s.reverse(); r.push(...s.slice(1));
      }
      if (same(r[0], r.at(-1)) && r.length > 3) out.push(r);
    }
    return out;
  };
  const mem = (inner) => join((e.members ?? []).filter((m) => m.type === 'way' && m.geometry && (m.role === 'inner') === inner).map((m) => line(m.geometry)));
  const outer = e.type === 'way' ? join([line(e.geometry)]) : mem(false), holes = e.type === 'way' ? [] : mem(true);
  const orient = (r, pos) => { r = r.slice(0, -1); return signedArea(r) > 0 === pos ? r : r.reverse(); };
  const H = holes.map((r) => orient(r, false));
  return outer.map((r) => orient(r, true)).filter((r) => r.length > 2 && Math.abs(signedArea(r)) > 1).map((o) => [o, ...H.filter((h) => inPolygon(...h[0], [o]) || inPolygon(...h[h.length >> 1], [o]))]);
}
// Upraszczanie Douglasa–Peuckera; pierścień dzielimy w dwóch odległych wierzchołkach.
function dp(p, tol) {
  if (p.length < 3) return p;
  let k = 0, d = tol; const [a, b] = [p[0], p.at(-1)];
  for (let i = 1; i < p.length - 1; i++) { const q = distToSegment(...p[i], ...a, ...b); if (q > d) { d = q; k = i; } }
  return k ? [...dp(p.slice(0, k + 1), tol).slice(0, -1), ...dp(p.slice(k), tol)] : [a, b];
}
function simple(r, tol) {
  let far = 0, d = 0; r.forEach((p, i) => { const q = Math.hypot(p[0] - r[0][0], p[1] - r[0][1]); if (q > d) { d = q; far = i; } });
  const o = [...dp(r.slice(0, far + 1), tol).slice(0, -1), ...dp([...r.slice(far), r[0]], tol).slice(0, -1)];
  return o.length > 2 ? o : r;
}

// ---------- budynki ----------
const detail = new Set(), city = JSON.parse(await readFile(new URL('public/data/city.json', root))), solids = [];
for (const t of Object.values(city.tiles)) for (const b of t.buildings) {
  detail.add(b.id); detail.add(b.g);
  const r = []; for (let i = 0; i < b.r[0].length; i += 2) r.push([b.r[0][i] / 100, b.r[0][i + 1] / 100]);
  solids.push({ r, bb: bounds(r) });
}
const detailGrid = boxGrid(solids, (s) => s.bb, 1), inDetail = (x, z) => detailGrid.at(x, z).some((s) => inPolygon(x, z, [s.r]));
const outside = (x, z) => x < box.minX || x > box.maxX || z < box.minZ || z > box.maxZ;
const SKIP = /^(no|demolished|construction|proposed|garage|garages|shed|kiosk|container|guardhouse|ruins|carport|roof)$/;
const outlines = [], parts = [], stat = { seam: 0, partsUsed: 0, dropped: 0 };
for (const e of raw.budynki) {
  const t = e.tags ?? {}, part = t['building:part'] && t['building:part'] !== 'no' && !t.building;
  if (SKIP.test(t.building ?? '') || t['building:part'] === 'roof' || num(t.layer) < 0 || t.location === 'underground') continue;
  if (detail.has(e.type[0] + e.id)) { stat.seam++; continue; }
  for (const rings of polygons(e)) {
    const pt = innerPoint(rings), area = Math.abs(signedArea(rings[0]));
    if (Math.hypot(...pt) > R || area < 12 || REPLACED.some(([x, z, r]) => Math.hypot(pt[0] - x, pt[1] - z) < r)) continue;
    if (!outside(...pt) || inDetail(...pt)) { stat.seam++; continue; }
    const h = buildingHeights(t, part), o = { t, rings, pt, area, bb: bounds(rings[0]), d: toBox(...pt), top: h.top, base: h.base, known: h.source !== 'default', big: e.id };
    if (!o.known && !part) o.top *= 0.8 + 0.5 * hash(...pt);
    (part ? parts : outlines).push(o);
  }
}
const oGrid = boxGrid(outlines, (o) => o.bb, 1);
for (const p of parts) { p.owner = oGrid.at(...p.pt).filter((o) => o.area > p.area * 0.8 && inPolygon(...p.pt, o.rings)).sort((a, b) => a.area - b.area)[0]; if (p.owner) (p.owner.parts ??= []).push(p); }
const list = [];
const round = (t) => /^(dome|onion|round|cone|pyramidal)$/.test(t['roof:shape'] ?? '');
for (const o of outlines) {
  const P = o.parts ?? [];
  let use = [];
  if (P.length) {
    const top = Math.max(...P.map((p) => p.top)), low = P.filter((p) => p.base < 4), cover = low.reduce((s, p) => s + p.area, 0) / o.area;
    const rich = o.d < 1300 || top > 40 || (o.d < 3000 && P.some((p) => round(p.t) || p.top > 24));
    if (rich) { use = P.filter((p) => p.area > (top > 60 || o.d < 1300 ? 12 : 30) && p.top - p.base > 0.8); if (cover > 0.6) o.gone = true; else use = use.filter((p) => p.top > o.top + 1 || p.base > 0); }
    else if (cover > 0.6) o.top = low.reduce((s, p) => s + p.area * p.top, 0) / low.reduce((s, p) => s + p.area, 0);
  }
  for (const p of use) { p.t = { ...o.t, ...p.t, building: o.t.building }; p.isPart = true; p.group = o; list.push(p); stat.partsUsed++; }
  if (!o.gone) list.push(o);
}
for (const p of parts) if (!p.owner && p.d < 3000 && !p.base) list.push(p);

const lin = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const NAMED = { white: '#ebe8e1', beige: '#d8cdb8', yellow: '#d6c27f', red: '#9a5a45', brown: '#6b5a4c', grey: '#9c978d', gray: '#9c978d', black: '#4a525a', green: '#a7b0a0', blue: '#8fa3b0', orange: '#c99a72', pink: '#d7b9a8', silver: '#c2c4c4', cream: '#e4ded0' };
const nearest = (tag, pal) => { const c = NAMED[tag] ?? tag; if (!/^#[0-9a-f]{6}$/i.test(c ?? '')) return -1; const [r, g, b] = lin(c); let k = 0, d = 1e9; pal.forEach((p, i) => { const [R, G, B] = lin(p), q = (r - R) ** 2 + 1.4 * (g - G) ** 2 + (b - B) ** 2; if (q < d) { d = q; k = i; } }); return k; };
// Stare i Nowe Miasto: niemal same strome dachy z czerwonej dachówki.
const OLD = [proj.toLocal(52.2495, 21.0118), proj.toLocal(52.2537, 21.0085)], old = (x, z) => Math.hypot(x - OLD[0][0], z - OLD[0][1]) < 300 || Math.hypot(x - OLD[1][0], z - OLD[1][1]) < 230;
const HOUSE = /^(house|detached|semidetached_house|terrace|bungalow|villa|farm)$/, HOLY = /^(church|cathedral|chapel|monastery|basilica)$/;
const out = [];
for (const s of list) {
  const { t, d, area, pt } = s, h = hash(...pt), h2 = hash(pt[1], pt[0]), k = t.building ?? 'yes', height = s.top - s.base;
  if (!s.isPart && !(d < 1300 || area > 50 && d < 2400 || area > 90 && d < 3400 || area > 160 || s.top > 14 && area > 60)) { stat.dropped++; continue; }
  if (height < 1.5) continue;
  const tall = s.group ? Math.max(s.group.top, s.top) : s.top;
  const style = /glass/.test(t['building:material'] ?? '') || tall > 70 || /^(office|commercial|hotel)$/.test(k) && tall > 26 ? 0
    : /^(retail|supermarket|industrial|warehouse|hangar|train_station|transportation|sports_hall|stadium)$/.test(k) ? 3 : /^(church|cathedral|public|government|school|university|hospital|museum|civic|office|commercial|palace|castle)$/.test(k) ? 2 : 1;
  let wall = nearest(t['building:colour'], WALLS);
  if (wall < 0) wall = WALLS.indexOf(old(...pt) ? pick(['#d6c27f', '#c99a72', '#d8cdb8', '#c8a596', '#d7b9a8', '#cbb98a', '#e4ded0', '#a7b0a0'], h) : style === 0 ? pick(['#8fa3b0', '#7f95a6', '#9aabb3', '#6f8391', '#5c6b76', '#aeb4b8'], h) : style === 3 ? pick(['#c2c4c4', '#aeb4b8', '#8a8d90', '#bfb8ad', '#d9d2c5', '#c8c4bb'], h)
    : HOLY.test(k) ? pick(['#d9d2c5', '#b5785a', '#e4ded0', '#c9b79f', '#bfb8ad'], h) : pick(['#d8cdb8', '#cfc3b0', '#d9d2c5', '#c9b79f', '#bfb8ad', '#d4bfa3', '#e4ded0', '#ebe8e1', '#c8c4bb', '#ebe8e1', '#d9d2c5', '#cbb98a'], h));
  // Dach: z tagów, a gdzie ich brak, zgadujemy po rodzaju budynku. 0 płaski, 1 dwuspadowy, 2 czterospadowy, 3 ostrosłup, 4 kopuła.
  const shape = t['roof:shape'] ?? '';
  let roof = /^(gabled|round|gambrel|saltbox|apse_gabled|side_half-hipped|double_saltbox|quadruple_saltbox)$/.test(shape) ? 1 : /^(hipped|mansard|half-hipped|side_hipped)$/.test(shape) ? 2 : /^(pyramidal|cone)$/.test(shape) ? 3 : /^(dome|onion)$/.test(shape) ? 4 : 0;
  const bb = s.bb, fill = area / Math.max(1, (bb[2] - bb[0]) * (bb[3] - bb[1]));
  if (!shape && !s.isPart && s.rings.length === 1) {
    if (old(...pt) && s.top < 25) roof = h2 > 0.35 ? 1 : 2; else if (HOLY.test(k)) roof = 1;
    else if (HOUSE.test(k) || (s.top < 11 && area < 320 && /^(residential|yes)$/.test(k) && s.rings[0].length < 9)) roof = h2 > 0.45 ? 1 : h2 > 0.12 ? 2 : 0;
    else if (s.top > 11 && s.top < 23 && area < 700 && d < 2600 && h2 > 0.72 && k !== 'office') roof = 2;
  }
  let rc = nearest(t['roof:colour'], ROOFS);
  if (rc < 0) rc = ROOFS.indexOf(old(...pt) ? pick(['#a5532f', '#b4633c', '#96482f', '#a5532f'], h2) : HOLY.test(k) || roof === 4 ? pick(['#7c9c88', '#8fae9c', '#6a6c6e', '#a5532f'], h) : roof === 1 || roof === 2 ? pick(['#a5532f', '#8a4a3a', '#6e4a3c', '#7b7d7f', '#6a6c6e', '#96482f', '#5f6f66'], h2)
    : pick(['#7b7d7f', '#8a8b8a', '#6a6c6e', '#9a9894', '#b9b7b1', '#d3d1cb', '#5a5a5c', '#8f8a80', '#8a8b8a', '#b9b7b1'], h2));
  const width = Math.min(bb[2] - bb[0], bb[3] - bb[1]);
  let rh = roof ? num(t['roof:height']) ?? (roof < 3 ? Math.min(old(...pt) ? 6 : 5, width * 0.32, HOLY.test(k) ? 12 : 7) : Math.sqrt(area) * (roof === 4 ? 0.55 : 0.8)) : 0;
  rh = Math.min(rh, height * (roof < 3 ? 0.6 : 1));
  const tol = d < 150 ? 0.15 : d < 1200 ? 0.5 : d < 2600 ? 1.1 : 2;
  const rings = [simple(s.rings[0], tol), ...s.rings.slice(1).filter((r) => Math.abs(signedArea(r)) > (d < 1200 ? 40 : 150)).map((r) => simple(r, tol))];
  if (roof && (rings.length > 1 || rings[0].length > 14 && roof < 3)) { roof = 0; rh = 0; }
  out.push({ rings, pt, d, base: s.base, top: s.top, style, roof, rh, wall, rc });
}

// ---------- teren ----------
const lim = R + 500, areas = [], roads = [], bridges = [];
function clipSquare(r) { // Sutherland–Hodgman do kwadratu ±lim
  for (const [ax, sg] of [[0, 1], [0, -1], [1, 1], [1, -1]]) {
    const o = [], f = (p) => lim - sg * p[ax];
    r.forEach((a, i) => { const b = r[(i + 1) % r.length], fa = f(a), fb = f(b); if (fa >= 0) o.push(a); if (fa >= 0 !== fb >= 0) { const u = fa / (fa - fb); o.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); } });
    r = o; if (r.length < 3) return null;
  }
  return r;
}
const kindOf = (t) => /^(water)$/.test(t.natural) || t.waterway === 'riverbank' ? 'water' : t.landuse === 'forest' || t.natural === 'wood' ? 'forest' : /^(park|garden|nature_reserve)$/.test(t.leisure) ? 'park'
  : /^(grass|meadow|recreation_ground|village_green)$/.test(t.landuse) || /^(scrub|grassland|heath|wetland)$/.test(t.natural) || t.leisure === 'golf_course' ? 'grass' : /^(cemetery|allotments|orchard)$/.test(t.landuse) ? 'yard' : /^(sand|beach)$/.test(t.natural) ? 'sand' : t.leisure === 'pitch' ? 'pitch' : null;
// Siatka 4 m: 1 budynek, 2 jezdnia lub tor, 4 woda; osobno rodzaj zagospodarowania.
const G = 4, N = (FAR.mask.n * FAR.mask.cell) / G, HALF = (N * G) / 2, occ = new Uint8Array(N * N), use = new Uint8Array(N * N);
function stamp(rings, fn) {
  const [, lo, , hi] = bounds(rings[0]);
  for (let j = Math.max(0, Math.ceil((lo + HALF) / G - 0.5)); j <= Math.min(N - 1, Math.floor((hi + HALF) / G - 0.5)); j++) {
    const z = (j + 0.5) * G - HALF, xs = [];
    for (const r of rings) for (let i = 0, k = r.length - 1; i < r.length; k = i++) { const p = r[k], q = r[i]; if (p[1] > z !== q[1] > z) xs.push(p[0] + ((z - p[1]) / (q[1] - p[1])) * (q[0] - p[0])); }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, Math.ceil((xs[i] + HALF) / G - 0.5)); x <= Math.min(N - 1, Math.floor((xs[i + 1] + HALF) / G - 0.5)); x++) fn(j * N + x);
  }
}
const LAND = { residential: 1, industrial: 2, commercial: 3, retail: 3, railway: 4, construction: 4 }, USE = { park: 5, grass: 6, forest: 7, yard: 8, sand: 9 };
const width = (t) => { const l = num(t.lanes), one = t.oneway === 'yes'; return Math.min(18, num(t.width) ?? (l ? Math.max(4, l * 3.2) : /motorway|trunk|primary|secondary/.test(t.highway) ? one ? 7 : 10.5 : /tertiary/.test(t.highway) ? one ? 6 : 8 : 6)); };
const clean = (p) => p.filter((q, i) => !i || Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) > 0.3);
const polys = [];
for (const e of raw.teren) {
  const t = e.tags ?? {};
  if (e.type === 'relation' || (!t.highway && !t.railway)) {
    if (e.type === 'relation' && t.type !== 'multipolygon') continue;
    if (t.man_made === 'bridge') { bridges.push([t.name, polygons(e)]); continue; }
    if (t.tunnel && t.tunnel !== 'no' || num(t.layer) < 0 && !t.natural) continue;
    const k = kindOf(t), l = LAND[t.landuse]; if (!k && !l) continue;
    for (const p of polygons(e)) polys.push({ k, l, p, area: Math.abs(signedArea(p[0])), t });
    continue;
  }
  if (t.tunnel && t.tunnel !== 'no' || num(t.layer) < 0 || t.indoor || t.area === 'yes' || !e.geometry) continue;
  const pts = clean(line(e.geometry)); if (pts.length < 2) continue;
  const kind = t.railway === 'tram' ? 'tram' : t.railway ? 'rail' : /motorway|trunk|primary|secondary/.test(t.highway) ? 'main' : /tertiary/.test(t.highway) ? 'street' : 'local';
  roads.push({ kind, pts, w: t.railway ? kind === 'tram' ? 2.8 : 3.4 : width(t), bridge: t.bridge && t.bridge !== 'no', name: t['bridge:name'] ?? t.name });
}
polys.sort((a, b) => b.area - a.area);
for (const q of polys) { if (q.l) stamp(q.p, (i) => { use[i] = q.l; }); else if (USE[q.k]) stamp(q.p, (i) => { use[i] = USE[q.k]; }); }
for (const q of polys) {
  if (!q.k) continue;
  const c = innerPoint(q.p), d = Math.max(0, toBox(...c) - Math.sqrt(q.area) / 2);
  if (q.area < (d < 400 ? 60 : d < 1200 ? 250 : d < 2600 ? 900 : 2500)) continue;
  if (q.k === 'pitch' && d > 1500) continue;
  const Q = bounds(q.p[0]); if (Q[0] > box.minX && Q[1] > box.minZ && Q[2] < box.maxX && Q[3] < box.maxZ) continue; // w całości na mapie szczegółowej
  const tol = q.k === 'water' && q.area > 1e5 ? 1.5 : d < 400 ? 0.6 : d < 1600 ? 1.8 : 4;
  const rings = q.p.map(clipSquare).filter((r, i) => r && (!i || Math.abs(signedArea(r)) > (d < 1600 ? 150 : 1200))).map((r) => simple(r, tol)); if (!rings.length || !q.p[0] || !clipSquare(q.p[0])) continue;
  if (q.k === 'water') stamp(rings, (i) => { occ[i] |= 4; });
  areas.push({ k: KINDS.indexOf(q.k), rings, area: q.area, d });
}
const RANK = { forest: 1, park: 0, grass: 2, yard: 0, sand: 5, pitch: 6, water: 4, plaza: 3 };
areas.sort((a, b) => RANK[KINDS[a.k]] - RANK[KINDS[b.k]] || b.area - a.area);
for (const b of out) if (b.base < 4) stamp(b.rings, (i) => { occ[i] |= 1; });
for (const s of solids) stamp([s.r], (i) => { occ[i] |= 1; });
const wet = (x, z) => { const i = Math.floor((x + HALF) / G), j = Math.floor((z + HALF) / G); return i >= 0 && j >= 0 && i < N && j < N && occ[j * N + i] & 4; };
const lines = [], spans = new Map();
for (const r of roads) {
  const m = r.pts[r.pts.length >> 1], d = toBox(...m), L = r.pts.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - r.pts[i - 1][0], p[1] - r.pts[i - 1][1]) : 0), 0);
  if (Math.hypot(...m) > R + 100) continue;
  let over = 0; for (let i = 1; i < r.pts.length; i++) for (let u = 0; u < 1; u += 0.1) if (wet(r.pts[i - 1][0] + (r.pts[i][0] - r.pts[i - 1][0]) * u, r.pts[i - 1][1] + (r.pts[i][1] - r.pts[i - 1][1]) * u)) over += 0.1 * Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]);
  if (r.bridge && over > 150) { const k = `${r.kind} ${r.name}`; (spans.get(k) ?? spans.set(k, []).get(k)).push(r.pts); continue; } // mosty przez Wisłę modeluje far-landmarks.js
  if (r.kind === 'local' && (d > 1900 || d > 900 && L < 60)) { continue; }
  if (r.kind === 'tram' && d > 900 || r.kind === 'rail' && d > 3200 && hash(...m) > 0.5) continue;
  for (let i = 1; i < r.pts.length; i++) { const [a, b] = [r.pts[i - 1], r.pts[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3); for (let k = 0; k <= n; k++) { const x = a[0] + ((b[0] - a[0]) * k) / n, z = a[1] + ((b[1] - a[1]) * k) / n; for (const o of [-r.w / 2, 0, r.w / 2]) { const c = Math.floor((x + o + HALF) / G), e = Math.floor((z + o + HALF) / G); if (c >= 0 && e >= 0 && c < N && e < N) occ[e * N + c] |= 2; } } }
  // Odcinek wewnątrz mapy szczegółowej (z jej marginesem 40 m) już tam jest.
  let cur = [];
  const push = () => { if (cur.length > 1) lines.push({ k: ROADS.indexOf(r.kind), w: r.w, p: dp(cur, d < 500 ? 0.25 : d < 1500 ? 0.8 : 2), d }); cur = []; };
  for (let i = 0; i < r.pts.length; i++) {
    const p = r.pts[i];
    if (i) { const a = r.pts[i - 1], L = Math.hypot(p[0] - a[0], p[1] - a[1]), n = toBox(...a) < 60 || toBox(...p) < 60 || (outside(...a) && outside(...p) && L > 200) ? Math.ceil(L / 4) : 1; for (let k = 1; k < n; k++) { const q = [a[0] + ((p[0] - a[0]) * k) / n, a[1] + ((p[1] - a[1]) * k) / n]; if (toBox(...q) > 34) cur.push(q); else push(); } }
    if (toBox(...p) > 34) cur.push(p); else push();
  }
  push();
}

// ---------- zieleń podwórek i drzewa ----------
const M = FAR.mask.n, mask = new Uint8Array(M * M), q = FAR.mask.cell / G, GREEN = [0.5, 0.8, 0.28, 0.3, 0.3, 1, 1, 1, 1, 0.1];
for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
  let g = 0; for (let a = 0; a < q; a++) for (let b = 0; b < q; b++) { const k = (j * q + a) * N + i * q + b; g += occ[k] ? 0 : GREEN[use[k]]; }
  mask[j * M + i] = Math.round((g / (q * q)) * 7);
}
const free = (x, z) => { const i = Math.floor((x + HALF) / G), j = Math.floor((z + HALF) / G); return i > 0 && j > 0 && i < N - 1 && j < N - 1 && !occ[j * N + i] && !(occ[j * N + i + 1] & 5) && !(occ[j * N + i - 1] & 5) && !(occ[j * N + N + i] & 5) && !(occ[j * N - N + i] & 5) ? use[j * N + i] + 1 : 0; };
const trees = [], taken = new Set(), key = (x, z, c) => Math.floor(x / c) * 100003 + Math.floor(z / c);
let real = 0;
const plant = (x, z, size) => { const d = toBox(x, z), cell = d < 700 ? 6.5 : d < 1700 ? 11 : 17, k = key(x, z, cell) + (d < 700 ? 0 : d < 1700 ? 0.25 : 0.5); if (d < 41 || Math.hypot(x, z) > R || taken.has(k)) return false; taken.add(k); trees.push([x, z, Math.min(3, Math.max(0, size + (d < 700 ? 0 : 1)))]); return true; };
for (const e of raw.drzewa) if (e.type === 'node') { const [x, z] = proj.toLocal(e.lat, e.lon); if (toBox(x, z) < 2300 && free(x, z) && plant(x, z, hash(x, z) > 0.75 ? 1 : 0)) real++; }
// Uzupełnienie tam, gdzie OSM nie ma pojedynczych drzew: gęstość zależy od zagospodarowania.
const DENSE = [0, 0.10, 0.34, 0.05, 0.08, 0.04, 0.55, 0.13, 0.97, 0.62, 0];
for (let z = -R; z < R; z += 8) for (let x = -R; x < R; x += 8) {
  const h = hash(x, z), h2 = hash(z + 3, x), px = x + h * 8, pz = z + h2 * 8, d = toBox(px, pz); if (d > 700 && hash(x + 1, z) > (d < 1700 ? 0.62 : 0.34)) continue;
  const f = free(px, pz); if (!f) continue;
  // Kępy zamiast równomiernej kaszy: gęstość faluje w skali ok. 60 m.
  const clump = hash(Math.floor(px / 55), Math.floor(pz / 55)) * 1.3 + 0.35;
  if (hash(x, z + 5) < DENSE[f] * (f === 8 ? 1 : clump)) plant(px, pz, f === 8 || f === 6 ? (h2 > 0.4 ? 2 : 1) : h2 > 0.7 ? 1 : 0);
}

// ---------- zapis ----------
class Stream {
  constructor() { this.b = []; }
  u(v) { v = Math.round(v); while (v > 127) { this.b.push((v & 127) | 128); v = Math.floor(v / 128); } this.b.push(v); }
  s(v) { v = Math.round(v); this.u(v < 0 ? -2 * v - 1 : 2 * v); }
}
const S = Object.fromEntries(['n', 'x', 'z', 'h', 'base', 'kind', 'rh', 'col', 'area', 'ax', 'az', 'road', 'rx', 'rz', 'tx', 'tz', 'ts'].map((k) => [k, new Stream()]));
const tileKey = (x, z) => `${Math.floor(x / T)},${Math.floor(z / T)}`, tiles = new Map(), tileAt = (x, z) => { const k = tileKey(x, z); if (!tiles.has(k)) tiles.set(k, { b: [], r: [], t: [] }); return tiles.get(k); };
for (const b of out) tileAt(...b.pt).b.push(b);
for (const l of lines) tileAt(...l.p[l.p.length >> 1]).r.push(l);
for (const t of trees) tileAt(t[0], t[1]).t.push(t);
const morton = (x, z) => { let r = 0; const a = Math.floor((x + 6000) / 40), b = Math.floor((z + 6000) / 40); for (let i = 0; i < 9; i++) r += ((a >> i) & 1) * 4 ** i + ((b >> i) & 1) * 2 * 4 ** i; return r; };
const order = [...tiles.keys()].map((k) => k.split(',').map(Number)).sort((a, b) => Math.hypot(a[0] + 0.5, a[1] + 0.5) - Math.hypot(b[0] + 0.5, b[1] + 0.5));
const index = [];
for (const [i, j] of order) {
  const t = tiles.get(`${i},${j}`), ox = (i + 0.5) * T, oz = (j + 0.5) * T, rd = (v) => Math.round(v);
  t.b.sort((a, b) => morton(...a.pt) - morton(...b.pt));
  const Q = 5; let px = 0, pz = 0; // 20 cm
  for (const b of t.b) {
    S.kind.u(b.style + b.roof * 4 + (b.rings.length > 1 ? 32 : 0) + (b.base > 0.3 ? 64 : 0)); S.h.u(b.top * 4); if (b.base > 0.3) S.base.u(b.base * 4); if (b.roof) S.rh.u(b.rh * 4); S.col.b.push(b.wall, b.rc);
    if (b.rings.length > 1) S.n.u(b.rings.length);
    b.rings.forEach((r) => { S.n.u(r.length); for (const [x, z] of r) { const a = rd((x - ox) * Q), c = rd((z - oz) * Q); S.x.s(a - px); S.z.s(c - pz); px = a; pz = c; } });
  }
  t.r.sort((a, b) => b.k - a.k || morton(...a.p[0]) - morton(...b.p[0])); px = pz = 0;
  for (const l of t.r) { S.road.b.push(l.k); S.road.u(l.w * 4); S.road.u(l.p.length); for (const [x, z] of l.p) { const a = rd((x - ox) * 4), c = rd((z - oz) * 4); S.rx.s(a - px); S.rz.s(c - pz); px = a; pz = c; } }
  const tr = t.t.map(([x, z, s]) => [rd(x - i * T), rd(z - j * T), s]).sort((a, b) => Math.floor(a[1] / 32) - Math.floor(b[1] / 32) || a[0] - b[0]); px = pz = 0;
  for (const [x, z, s] of tr) { S.tx.s(x - px); S.tz.s(z - pz); S.ts.b.push(s); px = x; pz = z; }
  index.push([i, j, t.b.length, t.r.length, t.t.length]);
}
let px = 0, pz = 0;
for (const a of areas) { S.area.b.push(a.k); S.area.u(a.rings.length); for (const r of a.rings) { S.area.u(r.length); for (const [x, z] of r) { const u = Math.round(x * 2), v = Math.round(z * 2); S.ax.s(u - px); S.az.s(v - pz); px = u; pz = v; } } }
const chunks = Object.entries(S).map(([k, s]) => [k, Uint8Array.from(s.b)]); chunks.push(['mask', mask]);
const head = Buffer.from(JSON.stringify({ version: 1, tile: T, tiles: index, areas: areas.length, streams: chunks.map(([k, b]) => [k, b.length]), attribution: '© OpenStreetMap contributors (ODbL)' }));
const size = Buffer.alloc(4); size.writeUInt32LE(head.length);
const plain = Buffer.concat([size, head, ...chunks.map(([, b]) => b)]), packed = gzipSync(plain, { level: 9 });
await writeFile(new URL('public/data/far.bin', root), packed); // plik jest już spakowany; rozpakowuje go przeglądarka
console.log(`public/data/far.bin: ${(packed.length / 1e6).toFixed(2)} MB (gzip), po rozpakowaniu ${(plain.length / 1e6).toFixed(2)} MB`);
console.log('gzip strumieni [kB]:', chunks.map(([k, b]) => `${k} ${Math.round(gzipSync(b).length / 1000)}`).join(', '));
console.log(`budynki ${out.length} (części ${stat.partsUsed}, pominięte małe ${stat.dropped}, zostawione mapie szczegółowej ${stat.seam}), wierzchołki ${out.reduce((s, b) => s + b.rings.reduce((q, r) => q + r.length, 0), 0)}`);
console.log(`tereny ${areas.length}, odcinki ulic i torów ${lines.length} (punkty ${lines.reduce((s, l) => s + l.p.length, 0)}), drzewa i kępy ${trees.length} (z OSM ${real})`);
if (process.argv.includes('--mosty')) { for (const [k, v] of spans) for (const p of v) console.log(k, p.map((c) => c.map(Math.round).join(',')).join(' ').slice(0, 400)); for (const [n, p] of bridges) for (const r of p) if (Math.abs(signedArea(r[0])) > 3000) console.log('obrys', n, dp([...r[0], r[0][0]], 3).map((c) => c.map(Math.round).join(',')).join(' ').slice(0, 400)); }
