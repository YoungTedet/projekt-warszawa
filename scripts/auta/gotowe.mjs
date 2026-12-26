// Gotowy model auta ze Sketchfaba → pliki gry: cztery wersje z bliska (ultra, wysoka, średnia, niska) i trzy dalsze poziomy.
//   node scripts/auta/gotowe.mjs <id> <plik.glb>      najpierw atlas: python3 scripts/auta/atlas.py <id> <plik.glb> <tekstury>
// Każde auto opisuje osobny plik <id>.mjs: układ, reguły części, koła, przeróbki. SZYBKO=1 pomija zacienienie, SPIS=0…3 wypisuje części wersji.
import * as THREE from 'three';
import { readGlb, box, clean, simplify, joined, shade, treeOf, hit, save, tris, pack, flip, RUBBER, LAMP, glassy } from './narzedzia.mjs';
const [id, file] = process.argv.slice(2), car = (await import(`./${id}.mjs`)).default, { R, rim, wide, wheels: WX } = car;

// Z układu modelu do układu gry: przód +x, góra +y, prawy bok +z.
const put = (g) => clean(g.clone(), true).applyMatrix4(car.map);
const place = (g, mat) => { const a = car.atlas?.[mat], t = g.attributes.uv; if (!a) { if (t) g.deleteAttribute('uv'); return g; } for (let i = 0; i < t.count; i++) { let u = t.getX(i), v = t.getY(i); if (u < 0 || u > 1) u -= Math.floor(u); if (v < 0 || v > 1) v -= Math.floor(v); t.setXY(i, a[0] + u * a[2], a[1] + v * a[2] * (a[3] ?? 1)); } return g; };
// Część siatki: trójkąty, dla których `keep(środek, normalna, uv)` zwraca prawdę.
const part = (g, keep) => { const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv, I = [], c = new THREE.Vector3(), m = new THREE.Vector3(), a = g.index.array; for (let i = 0; i < a.length; i += 3) { c.set(0, 0, 0); m.set(0, 0, 0); let u = 0, v = 0; for (let k = 0; k < 3; k++) { const q = a[i + k]; c.x += p.getX(q) / 3; c.y += p.getY(q) / 3; c.z += p.getZ(q) / 3; m.x += n.getX(q) / 3; m.y += n.getY(q) / 3; m.z += n.getZ(q) / 3; if (t) { u += t.getX(q) / 3; v += t.getY(q) / 3; } } if (keep(c, m, [u, v])) I.push(a[i], a[i + 1], a[i + 2]); } return pack(g, I); };
// Ściany odwrócone względem własnych normalnych znikałyby w grze, bo rysujemy tylko przód.
const face = (g) => { const p = g.attributes.position, n = g.attributes.normal, a = g.index.array, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3(); for (let i = 0; i < a.length; i += 3) { A.fromBufferAttribute(p, a[i]); B.fromBufferAttribute(p, a[i + 1]).sub(A); C.fromBufferAttribute(p, a[i + 2]).sub(A); B.cross(C); N.fromBufferAttribute(n, a[i]).add(C.fromBufferAttribute(n, a[i + 1])).add(C.fromBufferAttribute(n, a[i + 2])); if (B.dot(N) < 0) [a[i], a[i + 1]] = [a[i + 1], a[i]]; } return g; };

