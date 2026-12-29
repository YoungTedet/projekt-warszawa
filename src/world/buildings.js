import * as THREE from 'three';
import earcut from 'earcut';
import { MeshBuilder, polygon } from './geometry.js';
import { moulding, pitchedRoof } from './details.js';
import { detailRoof } from './roofs.js';
import { dachKamienicy } from './dachy.js';
import { dachPrawdziwy, nadbudowa, oknaWDachu, spadek } from './dachy-lod.js';
import { zadaszenie } from './zadaszenia.js';
import { unpack } from '../data/load.js';
import { centroid, inPolygon, bounds, signedArea } from '../geo/polygon.js';
import { ERA, ROOF } from '../data/facades.js';
import { RESTYLE } from '../landmarks/registry.js';
import { SURFACE } from './facade.js';
import { inQuarter } from '../data/podworka.js';
import { detail } from './detal.js';
import { closeup } from './przyziemie.js';
import { PIPE_FLAG } from './okna.js';
import { SKINS } from '../landmarks/skorki.js';
import { SLEPE } from '../data/graffiti.js';

const PALETTE = [
  ['#8fa3b0', '#7f95a6', '#9aabb3', '#86999f'], // szkło
  ['#d8cdb8', '#cfc3b0', '#d9d2c5', '#c9b79f', '#bfb8ad', '#d4bfa3'], // tynk
  ['#b9b2a4', '#a9a498', '#c4bba9', '#b0a896'], // kamień
  ['#c2c4c4', '#aeb4b8', '#cbc6bd'], // handel
].map((l) => l.map((c) => new THREE.Color(c)));

export const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return ((h >>> 0) % 9973) / 9973; };

// Atrybut aWall: x = numer przęsła okien (rośnie wzdłuż ściany), y = numer kondygnacji,
// z = styl (−1 gładka ściana lub dach, −2 świeci nocą), w = ziarno budynku. Atrybut aFace opisuje facade.js.
const BAY = [1.6, 2.7, 2.9, 3.6], FLOOR = [3.6, 3.2, 3.6, 4.2];

// Siatka budynków z dodatkowym atrybutem aFace; `face` dotyczy wszystkich kolejnych wierzchołków.
class WallBuilder extends MeshBuilder {
  constructor() { super(true); this.f = []; this.face = PLAIN; this.balconies = []; this.tops = []; this.signs = []; this.stuff = []; }
  vert(...a) { this.f.push(...this.face); return super.vert(...a); }
  build() { const g = super.build(); g?.setAttribute('aFace', new THREE.Float32BufferAttribute(this.f, 4)); return g; }
}
const PLAIN = [0, 0, 0, 0], skinned = (b) => SKINS.some((s) => s.r === b.r && !(s.o.from > 2)); // ściana pod skórką elewacji nie dostaje detali

export function buildBuildings(tile, { near = false, walls = null } = {}) { // near: osobna siatka detali z bliska (detal.js); walls: lista, do której trafia opis ścian (rozmieszczanie graffiti)
  const mb = new WallBuilder(); if (near) { mb.near = new WallBuilder(); mb.close = { list: [] }; } mb.walls = walls;
  for (const b of tile.buildings) { mb.face = PLAIN; addSolid(mb, b, tile); }
  if (mb.close?.list.length) mb.stuff.push({ on: 'przyziemie', list: mb.close.list }); // rury, skrzynki, kratki i kinkiety buduje przyziemie.js
  return { geometry: mb.build(), near: mb.near?.build() ?? null, balconies: mb.balconies, tops: mb.tops, signs: mb.signs, stuff: mb.stuff };
}

