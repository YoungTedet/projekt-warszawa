// Rabaty: gdzie rosną byliny, krzewy i trawy ozdobne. Jedna reguła dla całego miasta, bez three.js: roślina stoi w widocznej ziemi,
// z odstępem od brzegu rabaty, mebli, pni i ścian, a przy brzegu jest mniejsza, żeby nie wisiała nad chodnikiem. Sprawdza to test:geometry.
// Liczone na końcu applyLandmarks, bo dopiero po settle() wiadomo, gdzie stoją ławki. Rysuje world/flowers.js.
import { unpack } from './load.js';
import { PROP, readProps, propSolid, fenceSolids } from './props.js';
import { yardSolids } from './podworka.js';
import { fountainSolids } from './fountains.js';
import { boxGrid } from '../geo/grid.js';
import { bounds, distToSegment, inPolygon } from '../geo/polygon.js';
import { MEBLE, onPlac } from '../landmarks/plac-meble.js';
import { rabataOgrodu } from '../landmarks/zlota.js';
import { rabataGrzybowska, DONICE } from '../landmarks/plac-grzybowski.js';
import { TRIBUNE, TRYB } from '../landmarks/muzeum-sztuki.js';
import { PAVING, SLABS } from '../landmarks/decor/plac-centralny-dane.js';

export const HALF = [0.4, 0.625, 0.425, 0.36]; // pół szerokości karty przy skali 1: byliny, krzewy, trawy; wysokie trawy liczone u nasady, bo źdźbła mają się przewieszać nad brzegiem
export const PLANTS = [[], [], [], []]; // szóstki: x, z, paleta, los, skala, wysokość podłoża
export const FREE = 0.001; // wysokość roślin poza mapą trawników (plac Defilad): nie sprawdzaj ich w tej mapie
const STEP = [0.46, 0.72, 0.52, 0.56], LEAST = 0.42, OVER = 0.04; // odstęp siatki, najmniejsza skala, dopuszczalne wystawanie liści za brzeg
const GAP = { seat: 0.35, thing: 0.22, trunk: 0.05, wall: 0.05 }; // wolne miejsce między liśćmi a przedmiotem

// Krzewy i rabaty znane z OSM (© OpenStreetMap contributors): środek obrysu i rodzaj. Pozostałe są wymyślone.
const KNOWN = [[1, '70,209 99,198 65,93 28,106 262,91 65,376 -25,486 -517,-280 -516,-273 -519,-287 -537,-353 -535,-346 -533,-339 -524,-306 -526,-313 -528,-320'], [2, '123,-201 167,-208 121,-191 164,-134 181,-137 170,-122 173,-129'], [0, '173,-137 184,-128 180,-125 167,-125 228,-86 410,-175 425,-138 416,-160 289,557']].flatMap(([k, s]) => s.split(' ').map((p) => [k, ...p.split(',').map(Number)]));
// Pasy wysokich traw ze spacerów (docs/referencje-filmy.md): środek obrysu trawnika i mieszanka. Gatunki (paleta): 0 zielona przewieszająca się, 1 z różowobrązowymi wiechami, 2 słomkowa, 3 niska srebrna.
const TRAWY = [['zielona', '178,-301 192,-255 199,-237 206,-242'], ['wiechy', '249,-104 257,-100 253,-93 243,-119 248,-121'], ['zielona', '270,-60 278,-38'], ['slomkowa', '119,263 240,288 230,259']].flatMap(([m, s]) => s.split(' ').map((p) => [m, ...p.split(',').map(Number)]));
// Udział gatunków w mieszance; plamy jednego gatunku mają ok. 2 m, jak w sadzonych rabatach.
const MIX = { zielona: [[0, 0.74], [3, 0.94], [2, 1]], wiechy: [[1, 0.46], [3, 0.72], [0, 1]], slomkowa: [[2, 0.72], [0, 0.88], [3, 1]],
  // Ogród na Złotej: [gatunek albo paleta, udział narastająco, rodzaj]; rodzaj 0 to byliny, bez rodzaju wysokie trawy.
  laka: [[2, 0.30, 0], [3, 0.52], [0, 0.66, 0], [0, 0.80], [1, 0.90], [1, 1, 0]], niska: [[3, 0.40], [2, 0.72, 0], [0, 0.88], [3, 1, 0]],
  staw: [[2, 0.24], [1, 0.40], [0, 0.58], [1, 0.70, 0], [3, 0.80, 0], [3, 0.88], [2, 1, 1]] }; // plac Grzybowski: słomkowe i zielone trawy, rdest, rudbekie, krzewy
