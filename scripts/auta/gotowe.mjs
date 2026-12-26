// Gotowy model auta ze Sketchfaba → pliki gry: cztery wersje z bliska (ultra, wysoka, średnia, niska) i trzy dalsze poziomy.
//   node scripts/auta/gotowe.mjs <id> <plik.glb>      najpierw atlas: python3 scripts/auta/atlas.py <id> <plik.glb> <tekstury>
// Szybkie auta opisują osobne pliki <id>.mjs, zwykłe jest w flota.mjs (układ, skalę, koła i kabinę znajdujemy sami; wymiary trafiają do wymiary/<id>.json).
// SZYBKO=1 pomija zacienienie, SPIS=0…3 wypisuje części wersji.
import { existsSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { readGlb, box, clean, simplify, joined, shade, treeOf, hit, save, tris, pack, flip, islands, RUBBER, LAMP, CABIN, METAL, PAINT, glassy } from './narzedzia.mjs';
const [id, file] = process.argv.slice(2), here = (n) => new URL(n, import.meta.url), nameOf = (s) => (s.name === 'defaultMaterial' ? s.up : s.name); let source = readGlb(file);
const car = existsSync(here(`./${id}.mjs`)) ? (await import(`./${id}.mjs`)).default : fit((await import('./flota.mjs')).default[id]), { R, rim, wide, wheels: WX } = car;

// Zwykłe auto: z krótkiego opisu we flota.mjs robi taki sam pełny opis, jaki mają szybkie auta.
function fit(c) {
  const turn = c.ring ? -c.ring[2] : { '+x': 0, '-x': Math.PI, '+z': Math.PI / 2, '-z': -Math.PI / 2 }[c.front], M = new THREE.Matrix4().makeRotationY(-turn); if (!c.ring) M.makeRotationY(turn); if (c.ring) M.makeRotationY(c.ring[2]).multiply(new THREE.Matrix4().makeTranslation(-c.ring[0], 0, -c.ring[1]));
  const at = (g, m) => { const b = new THREE.Box3(), p = g.attributes.position, v = new THREE.Vector3(); for (const i of g.index.array) b.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(m)); return b; }, mid = (b) => b.getCenter(new THREE.Vector3());
  source = source.filter((s) => !c.skip?.test(s.mat) && !/^Cylinder001/.test(nameOf(s))); if (c.ring) source = source.filter((s) => { const q = mid(at(s.g, M)); return Math.abs(q.x) < 2.6 && Math.abs(q.z) < 1.25; });
  const all = source.reduce((b, s) => b.union(at(s.g, M)), new THREE.Box3()), k = c.L ? c.L / (all.max.x - all.min.x) : 1, o = mid(all); M.premultiply(new THREE.Matrix4().makeScale(k, k, k).multiply(new THREE.Matrix4().makeTranslation(-o.x, -all.min.y, -o.z)));
  if (!c.wheel) source = source.flatMap((s) => islands(s.g).map((g) => ({ ...s, g }))).map((s) => { const b = at(s.g, M), q = mid(b), d = b.max.x - b.min.x; return q.y < 0.5 && Math.abs(q.z) > 0.45 && d > 0.2 && d < 0.8 && Math.abs(d - (b.max.y - b.min.y)) < 0.06 && Math.abs(Math.abs(q.z) + (b.max.z - b.min.z) / 2) > 0.6 ? { ...s, name: 'koło' } : s; });
  const isWheel = (s) => (c.wheel ? c.wheel(nameOf(s), s.mat, at(s.g, M)) : s.name === 'koło'), W = source.filter(isWheel), box4 = (sx, sz) => { const b = new THREE.Box3(), v = new THREE.Vector3(), t = new THREE.Vector3(); for (const { g } of W) { const p = g.attributes.position, a = g.index.array; for (let i = 0; i < a.length; i += 3) { t.set(0, 0, 0); const l = [0, 1, 2].map((j) => new THREE.Vector3().fromBufferAttribute(p, a[i + j]).applyMatrix4(M)); l.forEach((q) => t.addScaledVector(q, 1 / 3)); if (t.x * sx > 0 && t.z * sz > 0) l.forEach((q) => b.expandByPoint(v.copy(q))); } } return b; };
  const b = box4(-1, -1), r = (b.max.y - b.min.y) / 2, x0 = (b.min.x + b.max.x) / 2, x1 = mid(box4(1, -1)).x; M.premultiply(new THREE.Matrix4().makeTranslation(0, -b.min.y, 0));
  return { ...c, auto: true, map: M, R: r, rim: r * c.rim, wide: [b.min.z, Math.min(b.max.z, b.min.z + 0.23)], wheels: [x0, x1], H: all.max.y * k - all.min.y * k,
    wheel: (name, mat, g, s) => isWheel(s) && { at: [x0], keep: (q) => q.x < 0 && q.z < 0, parts: (c.wheelRules ?? [[/./, [0.8, 0.8, 0.8, 1]]]).filter((q) => q[0].test(mat)).map(([, m, e]) => [m, 1, e ?? 0.0008, false, (q) => Math.hypot(q.x - x0, q.y - r) < r * c.rim]) },
    rules: c.rules.map(([re, m, e]) => [/./, re, m, 1, e ?? 0.0006, 1]) };
}