// Zwykła zabudowa według epoki (ERA w data/facades.js): przęsło, kondygnacja i barwy tynku ze zdjęć śródmieścia.
const HAND = new Set(Object.keys(RESTYLE)); // budynki dopracowane ręcznie zostają przy swoim materiale
const ERAS = {
  [ERA.TENEMENT]: { bay: 2.35, floor: 3.5, walls: ['#dcd8cf', '#cfcdc6', '#d9cdb0', '#cdb27c', '#c9c2b2', '#d2b9a4', '#b9bcae', '#e0dbd0', '#bfa98a', '#c8c6c4', '#d8c48f', '#b3aba0'] },
  [ERA.MDM]: { bay: 2.9, floor: 3.4, walls: ['#ddcfb2', '#d6c8ab', '#e2d7be', '#cfc4ae', '#e4dac5'] },
  [ERA.BLOCK]: { bay: 3.1, floor: 2.9, walls: ['#d3d2cc', '#c6c5bf', '#d9d0b6', '#c9c0b0', '#d8d9d6', '#cdb99b', '#b9bfc0'] },
  [ERA.NEW]: { bay: 3.2, floor: 3.1, walls: ['#dedcd6', '#d0cdc5', '#c8bda8', '#b9b6af'] },
  [ERA.OFFICE]: { bay: 3.2, floor: 3.6, walls: ['#cdc6b8', '#bdb7aa', '#d3cab6', '#b9b2a8', '#d5d1c8', '#c4b49c'] },
  [ERA.UTILITY]: { bay: 2.8, floor: 3.0, walls: ['#b7b1a5', '#a8a59d', '#c2b9a5', '#9f9c96'] },
};
const M_GRANITE = 12; // płyty granitowe (facade.js, surfaceTone)
const BRICK = ['#8a5a45', '#96604a', '#7e5243', '#a5785a'];
const rnd = (seed, k) => { const v = Math.sin(seed * 9973.7 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
const pick = (l, r) => l[Math.floor(r * l.length) % l.length];

function addSolid(mb, b, tile) {
  if (b.gr !== undefined) mb.face = [SURFACE + (b.gk ?? M_GRANITE), b.gr / 1000, 0, 0];
  const seed = b.x?.sd ?? hash(b.g), pal = PALETTE[Math.max(0, b.s)], osm = /^[wr]\d/.test(b.g), hand = HAND.has(b.g);
  const era = osm && !hand && !b.k && !b.loft && (b.s === 1 || b.s === 2) && b.f ? b.e ?? 0 : 0, E = ERAS[era];
  const finish = b.c !== undefined ? (b.s === 2 ? 3 : 4) : !E ? 0 : b.s === 2 ? (era === ERA.MDM ? 2 : 3) : era === ERA.TENEMENT && rnd(seed, 1) > 0.88 && !/^(Aleje Jer|Marsz|Świętok)/.test(b.ad ?? '') ? 1 : era === ERA.MDM && rnd(seed, 1) > 0.45 ? 2 : 0;
  const col = calm(b.c !== undefined ? new THREE.Color(b.c) : new THREE.Color(!E ? pal[Math.floor(seed * pal.length)] : finish === 1 ? pick(BRICK, rnd(seed, 2)) : pick(E.walls, rnd(seed, 2))));
  const y0 = b.y0 / 100, y1 = b.y1 / 100, top = y1 - (b.rh || 0) / 100;
  const rings = b.r.map(unpack), style = b.k ? -1 : b.s, S = Math.max(0, style), size = b.x?.bw ?? (E ? E.bay : BAY[S]);
  const roof = roofFinish(b, osm && !hand && !b.k && !b.loft, era, seed, rings, col), roofCol = roof.col;
  if (b.k && !b.loft) { zadaszenie(mb, b, tile, { rings, y0, y1, roofCol, seed }); mb.face = PLAIN; return; } // wiaty i daszki: konstrukcja zamiast grubej płyty
  const pieter = Math.max(1, era && b.fl ? b.fl : Math.round((top - y0) / (E ? E.floor : FLOOR[S]))), fh = (top - y0) / pieter, fhB = fh, floors = pieter, fv = (y) => (y - y0) / Math.max(0.05, fhW); let fhW = fh; // fhW: piętro bieżącej ściany, bo przy prawdziwym dachu ściany bywają różnej wysokości
 
  const colY = b.x?.cy !== undefined ? calm(new THREE.Color(b.x.cy)) : col, colB = b.x?.cb !== undefined ? calm(new THREE.Color(b.x.cb)) : colY; // podwórko i ściana ślepa bywają innego koloru niż front
  let tint = col;
  const wall = (p, q, ya, yb, ua, ub, p2 = p, q2 = q) => {
    const dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz) || 1;
    // Nachylenie ściany (tylko przekroje zmienne) z normalnej płaszczyzny.
    const n = new THREE.Vector3(dz / L, (((p[0] - p2[0]) * dz - (p[1] - p2[1]) * dx) / L) / Math.max(0.1, yb - ya), -dx / L).normalize();
    const v = (r, y, u) => mb.vert(r[0], y, r[1], n.x, n.y, n.z, tint, u, fv(y), style, seed);
    const a0 = v(p, ya, ua), a1 = v(p2, yb, ua), b1 = v(q2, yb, ub), b0 = v(q, ya, ub);
    mb.tri(a0, a1, b1); mb.tri(a0, b1, b0);
  };
  const at0 = rings.map((r, i) => rings.slice(0, i).reduce((n, q) => n + q.length, 0)), side = (ri, i) => b.f[at0[ri] + i];
  // Od jakiej wysokości ściana jest odsłonięta aż po dach (niżej może stać sąsiednia bryła).
  const foot = (ri, i) => { const v = b.w?.[`${ri}:${i}`]; if (!v) return y0; for (let k = 0; k < v.length; k += 2) if (v[k + 1] / 100 > top - 0.1) return v[k] / 100; return top; };
  // Mansarda: ostatnie piętro od ulicy pochylone, kryte blachą, z lukarnami.
  const attic = era === ERA.TENEMENT && !b.rs && !b.da && y0 < 0.5 && floors >= 5 && (b.m || rnd(seed, 20) < 0.36) ? lean(rings, 0.95, (ri, i) => side(ri, i) === 's' && foot(ri, i) < top - 1.8) : null, eaves = attic ? top - fh : top;
  const wyzej = b.da && era ? nadbudowa(b, rings, fh, pieter, (ri, i) => side(ri, i) === 'b' || foot(ri, i) > top - 0.1) : new Map(); // ściany wyższe od przeważającego okapu
  const slate = attic && (roof.kind === ROOF.COPPER || roof.kind === ROOF.TILES ? roofCol.clone() : new THREE.Color(pick(['#46494c', '#55595c', '#3f4143'], rnd(seed, 21))));
  const spans = shopSpans(b, tile, rings, { era, wall: col, top, fh });
  for (const s of spans) mb.signs.push(s);
  const marks = era ? planFacade(mb, b, tile, { rings, era, size, seed, y0, top, floors: attic ? floors - 1 : floors, fh, side, spans, wyzej }) : null;
  rings.forEach((r, ri) => {
    const bays = fitBays(r, size);
    r.forEach((p, i) => {
      const j = (i + 1) % r.length, [ua, ub] = bays[i];
      if (b.loft) {
        for (let k = 1; k < b.loft.length; k++) {
          const lo = unpack(b.loft[k - 1][1]), hi = unpack(b.loft[k][1]);
          wall(lo[i], lo[j], b.loft[k - 1][0] / 100, b.loft[k][0] / 100, ua, ub, hi[i], hi[j]);
        }
        return;
      }
      const iv = b.w?.[`${ri}:${i}`]?.map((v) => v / 100) ?? [y0, top], q = r[j], wyz = wyzej.get(`${ri}:${i}`), floors = wyz?.n ?? pieter, fh = (fhW = wyz?.fh ?? fhB); if (wyz && iv.length) iv[iv.length - 1] += wyz.h;
      if (!era && mb.near && osm && !hand && !b.k && y0 < 0.5 && style > 0 && !skinned(b)) detail(mb.near, { p, q, ua, ub, bw: ub - ua > 0.01 ? Math.hypot(q[0] - p[0], q[1] - p[1]) / (ub - ua) : 0, fh, floors, era: 0, style, seed, col, y0, iv });
      if (!era) { for (let k = 0; k < iv.length; k += 2) wall(p, q, iv[k], iv[k + 1], ua, ub); return; }
      // Ściana dzieli się w pionie tylko tam, gdzie zmienia się rodzaj przęsła (lokal, drzwi, balkon).
      const kind = { s: 1, y: 2, b: 3 }[side(ri, i)] ?? 2, L = Math.hypot(q[0] - p[0], q[1] - p[1]), bw = ub - ua > 0.01 ? L / (ub - ua) : 0, mark = marks.get(`${ri}:${i}`), own = kind === 1 ? col : kind === 2 ? colY : colB; tint = own;
      if (mb.walls && y0 < 0.5) mb.walls.push({ b, ri, i, p, q, L, kind, ua, ub, bw, fh, era, floors, iv, mark, covered: skinned(b), wall: 0.2126 * own.r + 0.7152 * own.g + 0.0722 * own.b });
      const quarter = inQuarter((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), close = mb.close && y0 < 0.5 && !skinned(b) && (kind === 1 || (kind === 2 && quarter)), flag = close ? PIPE_FLAG : 0; // ściana z drugą siatką detali (przyziemie.js)
      const runs = [];
      for (let u = ua, g = 0; ;) {
        const e = mark ? Math.min(ub, Math.floor(u + 1e-6) + 1) : ub; g = mark?.get(Math.floor(u + 1e-6)) ?? 0;
        if (runs.length && runs.at(-1)[2] === g) runs.at(-1)[1] = e; else runs.push([u, e, g]);
        if (!(e < ub - 1e-6)) { runs.at(-1)[1] = ub; break; } u = e; // warunek odwrotny, żeby NaN nie zapętlił
      }
      const P = (u) => { const t = ub > ua ? (u - ua) / (ub - ua) : 0; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
      for (const [a, e, g] of runs) {
        mb.face = [kind + 4 * g, era + 8 * floors + 512 * finish + flag, bw, fh];
        // Brama (data/bramy.js): odcinek ściany w świetle przejścia zaczyna się dopiero nad prześwitem. Wąskie uskoki mają a === e (zero przęseł), więc puste odcinki pomijamy tylko przy bramie.
        const gap = !ri && b.gaps?.find((v) => v.i === i), ga = gap ? Math.max(a, ua + gap.a / bw) : 0, gb = gap ? Math.min(e, ua + gap.b / bw) : 0, parts = gap && gb - ga > 1e-4 ? [[a, ga, 0], [ga, gb, gap.h], [gb, e, 0]] : [[a, e, 0]];
        for (const [c, d, from] of parts) for (let k = 0; (parts.length === 1 || d - c > 1e-5) && k < iv.length; k += 2) { const lo = Math.max(iv[k], from), hi = attic?.on(ri, i) ? Math.min(iv[k + 1], Math.max(eaves, foot(ri, i))) : iv[k + 1]; if (hi - lo > 0.02) wall(c === ua ? p : P(c), d === ub ? q : P(d), lo, hi, c, d); }
      }
      if (mb.near && kind === 1 && y0 < 0.5 && !skinned(b)) detail(mb.near, { p, q, ua, ub, bw, fh, floors: attic ? floors - 1 : floors, era, seed, finish, col: own, y0, iv, mark, face: (g) => [kind + 4 * g, era + 8 * floors + 512 * finish + flag, bw, fh] });
      if (close) closeup(mb.close, { p, q, ua, ub, bw, fh, floors: attic ? floors - 1 : floors, era, seed, finish, col: own, y0, iv, mark, kind, quarter });
      if (attic?.on(ri, i)) {
        mb.face = [kind, era + 8 * floors + 512 * 5, bw, fh]; tint = slate; const lo = Math.max(eaves, foot(ri, i)), rise = top - lo; wall(p, q, lo, top, ua, ub, attic.rings[ri][i], attic.rings[ri][j]); tint = own;
        if (L > 4 && bw > 1.6) { const every = bw < 2.2 || rnd(seed, 22) > 0.55 ? 2 : 1; for (let k = Math.ceil(ua - 0.01) + (every > 1 && ub - ua > 3 ? 1 : 0); k <= ub - 0.99; k += every) dormer(mb, P(k + 0.5), [(q[0] - p[0]) / L, (q[1] - p[1]) / L], { k, y: lo + 0.12, h: Math.min(2.35, rise * 0.74), fh: rise, inset: 0.95, era, floors, kind, seed, wall: col, slate }); }
      }
    });
  });
  fhW = fh; mb.face = b.gr === undefined ? PLAIN : [SURFACE + (b.gk ?? M_GRANITE), b.gr / 1000, 0, 0];
  const flat = [0, y1, -1, seed];
  // Gzymsy, pas nad parterem i cokół. Landmarki modelujemy ręcznie.
  if (osm && !b.k && !b.loft && (b.s === 1 || b.s === 2) && y0 < 0.5 && top > (era === ERA.UTILITY ? 1e9 : 7)) {
    const cut = (y, keep) => (ri, i) => { if (keep && !keep.includes(side(ri, i))) return true; if (y > top - 1.2 && wyzej.has(`${ri}:${i}`)) return true; const v = b.w?.[`${ri}:${i}`]; if (!v) return false; for (let k = 0; k < v.length; k += 2) if (v[k] / 100 <= y && v[k + 1] / 100 >= y) return false; return true; };
    const light = col.clone().lerp(new THREE.Color('#e6e0d2'), 0.35), j = seed * 0.06, base = col.clone().multiplyScalar(0.6), baseY = colY.clone().multiplyScalar(0.6), M = (y, h, out, c, keep) => moulding(mb, rings, y, h, out, c, flat, cut(y + h * 0.5, keep), y === 0 && marks ? (ri, i) => marks.get(`${ri}:${i}`)?.holes : undefined);
    for (const h of new Set([...wyzej.values()].map((v) => v.h))) moulding(mb, rings, top + h - 0.24, 0.24, 0.32, light, flat, (ri, i) => wyzej.get(`${ri}:${i}`)?.h !== h); // gzyms nad dodatkowym piętrem
    if (era === ERA.TENEMENT) {
      const rich = rnd(seed, 5), top = eaves; M(top - 0.24, 0.24, 0.42 + rich * 0.22, light, 's'); M(top - 0.46, 0.22, 0.26 + rich * 0.12, light, 's'); M(top - 0.95, 0.14, 0.1, light, 's');
      M(top - 0.16, 0.16, 0.16, baseY, 'y'); if (floors > 2) M(y0 + fh - 0.16, 0.24, 0.14 + j, light, 's'); M(0, 0.5 + j * 4, 0.05, base, 's'); M(0, 0.5 + j * 4, 0.05, baseY, 'y');
    } else if (era === ERA.MDM) {
      M(top - 0.35, 0.35, 0.62, light, 's'); M(top - 0.62, 0.27, 0.36, light, 's'); M(top - 1.0, 0.16, 0.12, light, 's'); M(top - 0.16, 0.16, 0.2, light, 'y');
      if (floors > 3) M(y0 + fh * 2 - 0.14, 0.26, 0.2, light, 's'); M(0, 0.7, 0.07, base, 'sy');
    } else if (era) { M(top - 0.14, 0.14, 0.08, new THREE.Color('#7d8082'), 'sy'); M(0, 0.45, 0.04, base, 'sy'); if (era === ERA.OFFICE && floors > 2) M(y0 + fh - 0.12, 0.2, 0.1, light, 's'); }
    else { M(top - 0.42 - j, 0.42 + j, 0.22 + j, light); M(top - 0.75 - j, 0.18, 0.1 + j, light); if (floors > 2) M(y0 + fh - 0.16, 0.22 + j, 0.1 + j, light); M(0, 0.5 + j * 4, 0.05 + j * 0.5, base); }
  }
  mb.face = b.gr === undefined ? roof.face : [SURFACE + (b.gk ?? M_GRANITE), b.gr / 1000, 0, 0];
  if (b.loft) polygon(mb, earcut, [unpack(b.loft.at(-1)[1])], y1, roofCol, flat);
  else if (b.da) dachPrawdziwy(mb, b, y1, { dach: roofCol, sciana: colB, seed: hash(b.id), face: roof.face, pietra: wyzej });
  else if (b.rp) dachKamienicy(mb, rings[0], top, b.rp, { dach: roofCol, sciana: col, seed: hash(b.id), rynek: !!b.rp.rynek });
  else if (b.rs === 'g' || b.rs === 'h') pitchedRoof(mb, rings[0], top, y1 - top, b.rs, roofCol, col, flat);
  else if (b.rs) cap(mb, rings[0], top, y1, b.rs, roofCol, flat); else polygon(mb, earcut, attic?.rings ?? rings, y1, roofCol, flat);
  // Część kamienic ma nad ostatnim piętrem niski dach blaszany albo ceramiczny zamiast płaskiego.
  const steep = era === ERA.TENEMENT && !b.rs && !b.da && !attic && y0 < 0.5 ? steepRoof(b, rings, seed, roof.kind, tile) : null;
  if (steep) pitchedRoof(mb, rings[0], y1 + 0.02, steep.rise, steep.kind, roofCol, col, flat);
  const zajete = b.da && era ? oknaWDachu(mb, b, y1, { seed: hash(b.id), face: roof.face, lukarna: (c, t, o) => dormer(mb, c, t, { ...o, era, floors, kind: 1, seed, wall: col, slate: roofCol.clone().multiplyScalar(0.8) }) }) : [];
  detailRoof(mb, b, attic?.rings ?? rings, y1, col, { seed, tile, era, hand, steep, roof, zajete });
  mb.face = PLAIN;
  if (y0 > 0) polygon(mb, earcut, rings, y0, y0 > 2.5 && b.s === 0 ? roofCol.clone().lerp(new THREE.Color('#9b9c9a'), 0.6) : roofCol, flat, true); // nadwieszone szklane piętra mają od spodu jasną okładzinę, nie kolor ścian
}

// Odsuwa do środka krawędzie wskazane przez on(pierścień, krawędź). Zwraca null, gdy rzut jest zbyt drobny i ściany by się przecięły.
function lean(rings, d, on) {
  let any = false;
  const out = rings.map((r, ri) => {
    const n = r.length, E = r.map((p, i) => { const q = r[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, o = on(ri, i) ? d : 0; if (o) any = true; return { x: (q[0] - p[0]) / L, z: (q[1] - p[1]) / L, L, o }; });
    return r.map((p, i) => {
      const a = E[(i + n - 1) % n], b = E[i], cr = a.x * b.z - a.z * b.x; if (!a.o && !b.o) return p;
      if (Math.abs(cr) < 0.12) { const o = Math.max(a.o, b.o); return [p[0] - b.z * o, p[1] + b.x * o]; }
      const ax = p[0] - a.z * a.o, az = p[1] + a.x * a.o, t = ((p[0] - b.z * b.o - ax) * b.z - (p[1] + b.x * b.o - az) * b.x) / cr; return [ax + a.x * t, az + a.z * t];
    });
  });
  if (!any) return null;
  for (let ri = 0; ri < rings.length; ri++) for (let i = 0; i < rings[ri].length; i++) {
    const j = (i + 1) % rings[ri].length, p = rings[ri][i], q = rings[ri][j], a = out[ri][i], c = out[ri][j];
    if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.05 && (c[0] - a[0]) * (q[0] - p[0]) + (c[1] - a[1]) * (q[1] - p[1]) <= 0) return null; if (Math.hypot(a[0] - p[0], a[1] - p[1]) > d * 2.6) return null;
  }
  return { rings: out, on };
}

// Lukarna: front z oknem, dwa trójkątne policzki i daszek z blachy.
function dormer(mb, [x, z], [tx, tz], { k, y, h, fh, inset, era, floors, kind, seed, wall, slate }) {
  const w = 0.78, nx = tz, nz = -tx, back = (yy) => -inset * Math.min(1, (yy - y + 0.12) / fh), F = -0.03, at = (s, o, yy) => [x + tx * s + nx * o, yy, z + tz * s + nz * o], light = wall.clone().lerp(new THREE.Color('#e6e0d2'), 0.45);
  const quad = (pts, n, col, e) => { const v = pts.map((p, i) => mb.vert(...p, ...n, col, ...(e ? e[i] : [0, y, -1, seed]))); mb.tri(v[0], v[1], v[2]); if (v[3] !== undefined) mb.tri(v[0], v[2], v[3]); };
  mb.face = [kind, era + 8 * floors, w * 2, h]; const u = 500 + k, f = floors;
  quad([at(-w, F, y), at(-w, F, y + h), at(w, F, y + h), at(w, F, y)], [nx, 0, nz], light, [[u, f, 1, seed], [u, f + 0.999, 1, seed], [u + 0.999, f + 0.999, 1, seed], [u + 0.999, f, 1, seed]]);
  mb.face = [SURFACE + 11, 0, 0, 0];
  quad([at(-w, back(y + h), y + h), at(-w, F, y + h), at(-w, F, y)], [-tx, 0, -tz], slate); quad([at(w, F, y), at(w, F, y + h), at(w, back(y + h), y + h)], [tx, 0, tz], slate);
  const t = y + h, W = w + 0.12, o = F + 0.16, lid = slate.clone().multiplyScalar(1.25);
  quad([at(-W, o, t), at(-W, o, t + 0.12), at(W, o, t + 0.12), at(W, o, t)], [nx, 0, nz], light); quad([at(-W, o, t + 0.12), at(-W, -inset, t + 0.32), at(W, -inset, t + 0.32), at(W, o, t + 0.12)], [0, 1, 0], lid);
  quad([at(-W, o, t), at(W, o, t), at(W, F, t), at(-W, F, t)], [0, -1, 0], light);
}

// Materiał dachu: z OSM, a gdy brak, dobrany do epoki według zdjęć z góry (papa, blacha, miedź, dachówka, żwir, zieleń).
const FELT = ['#4b4c4e', '#5c5d5f', '#6e6f70', '#85878a', '#9b9d9f', '#525254', '#77736d'], SHEET = ['#8f969b', '#a4aaad', '#7d8589', '#989da0', '#6a4740', '#5f6a6c', '#868c8e'];
const ROOFS = { [ROOF.FELT]: FELT, [ROOF.SHEET]: SHEET, [ROOF.COPPER]: ['#64897a', '#73937f', '#5c7f73'], [ROOF.TILES]: ['#7f4c3e', '#8a5546', '#704438'], [ROOF.GRAVEL]: ['#9d988d', '#b0aba0', '#8b877e'], [ROOF.GREEN]: ['#6d7c4a'], [ROOF.GLASS]: ['#9fb4bd'], [ROOF.SLAB]: ['#a6a8a7', '#949695', '#b4b5b3'] };
const MIX = { // progi losowania kolejnych materiałów
  [ERA.TENEMENT]: [[0.45, ROOF.FELT], [0.86, ROOF.SHEET], [0.92, ROOF.COPPER], [1, ROOF.TILES]], [ERA.MDM]: [[0.62, ROOF.FELT], [0.9, ROOF.SHEET], [1, ROOF.COPPER]],
  [ERA.BLOCK]: [[0.85, ROOF.FELT], [1, ROOF.GRAVEL]], [ERA.NEW]: [[0.35, ROOF.GRAVEL], [0.6, ROOF.GREEN], [1, ROOF.FELT]], [ERA.OFFICE]: [[0.4, ROOF.GRAVEL], [0.75, ROOF.SLAB], [0.85, ROOF.GREEN], [1, ROOF.FELT]],
  [ERA.UTILITY]: [[0.7, ROOF.FELT], [1, ROOF.SHEET]], 0: [[0.35, ROOF.GRAVEL], [0.72, ROOF.SLAB], [0.8, ROOF.GREEN], [1, ROOF.FELT]] };
function roofFinish(b, plain, era, seed, rings, wallCol) {
  // Płaskie dachy budynków modelowanych ręcznie też mają papę albo żwir; gładka płyta wyglądała z góry jak makieta.
  const wide = !plain && !b.k && !b.rs && !b.loft && b.s >= -1 && b.y1 > 600 && Math.abs(signedArea(rings[0])) > (b.s < 0 ? 300 : 90), along = () => { let e = 0, best = 0; rings[0].forEach((p, i) => { const q = rings[0][(i + 1) % rings[0].length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L > best) { best = L; e = Math.atan2(q[1] - p[1], q[0] - p[0]); } }); return e; }, turn = wide ? along() : 0;
  if (!plain) return { kind: 0, face: wide ? [SURFACE + (hash(b.id) < 0.33 ? ROOF.GRAVEL : ROOF.FELT), turn, 0, 0] : PLAIN, a: turn, col: calm(b.rc !== undefined ? new THREE.Color(b.rc) : wallCol.clone().lerp(new THREE.Color('#6f7072'), 0.6)) };
  let e = 0, best = 0; rings[0].forEach((p, i) => { const q = rings[0][(i + 1) % rings[0].length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L > best) { best = L; e = Math.atan2(q[1] - p[1], q[0] - p[0]); } });
  const own = hash(b.id), low = b.rs && b.rs !== 'd' ? (rnd(seed, 7) > 0.5 ? ROOF.TILES : ROOF.SHEET) : b.rs ? ROOF.COPPER : 0;
  const spad = b.da ? spadek(b) : 0; // stromy dach nie bywa kryty papą ani żwirem
  let kind = b.rm ?? (low || (spad > 0.42 ? (rnd(own, 7) > 0.62 ? ROOF.TILES : ROOF.SHEET) : spad > 0.09 ? (rnd(own, 7) > 0.35 ? ROOF.SHEET : ROOF.FELT) : 0) || MIX[era].find(([t]) => rnd(own, 6) <= t)[1]);
  let c = new THREE.Color(b.rc !== undefined ? b.rc : pick(ROOFS[kind], rnd(own, 8)));
  if (b.rc !== undefined) { const h = {}; c.getHSL(h, THREE.SRGBColorSpace); if (b.rm === undefined) kind = h.s > 0.16 && h.h > 0.33 && h.h < 0.52 ? ROOF.COPPER : h.s > 0.2 && (h.h < 0.08 || h.h > 0.95) ? (b.rs || spad > 0.42 ? ROOF.TILES : ROOF.SHEET) : h.s > 0.18 && h.h > 0.17 && h.h < 0.34 ? ROOF.GREEN : kind === ROOF.GREEN || kind === ROOF.COPPER || kind === ROOF.TILES ? ROOF.FELT : kind; if (h.l > 0.62) c.multiplyScalar(0.72); if (kind === ROOF.TILES || (kind === ROOF.SHEET && h.s > 0.2)) c.lerp(new THREE.Color('#6b5a54'), 0.4); }
  return { kind, col: calm(c), face: [SURFACE + kind, e, 0, 0], a: e };
}
// Dach spadzisty dokładamy tylko nad zwartym, w miarę prostokątnym rzutem, na którym nic już nie stoi.
function steepRoof(b, rings, seed, kind, tile) {
  if (rings.length > 1 || rings[0].length > 12 || (kind !== ROOF.TILES && kind !== ROOF.SHEET && kind !== ROOF.COPPER) || rnd(seed, 9) < 0.25) return null;
  const r = rings[0]; let best = 0, a = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L > best) { best = L; a = Math.atan2(q[1] - p[1], q[0] - p[0]); } });
  const c = Math.cos(a), s = Math.sin(a), [u0, v0, u1, v1] = bounds(r.map(([x, z]) => [x * c + z * s, z * c - x * s])), U = u1 - u0, V = v1 - v0, W = Math.min(U, V);
  if (W < 7 || W > 19 || Math.abs(signedArea(r)) < 0.86 * U * V) return null;
  const [mx, mz] = centroid(r); if (tile.buildings.some((o) => o !== b && o.y1 > b.y1 && near(o, mx, mz))) return null;
  return { rise: Math.min(4.2, W * (kind === ROOF.TILES ? 0.27 : 0.17)), kind: rnd(seed, 10) > 0.6 ? 'h' : 'g', half: W / 2 };
}

