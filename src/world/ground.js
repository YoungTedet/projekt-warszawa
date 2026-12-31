import { naMarszalkowskiej, SZER } from '../data/sciezka.js';
import { buildZebra } from './zebra-sciezki.js';
import * as THREE from 'three';
import earcut from 'earcut';
import { MeshBuilder, ribbon, plate, polygon } from './geometry.js';
import { surfaceMaterial } from './surface.js';
import { unpack } from '../data/load.js';
import { distToSegment, inPolygon } from '../geo/polygon.js';
import { simplify } from '../data/kerbs.js';
import { buildTufts, GRASS_COLOR, markGround } from './grass.js';
import { buildBeds, plantBeds } from './flowers.js';
import { wysokaTrawa } from './wysoka-trawa.js';
import { dashes, drawMarkings } from './markings.js';
import { zamek, teren } from '../obszar.js';
import { ziemia, wzniesienie } from './na-terenie.js';
import { wPortalu } from '../geo/wzgorze.js';

// Cała nawierzchnia leży na y = 0 i nie zapisuje głębi. O tym, co jest na wierzchu,
// decyduje wyłącznie kolejność rysowania, więc warstwy nie mogą migotać.
const LAYERS = ['parking', 'grass', 'bed', 'path', 'plaza', 'minorCurb', 'curb', 'minor', 'road', 'gutter', 'cycle', 'water', 'trackBed', 'rail', 'marks', 'zebra', 'iron'];
const C = Object.fromEntries(Object.entries({
  alley: '#767573', trail: '#8d7a5c', ground: '#94918c', grass: GRASS_COLOR, bed: '#4a3c2e', pitch: '#a08a6a', plaza: '#94908a', parking: '#6d6d6d', curb: '#b3afa8', kerbFlush: '#9d998f', gutter: '#8b867d',
  road: '#5a5b5b', cycle: '#83817e', cycleRed: '#98443a', water: '#4f7f95', trackBed: '#8b867a', sedum: '#6f7f45', platform: '#a19d96', rail: '#3d3e42', mark: '#e2e1da',
}).map(([k, v]) => [k, new THREE.Color(v)]));
const AREA = { grass: ['grass', C.grass], pitch: ['grass', C.pitch], plaza: ['plaza', C.plaza], parking: ['parking', C.parking], water: ['water', C.water] };

const KIND = { parking: 'asphalt', grass: 'grass', bed: 'soil', plaza: 'sett', path: 'walk', minorCurb: 'stone', minor: 'asphalt', curb: 'stone', gutter: 'gutter', road: 'asphalt', cycle: 'asphalt', water: 'water', trackBed: 'track', rail: 'rail', marks: 'paint', zebra: 'paint', iron: 'iron' };
const MATERIAL = Object.fromEntries([...new Set(Object.values(KIND))].map((k) => [k, surfaceMaterial(k)]));
const contactMaterial = new THREE.MeshBasicMaterial({ color: '#000', vertexColors: true, transparent: true, depthWrite: false });

const KERB = surfaceMaterial('kerb', { depthWrite: true }); // jedyna nawierzchnia z wysokością, więc zapisuje głębię
const BEHIND = [C.ground, C.ground, C.plaza, C.grass, C.cycle]; // kolejność jak w GROUND (streetscape.js)
const COVER_SIZE = [[0.5, 0.34], [1.5, 1.5], [1.2, 0.6], [0.22, 0.22], null, [0.95, 0.62], [0.30, 2.6]]; // jak COVER w streetscape.js; 4 to pas dotykowy; właz ma wokół łatę asfaltu
const COORDS = new Set(['path', 'minor', 'road', 'cycle', 'gutter', 'iron', 'trackBed', 'rail', 'marks', 'zebra']); // warstwy ze współrzędnymi wzdłuż i w poprzek ulicy (atrybut aRoad)

