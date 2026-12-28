// Skrzynka pocztowa „Poczta Wolska”: korpus z łukowym dachem, klapka wrzutu pod okapem, drzwiczki z zawiasami i zamkiem, tabliczka z godzinami opróżniania w ramce.
// Bryła jest funkcją bez argumentów (parts.js: wersja prosta i dokładna, ok. 1000 trójkątów), a napisy to jedna siatka na wspólnym atlasie decor/druk-miasta.js. Przód w +z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, box, cyl, softBox, turned, isFine } from './parts.js';
import { made, mat } from './przedmioty.js';
import { Druk } from '../landmarks/decor/druk-miasta.js';

const { PI, sin, cos } = Math, S2 = [-1, 1], CZERWONY = [0.56, 0.028, 0.034], CIEMNY = [0.34, 0.016, 0.02], SZARY = [0.16, 0.165, 0.17];
// Płytka z fazą, bez tyłu: front x0…x1, y0…y1, od z0 do z1 (10 trójkątów).
export function plytka(x0, x1, y0, y1, z0, z1, f) {
  const P = [], N = [], B = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], F = [[x0 + f, y0 + f], [x1 - f, y0 + f], [x1 - f, y1 - f], [x0 + f, y1 - f]], d = z1 - z0, sc = (a, b, c, e, n) => { const l = Math.hypot(...n), m = n.map((v) => v / l); for (const q of [a, b, c, a, c, e]) { P.push(...q); N.push(...m); } };
  sc(...F.map((q) => [...q, z1]), [0, 0, 1]); [[0, -d, f], [d, 0, f], [0, d, f], [-d, 0, f]].forEach((n, i) => { const j = (i + 1) % 4; sc([...B[i], z0], [...B[j], z0], [...F[j], z1], [...F[i], z1], n); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
}
// Dach wyciągnięty wzdłuż x z łuku w osiach z i y; okap wystaje i ma zagiętą krawędź.
function dach(w, r, y, wys, n) {
  const P = [], N = [], luk = Array.from({ length: n + 1 }, (_, i) => { const t = -1 + (2 * i) / n; return [t * r, y + wys * (1 - t * t), (2 * wys * t) / r]; }), sc = (l, m) => { for (const q of l) P.push(...q); for (let i = 0; i < l.length; i++) N.push(...(Array.isArray(m[0]) ? m[i] : m)); }, X = w / 2, nn = (s) => { const l = Math.hypot(1, s); return [0, 1 / l, s / l]; };
  for (let i = 0; i < n; i++) { const [za, ya, sa] = luk[i], [zb, yb, sb] = luk[i + 1], A = nn(sa), B = nn(sb); sc([[-X, ya, za], [-X, yb, zb], [X, yb, zb], [-X, ya, za], [X, yb, zb], [X, ya, za]], [A, B, B, A, B, A]); for (const k of S2) { const a = [k * X, ya, za], b = [k * X, yb, zb], c = [k * X, y - 0.022, za], d = [k * X, y - 0.022, zb]; sc(k > 0 ? [c, a, b, c, b, d] : [c, b, a, c, d, b], [k, 0, 0]); } }
  for (const k of S2) { const z = k * r; sc(k > 0 ? [[-X, y - 0.022, z], [X, y - 0.022, z], [X, y, z], [-X, y - 0.022, z], [X, y, z], [-X, y, z]] : [[X, y - 0.022, z], [-X, y - 0.022, z], [-X, y, z], [X, y - 0.022, z], [-X, y, z], [X, y, z]], [0, 0, k]); } // czoło okapu
  sc([[-X, y - 0.022, -r], [X, y - 0.022, -r], [X, y - 0.022, r], [-X, y - 0.022, -r], [X, y - 0.022, r], [-X, y - 0.022, r]], [0, -1, 0]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
}
export const skrzynka = () => {
  if (!isFine()) return made('lakier', mergeGeometries([paint(box(0.45, 0.8, 0.36, 0, 0.9, 0), ...CZERWONY), paint(cyl(0.05, 0.05, 0.5, 6, 0, 0.25, 0), 0.2), paint(box(0.3, 0.03, 0.02, 0, 1.15, 0.185), 0.05)]));
  const stal = mat('stal', 0.46, 0.47, 0.48), os = (g) => g.rotateX(PI / 2), l = [
    paint(softBox(0.45, 0.75, 0.36, 0.022, 2).translate(0, 0.875, 0), ...CZERWONY), paint(dach(0.478, 0.196, 1.262, 0.05, 10), ...CZERWONY), paint(softBox(0.40, 0.03, 0.31, 0.006, 1).translate(0, 0.492, 0), ...CIEMNY),
    paint(turned([[0, 0], [0.125, 0], [0.128, 0.008], [0.062, 0.016], [0.052, 0.03], [0.05, 0.06], [0.05, 0.48]], 18), ...SZARY), ...[0, 1, 2, 3].map((k) => { const a = (k + 0.5) * PI / 2; return paint(new THREE.CylinderGeometry(0.010, 0.011, 0.012, 6).translate(cos(a) * 0.098, 0.017, sin(a) * 0.098), ...stal); }),
    // Wrzut: czarna szczelina, uchylona klapka z listwą do chwytania, okap z dwoma policzkami.
    paint(plytka(-0.172, 0.172, 1.085, 1.19, 0.178, 0.186, 0.004), ...CIEMNY), paint(plytka(-0.152, 0.152, 1.10, 1.172, 0.18, 0.187, 0.002), ...mat('plastik', 0.004)), paint(plytka(-0.148, 0.148, -0.052, 0, 0, 0.006, 0.002).rotateX(-0.34).translate(0, 1.168, 0.187), ...CZERWONY), paint(plytka(-0.13, 0.13, -0.010, 0.006, 0, 0.012, 0.004).translate(0, 1.121, 0.206), ...stal),
    paint(softBox(0.37, 0.006, 0.058, 0.002, 1).rotateX(0.5).translate(0, 1.199, 0.205), ...CZERWONY), ...S2.map((k) => paint(new THREE.BoxGeometry(0.006, 0.09, 0.044).translate(k * 0.176, 1.15, 0.2), ...CZERWONY)),
    // Drzwiczki w szczelinie, zawiasy, wkładka zamka z klapką na deszcz, rama tabliczki.
    paint(plytka(-0.187, 0.187, 0.553, 1.052, 0.17, 0.1808, 0.002), ...mat('guma', 0.012)), paint(plytka(-0.181, 0.181, 0.559, 1.046, 0.17, 0.188, 0.005), ...CZERWONY), ...S2.map((k) => paint(new THREE.CylinderGeometry(0.008, 0.008, 0.075, 8).translate(-0.188, 0.80 + k * 0.17, 0.187), ...CIEMNY)),
    paint(os(turned([[0, 0], [0.019, 0], [0.019, 0.004], [0.013, 0.007], [0, 0.007]], 14)).translate(0.152, 0.80, 0.188), ...stal), paint(plytka(-0.010, 0.010, -0.034, 0.012, 0, 0.004, 0.0015).rotateZ(0.5).translate(0.150, 0.803, 0.196), ...stal), paint(plytka(-0.098, 0.106, 0.722, 0.974, 0.187, 0.1935, 0.004), ...stal)];
  for (const k of S2) for (const [y, z] of [[1.21, -0.14], [1.21, 0.14], [0.56, -0.14], [0.56, 0.14]]) l.push(paint(os(new THREE.CircleGeometry(0.007, 6)).rotateX(-PI / 2).rotateY(k * PI / 2).translate(k * 0.2256, y, z), ...stal)); // nity
  return made('lakier', mergeGeometries(l.map((g) => (g.attributes.uv ? g.deleteAttribute('uv') : g))));
};
// Napisy: tabliczka, „listy” nad wrzutem, znak na bokach i z tyłu.
export const skrzynkaDruk = () => {
  const d = new Druk(), X = [1, 0, 0], Y = [0, 1, 0]; d.add([0.004, 0.848, 0.1942], X, Y, 0.187, 0.236, 'poczta'); d.add([-0.02, 0.638, 0.1886], X, Y, 0.255, 0.074, 'pocztaZnak'); d.add([0, 1.215 - 0.143, 0.1866], X, Y, 0.09, 0.0225, 'listy');
  d.add([0.2258, 1.0, 0], [0, 0, -1], Y, 0.29, 0.084, 'pocztaZnak'); d.add([-0.2258, 1.0, 0], [0, 0, 1], Y, 0.29, 0.084, 'pocztaZnak'); d.add([0, 1.0, -0.1808], [-1, 0, 0], Y, 0.34, 0.099, 'pocztaZnak'); d.add([0.2258, 0.62, 0.03], [0, 0, -1], Y, 0.17, 0.041, 'pocztaNr'); for (const k of S2) d.add([k * 0.2257, 0.6, 0], [0, 0, -k], Y, 0.33, 0.16, 'brud'); d.add([0, 0.6, 0.1884], X, Y, 0.35, 0.1, 'brud');
  return d.geometria();
};