// Każdy lokal dostaje tyle szerokości, ile wylosuje i ile pozwala ściana: do sąsiedniego lokalu, narożnika, bramy i przybudówki.
// Zwraca środek otworu (x, z), pół szerokości W, przesunięcie drzwi d względem środka oraz wysokość otworu H i pasa z nazwą F.
const HALVES = { 1: [1.45, 1.6, 1.8, 2.2, 2.7], 0: [1.6, 2.0, 2.6, 3.2, 3.9] };
function shopSpans(b, tile, rings, { era, wall, top, fh }) {
  const out = []; if (!b.sh || b.y0 > 50) return out;
  const spots = []; for (let i = 0; i < b.sh.length; i += 4) spots.push([b.sh[i] / 100, b.sh[i + 1] / 100, b.sh[i + 3], b.sh[i + 2] / 1000]);
  rings.forEach((r, ri) => r.forEach((p, i) => {
    const q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 3) return; const dx = (q[0] - p[0]) / L, dz = (q[1] - p[1]) / L, on = [];
    for (const s of spots) { const x = s[0] - p[0], z = s[1] - p[1], t = x * dx + z * dz; if (!s.done && Math.abs(x * dz - z * dx) < 0.3 && t > 0 && t < L) { s.done = true; on.push([t, s]); } }
    on.sort((a, c) => a[0] - c[0]);
    const free = (t) => { const x = p[0] + dx * t + dz * 0.5, z = p[1] + dz * t - dx * 0.5; return !tile.buildings.some((o) => o !== b && !o.k && o.y0 < 250 && near(o, x, z)); };
    on.forEach(([t, s], k) => {
      const v = Math.sin(s[0] * 12.9 + s[1] * 78.2) * 43758.5453, r1 = v - Math.floor(v), want = b.row ? 9 : HALVES[era === ERA.TENEMENT ? 1 : 0][Math.floor(r1 * 5)];
      let a = Math.max(0.3, k ? (on[k - 1][0] + t) / 2 + 0.14 : 0), c = Math.min(L - 0.3, k < on.length - 1 ? (on[k + 1][0] + t) / 2 - 0.14 : L);
      for (const g of ri ? [] : b.gaps ?? []) if (g.i === i) { if (g.b <= t) a = Math.max(a, g.b + 0.35); else if (g.a >= t) c = Math.min(c, g.a - 0.35); }
      a = Math.max(a, t - want); c = Math.min(c, t + want); while (a < t - 1.5 && !free(a)) a += 0.4; while (c > t + 1.5 && !free(c)) c -= 0.4;
      if (!(c - a > 1.6)) return; const m = (a + c) / 2, all = b.row ? Math.min(top - 0.05, b.row / 100) : Math.min(top - 0.12, Math.max(2.95, Math.min(4.2, fh * (era === ERA.TENEMENT ? 0.86 : 0.93)))), F = Math.min(0.66, Math.max(0.42, all * 0.16));
      out.push({ key: `${ri}:${i}`, t: m, x: p[0] + dx * m, z: p[1] + dz * m, a: s[3], name: s[2], W: (c - a) / 2, d: t - m, H: all - F, F, lid: Math.max(all + 0.1, fh + 0.75), era, wall, row: b.row, off: era ? 0 : 0.07 }); // off: przed skórką elewacji (decor/skorki.js)
    });
  }));
  return out;
}

