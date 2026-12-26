// Meble uliczne z gotowych modeli Poly Haven (CC0): node scripts/modele/ulica.mjs <folder z modelami> → public/modele/ulica.dat
// Każdy model w dwóch wersjach: [prostsza (niska i średnia), dokładna (wysoka i ultra)]. Osie i wymiary jak w furniture.js i street.js, więc kolizje się nie zmieniają.
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import * as THREE from 'three';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
await MeshoptSimplifier.ready;
const R = process.argv[2], CELLS = ['set_01_chair', 'set_01_table', 'timber', 'supports', 'armrests', '01_frame', '01_board', 'planter_box_01'], H = 1040;

function load(id) {
  const d = JSON.parse(readFileSync(`${R}/${id}/${id}.gltf`)), bin = d.buffers.map((b) => readFileSync(`${R}/${id}/${b.uri}`)), out = [];
  const get = (i) => { const a = d.accessors[i], v = d.bufferViews[a.bufferView], n = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type], T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType], z = T.BYTES_PER_ELEMENT, s = v.byteStride || n * z, b = bin[v.buffer], o = new T(a.count * n), at = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), D = new DataView(b.buffer, b.byteOffset), f = { 5126: 'getFloat32', 5125: 'getUint32', 5123: 'getUint16' }[a.componentType]; for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) o[k * n + c] = D[f](at + k * s + c * z, true); return o; };
  for (const n of d.nodes) if (n.mesh !== undefined) for (const p of d.meshes[n.mesh].primitives) {
    const g = new THREE.BufferGeometry(), name = d.materials[p.material].name, cell = CELLS.findIndex((c) => name.endsWith(c)); g.setAttribute('position', new THREE.BufferAttribute(get(p.attributes.POSITION), 3)); g.setAttribute('normal', new THREE.BufferAttribute(get(p.attributes.NORMAL), 3)); g.setAttribute('uv', new THREE.BufferAttribute(get(p.attributes.TEXCOORD_0), 2)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(get(p.indices)), 1));
    const q = new THREE.Quaternion(...(n.rotation ?? [0, 0, 0, 1])); out.push({ name: n.name, cell, g, q });
  }
  return out;
}
const seats = load('modular_street_seating'), set = load('outdoor_table_chair_set_01'), pick = (l, n) => { const m = l.find((q) => q.name.endsWith(n)); if (!m) throw new Error(n); return { ...m, g: m.g.clone() }; };
const centre = (m, y = 0) => { m.g.computeBoundingBox(); const c = m.g.boundingBox.getCenter(new THREE.Vector3()); m.g.translate(-c.x, y - m.g.boundingBox.min.y, -c.z); return m; };
// Krzesło: własne osie z węzłem, przód do +z; prostujemy je, bo w pliku stoi lekko skręcone. Siedzisko ma w grze 46 cm.
function chair() { const m = pick(set, 'chair_01'); const P = m.g.attributes.position; let sx = 0, sz = 0, a = 0, best = 1e9; for (let t = -0.5; t <= 0.5; t += 0.01) { m.g.computeBoundingBox(); const g = m.g.clone().rotateY(t); g.computeBoundingBox(); const w = g.boundingBox.max.x - g.boundingBox.min.x; if (w < best) { best = w; a = t; } } m.g.rotateY(a); centre(m); m.g.scale(1.17, 1.17, 1.17); m.g.computeBoundingBox(); console.log('krzesło: skręt', a.toFixed(2), 'szer.', (best * 1.17).toFixed(2), 'głęb.', (m.g.boundingBox.max.z * 2).toFixed(2)); return m; }
const table = centre(pick(set, '_table')), C = chair();
const cafe = [table, ...[0, 1, 2, 3].map((k) => ({ ...C, g: C.g.clone().rotateY(-Math.PI / 2).translate(0.79, 0, 0).rotateY((k * Math.PI) / 2 + Math.PI / 4) }))];
// Ławka: 1 m wzdłuż x, gra rozciąga ją do długości (zwykle 2 m), więc nogi są tu o połowę węższe. Oparcie po stronie −z.
const L = 1 / 1.84, seat = () => { const m = pick(seats, '_bench'); m.g.translate(0, 0.452, 0).scale(L, 1, 0.85); return m; }, leg = (x) => { const m = pick(seats, 'legs_double'); m.g.scale(0.5, 0.965, 0.85).translate(x, 0, 0); return m; };
const back = () => { const m = pick(seats, 'seat_back'); m.g.applyQuaternion(m.q); m.g.computeBoundingBox(); const b = m.g.boundingBox; m.g.translate(-(b.min.x + b.max.x) / 2, 0.44, 0).scale(0.94 / (b.max.x - b.min.x), 1, 0.85); return m; }, arm = (n, x) => { const m = pick(seats, n); m.g.scale(0.5, 1, 0.85).translate(x, 0.45, 0); return m; };
const bench = [seat(), leg(-0.36), leg(0.36)], backed = [...bench, back(), arm('back_support_r', -0.455), arm('back_support_l', 0.455)];
const board = load('standing_chalkboard_01'); for (const m of board) { if (m.cell === 6) { const P = m.g.attributes.position, U = m.g.attributes.uv, N = m.g.attributes.normal; m.g.computeBoundingBox(); const b = m.g.boundingBox; for (let i = 0; i < P.count; i++) { const u = (P.getX(i) - b.min.x) / (b.max.x - b.min.x), v = (P.getY(i) - b.min.y) / (b.max.y - b.min.y); U.setXY(i, 0.01 + 0.98 * (N.getZ(i) > 0 ? u : 1 - u), 0.01 + 0.98 * (1 - v)); } } m.g.scale(0.7, 0.7, 0.7); }
const box = load('planter_box_01'); for (const m of box) { centre(m); m.g.scale(0.97, 1.62, 1.27); }
const MODELS = { cafe: [cafe, [2600, 8200]], bench: [bench, [500, 2400]], backed: [backed, [900, 3600]], board: [board, [300, 1000]], planter: [box, [800, 1500]] };

