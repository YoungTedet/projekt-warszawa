// Pobrany model tramwaju (docs/modele-aut.md) → public/modele/pojazdy/tramwaj.dat: czoło, człon z drzwiami i człon środkowy,
// każdy z bliska i z daleka, w barwach Warszawy, bez napisów i znaku z Adelajdy.
// Użycie: node scripts/pojazdy/tramwaj.mjs <tramwaj-niski.glb>
import * as THREE from 'three';
import { fileURLToPath } from 'node:url';
import { readGlb, clean, box, tris, weld, simplify, joined, treeOf, hit, save, BLACK, MATTE, GLOSS, PAINT, LAMP, CABIN } from '../auta/narzedzia.mjs';
import { TRAM } from '../../src/data/tramwaj.js';

const BOARD = 6, DECAL = 9, lin = (hex) => new THREE.Color(hex).toArray();
const YELLOW = [...lin('#f0a200'), PAINT], RED = [...lin('#c40f16'), PAINT], ROOF = [0.1, 0.103, 0.106, GLOSS], INK = [0.01, 0.0105, 0.011, GLOSS], GLASS = [0, 0, 0, CABIN], GREY = [0.16, 0.165, 0.17, MATTE], SILL = [...lin('#d9a208'), GLOSS];
// Materiały modelu; `null` = nie bierzemy (napisy, znak, koła, przeguby i wnętrze).
const OF = { material_24: YELLOW, material_27: YELLOW, material: YELLOW, material_7: YELLOW, Color_000: YELLOW, Color_000_0: YELLOW, default_face_material: YELLOW, material_32: INK, material_30: INK, Color_008: INK, Color_008_0: INK, Charcoal: INK, Charcoal_0: INK, Color_007: INK,
  material_12: GLASS, material_23: GLASS, material_25: SILL, Color_006_0: GREY, Color_002: [0.95, 0.96, 0.93, LAMP], material_31: [0.42, 0.008, 0.006, LAMP],
  material_28: null, '10_0': null, Color_A01: null, material_37: null, Color_I16: null, Color_I16_0: null, Color_G11: null, Color_D01: null, Color_007_0: null, Color_005: null, Color_005_0: null, Color_004: null, Color_004_0: null, '1.00.00.0': null, '1.00.40.0': null, '1.00.70.1': null, '1.01.01.0': null, material_0: null, Color_006: null };
const TWO = new Set(['Color_000', 'Charcoal', 'material_12', 'Color_008_0', 'material_27', 'material_30', 'material_32']); // te materiały mają jedną blachę widoczną z obu stron; pozostałe po dwie, każda w swoją stronę
const { SX, SY, SZ, BAND, TOP, DOOR } = TRAM.model, NAMES = ['czolo', 'drzwi', 'srodek'];

// Tnie siatkę płaszczyzną prostopadłą do osi: [część poniżej v, część powyżej].
function cut(g, axis, v) {
  const p = g.attributes.position, n = g.attributes.normal, I = g.index.array, out = [[], []];
  const at = (i) => [p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)], mix = (a, b) => { const t = (v - a[axis]) / (b[axis] - a[axis]); return a.map((q, k) => q + (b[k] - q) * t); };
  for (let i = 0; i < I.length; i += 3) { const T = [at(I[i]), at(I[i + 1]), at(I[i + 2])]; for (const s of [0, 1]) { const inside = (a) => (s ? a[axis] >= v : a[axis] <= v), P = []; T.forEach((a, k) => { const b = T[(k + 1) % 3]; if (inside(a)) P.push(a); if ((a[axis] - v) * (b[axis] - v) < 0) P.push(mix(a, b)); }); for (let k = 2; k < P.length; k++) out[s].push(P[0], P[k - 1], P[k]); } }
  return out.map((l) => { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(l.flatMap((a) => a.slice(0, 3)), 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(l.flatMap((a) => a.slice(3)), 3)); o.setIndex([...l.keys()]); return weld(o, 0.9); });
}

