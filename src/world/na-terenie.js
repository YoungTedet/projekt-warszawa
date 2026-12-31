// Kafel na zboczu (tylko okolice Zamku): nawierzchnie pocięte po siatce terenu, budynki osadzone poziomo, cokoły i sama powierzchnia ziemi.
// Zasady: docs/zamek/plan.md.
import * as THREE from 'three';
import { teren } from '../obszar.js';
import { unpack } from '../data/load.js';
import { inPolygon, distToSegment } from '../geo/polygon.js';
import { nadPodestem, odcinki, porecz, PORECZ } from '../data/schody-zbocza.js';

// Dzieli trójkąty wzdłuż linii x, z i przekątnych siatki; wszystkie atrybuty przechodzą liniowo. Trójkąt w całości w jednym oczku zostaje bez zmian.
export function potnij(g) {
  const T = teren.siatka, at = Object.entries(g.attributes), idx = g.index?.array, n = idx ? idx.length : g.attributes.position.count, W = at.reduce((s, [, a]) => s + a.itemSize, 0), V = [], I = [];
  const P = at.findIndex(([k]) => k === 'position'), px = at.slice(0, P).reduce((s, [, a]) => s + a.itemSize, 0), stary = new Map(); let ile = 0;
  const wez = (i) => { const v = new Array(W); let o = 0; for (const [, a] of at) for (let c = 0; c < a.itemSize; c++) v[o++] = a.array[i * a.itemSize + c]; v.id = i; return v; };
  const daj = (v) => { if (v.id !== undefined) { const s = stary.get(v.id); if (s !== undefined) return s; stary.set(v.id, ile); } for (let c = 0; c < W; c++) V.push(v[c]); return ile++; };
  const mix = (a, b, t) => { const v = new Array(W); for (let c = 0; c < W; c++) v[c] = a[c] + (b[c] - a[c]) * t; return v; };
  // Rozcina wielokąt wypukły prostą f = 0 na część ujemną i dodatnią.
  const tnij = (poly, f) => { const d = poly.map(f), A = [], B = []; let ma = false, mb = false; for (const q of d) { if (q < -1e-6) ma = true; if (q > 1e-6) mb = true; } if (!ma) return [null, poly]; if (!mb) return [poly, null];
    for (let i = 0; i < poly.length; i++) { const j = (i + 1) % poly.length, p = poly[i], a = d[i], b = d[j]; if (a <= 1e-6) A.push(p); if (a >= -1e-6) B.push(p); if ((a < -1e-6 && b > 1e-6) || (a > 1e-6 && b < -1e-6)) { const m = mix(p, poly[j], a / (a - b)); A.push(m); B.push(m); } } return [A.length > 2 ? A : null, B.length > 2 ? B : null]; };
  const X = (v) => (v[px] - T.x0) / T.krok, Z = (v) => (v[px + 2] - T.z0) / T.krok, wachlarz = (p) => { const k = p.map(daj); for (let i = 2; i < k.length; i++) I.push(k[0], k[i - 1], k[i]); };
  const pasy = (poly, F, dalej) => { let lo = Infinity, hi = -Infinity; for (const v of poly) { const q = F(v); lo = Math.min(lo, q); hi = Math.max(hi, q); } let r = poly; for (let c = Math.floor(lo + 1e-6) + 1; c < hi - 1e-6 && r; c++) { const [a, b] = tnij(r, (v) => F(v) - c); if (a) dalej(a, c - 1); r = b; } if (r) dalej(r, Math.floor(hi - 1e-6)); };
  for (let i = 0; i < n; i += 3) { const t = [0, 1, 2].map((k) => wez(idx ? idx[i + k] : i + k)); pasy(t, X, (a, ci) => pasy(a, Z, (b, cj) => { const [p, q] = tnij(b, (v) => X(v) - ci - (Z(v) - cj)); if (p) wachlarz(p); if (q) wachlarz(q); })); }
  const out = new THREE.BufferGeometry(); let o = 0; for (const [k, a] of at) { const arr = new a.array.constructor(ile * a.itemSize), calk = !(arr instanceof Float32Array); for (let i = 0; i < ile; i++) for (let c = 0; c < a.itemSize; c++) { const v = V[i * W + o + c]; arr[i * a.itemSize + c] = calk ? Math.round(v) : v; } out.setAttribute(k, new THREE.BufferAttribute(arr, a.itemSize, a.normalized)); o += a.itemSize; }
  out.setIndex(ile > 65535 ? new THREE.BufferAttribute(new Uint32Array(I), 1) : new THREE.BufferAttribute(new Uint16Array(I), 1)); out.computeBoundingSphere(); return out;
}
// Podstawa grupy brył: 75. centyl terenu na obrysie. Od niej liczą się wszystkie wysokości budynku.
const OCZKO = 8; let bazy = null;
export function podstawy(city) {
  const G = new Map(), siatka = new Map(); for (const t of Object.values(city.tiles)) for (const b of t.buildings) { let q = G.get(b.g); if (!q) G.set(b.g, (q = { y: [], b: [] })); q.b.push(b); }
  for (const q of G.values()) { const nisko = q.b.filter((b) => b.y0 < 200), L = nisko.length ? nisko : q.b; for (const b of L) { const r = unpack(b.r[0]); for (let i = 0; i < r.length; i++) { const p = r[i], s = r[(i + 1) % r.length], n = Math.max(1, Math.ceil(Math.hypot(s[0] - p[0], s[1] - p[1]) / 2)); for (let k = 0; k < n; k++) q.y.push(teren.y(p[0] + ((s[0] - p[0]) * k) / n, p[1] + ((s[1] - p[1]) * k) / n)); } } q.y.sort((a, b) => a - b); const base = Math.max(0.01, q.y[Math.floor(q.y.length * 0.75)]);
    for (const b of q.b) { b.baza = base; const r = unpack(b.r[0]); let a = [1e9, 1e9, -1e9, -1e9]; for (const [x, z] of r) a = [Math.min(a[0], x), Math.min(a[1], z), Math.max(a[2], x), Math.max(a[3], z)]; const e = { r, base }; for (let i = Math.floor((a[0] - 3) / OCZKO); i <= Math.floor((a[2] + 3) / OCZKO); i++) for (let j = Math.floor((a[1] - 3) / OCZKO); j <= Math.floor((a[3] + 3) / OCZKO); j++) { const k = i * 4096 + j; siatka.has(k) ? siatka.get(k).push(e) : siatka.set(k, [e]); } } }
  bazy = siatka; return siatka;
}
// Podstawa budynku w punkcie albo najbliższego w zasięgu 3 m; 0 = brak, czyli zwykły teren.
export function baza(x, z, zasieg = 3) { let d = zasieg, y = 0; for (const e of bazy?.get(Math.floor(x / OCZKO) * 4096 + Math.floor(z / OCZKO)) ?? []) { if (inPolygon(x, z, e.r)) return e.base; for (let i = 0; i < e.r.length; i++) { const a = e.r[i], b = e.r[(i + 1) % e.r.length], q = distToSegment(x, z, a[0], a[1], b[0], b[1]); if (q < d) { d = q; y = e.base; } } } return y; }
export function osadz(m) {
  if (m.userData.osadzone) return; m.userData.osadzone = true;
  if (m.isInstancedMesh) { const a = new Float32Array(m.instanceMatrix.count), e = m.instanceMatrix.array; for (let i = 0; i < a.length; i++) a[i] = baza(e[i * 16 + 12], e[i * 16 + 14]); m.geometry = m.geometry.clone(); m.geometry.setAttribute('aBaza', new THREE.InstancedBufferAttribute(a, 1)); return; }
  // Podstawę dostaje cały trójkąt, a nie wierzchołek: róg wspólny dla dwóch domów na zboczu ma dwie podstawy i ściana liczona po wierzchołkach rozciągała się w dziurę.
  // Próbka leży 15 cm w głąb ściany, więc zawsze trafia we właściwy dom. Trójkąty o wspólnych wierzchołkach (całe czworokąty) mają tę samą podstawę.
  const g = m.geometry, p = g.attributes.position, nor = g.attributes.normal, I = g.index?.array, n = I ? I.length : p.count, a = new Float32Array(p.count).fill(-1), el = m.matrix.elements, zna = new Map();
  for (let i = 0; i + 2 < n; i += 3) { const v = I ? [I[i], I[i + 1], I[i + 2]] : [i, i + 1, i + 2]; let y = I ? Math.max(a[v[0]], a[v[1]], a[v[2]]) : -1;
    if (y < 0) { let x = 0, z = 0, nx = 0, nz = 0; for (const k of v) { x += p.getX(k) / 3; z += p.getZ(k) / 3; if (nor) { nx += nor.getX(k); nz += nor.getZ(k); } } const L = Math.hypot(nx, nz); if (L > 0.9) { x -= (nx / L) * 0.15; z -= (nz / L) * 0.15; } x += el[12]; z += el[14]; const klucz = `${Math.round(x * 20)},${Math.round(z * 20)}`; y = zna.get(klucz); if (y === undefined) zna.set(klucz, (y = baza(x, z))); }
    for (const k of v) if (a[k] < 0) a[k] = y; }
  for (let i = 0; i < a.length; i++) if (a[i] < 0) a[i] = 0; g.setAttribute('aBaza', new THREE.BufferAttribute(a, 1));
}
const COKOL = new THREE.MeshLambertMaterial({ color: '#8d8579' });
// Ściana poniżej podstawy budynku, do gruntu po niższej stronie zbocza.
export function cokoly(tile) {
  const p = [], nn = [], ba = []; for (const b of tile.buildings) if (b.y0 < 60 && !b.k && b.baza) for (const f of b.r) { const r = unpack(f); for (let i = 0; i < r.length; i++) { const A = r[i], B = r[(i + 1) % r.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 0.02) continue; const n = Math.ceil(L / 2), nx = (B[1] - A[1]) / L, nz = -(B[0] - A[0]) / L;
    const dol = Math.max(0.01, Math.min(...Array.from({ length: n + 1 }, (_, k) => teren.y(A[0] + ((B[0] - A[0]) * k) / n, A[1] + ((B[1] - A[1]) * k) / n))) - 0.5), up = b.baza - dol; /* wysokości liczone od gruntu, bo pod y = 0 światło uznaje, że to podziemia */
    for (let k = 0; k < n; k++) { const q = [k / n, (k + 1) / n].map((t) => { const x = A[0] + (B[0] - A[0]) * t, z = A[1] + (B[1] - A[1]) * t; return [x, z, teren.y(x, z) - b.baza - 0.4]; }), [a, c] = q; if (a[2] > -0.35 && c[2] > -0.35) continue; const lo = [Math.min(-0.01, a[2]), Math.min(-0.01, c[2])], g = b.y0 / 100 + 0.02;
      for (const [x, y, z] of [[a[0], g, a[1]], [c[0], lo[1], c[1]], [a[0], lo[0], a[1]], [a[0], g, a[1]], [c[0], g, c[1]], [c[0], lo[1], c[1]]]) { p.push(x, y + up, z); nn.push(nx, 0, nz); ba.push(dol); } } } }
  if (!p.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('aBaza', new THREE.Float32BufferAttribute(ba, 1)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, COKOL); COKOL.side = THREE.DoubleSide; m.castShadow = m.receiveShadow = true; m.name = 'cokoły'; return m;
}
// Powierzchnia ziemi: rysuje się pierwsza i jako jedyna nawierzchnia zapisuje głębię, więc zbocze zasłania to, co za nim. Przesunięcie głębi puszcza na wierzch warstwy ulic.
export function ziemia(material) {
  const T = teren.siatka, n = T.nx * T.nz, p = new Float32Array(n * 3), N = new Float32Array(n * 3), I = new Uint32Array((T.nx - 1) * (T.nz - 1) * 6); let o = 0;
  for (let j = 0; j < T.nz; j++) for (let i = 0; i < T.nx; i++) { const k = (j * T.nx + i) * 3; p[k] = T.x0 + i * T.krok; p[k + 2] = T.z0 + j * T.krok; N[k + 1] = 1; }
  for (let j = 0; j < T.nz - 1; j++) for (let i = 0; i < T.nx - 1; i++) { const a = j * T.nx + i, b = a + 1, c = a + T.nx, d = c + 1; I.set([a, d, b, a, c, d], o); o += 6; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); material.depthWrite = true; material.polygonOffset = true; material.polygonOffsetFactor = 1; material.polygonOffsetUnits = 8;
  const m = new THREE.Mesh(g, material); m.renderOrder = -100; m.receiveShadow = true; m.frustumCulled = false; m.name = 'ziemia'; return m;
}
// Stopnie i poręcze z OSM: każdy stopień leży poziomo na wysokości gruntu przy swojej górnej krawędzi.
// Stopnie z kamienia: płyty, ciemniejszy spód pod następnym stopniem i jasna, wytarta krawędź, żeby z góry było widać, że to schody. aPlyta = wzdłuż schodów, w poprzek, głębokość stopnia (0 = nie stopień).
const STOPIEN = new THREE.MeshLambertMaterial({ vertexColors: true }); STOPIEN.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aPlyta; varying vec4 vPlyta;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlyta = aPlyta;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vPlyta; float stH(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }').replace('#include <color_fragment>', `#include <color_fragment>
  if (vPlyta.z > 0.01) { float s = vPlyta.x, d = vPlyta.z, nr = floor(vPlyta.w + 0.5), a = fwidth(s) + 0.001, z = 1.0 - smoothstep(0.3, 1.1, a / d); float v = vPlyta.y / 1.15 + stH(vec2(nr, 7.0)), av = fwidth(v) + 0.001, fv = abs(fract(v) - 0.5), los = stH(vec2(floor(v), nr));
    vec2 q = vec2(s + nr * 3.7, vPlyta.y) * 9.0, i = floor(q), g = fract(q); g = g * g * (3.0 - 2.0 * g); float n = mix(mix(stH(i), stH(i + vec2(1, 0)), g.x), mix(stH(i + vec2(0, 1)), stH(i + vec2(1, 1)), g.x), g.y);
    float k = (0.84 + 0.3 * los) * (0.86 + 0.28 * n); k *= 1.0 - 0.45 * smoothstep(0.5 - 0.012 - av, 0.5 - 0.004, fv); k *= 1.0 - 0.38 * smoothstep(d * 0.55, d, s); k *= 1.0 + 0.16 * (1.0 - smoothstep(0.02, 0.05 + a, s)); k *= 1.0 - 0.5 * (1.0 - smoothstep(0.0, 0.012 + a, s)); diffuseColor.rgb *= mix(0.86, k, z); }`); };
export function schody(tile) {
  const p = [], N = [], C = [], ba = [], pl = [], quad = (v, n, c, b, q) => { for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...v[i]); pl.push(...(q?.[i] ?? [0, 0, 0, 0])); N.push(...n); C.push(...c); ba.push(b); } };
  for (const o of odcinki(tile)) { const gora = teren.y(...o.b) > teren.y(...o.a), A = gora ? o.a : o.b, B = gora ? o.b : o.a, ux = (B[0] - A[0]) / o.L, uz = (B[1] - A[1]) / o.L, h = o.w / 2, d = o.L / o.n, at = (s, v, y) => [A[0] + ux * s - uz * v, y, A[1] + uz * s + ux * v];
    let was = teren.y(...A); for (let i = 0; i < o.n; i++) { const s0 = i * d, s1 = s0 + d, y = Math.max(was, ...[-h, 0, h].map((v) => { const q = at(s1, v, 0); return teren.y(q[0], q[2]); })) + 0.015, low = was - y - 0.05, jas = 0.47 + 0.05 * ((i * 7) % 3), c = [jas, jas * 0.97, jas * 0.91], c2 = c.map((q) => q * 0.72);
      quad([at(s0, -h, 0), at(s0, h, 0), at(s1, h, 0), at(s1, -h, 0)], [0, 1, 0], c, y, [[0, -h, d, i], [0, h, d, i], [d, h, d, i], [d, -h, d, i]]); quad([at(s0, -h, low), at(s0, h, low), at(s0, h, 0), at(s0, -h, 0)], [-ux, 0, -uz], c2, y); for (const v of [-h, h]) quad([at(s0, v, -0.9), at(s1, v, -0.9), at(s1, v, 0), at(s0, v, 0)], [-uz * Math.sign(v), 0, ux * Math.sign(v)], c2, y); was = y; }
    const R0 = porecz(o); if (R0) for (const R of [R0, ...nadPodestem(o)]) { const rl = Math.hypot(R.bx - R.ax, R.bz - R.az), rx = (R.bx - R.ax) / rl, rz = (R.bz - R.az) / rl, m = Math.max(2, Math.ceil(rl / 1.4)), g = [0.09, 0.09, 0.1], q = (s, dv, dy) => [R.ax + (rx * rl * s) / m - rz * dv, dy, R.az + (rz * rl * s) / m + rx * dv];
      for (let i = 0; i < m; i++) { const r = 0.028, Y = PORECZ; quad([q(i, -r, Y), q(i, r, Y), q(i + 1, r, Y), q(i + 1, -r, Y)], [0, 1, 0], g, 0); for (const k of [-1, 1]) quad([q(i, k * r, Y - 0.06), q(i + 1, k * r, Y - 0.06), q(i + 1, k * r, Y), q(i, k * r, Y)], [-rz * k, 0, rx * k], g, 0); }
      for (let i = 0; i <= m; i++) { const r = 0.02, a = q(i, 0, 0); for (const [x, z] of [[1, 0], [0, 1]]) quad([[a[0] - r * x, 0, a[2] - r * z], [a[0] + r * x, 0, a[2] + r * z], [a[0] + r * x, PORECZ - 0.03, a[2] + r * z], [a[0] - r * x, PORECZ - 0.03, a[2] - r * z]], [z, 0, x], g, 0); } } }
  if (!p.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aBaza', new THREE.Float32BufferAttribute(ba, 1)); g.setAttribute('aPlyta', new THREE.Float32BufferAttribute(pl, 4)); g.computeBoundingSphere(); STOPIEN.side = THREE.DoubleSide; const m = new THREE.Mesh(g, STOPIEN); m.castShadow = m.receiveShadow = true; m.name = 'schody'; return m;
}

// Miejscowy teren w centrum (geo/wzgorze.js): zamiast ciąć wszystko po siatce co 20 cm, dzieli tylko te krawędzie, na których prosta odbiega od gruntu o więcej niż `eps`.
// Decyzja zależy od samej krawędzi, więc sąsiednie trójkąty i siatki dzielą się tak samo i nie ma szpar. Uskok pod ścianą chowa się w jej grubości, dlatego krawędzi krótszych niż `min` nie ruszamy.
export function dopasuj(g, eps = 0.008, min = 0.34) {
  const T = teren.siatka, laty = T.laty ?? [T], at = Object.entries(g.attributes), pos = g.attributes.position, idx = g.index?.array, n = idx ? idx.length : pos.count; if (!pos?.count || pos.isInterleavedBufferAttribute) return g;
  const nowe = at.map(() => []), P = at.findIndex(([k]) => k === 'position'), I = [], zna = new Map(); let ile = pos.count, zmiana = false;
  const w = (a, i, c) => (i < pos.count ? at[a][1].array[i * at[a][1].itemSize + c] : nowe[a][(i - pos.count) * at[a][1].itemSize + c]), calk = at.map(([, a]) => !(a.array instanceof Float32Array));
  // Środek krawędzi (numer wierzchołka) albo −1, gdy nie trzeba jej dzielić.
  const srodek = (a, b) => {
    const k = a < b ? a * 16777216 + b : b * 16777216 + a, s = zna.get(k); if (s !== undefined) return s; const ax = w(P, a, 0), az = w(P, a, 2), bx = w(P, b, 0), bz = w(P, b, 2), L = Math.hypot(bx - ax, bz - az); let tak = false;
    if (L > (Math.abs(T.y(ax, az) - T.y(bx, bz)) > 0.5 ? 0.15 : min) && laty.some((q) => Math.max(ax, bx) > q.x0 && Math.min(ax, bx) < q.x1 && Math.max(az, bz) > q.z0 && Math.min(az, bz) < q.z1)) { tak = L > 4; if (!tak) { const m = Math.ceil(L / 0.1), ha = T.y(ax, az), hb = T.y(bx, bz); for (let i = 1; i < m && !tak; i++) { const t = i / m; tak = Math.abs(T.y(ax + (bx - ax) * t, az + (bz - az) * t) - ha - (hb - ha) * t) > eps; } } }
    let id = -1; if (tak) { id = ile++; at.forEach(([, q], j) => { for (let c = 0; c < q.itemSize; c++) { const v = (w(j, a, c) + w(j, b, c)) / 2; nowe[j].push(calk[j] ? Math.round(v) : v); } }); zmiana = true; } zna.set(k, id); return id;
  };
  // Trójkąt niższy niż 3 cm zostaje: dzielony w nieskończoność zbliżałby się do własnej krawędzi.
  const waski = (a, b, c) => { const ux = w(P, b, 0) - w(P, a, 0), uz = w(P, b, 2) - w(P, a, 2), vx = w(P, c, 0) - w(P, a, 0), vz = w(P, c, 2) - w(P, a, 2); return Math.abs(ux * vz - uz * vx) < 0.03 * Math.sqrt(Math.max(ux * ux + uz * uz, vx * vx + vz * vz, (ux - vx) ** 2 + (uz - vz) ** 2)); };
  // Taki wąski trójkąt przerzucony nad zjazdem wisiałby w powietrzu jako pionowy pas, więc wypada; szczelinę do 3 cm zakrywa siatka terenu pod spodem.
  const wisi = (...t) => { const q = t.map((i) => [w(P, i, 0), w(P, i, 2)]); let k = 0, L = 0; for (let i = 0; i < 3; i++) { const l = Math.hypot(q[(i + 1) % 3][0] - q[i][0], q[(i + 1) % 3][1] - q[i][1]); if (l > L) { L = l; k = i; } } if (L < 0.3) return false;
    const [ax, az] = q[k], [bx, bz] = q[(k + 1) % 3], [cx, cz] = q[(k + 2) % 3], ha = T.y(ax, az), dh = T.y(bx, bz) - ha, zle = (u, h) => Math.abs(h - ha - dh * u) > 0.1; if (zle(((cx - ax) * (bx - ax) + (cz - az) * (bz - az)) / (L * L), T.y(cx, cz))) return true;
    for (let i = 1, m = Math.min(200, Math.ceil(L / 0.3)); i < m; i++) if (zle(i / m, T.y(ax + ((bx - ax) * i) / m, az + ((bz - az) * i) / m))) return true; return false; };
  const stos = []; for (let i = 0; i < n; i += 3) { stos.push(idx ? idx[i] : i, idx ? idx[i + 1] : i + 1, idx ? idx[i + 2] : i + 2);
    while (stos.length) { const c = stos.pop(), b = stos.pop(), a = stos.pop(); if (waski(a, b, c)) { if (wisi(a, b, c)) zmiana = true; else I.push(a, b, c); continue; } const p = srodek(a, b), q = srodek(b, c), r = srodek(c, a), m = (p >= 0) + (q >= 0) + (r >= 0);
      if (!m) I.push(a, b, c); else if (m === 3) stos.push(a, p, r, p, b, q, r, q, c, p, q, r); else if (m === 1) { if (p >= 0) stos.push(a, p, c, p, b, c); else if (q >= 0) stos.push(b, q, a, q, c, a); else stos.push(c, r, b, r, a, b); }
      else if (p < 0) stos.push(c, r, q, a, b, q, a, q, r); else if (q < 0) stos.push(a, p, r, b, c, r, b, r, p); else stos.push(b, q, p, c, a, p, c, p, q); } }
  if (!zmiana) return g; const out = new THREE.BufferGeometry(); at.forEach(([k, a], j) => { const arr = new a.array.constructor(ile * a.itemSize); arr.set(a.array.subarray(0, pos.count * a.itemSize)); arr.set(nowe[j], pos.count * a.itemSize); out.setAttribute(k, new THREE.BufferAttribute(arr, a.itemSize, a.normalized)); });
  out.setIndex(new THREE.BufferAttribute(ile > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); out.computeBoundingSphere(); return out;
}
// Powierzchnia miejscowego wzniesienia: pierwsza nawierzchnia, jako jedyna zapisuje głębię, więc plac zasłania drogę za ścianą. Leży 2 cm niżej, żeby różnice podziału nie przebijały przez warstwy ulic.
export function wzniesienie(material, OTWOR = null, L = teren.siatka) { // OTWOR(x, z): gdzie uskoku nie rysować, bo widać przez niego wnętrze tunelu; L = łata terenu
  const T = { x0: L.x0, z0: L.z0, x1: L.x1, z1: L.z1, y: teren.siatka.y }, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([T.x0, 0, T.z0, T.x0, 0, T.z1, T.x1, 0, T.z1, T.x1, 0, T.z0]), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const d = dopasuj(g, 0.006), p = d.attributes.position.array; for (let i = 1; i < p.length; i += 3) p[i] = -0.02;
  if (OTWOR) { const I = d.index.array, o = []; for (let i = 0; i < I.length; i += 3) { const v = [I[i], I[i + 1], I[i + 2]]; const h = v.map((k) => T.y(p[k * 3], p[k * 3 + 2])); if (Math.max(...h) - Math.min(...h) < 0.3 || !v.every((k) => OTWOR(p[k * 3], p[k * 3 + 2]))) o.push(...v); } d.setIndex(o); }
  material.depthWrite = true; material.polygonOffset = true; material.polygonOffsetFactor = 1; material.polygonOffsetUnits = 8; const m = new THREE.Mesh(d, material); m.renderOrder = -100; m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'wzniesienie';
  // Fartuch: niewidoczna pionowa zasłona na brzegu siatki, od gruntu w dół. Poza siatką nawierzchnie nie zapisują głębi, więc z daleka widać by było przez plac drogę i ściany leżące niżej. Musi iść przed wszystkim innym, dlatego nie wystarcza maska podziemi (renderOrder −1).
  const q = [[T.x0 + 0.3, T.z0 + 0.3], [T.x1 - 0.3, T.z0 + 0.3], [T.x1 - 0.3, T.z1 - 0.3], [T.x0 + 0.3, T.z1 - 0.3]], v = []; q.forEach((a, i) => { const b = q[(i + 1) % 4]; for (const [c, y] of [[a, -0.02], [b, -0.02], [b, -14], [a, -0.02], [b, -14], [a, -14]]) v.push(c[0], y, c[1]); });
  const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); f.computeBoundingSphere(); const o = new THREE.Mesh(f, new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })); o.renderOrder = -101; o.name = 'fartuch zjazdu'; m.add(o); return m;
}
