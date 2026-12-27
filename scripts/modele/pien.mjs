// Powalony pień, pniak i polana ze skanów Poly Haven (CC0, docs/modele.md): node scripts/modele/pien.mjs <folder ze skanami> <folder roboczy> → public/modele/pien.dat
// Folder ze skanami: dead_tree_trunk i tree_stump_01 w wersji glTF 1k (plik .gltf, .bin i textures/*_diff_1k.jpg). Potem scripts/modele/pien.py składa teksturę.
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import * as THREE from 'three';
import { simplify, joined, tris, treeOf, shade } from '../auta/narzedzia.mjs';
const [, , D, OUT] = process.argv, W = 1024, H = 2048; // atlas: pień 0–1024, pniak 768 × 768 pod nim, obok niego słoje 256 × 256

function skan(n) {
  const j = JSON.parse(readFileSync(`${D}/${n}_1k.gltf`)), b = readFileSync(`${D}/${n}.bin`), p = j.meshes[0].primitives[0], g = new THREE.BufferGeometry();
  const get = (i) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], c = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type], T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType], o = b.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0); return new THREE.BufferAttribute(new T(b.buffer.slice(o, o + a.count * c * T.BYTES_PER_ELEMENT)), c); };
  g.setAttribute('position', get(p.attributes.POSITION)); g.setAttribute('normal', get(p.attributes.NORMAL)); g.setAttribute('uv', get(p.attributes.TEXCOORD_0)); g.setIndex(get(p.indices)); return g;
}
// Najmniejsze kwadraty: y ≈ suma c[i] · f[i](p).
function dopasuj(pts, f, y) {
  const n = f.length, A = Array.from({ length: n }, () => new Float64Array(n + 1)); for (const p of pts) { const v = f.map((q) => q(p)), t = y(p); for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) A[i][j] += v[i] * v[j]; A[i][n] += v[i] * t; } }
  for (let i = 0; i < n; i++) { let k = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[k][i])) k = r; [A[i], A[k]] = [A[k], A[i]]; for (let r = 0; r < n; r++) if (r !== i) { const q = A[r][i] / A[i][i]; for (let c = i; c <= n; c++) A[r][c] -= q * A[i][c]; } }
  const c = A.map((r, i) => r[n] / r[i]); return (p) => c.reduce((s, q, i) => s + q * f[i](p), 0);
}
// Przesuwa wierzchołki funkcją i liczy normalne od nowa, wspólne dla punktów w tym samym miejscu (szwy tekstury zostają gładkie). Spód poniżej ziemi znika: ziemia w grze niczego nie zasłania.
function ksztalt(g, f) {
  const p = g.attributes.position, at = new Map(), id = new Int32Array(p.count); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 2e4)).join(); if (!at.has(k)) at.set(k, at.size); id[i] = at.get(k); }
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(p.getX(i), p.getY(i), p.getZ(i)));
  const N = Array.from({ length: at.size }, () => new THREE.Vector3()), I = [], v = [0, 1, 2].map(() => new THREE.Vector3()); for (let t = 0; t < g.index.count; t += 3) { const q = [0, 1, 2].map((k) => g.index.getX(t + k)); q.forEach((i, k) => v[k].fromBufferAttribute(p, i)); if (v.every((a) => a.y <= 0)) continue; I.push(...q); const n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])); for (const i of q) N[id[i]].add(n); }
  for (let i = 0; i < p.count; i++) { p.setY(i, Math.max(0, p.getY(i))); const n = N[id[i]].normalize(); g.attributes.normal.setXYZ(i, n.x, n.y, n.z); } g.setIndex(I); return g;
}
const uvDo = (g, x, y, w, h) => { const t = g.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, (x + Math.min(1, Math.max(0, t.getX(i))) * w) / W, (y + Math.min(1, Math.max(0, t.getY(i))) * h) / H); return g; };
const proste = (g, cele, err) => cele.map((n, k) => { let q = n / tris(g), o; for (let i = 0; i < 9; i++) { o = simplify(g.clone(), q, err[k], { lock: false, soft: true }); if (tris(o) < n * 1.1) break; q *= 0.8; } return o; });

