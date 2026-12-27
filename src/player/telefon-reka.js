// Telefon w dłoni postaci widzianej z zewnątrz (na desce i podczas odlotu mapy): prawa ręka sięga do kieszeni, wyjmuje telefon i trzyma go przed sobą.
// Poza nakłada się na gotową pozę (jazda albo chód), więc nogi, tułów i lewa ręka robią dalej swoje. Z oczu gracza dłoń z telefonem rysuje src/ui/telefon.js.
import * as THREE from 'three';
import { solve, ROW, J, add, sub, mul, dot, cross, norm, app, ry } from '../people/rig.js';
import { angles } from '../skate/carry.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, v3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
const rot = (d, k) => [0, 1, 2].map((c) => [d[k * 12 + c], d[k * 12 + 4 + c], d[k * 12 + 8 + c]]), at = (d, k, p) => [0, 4, 8].map((r) => d[k * 12 + r] * p[0] + d[k * 12 + r + 1] * p[1] + d[k * 12 + r + 2] * p[2] + d[k * 12 + r + 3]);
const m3 = (A, B, k) => { const X = norm(v3(A[0], B[0], k)), y = v3(A[1], B[1], k), Y = norm(sub(y, mul(X, dot(X, y)))); return [X, Y, cross(X, Y)]; };
const dlon = (f, n) => { f = norm(f); const Y = mul(f, -1), X = norm(cross(Y, mul(n, -1))); return [X, Y, cross(X, Y)]; }; // macierz prawej dłoni: dokąd palce i dokąd wnętrze
// Telefon względem kości dłoni w pozycji wyjściowej. Dłoń z siatki jest odchylona od osi kości (zmierzone na wierzchołkach S01 i A11): palce o 25° do ciała, szerokość o 20° do środka, więc obudowa leży na palcach, a nie w poprzek.
export const W_DLONI = { M: [[0.6616, 0.7421, 0.1079], [-0.6812, 0.5345, 0.5003], [0.3136, -0.4045, 0.8591]], p: [0.0142, 0.7934, 0.1137] }; // telefon leży w dłoni na ukos (46° od osi palców), więc palce obejmują jedną krawędź, a kciuk drugą; dobrane na zdjęciach z czterech stron
const mm = (A, B) => B.map((c) => app(A, c)), T3 = (M) => [0, 1, 2].map((i) => [M[0][i], M[1][i], M[2][i]]);
// Położenia nadgarstka w pozycji wyjściowej (przód, góra, prawo) i ustawienie dłoni.
const KIESZEN = { p: [0.04, 0.93, 0.205], M: dlon([0.42, -1, -0.1], [0, 0.05, -1]), pole: [-1, -0.1, 0.75] }, OKO = { p: [0.31, 1.17, 0.08], gora: [0.42, 0.78, -0.2], pole: [-0.35, -1, 0.45] }, LUK = [0.27, 0.98, 0.29];
export const WYJMIJ = 0.9, SCHOWAJ = 0.65, CHWYT = 0.4, CHWYT_TEL = [0.3, 0.42, 0.47, 0.55, 0.62, 0.1]; // s; w tej części ruchu dłoń jest w kieszeni i łapie telefon; zgięcie palców na obudowie od kciuka do małego, na końcu rozstawienie