// Model ma część ścian odwróconą na lewą stronę i podwójne poszycie. Promienie z obu stron każdego trójkąta mówią, która patrzy na zewnątrz; ścian niewidocznych z żadnej nie bierzemy.
const WAYS = [[0, 0], [0.7, 0], [0.7, 2.1], [0.7, 4.2], [0.95, 1], [0.95, 3.1], [0.95, 5.2]].map(([r, a]) => [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)]);
function outward(g, tree, both) {
  const p = g.attributes.position, n = g.attributes.normal, I = g.index.array, P = [], N = [], v = (i) => new THREE.Vector3().fromBufferAttribute(p, i), ray = new THREE.Ray(), A = new THREE.Vector3(), B = new THREE.Vector3(), F = new THREE.Vector3();
  const free = (o, f) => { A.set(Math.abs(f.y) < 0.9 ? 0 : 1, Math.abs(f.y) < 0.9 ? 1 : 0, 0).cross(f).normalize(); B.crossVectors(f, A); ray.origin.copy(o).addScaledVector(f, 0.003); let k = 0; for (const [a, b, c] of WAYS) { ray.direction.set(0, 0, 0).addScaledVector(A, a).addScaledVector(B, b).addScaledVector(f, c); if (!tree.raycastFirst(ray, THREE.DoubleSide)) k++; } return k; };
  for (let i = 0; i < I.length; i += 3) { let T = [I[i], I[i + 1], I[i + 2]]; const q = T.map(v), f = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])); if (f.lengthSq() < 1e-14) continue; f.normalize(); F.copy(f).negate(); let a = 0, b = 0;
    for (const w of [[1, 1, 1], [8, 1, 1], [1, 8, 1], [1, 1, 8]]) { const o = new THREE.Vector3(), sum = w[0] + w[1] + w[2]; q.forEach((c, k) => o.addScaledVector(c, w[k] / sum)); a += free(o, f); if (both) b += free(o, F); }
    if (!a && !b) continue; if (b > a) { T = [T[0], T[2], T[1]]; f.negate(); }
    for (const j of T) { const m = new THREE.Vector3().fromBufferAttribute(n, j); if (m.dot(f) < 0) m.negate(); if (m.lengthSq() < 0.5) m.copy(f); P.push(...v(j).toArray()); N.push(...m.toArray()); } }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setIndex([...Array(P.length / 3).keys()]); return P.length ? weld(o, 0.9) : null;
}
const wall = (w, h, d, x, y, z) => clean(new THREE.BoxGeometry(w, h, d).translate(x, y, z)); // zaślepka: końce członu i jezdnia, żeby promienie nie uciekały przez otwarte przeguby

// Owalny znak przewoźnika nad oknem kabiny jest wycięty w blasze: bierzemy jego położenie i pochylenie, wyrzucamy kawałki i zakrywamy otwór gładką blachą.
const EMBLEM = [2.09, 2.55, 2.82, 3.11];
const ovals = [];
function oval(g, m) {
  const P = g.attributes.position, [x0, x1, y0, y1] = EMBLEM;
  for (const s of [1, -1]) {
    const Q = []; for (let i = 0; i < P.count; i++) if (P.getZ(i) * s > 0.4 && P.getX(i) > x0 && P.getX(i) < x1 && P.getY(i) > y0 && P.getY(i) < y1) Q.push([P.getX(i), P.getY(i)]);
    const mid = [0, 1].map((k) => (Math.min(...Q.map((q) => q[k])) + Math.max(...Q.map((q) => q[k]))) / 2), D = Q.map(([x, y]) => [x - mid[0], y - mid[1]]), sum = (f) => D.reduce((n, d) => n + f(d), 0), a = 0.5 * Math.atan2(2 * sum(([x, y]) => x * y), sum(([x]) => x * x) - sum(([, y]) => y * y)), C = Math.cos(a), S = Math.sin(a);
    ovals.push({ m, s, mid, C, S, R: [Math.max(...D.map(([x, y]) => Math.abs(x * C + y * S))), Math.max(...D.map(([x, y]) => Math.abs(y * C - x * S)))] }); }
}
// Ta blacha: powierzchnia z = a + bx + cy + dx² + exy + fy² dopasowana do blachy tuż dookoła.
function cover({ s, mid, C, S, R }, tree) {
  const row = (x, y) => [1, x, y, x * x, x * y, y * y], at = (c, x, y) => row(x, y).reduce((n, r, k) => n + r * c[k], 0), turn = (u, v) => [u * C - v * S, u * S + v * C]; let pts = [], c;
  for (const q of [1.12, 1.22, 1.32, 1.42]) for (let i = 0; i < 40; i++) { const [x, y] = turn(Math.cos(i * Math.PI / 20) * R[0] * q, Math.sin(i * Math.PI / 20) * R[1] * q), h = hit(tree, [x + mid[0], y + mid[1], s * 9], [0, 0, -s]); if (h) pts.push([x, y, h.p.z]); }
  for (let k = 0; k < 6; k++) { c = solve(pts.map(([x, y, z]) => [row(x, y), z])); const far = pts.map(([x, y, z]) => Math.abs(at(c, x, y) - z)), m = Math.max(0.004, [...far].sort((p, q) => p - q)[Math.floor(far.length * 0.85)]); pts = pts.filter((_, n) => far[n] <= m); }
  const g = new THREE.RingGeometry(0, 1.05, 28, 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const [x, y] = turn(P.getX(i) * R[0] * s, P.getY(i) * R[1]); P.setXYZ(i, x + mid[0], y + mid[1], at(c, x, y) + s * 0.004); } g.computeVertexNormals(); g.deleteAttribute('uv'); return g;
}

