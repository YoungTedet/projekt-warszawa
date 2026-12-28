// Posąg na lawecie (spot „Posąg do konserwacji”) ze skanu Gothic Statue z Poly Haven (CC0, docs/spoty40-b-modele.md): node scripts/modele/spoty40-b-posag.mjs <folder ze skanem> <folder roboczy> → public/modele/spoty40-b-posag.dat
// Folder ze skanem: gothic_statue w wersji glTF 1k (.gltf, .bin i textures/). Potem scripts/modele/spoty40-b-posag.py składa teksturę. Wzór: pien.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import * as THREE from 'three';
import { simplify, tris, treeOf, shade } from '../auta/narzedzia.mjs';
const [, , D, OUT] = process.argv, B0 = 1024, POCHYL = (10 * Math.PI) / 180;
const j = JSON.parse(readFileSync(`${D}/gothic_statue_1k.gltf`)), b = readFileSync(`${D}/gothic_statue.bin`), pr = j.meshes[0].primitives[0], g = new THREE.BufferGeometry();
const get = (i) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], c = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type], T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType], o = b.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0); return new THREE.BufferAttribute(new T(b.buffer.slice(o, o + a.count * c * T.BYTES_PER_ELEMENT)), c); };
g.setAttribute('position', get(pr.attributes.POSITION)); g.setAttribute('normal', get(pr.attributes.NORMAL)); g.setAttribute('uv', get(pr.attributes.TEXCOORD_0)); g.setIndex(get(pr.indices));
// Kładziemy posąg na boku: głowa w stronę +x, twarz w stronę +z, brzeg podstawy na dole, ramię pochylone ku poduszkom. Dół modelu na y = 0.
const c = Math.cos(POCHYL), s = Math.sin(POCHYL), obrot = ([X, Y, Z]) => [Y * c - X * s, -X * c - Y * s, Z], p = g.attributes.position, n = g.attributes.normal; let dol = 9;
for (let i = 0; i < p.count; i++) { const q = obrot([p.getX(i), p.getY(i), p.getZ(i)]); dol = Math.min(dol, q[1]); p.setXYZ(i, ...q); n.setXYZ(i, ...obrot([n.getX(i), n.getY(i), n.getZ(i)])); }
g.computeBoundingBox(); const m = g.boundingBox.getCenter(new THREE.Vector3()); for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) - m.x, p.getY(i) - dol, p.getZ(i) - m.z);
const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, Math.min(1, Math.max(0, uv.getX(i))), Math.min(1, Math.max(0, uv.getY(i))));

// Cień z zagłębień w układzie tekstury; składa go z resztą spoty40-b-posag.py.
const cien = new Uint8Array(B0 * B0).fill(255), znak = new Uint8Array(B0 * B0), A = shade(g, treeOf([g]), 40, 0.4); for (let t = 0; t < g.index.count; t += 3) { const [a, d, e] = [0, 1, 2].map((k) => { const i = g.index.getX(t + k); return [uv.getX(i) * B0, uv.getY(i) * B0, A[i]]; }), ar = (d[0] - a[0]) * (e[1] - a[1]) - (e[0] - a[0]) * (d[1] - a[1]); if (!ar) continue;
  for (let y = Math.max(0, Math.floor(Math.min(a[1], d[1], e[1])) - 2); y <= Math.min(B0 - 1, Math.max(a[1], d[1], e[1]) + 2); y++) for (let x = Math.max(0, Math.floor(Math.min(a[0], d[0], e[0])) - 2); x <= Math.min(B0 - 1, Math.max(a[0], d[0], e[0]) + 2); x++) { const l = ((x + 0.5 - a[0]) * (e[1] - a[1]) - (e[0] - a[0]) * (y + 0.5 - a[1])) / ar, k = ((d[0] - a[0]) * (y + 0.5 - a[1]) - (x + 0.5 - a[0]) * (d[1] - a[1])) / ar; if (l < -0.4 || k < -0.4 || l + k > 1.4) continue; const i = y * B0 + x, w = l >= 0 && k >= 0 && l + k <= 1 ? 2 : 1; if (znak[i] > w) continue; znak[i] = w; cien[i] = Math.max(0, Math.min(255, 255 * (a[2] + (d[2] - a[2]) * l + (e[2] - a[2]) * k))); } }
writeFileSync(`${OUT}/posag-cien.raw`, cien);

const proste = (cele, err) => cele.map((k, i) => { let q = k / tris(g), o; for (let r = 0; r < 9; r++) { o = simplify(g.clone(), q, err[i], { lock: false, soft: true }); if (tris(o) < k * 1.1) break; q *= 0.8; } return o; }), L = proste([10000, 3000, 650], [0.01, 0.045, 0.3]);
const head = {}, blok = []; let at = 0; const put = (a) => { const q = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - (q.length % 4)) % 4, o = at; blok.push(q, Buffer.alloc(pad)); at += q.length + pad; return o; }, q = 1e-4, B = new THREE.Box3().setFromBufferAttribute(L[0].attributes.position), r = (v) => v.toArray().map((a) => +a.toFixed(3)), f = (a, k, T) => T.from(a, (v) => Math.round(v * k));
head.posag = { q, min: r(B.min), max: r(B.max), lod: L.map((o) => ({ v: o.attributes.position.count, i: o.index.count, p: put(f(o.attributes.position.array, 1 / q, Int16Array)), n: put(f(o.attributes.normal.array, 127, Int8Array)), u: put(f(o.attributes.uv.array, 65535, Uint16Array)), x: put(Uint16Array.from(o.index.array)) })) }; console.log('posag', tris(g), '→', L.map(tris), head.posag.min, head.posag.max);
let h = Buffer.from(JSON.stringify(head)); h = Buffer.concat([h, Buffer.alloc((4 - (h.length % 4)) % 4, 32)]); const len = Buffer.alloc(4); len.writeUInt32LE(h.length); const out = gzipSync(Buffer.concat([len, h, ...blok]), { level: 9 }); writeFileSync(new URL('../../public/modele/spoty40-b-posag.dat', import.meta.url), out); console.log('spoty40-b-posag.dat', out.length);