let plants = null;
export function buildGround(tile) {
  const L = Object.fromEntries(LAYERS.map((k) => [k, new MeshBuilder(COORDS.has(k))]));
  const lawns = [], cover = [], lines = [];
  edging(L.path, tile.edging ?? []);
  for (const a of tile.areas) { const [k, c] = a.plyty ? ['path', C.ground] : AREA[a.k], r = a.r.map(unpack); polygon(L[k], earcut, r, 0, c); if (a.k === 'grass') lawns.push(r); else if (k !== 'parking') cover.push(r); }
  const beds = plantBeds(lawns);
  for (const r of beds) polygon(L.bed, earcut, r, 0, C.bed);
  for (const p of tile.paths) lines.push([unpack(p.p), p.w / 100]);
  for (const p of tile.paths) {
    const pts = unpack(p.p), w = p.w / 100;
    if (p.k === 'c') cycleway(L, pts, w, p);
    else if (p.s === 'a') { ribbon(L.minorCurb, pts, w + 0.16, C.curb); roadRibbon(L.minor, pts, w, C.alley, w); }
    else if (p.s === 'k') ribbon(L.plaza, pts, w, C.plaza); else if (p.s === 'g') ribbon(L.bed, pts, w * 0.5, C.trail);
    else walkway(L.path, pts, w, p.e);
  }
  const lots = tile.areas.filter((a) => a.k === 'parking').map((a) => a.r.map(unpack));
  for (const f of tile.fillers ?? []) polygon(L.road, earcut, [unpack(f)], 0, C.road, [0, 0, -1, 0]); // kliny przy zmianie liczby pasów i szczeliny między zatoką a jezdnią; pod wstęgami dróg
  for (const r of tile.roads) {
    if (r.up) continue; // jezdnia na wiadukcie
    const pts = unpack(r.p), w = r.w / 100, m = pts[pts.length >> 1], n = pts[(pts.length >> 1) - 1];
    if (!lots.some((q) => inPolygon((m[0] + n[0]) / 2, (m[1] + n[1]) / 2, q))) { const k = L[r.m ? 'minorCurb' : 'curb']; ribbon(k, pts, w + 0.24, C.kerbFlush, false); pts.forEach((q, i) => { if (!(i === 0 && r.f & 1) && !(i === pts.length - 1 && r.f & 2)) ribbon(k, [q], w + 0.24, C.kerbFlush); }); } // wtopiony opornik, pod asfaltem obu ulic, żeby nie przecinał wlotów; właściwy krawężnik buduje buildKerbs
    roadRibbon(L[r.m ? 'minor' : 'road'], pts, w, C.road, w / Math.max(1, r.l || (r.o || r.m ? 1 : 2)), r.f, r.wr);
    lines.push([pts, w + 0.5]);
  }
  for (const r of tile.rails) {
    const pts = unpack(r);
    roadRibbon(L.trackBed, pts, 2.7, C.trackBed, 1); lines.push([pts, 2.7]);
    for (const s of [-0.7175, 0.7175]) roadRibbon(L.rail, offset(pts, s), 0.15, C.rail, Math.sign(s));
  }
  for (const g of tile.sedum ?? []) { const p = unpack(g.p); roadRibbon(L.trackBed, p, g.w / 100, C.sedum, 2, 3); }
  const axis = laneFinder(tile.roads); drawMarkings(L.marks, tile, C.mark, (x, z, a, len) => across(L.marks, x, z, a, len, 0.5, axis));
  // Linie miejsc postojowych na placach parkingowych: po obu stronach stanowiska, wspólne dla sąsiadów.
  const drawn = new Set();
  if (lots.length) for (const cars of [tile.cars ?? [], tile.bays ?? []]) for (let i = 0; i < cars.length; i += 3) { // bays: puste stanowiska
    const x = cars[i] / 100, z = cars[i + 1] / 100, a = cars[i + 2] / 1000, c = Math.cos(a), s = Math.sin(a); if (!lots.some((r) => inPolygon(x, z, r))) continue;
    for (const k of [-1.3, 1.3]) { const X = x - s * k, Z = z + c * k, id = `${Math.round(X / 0.7)},${Math.round(Z / 0.7)}`; if (drawn.has(id)) continue; drawn.add(id); plate(L.marks, X, Z, a, 5, 0.1, C.mark); }
  }
  for (let i = 0; i < tile.zebra.length; i += 3) across(L.zebra, tile.zebra[i] / 100, tile.zebra[i + 1] / 100, tile.zebra[i + 2] / 1000, 0.5, 4, axis);
  const flat = (k, x, z, a, len, wid, type, col, more = 0) => { // prostokąt z własnym układem współrzędnych
    const c = Math.cos(a), s = Math.sin(a), v = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const u = (i * len) / 2, t = (j * wid) / 2; return L[k].vert(x + u * c - t * s, 0, z + u * s + t * c, 0, 1, 0, col, u, t, type, more); }); L[k].tri(v[0], v[2], v[1]); L[k].tri(v[0], v[3], v[2]);
  };
  const cov = tile.covers ?? [], tact = tile.tact ?? [], fills = tile.fills ?? [];
  const painted = (x, z) => [[tile.zebra, 3, 3.2], [tile.arrows ?? [], 4, 3.2], [tile.stops ?? [], 4, 2.6], [tile.gole ?? [], 2, 0.3]].some(([l, n, d]) => { for (let i = 0; i < l.length; i += n) if (Math.hypot(l[i] / 100 - x, l[i + 1] / 100 - z) < d) return true; return false; });
  for (let i = 0; i < cov.length; i += 4) flat('iron', cov[i + 1] / 100, cov[i + 2] / 100, cov[i + 3] / 1000, ...COVER_SIZE[cov[i]], cov[i], C.curb, painted(cov[i + 1] / 100, cov[i + 2] / 100) ? 0 : 1);
  for (let i = 0; i < tact.length; i += 4) flat('iron', tact[i] / 100, tact[i + 1] / 100, tact[i + 2] / 1000, tact[i + 3] / 100, 0.8, 4, C.curb, naMarszalkowskiej(tact[i] / 100, tact[i + 1] / 100) ? 1 : 0);
  const guide = tile.guide ?? []; for (let i = 0; i < guide.length; i += 4) flat('iron', guide[i] / 100, guide[i + 1] / 100, guide[i + 2] / 1000, guide[i + 3] / 100, SZER, 9, C.curb); const zeb = buildZebra(guide);
  for (let i = 0; i < fills.length; i += 6) corner(L.road, fills.slice(i, i + 6).map((v) => v / 100));
  const kerbs = buildKerbs(tile.kerbs ?? [], L.gutter, tile.slabs);
  for (const b of tile.buildings) if (b.y0 < 200) cover.push(b.r.map(unpack));
  markGround({ grass: lawns, cover, lines, beds });
  const out = plants ? [] : [...(plants = [...buildTufts(), ...buildBeds(), ...wysokaTrawa()])]; // kępki i rośliny wokół gracza, jeden zestaw na świat
  LAYERS.forEach((k, i) => {
    const g = L[k].build();
    if (!g) return;
    if (g.attributes.aWall) { g.setAttribute('aRoad', g.attributes.aWall); g.deleteAttribute('aWall'); }
    const m = new THREE.Mesh(g, MATERIAL[KIND[k]]);
    m.renderOrder = -50 + i; m.receiveShadow = true;
    out.push(m);
  });
  if (kerbs) out.push(kerbs);
  const shade = contactShadow(tile);
  if (shade) out.push(shade);
  if (zeb) out.push(zeb);
  return out;
}