// Z układu modelu do układu gry: przód +x, góra +y, prawy bok +z.
const put = (g) => clean(g.clone(), true).applyMatrix4(car.map);
const place = (g, mat) => { const a = car.atlas?.[mat], t = g.attributes.uv; if (!a) { if (t) g.deleteAttribute('uv'); return g; } for (let i = 0; i < t.count; i++) { let u = t.getX(i), v = t.getY(i); if (u < 0 || u > 1) u -= Math.floor(u); if (v < 0 || v > 1) v -= Math.floor(v); t.setXY(i, a[0] + u * a[2], a[1] + v * a[2] * (a[3] ?? 1)); } return g; };
// Część siatki: trójkąty, dla których `keep(środek, normalna, uv)` zwraca prawdę; uv.c to uv trzech rogów.
const part = (g, keep) => { const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv, I = [], c = new THREE.Vector3(), m = new THREE.Vector3(), a = g.index.array; for (let i = 0; i < a.length; i += 3) { c.set(0, 0, 0); m.set(0, 0, 0); let u = 0, v = 0; const U = []; for (let k = 0; k < 3; k++) { const q = a[i + k]; c.x += p.getX(q) / 3; c.y += p.getY(q) / 3; c.z += p.getZ(q) / 3; m.x += n.getX(q) / 3; m.y += n.getY(q) / 3; m.z += n.getZ(q) / 3; if (t) { u += t.getX(q) / 3; v += t.getY(q) / 3; U.push([t.getX(q), t.getY(q)]); } } if (keep(c, m, Object.assign([u, v], { c: U }))) I.push(a[i], a[i + 1], a[i + 2]); } return pack(g, I); };
// Ściany odwrócone względem własnych normalnych znikałyby w grze, bo rysujemy tylko przód.
const face = (g) => { const p = g.attributes.position, n = g.attributes.normal, a = g.index.array, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3(); for (let i = 0; i < a.length; i += 3) { A.fromBufferAttribute(p, a[i]); B.fromBufferAttribute(p, a[i + 1]).sub(A); C.fromBufferAttribute(p, a[i + 2]).sub(A); B.cross(C); N.fromBufferAttribute(n, a[i]).add(C.fromBufferAttribute(n, a[i + 1])).add(C.fromBufferAttribute(n, a[i + 2])); if (B.dot(N) < 0) [a[i], a[i + 1]] = [a[i + 1], a[i]]; } return g; };

