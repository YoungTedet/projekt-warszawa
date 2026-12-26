// Gołąb i telefon z pobranych modeli (CC BY, docs/modele.md): node scripts/modele/drobne.mjs <folder z GLB> → src/people/drobne-dane.js
// Gołąb ma dwie wersje (blisko, dalej) i teksturę public/modele/golab.webp (scripts/modele/golab.py). Telefon: bez napisu z obudowy, barwy daje materiał ciała.
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { readGlb, clean, weld, simplify, joined, box, tris } from '../auta/narzedzia.mjs';
const R = process.argv[2], b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');

// Gołąb: przód +z → +x, długość 34 cm, stopy na ziemi.
const L = 0.34, raw = clean(readGlb(`${R}/pigeon.glb`)[0].g, true).rotateY(Math.PI / 2), B = box(raw), k = L / (B.max.x - B.min.x); raw.scale(k, k, k).translate(0, -B.min.y * k, 0);
const golab = [900, 260].map((goal) => { let q = goal / tris(raw), g; for (let i = 0; i < 9; i++) { g = simplify(raw.clone(), q, 0.02, { lock: false, soft: true }); if (tris(g) < goal * 1.1) break; q *= 0.8; } return g; });
const zapisz = (g) => { const n = g.attributes.position.count, p = new Int16Array(n * 3), m = new Int8Array(n * 3), u = new Uint16Array(n * 2); for (let i = 0; i < n * 3; i++) { p[i] = Math.round(g.attributes.position.array[i] * 5e4); m[i] = Math.round(g.attributes.normal.array[i] * 127); } for (let i = 0; i < n * 2; i++) u[i] = Math.round(Math.min(1, Math.max(0, g.attributes.uv.array[i])) * 65535); return { p: b64(p), n: b64(m), u: b64(u), i: b64(new Uint16Array(g.index.array)) }; };

// Telefon: grubość wzdłuż normalnej szyby, wysokość wzdłuż najdłuższego boku; potem 7,3 × 15 × 0,85 cm, ekran w stronę −z.
const part = (n) => clean(readGlb(`${R}/smart_phone_school_project.glb`).find((q) => q.mat === n).g), szyba = part('PhoneGlass'), rama = part('MetalRim');
const n = new THREE.Vector3(), P = szyba.attributes.position, V = (i) => new THREE.Vector3().fromBufferAttribute(P, szyba.index.getX(i)); for (let i = 0; i < szyba.index.count; i += 3) { const a = V(i), c = V(i + 1).sub(a).cross(V(i + 2).sub(a)); if (c.length() > n.length()) n.copy(c); }
n.normalize(); const up = new THREE.Vector3(0, 1, 0).addScaledVector(n, -n.y).normalize(); let kat = 0, waga = 1e9; const M = (t) => { const u = up.clone().applyAxisAngle(n, t), s = u.clone().cross(n); return new THREE.Matrix4().makeBasis(s, u, n).transpose(); };
for (let t = -0.2; t < 0.2; t += 0.002) { const b = box(rama.clone().applyMatrix4(M(t))), w = b.max.x - b.min.x; if (w < waga) { waga = w; kat = t; } }
const m4 = M(kat), T = [rama, szyba].map((g) => g.applyMatrix4(m4)), Q = box(joined(T.map((g) => g.clone()))), S = Q.getSize(new THREE.Vector3()), C = Q.getCenter(new THREE.Vector3());
const telefon = T.map((g, j) => { g.translate(-C.x, -C.y, -C.z).scale(0.073 / S.x, 0.15 / S.y, 0.0085 / S.z); return simplify(g, j ? 0.4 : 0.35, 0.0008, { lock: false, soft: true }); });
const strona = (l, znak) => { const o = []; for (let i = 0; i < l.length; i += 9) if ((l[i + 2] + l[i + 5] + l[i + 8] < 0) === znak) o.push(...l.slice(i, i + 9)); return o; }; // szyba jest z obu stron, świeci tylko ta od dłoni
const plaski = (g) => Array.from(g.index.array, (i) => [0, 1, 2].map((c) => Math.round(g.attributes.position.array[i * 3 + c] * 1e4))).flat();
console.log('gołąb', golab.map(tris), 'z', tris(raw), 'telefon', telefon.map(tris), 'z', 475, 'wymiary', box(telefon[1]));
writeFileSync(new URL('../../src/people/drobne-dane.js', import.meta.url), `// Plik generowany: node scripts/modele/drobne.mjs. Autorzy i licencje (CC BY 4.0): docs/modele.md.\n// GOLAB: [blisko, dalej] po base64 { p: 0,02 mm, n, u, i }. TELEFON: [materiał, trójkąty x, y, z w 0,1 mm].\nexport const GOLAB = ${JSON.stringify(golab.map(zapisz))};\nexport const TELEFON = ${JSON.stringify([['dark', [...plaski(telefon[0]), ...strona(plaski(telefon[1]), false)]], ['screen', strona(plaski(telefon[1]), true)]])};\n`);
