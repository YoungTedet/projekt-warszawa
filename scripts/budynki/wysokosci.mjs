// Wysokości dachów z modelu pokrycia terenu (NMPT) GUGiK → wysokosci-gugik.json. Opis, warunki i wyniki: docs/geoportal-wysokosci.md.
// `node scripts/budynki/wysokosci.mjs pobierz <folder>` ściąga 79 okien NMPT co 2,5 m i teren (NMT) co 8 m, razem ok. 3,9 MB; `… licz <folder>` mierzy bryły. Folder trzymaj poza gitem.
import { readFileSync, readdirSync, writeFileSync, existsSync, mkdirSync, renameSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { AREA } from '../../config/area.js';
import { createProjection, bboxToLocal } from '../../src/geo/projection.js';
import { inPolygon, distToSegment, bounds } from '../../src/geo/polygon.js';
import { normalize } from '../../src/data/normalize.js';
import { znanaWysokosc } from '../../src/data/facades.js';

const [tryb, folder] = process.argv.slice(2), TU = new URL('./', import.meta.url), czytaj = (p) => JSON.parse(readFileSync(new URL(p, TU)));
if (!/^(pobierz|licz)$/.test(tryb) || !folder) { console.log('użycie: node scripts/budynki/wysokosci.mjs pobierz|licz <folder>'); process.exit(1); }
const F = folder.replace(/\/?$/, '/'), WCS = 'https://mapy.geoportal.gov.pl/wss/service/PZGIK/', OKNA = czytaj('okna.json'), NMT = { e0: 636200, n1: 487592, k: 8, w: 171, h: 164 };

if (tryb === 'pobierz') {
  mkdirSync(F, { recursive: true });
  const wez = (plik, url) => { if (existsSync(F + plik)) return; execFileSync('curl', ['-sf', '-m', '200', '-o', F + plik + '.tmp', url]); renameSync(F + plik + '.tmp', F + plik); console.log(plik); };
  const zapytanie = (usluga, warstwa, [a, b, c, d], w, h, format) => `${WCS}${usluga}?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=${warstwa}&CRS=EPSG:2180&BBOX=${a},${b},${c},${d}&WIDTH=${w}&HEIGHT=${h}&FORMAT=${format}`;
  wez('nmt.tif', zapytanie('NMT/GRID1/WCS/DigitalTerrainModelFormatTIFF', 'DTM_PL-KRON86-NH_TIFF', [NMT.e0, NMT.n1 - NMT.h * NMT.k, NMT.e0 + NMT.w * NMT.k, NMT.n1], NMT.w, NMT.h, 'image/tiff'));
  for (const o of OKNA) wez(o.join('_') + '.asc', zapytanie('NMPT/GRID1/WCS/DigitalSurfaceModel', 'DSM_PL-EVRF2007-NH', o, (o[2] - o[0]) / 2.5, (o[3] - o[1]) / 2.5, 'image/x-aaigrid'));
  process.exit(0);
}

// ---------- układy współrzędnych: gra (x na wschód, z na południe) ↔ PL-1992 ----------
const RM = 6378137, KZ = RM * Math.PI / 180, KX = KZ * Math.cos(AREA.origin.lat * Math.PI / 180);
function pl92(la, lo) {
  const f = 1 / 298.257222101, e2 = 2 * f - f * f, k = 0.9993, p = la * Math.PI / 180, l = (lo - 19) * Math.PI / 180, s = Math.sin(p), co = Math.cos(p), N = RM / Math.sqrt(1 - e2 * s * s), t = Math.tan(p) ** 2, ep = e2 / (1 - e2), c = ep * co * co, A = l * co;
  const M = RM * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * p) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * p) - (35 * e2 ** 3 / 3072) * Math.sin(6 * p));
  return [k * N * (A + (1 - t + c) * A ** 3 / 6 + (5 - 18 * t + t * t + 72 * c - 58 * ep) * A ** 5 / 120) + 5e5, k * (M + N * Math.tan(p) * (A * A / 2 + (5 - t + 9 * c + 4 * c * c) * A ** 4 / 24 + (61 - 58 * t + t * t + 600 * c - 330 * ep) * A ** 6 / 720)) - 5.3e6];
}
const naMape = (x, z) => pl92(AREA.origin.lat - z / KZ, AREA.origin.lon + x / KX), O = naMape(0, 0), ex = naMape(100, 0), ez = naMape(0, 100), J = [(ex[0] - O[0]) / 100, (ez[0] - O[0]) / 100, (ex[1] - O[1]) / 100, (ez[1] - O[1]) / 100], W = J[0] * J[3] - J[1] * J[2];
const doGry = (e, n) => { let x = 0, z = 0; for (let i = 0; i < 4; i++) { const [a, b] = naMape(x, z), u = e - a, v = n - b; x += (J[3] * u - J[1] * v) / W; z += (J[0] * v - J[2] * u) / W; } return [x, z]; };

