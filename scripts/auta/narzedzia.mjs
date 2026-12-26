// Gotowy model auta (.glb) → mały plik gry (public/modele/auta/*.dat). Wspólne narzędzia; opis każdego auta leży w osobnym pliku obok.
// Upraszcza meshoptimizer (z wagą normalnych, więc odbicia w lakierze zostają gładkie), zacienienie zakamarków liczy three-mesh-bvh.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import * as THREE from 'three';
import { MeshoptSimplifier } from 'meshoptimizer';
import { MeshBVH } from 'three-mesh-bvh';
await MeshoptSimplifier.ready;

// Rodzaje materiału jak MAT w src/world/vehicle.js. PANE: szyba, za którą jest siatka; CABIN: szyba z wnętrzem liczonym w shaderze.
export const MATTE = 0, GLOSS = 1, PAINT = 2, HEAD = 7, PANE = 10, METAL = 11, LAMP = 12, CABIN = 13;
export const RUBBER = [0.02, 0.02, 0.021, MATTE], BLACK = [0.008, 0.008, 0.009, MATTE], glassy = (m) => m[3] === PANE || m[3] === CABIN;

// Części z pliku .glb: { name, up (nazwa rodzica), mat, g } w układzie sceny. Bez kompresji geometrii; tekstury przygotowuje osobno atlas.py.
export function readGlb(path) {
  const b = readFileSync(path), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n), out = [];
  const T = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, C = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const get = (i) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], A = T[a.componentType], c = C[a.type], z = A.BYTES_PER_ELEMENT, st = v.byteStride || c * z, o = (v.byteOffset || 0) + (a.byteOffset || 0), r = new A(a.count * c), d = new DataView(bin.buffer, bin.byteOffset), f = { 1: 'getUint8', 2: 'getUint16', 4: A === Float32Array ? 'getFloat32' : 'getUint32' }[z]; for (let k = 0; k < a.count; k++) for (let q = 0; q < c; q++) r[k * c + q] = d[f](o + k * st + q * z, true); return r; };
  const walk = (i, M, up) => { const q = j.nodes[i], m = new THREE.Matrix4(); if (q.matrix) m.fromArray(q.matrix); else m.compose(new THREE.Vector3(...(q.translation ?? [0, 0, 0])), new THREE.Quaternion(...(q.rotation ?? [0, 0, 0, 1])), new THREE.Vector3(...(q.scale ?? [1, 1, 1]))); m.premultiply(M); const name = q.name || up;
    if (q.mesh !== undefined) j.meshes[q.mesh].primitives.forEach((p) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(get(p.attributes.POSITION)), 3)); if (p.attributes.NORMAL !== undefined) g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(get(p.attributes.NORMAL)), 3)); if (p.attributes.TEXCOORD_0 !== undefined) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(get(p.attributes.TEXCOORD_0)), 2)); g.setIndex([...(p.indices !== undefined ? get(p.indices) : Array(g.attributes.position.count).keys())]); if (!g.attributes.normal) g.computeVertexNormals(); g.applyMatrix4(m); if (m.determinant() < 0) flip(g); out.push({ name, up, mat: j.materials[p.material]?.name ?? '', g }); });
    for (const c of q.children ?? []) walk(c, m, name); };
  for (const i of j.scenes[j.scene ?? 0].nodes) walk(i, new THREE.Matrix4(), ''); return out;
}
export const flip = (g) => { const a = g.index.array; for (let i = 0; i < a.length; i += 3) [a[i], a[i + 1]] = [a[i + 1], a[i]]; return g; };
export const box = (g) => { g.computeBoundingBox(); return g.boundingBox; };
export const clean = (g, uv = false) => { for (const k in g.attributes) if (k !== 'position' && k !== 'normal' && !(uv && k === 'uv')) g.deleteAttribute(k); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); return g; };
export const tris = (g) => g.index.count / 3;