// Obrys bez pilastrów i wnęk płytszych niż pół metra: odsunięte o 2,6 m krzyżowałyby się i zostawiały ciemne gwiazdy na chodniku.
const bezUskokow = (r) => { const s = simplify([...r, r[0]], 0.5).slice(0, -1); return s.length > 2 ? s : r; };
// Miękkie przyciemnienie ziemi przy ścianach (tanie zastępstwo ambient occlusion).
function contactShadow(tile) {
  const p = [], c = [], idx = [], W = 2.6;
  for (const b of tile.buildings) {
    if (b.k || b.y0 > 50 || b.y1 < 150) continue;
    for (const f of b.r) {
      const full = unpack(f), r = full.length > 6 ? bezUskokow(full) : full, n = r.length, w = r === full || n === full.length ? 0 : 0.5 / W, dark = 0.42 * (1 + w); // uproszczony obrys zaczyna cień pół metra w głąb bryły, żeby we wnękach nie było jasnego paska
      const N = r.map((a, i) => { const q = r[(i + 1) % n], L = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1; return [(q[1] - a[1]) / L, -(q[0] - a[0]) / L]; });
      const first = p.length / 3;
      r.forEach((a, i) => {
        const m = N[(i + n - 1) % n], q = N[i], k = W * Math.min(1.6, 1 / Math.max(0.2, 1 + m[0] * q[0] + m[1] * q[1]));
        p.push(a[0] - (m[0] + q[0]) * k * w, 0, a[1] - (m[1] + q[1]) * k * w, a[0] + (m[0] + q[0]) * k, 0, a[1] + (m[1] + q[1]) * k); c.push(0, 0, 0, dark, 0, 0, 0, 0);
      });
      for (let i = 0; i < n; i++) { const a = first + 2 * i, d = first + 2 * ((i + 1) % n); idx.push(a, d, a + 1, d, d + 1, a + 1, a, a + 1, d, d, a + 1, d + 1); }
    }
  }
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(idx); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, contactMaterial); m.renderOrder = 1;
  return m;
}