// ---------- teren: TIFF float32 bez kompresji ----------
const tif = readFileSync(F + 'nmt.tif'), le = tif[0] === 73, u16 = (o) => (le ? tif.readUInt16LE(o) : tif.readUInt16BE(o)), u32 = (o) => (le ? tif.readUInt32LE(o) : tif.readUInt32BE(o)), TAG = {};
for (let i = 0, o = u32(4); i < u16(o); i++) { const p = o + 2 + i * 12, typ = u16(p + 2), n = u32(p + 4), r = typ === 3 ? 2 : 4, at = n * r > 4 ? u32(p + 8) : p + 8; if (typ === 3 || typ === 4) TAG[u16(p)] = Array.from({ length: n }, (_, k) => (typ === 3 ? u16(at + k * 2) : u32(at + k * 4))); }
const G = []; TAG[273].forEach((o, i) => { for (let j = 0; j < TAG[279][i]; j += 4) G.push(le ? tif.readFloatLE(o + j) : tif.readFloatBE(o + j)); });
if (G.length !== NMT.w * NMT.h) throw new Error('nmt.tif ma inny rozmiar niż w skrypcie');
const teren = (e, n) => { const c = (e - NMT.e0) / NMT.k - 0.5, w = (NMT.n1 - n) / NMT.k - 0.5, i = Math.max(0, Math.min(NMT.w - 2, Math.floor(c))), j = Math.max(0, Math.min(NMT.h - 2, Math.floor(w))), u = c - i, v = w - j, q = j * NMT.w + i; return (G[q] * (1 - u) + G[q + 1] * u) * (1 - v) + (G[q + NMT.w] * (1 - u) + G[q + NMT.w + 1] * u) * v; };

// ---------- punkty skanu [x, z, wysokość n.p.m., teren] w polach 10 m ----------
const K = 10, POLA = new Map(), P = [];
for (const f of readdirSync(F).filter((n) => /^\d+_\d+_\d+_\d+\.asc$/.test(n))) {
  const [a, b, c, d] = f.slice(0, -4).split('_').map(Number), L = readFileSync(F + f, 'latin1').split('\n'), nc = +L[0].split(/\s+/)[1], nr = +L[1].split(/\s+/)[1], v = L.slice(L.findIndex((l) => /^\s*-?\d/.test(l))).join(' ').trim().split(/\s+/).map(Number);
  if (v.length !== nc * nr) throw new Error(`zły plik ${f}: ${v.length} zamiast ${nc} × ${nr}`);
  for (let j = 0; j < nr; j++) for (let i = 0; i < nc; i++) { const e = a + ((i + 0.5) * (c - a)) / nc, n = d - ((j + 0.5) * (d - b)) / nr, y = v[j * nc + i]; if (y > 50) P.push([...doGry(e, n), y, teren(e, n)]); }
}
for (const p of P) { const k = Math.floor(p[0] / K) + ',' + Math.floor(p[1] / K); if (!POLA.has(k)) POLA.set(k, []); POLA.get(k).push(p); }
const wokol = (bb) => { const o = []; for (let i = Math.floor(bb[0] / K); i <= bb[2] / K; i++) for (let j = Math.floor(bb[1] / K); j <= bb[3] / K; j++) o.push(...(POLA.get(i + ',' + j) ?? [])); return o; };
const doSciany = (x, z, rings) => { let d = 1e9; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) d = Math.min(d, distToSegment(x, z, r[j][0], r[j][1], r[i][0], r[i][1])); return d; };