// Wgniecenia: car.bend(x, y, z) daje przesunięcie punktu; normalne obracamy tym samym odkształceniem (macierz dopełnień jakobianu).
const warp = (g, f) => { const p = g.attributes.position, n = g.attributes.normal, h = 0.004, c = new THREE.Vector3(), m = new THREE.Vector3(), J = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], K = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = f(x, y, z); if (!d) continue; [[h, 0, 0], [0, h, 0], [0, 0, h]].forEach((o, k) => { const e = f(x + o[0], y + o[1], z + o[2]) ?? [0, 0, 0]; J[k].set((o[0] + e[0] - d[0]) / h, (o[1] + e[1] - d[1]) / h, (o[2] + e[2] - d[2]) / h); }); m.fromBufferAttribute(n, i); c.set(0, 0, 0).addScaledVector(K.crossVectors(J[1], J[2]), m.x).addScaledVector(K.crossVectors(J[2], J[0]), m.y).addScaledVector(K.crossVectors(J[0], J[1]), m.z).normalize(); p.setXYZ(i, x + d[0], y + d[1], z + d[2]); n.setXYZ(i, c.x, c.y, c.z); } };
const base = [], wheel = [];
for (const s of source) {
  const name = nameOf(s), g = put(car.crease ? clean(toCreasedNormals(s.g, (car.crease * Math.PI) / 180), true) : s.g), w = car.wheel(name, s.mat, g, s);
  if (w) { let q = place(g, s.mat); if (w.keep) q = part(q, w.keep); for (const [m, k, err, fixed, keep] of w.parts) { const o = keep ? part(q, keep) : q; if (o.index.count) wheel.push({ g: face(o).translate(-w.at[0], 0, 0), m, k, err, fixed }); } continue; }
  const rule = car.rules.find((r) => r[0].test(name) && (!r[1] || r[1].test(s.mat))); if (!rule) { console.log('bez reguły', name, s.mat, tris(g)); continue; } if (!rule[2]) continue; const [, , m, k, err, far] = rule;
  let q = place(g, s.mat); if (car.drop) q = part(q, (c, n, u) => !(car.auto ? car.drop(c, s.mat) : car.drop(c, n, name, s.mat, u))); if (!q.index.count) continue; face(q); if (car.bend) warp(q, car.bend);
  const list = Array.isArray(m[0]) || typeof m[0] === 'function', key = (c) => `${c.x.toFixed(4)},${c.y.toFixed(4)},${c.z.toFixed(4)}`, seen = car.auto && list ? new Set() : null, done = (c) => !!seen?.has(key(c)); // każdy trójkąt bierze pierwsza pasująca reguła
  for (const [M, keep] of Array.isArray(m[0]) || typeof m[0] === 'function' ? m.map((x) => (Array.isArray(x[0]) ? x : [x])) : [[m]]) { const a = car.auto && car.atlas[s.mat], back = (u) => [(u[0] - a[0]) / a[2], (u[1] - a[1]) / a[2] / a[3]], o = keep ? part(q, (c, n, u) => !done(c) && keep(c, n, a ? Object.assign(back(u), { c: u.c.map(back) }) : u) && (seen?.add(key(c)), true)) : seen?.size ? part(q, (c) => !done(c)) : q; if (o.index.count) base.push({ g: o, m: M, k, err, far, name }); }
}
const add = (g, m) => ({ g: clean(g), m });
if (car.auto) hidden();
const skin = treeOf(base.filter((p) => p.far && !glassy(p.m)).map((p) => clean(p.g.clone())));
// Zwykłe auta: ile trójkątów ma nadwozie i jedno koło (bez opony) w wersjach niska, średnia, wysoka, ultra. Prostsze modele zostają w całości.
const bodyTris = base.reduce((n, p) => n + tris(p.g), 0), wheelTris = wheel.reduce((n, p) => n + tris(p.g), 0), goal = (n, w, e, r) => ({ k: Math.min(1, n / bodyTris), w: Math.min(1, w / wheelTris), e, n: r });
if (car.auto) car.versions = [goal(2600, 420, 24, 0.36), goal(5500, 1000, 12, 0.5), goal(12500, 1600, 4, 0.7), goal(26000, 3000, 1.6, 1)], car.mid = [Math.min(1, 1500 / bodyTris), 0.05], car.far ??= [Math.min(1, 330 / bodyTris), 0.1];
if (process.env.SPIS) console.log('nadwozie', bodyTris, 'koło', wheelTris);
const Q = car.versions ?? [{ k: 0.09, e: 22, n: 0.36 }, { k: 0.19, e: 12, n: 0.5 }, { k: 0.52, e: 3.4, n: 0.75 }, { k: 1, e: 1, n: 1 }];
// Drobnica (perełki w lampach, kratki) składa się z tysięcy osobnych kawałków, których zwykłe upraszczanie nie rusza: wtedy skleja je wersja zgrubna.
const less = (g, k, err, o) => { if (car.auto && k > 0.98) return g; const r = simplify(g, k, err, o); return (car.auto ? k < 0.35 : o.soft) && tris(r) > Math.max(60, tris(g) * k * 2) ? simplify(g, k, Math.max(err, 0.02), { sloppy: true }) : r; };
const thin = (q) => base.map((p) => ({ m: p.m, name: p.name, g: less(p.g, Math.min(1, p.k * q.k), p.err * q.e, { lock: q.k > 0.4, soft: q.k < 0.4 }) }));

