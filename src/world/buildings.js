import * as THREE from 'three';
import earcut from 'earcut';
import { MeshBuilder, polygon } from './geometry.js';
import { unpack } from '../data/load.js';
import { centroid } from '../geo/polygon.js';

const PALETTE = [
  ['#8fa3b0', '#7f95a6', '#9aabb3', '#86999f'], // szkło
  ['#d8cdb8', '#cfc3b0', '#d9d2c5', '#c9b79f', '#bfb8ad', '#d4bfa3'], // tynk
  ['#b9b2a4', '#a9a498', '#c4bba9', '#b0a896'], // kamień
  ['#c2c4c4', '#aeb4b8', '#cbc6bd'], // handel
].map((l) => l.map((c) => new THREE.Color(c)));

export const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return ((h >>> 0) % 9973) / 9973; };

// Atrybut aWall: x = metry wzdłuż ściany, y = metry od ziemi, z = styl (−1 = dach), w = ziarno budynku.
export function buildBuildings(tile, skipGroups) {
  const mb = new MeshBuilder(true);
  for (const b of tile.buildings) if (!skipGroups.has(b.g)) addSolid(mb, b);
  return mb.build();
}

function addSolid(mb, b) {
  const seed = hash(b.g), pal = PALETTE[b.s];
  const col = b.c !== undefined ? new THREE.Color(b.c) : pal[Math.floor(seed * pal.length)];
  const roofCol = b.rc !== undefined ? new THREE.Color(b.rc) : col.clone().lerp(new THREE.Color('#6f7072'), 0.6);
  const y0 = b.y0 / 100, y1 = b.y1 / 100, top = y1 - (b.rh || 0) / 100;
  const rings = b.r.map(unpack), style = b.k ? -1 : b.s;
  rings.forEach((r, ri) => {
    let u = 0;
    r.forEach((p, i) => {
      const q = r[(i + 1) % r.length], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz);
      const iv = b.w?.[`${ri}:${i}`]?.map((v) => v / 100) ?? [y0, top];
      for (let k = 0; k < iv.length; k += 2) {
        const v = (x, y, z, uu) => mb.vert(x, y, z, dz / L, 0, -dx / L, col, uu, y, style, seed);
        const a0 = v(p[0], iv[k], p[1], u), a1 = v(p[0], iv[k + 1], p[1], u), b1 = v(q[0], iv[k + 1], q[1], u + L), b0 = v(q[0], iv[k], q[1], u + L);
        mb.tri(a0, a1, b1); mb.tri(a0, b1, b0);
      }
      u += L;
    });
  });
  const flat = [0, y1, -1, seed];
  if (b.rs) cap(mb, rings[0], top, y1, b.rs, roofCol, flat); else polygon(mb, earcut, rings, y1, roofCol, flat);
  if (y0 > 0) polygon(mb, earcut, rings, y0, roofCol, flat, true);
  if (b.k && y0 > 1) posts(mb, rings[0], y0, roofCol, flat);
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
