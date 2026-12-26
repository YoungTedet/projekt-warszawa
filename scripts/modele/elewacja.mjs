// Elementy elewacji z pobranych modeli (CC BY, docs/modele.md): node scripts/modele/elewacja.mjs <folder z GLB> → public/modele/elewacja.dat
// Każdy element ma dwie wersje: [wysoka, ultra]. Na niskiej i średniej oraz z daleka zostaje nasz prosty model. Bez tekstur: barwa jest jedna na element.
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { readGlb, clean, weld, simplify, joined, islands, tris } from '../auta/narzedzia.mjs';
const R = process.argv[2], IRON = [0.055, 0.055, 0.06];

const part = (file, name) => { const l = readGlb(`${R}/${file}.glb`), m = l.find((q) => q.name.includes(name)); if (!m) throw new Error(`${file}: ${l.map((q) => q.name)}`); return clean(m.g); };
// Balustrada: przęsło 1,52 × 0,79 m rozciągnięte na metr szerokości balkonu (gra mnoży przez szerokość, do 1,75 m) i na wysokość do poręczy.
// 11 tys. z 14 tys. trójkątów to dwie woluty, a reszta to skręcone pręty, więc każdy kawałek upraszczamy osobno. Boki mają same proste pręty.
const RAIL = islands(weld(part('balustrada', 'Railing Main'))), HIGH = 0.94, LOW = 0.1, fit = (g) => g.scale(0.985 / 1.518, HIGH / 0.788, 1);
const thin = (g, goal) => { let k = goal / tris(g), o = g; if (k >= 1) return g.clone(); for (let i = 0; i < 6; i++) { o = simplify(g.clone(), k, 0.03, { lock: false, soft: true }); if (tris(o) < goal * 1.15) break; k *= 0.75; } return o; };
const straight = RAIL.filter((g) => tris(g) < 20), side = () => fit(joined(straight.map((g) => g.clone())));
const balcony = (scroll, twist) => joined([fit(joined(RAIL.map((g) => thin(g, tris(g) > 5000 ? scroll : tris(g) > 500 ? twist : 99)))).translate(0, LOW, -0.83), ...[-0.488, 0.488].map((x) => side().rotateY(Math.PI / 2).scale(0.6, 1, 0.81).translate(x, LOW, -0.42))]);
const MODELS = { bars: { c: IRON, l: [balcony(90, 12), balcony(210, 48)] } };

const head = {}, parts = []; let at = 0; const put = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), o = at, pad = (4 - (b.length % 4)) % 4; parts.push(b, Buffer.alloc(pad)); at += b.length + pad; return o; };
for (const [name, { c, l }] of Object.entries(MODELS)) head[name] = [null, ...l.map((g) => {
  const P = g.attributes.position.array, N = g.attributes.normal.array; console.log(name, tris(g), 'trójkątów', P.length / 3, 'wierzchołków');
  return { c, v: P.length / 3, i: g.index.count, p: put(Int16Array.from(P, (x) => Math.round(x * 1e4))), n: put(Int8Array.from(N, (x) => Math.round(x * 127))), x: put(Uint16Array.from(g.index.array)) };
})];
const h = Buffer.from(JSON.stringify(head)), pad = Buffer.alloc((4 - (h.length % 4)) % 4, 32), n = Buffer.alloc(4); n.writeUInt32LE(h.length + pad.length);
const out = gzipSync(Buffer.concat([n, h, pad, ...parts]), { level: 9 }); writeFileSync(new URL('../../public/modele/elewacja.dat', import.meta.url), out); console.log('plik', Math.round(out.length / 1024), 'KB');