// Wgniecenia: car.bend(x, y, z) daje przesunięcie punktu; normalne obracamy tym samym odkształceniem (macierz dopełnień jakobianu).
const warp = (g, f) => { const p = g.attributes.position, n = g.attributes.normal, h = 0.004, c = new THREE.Vector3(), m = new THREE.Vector3(), J = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], K = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = f(x, y, z); if (!d) continue; [[h, 0, 0], [0, h, 0], [0, 0, h]].forEach((o, k) => { const e = f(x + o[0], y + o[1], z + o[2]) ?? [0, 0, 0]; J[k].set((o[0] + e[0] - d[0]) / h, (o[1] + e[1] - d[1]) / h, (o[2] + e[2] - d[2]) / h); }); m.fromBufferAttribute(n, i); c.set(0, 0, 0).addScaledVector(K.crossVectors(J[1], J[2]), m.x).addScaledVector(K.crossVectors(J[2], J[0]), m.y).addScaledVector(K.crossVectors(J[0], J[1]), m.z).normalize(); p.setXYZ(i, x + d[0], y + d[1], z + d[2]); n.setXYZ(i, c.x, c.y, c.z); } };
const base = [], wheel = [];
for (const s of readGlb(file)) {
  const name = s.name === 'defaultMaterial' ? s.up : s.name, g = put(s.g), w = car.wheel(name, s.mat, g);
  if (w) { let q = place(g, s.mat); if (w.keep) q = part(q, w.keep); for (const [m, k, err, fixed, keep] of w.parts) { const o = keep ? part(q, keep) : q; if (o.index.count) wheel.push({ g: face(o).translate(-w.at[0], 0, 0), m, k, err, fixed }); } continue; }
  const rule = car.rules.find((r) => r[0].test(name) && (!r[1] || r[1].test(s.mat))); if (!rule) { console.log('bez reguły', name, s.mat, tris(g)); continue; } if (!rule[2]) continue; const [, , m, k, err, far] = rule;
  let q = place(g, s.mat); if (car.drop) q = part(q, (c, n, u) => !car.drop(c, n, name, s.mat, u)); if (!q.index.count) continue; face(q); if (car.bend) warp(q, car.bend);
  for (const [M, keep] of Array.isArray(m[0]) || typeof m[0] === 'function' ? m.map((x) => (Array.isArray(x[0]) ? x : [x])) : [[m]]) { const o = keep ? part(q, keep) : q; if (o.index.count) base.push({ g: o, m: M, k, err, far, name }); }
}
const add = (g, m) => ({ g: clean(g), m });
const skin = treeOf(base.filter((p) => p.far && !glassy(p.m)).map((p) => clean(p.g.clone())));
const Q = car.versions ?? [{ k: 0.09, e: 22, n: 0.36 }, { k: 0.19, e: 12, n: 0.5 }, { k: 0.52, e: 3.4, n: 0.75 }, { k: 1, e: 1, n: 1 }];
// Drobnica (perełki w lampach, kratki) składa się z tysięcy osobnych kawałków, których zwykłe upraszczanie nie rusza: wtedy skleja je wersja zgrubna.
const less = (g, k, err, o) => { const r = simplify(g, k, err, o); return o.soft && tris(r) > Math.max(60, tris(g) * k * 2) ? simplify(g, k, Math.max(err, 0.02), { sloppy: true }) : r; };
const thin = (q) => base.map((p) => ({ m: p.m, name: p.name, g: less(p.g, Math.min(1, p.k * q.k), p.err * q.e, { lock: q.k > 0.4, soft: q.k < 0.4 }) }));

// Koła: jedno (lewe tylne) z modelu, odbite i powtórzone. Opona własna, bez napisów, z rowkami bieżnika.
const mirror = (g) => { const q = g.clone(); q.applyMatrix4(new THREE.Matrix4().makeScale(1, 1, -1)); return flip(q); };
const [zo, zi] = wide, W = zi - zo, g0 = 0.968, prof = [[rim * 0.99, W], [R * 0.93, W + 0.008], [R * 0.985, W - 0.003], [R, W * 0.9], [R, W * 0.71], [R * g0, W * 0.7], [R * g0, W * 0.65], [R, W * 0.635], [R, W * 0.4], [R * g0, W * 0.385], [R * g0, W * 0.335], [R, W * 0.32], [R, W * 0.13], [R * 0.985, W * 0.05], [R * 0.95, -0.001], [R * 0.9, -0.005], [R * 0.875, -0.002], [rim * 1.03, 0], [rim * 0.985, 0.012]];
const tire = (n, q = prof) => { const t = clean(new THREE.LatheGeometry(q.map(([r, z]) => new THREE.Vector2(r, z)), n).rotateX(Math.PI / 2)); t.computeVertexNormals(); const N = t.attributes.normal, P = t.attributes.position; let s = 0; for (let i = 0; i < P.count; i++) s += N.getX(i) * P.getX(i) + N.getY(i) * P.getY(i); if (s < 0) { flip(t); t.computeVertexNormals(); } return t.translate(0, R, zo); };
const parts = (q, low) => [{ g: tire(Math.max(12, Math.round(44 * q.n)), low ? [[rim, W], [R, W * 0.9], [R, W * 0.08], [rim, 0]] : prof), m: RUBBER }, ...wheel.filter((p) => !low || !p.fixed).map((p) => ({ ...p, g: less(p.g, Math.min(1, p.k * q.k), p.err * q.e, { lock: false, soft: q.k < 0.4 }) }))];
const around = (l) => WX.flatMap((x, i) => [-1, 1].flatMap((s) => l.map((p) => ({ g: (s < 0 ? p.g.clone() : mirror(p.g)).translate(x, 0, 0), m: car.wheelTint?.(p.m, i, s) ?? p.m, wheel: `${i}${s}`, hub: [x, R, (s * -(zo + zi)) / 2, (i ? 2 : 1) + (p.fixed ? 0.25 : 0)], ao: p.ao }))));
const wheels = (q) => { const l = parts(q), up = (g) => clean(g.clone()).translate(0, 5, 0), t = treeOf(l.map((p) => up(p.g))); if (!process.env.SZYBKO) for (const p of l) p.ao = shade(up(p.g), t, 24, 0.25); return around(l); }; // koło podniesione, żeby jezdnia nie liczyła się do cienia