// Rozmieszcza lokale, drzwi, klatki i balkony. Zwraca dla każdej ściany mapę przęsło → rodzaj (patrz aFace w facade.js).
function planFacade(mb, b, tile, { rings, era, size, seed, y0, top, floors, fh, side, spans, wyzej }) {
  const marks = new Map(), at = (k) => { if (!marks.has(k)) marks.set(k, new Map()); return marks.get(k); }, walls = [];
  rings.forEach((r, ri) => { const bays = fitBays(r, size); r.forEach((p, i) => {
    const q = r[(i + 1) % r.length], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz), [ua, ub] = bays[i]; if (L < 1.5 || ub - ua < 0.8) return;
    const w = { key: `${ri}:${i}`, side: side(ri, i), p, dx: dx / L, dz: dz / L, nx: dz / L, nz: -dx / L, L, ua, ub, bw: L / (ub - ua), full: !b.w?.[`${ri}:${i}`], a: Math.atan2(dz, dx), fh: wyzej?.get(`${ri}:${i}`)?.fh ?? fh, floors: wyzej?.get(`${ri}:${i}`)?.n ?? floors, top: top + (wyzej?.get(`${ri}:${i}`)?.h ?? 0) }; walls.push(w);
    const first = Math.ceil(ua - 0.01), last = Math.floor(ub + 0.01) - 1; w.bays = Array.from({ length: Math.max(0, last - first + 1) }, (_, k) => first + k);
    w.spot = (k, o = 0) => { const t = (k + 0.5 - ua) * w.bw; return [p[0] + w.dx * t + w.nx * o, p[1] + w.dz * t + w.nz * o]; };
    for (const k of SLEPE[`${b.id}:${w.key}`] ?? []) at(w.key).set(k, 1); // okna parteru zamurowane pod dużym graffiti
    for (const g of ri ? [] : b.gaps ?? []) if (g.i === i) { const m = at(w.key); for (let k = Math.floor(ua + g.a / w.bw - 0.12); k <= Math.floor(ua + g.b / w.bw + 0.12); k++) m.set(k, 1); (m.holes ??= []).push([g.a, g.b]); } // brama zajmuje całe przęsła
    for (const o of spans) if (o.key === w.key) { // przęsła zasłonięte witryną i sąsiednie okna tego samego lokalu
      const lo = ua + (o.t - o.W - 0.12) / w.bw, hi = ua + (o.t + o.W + 0.12) / w.bw, m = at(w.key); (m.holes ??= []).push([o.t - o.W - 0.12, o.t + o.W + 0.12]);
      for (let k = Math.floor(lo + 0.06); k <= Math.floor(hi - 0.06); k++) m.set(k, 1);
      for (const k of [Math.floor(lo + 0.06) - 1, Math.floor(hi - 0.06) + 1]) if (!m.has(k) && k >= first && k <= last && rnd(seed + k * 0.13, 11) > 0.45 && size > 2.3) m.set(k, 2);
    }
  }); });
  const clear = ([x, z]) => !tile.buildings.some((o) => o !== b && o.y0 < 250 && !o.k && near(o, x, z));
  if (y0 < 0.5 && top > 2.4) { // drzwi: brama od ulicy, klatki od podwórka
    let n = 0;
    const doors = (list, every, prob) => { for (const w of list) {
      const m = at(w.key), count = Math.max(1, Math.round(w.L / every)); if (!w.full || rnd(seed + w.ua * 0.01 + w.L, 12) > prob) continue;
      for (let k = 0; k < count; k++) {
        const want = w.bays[0] + ((k + 0.5) / count) * w.bays.length - 0.5, free = w.bays.filter((v) => !m.has(v) && clear(w.spot(v, 0.9))).sort((a, c) => Math.abs(a - want) - Math.abs(c - want))[0];
        if (free === undefined) continue; m.set(free, 3); const [x, z] = w.spot(free), hw = w.side === 'y' || era === ERA.UTILITY ? 0.575 : era === ERA.TENEMENT ? 1.1 : 0.85, mid = (free + 0.5 - w.ua) * w.bw; (m.holes ??= []).push([mid - hw, mid + hw]);
        mb.signs.push({ door: w.side === 's' ? (era === ERA.TENEMENT ? 1 : era === ERA.UTILITY ? 3 : 2) : 3, x, z, a: w.a, ad: w.side === 's' ? b.ad : undefined, h: Math.min(0.86 * fh, era === ERA.TENEMENT && w.side === 's' ? 3 : 2.45), bw: w.bw, tint: seed }); n++;
      } } };
    const street = walls.filter((w) => w.side === 's' && w.L > 6 && !b.gaps?.some((g) => w.key === `0:${g.i}`)).sort((a, c) => c.L - a.L), yard = walls.filter((w) => w.side === 'y' && w.L > (era === ERA.UTILITY ? 2.6 : 8));
    doors(era === ERA.TENEMENT ? street.slice(0, 1) : street.filter((w) => w.L > 10), era === ERA.TENEMENT ? 60 : 32, 1); doors(yard, 24, n ? 0.55 : 0.85);
  }
  if (floors > 2 && y0 < 0.5 && era !== ERA.UTILITY && era !== ERA.OFFICE && top < 60 && b.x?.bal !== 0) { // balkony w pionach
    const has = { [ERA.TENEMENT]: 0.72, [ERA.MDM]: 0.45, [ERA.BLOCK]: 0.75, [ERA.NEW]: 0.9 }[era] ?? 0;
    if (b.x?.bal || rnd(seed, 13) < has) {
      const every = era === ERA.TENEMENT ? 3 + Math.floor(rnd(seed, 14) * 2) : era === ERA.MDM ? 4 : 2 + Math.floor(rnd(seed, 14) * 2), kind = era === ERA.TENEMENT ? 'bars' : era === ERA.MDM ? 'stone' : era === ERA.BLOCK ? 'panel' : 'glass';
      for (const w of walls) {
        if (w.L < 8 || !w.full || w.side === 'b' || w.bays.length < 3 || (w.side === 'y' && (era === ERA.MDM || (!b.x?.bal && rnd(seed + w.L, 15) > 0.45)))) continue;
        const m = at(w.key), shift = Math.floor(((w.bays.length - 1) % every) / 2);
        for (const k of w.bays) {
          if ((k - w.bays[0]) % every !== shift || !clear(w.spot(k, 1.3)) || !clear(w.spot(k - 0.4, 1.2)) || !clear(w.spot(k + 0.4, 1.2))) continue;
          const g = m.get(k) ?? 0; if (g === 3 && w.side === 'y') continue; if (!g) m.set(k, 4); // nad lokalem i bramą okno balkonowe też jest, ale parter zostaje swój
          const [x, z] = w.spot(k), local = inQuarter(x, z) && (x < 0 || w.side === 's' || !!b.gate), from = era === ERA.TENEMENT || era === ERA.MDM ? 1 : g === 3 ? 2 : 1, to = era === ERA.TENEMENT ? Math.max(2, w.floors - (rnd(seed, 16) > 0.5 ? 1 : 0)) : era === ERA.MDM ? Math.min(3, w.floors) : w.floors;
          for (let f = from; f < to; f++) mb.balconies.push({ x, z, y: y0 + f * w.fh, a: w.a, w: Math.min(era === ERA.TENEMENT ? 1.75 : 2.7, w.bw * 0.94), kind, tint: Math.floor(seed * 997), plants: rnd(seed + k * 0.37 + f * 0.71, 17), col: b.x?.bc });
          if (local) for (let f = from; f < to; f++) mb.stuff.push({ on: kind, x, z, y: y0 + f * w.fh, a: w.a, w: w.bw, r: rnd(seed + k * 0.53 + f * 0.29 + w.L, 18) });
        }
      }
    }
  }
  if (y0 < 0.5 && top > 6 && inQuarter(...rings[0][0])) wallStuff(mb, walls, marks, { era, seed, clear, yards: rings[0][0][0] < 0 || !!b.gate });
  return marks;
}

