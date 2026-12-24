// Modele z Poly Haven (CC0) dla sceny na patelni → public/data/patelnia.bin: siatki z kolorem w wierzchołkach, bez tekstur.
// Wejście: robocze/patelnia/polyhaven/<model>/ (gltf 1k, poza gitem). Teksturę koloru dekoduje python3 z PIL. Uruchomienie: node scripts/patelnia-modele.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as THREE from 'three';
import { SimplifyModifier } from 'three/addons/modifiers/SimplifyModifier.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const DIR = 'robocze/patelnia/polyhaven', LIST = [['flower_gazania', ['c', 'e', 'f'], 0], ['croissant', null, 0.86], ['plastic_monobloc_chair_01', null, 0]]; // [model, warianty, ile wierzchołków usunąć]
const TYPE = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, head = [], parts = []; let at = 0;
for (const [model, only, cut] of LIST) {
  const g = JSON.parse(readFileSync(`${DIR}/${model}/${model}.gltf`)), bin = readFileSync(`${DIR}/${model}/${g.buffers[0].uri}`), img = `${DIR}/${model}/textures/${model}_diff_1k.jpg`, SZ = 512;
  const px = execFileSync('python3', ['-c', 'import sys;from PIL import Image;sys.stdout.buffer.write(Image.open(sys.argv[1]).convert("RGB").resize((512,512),Image.BOX).tobytes())', img], { maxBuffer: 1e7 });
  const read = (i) => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], T = TYPE[a.componentType], n = N[a.type], o = new T(a.count * n), step = v.byteStride ?? n * T.BYTES_PER_ELEMENT, D = new DataView(bin.buffer, bin.byteOffset); for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) { const q = (v.byteOffset ?? 0) + (a.byteOffset ?? 0) + k * step + c * T.BYTES_PER_ELEMENT; o[k * n + c] = T === Float32Array ? D.getFloat32(q, true) : T === Uint32Array ? D.getUint32(q, true) : T === Uint16Array ? D.getUint16(q, true) : D.getUint8(q); } return o; };
  for (const node of g.nodes) {
    const tag = node.name.match(/_([a-z])_LOD0$/)?.[1]; if (node.mesh === undefined || (only && !only.includes(tag))) continue; const p = g.meshes[node.mesh].primitives[0]; let G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.BufferAttribute(read(p.attributes.POSITION), 3)); G.setAttribute('normal', new THREE.BufferAttribute(read(p.attributes.NORMAL), 3)); const uv = read(p.attributes.TEXCOORD_0), c = new Float32Array((uv.length / 2) * 3), w = (v) => Math.min(SZ - 1, Math.floor((v - Math.floor(v)) * SZ));
    for (let i = 0; i < uv.length / 2; i++) { const o = (w(uv[i * 2 + 1]) * SZ + w(uv[i * 2])) * 3; for (let k = 0; k < 3; k++) c[i * 3 + k] = px[o + k] / 255; } G.setAttribute('color', new THREE.BufferAttribute(c, 3)); G.setIndex(new THREE.BufferAttribute(read(p.indices), 1));
    G.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(), new THREE.Quaternion(...(node.rotation ?? [0, 0, 0, 1])), new THREE.Vector3(...(node.scale ?? [1, 1, 1]))));
    if (cut) { const B = new THREE.BufferGeometry(); B.setAttribute('position', G.attributes.position); B.setAttribute('color', G.attributes.color); B.setIndex(G.index); const q = mergeVertices(B, 1e-5); G = await new SimplifyModifier().modify(q, Math.floor(q.attributes.position.count * cut)); G.computeVertexNormals(); }
    const P = G.attributes.position, M = G.attributes.normal, K = G.attributes.color, n = P.count, I = G.index, out = Buffer.alloc(n * 12 + I.count * 2); G.computeBoundingBox(); const b = G.boundingBox;
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { out.writeInt16LE(Math.round(P.getComponent(i, k) * 10000), i * 6 + k * 2); out.writeInt8(Math.round(Math.max(-1, Math.min(1, M.getComponent(i, k))) * 127), n * 6 + i * 3 + k); out.writeUInt8(Math.round(Math.max(0, Math.min(1, K.getComponent(i, k))) * 255), n * 9 + i * 3 + k); } } for (let i = 0; i < I.count; i++) out.writeUInt16LE(I.getX(i), n * 12 + i * 2);
    head.push({ id: tag ? `${model}_${tag}` : model, n, i: I.count, at }); at += out.length; parts.push(out); console.log(head.at(-1).id, n, 'wierzchołków', I.count / 3, 'trójkątów', [b.min, b.max].map((v) => v.toArray().map((q) => q.toFixed(3)).join(' ')).join(' | '));
  }
}
const H = Buffer.from(JSON.stringify(head).padEnd(1020)); if (H.length > 1020) throw new Error('nagłówek za długi'); writeFileSync('public/data/patelnia.bin', Buffer.concat([Buffer.from('PAT1'), H, ...parts])); console.log(((1024 + at) / 1024).toFixed(0), 'KB');
