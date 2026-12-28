// node scripts/modele/szachy.mjs <folder chess_set/1k z Poly Haven> → public/modele/szachy.dat (sześć figur i plansza); obrazy robi szachy.py
// Model „Chess Set” z polyhaven.com/a/chess_set, CC0. Białe i czarne figury mają tę samą siatkę i to samo ułożenie obrazu, więc w pliku są raz.
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import * as THREE from 'three';
import { clean, simplify, tris } from '../auta/narzedzia.mjs';

const dir = process.argv[2], J = JSON.parse(readFileSync(`${dir}/chess_set_1k.gltf`)), B = readFileSync(`${dir}/chess_set.bin`);
const tab = (i) => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], o = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), n = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type] * a.count, T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType]; return new T(B.buffer.slice(B.byteOffset + o, B.byteOffset + o + n * T.BYTES_PER_ELEMENT)); };
const wez = (nazwa) => { const p = J.meshes[J.nodes.find((n) => n.name === nazwa).mesh].primitives[0], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(tab(p.attributes.POSITION), 3)); g.setAttribute('normal', new THREE.BufferAttribute(tab(p.attributes.NORMAL), 3)); g.setAttribute('uv', new THREE.BufferAttribute(tab(p.attributes.TEXCOORD_0), 2)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(tab(p.indices)), 1)); return clean(g, true); };
// Ile trójkątów zostaje: z bliska widać planszę z pół metra, więc obrys figur musi być okrągły.
const CEL = { p: 760, n: 1300, b: 900, r: 900, q: 1300, k: 1300, plansza: 700 }, SKAD = { p: 'pawn_white_01', n: 'knight_white_01', b: 'bishop_white_01', r: 'rook_white_01', q: 'queen_white', k: 'king_white' };
const head = {}, parts = []; let at = 0; const put = (T, a) => { const b = Buffer.from(T.from(a).buffer), pad = (4 - (b.length % 4)) % 4; parts.push(b, Buffer.alloc(pad)); const o = at; at += b.length + pad; return o; };
for (const [k, cel] of Object.entries(CEL)) {
  const full = wez(k === 'plansza' ? 'board' : `piece_${SKAD[k]}`); let q = Math.min(1, cel / tris(full)), g = full; for (let i = 0; i < 10 && q < 1; i++) { g = simplify(full.clone(), q, 0.03, { lock: false }); if (tris(g) < cel * 1.12) break; q *= 0.85; }
  const P = g.attributes.position.array, max = Math.max(...P.map(Math.abs)), s = max / 32767, n = g.attributes.position.count, U = g.attributes.uv.array;
  head[k] = { q: s, v: n, i: g.index.count, p: put(Int16Array, P.map((v) => Math.round(v / s))), n: put(Int8Array, g.attributes.normal.array.map((v) => Math.round(v * 127))), u: put(Uint16Array, U.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 65535))), x: put(Uint16Array, g.index.array) }; console.log(k, tris(full), '→', tris(g), 'trójkątów');
}
const h = Buffer.from(JSON.stringify(head)), pad = Buffer.alloc((4 - (h.length % 4)) % 4, 32), len = Buffer.alloc(4); len.writeUInt32LE(h.length + pad.length);
const out = gzipSync(Buffer.concat([len, h, pad, ...parts]), { level: 9 }); writeFileSync(new URL('../../public/modele/szachy.dat', import.meta.url), out); console.log('szachy.dat', out.length);
