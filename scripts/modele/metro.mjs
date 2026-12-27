// Wyposażenie stacji metra z modeli pobranych przez Tadeusza (CC BY, docs/modele.md): node scripts/modele/metro.mjs <folder z GLB> → public/modele/metro.dat
// Bez tekstur: każda część modelu ma jedną barwę (mediana z tekstury), a świecące części kod 1. Każdy model: [niska i średnia, wysoka i ultra].
// Osie: x wzdłuż ściany, y w górę, z od ściany w stronę pasażera (przód). Modele ścienne mają środek w y = 0, sufitowe wiszą od y = 0 w dół, stojące stoją na y = 0.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import * as THREE from 'three';
import { readGlb, clean, weld, simplify, islands, tris } from '../auta/narzedzia.mjs';
const R = process.argv[2], S = 128;

const size = (g) => { g.computeBoundingBox(); return g.boundingBox; };
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const few = (g, goal, err) => { if (tris(g) <= goal) return g; let q = goal / tris(g), o; for (let i = 0; i < 9; i++) { o = simplify(g.clone(), q, err, { lock: false, soft: true }); if (tris(o) < goal * 1.15) break; q *= 0.8; } return o; };
function images(file) { // [barwa, światło własne] każdego materiału, zmniejszone do 128 × 128
  const b = readFileSync(`${R}/${file}`), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n), out = {}, get = (t) => { if (!t) return null; const v = j.bufferViews[j.images[j.textures[t.index].source].bufferView]; return execFileSync('ffmpeg', ['-v', 'error', '-i', 'pipe:0', '-vf', `scale=${S}:${S}:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'], { input: bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength), maxBuffer: 1e8 }); };
  for (const m of j.materials) out[m.name] = [get(m.pbrMetallicRoughness?.baseColorTexture), get(m.emissiveTexture), m.pbrMetallicRoughness?.baseColorFactor ?? [1, 1, 1, 1]]; return out;
}
const middle = (g, img) => { const t = g.attributes.uv, w = (v) => Math.min(S - 1, Math.floor((v - Math.floor(v)) * S)); return [0, 1, 2].map((c) => { const l = Array.from({ length: t.count }, (_, i) => img[(w(t.getY(i)) * S + w(t.getX(i))) * 3 + c]).sort((a, b) => a - b); return lin(l[l.length >> 1]); }); };
// Części modelu: { g, c: barwa, e: światło własne, name }. `keep` wybiera siatki po nazwie.
function parts(file, keep = () => true) { const I = images(file); return readGlb(`${R}/${file}`).filter((m) => keep(m.name)).flatMap((m) => islands(clean(m.g, true)).map((g) => { const [img, em, f] = I[m.mat] ?? [null, null, [0.5, 0.5, 0.5]], c = img && g.attributes.uv ? middle(g, img).map((v, i) => v * f[i]) : f.slice(0, 3), e = em && g.attributes.uv ? Math.max(...middle(g, em)) : 0; return { g: weld(clean(g), 0.6), c, e: /Lamp/.test(m.name) && tris(g) > 1000 && tris(g) < 1300 ? 1 : e, name: m.name }; })); }
// Składa części: ustawienie, dopasowanie do pudełka, barwy i podział trójkątów między części według wielkości.
function model(L, turn, box, goals, err, tint = (p) => p.c) {
  for (const p of L) turn(p.g); const all = new THREE.Box3(); for (const p of L) all.union(size(p.g)); const s = all.getSize(new THREE.Vector3()), k = [0, 1, 2].map((i) => (box[i * 2 + 1] - box[i * 2]) / s.getComponent(i));
  for (const p of L) { p.g.translate(-all.min.x, -all.min.y, -all.min.z).scale(...k).translate(box[0], box[2], box[4]); p.d = size(p.g).getSize(new THREE.Vector3()).length(); p.g.computeVertexNormals(); }
  const sum = L.reduce((a, p) => a + Math.min(tris(p.g), 400) * p.d, 0);
  return goals.map((n, lv) => { const o = { p: [], n: [], c: [], k: [], i: [] }; for (const p of L) { if (!lv && p.d < 0.05) continue; const g = few(p.g.clone(), Math.max(12, Math.round((n * Math.min(tris(p.g), 400) * p.d) / sum)), err[lv]), at = o.p.length / 3, c = tint(p); if (!c) continue; g.computeVertexNormals(); o.p.push(...g.attributes.position.array); o.n.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) { o.c.push(...c); o.k.push(p.e > 0.35 ? 1 : 0); } o.i.push(...Array.from(g.index.array, (v) => v + at)); } return o; });
}
const GREY = (p, k = 1) => { const l = (p.c[0] + p.c[1] + p.c[2]) / 3; return [l * k, l * k, l * k * 0.97]; }, none = () => {}, rx = (a) => (g) => g.rotateX(a), ry = (a) => (g) => g.rotateY(a), Q = Math.PI / 2;
const MODELS = {
  lampa: () => model(parts('fluorescent_light_fixtures_-_4x_4096px2.glb', (n) => n.includes('Lamp 04')), ry(Q), [-0.62, 0.62, -0.1, 0, -0.075, 0.075], [160, 700], [0.006, 0.002], (p) => (p.e > 0.35 ? [1, 0.94, 0.82] : [0.55, 0.55, 0.53])),
  raster: () => model(parts('fluorescent_light_fixtures_-_4x_4096px2.glb', (n) => n.includes('Lamp 02')), ry(Q), [-0.75, 0.75, -0.1, 0, -0.18, 0.18], [260, 900], [0.006, 0.002], (p) => (p.e > 0.35 ? [1, 0.94, 0.82] : [0.6, 0.6, 0.58])),
  lawka: () => model(parts('station_bench.glb'), none, [-0.95, 0.95, 0, 0.88, -0.3, 0.32], [420, 1300], [0.01, 0.004], (p) => (/Cube\.001|Cube\.004|Cylinder/.test(p.name) ? [0.035, 0.04, 0.05] : [0.34, 0.35, 0.35])),
  hydrant: () => model(parts('fire_hose_cabinet.glb', (n) => !n.includes('Cristal')), ry(-Q), [-0.35, 0.35, -0.35, 0.35, 0, 0.24], [260, 900], [0.008, 0.003], (p) => (/Hose/.test(p.name) ? [0.10, 0.10, 0.10] : /Roller/.test(p.name) ? [0.42, 0.05, 0.04] : [0.45, 0.028, 0.022])),
  skrzynki: () => model(parts('electrical_panel.glb'), none, [-0.42, 0.42, -0.9, 0.7, 0, 0.16], [420, 1300], [0.01, 0.004], (p) => GREY(p, 1.7)),
  glosnik: () => model(parts('ceiling_speaker.glb'), none, [-0.14, 0.14, -0.065, 0, -0.14, 0.14], [90, 260], [0.01, 0.004], () => [0.5, 0.5, 0.48]),
  kopula: () => model(parts('kamery.glb', (n) => n.includes('Kamera_2')), none, [-0.09, 0.09, -0.16, 0, -0.09, 0.09], [130, 420], [0.01, 0.003]),
};
const head = {}, bufs = []; let at = 0; const put = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), o = at, pad = (4 - (b.length % 4)) % 4; bufs.push(b, Buffer.alloc(pad)); at += b.length + pad; return o; };
for (const [name, f] of Object.entries(MODELS)) head[name] = f().map((o, lv) => { const h = { v: o.p.length / 3, i: o.i.length }; console.log(name, lv, h.i / 3, 'trójkątów', h.v, 'wierzchołków, świeci', o.k.filter(Boolean).length); h.p = put(Int16Array.from(o.p, (v) => Math.round(v * 1e4))); h.n = put(Int8Array.from(o.n, (v) => Math.round(v * 127))); h.c = put(Uint8Array.from(o.c, (v) => Math.round(Math.sqrt(Math.min(1, v)) * 255))); h.k = put(Uint8Array.from(o.k)); h.x = put(Uint16Array.from(o.i)); return h; });
const h = Buffer.from(JSON.stringify(head)), pad = Buffer.alloc((4 - (h.length % 4)) % 4, 32), n = Buffer.alloc(4); n.writeUInt32LE(h.length + pad.length);
const out = gzipSync(Buffer.concat([n, h, pad, ...bufs]), { level: 9 }); writeFileSync(new URL('../../public/modele/metro.dat', import.meta.url), out); console.log('plik', Math.round(out.length / 1024), 'KB');