// Osobne kawałki siatki (np. jeden fotel z czterech). Punkty w tym samym miejscu liczą się jako połączone.
export function islands(g) {
  const p = g.attributes.position, id = new Map(), up = [], of = [], root = (a) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
  for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 5e3)},${Math.round(p.getY(i) * 5e3)},${Math.round(p.getZ(i) * 5e3)}`; if (!id.has(k)) { id.set(k, up.length); up.push(up.length); } of.push(id.get(k)); }
  const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const a = root(of[ix[i]]); up[root(of[ix[i + 1]])] = a; up[root(of[ix[i + 2]])] = a; }
  const out = new Map(); for (let i = 0; i < ix.length; i += 3) { const r = root(of[ix[i]]); if (!out.has(r)) out.set(r, []); out.get(r).push(ix[i], ix[i + 1], ix[i + 2]); }
  return [...out.values()].map((l) => pack(g, l));
}
// Siatka z samych użytych punktów.
export function pack(g, ix) {
  const to = new Map(), P = [], N = [], T = [], p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv, I = Array.from(ix, (i) => { if (!to.has(i)) { to.set(i, to.size); if (t) T.push(t.getX(i), t.getY(i)); P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); } return to.get(i); });
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); if (t) o.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); o.setIndex(I); return o;
}
// Skleja punkty w tym samym miejscu o prawie tej samej normalnej; bez tego każdy trójkąt byłby osobny i nie dałby się uprościć.
export function weld(g, cos = 0.8) {
  const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv, at = new Map(), to = new Int32Array(p.count); for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 2e4)},${Math.round(p.getY(i) * 2e4)},${Math.round(p.getZ(i) * 2e4)}`, l = at.get(k) ?? []; if (!l.length) at.set(k, l); const j = l.find((q) => n.getX(q) * n.getX(i) + n.getY(q) * n.getY(i) + n.getZ(q) * n.getZ(i) > cos && (!t || Math.abs(t.getX(q) - t.getX(i)) + Math.abs(t.getY(q) - t.getY(i)) < 1e-3)); to[i] = j ?? i; if (j === undefined) l.push(i); }
  const I = []; for (let i = 0; i < g.index.count; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => to[g.index.getX(i + k)]); if (a !== b && b !== c && a !== c) I.push(a, b, c); } return pack(g, I);
}
// Uproszczenie do części `k` trójkątów, ale nie gorzej niż `err` metra. `lock` trzyma brzegi, żeby szczeliny między blachami zostały równe.
export function simplify(g, k, err, { lock = true, sloppy = false, soft = false } = {}) {
  g = weld(g, soft ? 0.5 : 0.9);
  const P = g.attributes.position.array, ix = new Uint32Array(g.index.array), want = Math.max(3, Math.floor((ix.length / 3) * k) * 3), size = MeshoptSimplifier.getScale(P, 3); if (ix.length < 60) return g;
  const [r] = sloppy ? MeshoptSimplifier.simplifySloppy(ix, P, 3, null, want, err / size) : MeshoptSimplifier.simplifyWithAttributes(ix, P, 3, ...marks(g, soft), null, want, err / size, lock ? ['LockBorder'] : soft ? ['Prune'] : []); return pack(g, r);
}
// Cechy pilnowane przy upraszczaniu: normalna i, jeśli jest, miejsce na teksturze.
const marks = (g, soft) => { const n = g.attributes.normal.array, t = g.attributes.uv?.array, w = soft ? 0.12 : 0.6, q = soft ? 0.12 : 1.2; if (!t) return [n, 3, [w, w, w]]; const c = n.length / 3, a = new Float32Array(c * 5); for (let i = 0; i < c; i++) a.set([n[i * 3], n[i * 3 + 1], n[i * 3 + 2], t[i * 2], t[i * 2 + 1]], i * 5); return [a, 5, [w, w, w, q, q]]; };
export const joined = (l) => { const P = [], N = [], I = [], T = [], add = (to, a) => { for (let i = 0; i < a.length; i++) to.push(a[i]); }, uv = l.length > 0 && l.every((g) => g.attributes.uv); let o = 0; for (const g of l) { add(P, g.attributes.position.array); add(N, g.attributes.normal.array); if (uv) add(T, g.attributes.uv.array); for (const i of g.index.array) I.push(i + o); o += g.attributes.position.count; } const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); if (uv) r.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); r.setIndex(I); return r; };