// Koła: jedno (lewe tylne) z modelu, odbite i powtórzone. Opona własna, bez napisów, z rowkami bieżnika.
const mirror = (g) => { const q = g.clone(); q.applyMatrix4(new THREE.Matrix4().makeScale(1, 1, -1)); return flip(q); };
const [zo, zi] = wide, W = zi - zo, g0 = 0.968, prof = [[rim * 0.99, W], [R * 0.93, W + 0.008], [R * 0.985, W - 0.003], [R, W * 0.9], [R, W * 0.71], [R * g0, W * 0.7], [R * g0, W * 0.65], [R, W * 0.635], [R, W * 0.4], [R * g0, W * 0.385], [R * g0, W * 0.335], [R, W * 0.32], [R, W * 0.13], [R * 0.985, W * 0.05], [R * 0.95, -0.001], [R * 0.9, -0.005], [R * 0.875, -0.002], [rim * 1.03, 0], [rim * 0.985, 0.012]];
const tire = (n, q = prof) => { const t = clean(new THREE.LatheGeometry(q.map(([r, z]) => new THREE.Vector2(r, z)), n).rotateX(Math.PI / 2)); t.computeVertexNormals(); const N = t.attributes.normal, P = t.attributes.position; let s = 0; for (let i = 0; i < P.count; i++) s += N.getX(i) * P.getX(i) + N.getY(i) * P.getY(i); if (s < 0) { flip(t); t.computeVertexNormals(); } return t.translate(0, R, zo); };
const parts = (q, low) => [{ g: tire(Math.max(12, Math.round(44 * q.n)), low ? [[rim, W], [R, W * 0.9], [R, W * 0.08], [rim, 0]] : car.auto && q.n < 0.6 ? prof.filter((_, i) => [0, 2, 3, 13, 15, 16, 18].includes(i)) : prof), m: RUBBER }, ...wheel.filter((p) => !low || !p.fixed).map((p) => ({ ...p, g: less(p.g, Math.min(1, p.k * (q.w ?? q.k)), p.err * q.e, { lock: false, soft: (q.w ?? q.k) < (car.auto ? 0.12 : 0.4) }) }))];
const around = (l) => WX.flatMap((x, i) => [-1, 1].flatMap((s) => l.map((p) => ({ g: (s < 0 ? p.g.clone() : mirror(p.g)).translate(x, 0, 0), m: car.wheelTint?.(p.m, i, s) ?? p.m, wheel: `${i}${s}`, hub: [x, R, (s * -(zo + zi)) / 2, (i ? 2 : 1) + (p.fixed ? 0.25 : 0)], ao: p.ao }))));
const wheels = (q) => { const l = parts(q), up = (g) => clean(g.clone()).translate(0, 5, 0), t = treeOf(l.map((p) => up(p.g))); if (!process.env.SZYBKO) for (const p of l) p.ao = shade(up(p.g), t, 24, 0.25); return around(l); }; // koło podniesione, żeby jezdnia nie liczyła się do cienia

// Nasz znak i napis przyklejone do blachy: [y, przód 1 / tył −1, z, szerokość, 0 znak / 1 napis].
const stickers = (car.signs ?? []).map(([y, dir, z0, w, word]) => { const [W, H] = car.sign.size, h = word ? w / 3 : w, g = word ? new THREE.PlaneGeometry(w, h, 14, 3) : new THREE.CircleGeometry(w / 2, 20), p = g.attributes.position, t = g.attributes.uv; let bad = 0;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w + 0.5, v = 0.5 - p.getY(i) / h, a = hit(skin, [dir * 5, y + p.getY(i), z0 - dir * p.getX(i)], [-dir, 0, 0]); if (!a) { bad++; continue; } p.setXYZ(i, a.p.x + dir * (word ? 0.0025 : 0.005), a.p.y, a.p.z); t.setXY(i, (car.sign.at[0] + (word ? 128 + 384 * u : 128 * u)) / W, (car.sign.at[1] + 128 * v) / H); }
  if (bad) console.log('  znak poza blachą', y, dir); if (!word) { const X = Array.from({ length: p.count }, (_, i) => p.getX(i)), m = dir * Math.max(...X.map((x) => x * dir)); for (let i = 0; i < p.count; i++) p.setX(i, m); } g.computeVertexNormals(); return { g: clean(g, true), m: word ? [0.95, 0.95, 0.95, PAINT] : [0.9, 0.9, 0.9, METAL], name: 'znak' }; });