const all = readGlb(process.argv[2]), units = TRAM.model.cuts.slice(0, 3).map(() => []);
for (const s of all) {
  const b = box(s.g), k = TRAM.model.cuts.findIndex((c, i) => b.min.x > c - 0.35 && b.max.x < TRAM.model.cuts[i + 1] + 0.05), m = OF[s.mat];
  if (k < 0 || k > 2 || !m) { if (m === undefined && k >= 0 && k < 3) console.log('nieznany materiał', s.mat, s.name); continue; }
  if (/^Object_(63|55|59|83|84|90|91)$/.test(s.name)) continue; // pudła w środku i osłony kół
  const c = (TRAM.model.cuts[k] + TRAM.model.cuts[k + 1]) / 2; clean(s.g);
  s.g.applyMatrix4(new THREE.Matrix4().set(-SX, 0, 0, c * SX, 0, SY, 0, 0, 0, 0, -SZ, -1.29 * SZ, 0, 0, 0, 1));  if (k === 0 && s.name === 'Object_294') oval(s.g, YELLOW);
  if (k === 0 && /^Object_(283|294)$/.test(s.name)) { const [x0, x1, y0, y1] = EMBLEM; let a = s.g; const keep = []; for (const [ax, lo, hi] of [[0, x0, x1], [1, y0, y1]]) { const [p, q] = cut(a, ax, lo), [m1, n] = cut(q, ax, hi); keep.push(p, n); a = m1; } s.g = joined(keep.filter((g) => g.index.count)); }
  units[k].push({ g: s.g, m, mat: s.mat });
}
// Najmniejsze kwadraty: rows = [[wiersz, wartość]].
function solve(rows) { const n = rows[0][0].length, M = Array.from({ length: n }, () => new Float64Array(n + 1)); for (const [r, x] of rows) for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) M[i][j] += r[i] * r[j]; M[i][n] += r[i] * x; } for (let i = 0; i < n; i++) M[i][i] += 1e-9;
  for (let i = 0; i < n; i++) { let p = i; for (let j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j; [M[i], M[p]] = [M[p], M[i]]; for (let j = 0; j < n; j++) if (j !== i) { const f = M[j][i] / M[i][i]; for (let k = i; k <= n; k++) M[j][k] -= f * M[i][k]; } } return M.map((r, i) => r[n] / r[i]); }