const area = (r) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const hash = (x, z) => { const s = Math.sin(x * 91.7 + z * 47.3) * 43758.5453; return s - Math.floor(s); };

// Czy ten trawnik zamieniamy na rabatę i jaką: null albo { kind, pal }.
export function bedOf(rings) {
  const r = rings[0], A = Math.abs(area(r)), h = hash(Math.round(r[0][0]), Math.round(r[0][1]));
  const mx = r.reduce((s, p) => s + p[0], 0) / r.length, mz = r.reduce((s, p) => s + p[1], 0) / r.length, osm = KNOWN.find((q) => Math.hypot(q[1] - mx, q[2] - mz) < 3 && A < 700);
  const wys = TRAWY.find((q) => Math.hypot(q[1] - mx, q[2] - mz) < 1.5 && A < 700); if (wys) return { kind: 3, pal: 0, mix: MIX[wys[0]] };
  const og = rabataOgrodu(mx, mz, A); if (og) return og === 'krzewy' ? { kind: 1, pal: Math.floor(h * 4) } : { kind: 3, pal: 0, mix: MIX[og] };
  const gr = rabataGrzybowska(mx, mz, A); if (gr) return gr === 'krzewy' ? { kind: 1, pal: 0 } : { kind: 3, pal: 0, mix: MIX[gr] };
  const v = mx * 0.3256 + mz * 0.9455, u = mx * 0.9455 - mz * 0.3256, park = v > -285 && v < -150 && u > -370 && u < 230; // w parku tylko rabaty z OSM
  if (!osm && (park || A < 9 || A > 190 || h > 0.42)) return null;
  return { kind: osm ? osm[0] : h < 0.17 ? 0 : h < 0.36 ? 1 : 2, pal: Math.floor(hash(r[0][1], r[0][0]) * 4) };
}

