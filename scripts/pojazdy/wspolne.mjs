// Wspólne narzędzia tramwaju i autobusu: cięcie siatek, wybór ścian zewnętrznych i dopasowanie powierzchni.
import * as THREE from 'three';
import { weld, clean } from '../auta/narzedzia.mjs';

// Tnie siatkę płaszczyzną prostopadłą do osi: [część poniżej v, część powyżej].
export function cut(g, axis, v) {
  const p = g.attributes.position, n = g.attributes.normal, I = g.index.array, out = [[], []];
  const at = (i) => [p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)], mix = (a, b) => { const t = (v - a[axis]) / (b[axis] - a[axis]); return a.map((q, k) => q + (b[k] - q) * t); };
  for (let i = 0; i < I.length; i += 3) { const T = [at(I[i]), at(I[i + 1]), at(I[i + 2])]; for (const s of [0, 1]) { const inside = (a) => (s ? a[axis] >= v : a[axis] <= v), P = []; T.forEach((a, k) => { const b = T[(k + 1) % 3]; if (inside(a)) P.push(a); if ((a[axis] - v) * (b[axis] - v) < 0) P.push(mix(a, b)); }); for (let k = 2; k < P.length; k++) out[s].push(P[0], P[k - 1], P[k]); } }
  return out.map((l) => { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(l.flatMap((a) => a.slice(0, 3)), 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(l.flatMap((a) => a.slice(3)), 3)); o.setIndex([...l.keys()]); return weld(o, 0.9); });
}

// Model ma część ścian odwróconą na lewą stronę i podwójne poszycie. Promienie z obu stron każdego trójkąta mówią, która patrzy na zewnątrz; ścian niewidocznych z żadnej nie bierzemy.
const WAYS = [[0, 0], [0.7, 0], [0.7, 2.1], [0.7, 4.2], [0.95, 1], [0.95, 3.1], [0.95, 5.2]].map(([r, a]) => [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)]);
export function outward(g, tree, both) {
  const p = g.attributes.position, n = g.attributes.normal, I = g.index.array, P = [], N = [], v = (i) => new THREE.Vector3().fromBufferAttribute(p, i), ray = new THREE.Ray(), A = new THREE.Vector3(), B = new THREE.Vector3(), F = new THREE.Vector3();
  const free = (o, f) => { A.set(Math.abs(f.y) < 0.9 ? 0 : 1, Math.abs(f.y) < 0.9 ? 1 : 0, 0).cross(f).normalize(); B.crossVectors(f, A); ray.origin.copy(o).addScaledVector(f, 0.003); let k = 0; for (const [a, b, c] of WAYS) { ray.direction.set(0, 0, 0).addScaledVector(A, a).addScaledVector(B, b).addScaledVector(f, c); if (!tree.raycastFirst(ray, THREE.DoubleSide)) k++; } return k; };
  for (let i = 0; i < I.length; i += 3) { let T = [I[i], I[i + 1], I[i + 2]]; const q = T.map(v), f = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])); if (f.lengthSq() < 1e-14) continue; f.normalize(); F.copy(f).negate(); let a = 0, b = 0;
    for (const w of [[1, 1, 1], [8, 1, 1], [1, 8, 1], [1, 1, 8]]) { const o = new THREE.Vector3(), sum = w[0] + w[1] + w[2]; q.forEach((c, k) => o.addScaledVector(c, w[k] / sum)); a += free(o, f); if (both) b += free(o, F); }
    if (!a && !b) continue; if (b > a) { T = [T[0], T[2], T[1]]; f.negate(); }
    for (const j of T) { const m = new THREE.Vector3().fromBufferAttribute(n, j); if (m.dot(f) < 0) m.negate(); if (m.lengthSq() < 0.5) m.copy(f); P.push(...v(j).toArray()); N.push(...m.toArray()); } }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setIndex([...Array(P.length / 3).keys()]); return P.length ? weld(o, 0.9) : null;
}
export const wall = (w, h, d, x, y, z) => clean(new THREE.BoxGeometry(w, h, d).translate(x, y, z)); // zaślepka: końce członu i jezdnia, żeby promienie nie uciekały przez otwarte przeguby

// Najmniejsze kwadraty: rows = [[wiersz, wartość]].
export function solve(rows) { const n = rows[0][0].length, M = Array.from({ length: n }, () => new Float64Array(n + 1)); for (const [r, x] of rows) for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) M[i][j] += r[i] * r[j]; M[i][n] += r[i] * x; } for (let i = 0; i < n; i++) M[i][i] += 1e-9;
  for (let i = 0; i < n; i++) { let p = i; for (let j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j; [M[i], M[p]] = [M[p], M[i]]; for (let j = 0; j < n; j++) if (j !== i) { const f = M[j][i] / M[i][i]; for (let k = i; k <= n; k++) M[j][k] -= f * M[i][k]; } } return M.map((r, i) => r[n] / r[i]); }