const near = [], far = [];
units.forEach((U, k) => {
  const all = box(joined(U.map((p) => p.g))), tree0 = treeOf([...U.map((p) => p.g), wall(0.02, 4, 3, all.min.x - 0.02, 2, 0), ...(k ? [wall(0.02, 4, 3, all.max.x + 0.02, 2, 0)] : []), wall(12, 0.02, 5, 0, all.min.y - 0.02, 0)]);
  U = U.map((p) => ({ ...p, g: outward(p.g, tree0, TWO.has(p.mat)) })).filter((p) => p.g);
  // Drzwi: wszystko w ich obrysie na boku staje się skrzydłami, które gra odsuwa (4,25 w aHub.w: skrzydło widać też zamknięte).
  const body = [], add = (g, m, hub) => { if (g.index.count) body.push({ g, m, hub }); };
  for (const p of U) { let rest = [p.g];
    for (const d of TRAM.doors[k]) rest = rest.flatMap((g) => { const [lo, mid0] = cut(g, 0, d - DOOR.w), [mid, hi] = cut(mid0, 0, d + DOOR.w), [low, up0] = cut(mid, 1, DOOR.y[0]), [door, top] = cut(up0, 1, DOOR.y[1]), out = [lo, hi, low, top];
      for (const s of [1, -1]) { const side = s > 0 ? cut(cut(door, 2, 0.8)[1], 2, 9)[0] : cut(door, 2, -0.8)[0]; for (const q of [-1, 1]) { const w = cut(side, 0, d)[q > 0 ? 1 : 0]; add(w, p.m === YELLOW ? INK : p.m, [q, 0, s, 4.25]); } }
      return out; });
    for (const g of rest) { if (p.m !== YELLOW) { add(g, p.m); continue; } const [red, over] = cut(g, 1, BAND), [side, roof] = cut(over, 1, TOP); add(red, RED); add(side, YELLOW); add(roof, ROOF); } }
  if (k === 0) { // tablica nad szybą i numer boczny na masce: płaty leżące na powierzchni modelu
    const tree = treeOf(U.filter((p) => p.m === GLASS || p.m === INK || p.m === YELLOW).map((p) => p.g));
    // Pod starym napisem i znakiem zostały dziury, więc płat idzie po powierzchni dopasowanej do okolicy: x = a + by + cy² + dz² + ez⁴.
    const plate = (y0, y1, w, n, kind, col, up) => { let pts = []; for (let i = 0; i <= 40; i++) for (let j = 0; j <= 12; j++) { const z = w * (i / 40 - 0.5), y = y0 + ((y1 - y0) * j) / 12, h = hit(tree, [9, y, z], [-1, 0, 0]); if (h) pts.push([h.p.x, y, z]); }
      const row = (y, z) => [1, y - y0, (y - y0) ** 2, z * z, z ** 4], at = (c, y, z) => row(y, z).reduce((s, v, k) => s + v * c[k], 0); let c; for (let turn = 0; turn < 8; turn++) { c = solve(pts.map(([x, y, z]) => [row(y, z), x])); const far = pts.map(([x, y, z]) => at(c, y, z) - x), m = Math.max(0.004, [...far].sort((p, q) => p - q)[Math.floor(far.length * 0.8)]); pts = pts.filter((_, k) => far[k] <= m); }
      const g = new THREE.PlaneGeometry(1, 1, n, 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = y0 + (P.getY(i) + 0.5) * (y1 - y0), z = -P.getX(i) * w; P.setXYZ(i, at(c, y, z) + up, y, z); } g.computeVertexNormals(); if (kind === GLOSS) g.deleteAttribute('uv'); body.push({ g, m: [...(col ?? [kind === DECAL ? 1 : 0, 0, 0]), kind] }); };
    for (const o of ovals) body.push({ g: cover(o, tree), m: o.m });
    plate(...TRAM.model.under[0], 10, GLOSS, INK.slice(0, 3), 0.008); plate(...TRAM.model.under[1], 6, GLOSS, INK.slice(0, 3), 0.008);
    plate(...TRAM.model.board, 10, BOARD, null, 0.016); plate(...TRAM.model.number, 4, DECAL, null, 0.016);
  }
  const by = (err, share, o) => { const M = new Map(); for (const p of body) { const K = JSON.stringify([p.m, p.hub]); if (!M.has(K)) M.set(K, { ...p, l: [] }); M.get(K).l.push(p.g); } return [...M.values()].map(({ l, m, hub }) => ({ g: l[0].attributes.uv ? joined(l) : simplify(joined(l), share, err, o), m, hub })); };
  near.push(by(0.004, 0.05, { lock: false, soft: false })); far.push(by(0.03, 0.01, { lock: false, soft: true }));
  console.log(NAMES[k], 'części', U.length, 'źródło', U.reduce((s, p) => s + tris(p.g), 0), 'x', box(joined(body.map((p) => { const g = p.g.clone(); g.deleteAttribute('uv'); return g; }))));
});
save(fileURLToPath(new URL('../../public/modele/pojazdy/tramwaj.dat', import.meta.url)), [...near, ...far], { id: 'tramwaj', metr: 7500 });