// Środek kwartału z bliska: rury spustowe na końcach ścian, klimatyzatory pod oknami, kratki piwnic i skrzynki. Siatkę buduje drobiazgi.js.
function wallStuff(mb, walls, marks, { era, seed, clear, yards }) { // yards: na wschodzie zamknięte podwórka pomijamy, zostają tylko te za otwartymi bramami
  const plain = era === ERA.TENEMENT || era === ERA.BLOCK;
  for (const w of walls) {
    if (w.side === 'b' || w.L < 5 || !w.full || (!yards && w.side === 'y')) continue; const { fh, floors, top } = w;
    const m = marks.get(w.key), at = (t, o) => [w.p[0] + w.dx * t + w.nx * o, w.p[1] + w.dz * t + w.nz * o], put = (on, t, y, o = {}) => { const [x, z] = at(t, 0); mb.stuff.push({ on, x, z, y, a: w.a, ...o }); };
    if (plain) for (const t of w.L > 26 ? [0.4, w.L / 2] : w.L > 9 ? [0.4] : []) { // rura omija drzwi, lokale i balkony
      const near2 = Math.round(w.ua + t / w.bw), edge = t < 1 || t > w.L - 1 ? t : (near2 - w.ua) * w.bw, k = Math.floor(w.ua + edge / w.bw - 1e-3), g = [m?.get(k) ?? 0, m?.get(k + 1) ?? 0];
      if (edge < 0.2 || edge > w.L - 0.2 || g.some((v) => v === 1 || v === 2) || !clear(at(edge, 0.3))) continue; put('pipe', edge, 0, { h: top - 0.3, r: rnd(seed + w.L, 31) });
    }
    for (const k of w.bays) {
      const g = m?.get(k) ?? 0, t = (k + 0.5 - w.ua) * w.bw, r = (f, n) => rnd(seed + k * 0.171 + f * 0.0931 + w.L * 0.01, n);
      if (plain && !g && w.side === 'y' && r(0, 32) > 0.35 && clear(at(t, 0.3))) put('cellar', t, 0, { r: r(0, 33) });
      if (g === 4 || w.bw < 1.9) continue;
      for (let f = 1; f < floors; f++) if (r(f, 34) > (w.side === 'y' ? 0.93 : 0.975) && clear(at(t, 0.6))) put('ac', t + (r(f, 35) - 0.5) * 0.5, f * fh, { r: r(f, 36) });
    }
  }
}