// ---------- bryły z OSM, jeszcze bez skanu ----------
const surowe = (n) => JSON.parse(readFileSync(new URL(`../../data/raw/${n}.json`, TU))).elements, projection = createProjection(AREA.origin), elements = surowe('osm');
const { city } = normalize(elements, { area: AREA, projection, box: bboxToLocal(AREA.bbox, projection), pois: surowe('shops') });
const TAGI = new Map(elements.filter((e) => e.tags).map((e) => [e.type[0] + e.id, e.tags]));
const B = Object.values(city.tiles).flatMap((t) => t.buildings).filter((b) => !b.k).map((b) => { const rings = b.r.map((r) => r.reduce((o, v, i) => (i % 2 ? o.at(-1).push(v / 100) : o.push([v / 100]), o), [])); return { ...b, rings, bb: bounds(rings[0]), y0: b.y0 / 100, y1: b.y1 / 100 }; });
// Teren w NMT ma układ PL-KRON86, skan PL-EVRF2007: różnicę bierzemy z punktów na otwartej ziemi.
const ziemia = P.filter(([x, z]) => !B.some((b) => x > b.bb[0] - 3 && x < b.bb[2] + 3 && z > b.bb[1] - 3 && z < b.bb[3] + 3)).map((p) => p[2] - p[3]).filter((d) => Math.abs(d) < 0.6).sort((a, b) => a - b), UKLAD = ziemia[ziemia.length >> 1];

const proc = (s, k) => s[Math.min(s.length - 1, Math.floor(s.length * k))];
// Wysokość dachu płaskiego: przy równym dachu mediana, przy uskokach najwyższy poziom zajmujący co najmniej 30% rzutu, przy połaciach punkt bliżej okapu.
export function dach(h) {
  const q = proc(h, 0.75) - proc(h, 0.25); if (q <= 1.2) return proc(h, 0.5);
  for (let i = h.length - 1, j = i; i >= 0; i--) { while (h[i] - h[j] <= 1.6 && j > 0) j--; const n = i - j + (h[i] - h[j] <= 1.6 ? 1 : 0); if (n >= h.length * 0.3) { let best = [n, i]; for (let a = i; a >= 0 && h[a] > h[i] - 1.6; a--) { let c = a; while (c > 0 && h[a] - h[c - 1] <= 1.6) c--; if (a - c + 1 > best[0]) best = [a - c + 1, a]; } return h[best[1] - (best[0] >> 1)]; } }
  return proc(h, q < 4 ? 0.35 : 0.5);
}
// Dach spadzisty: [okap, kalenica] z prostej h = okap + (kalenica − okap) · odległość od ściany / pół szerokości, z odrzuceniem kominów i drzew.
function polac(S, b, y) {
  const d = S.map(([x, z]) => doSciany(x, z, b.rings)), D = Math.max(...d); let p = S.map((s, i) => [d[i] / D, s[2] - y]), a = 0, k = 0;
  for (let n = 0; n < 4; n++) { const m = p.length, sx = p.reduce((s, q) => s + q[0], 0) / m, sy = p.reduce((s, q) => s + q[1], 0) / m; k = p.reduce((s, q) => s + (q[0] - sx) * (q[1] - sy), 0) / (p.reduce((s, q) => s + (q[0] - sx) ** 2, 0) || 1); a = sy - k * sx; const r = p.filter((q) => Math.abs(q[1] - a - k * q[0]) < 1.5); if (r.length < 6 || r.length === m) break; p = r; }
  return k > 0.6 ? [a, a + k] : null;
}

// Poziom gruntu przy bryle. Pod Varso i Widok Towers NMT ma jeszcze wykopy budowy (do 15 m), dlatego przy dużej różnicy liczy się teren 70–130 m dalej.
function grunt(b) {
  const med = (l) => l.sort((p, r) => p - r)[l.length >> 1], t = med(b.rings[0].map(([x, z]) => teren(...naMape(x, z)))), cx = (b.bb[0] + b.bb[2]) / 2, cz = (b.bb[1] + b.bb[3]) / 2;
  const dalej = med([70, 100, 130].flatMap((r) => Array.from({ length: 24 }, (_, i) => teren(...naMape(cx + Math.cos((i * Math.PI) / 12) * r, cz + Math.sin((i * Math.PI) / 12) * r)))));
  return UKLAD + (Math.abs(t - dalej) > 2.5 ? dalej : t);
}