export class TelefonReka {
  constructor() { this.t = 0; this.czas = 0; this.buf = new Float32Array(ROW * 4); this.siatka = null; }
  krok(dt, chce) { this.t = clamp(this.t + (chce ? dt / WYJMIJ : -dt / SCHOWAJ)); this.czas = this.t > 0 ? this.czas + dt : 0; }
  get widac() { return this.t > CHWYT; }
  // P: poza dla solve(). Zwraca pozę z ręką w drodze do kieszeni, z kieszeni albo z telefonem przed oczami. k: ile z tego ruchu (0 = własna ręka).
  poza(P, k = 1) {
    if (!(this.t > 0) || !(k > 0)) return P; const d = this.buf; solve(P, d); const w = ease(this.t / (CHWYT - 0.06)) * k, e = ease((this.t - CHWYT) / (1 - CHWYT)), T = this.czas;
    const Rp = rot(d, 0), X = rot(d, 2)[0], przod = Math.atan2(-X[2], X[0]), R = ry(przod), klatka = at(d, 2, [0, J.chestY, 0]); // telefon trzyma się pionu, a nie pochylonej klatki
    const a = at(d, 0, KIESZEN.p), b = add(klatka, app(R, sub(OKO.p, [0, J.chestY, 0]))), m = add(klatka, app(R, sub(LUK, [0, J.chestY, 0]))), cel = a.map((v, i) => (1 - e) ** 2 * v + 2 * e * (1 - e) * m[i] + e * e * b[i]); cel[1] += 0.004 * Math.sin(T * 2.3) * e;
    const reka = at(d, 9, [0, J.wristY, J.shoulderZ]), oczy = at(d, 3, [0.09, 1.64, 0]), n = norm(sub(oczy, add(b, app(R, [0.06, 0.07, 0])))), f = app(R, OKO.gora), M = m3(KIESZEN.M.map((c) => app(Rp, c)), mm(dlon(sub(f, mul(n, dot(f, n) * 0.8)), n), T3(W_DLONI.M)), e), pole = v3(app(Rp, KIESZEN.pole), app(R, OKO.pole), e), stad = P.armR?.pole ?? app(rot(d, 2), [-0.8, -0.4, 0.4]);
    const out = { ...P, armR: { fwd: P.armR?.fwd, up: P.armR?.up, to: v3(reka, cel, w), pole: norm(v3(norm(stad), norm(pole), w)), handM: m3(rot(d, 9), M, w) } };
    // Głowa: spogląda na ekran, a co kilka sekund podnosi wzrok na drogę.
    const g = angles(rot(d, 3)), szyja = at(d, 3, [0, 1.6, 0]), q = sub(out.armR.to, szyja), na = [Math.atan2(-q[2], q[0]), 0.44, 0], u = (T % 4.6) / 4.6, patrzy = ease((this.t - 0.12) / 0.4) * k * (1 - 0.72 * ease((u - 0.62) / 0.07) * (1 - ease((u - 0.86) / 0.08)));
    out.head = undefined; out.headAbs = [g[0] + clamp(wrap(na[0] - g[0]), -0.9, 0.9) * 0.75 * patrzy, g[1] + (na[1] - g[1]) * patrzy, g[2] * (1 - 0.6 * patrzy)]; return out;
  }
  // Siatka telefonu przyczepiona do kości prawej dłoni figury `fig` (ma `mesh` i kości w `data`).
  przypnij(fig, k = 1) {
    const S = (this.siatka ??= zrob()), widac = this.widac && k > 0.5; if (!widac) { S.visible = false; return; } if (S.parent !== fig.mesh) fig.mesh.add(S); S.visible = true; S.layers.mask = fig.mesh.layers.mask; S.traverse((c) => { c.layers.mask = S.layers.mask; });
    const d = fig.data, o = 9 * 12; S.matrix.set(d[o], d[o + 1], d[o + 2], d[o + 3], d[o + 4], d[o + 5], d[o + 6], d[o + 7], d[o + 8], d[o + 9], d[o + 10], d[o + 11], 0, 0, 0, 1); S.matrixWorldNeedsUpdate = true;
  }
}
// Obudowa i świecący ekran w układzie prawej dłoni (pozycja wyjściowa). Te same rodzaje materiałów co deska, więc nie kompilują się nowe shadery.
function zrob() {
  const g = new THREE.Group(), sz = 0.036, wy = 0.0745, r = 0.011, s = new THREE.Shape(); g.name = 'telefon gracza'; g.matrixAutoUpdate = false;
  s.moveTo(-sz + r, -wy); s.lineTo(sz - r, -wy); s.absarc(sz - r, -wy + r, r, -Math.PI / 2, 0); s.lineTo(sz, wy - r); s.absarc(sz - r, wy - r, r, 0, Math.PI / 2); s.lineTo(-sz + r, wy); s.absarc(-sz + r, wy - r, r, Math.PI / 2, Math.PI); s.lineTo(-sz, -wy + r); s.absarc(-sz + r, -wy + r, r, Math.PI, Math.PI * 1.5);
  const bryla = new THREE.ExtrudeGeometry(s, { depth: 0.0072, bevelEnabled: true, bevelThickness: 0.0009, bevelSize: 0.0009, bevelSegments: 2, curveSegments: 5 }), ekran = new THREE.ShapeGeometry(s, 5).scale(0.94, 0.97, 1).rotateY(Math.PI);
  const a = new THREE.Mesh(bryla, new THREE.MeshPhongMaterial({ color: '#1d1f24', shininess: 60 })), b = new THREE.Mesh(ekran, new THREE.MeshLambertMaterial({ color: '#10131a', emissive: '#a9b8dc', emissiveIntensity: 0.8 })); const M = W_DLONI.M, w = new THREE.Group(); w.matrixAutoUpdate = false; w.matrix.set(M[0][0], M[1][0], M[2][0], W_DLONI.p[0], M[0][1], M[1][1], M[2][1], W_DLONI.p[1], M[0][2], M[1][2], M[2][2], W_DLONI.p[2], 0, 0, 0, 1); a.position.z = -0.0036; b.position.z = -0.005; a.castShadow = true; w.add(a, b); g.add(w); return g;
}