// Czy punkt leży w prostokącie otaczającym bryłę (szybkie sito dla balkonów).
function near(o, x, z) {
  if (!o.bb) { const r = unpack(o.r[0]); o.bb = [Math.min(...r.map((p) => p[0])), Math.min(...r.map((p) => p[1])), Math.max(...r.map((p) => p[0])), Math.max(...r.map((p) => p[1]))]; o.ring = r; }
  return x > o.bb[0] && x < o.bb[2] && z > o.bb[1] && z < o.bb[3] && inPolygon(x, z, [o.ring]);
}

// Kolory z OSM bywają jaskrawe, więc ograniczamy nasycenie i skrajne jasności.
function calm(c) {
  const h = {}; c.getHSL(h, THREE.SRGBColorSpace);
  return new THREE.Color().setHSL(h.h, Math.min(h.s, 0.32), Math.min(0.86, Math.max(0.3, h.l)), THREE.SRGBColorSpace);
}

// Dopasowuje całkowitą liczbę okien do każdego odcinka elewacji; łagodne łuki liczą się jako jedna ściana.
function fitBays(r, size) {
  const n = r.length, len = [], dir = [];
  r.forEach((p, i) => { const q = r[(i + 1) % n]; len.push(Math.hypot(q[0] - p[0], q[1] - p[1])); dir.push(Math.atan2(q[1] - p[1], q[0] - p[0])); });
  const sharp = (i) => { const d = Math.abs(dir[i] - dir[(i + n - 1) % n]) % (Math.PI * 2); return Math.min(d, Math.PI * 2 - d) > 0.45; };
  let start = 0; while (start < n && !sharp(start)) start++;
  const out = new Array(n);
  let u = 0;
  for (let k = 0; k < n;) {
    let e = k + 1, L = len[(start + k) % n];
    while (e < n && !sharp((start + e) % n)) L += len[(start + e++) % n];
    const bays = L < size * 0.6 ? 0 : Math.max(1, Math.round(L / size)); // wąskie uskoki zostają bez okien
    let c = 0;
    for (; k < e; k++) { const i = (start + k) % n, a = u + (c / (L || 1)) * bays; c += len[i]; out[i] = [a, u + (c / (L || 1)) * bays]; }
    u += bays + 1;
  }
  return out;
}

// Dach ostrosłupowy ('p') albo kopuła ('d').
function cap(mb, ring, y0, y1, kind, col, e) {
  const [cx, cz] = centroid(ring), n = kind === 'd' ? 5 : 1;
  const at = (k) => (kind === 'd' ? [Math.cos((k / n) * Math.PI / 2), Math.sin((k / n) * Math.PI / 2)] : [1 - k, k]);
  for (let k = 0; k < n; k++) {
    const [s0, h0] = at(k), [s1, h1] = at(k + 1);
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length];
      const P = (v, s, h) => new THREE.Vector3(cx + (v[0] - cx) * s, y0 + (y1 - y0) * h, cz + (v[1] - cz) * s);
      const a = P(p, s0, h0), b = P(q, s0, h0), c = P(q, s1, h1), d = P(p, s1, h1);
      const nn = new THREE.Vector3().crossVectors(d.clone().sub(a), b.clone().sub(a)).normalize();
      const v = (w) => mb.vert(w.x, w.y, w.z, nn.x, nn.y, nn.z, col, ...e);
      const ia = v(a), ib = v(b), ic = v(c), id = v(d);
      mb.tri(ia, ic, ib); if (s1 > 1e-3) mb.tri(ia, id, ic);
    });
  }
}