// Wstęga ze współrzędnymi ulicy: metry wzdłuż, w poprzek, pół szerokości, szerokość pasa (0: sama faktura).
// `flat`: 1 płaski początek, 2 płaski koniec (dalej jest klin albo następna nawierzchnia). `wear`: czwórki [od, do, siła na początku, na końcu],
// czyli zużycie przed światłami; siedzi w niebieskiej składowej koloru (b/r > 1), żeby nie mnożyć atrybutów.
function roadRibbon(mb, pts, width, col, lane, flat = 0, wear) {
  const h = width / 2, half = lane > 0 ? h : -1, worn = new THREE.Color(), cuts = [];
  if (wear) for (let i = 0; i < wear.length; i += 4) cuts.push(wear[i] / 100, wear[i + 1] / 100);
  const force = (s) => { let w = 0; for (let i = 0; wear && i < wear.length; i += 4) { const a = wear[i] / 100, b = wear[i + 1] / 100; if (s >= a - 0.01 && s <= b + 0.01 && b > a) w = Math.max(w, (wear[i + 2] + ((wear[i + 3] - wear[i + 2]) * (s - a)) / (b - a)) / 100); } return w; };
  const s0 = Math.abs((pts[0][0] * 7.31 + pts[0][1] * 3.77) % 600); let run = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az); if (L < 1e-3) continue;
    const ux = (bx - ax) / L, uz = (bz - az) / L, at = (u, t) => { const w = wear ? force(run + Math.max(0, Math.min(L, u))) : 0; return mb.vert(ax + ux * u - uz * t, 0, az + uz * u + ux * t, 0, 1, 0, w ? worn.setRGB(col.r, col.g, col.r * (1 + w)) : col, s0 + run + u, t, half, lane); };
    const stops = [0, ...cuts.map((c) => c - run).filter((c) => c > 0.05 && c < L - 0.05).sort((p, q) => p - q), L];
    for (let k = 1; k < stops.length; k++) { const a = at(stops[k - 1], h), b = at(stops[k - 1], -h), c = at(stops[k], -h), d = at(stops[k], h); mb.tri(a, c, b); mb.tri(a, d, c); }
    const seg = width > 5 ? 14 : 8; // okrągłe złącza na obu końcach odcinka, w tym samym układzie
    for (const [u, turn, skip] of [[0, Math.PI / 2, i === 1 && flat & 1], [L, -Math.PI / 2, i === pts.length - 1 && flat & 2]]) { if (skip) continue; const o = at(u, 0), first = mb.count; for (let k = 0; k <= seg / 2; k++) { const t = turn + (k / (seg / 2)) * Math.PI; at(u + Math.cos(t) * h, Math.sin(t) * h); } for (let k = 0; k < seg / 2; k++) mb.tri(o, first + k + 1, first + k); }
    run += L;
  }
}
// Chodnik: faktura tła (kod 0), więc łączy się z nim bez szwu; `runs` to odcinki przez trawnik, gdzie dostaje płyty (1); obrzeże daje edging.
function walkway(mb, pts, w, runs = []) {
  const strip = (p, width, col, code, ends) => { let s = 0; for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], [bx, bz] = p[i], L = Math.hypot(bx - ax, bz - az); if (L < 1e-3) continue; const ux = (bx - ax) / L, uz = (bz - az) / L, at = (u, t) => mb.vert(ax + ux * u - uz * t, 0, az + uz * u + ux * t, 0, 1, 0, col, s + u, 1, 0, code), h = width / 2, a = at(0, h), b = at(0, -h), c = at(L, -h), d = at(L, h); mb.tri(a, c, b); mb.tri(a, d, c); s += L;
    for (const [u, turn, end] of [[0, Math.PI / 2, i === 1], [L, -Math.PI / 2, i === p.length - 1]]) { if (end && !ends) continue; const o = at(u, 0), first = mb.count; for (let k = 0; k <= 5; k++) { const t = turn + (k / 5) * Math.PI; at(u + Math.cos(t) * h, Math.sin(t) * h); } for (let k = 0; k < 5; k++) mb.tri(o, first + k + 1, first + k); } } };
  strip(pts, w, C.ground, 0, true);
  for (let i = 0; i < runs.length; i += 2) { const p = part(pts, runs[i] / 100, runs[i + 1] / 100); strip(p, w, C.ground, 1, false); }
}
// Kawałek łamanej między odległościami a i b od początku.
export function part(pts, a, b) {
  const out = []; let s = 0;
  for (let i = 1; i < pts.length; i++) { const P = pts[i - 1], Q = pts[i], L = Math.hypot(Q[0] - P[0], Q[1] - P[1]); if (L < 1e-6) continue; const at = (t) => [P[0] + ((Q[0] - P[0]) * t) / L, P[1] + ((Q[1] - P[1]) * t) / L]; if (s + L > a && s < b) { if (!out.length) out.push(at(Math.max(0, a - s))); out.push(at(Math.min(L, b - s))); } s += L; }
  return out;
}
// Kamienne obrzeże trawników (odcinki z data/lawns.js, liczone dla całego miasta).
function edging(mb, e) {
  for (let i = 0; i < e.length; i += 4) {
    const px = e[i], pz = e[i + 1], L = Math.hypot(e[i + 2] - px, e[i + 3] - pz); if (!(L > 0.05)) continue;
    const ux = (e[i + 2] - px) / L, uz = (e[i + 3] - pz) / L, at = (u, t) => mb.vert(px + ux * u - uz * t, 0, pz + uz * u + ux * t, 0, 1, 0, C.kerbFlush, u, 1, 0, 5), a = at(-0.05, 0.05), b = at(-0.05, -0.05), c = at(L + 0.05, -0.05), d = at(L + 0.05, 0.05); mb.tri(a, c, b); mb.tri(a, d, c);
  }
}
// Wyokrąglony narożnik skrzyżowania: asfalt między rogiem P a łukiem stycznym w A i B.
function corner(mb, [px, pz, ax, az, bx, bz]) {
  const cut = Math.hypot(ax - px, az - pz), ux = (px - ax) / cut, uz = (pz - az) / cut, vx = (bx - px) / cut, vz = (bz - pz) / cut, turn = Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz), r = cut / Math.tan(turn / 2), ox = ax - uz * r, oz = az + ux * r, a0 = Math.atan2(az - oz, ax - ox), n = Math.max(3, Math.ceil(turn / 0.24));
  const put = (x, z) => mb.vert(x, 0, z, 0, 1, 0, C.road, 0, 0, -1, 0), o = put(px, pz), first = mb.count;
  for (let k = 0; k <= n; k++) put(ox + Math.cos(a0 + (turn * k) / n) * r, oz + Math.sin(a0 + (turn * k) / n) * r);
  for (let k = 0; k < n; k++) mb.tri(o, first + k, first + k + 1); // ma patrzeć w górę
}
// Najbliższa jezdnia: położenie w poprzek, pół szerokości i szerokość pasa, żeby farba na zebrze i linii zatrzymania ścierała się w śladach kół.
function laneFinder(roads) {
  const segs = []; for (const r of roads) { if (r.up || r.m) continue; const p = unpack(r.p), h = r.w / 200, lw = (h * 2) / Math.max(1, r.l || (r.o ? 1 : 2)); for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], [bx, bz] = p[i], L = Math.hypot(bx - ax, bz - az); if (L > 0.01) segs.push([ax, az, (bx - ax) / L, (bz - az) / L, L, h, lw]); } }
  return (x, z, a) => { let best = null, d = 1e9; const c = Math.cos(a), s = Math.sin(a);
    for (const g of segs) { const u = (x - g[0]) * g[2] + (z - g[1]) * g[3], t = (z - g[1]) * g[2] - (x - g[0]) * g[3]; if (u < -3 || u > g[4] + 3 || Math.abs(t) > g[5] + 0.3) continue; const k = s * g[2] - c * g[3]; if (Math.abs(k) > 0.7 && Math.abs(t) < d) { d = Math.abs(t); best = [t, k, g[5], g[6]]; } } return best; };
}
function across(mb, x, z, a, len, wid, axis) {
  const f = axis(x, z, a), c = Math.cos(a), s = Math.sin(a), v = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const u = (i * len) / 2, t = (j * wid) / 2; return mb.vert(x + u * c - t * s, 0, z + u * s + t * c, 0, 1, 0, C.mark, 0, f ? f[0] + u * f[1] : 0, f ? f[2] : 0, f ? f[3] : 1); });
  mb.tri(v[0], v[2], v[1]); mb.tri(v[0], v[3], v[2]);
}
// Krawężnik: lico, wierzch 17 cm i łagodny spadek do poziomu chodnika. Kolizji nie ma, bo ziemia jest płaska.
// Pas za kamieniem ma tę samą fakturę co nawierzchnia obok, więc chodnik wygląda, jakby leżał równo z krawężnikiem.
function buildKerbs(list, gutter, slabs = []) {
  const mb = new MeshBuilder(true), TOP = 0.17, SLOPE = 0.62;
  for (const f of list) {
    const v = []; let X = 0, Z = 0; for (let i = 1; i < f.length; i += 4) { X += f[i]; Z += f[i + 1]; v.push([X / 100, Z / 100, f[i + 2] / 100, f[i + 3]]); }
    const n = v.length, N = v.map((p, i) => { // na zewnątrz jest prawa strona łamanej
      const a = v[Math.max(0, i - 1)], b = v[Math.min(n - 1, i + 1)], d = (P, Q) => { const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]) || 1; return [-(Q[1] - P[1]) / L, (Q[0] - P[0]) / L]; }, p0 = i ? d(a, p) : d(p, b), p1 = i < n - 1 ? d(p, b) : p0, k = 1 / Math.max(0.45, 1 + p0[0] * p1[0] + p0[1] * p1[1]);
      return [(p0[0] + p1[0]) * k, (p0[1] + p1[1]) * k];
    });
    let s = 0;
    for (let i = 1; i < n; i++) {
      const a = v[i - 1], b = v[i], p = N[i - 1], q = N[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.01) continue;
      const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, ends = [[a, p, s], [b, q, s + L]], cls = a[3], s1 = s;
      const strip = (d0, y0, d1, y1, nr, col, e0, e1, code, m = mb) => { const o = ends.flatMap(([P, M, t]) => [m.vert(P[0] + M[0] * d0, y0 * P[2], P[1] + M[1] * d0, ...nr, col, t, e0, m === mb ? 0 : -1, code), m.vert(P[0] + M[0] * d1, y1 * P[2], P[1] + M[1] * d1, ...nr, col, t, e1, m === mb ? 0 : -1, code)]); m.tri(o[0], o[3], o[2]); m.tri(o[0], o[1], o[3]); }; // wierzch ma patrzeć w górę, a lico na jezdnię
      { const band = !f[0] && cls < 2; strip(TOP, 1, SLOPE, 0, [0, 1, 0], BEHIND[cls], 0, band ? SLOPE - TOP : 0, band ? 7 : cls); } // przy ulicach opaska z kostki
      strip(0, 0, 0, 1, [nx * 0.8, 0.6, nz * 0.8], C.curb, 0, 0.5, 5); strip(0, 1, TOP, 1, [0, 1, 0], C.curb, 1, 1, 5);
      if (!f[0]) { strip(-0.75, 0, -0.27, 0, [0, 1, 0], C.gutter, 0.75, 0.27, 1, gutter); strip(-0.28, 0, 0, 0, [0, 1, 0], C.gutter, 0.28, 0, 0, gutter); } // najpierw piach na asfalcie, na nim ściek
      s = s1 + L;
    }
  }
  for (const q of slabs) platform(mb, unpack(q.r), q.h / 100, q.e ?? []);
  const g = mb.build(); if (!g) return null;
  g.setAttribute('aRoad', g.attributes.aWall); g.deleteAttribute('aWall');
  const m = new THREE.Mesh(g, KERB); m.renderOrder = -50 + LAYERS.length; m.receiveShadow = true; m.name = 'krawężniki';
  return m;
}
// Peron: lico z kamienia i wierzch z płyt. rd = [metry wzdłuż, odległość od pierwszej i drugiej krawędzi przy torach, 6].
function platform(mb, ring, h, sides) {
  const n = ring.length, line = (i) => { const p = ring[i], q = ring[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L; return { p, ux, uz, L }; };
  let long = 0; for (let i = 1; i < n; i++) if (line(i).L > line(long).L) long = i; const main = line(sides[0] ?? long);
  const off = (i, x, z) => { if (i === undefined) return 50; const { p, ux, uz } = line(i); return Math.abs((z - p[1]) * ux - (x - p[0]) * uz); }, first = mb.count;
  for (const [x, z] of ring) mb.vert(x, h, z, 0, 1, 0, C.platform, (x - main.p[0]) * main.ux + (z - main.p[1]) * main.uz, off(sides[0], x, z), off(sides[1], x, z), 6);
  const t = earcut(ring.flat()); for (let i = 0; i < t.length; i += 3) { const [a, b, c] = [ring[t[i]], ring[t[i + 1]], ring[t[i + 2]]], cr = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (cr > 0) mb.tri(first + t[i], first + t[i + 2], first + t[i + 1]); else mb.tri(first + t[i], first + t[i + 1], first + t[i + 2]); }
  let area = 0; ring.forEach((p, i) => { const q = ring[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; });
  for (let i = 0; i < n; i++) { const { p, ux, uz, L } = line(i), k = area > 0 ? 1 : -1, nx = uz * k, nz = -ux * k; if (L < 0.01) continue; const v = [[0, 0], [L, 0], [L, h], [0, h]].map(([u, y]) => mb.vert(p[0] + ux * u, y, p[1] + uz * u, nx, 0, nz, C.curb, u, y / h / 2, 0, 5)); if (k > 0) { mb.tri(v[0], v[2], v[1]); mb.tri(v[0], v[3], v[2]); } else { mb.tri(v[0], v[1], v[2]); mb.tri(v[0], v[2], v[3]); } }
}
// Droga rowerowa (szerokość pasa ujemna = pół szerokości wstęgi, po niej shader poznaje brzeg): szary asfalt, a na jezdni czerwony przejazd w białej przerywanej ramce.
function cycleway(L, pts, w, p) {
  const long = pts.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0), runs = p.x || !p.e ? [0, long * 100] : p.e;
  for (let i = 0; i < runs.length; i += 2) { const q = part(pts, runs[i] / 100, runs[i + 1] / 100); if (q.length > 1) roadRibbon(L.cycle, q, w, C.cycle, -w / 2, p.x ? 3 : (runs[i] > 5 ? 1 : 0) | (runs[i + 1] / 100 < long - 0.05 ? 2 : 0)); } // odcinek wchodzący na jezdnię kończy się przy krawężniku
  for (let i = 0; p.r && i < p.r.length; i += 2) { // przejazd między krawężnikami: płaskie końce, w poprzek jezdni i torów
    const a = p.r[i] / 100, b = p.r[i + 1] / 100, q = part(pts, a, b); if (q.length < 2) continue; roadRibbon(L.cycle, q, w, C.cycleRed, 0, 3);
    for (const o of [-w / 2 - 0.15, w / 2 + 0.15]) dashes(L.marks, q, 0.5, 0.5, 0.25, C.mark, o);
  }
}

export const buildRise = () => teren.siatka.laty.map((l, i) => wzniesienie(surfaceMaterial('base', { vertexColors: false, color: C.ground }), i ? null : wPortalu, l)); // plac przy obelisku i staw na placu Grzybowskim, geo/wzgorze.js
export function buildBasePlane() {
  if (zamek) return ziemia(surfaceMaterial('base', { vertexColors: false, color: C.ground }));
  const g = new THREE.PlaneGeometry(12000, 12000).rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, surfaceMaterial('base', { vertexColors: false, color: C.ground }));
  m.renderOrder = -100; m.receiveShadow = true;
  return m;
}

function offset(pts, d) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [p[0] - ((b[1] - a[1]) / L) * d, p[1] + ((b[0] - a[0]) / L) * d];
  });
}