// Odsłonięcie nieba i otoczenia w każdym punkcie (0…1): promienie z półkuli, najdalej 0,9 m, plus jezdnia od dołu.
export function shade(g, tree, rays = 40, far = 0.9) {
  const p = g.attributes.position, n = g.attributes.normal, out = new Float32Array(p.count), N = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), ray = new THREE.Ray();
  const dirs = [...Array(rays).keys()].map((i) => { const u = (i + 0.5) / rays, a = i * 2.399963, r = Math.sqrt(u); return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - u)]; });
  for (let i = 0; i < p.count; i++) { N.fromBufferAttribute(n, i).normalize(); A.set(Math.abs(N.y) < 0.9 ? 0 : 1, Math.abs(N.y) < 0.9 ? 1 : 0, 0).cross(N).normalize(); B.crossVectors(N, A); let s = 0;
    for (const d of dirs) { ray.direction.set(0, 0, 0).addScaledVector(A, d[0]).addScaledVector(B, d[1]).addScaledVector(N, d[2]); ray.origin.fromBufferAttribute(p, i).addScaledVector(N, 0.006); const h = tree.raycastFirst(ray, THREE.DoubleSide, 0, far), down = ray.direction.y < 0 ? -ray.origin.y / ray.direction.y : 9; s += h ? 0.25 * (h.distance / far) : down < far ? 0.55 : 1; }
    out[i] = s / rays; }
  return out;
}
export const treeOf = (l) => new MeshBVH(joined(l));
// Punkt na powierzchni nadwozia: promień z zewnątrz.
export function hit(tree, from, dir) { const r = new THREE.Ray(new THREE.Vector3(...from), new THREE.Vector3(...dir).normalize()), h = tree.raycastFirst(r, THREE.DoubleSide); if (!h) return null; const n = h.face.normal.clone(); if (n.dot(r.direction) > 0) n.negate(); return { p: h.point, n }; }
// Płaski kształt (THREE.Shape, metry) naklejony na nadwozie: `at(u, v)` daje początek promienia, `up` to odsunięcie od blachy, `deep` grubość.
export function stick(tree, shapes, at, dir, up = 0.004, deep = 0, curve = 4) {
  const g = deep ? new THREE.ExtrudeGeometry(shapes, { depth: deep, bevelEnabled: false, curveSegments: curve }) : new THREE.ShapeGeometry(shapes, 8), p = g.attributes.position; clean(g); let bad = 0;
  for (let i = 0; i < p.count; i++) { const h = hit(tree, at(p.getX(i), p.getY(i)), dir); if (!h) { bad++; continue; } const q = h.p.addScaledVector(new THREE.Vector3(...dir).normalize(), -(up + p.getZ(i))); p.setXYZ(i, q.x, q.y, q.z); }
  if (bad) console.log('  poza blachą:', bad, 'z', p.count); g.computeVertexNormals(); return g;
}

// Gęsty płat przylegający do blachy: `f(s, t)` → (u, v) kształtu, `at(u, v)` początek promienia.
export function patch(tree, f, at, dir, up, n, m) {
  const P = [], I = [], d = new THREE.Vector3(...dir).normalize(); for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const h = hit(tree, at(...f(i / n, j / m)), dir), q = h ? h.p.addScaledVector(d, -up) : new THREE.Vector3(NaN); P.push(q.x, q.y, q.z); }
  const W = n + 1; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * W + i, c = [a, a + 1, a + W + 1, a + W]; if (c.some((k) => Number.isNaN(P[k * 3]))) continue; I.push(c[0], c[1], c[2], c[0], c[2], c[3]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.map((v) => (Number.isNaN(v) ? 0 : v)), 3)); g.setIndex(I); g.computeVertexNormals(); const N = new THREE.Vector3(); let s = 0; for (let i = 0; i < I.length; i++) s += N.fromBufferAttribute(g.attributes.normal, I[i]).dot(d); if (s > 0) flip(g); g.computeVertexNormals(); return pack(g, g.index.array);
}