// Wolne miejsce wokół punktu. edge: do brzegu widocznej ziemi (ujemne = poza rabatą), thing: do najbliższego przedmiotu, z odjętym GAP.
export function roomFinder(city) {
  const tiles = Object.values(city.tiles), beds = [], hard = [], things = [], strips = [], tenth = (f) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 10, f[i + 1] / 10]); return o; };
  const poly = (list, rings, gap = 0, what = '') => list.push({ rings, gap, what, bb: bounds(rings[0]) }), disc = (x, z, r, gap, what) => things.push({ x, z, r, gap, what, bb: [x - r, z - r, x + r, z + r] });
  const every = (l, n, r, what) => { for (let i = 0; i < (l?.length ?? 0); i += n) disc(l[i] / 100, l[i + 1] / 100, r, GAP.thing, what); };
  for (const p of PAVING) poly(hard, p.map(tenth)); for (const r of SLABS) poly(hard, [tenth(r)]);
  for (const t of tiles) {
    for (const a of t.areas) { const r = a.r.map(unpack); if (a.k !== 'grass') { if (a.k !== 'parking') poly(hard, r); continue; } const b = bedOf(r); if (b) beds.push({ ...b, rings: r, bb: bounds(r[0]) }); }
    for (const [l, m] of [[t.paths, 0], [t.roads, 0.12]]) for (const q of l) if (!q.up) { const p = unpack(q.p), h = (q.s === 'g' ? q.w / 2 : q.w) / 200 + m; for (let i = 1; i < p.length; i++) strips.push({ s: [...p[i - 1], ...p[i]], h, bb: [Math.min(p[i - 1][0], p[i][0]) - h, Math.min(p[i - 1][1], p[i][1]) - h, Math.max(p[i - 1][0], p[i][0]) + h, Math.max(p[i - 1][1], p[i][1]) + h] }); }
    for (const p of readProps(t.props)) { const seat = p.type === PROP.BENCH || p.type === PROP.LEDGE || p.type === PROP.CAFE; if (p.type === PROP.SHELTER) disc(p.x, p.z, 1.6, GAP.thing, 'wiata'); else poly(things, propSolid(p).rings, seat ? GAP.seat : GAP.thing, seat ? 'ławka' : 'mebel'); }
    every(t.lamps, 3, 0.12, 'latarnia'); every(t.parkLamps, 3, 0.09, 'latarnia'); every(t.signs, 4, 0.05, 'znak'); every(t.plates, 6, 0.06, 'tablica'); every(t.poles, 4, 0.14, 'słup');
    for (let i = 0; i < t.trees.length; i += 2) disc(t.trees[i] / 100, t.trees[i + 1] / 100, 0.22, GAP.trunk, 'drzewo');
    for (const f of t.fences ?? []) for (const s of fenceSolids(f)) poly(things, s.rings, GAP.wall, 'płot');
    for (const b of t.buildings) if (b.y0 < 100 && !b.k) poly(things, b.r.map(unpack), GAP.wall, 'ściana');
  }
  for (const s of [...(city.solids ?? []), ...yardSolids(city), ...fountainSolids(city)]) if (s.y0 < 1 && s.y1 > 0.05 && !s.canopy) poly(things, s.rings, /fotel|leżak|ława|siedzisko/.test(s.id) ? GAP.seat : GAP.thing, s.id);
  const plac = MEBLE.beds.map((rings) => ({ rings, bb: bounds(rings[0]), plac: true })), M = 1.25; // dalej niż M nic już nie zmniejsza rośliny
  // Odcinki obrysów w siatce 2 m, a całe wielokąty tylko do pytania „czy w środku”.
  const cells = new Map(), key = (i, j) => i * 100003 + j, segment = (ax, az, bx, bz, o) => { const s = { ax, az, bx, bz, o }; for (let i = Math.floor((Math.min(ax, bx) - M) / 2); i <= Math.floor((Math.max(ax, bx) + M) / 2); i++) for (let j = Math.floor((Math.min(az, bz) - M) / 2); j <= Math.floor((Math.max(az, bz) + M) / 2); j++) {
    if (distToSegment(i * 2 + 1, j * 2 + 1, ax, az, bx, bz) > M + 1.42) continue; const k = key(i, j); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(s); } };
  const outline = (o) => { for (const r of o.rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) segment(r[j][0], r[j][1], r[i][0], r[i][1], o); };
  for (const o of beds) o.k = 0; for (const o of plac) o.k = 0; for (const o of hard) o.k = 1; for (const o of things) o.k = 3; for (const o of [...beds, ...plac, ...hard, ...things]) if (o.rings) outline(o); else segment(o.x, o.z, o.x, o.z, o); for (const { s, h } of strips) segment(...s, { k: 2, h });
  const grid = (l) => boxGrid(l, (q) => q.bb, 0, 12), solid = things.filter((t) => t.rings), G = { beds: grid([...beds, ...plac]), hard: grid(hard), things: grid(solid) }, holds = (q, x, z) => x > q.bb[0] && x < q.bb[2] && z > q.bb[1] && z < q.bb[3] && inPolygon(x, z, q.rings);
  const at = (x, z) => {
    let bed = null, plain = M, cut = M, thing = M, what = ''; const list = cells.get(key(Math.floor(x / 2), Math.floor(z / 2))) ?? [];
    for (const b of G.beds.at(x, z)) if (holds(b, x, z)) { bed = b; if (b.plac) break; }
    if (!bed) return { edge: -1, thing, what };
    if (!bed.plac) for (const h of G.hard.at(x, z)) if (holds(h, x, z)) return { edge: -1, thing, what };
    for (const t of G.things.at(x, z)) if (holds(t, x, z)) return { edge: plain, thing: -1, what: t.what };
    for (const s of list) {
      const o = s.o; if (o.k === 0 ? o !== bed : o.k < 3 && bed.plac) continue; // rabaty placu Defilad leżą nad posadzką i ścieżkami
      const d = distToSegment(x, z, s.ax, s.az, s.bx, s.bz);
      if (o.k === 0) plain = Math.min(plain, d); else if (o.k === 1) cut = Math.min(cut, d); else if (o.k === 2) cut = Math.min(cut, d - o.h); else { const e = d - (o.r ?? 0) - o.gap; if (e < thing) { thing = e; what = o.what; } }
    }
    return { edge: Math.min(plain, cut), thing, what };
  };
  return { at, beds, plac };
}

