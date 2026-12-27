import * as THREE from 'three';
import { brud } from './tworzywo.js';
import { grain, withMaterial } from './przedmioty.js';

// Wspólne klocki do modeli wyposażenia: geometria z kolorem w wierzchołkach i jeden materiał. Barwa może nieść rodzaj powierzchni: paint(g, ...mat('drewno', r, g, b)).
export const paint = (g, r, gg = r, b = r) => {
  g = g.index ? g.toNonIndexed() : g.clone();
  const n = g.attributes.position.count, a = new Float32Array(n * 3); r = grain(g, r);
  for (let i = 0; i < n; i++) a.set([r, gg, b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv');
  return g;
};
// Wersja dokładna: ten sam opis modelu zbudowany wewnątrz hd(() => …) ma zaokrąglone krawędzie i gładkie walce. Prosty model zostaje daleko od gracza
// i na niskich ustawieniach, a para trafia do userData.lod jako { …, near: prosty, hd: dokładny, hdAt: zasięg w m }; wybór dla każdej sztuki osobno robi World.fill().
// Model musi więc być funkcją bez argumentów, a nie geometrią policzoną przy imporcie. Dokładna bryła nie może odstawać od prostej o więcej niż ok. 2 cm, bo cień rzuca prosta.
let fine = false;
export const isFine = () => fine;
export const dokladnosc = { k: 1 }; // mnożnik zasięgu z opcji graficznej dla modeli poza kaflami (people/scenki-material.js); ustawia go World.setModels()
export const hd = (make) => { const was = fine; fine = true; try { return make(); } finally { fine = was; } };

// Skrzynka z zaokrąglonymi krawędziami: ściany płaskie, a na łuku normalna przechodzi gładko. 44 trójkąty przy jednym odcinku łuku, 92 przy dwóch
// (RoundedBoxGeometry z three daje 108 i 300, bo dzieli też ściany).
export function softBox(w, h, d, r = Math.min(Math.min(w, h, d) * 0.28, 0.012), n = r > 0.02 ? 3 : r > 0.007 ? 2 : 1) {
  const P = [], N = [], H = [w / 2 - r, h / 2 - r, d / 2 - r], put = (s, q) => { const L = Math.hypot(...q) || 1; for (let i = 0; i < 3; i++) { P.push(s[i] * H[i] + (q[i] / L) * r); N.push(q[i] / L); } };
  const tri = (a, b, c) => { const e = (v) => v[0].map((k, i) => k * H[i] + (v[1][i] / (Math.hypot(...v[1]) || 1)) * r), [A, B, C] = [e(a), e(b), e(c)], u = B.map((k, i) => k - A[i]), v = C.map((k, i) => k - A[i]), m = a[1].map((k, i) => k + b[1][i] + c[1][i]);
    const out = (u[1] * v[2] - u[2] * v[1]) * m[0] + (u[2] * v[0] - u[0] * v[2]) * m[1] + (u[0] * v[1] - u[1] * v[0]) * m[2]; for (const q of out < 0 ? [a, c, b] : [a, b, c]) put(...q); };
  const quad = (a, b, c, e) => { tri(a, b, c); tri(a, c, e); }, axis = (i, k) => [0, 1, 2].map((j) => (j === i ? k : 0)), S = [-1, 1];
  for (let i = 0; i < 3; i++) for (const k of S) { const [a, b] = [(i + 1) % 3, (i + 2) % 3], q = (u, v) => { const s = []; s[i] = k; s[a] = u; s[b] = v; return [s, axis(i, k)]; }; quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)); }
  for (let i = 0; i < 3; i++) for (const ka of S) for (const kb of S) { // krawędź równoległa do osi i
    const [a, b] = [(i + 1) % 3, (i + 2) % 3], q = (u, t) => { const s = [], m = []; s[i] = u; s[a] = ka; s[b] = kb; m[i] = 0; m[a] = ka * Math.cos(t); m[b] = kb * Math.sin(t); return [s, m]; };
    for (let j = 0; j < n; j++) { const t0 = (j / n) * Math.PI / 2, t1 = ((j + 1) / n) * Math.PI / 2; quad(q(-1, t0), q(1, t0), q(1, t1), q(-1, t1)); }
  }
  for (const x of S) for (const y of S) for (const z of S) { // naroże: trójkąt siatki rzucony na kulę
    const g = (i, j) => { const c = [n - i - j, i, j].map((v) => Math.sin((v / n) * Math.PI / 2)); return [[x, y, z], [x * c[0], y * c[1], z * c[2]]]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) { tri(g(i, j), g(i + 1, j), g(i, j + 1)); if (i + j < n - 1) tri(g(i + 1, j), g(i + 1, j + 1), g(i, j + 1)); }
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return o;
}
// Bryła obrotowa z profilu [promień, y] od dołu do góry. Załamanie ostrzejsze niż 40° zostaje krawędzią, łagodniejsze wygładza się.
export function turned(profile, n = 24) {
  const P = [], N = [], sides = profile.slice(1).map((q, i) => { const [a, b] = [profile[i], q], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [dy / L, -dx / L]; });
  const mix = (i, j) => { const a = sides[i], b = sides[j]; if (!b || a[0] * b[0] + a[1] * b[1] < 0.766) return a; const x = a[0] + b[0], y = a[1] + b[1], L = Math.hypot(x, y); return [x / L, y / L]; };
  for (let i = 0; i < sides.length; i++) { const a = profile[i], b = profile[i + 1], na = mix(i, i - 1), nb = mix(i, i + 1);
    for (let k = 0; k < n; k++) { const t0 = (k / n) * 2 * Math.PI, t1 = ((k + 1) / n) * 2 * Math.PI, v = (q, m, t) => { P.push(q[0] * Math.sin(t), q[1], q[0] * Math.cos(t)); N.push(m[0] * Math.sin(t), m[1], m[0] * Math.cos(t)); };
      if (a[0] > 1e-6) { v(a, na, t0); v(a, na, t1); v(b, nb, t1); } if (b[0] > 1e-6) { v(a, na, t0); v(b, nb, t1); v(b, nb, t0); } } }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return o;
}
export const roundness = (r) => (r < 0.012 ? 8 : r < 0.035 ? 12 : r < 0.09 ? 18 : r < 0.3 ? 28 : r < 0.6 ? 40 : 56);
const softCyl = (r0, r1, h, n) => { const b = Math.min(0.008, h * 0.3, Math.max(r0, r1) * 0.35), c = b * 0.3, s = (r) => Math.max(0, r - b); return turned([[0, -h / 2], [s(r1), -h / 2], [Math.max(0, r1 - c), -h / 2 + c], [r1, -h / 2 + b], [r0, h / 2 - b], [Math.max(0, r0 - c), h / 2 - c], [s(r0), h / 2], [0, h / 2]].filter((q, i, l) => !i || q[0] !== l[i - 1][0] || q[1] !== l[i - 1][1]), Math.max(n, roundness(Math.max(r0, r1)))); };
// Przekrój ciągnięty po łamanej: gięte nogi krzeseł, poręcze, ramy, wygięte listwy. points: [[x, y, z], …], bend: promień gięcia w załamaniach, up: kierunek pierwszej osi przekroju.
// section: [[a, b, na, nb], …] wokół osi (a wzdłuż `up`); punkty powtórzone z inną normalną dają ostrą krawędź.
export function sweep(points, section, { bend = 0, up = null, steps = fine ? 5 : 1, caps = true } = {}) {
  const V = points.map((p) => new THREE.Vector3(...p)), path = [V[0]], m = section.length;
  for (let i = 1; i < V.length - 1; i++) { if (!bend) { path.push(V[i]); continue; }
    const a = V[i - 1].clone().sub(V[i]), b = V[i + 1].clone().sub(V[i]), k = Math.min(bend, a.length() * 0.49, b.length() * 0.49), p = V[i].clone().addScaledVector(a.normalize(), k), q = V[i].clone().addScaledVector(b.normalize(), k);
    for (let j = 0; j <= steps; j++) { const t = j / steps; path.push(p.clone().multiplyScalar((1 - t) ** 2).addScaledVector(V[i], 2 * t * (1 - t)).addScaledVector(q, t * t)); } }
  path.push(V.at(-1)); const P = [], N = [], rings = []; let u = up && new THREE.Vector3(...up);
  path.forEach((c, i) => { const d = (path[i + 1] ?? c).clone().sub(path[i - 1] ?? c).normalize(); u ??= Math.abs(d.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0); u = u.clone().addScaledVector(d, -u.dot(d)).normalize(); const w = d.clone().cross(u); rings.push(section.map(([a, b, na, nb]) => [c.clone().addScaledVector(u, a).addScaledVector(w, b), u.clone().multiplyScalar(na).addScaledVector(w, nb)])); });
  const v = ([p, n]) => { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); };
  for (let i = 1; i < rings.length; i++) for (let k = 0; k < m; k++) { const A = rings[i - 1], B = rings[i], j = (k + 1) % m; if (A[k][0].distanceToSquared(A[j][0]) < 1e-12) continue; v(A[k]); v(A[j]); v(B[j]); v(A[k]); v(B[j]); v(B[k]); }
  if (caps) for (const s of [-1, 1]) { const ring = s < 0 ? rings[0] : rings.at(-1), c = s < 0 ? path[0] : path.at(-1), d = (s < 0 ? path[0].clone().sub(path[1]) : c.clone().sub(path.at(-2))).normalize(); for (let k = 0; k < m; k++) { const j = (k + 1) % m; if (ring[k][0].distanceToSquared(ring[j][0]) < 1e-12) continue; for (const q of s < 0 ? [c, ring[j][0], ring[k][0]] : [c, ring[k][0], ring[j][0]]) v([q, d]); } }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return o;
}
export const round = (r, n = fine ? roundness(r) : 5) => Array.from({ length: n }, (_, k) => { const t = (k / n) * 2 * Math.PI; return [Math.cos(t) * r, Math.sin(t) * r, Math.cos(t), Math.sin(t)]; });
// Prostokąt a × b z zaokrąglonymi rogami; w wersji prostej ostre rogi.
export const flat = (a, b, r = Math.min(a, b) * 0.32, n = fine ? 2 : 0) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([x, y], q) => { const c = fine ? r : 0; return Array.from({ length: Math.max(1, n) + 1 }, (_, j) => { const t = (q + (n ? j / n : j)) * Math.PI / 2, k = [Math.cos(t), Math.sin(t)]; return [x * (a / 2 - c) + k[0] * c, y * (b / 2 - c) + k[1] * c, ...k]; }); });
export const pipe = (points, r, bend = r * 4, n) => sweep(points, round(r, n), { bend });
// Łuk w płaszczyźnie: punkty co równy kąt; at(cos, sin) zwraca [x, y, z].
export const arc = (t0, t1, n, at) => Array.from({ length: n + 1 }, (_, i) => { const t = t0 + ((t1 - t0) * i) / n; return at(Math.cos(t), Math.sin(t)); });
export const box = (w, h, d, x, y, z) => (fine ? softBox(w, h, d) : new THREE.BoxGeometry(w, h, d)).translate(x, y, z);
export const cyl = (r0, r1, h, n, x, y, z) => (fine ? softCyl(r0, r1, h, n) : new THREE.CylinderGeometry(r0, r1, h, n)).translate(x, y, z);
export const propMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });
propMaterial.onBeforeCompile = (sh) => { withMaterial(sh); brud(sh); }; propMaterial.customProgramCacheKey = () => 'przedmioty'; // przedmiot z materiałem dostaje jego fakturę, a sam kolor brud i połysk z tworzywo.js