const head = {}, parts = []; let at = 0; const put = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), o = at; parts.push(b); at += b.length; const pad = (4 - (at % 4)) % 4; parts.push(Buffer.alloc(pad)); at += pad; return o; };
for (const [name, [list, goals]] of Object.entries(MODELS)) {
  const total = list.reduce((s, m) => s + m.g.index.count / 3, 0);
  head[name] = goals.map((goal) => {
    const P = [], N = [], U = [], I = [];
    for (const { g, cell } of list) {
      if (cell < 0) throw new Error(`${name}: brak pola atlasu`); const p = g.attributes.position.array, n = g.attributes.normal.array, u = g.attributes.uv.array, k = p.length / 3, T = new Float32Array(k * 5); for (let i = 0; i < k; i++) T.set([n[i * 3], n[i * 3 + 1], n[i * 3 + 2], u[i * 2], u[i * 2 + 1]], i * 5);
      const n0 = g.index.count, want = Math.min(n0, Math.max(12, Math.floor((n0 * goal) / total / 3)) * 3), lo = u.reduce((a, b) => Math.min(a, b), 9), hi = u.reduce((a, b) => Math.max(a, b), -9); if (lo < -0.01 || hi > 1.01) throw new Error(`${name} pole ${cell}: uv ${lo}…${hi}`);
      let [ix] = want < n0 ? MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(g.index.array), p, 3, T, 5, [0.3, 0.3, 0.3, 0.6, 0.6], null, want, 1, []) : [g.index.array]; if (ix.length > want * 1.3) [ix] = MeshoptSimplifier.simplifySloppy(new Uint32Array(g.index.array), p, 3, null, want, 1);
      const seen = new Map(), [cx, cy] = [cell % 4, cell >> 2];
      for (const i of ix) { if (!seen.has(i)) { seen.set(i, P.length / 3); P.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); const l = Math.hypot(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]) || 1; N.push(n[i * 3] / l, n[i * 3 + 1] / l, n[i * 3 + 2] / l); U.push((cx + Math.min(0.998, Math.max(0.002, u[i * 2]))) / 4, ((cy + Math.min(0.998, Math.max(0.002, u[i * 2 + 1]))) * 512) / H); } I.push(seen.get(i)); }
    }
    if (P.length / 3 > 65535) throw new Error(name); const b = [0, 1, 2].map((c) => { let a = 9, z = -9; for (let i = c; i < P.length; i += 3) { a = Math.min(a, P[i]); z = Math.max(z, P[i]); } return `${a.toFixed(2)}…${z.toFixed(2)}`; });
    console.log(name, I.length / 3, 'trójkątów', P.length / 3, 'wierzchołków', b.join(' '));
    return { v: P.length / 3, i: I.length, p: put(Int16Array.from(P, (x) => Math.round(x * 1e4))), n: put(Int8Array.from(N, (x) => Math.round(x * 127))), u: put(Uint16Array.from(U, (x) => Math.round(x * 65535))), x: put(Uint16Array.from(I)) };
  });
}
const h = Buffer.from(JSON.stringify(head)), pad = Buffer.alloc((4 - (h.length % 4)) % 4, 32), n = Buffer.alloc(4); n.writeUInt32LE(h.length + pad.length); const out = gzipSync(Buffer.concat([n, h, pad, ...parts]), { level: 9 }); writeFileSync(new URL('../../public/modele/ulica.dat', import.meta.url), out); console.log('plik', out.length);