export function plantCity(city) {
  for (const l of PLANTS) l.length = 0;
  const { at, beds, plac } = roomFinder(city);
  const add = (kind, x, z, pal, q, want, y) => { const r = at(x, z), s = Math.min(want, (Math.min(r.edge, r.thing) + OVER) / HALF[kind]); if (r.edge > 0.12 && r.thing > 0 && s >= LEAST) PLANTS[kind].push(x, z, pal, q, s, y); };
  for (const { rings, bb, kind, pal, mix } of beds) { const d = STEP[kind]; for (let z = bb[1]; z < bb[3]; z += d) for (let x = bb[0]; x < bb[2]; x += d) {
    const q = hash(x, z), px = x + q * d, pz = z + hash(z, x) * d; if (!inPolygon(px, pz, rings)) continue;
    if (mix) { const w = (Math.sin(px * 1.9 + Math.sin(pz * 1.3) * 1.7) + Math.sin(pz * 2.3 + px * 0.7) + 2) / 4, t = Math.min(0.999, Math.max(0, w * 0.75 + hash(z, x + 3) * 0.25)), g = mix.find((m) => ((t * 1.6 + hash(Math.round(px / 2.1), Math.round(pz / 2.1))) % 1) < m[1]); add(g[2] ?? 3, px, pz, g[0], q, 0.80 + 0.42 * ((q * 7.3) % 1), 0); continue; }
    add(kind === 2 && q > 0.86 ? 0 : kind, px, pz, pal, q, 0.72 + 0.56 * ((q * 7.3) % 1), 0);
  } }
  // Górny plac: niskie zielone kępy i trawy rozstawione luźno na żwirze, kwitnie co dziesiąta (zdjęcia z 2026 r.).
  for (const { rings, bb } of plac) for (let z = bb[1]; z < bb[3]; z += 0.5) for (let x = bb[0]; x < bb[2]; x += 0.5) {
    const q = hash(x, z), px = x + q * 0.5, pz = z + hash(z, x) * 0.5, patch = Math.sin(px * 0.9 + Math.sin(pz * 0.7) * 2) + Math.sin(pz * 1.1 + px * 0.3); if (patch < -0.9 || hash(px, z) < 0.35 || !inPolygon(px, pz, rings)) continue;
    const los = hash(pz, px), rodzaj = los < 0.1 ? 0 : los < 0.62 ? 1 : 2; add(rodzaj, px, pz, Math.floor(hash(Math.round(px / 2.4), Math.round(pz / 2.4)) * 4), q, (rodzaj === 1 ? 0.45 : 0.62) + 0.3 * ((q * 7.3) % 1), FREE);
  }
  if (city.staw) for (const o of DONICE.lista) for (let i = 0; i < 9; i++) { const [x, z] = o.w(((i % 3) - 1) * 0.3, (Math.floor(i / 3) - 1) * 0.3), q = hash(x, z); PLANTS[1].push(x, z, 0, q, 0.7 + 0.3 * q, 0.82 + (i === 4 ? 0.75 : 0.35 * q)); } // krzewy w donicach na placu Grzybowskim
  // Trybuna honorowa: donice i pnącza na ścianie od Marszałkowskiej, w osiach trybuny.
  if (!city.tiles[`${Math.floor(TRIBUNE.x / city.tileSize)},${Math.floor(TRIBUNE.z / city.tileSize)}`]) return;
  for (const [a, b, c, d, y] of TRYB.beds) for (let u = a + 0.62; u < b - 0.5; u += 0.46) for (let v = Math.min(c + 0.55, (c + d) / 2); v < d - 0.38; v += 0.46) { const q = hash(u, v), [x, z] = onPlac(u + (q - 0.5) * 0.12, v + (hash(v, u) - 0.5) * 0.12); const los = hash(v, u + 5); if (los < 0.3) continue; const k = los < 0.4 ? 0 : los < 0.78 ? 1 : 2; PLANTS[k].push(x, z, Math.floor(hash(Math.round(u / 2), y) * 4), q, (k === 1 ? 0.32 : 0.5) + 0.22 * ((q * 7.3) % 1), y + 0.02); }
  for (const [u, v, y, s] of TRYB.krzewy) { const [x, z] = onPlac(u, v); PLANTS[1].push(x, z, 1, hash(u, v), s, y + 0.02); }
  for (let v = -3.8; v < 5.4; v += 0.42) { const q = hash(v, 11); if (v > -3.5 && v < 1.2 ? q > 0.12 : q > 0.75) continue; const n = 1 + Math.floor(q * 9); for (let k = 0; k < n; k++) { const [x, z] = onPlac(-13.32, v + (hash(v, k) - 0.5) * 0.2); PLANTS[1].push(x, z, 2, hash(k + 1, v), 0.42 - 0.024 * k, Math.max(FREE, k * 0.19 - 0.05)); } } // pnącza na północnym murze
  for (let u = -9; u < 4.8; u += 0.36) { // pędy różnej wysokości, u góry drobniejsze i odchylone
    const q = hash(u, 3), n = q < 0.3 ? 0 : 1 + Math.floor(9 * Math.max(0, Math.sin(u * 0.8 + 1) * 0.6 + q - 0.45)); let w = u;
    for (let k = 0; k < n; k++) { w += (hash(u, k) - 0.5) * 0.26; const [x, z] = onPlac(w, -4.84); PLANTS[1].push(x, z, 2, hash(k + 1, u), 0.46 - 0.024 * k + 0.12 * hash(w, k), Math.max(FREE, k * 0.19 - 0.05)); }
  }
}

// Rośliny, które łamią regułę, w podanych listach (domyślnie w mieście): [{ why, kind, x, z }].
export function strayPlants(city, lists = PLANTS) {
  const { at } = roomFinder(city), out = [];
  lists.forEach((l, kind) => { for (let i = 0; i < l.length; i += 6) { const [x, z, , , s, y] = l.slice(i, i + 6); if (y < 0 || y > FREE || (kind === 1 && y === FREE)) continue; // donice Patelni i trybuny, pnącza
    const r = at(x, z), why = r.edge < 0 ? 'poza rabatą' : r.edge + OVER + 0.02 < HALF[kind] * s ? 'wystaje za brzeg rabaty' : r.thing + OVER + 0.02 < HALF[kind] * s ? `za blisko: ${r.what}` : null; if (why) out.push({ why, kind, x: +x.toFixed(1), z: +z.toFixed(1) }); } });
  return out;
}