const extras = (q) => [...stickers, ...(car.extras ? car.extras({ q, skin, hit, add, N: (n) => Math.max(8, Math.round(n * q.n)) }) : [])];
const versions = Q.map((q) => [...thin(q), ...extras(q), ...wheels(q)]), solid = treeOf(versions[3].filter((p) => !glassy(p.m)).map((p) => clean(p.g.clone())));
if (!process.env.SZYBKO) for (const l of versions) for (const p of l) if (!p.ao && !glassy(p.m) && p.m[3] !== LAMP) p.ao = shade(p.g, solid, 32);
// Dalsze poziomy: to samo auto, coraz prostsze.
const group = (l) => { const by = new Map(); for (const p of l) { const k = JSON.stringify([p.m, !!p.g.attributes.uv]); if (!by.has(k)) by.set(k, { m: p.m, l: [] }); by.get(k).l.push(p.g); } return [...by.values()].map((q) => ({ m: q.m, g: joined(q.l) })); };
const wideParts = group(base.filter((p) => p.far)), M = car.mid ?? [0.05, 0.09], F = car.far ?? [0.012, 0.1];
const mid = [...wideParts.map((p) => ({ m: p.m, g: less(p.g, M[0], M[1], { lock: false, soft: true }) })), ...around(parts({ k: 0.05, e: 40, n: 0.3 }, true))];
{ const t = treeOf(mid.filter((p) => !glassy(p.m)).map((p) => clean(p.g.clone()))); for (const p of mid) if (!glassy(p.m) && p.m[3] !== LAMP) p.ao = shade(p.g, t, 24); }
const crude = (g, k, e) => { let r = simplify(g, k, e, { sloppy: true }); for (let i = 0; i < 4 && tris(r) > Math.max(40, tris(g) * k * 1.6); i++) r = simplify(g, k, (e *= 1.7), { sloppy: true }); return r; }; // siatki z wieloma szwami tekstury potrzebują większej tolerancji
const rough = (k, e, n) => [...wideParts.map((p) => ({ m: p.m, g: crude(p.g, k, e) })), ...[1, -1].flatMap((s) => WX.map((x) => ({ m: RUBBER, g: clean(new THREE.CylinderGeometry(R, R, W, n)).rotateX(Math.PI / 2).translate(x, R, (s * -(zo + zi)) / 2) })))].filter((p) => p.g.index.count);
// Tablica staje przed najbardziej wysuniętym miejscem zderzaka, bo jej środek trafia czasem w szczelinę kratki.
const ends = ([y, d, z = 0]) => [Math.max(...[-0.24, -0.12, 0, 0.12, 0.24].flatMap((q) => [-0.05, 0, 0.05].map((u) => (hit(skin, [d * 4, y + u, z + q], [-d, 0, 0])?.p.x ?? -9 * d) * d))) * d + d * 0.006, y, d], B = box(joined(versions[3].map((p) => clean(p.g.clone()))));
if (process.env.SPIS) for (const p of versions[+process.env.SPIS]) console.log(String(tris(p.g)).padStart(7), p.name ?? p.wheel ?? 'nasze', p.m.join());
console.log('wymiary', ['x', 'y', 'z'].map((k) => `${B.min[k].toFixed(3)}…${B.max[k].toFixed(3)}`).join('  '), 'koła', WX.map((x) => x.toFixed(3)), R.toFixed(3));
const at = (n) => new URL(`../../public/modele/auta/${n}.dat`, import.meta.url).pathname;
save(at(id), [mid, rough(...F, 12), rough(F[0] / 5, F[1] * 4, 6)], { plates: car.plates.map(ends), atlas: !!car.atlas }); versions.forEach((l, i) => save(at(`${id}-${i}`), [l], {}));
if (car.auto) measure();

