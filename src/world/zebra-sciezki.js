// Wypukłe żebra ścieżki prowadzącej dla niewidomych (tile.guide z data/sciezka.js). Z daleka zostaje sam wzór z surface.js.
import * as THREE from 'three';
import { SZER, ZEBRO } from '../data/sciezka.js';
import { propMaterial } from './parts.js';

export function buildZebra(guide) {
  if (!guide.length) return null;
  const pos = [], nor = [], col = [], idx = [], { odstep, gora, dol, h } = ZEBRO, n = Math.round(SZER / odstep), k = (dol - gora) / 2, m = Math.hypot(h, k), top = [0.37, 0.35, 0.32], side = [0.25, 0.236, 0.215];
  for (let i = 0; i < guide.length; i += 4) {
    const x = guide[i] / 100, z = guide[i + 1] / 100, a = guide[i + 2] / 1000, L = guide[i + 3] / 200, c = Math.cos(a), s = Math.sin(a);
    const strip = (t0, y0, t1, y1, nt, ny, C) => { const b = pos.length / 3; for (const [u, t, y] of [[-L, t0, y0], [L, t0, y0], [L, t1, y1], [-L, t1, y1]]) { pos.push(x + u * c - t * s, y, z + u * s + t * c); nor.push(-nt * s, ny, nt * c); col.push(...C); } idx.push(b, b + 2, b + 1, b, b + 3, b + 2); };
    for (let r = 0; r < n; r++) { const t = (r + 0.5) * odstep - SZER / 2; strip(t - dol / 2, 0, t - gora / 2, h, -h / m, k / m, side); strip(t - gora / 2, h, t + gora / 2, h, 0, 1, top); strip(t + gora / 2, h, t + dol / 2, 0, h / m, k / m, side); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeBoundingSphere();
  const o = new THREE.Mesh(g, propMaterial); o.name = 'żebra ścieżki'; o.receiveShadow = true; o.boundingSphere = g.boundingSphere; o.userData.lod = { at: 45, near: g, far: null }; return o;
}