// Pień: długość 1 (skala w grze z punktów a i b), wierzch na 0,5 m, szerokość ok. 0,48 m, złamany koniec od strony −x. Łuk skanu jest wyprostowany, bo krawędź do ślizgu i kolizja są proste.
const P = skan('dead_tree_trunk'), pa = P.attributes.position.array, X0 = -1.539, X1 = 1.512, plastry = []; for (let x = -1.2; x < 1.45; x += 0.05) { const y = [], z = []; for (let i = 0; i < pa.length; i += 3) if (Math.abs(pa[i] - x) < 0.04) { y.push(pa[i + 1]); z.push(pa[i + 2]); } y.sort((a, b) => a - b); z.sort((a, b) => a - b); const c = (l, k) => l[Math.floor((l.length - 1) * k)]; plastry.push([x, c(y, 0.03), c(y, 0.97), (c(z, 0.03) + c(z, 0.97)) / 2]); }
const st = [() => 1, (q) => q[0], (q) => q[0] ** 2, (q) => q[0] ** 3], dol = dopasuj(plastry, st.slice(0, 3), (q) => q[1]), gora = dopasuj(plastry, st.slice(0, 3), (q) => q[2]), bok = dopasuj(plastry, st, (q) => q[3]);
const pien = uvDo(ksztalt(P, (x, y, z) => { const a = dol([x]), b = gora([x]), h = -0.03 + (y - a) / (b - a) * 0.525; return [(x - X0) / (X1 - X0) * 6.7 - 3.35, Math.min(h, 0.495 + (h - 0.495) * 0.35), (z - bok([x])) * 2.15]; }), 0, 0, 1024, 1024);
// Pniak: ściółka wokół spłaszczona do ziemi, wierzch na 0,42 m, promień pnia ok. 0,3 m.
const S = skan('tree_stump_01'), sa = S.attributes.position.array, brzeg = []; for (let i = 0; i < sa.length; i += 3) { const r = Math.hypot(sa[i], sa[i + 2]); if (r > 0.5) brzeg.push([sa[i], sa[i + 1], sa[i + 2], r]); }
const grunt = dopasuj(brzeg, [() => 1, (q) => q[3], (q) => q[0], (q) => q[2]], (q) => q[1]), R0 = 0.4, Y0 = 0.09;
const pniak = uvDo(ksztalt(S, (x, y, z) => { const r = Math.hypot(x, z), t = Math.min(1, Math.max(0, (r - R0) / 0.14)), k = t * t * (3 - 2 * t), d = Y0 * (1 - k) + (grunt([x, y, z, r]) + 0.02) * k; return [x + 0.03, (y - d) * (1.46 - 0.5 * k) - Math.max(0, r - 0.52) * 0.25, z - 0.02]; }), 0, 1024, 768, 768);
// Polana: trzy kloce 1,1 m z korą ze skanu pnia i narysowanymi słojami na końcach.
const los = (i) => { const q = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return q - Math.floor(q); };
function kloc(u, y, v, a, r, nr, n, m) {
  const o = { P: [], N: [], T: [], I: [] }, c = Math.cos(a), s = Math.sin(a), pt = (x, yy, z) => [u + x * c - z * s, Math.max(0, y + yy), v + x * s + z * c], add = (p, q, t) => { o.P.push(...p); o.N.push(q[0] * c - q[2] * s, q[1], q[0] * s + q[2] * c); o.T.push(t[0] / W, t[1] / H); return o.P.length / 3 - 1; };
  const R = (i, k) => r * (1 + 0.1 * (los(nr * 7 + (k % n)) - 0.5) + 0.07 * (los(nr * 31 + i * 5 + (k % n)) - 0.5) - 0.05 * (i / m)), L = 0.55 - 0.03 * los(nr), G = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, k) => { const t = (k / n) * 6.28318 + nr, x = -L + (2 * L * i) / m, q = R(i, k); return add(pt(x, Math.sin(t) * q, Math.cos(t) * q), [0, Math.sin(t), Math.cos(t)], [392 + (560 * i) / m, 60 + ((nr * 53) % 90) + (220 * Math.abs((k / n) * 2 - 1))]); }));
  for (let i = 0; i < m; i++) for (let k = 0; k < n; k++) { const [A, B, C, E] = [G[i][k], G[i + 1][k], G[i + 1][k + 1], G[i][k + 1]]; o.I.push(A, B, C, A, C, E); }
  for (const z of [-1, 1]) { const x = z * L, mid = add(pt(x, 0, 0), [z, 0, 0], [896, 1152]), K = Array.from({ length: n + 1 }, (_, k) => { const t = (k / n) * 6.28318 + nr, q = R(z < 0 ? 0 : m, k); return add(pt(x, Math.sin(t) * q, Math.cos(t) * q), [z, 0, 0], [896 + Math.cos(t + nr) * 118, 1152 + Math.sin(t + nr) * 118]); }); for (let k = 0; k < n; k++) o.I.push(mid, ...(z > 0 ? [K[k + 1], K[k]] : [K[k], K[k + 1]])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.T, 2)); g.setIndex(o.I); return g;
}
const polana = [[12, 5], [8, 2], [6, 1]].map(([n, m]) => joined([[0, 0.1, -0.12, 0], [0.05, 0.1, 0.1, 0.03], [-0.02, 0.27, 0, -0.02]].map(([u, y, v, a], i) => kloc(u, y, v, a, 0.1, i + 1, n, m))));

