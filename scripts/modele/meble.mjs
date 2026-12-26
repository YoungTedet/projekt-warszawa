// Meble uliczne z modeli pobranych przez Tadeusza (CC BY, docs/modele.md): node scripts/modele/meble.mjs <folder z GLB> → public/modele/meble.dat
// Bez tekstur: barwa siedzi w wierzchołkach (pierwiastek z barwy liniowej, 8 bitów). Każdy model: [niska i średnia (null = zostaje nasz prosty), wysoka, ultra]. Osie i wymiary jak w furniture.js.
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { readGlb, clean, weld, islands, tris } from '../auta/narzedzia.mjs';
const R = process.argv[2], FRAME = [0.045, 0.048, 0.052], ROOF = [0.032, 0.035, 0.038], WOOD = [0.40, 0.255, 0.14];

const paint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const size = (g) => { g.computeBoundingBox(); return g.boundingBox; };
const block = (b) => { const s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()); return clean(new THREE.BoxGeometry(s.x, s.y, s.z).translate(c.x, c.y, c.z)); };
// Bez dużych płaskich trójkątów: to szyby, które gra rysuje osobno.
function noGlass(g, most) { const P = g.attributes.position, I = g.index.array, k = [], [a, b, c] = [0, 1, 2].map(() => new THREE.Vector3()); for (let i = 0; i < I.length; i += 3) { a.fromBufferAttribute(P, I[i]); b.fromBufferAttribute(P, I[i + 1]).sub(a); c.fromBufferAttribute(P, I[i + 2]).sub(a); if (b.cross(c).length() / 2 < most) k.push(I[i], I[i + 1], I[i + 2]); } g.setIndex(k); return g; }

// Wiata: tył w osi x, dach w stronę +z, gablota po stronie +x (w pliku po przeciwnej, stąd obrót osi x razem z kolejnością wierzchołków). Śruby, mapy i rozkład odpadają, deski siedziska i cokół to proste bryły.
function shelter() {
  const out = [], raw = readGlb(`${R}/modern_bus_stop_shelter.glb`), all = raw.flatMap((m) => islands(weld(clean(m.g))));
  for (const g of all) {
    const n = tris(g), b = size(g).clone(), s = b.getSize(new THREE.Vector3()), x = b.min.x, slat = n === 108, bench = slat || (b.max.y < 0.9 && s.x > 1.5);
    if (n === 188 || n === 60 || n === 16 || n === 58 || n === 44) continue;
    const roof = s.x > 3, foot = n === 366, m = slat || foot ? block(b) : roof ? g : noGlass(g, 0.12);
    if (x < -1.3 && s.x < 0.2 && s.z > 0.6) m.translate(1.335, 0, 0).scale(2.4, 1, 1).translate(-1.335, 0, 0); // gablota grubsza, bo plakaty z obu stron stoją 6 cm od osi
    m.translate(0, 0, 0.435).scale(roof ? -2.2 / 1.695 : -2 / 1.335, bench ? 1.08 : 2.43 / 2.04, 1.36); if (bench) m.translate(-0.4, 0, 0.03); // siedzisko na 0,5 m
    const I = m.index.array; for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; m.computeVertexNormals();
    out.push(paint(m, slat ? WOOD : roof ? ROOF : FRAME));
  }
  return mergeGeometries(out);
}
const S = shelter(), MODELS = { shelter: [null, S, S] };

const head = {}, parts = [], done = new Map(); let at = 0; const put = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), o = at, pad = (4 - (b.length % 4)) % 4; parts.push(b, Buffer.alloc(pad)); at += b.length + pad; return o; };
for (const [name, l] of Object.entries(MODELS)) head[name] = l.map((g) => {
  if (!g) return null; if (done.has(g)) return done.get(g); const A = (k) => g.attributes[k].array, b = size(g); console.log(name, tris(g), 'trójkątów', A('position').length / 3, 'wierzchołków', b.min.toArray().map((v) => v.toFixed(2)).join(' '), '→', b.max.toArray().map((v) => v.toFixed(2)).join(' '));
  const h = { v: A('position').length / 3, i: g.index.count, p: put(Int16Array.from(A('position'), (v) => Math.round(v * 1e4))), n: put(Int8Array.from(A('normal'), (v) => Math.round(v * 127))), k: put(Uint8Array.from(A('color'), (v) => Math.round(Math.sqrt(v) * 255))), x: put(Uint16Array.from(g.index.array)) }; done.set(g, h); return h;
});
const h = Buffer.from(JSON.stringify(head)), pad = Buffer.alloc((4 - (h.length % 4)) % 4, 32), n = Buffer.alloc(4); n.writeUInt32LE(h.length + pad.length);
const out = gzipSync(Buffer.concat([n, h, pad, ...parts]), { level: 9 }); writeFileSync(new URL('../../public/modele/meble.dat', import.meta.url), out); console.log('plik', Math.round(out.length / 1024), 'KB');