// Zapis. parts: lista poziomów, w każdym [{ g, m: [r, g, b, rodzaj], hub: [x, y, z, w], ao }]. Szyby (rodzaj 10 i 13) idą na początek. Gdy któraś część ma uv, zapisujemy też miejsca na atlasie (65535 = część bez tekstury). `info.metr`: ile jednostek ma metr; domyślne 10 000 wystarcza do 3,2 m od środka.
export function save(path, levels, info) {
  const mats = [], key = (p) => { const k = JSON.stringify([p.m, p.hub ?? [0, 0, 0, 0]]); let i = mats.indexOf(k); if (i < 0) i = mats.push(k) - 1; return i; }, head = { ...info, lods: [] }, blocks = [], pane = (p) => glassy(p.m); head.uv = levels.some((L) => L.some((p) => p.g.attributes.uv));
  for (const L of levels) { L.sort((a, b) => pane(b) - pane(a)); const V = L.reduce((s, p) => s + p.g.attributes.position.count, 0), K = L.reduce((s, p) => s + p.g.index.count, 0), pos = new Int16Array(V * 3), nor = new Int16Array(V * 3), ao = new Uint8Array(V), mat = new Uint8Array(V), ix = new Int32Array(K), uv = new Uint16Array(head.uv ? V * 2 : 0).fill(65535); let v = 0, k = 0, last = 0;
    for (const p of L) { const P = p.g.attributes.position, N = p.g.attributes.normal, T = p.g.attributes.uv, m = key(p); if (T) for (let i = 0; i < T.count; i++) { uv[(v + i) * 2] = Math.round(Math.min(1, Math.max(0, T.getX(i))) * 65534); uv[(v + i) * 2 + 1] = Math.round(Math.min(1, Math.max(0, T.getY(i))) * 65534); } for (const i of p.g.index.array) { const q = i + v; ix[k++] = q - last; last = q; } for (let i = 0; i < P.count; i++, v++) { for (let c = 0; c < 3; c++) { pos[v * 3 + c] = Math.round(P.getComponent(i, c) * (info.metr ?? 1e4)); nor[v * 3 + c] = Math.round(N.getComponent(i, c) * 32000); } ao[v] = Math.round(255 * (p.ao ? p.ao[i] : 1)); mat[v] = m; } }
    head.lods.push([V, K]); blocks.push(ix, pos, nor, ao, mat); if (head.uv) blocks.push(uv); }
  head.mats = mats.map((s) => JSON.parse(s)); if (mats.length > 255) throw new Error('za dużo materiałów');
  // Bajty tej samej wagi obok siebie pakują się dużo lepiej.
  const planes = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), z = a.BYTES_PER_ELEMENT, n = a.length, o = Buffer.alloc(b.length); for (let c = 0; c < z; c++) for (let i = 0; i < n; i++) o[c * n + i] = b[i * z + c]; return o; };
  const h = Buffer.from(JSON.stringify(head)), len = Buffer.alloc(4); len.writeUInt32LE(h.length); const f = gzipSync(Buffer.concat([len, h, ...blocks.map(planes)]), { level: 9 }); mkdirSync(new URL('.', `file://${path}`).pathname, { recursive: true }); writeFileSync(path, f);
  console.log(path, `${Math.round(f.length / 1024)} KB, trójkąty:`, head.lods.map((l) => l[1] / 3).join(' / '));
}
