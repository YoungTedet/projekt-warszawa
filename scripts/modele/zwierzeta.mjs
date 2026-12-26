// Wrona i kot z pobranych modeli (CC BY, docs/modele.md): node scripts/modele/zwierzeta.mjs <folder z GLB> → src/people/wrona-dane.js, public/modele/kot.dat
// Barwa z tekstury siedzi w wierzchołkach. Kot ma w pliku kości i sześciosekundowy ruch: zapisujemy gotowe położenia punktów w 24 klatkach (raz na 0,25 s).
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import * as THREE from 'three';
import { MeshoptSimplifier } from 'meshoptimizer';
import { readGlb, clean, weld, simplify, joined, box, tris } from '../auta/narzedzia.mjs';
await MeshoptSimplifier.ready; const R = process.argv[2];

function open(file) {
  const b = readFileSync(`${R}/${file}`), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n), T = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, C = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const get = (i) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], A = T[a.componentType], c = C[a.type], z = A.BYTES_PER_ELEMENT, st = v.byteStride || c * z, o = (v.byteOffset || 0) + (a.byteOffset || 0), r = new A(a.count * c), d = new DataView(bin.buffer, bin.byteOffset), f = { 1: 'getUint8', 2: 'getUint16', 4: A === Float32Array ? 'getFloat32' : 'getUint32' }[z]; for (let k = 0; k < a.count; k++) for (let q = 0; q < c; q++) r[k * c + q] = d[f](o + k * st + q * z, true); return r; };
  const image = (mat, s = 128) => { const t = j.materials[mat].pbrMetallicRoughness?.baseColorTexture; if (!t) return null; const v = j.bufferViews[j.images[j.textures[t.index].source].bufferView]; return { s, px: execFileSync('ffmpeg', ['-v', 'error', '-i', 'pipe:0', '-vf', `scale=${s}:${s}:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'], { input: bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength) }) }; };
  return { j, get, image };
}
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const look = (I, u, v) => { if (!I) return [0.02, 0.02, 0.02]; const w = (q) => Math.min(I.s - 1, Math.floor((q - Math.floor(q)) * I.s)), k = (w(v) * I.s + w(u)) * 3; return [lin(I.px[k]), lin(I.px[k + 1]), lin(I.px[k + 2])]; };
const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');

// Wrona: przód +z → +x, długość jak gołąb (34 cm), bo dzieli z nim shader; w grze jest powiększana. Ogon w pliku wisi niżej niż łapy, więc całość pochylamy o 9°.
{ const I = open('crow.glb').image(0), g = joined(readGlb(`${R}/crow.glb`).map((m) => clean(m.g, true))).rotateY(Math.PI / 2).rotateZ(-0.16), B = box(g), k = 0.34 / (B.max.x - B.min.x); g.translate(-(B.max.x + B.min.x) / 2, -B.min.y, 0).scale(k, k, k);
  let q = 800 / tris(g), o; for (let i = 0; i < 9; i++) { o = simplify(g.clone(), q, 0.02, { lock: false, soft: true }); if (tris(o) < 880) break; q *= 0.8; }
  const p = o.attributes.position, n = p.count, u = o.attributes.uv, c = new Uint8Array(n * 3); for (let i = 0; i < n; i++) c.set(look(I, u.getX(i), u.getY(i)).map((v) => Math.round(Math.sqrt(v) * 255)), i * 3);
  const D = { p: b64(Int16Array.from(p.array, (v) => Math.round(v * 5e4))), n: b64(Int8Array.from(o.attributes.normal.array, (v) => Math.round(v * 127))), c: b64(c), i: b64(Uint16Array.from(o.index.array)) };
  console.log('wrona', tris(o), 'z', tris(g), box(o)); writeFileSync(new URL('../../src/people/wrona-dane.js', import.meta.url), `// Plik generowany: node scripts/modele/zwierzeta.mjs. Autor i licencja (CC BY 4.0): docs/modele.md. base64 { p: 0,02 mm, n, c: pierwiastek barwy, i }.\nexport const WRONA = ${JSON.stringify(D)};\n`); }

// Kot
{ const { j, get, image } = open('an_animated_cat.glb'), A = j.animations[0], N = j.nodes, up = new Map(); N.forEach((q, i) => (q.children ?? []).forEach((c) => up.set(c, i)));
  const base = N.map((q) => { const m = new THREE.Matrix4(), t = new THREE.Vector3(), r = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1); if (q.matrix) m.fromArray(q.matrix).decompose(t, r, s); else { t.fromArray(q.translation ?? [0, 0, 0]); r.fromArray(q.rotation ?? [0, 0, 0, 1]); s.fromArray(q.scale ?? [1, 1, 1]); } return { t, r, s }; });
  const ch = A.channels.map((c) => { const s = A.samplers[c.sampler]; return { node: c.target.node, path: c.target.path, T: get(s.input), V: get(s.output) }; });
  const pose = (time) => { const L = base.map((q) => ({ t: q.t.clone(), r: q.r.clone(), s: q.s.clone() })); for (const c of ch) { let k = 0; while (k < c.T.length - 2 && c.T[k + 1] < time) k++; const e = c.T.length > 1 ? Math.min(1, Math.max(0, (time - c.T[k]) / (c.T[k + 1] - c.T[k]))) : 0, K = Math.min(k + 1, c.T.length - 1); if (c.path === 'rotation') L[c.node].r.fromArray(c.V, k * 4).slerp(new THREE.Quaternion().fromArray(c.V, K * 4), e); else if (c.path !== 'weights') L[c.node][c.path[0]].fromArray(c.V, k * 3).lerp(new THREE.Vector3().fromArray(c.V, K * 3), e); }
    const W = [], world = (i) => (W[i] ??= (() => { const m = new THREE.Matrix4().compose(L[i].t, L[i].r, L[i].s); return up.has(i) ? m.premultiply(world(up.get(i))) : m; })()); N.forEach((_, i) => world(i)); return W; };
  const FR = 24, W = Array.from({ length: FR }, (_, f) => pose((f / FR) * 6)), P = Array.from({ length: FR }, () => []), C = [], X = [], v = new THREE.Vector3(), o = new THREE.Vector3(), m4 = new THREE.Matrix4();
  N.forEach((q, ni) => { if (q.mesh === undefined) return; const skin = q.skin !== undefined ? j.skins[q.skin] : null, inv = skin && get(skin.inverseBindMatrices), M = skin && W.map((w) => skin.joints.map((b, i) => new THREE.Matrix4().multiplyMatrices(w[b], m4.fromArray(inv, i * 16))));
    for (const p of j.meshes[q.mesh].primitives) { const pos = get(p.attributes.POSITION), uv = p.attributes.TEXCOORD_0 !== undefined && get(p.attributes.TEXCOORD_0), J = skin && get(p.attributes.JOINTS_0), G = skin && get(p.attributes.WEIGHTS_0), I = image(p.material), ix = get(p.indices), key = new Map(), to = [], gk = p.attributes.WEIGHTS_0 !== undefined && G instanceof Float32Array ? 1 : 255; if (/93/.test(j.materials[p.material].name)) continue; // wąsy to przezroczyste paski
      for (let i = 0; i < pos.length / 3; i++) { const k = `${pos[i * 3].toFixed(3)},${pos[i * 3 + 1].toFixed(3)},${pos[i * 3 + 2].toFixed(3)}`; if (key.has(k)) { to.push(key.get(k)); continue; } const id = C.length; key.set(k, id); to.push(id); C.push(uv ? look(I, uv[i * 2], uv[i * 2 + 1]) : [0.02, 0.02, 0.02]);
        for (let f = 0; f < FR; f++) { v.fromArray(pos, i * 3); if (skin) { o.set(0, 0, 0); let s = 0; for (let b = 0; b < 4; b++) { const g = G[i * 4 + b] / gk; if (g) { s += g; o.addScaledVector(v.clone().applyMatrix4(M[f][J[i * 4 + b]]), g); } } o.divideScalar(s || 1); } else o.copy(v).applyMatrix4(W[f][ni]); P[f].push(o.x, o.y, o.z); } }
      for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => to[ix[i + k]]); if (a !== b && b !== c && a !== c) X.push(a, b, c); } } });
  const p0 = Float32Array.from(P[0]), ix = new Uint32Array(X), size = MeshoptSimplifier.getScale(p0, 3), [S] = MeshoptSimplifier.simplify(ix, p0, 3, 1100 * 3, 0.03, ['Prune']); console.log('kot', S.length / 3, 'z', X.length / 3, 'rozmiar', size);
  const used = new Map(), I2 = Array.from(S, (i) => { if (!used.has(i)) used.set(i, used.size); return used.get(i); }), id = [...used.keys()], lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (const F of P) for (const i of id) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], F[i * 3 + k]); hi[k] = Math.max(hi[k], F[i * 3 + k]); } console.log('zasięg', lo, hi);
  const K = 0.4 / (hi[1] - lo[1]), cx = (lo[0] + hi[0]) / 2, cz = (lo[2] + hi[2]) / 2, out = new Int16Array(FR * id.length * 3); P.forEach((F, f) => id.forEach((i, n) => out.set([F[i * 3] - cx, F[i * 3 + 1] - lo[1], F[i * 3 + 2] - cz].map((q) => Math.round(q * K * 1e4)), (f * id.length + n) * 3)));
  const c = Uint8Array.from(id.flatMap((i) => C[i].map((q) => Math.round(Math.sqrt(q) * 255)))), pad = Buffer.alloc((4 - ((out.byteLength + c.length) % 2)) % 2), z = gzipSync(Buffer.concat([Buffer.from(Uint32Array.of(FR, id.length, I2.length).buffer), Buffer.from(out.buffer), Buffer.from(Uint16Array.from(I2).buffer), Buffer.from(c), pad]), { level: 9 }); writeFileSync(new URL('../../public/modele/kot.dat', import.meta.url), z); console.log('kot.dat', id.length, 'punktów', Math.round(z.length / 1024), 'KB'); }