const wys = {}, POMIAR = {}, pomin = czytaj('pomin.json'), grupa = new Map(); for (const b of B) grupa.set(b.g, (grupa.get(b.g) ?? 0) + 1);
for (const b of B) {
  if (b.y1 - b.y0 < 1.5) continue;
  const nad = B.filter((o) => o !== b && o.bb[0] < b.bb[2] && o.bb[2] > b.bb[0] && o.bb[1] < b.bb[3] && o.bb[3] > b.bb[1] && o.y1 > b.y1 + 1), S = wokol(b.bb).filter(([x, z]) => inPolygon(x, z, b.rings)); let s = [], m;
  for (m of [1.5, 1]) { s = S.filter(([x, z]) => doSciany(x, z, b.rings) >= m && !nad.some((o) => x > o.bb[0] - m && x < o.bb[2] + m && z > o.bb[1] - m && z < o.bb[3] + m && (inPolygon(x, z, o.rings) || doSciany(x, z, o.rings) < m))); if (s.length >= 8) break; }
  if (s.length < 8) continue;
  const y = grunt(b), h = s.map((p) => p[2] - y).sort((p, r) => p - r), sp = /^[gh]$/.test(b.rs ?? '') ? polac(s, b, y) : null, w = sp ?? dach(h);
  POMIAR[b.id] = { ile: s.length, jest: sp ? sp[1] : w, q: [0.1, 0.25, 0.5, 0.75, 0.9].map((k) => +proc(h, k).toFixed(1)) };
  const tag = TAGI.get(b.id) ?? {}, H = POMIAR[b.id].jest, caly = S.filter(([x, z]) => !nad.some((o) => inPolygon(x, z, o.rings))).map((p) => p[2] - y).sort((p, r) => p - r), uwaga = (u) => { POMIAR[b.id].uwaga = u; };
  if (H < 2 && b.y1 > 3 || b.y1 > 15 && H < b.y1 * 0.35) { uwaga('w skanie pusto albo dużo niżej'); if (grupa.get(b.g) === 1) pomin[b.g] ??= 'w skanie pusto albo dużo niżej: budynek nowszy niż skan, w budowie albo rozebrany'; continue; }
  if (tag['building:part'] && proc(h, 0.75) - proc(h, 0.25) > 2.5) { uwaga('część o nierównym dachu'); continue; }
  if (tag.height && Math.abs(H - b.y1) > 2 && [0.5, 0.6, 0.7, 0.8, 0.9, 0.95].some((k) => Math.abs(proc(caly, k) - b.y1) <= 2)) { uwaga('attyka lub wyższa część potwierdza tag height'); continue; }
  wys[b.id] = Array.isArray(w) ? w.map((v) => Math.round(v * 100)) : Math.round(w * 100);
}
// ---------- czego nie ruszamy ----------
{ const { MODELS, RESTYLE } = await import('../../src/landmarks/registry.js'); for (const m of MODELS) for (const g of m.osm) pomin[g] = 'własny model'; for (const g of Object.keys(RESTYLE)) pomin[g] ??= 'skórka z wysokościami wpisanymi na sztywno'; }
const wMiescie = new Set(B.map((b) => b.g)), P2 = Object.fromEntries(Object.entries(pomin).filter(([g]) => wMiescie.has(g)).sort());
const linie = (o) => '{\n' + Object.entries(o).sort().map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n') + '\n}';
writeFileSync(new URL('wysokosci-gugik.json', TU), `{"zrodlo":"Główny Urząd Geodezji i Kartografii, NMPT 0,5 m (próbki co 2,5 m), skan z 27.04.2025, dane bezpłatne do dowolnego wykorzystania","jednostka":"cm nad terenem: dach płaski albo [okap, kalenica]",\n"pomin":${linie(P2)},\n"wys":${linie(wys)}}\n`);
writeFileSync(F + 'pomiar.json', JSON.stringify(B.map((b) => ({ id: b.id, g: b.g, n: b.n ?? b.ad?.replace('|', ' ') ?? '', x: Math.round((b.bb[0] + b.bb[2]) / 2), z: Math.round((b.bb[1] + b.bb[3]) / 2), y0: b.y0, y1: b.y1, rs: b.rs, fl: b.fl, wys: wys[b.id], pomin: P2[b.g] ?? (znanaWysokosc(b.g) ? 'wysokość ze zdjęć (KNOWN)' : undefined), ...POMIAR[b.id], t: (({ height, 'building:levels': l, 'building:part': p, building, start_date }) => ({ height, l, p, building, start_date }))(TAGI.get(b.id) ?? {}), rodzic: b.g !== b.id ? (({ height, 'building:levels': l, start_date }) => ({ height, l, start_date }))(TAGI.get(b.g) ?? {}) : undefined }))));
console.log(`punkty ${P.length}, na ziemi ${ziemia.length}, różnica układów ${UKLAD.toFixed(3)} m | bryły ${B.length}, zmierzone ${Object.keys(wys).length}, pominięte grupy ${Object.keys(P2).length}`);