const extras = (q) => (car.extras ? car.extras({ q, skin, hit, add, N: (n) => Math.max(8, Math.round(n * q.n)) }) : []);
const versions = Q.map((q) => [...thin(q), ...extras(q), ...wheels(q)]), solid = treeOf(versions[3].filter((p) => !glassy(p.m)).map((p) => clean(p.g.clone())));
if (!process.env.SZYBKO) for (const l of versions) for (const p of l) if (!p.ao && !glassy(p.m) && p.m[3] !== LAMP) p.ao = shade(p.g, solid, 32);
// Dalsze poziomy: to samo auto, coraz prostsze.
const group = (l) => { const by = new Map(); for (const p of l) { const k = JSON.stringify([p.m, !!p.g.attributes.uv]); if (!by.has(k)) by.set(k, { m: p.m, l: [] }); by.get(k).l.push(p.g); } return [...by.values()].map((q) => ({ m: q.m, g: joined(q.l) })); };
const wideParts = group(base.filter((p) => p.far)), M = car.mid ?? [0.05, 0.09], F = car.far ?? [0.012, 0.1];
const mid = [...wideParts.map((p) => ({ m: p.m, g: less(p.g, M[0], M[1], { lock: false, soft: true }) })), ...around(parts({ k: 0.05, e: 40, n: 0.3 }, true))];
{ const t = treeOf(mid.filter((p) => !glassy(p.m)).map((p) => clean(p.g.clone()))); for (const p of mid) if (!glassy(p.m) && p.m[3] !== LAMP) p.ao = shade(p.g, t, 24); }
const rough = (k, e, n) => [...wideParts.map((p) => ({ m: p.m, g: simplify(p.g, k, e, { sloppy: true }) })), ...[1, -1].flatMap((s) => WX.map((x) => ({ m: RUBBER, g: clean(new THREE.CylinderGeometry(R, R, W, n)).rotateX(Math.PI / 2).translate(x, R, (s * -(zo + zi)) / 2) })))].filter((p) => p.g.index.count);
const ends = ([y, d, z = 0]) => { const h = hit(skin, [d * 4, y, z], [-d, 0, 0]); return [h.p.x + d * 0.012, y, d]; }, B = box(joined(versions[3].map((p) => clean(p.g.clone()))));
if (process.env.SPIS) for (const p of versions[+process.env.SPIS]) console.log(String(tris(p.g)).padStart(7), p.name ?? p.wheel ?? 'nasze', p.m.join());
console.log('wymiary', ['x', 'y', 'z'].map((k) => `${B.min[k].toFixed(3)}…${B.max[k].toFixed(3)}`).join('  '), 'koła', WX.map((x) => x.toFixed(3)), R.toFixed(3));
const at = (n) => new URL(`../../public/modele/auta/${n}.dat`, import.meta.url).pathname;
save(at(id), [mid, rough(...F, 12), rough(F[0] / 5, F[1] * 4, 6)], { plates: car.plates.map(ends), atlas: !!car.atlas }); versions.forEach((l, i) => save(at(`${id}-${i}`), [l], {}));