// Cień z zagłębień wpalony w atlas: rasteryzacja pełnych skanów w układzie tekstury.
const cien = new Uint8Array(W * H).fill(255), znak = new Uint8Array(W * H); for (const g of [pien, pniak]) {
  const A = shade(g, treeOf([g]), 32, 0.45), T = g.attributes.uv; for (let t = 0; t < g.index.count; t += 3) { const q = [0, 1, 2].map((k) => g.index.getX(t + k)), [a, b, c] = q.map((i) => [T.getX(i) * W, T.getY(i) * H, A[i]]), ar = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (!ar) continue;
    for (let y = Math.floor(Math.min(a[1], b[1], c[1])); y <= Math.max(a[1], b[1], c[1]); y++) for (let x = Math.floor(Math.min(a[0], b[0], c[0])); x <= Math.max(a[0], b[0], c[0]); x++) { const l = ((x + 0.5 - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y + 0.5 - a[1])) / ar, m = ((b[0] - a[0]) * (y + 0.5 - a[1]) - (x + 0.5 - a[0]) * (b[1] - a[1])) / ar; if (l < -0.3 || m < -0.3 || l + m > 1.3 || x < 0 || y < 0 || x >= W || y >= H) continue; const i = y * W + x, w = l >= 0 && m >= 0 && l + m <= 1 ? 2 : 1; if (znak[i] > w) continue; znak[i] = w; cien[i] = Math.max(0, Math.min(255, 255 * (a[2] + (b[2] - a[2]) * l + (c[2] - a[2]) * m))); } } }
writeFileSync(`${OUT}/pien-cien.raw`, cien);

// Zapis w formacie spoty.dat (docs/spoty-modele.md).
const modele = { pien: proste(pien, [9000, 2600, 520], [0.012, 0.03, 0.08]), pniak: proste(pniak, [3000, 1000, 240], [0.012, 0.03, 0.08]), polana }, head = {}, blok = []; let at = 0; const put = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - (b.length % 4)) % 4, o = at; blok.push(b, Buffer.alloc(pad)); at += b.length + pad; return o; };
for (const [k, L] of Object.entries(modele)) { const q = 1.5e-4, B = new THREE.Box3().setFromBufferAttribute(L[0].attributes.position), r = (v) => v.toArray().map((a) => +a.toFixed(3)); head[k] = { q, min: r(B.min), max: r(B.max), lod: L.map((g) => { const n = g.attributes.position.count, f = (a, m, T) => T.from(a, (v) => Math.round(v * m)); return { v: n, i: g.index.count, p: put(f(g.attributes.position.array, 1 / q, Int16Array)), n: put(f(g.attributes.normal.array, 127, Int8Array)), u: put(f(g.attributes.uv.array, 65535, Uint16Array)), x: put(Uint16Array.from(g.index.array)) }; }) }; console.log(k, L.map(tris), head[k].min, head[k].max); }
let h = Buffer.from(JSON.stringify(head)); h = Buffer.concat([h, Buffer.alloc((4 - (h.length % 4)) % 4, 32)]); const n = Buffer.alloc(4); n.writeUInt32LE(h.length); const out = gzipSync(Buffer.concat([n, h, ...blok]), { level: 9 }); writeFileSync(new URL('../../public/modele/pien.dat', import.meta.url), out); console.log('pien.dat', out.length);