// Usuwa to, czego z zewnątrz nie widać: wnętrze, silnik, spód blach. Trójkąt zostaje, gdy choć jeden promień z jego przedniej strony ucieka spomiędzy innych części i nie trafia od razu w jezdnię.
function hidden() {
  const all = [...base.map((p) => clean(p.g.clone())), ...WX.flatMap((x) => [1, -1].map((q) => clean(new THREE.CylinderGeometry(R, R, wide[1] - wide[0], 24).rotateX(Math.PI / 2).translate(x, R, (-q * (wide[0] + wide[1])) / 2))))], tree = treeOf(all), ray = new THREE.Ray(), P = [0, 1, 2].map(() => new THREE.Vector3()), n = new THREE.Vector3(), e = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), o = new THREE.Vector3(), dirs = [...Array(28).keys()].map((i) => { const u = (i + 0.5) / 28, w = i * 2.399963, r = Math.sqrt(1 - (1 - u * 0.97) ** 2); return [r * Math.cos(w), r * Math.sin(w), 1 - u * 0.97]; });
  const free = (s) => { a.set(Math.abs(n.y) < 0.9 ? 0 : 1, Math.abs(n.y) < 0.9 ? 1 : 0, 0).cross(n).normalize(); b.crossVectors(n, a); for (const w of [[1, 1, 1], [8, 1, 1], [1, 8, 1], [1, 1, 8]]) { const t = w[0] + w[1] + w[2]; o.set(0, 0, 0); w.forEach((v, i) => o.addScaledVector(P[i], v / t)); for (const d of dirs) { ray.direction.set(0, 0, 0).addScaledVector(a, d[0]).addScaledVector(b, d[1]).addScaledVector(n, d[2] * s); ray.origin.copy(o).addScaledVector(n, 0.003 * s); const y = ray.direction.y; if (y < -0.01 && -ray.origin.y / y < 2.5) continue; if (!tree.raycastFirst(ray, THREE.DoubleSide, 0, 8)) return true; } } return false; };
  let was = 0, now = 0, back = 0; for (const p of base) { const g = p.g, q = g.attributes.position, ix = g.index.array, I = [], F = []; for (let i = 0; i < ix.length; i += 3) { P.forEach((v, k) => v.fromBufferAttribute(q, ix[i + k])); n.subVectors(P[1], P[0]).cross(e.subVectors(P[2], P[0])); if (n.lengthSq() < 1e-16) continue; n.normalize(); if (free(1)) I.push(ix[i], ix[i + 1], ix[i + 2]); else if (car.crease && free(-1)) F.push(ix[i], ix[i + 2], ix[i + 1]); }
    was += ix.length / 3; back += F.length / 3; now += (I.length + F.length) / 3; const l = [I.length && pack(g, I), F.length && pack(g, F)].filter(Boolean); if (l[1] || (!I.length && F.length)) { const f = l.at(-1).attributes.normal; for (let i = 0; i < f.count; i++) f.setXYZ(i, -f.getX(i), -f.getY(i), -f.getZ(i)); } p.g = l.length === 2 ? joined(l) : l[0] ?? pack(g, []); }
  base.splice(0, base.length, ...base.filter((p) => p.g.index.count)); console.log('nadwozie', was, '→', now, 'widocznych, odwróconych', back);
}
// Wymiary dla ruchu, cieni i ludzi w środku; zbiera je scripts/auta/spis.mjs.
function measure() {
  const v = new THREE.Vector3(), g = new THREE.Box3(), at = []; for (const p of base) if (p.m[3] === CABIN) for (const i of p.g.index.array) { v.fromBufferAttribute(p.g.attributes.position, i); g.expandByPoint(v); at.push(v.clone()); }
  const side = at.filter((q) => Math.abs(q.z) > 0.8 * g.max.z), belt = side.map((q) => q.y).sort((a, b) => a - b)[Math.floor(side.length * 0.04)], n = (x) => +x.toFixed(3), front = Math.min(g.max.x, car.cab?.front ?? 9), van = car.H > 1.75, seat = front - (van ? 1.0 : 1.12);
  let wideAt = 0; for (const p of base) for (const i of p.g.index.array) { v.fromBufferAttribute(p.g.attributes.position, i); if (v.y > 0.3 && v.y < belt - 0.12) wideAt = Math.max(wideAt, Math.abs(v.z)); } // bez lusterek
  const cab = { belt: n(belt + 0.02), roof: n(g.max.y - 0.01), front: n(front), rear: n(g.min.x), z: n(g.max.z - 0.03), pillar: n(seat - 0.12), seats: [n(seat), seat - 0.97 > g.min.x + 0.25 ? n(seat - 0.97) : -8, n(Math.min(car.H - 0.33, belt + 0.27))], ...car.cab };
  writeFileSync(here(`./wymiary/${id}.json`), JSON.stringify({ L: n(B.max.x - B.min.x), W: n(2 * wideAt), H: n(car.H), r: n(R), arch: n(R + 0.045), wheels: WX.map(n), door: [n(seat), n(Math.abs(hit(skin, [seat, 0.62, 3], [0, 0, -1])?.p.z ?? wideAt))], cab }));
}
