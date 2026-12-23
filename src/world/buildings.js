import * as THREE from 'three';
import earcut from 'earcut';
import { MeshBuilder, polygon } from './geometry.js';
import { detailRoof } from './roofs.js';
import { unpack } from '../data/load.js';
import { centroid } from '../geo/polygon.js';

const PALETTE = [
  ['#8fa3b0', '#7f95a6', '#9aabb3', '#86999f'], // szkło
  ['#d8cdb8', '#cfc3b0', '#d9d2c5', '#c9b79f', '#bfb8ad', '#d4bfa3'], // tynk
  ['#b9b2a4', '#a9a498', '#c4bba9', '#b0a896'], // kamień
  ['#c2c4c4', '#aeb4b8', '#cbc6bd'], // handel
].map((l) => l.map((c) => new THREE.Color(c)));

export const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return ((h >>> 0) % 9973) / 9973; };

// Atrybut aWall: x = numer przęsła okien (rośnie wzdłuż ściany), y = numer kondygnacji,
// z = styl (−1 gładka ściana lub dach, −2 świeci nocą), w = ziarno budynku.
const BAY = [1.6, 2.7, 2.9, 3.6], FLOOR = [3.6, 3.2, 3.6, 4.2];

export function buildBuildings(tile) {
  const mb = new MeshBuilder(true);
  for (const b of tile.buildings) addSolid(mb, b, tile);
  return mb.build();
}

function addSolid(mb, b, tile) {
  const seed = hash(b.g), pal = PALETTE[Math.max(0, b.s)];
  const col = calm(b.c !== undefined ? new THREE.Color(b.c) : pal[Math.floor(seed * pal.length)]);
  const roofCol = calm(b.rc !== undefined ? new THREE.Color(b.rc) : col.clone().lerp(new THREE.Color('#6f7072'), 0.6));
  const y0 = b.y0 / 100, y1 = b.y1 / 100, top = y1 - (b.rh || 0) / 100;
  const rings = b.r.map(unpack), style = b.k ? -1 : b.s, S = Math.max(0, style);
  const floors = Math.max(1, Math.round((top - y0) / FLOOR[S])), fv = (y) => ((y - y0) / Math.max(0.1, top - y0)) * floors;
  const wall = (p, q, ya, yb, ua, ub, p2 = p, q2 = q) => {
    const dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz) || 1;
    // Nachylenie ściany (tylko przekroje zmienne) z normalnej płaszczyzny.
    const n = new THREE.Vector3(dz / L, (((p[0] - p2[0]) * dz - (p[1] - p2[1]) * dx) / L) / Math.max(0.1, yb - ya), -dx / L).normalize();
    const v = (r, y, u) => mb.vert(r[0], y, r[1], n.x, n.y, n.z, col, u, fv(y), style, seed);
    const a0 = v(p, ya, ua), a1 = v(p2, yb, ua), b1 = v(q2, yb, ub), b0 = v(q, ya, ub);
    mb.tri(a0, a1, b1); mb.tri(a0, b1, b0);
  };
  rings.forEach((r, ri) => {
    const bays = fitBays(r, BAY[S]);
    r.forEach((p, i) => {
      const j = (i + 1) % r.length, [ua, ub] = bays[i];
      if (b.loft) {
        for (let k = 1; k < b.loft.length; k++) {
          const lo = unpack(b.loft[k - 1][1]), hi = unpack(b.loft[k][1]);
          wall(lo[i], lo[j], b.loft[k - 1][0] / 100, b.loft[k][0] / 100, ua, ub, hi[i], hi[j]);
        }
        return;
      }
      const iv = b.w?.[`${ri}:${i}`]?.map((v) => v / 100) ?? [y0, top];
      for (let k = 0; k < iv.length; k += 2) wall(p, r[j], iv[k], iv[k + 1], ua, ub);
    });
  });
  const flat = [0, y1, -1, seed];
  if (b.loft) polygon(mb, earcut, [unpack(b.loft.at(-1)[1])], y1, roofCol, flat);
  else if (b.rs) cap(mb, rings[0], top, y1, b.rs, roofCol, flat); else polygon(mb, earcut, rings, y1, roofCol, flat);
  detailRoof(mb, b, rings, y1, col, roofCol, seed, tile);
  if (y0 > 0) polygon(mb, earcut, rings, y0, roofCol, flat, true);
  if (b.k && y0 > 1) posts(mb, rings[0], y0, roofCol, flat);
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
    for (; k < e; k++) { const i = (start + k) % n, a = u + (c / L) * bays; c += len[i]; out[i] = [a, u + (c / L) * bays]; }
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

// Słupki pod wiatami, żeby dach nie wisiał w powietrzu.
function posts(mb, ring, y, col, e) {
  const [cx, cz] = centroid(ring);
  let px = Infinity, pz = Infinity;
  for (const [vx, vz] of ring) {
    if (Math.hypot(vx - px, vz - pz) < 4) continue;
    px = vx; pz = vz;
    const x = vx + (cx - vx) * 0.08, z = vz + (cz - vz) * 0.08, r = 0.08;
    const c = [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];
    c.forEach((p, i) => {
      const q = c[(i + 1) % 4], nx = (q[1] - p[1]) / (2 * r), nz = -(q[0] - p[0]) / (2 * r);
      const v = (w, yy) => mb.vert(w[0], yy, w[1], nx, 0, nz, col, ...e);
      const a0 = v(p, 0), a1 = v(p, y), b1 = v(q, y), b0 = v(q, 0);
      mb.tri(a0, a1, b1); mb.tri(a0, b1, b0);
    });
  }
}
