// Rekwizyty spotów, które widać z bliska: walizki, sofy, fotele biurowe, monitor i ścianka sponsorska. Każdy model ma wersję prostą (dawna bryła) i dokładną, a obie mieszczą się w tych samych wymiarach.
// Oś x w prawo, przód w +z, metry. Modele idą jako instancje przez sztuki() (drobiazgi.js), a napisy na atlasie druk-miasta.js; znaki na ściance to parodie marek z atlasu grafik.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, softBox, pipe as rurka, turned, isFine } from '../../world/parts.js';
import { mat, staly } from '../../world/przedmioty.js';
import { plytka } from '../../world/skrzynka.js';
import { FotoBuilder, fotoUv, fotoOn, LOOK } from '../../world/grafiki.js';

const { PI, cos, sin, hypot } = Math, S2 = [-1, 1], X = [1, 0, 0], Y = [0, 1, 0], pipe = (p, r, { sides, bend = 0 }) => rurka(p, r, bend, sides);
const B = (w, h, d, x, y, z, c) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), ...c), W = (r0, r1, h, n, c, os = 'y', x = 0, y = 0, z = 0) => { const g = new THREE.CylinderGeometry(r0, r1, h, n); if (os === 'x') g.rotateZ(PI / 2); if (os === 'z') g.rotateX(PI / 2); return paint(g.translate(x, y, z), ...c); };
const zloz = (l) => mergeGeometries(l.flat(Infinity).map((g) => { if (g.attributes.uv) g.deleteAttribute('uv'); return g; }));
// Poduszka: siatka na skrzynce, cieńsza przy szwach, z fałdami. wgl: guziki [x, y] ściągające obicie na przodzie, wys: wybrzuszenie, os: ściana, na której leżą fałdy (y siedzisko, z oparcie).
function poduszka(w, h, d, { nx = 8, ny = 3, nz = 6, wys = 0.35, guziki = [], os = 'y', faldy = 0.006, ziarno = 1 } = {}) {
  let g = new THREE.BoxGeometry(w, h, d, nx, ny, nz); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4); const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    let x = P.getX(i), y = P.getY(i), z = P.getZ(i); const a = (2 * x) / w, b = (2 * y) / h, c = (2 * z) / d, q = (u, v) => (1 - u ** 4) * (1 - v ** 4), R = 0.09;
    if (os === 'y') { y *= 1 - wys + wys * q(a, c); x *= 1 - R * 0.6 * b * b * (0.4 + 0.6 * c * c); z *= 1 - R * b * b * (0.4 + 0.6 * a * a); } else { z *= 1 - wys + wys * q(a, b); x *= 1 - R * 0.6 * c * c * (0.4 + 0.6 * b * b); y *= 1 - R * c * c * (0.4 + 0.6 * a * a); }
    const f = faldy * (sin(a * 7 + b * 5 + c * 4 + ziarno * 3) + 0.7 * sin(a * 3 - c * 9 + b * 8 + ziarno * 7)); if (os === 'y' && b > 0) y += f; if (os === 'z' && c > 0) z += f;
    for (const [u, v] of guziki) { const r = hypot(x - u, (os === 'y' ? z : y) - v), k = 0.028 * Math.exp(-((r / 0.085) ** 2)); if (os === 'y' && b > 0) y -= k; if (os === 'z' && c > 0) z -= k; }
    P.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals(); return g;
}
// Lamówka na szwie poduszki: rurka po zaokrąglonym prostokącie.
const lamowka = (w, d, r, c, przeksztalc, k = 0.05) => { const P = []; [[1, 1], [1, -1], [-1, -1], [-1, 1]].forEach(([a, b], n) => { for (let i = 0; i <= 2; i++) { const t = PI / 2 - ((n + i / 2) * PI) / 2; P.push([a * (w / 2 - k) + k * cos(t), 0, b * (d / 2 - k) + k * sin(t)]); } }); P.push(P[0]); return paint(przeksztalc(pipe(P, r, { sides: 4 })), ...c); };

// ---------- walizka: twarda skorupa z żebrami; w szerokość, h wysokość skorupy, d grubość ----------
const GUMA = staly(mat('guma', 0.018)), CZARNY = staly(mat('plastik', 0.028)), ALU = staly(mat('stal', 0.46, 0.47, 0.48));
function skorupa(w, h, d, uchwyt) {
  const S = mat('plastik', 1), y = 0.055 + h / 2, l = [];
  l.push(paint(softBox(w, h, d, 0.05, 3).translate(0, y, 0), ...S)); l.push(lamowka(w + 0.002, h + 0.002, 0.007, CZARNY, (g) => g.rotateX(PI / 2).translate(0, y, 0))); // suwak dookoła
  const n = Math.max(4, Math.round((w - 0.1) / 0.052)); for (let i = 0; i < n; i++) for (const s of S2) l.push(paint(plytka(-0.012, 0.012, -h / 2 + 0.075, h / 2 - 0.075, 0, 0.007, 0.006).rotateY(s > 0 ? 0 : PI).translate(-((n - 1) * 0.052) / 2 + i * 0.052, y, s * d / 2), ...S)); // żebra
  for (const a of S2) for (const b of S2) { const u = a * (w / 2 - 0.045), v = b * (d / 2 - 0.045); l.push(paint(softBox(0.05, 0.026, 0.05, 0.008, 1).translate(u, 0.052, v), ...CZARNY)); for (const k of S2) l.push(W(0.0235, 0.0235, 0.013, 10, GUMA, 'x', u + k * 0.011, 0.0235, v)); } // podwójne kółka
  for (const s of S2) l.push(W(0.0075, 0.0075, uchwyt, 7, ALU, 'y', s * w * 0.2, 0.055 + h + uchwyt / 2, -d * 0.18)); l.push(paint(softBox(w * 0.4 + 0.05, 0.03, 0.03, 0.011, 1).translate(0, 0.055 + h + uchwyt, -d * 0.18), ...CZARNY)); // wysuwany uchwyt
  l.push(paint(pipe([[w / 2 - 0.004, y + 0.075, 0.035], [w / 2 + 0.02, y + 0.055, 0.035], [w / 2 + 0.02, y - 0.055, 0.035], [w / 2 - 0.004, y - 0.075, 0.035]], 0.0085, { sides: 6 }), ...CZARNY)); // rączka z boku
  l.push(paint(plytka(-0.03, 0.03, -0.018, 0.018, 0, 0.008, 0.003).rotateY(PI / 2).translate(w / 2, y - 0.14, 0.02), ...ALU)); l.push(paint(plytka(-0.045, 0.045, -0.013, 0.013, 0, 0.005, 0.002).translate(0, 0.055 + h - 0.055, d / 2 + 0.002), ...ALU)); return l; // zamek i znaczek
}
export const walizka = (stoi) => () => {
  const S = mat('plastik', 1); if (!isFine()) return zloz(stoi ? [B(0.42, 0.61, 0.26, 0, 0.355, 0, S), B(0.2, 0.03, 0.03, 0, 0.965, -0.045, CZARNY), ...S2.map((s) => B(0.015, 0.31, 0.015, s * 0.084, 0.81, -0.045, ALU)), B(0.36, 0.05, 0.2, 0, 0.025, 0, GUMA)] : [B(0.62, 0.25, 0.32, 0.03, 0.125, 0, S), B(0.05, 0.2, 0.26, -0.305, 0.125, 0, GUMA)]);
  if (stoi) return zloz(skorupa(0.42, 0.605, 0.26, 0.31)); return zloz(skorupa(0.32, 0.615, 0.25, 0.012)).applyMatrix4(new THREE.Matrix4().set(0, 1, 0, -0.34, 0, 0, 1, 0.13, 1, 0, 0, 0, 0, 0, 0, 1)); // leżąca na plecach: wysokość idzie wzdłuż x
};
export const WALIZKI = ['#24466b', '#7a2430', '#2f3134', '#5a6a4a'].map((c) => new THREE.Color(c));
// Naklejki i zawieszka z lotniska; F(x, y, z) i kierunki z układu modelu na świat.
export function naklejki(d, stoi, nr, na, kier) {
  const [a, b] = [1922, 2802], P = [[[3, 4, 74, 34], 0.13, 0.06], [[82, 4, 36, 36], 0.075, 0.075], [[4, 44, 56, 40], 0.10, 0.072], [[66, 46, 56, 38], 0.10, 0.068]], q = [[-0.09, 0.17], [0.1, 0.05], [-0.04, -0.13]]; const lic = (u, v, w, h, pole, kr) => { const r = [cos(kr), sin(kr)]; if (stoi) d.add(na(u, 0.36 + v, 0.1385), kier([r[0], r[1], 0]), kier([-r[1], r[0], 0]), w, h, pole); else d.add(na(v + 0.02, 0.2635, u), kier([r[1], 0, r[0]]), kier([r[0], 0, -r[1]]), w, h, pole); };
  q.forEach(([u, v], i) => { const [[x, y, w, h], l, m] = P[(i + nr) % 4]; lic(u * (stoi ? 1 : 0.72), v, l, m, [a + x, b + y, w, h], (((nr * 7 + i * 5) % 9) - 4) * 0.07); });
  if (stoi) d.add(na(0.1, 0.80, -0.03), kier([0.97, 0.2, 0.1]), kier([-0.2, 0.97, 0]), 0.075, 0.041, [a + 4, b + 92, 118, 64]); // zawieszka na uchwycie
}

// ---------- sofa: siedziska i oparcia z poduch, wałki po bokach, lamówki, narzucona poduszka ----------
export const sofa = () => {
  const T = '#6d7a52', C = mat('plotno', T), K = mat('plotno', '#7d8a60'), N = mat('drewno', '#3a2b1e'), L = mat('plotno', '#566141');
  if (!isFine()) return zloz([B(2, 0.24, 0.85, 0, 0.2, -0.025, C), B(2, 0.48, 0.25, 0, 0.56, -0.325, C), ...S2.map((s) => B(0.18, 0.52, 0.87, s, 0.32, -0.015, C)), ...S2.map((s) => B(0.86, 0.13, 0.6, s * 0.46, 0.385, 0.1, K)), B(1.8, 0.08, 0.72, 0, 0.04, -0.02, N)]);
  const l = [paint(softBox(1.86, 0.22, 0.80, 0.02, 1).translate(0, 0.20, -0.03), ...C), paint(softBox(1.86, 0.58, 0.13, 0.05, 2).translate(0, 0.49, -0.385), ...C)];
  for (const s of S2) {
    l.push(paint(poduszka(0.905, 0.165, 0.66, { nx: 7, ny: 2, nz: 6, ziarno: s + 2, wys: 0.30 }).translate(s * 0.455, 0.385, 0.075), ...K), lamowka(0.875, 0.615, 0.006, L, (g) => g.translate(s * 0.455, 0.392, 0.075)));
    l.push(paint(poduszka(0.90, 0.37, 0.20, { nx: 8, ny: 5, nz: 1, os: 'z', wys: 0.34, ziarno: s + 5, guziki: [[-0.2, 0.02], [0.2, 0.02]] }).rotateX(-0.20).translate(s * 0.455, 0.607, -0.235), ...K)); for (const u of S2) l.push(paint(new THREE.SphereGeometry(0.014, 5, 3).scale(1, 1, 0.5).rotateX(-0.2).translate(s * 0.455 + u * 0.2, 0.630, -0.165), ...L));
    l.push(paint(softBox(0.15, 0.40, 0.83, 0.03, 1).translate(s * 0.995, 0.28, -0.02), ...C), paint(turned([[0, -0.42], [0.075, -0.42], [0.092, -0.40], [0.092, 0.40], [0.075, 0.42], [0, 0.42]], 14).rotateX(PI / 2).translate(s * 0.998, 0.492, -0.015), ...C), W(0.05, 0.05, 0.012, 12, L, 'z', s * 0.998, 0.492, 0.407)); // wałek podłokietnika z guzem na czole
    for (const z of [-0.36, 0.33]) l.push(W(0.028, 0.017, 0.09, 8, N, 'y', s * 0.9, 0.045, z));
  }
  l.push(paint(poduszka(0.34, 0.33, 0.14, { nx: 5, ny: 5, nz: 2, os: 'z', wys: 0.62, faldy: 0.007, ziarno: 9 }).rotateZ(0.35).rotateX(-0.42).rotateY(0.35).translate(-0.70, 0.612, -0.03), ...mat('plotno', '#b5653a'))); return zloz(l);
};

// ---------- fotel biurowy: pięć ramion z kółkami, podnośnik, siedzisko i wygięte oparcie ----------
export const fotel = () => {
  const T = mat('plotno', '#33383d'), P = mat('plastik', 0.022), M = mat('stal', 0.42), G = mat('guma', 0.016);
  if (!isFine()) return zloz([...[0, 1, 2, 3, 4].map((i) => paint(new THREE.BoxGeometry(0.29, 0.03, 0.04).translate(0.145, 0.075, 0).rotateY(-(i / 5) * 2 * PI), ...P)), B(0.05, 0.36, 0.05, 0, 0.26, 0, M), B(0.48, 0.08, 0.48, 0, 0.48, 0, T), B(0.44, 0.45, 0.06, 0, 0.825, -0.25, T), B(0.06, 0.24, 0.03, 0, 0.58, -0.28, P)]);
  const l = [W(0.045, 0.05, 0.05, 12, P, 'y', 0, 0.095, 0), W(0.027, 0.027, 0.17, 10, P, 'y', 0, 0.2, 0), W(0.015, 0.015, 0.15, 8, M, 'y', 0, 0.35, 0), paint(softBox(0.19, 0.045, 0.24, 0.012, 1).translate(0, 0.425, -0.02), ...P), paint(pipe([[0.08, 0.425, 0.02], [0.20, 0.42, 0.03], [0.235, 0.43, 0.03]], 0.006, { sides: 5 }), ...P)];
  for (let i = 0; i < 5; i++) { const a = -(i / 5) * 2 * PI, r = (g) => g.rotateY(a), ram = new THREE.BoxGeometry(0.235, 0.03, 0.042); { const p = ram.attributes.position; for (let k = 0; k < p.count; k++) if (p.getX(k) > 0) { p.setY(k, p.getY(k) * 0.6 - 0.018); p.setZ(k, p.getZ(k) * 0.62); } ram.computeVertexNormals(); } l.push(paint(r(ram.translate(0.145, 0.095, 0)), ...P), paint(r(new THREE.CylinderGeometry(0.007, 0.007, 0.03, 5, 1, true).translate(0.255, 0.062, 0)), ...M)); const sk = (g) => r(g.rotateY(i * 1.3).translate(0.255, 0.029, 0)); for (const s of S2) l.push(paint(sk(new THREE.CylinderGeometry(0.029, 0.029, 0.015, 9).rotateZ(PI / 2).translate(s * 0.0125, 0, -0.012)), ...G)); l.push(paint(sk(new THREE.BoxGeometry(0.012, 0.03, 0.05).translate(0, 0.014, -0.006)), ...P)); }
  { const g = poduszka(0.49, 0.095, 0.48, { nx: 6, ny: 2, nz: 6, ziarno: 4, wys: 0.26, faldy: 0.003 }), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), x = p.getX(i); p.setY(i, p.getY(i) - 0.30 * Math.max(0, z - 0.14) ** 1.5 * 2 + 0.10 * x * x); } g.computeVertexNormals(); l.push(paint(g.translate(0, 0.487, 0), ...T), paint(softBox(0.45, 0.02, 0.44, 0.008, 1).translate(0, 0.447, 0), ...P)); }
  { const wyg = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, p.getZ(i) + 1.15 * x * x + 0.05 * cos(y * 9) - 0.05); } g.computeVertexNormals(); return g.rotateX(-0.10).translate(0, 0.835, -0.262); }; l.push(paint(wyg(poduszka(0.45, 0.47, 0.065, { nx: 6, ny: 6, nz: 1, os: 'z', wys: 0.40, faldy: 0.003, ziarno: 8 })), ...T)); const sk = mergeVertices((() => { const g = new THREE.BoxGeometry(0.42, 0.44, 0.022, 4, 5, 1); g.deleteAttribute('uv'); return g; })()); l.push(paint(wyg(sk.translate(0, 0, -0.03)), ...P)); }
  l.push(paint(pipe([[0, 0.43, -0.10], [0, 0.43, -0.27], [0, 0.52, -0.325], [0, 0.80, -0.315]], 0.016, { sides: 6, bend: 0.05 }), ...P));
  for (const s of S2) l.push(paint(pipe([[s * 0.17, 0.44, 0.0], [s * 0.285, 0.445, 0.0], [s * 0.285, 0.66, -0.01]], 0.012, { sides: 6, bend: 0.05 }), ...P), paint(softBox(0.07, 0.028, 0.25, 0.012, 1).translate(s * 0.283, 0.672, 0.01), ...mat('guma', 0.026)));
  return zloz(l);
};

// ---------- monitor: cienka ramka, wybrzuszony tył, ramię, stopa, kable i dioda ----------
export const monitor = () => {
  const P = mat('plastik', 0.022), A = mat('plastik', 0.05), M = mat('stal', 0.34); if (!isFine()) return zloz([B(0.56, 0.34, 0.035, 0, 0.27, 0, P), B(0.2, 0.02, 0.18, 0, 0.01, -0.01, A), B(0.04, 0.2, 0.02, 0, 0.1, -0.03, A)]);
  return zloz([paint(softBox(0.56, 0.34, 0.026, 0.006, 1).translate(0, 0.27, 0.007), ...P), paint(softBox(0.36, 0.22, 0.04, 0.015, 2).translate(0, 0.27, -0.022), ...A), ...[0, 1, 2, 3, 4, 5].map((i) => paint(plytka(-0.13, 0.13, -0.004, 0.004, 0, 0.003, 0.0015).rotateY(PI).translate(0, 0.33 - i * 0.014, -0.042), ...P)),
    ...[[-0.274, 0.274, 0.426, 0.438], [-0.274, 0.274, 0.102, 0.118], [-0.278, -0.266, 0.104, 0.436], [0.266, 0.278, 0.104, 0.436]].map(([a, b, c, d]) => paint(plytka(a, b, c, d, 0.0195, 0.0225, 0.001), ...P)), paint(softBox(0.05, 0.19, 0.016, 0.005, 1).rotateX(0.10).translate(0, 0.105, -0.058), ...M), paint(softBox(0.055, 0.07, 0.03, 0.008, 1).translate(0, 0.21, -0.045), ...A),
    paint(softBox(0.24, 0.012, 0.18, 0.005, 1).translate(0, 0.006, -0.02), ...M), paint(pipe([[0.05, 0.20, -0.045], [0.06, 0.11, -0.085], [0.03, 0.02, -0.12], [0.12, 0.006, -0.22], [0.30, 0.006, -0.20]], 0.0045, { sides: 5, bend: 0.06 }), ...mat('guma', 0.02)), paint(new THREE.CylinderGeometry(0.0025, 0.0025, 0.002, 6).rotateX(PI / 2).translate(0.255, 0.11, 0.0232), 0.2, 1.1, 0.4)]);
};
export const ekranMonitora = (d, na, kier) => d.add(na(0, 0.272, 0.0215), kier(X), kier(Y), 0.532, 0.308, 'ekranSpotu', 0.5);

// ---------- ścianka sponsorska 4 × 2,4 m: czarna tkanina na ramie, z przodu (−z) znaki na przemian z nazwą gali, z tyłu stelaż ----------
const SPONSORZY = ['zn_grapefruit', 'zn_sfora', 'zn_epik', 'zn_adi', 'zn_mrok', 'zn_lukier', 'zn_ccc', 'zn_but', 'zn_worbox'];
export function scianka(G, d, foto, na, kier) {
  const A = mat('stal', 0.44, 0.45, 0.46), T = mat('plotno', '#0f0f11'), TYL = mat('plotno', '#3a3b3e'), O = mat('plastik', 0.03), g = (q, c) => G.push(paint(q, ...c));
  g(softBox(3.97, 2.33, 0.04, 0.018, 2).translate(0, 1.215, -0.008), T); g(plytka(-1.95, 1.95, 0.08, 2.35, 0, 0.004, 0.003).translate(0, 0, 0.0125), TYL); for (const y of [0.035, 2.385]) g(softBox(4, 0.03, 0.056, 0.008, 1).translate(0, y, 0), A); for (const s of S2) g(softBox(0.03, 2.36, 0.056, 0.008, 1).translate(s * 1.985, 1.21, 0), A);
  for (const x of [-1, 0, 1]) { g(pipe([[x, 0.05, 0.035], [x, 2.37, 0.035]], 0.014, { sides: 7 }), A); g(plytka(-0.003, 0.003, 0.06, 2.36, 0, 0.002, 0.0008).rotateY(PI).translate(x, 0, -0.0275), mat('plotno', '#1c1c1f')); } g(pipe([[-1.97, 1.2, 0.035], [1.97, 1.2, 0.035]], 0.014, { sides: 7 }), A); // rama i szwy tkaniny
  for (const s of S2) { const x = s * 1.7; g(softBox(0.08, 0.05, 0.7, 0.01, 1).translate(x, 0.025, 0.35), A); g(pipe([[x, 0.05, 0.66], [x, 1.55, 0.045]], 0.016, { sides: 7 }), A); g(softBox(0.12, 0.07, 0.05, 0.01, 1).translate(x, 1.55, 0.04), O); G.push(paint(poduszka(0.30, 0.13, 0.20, { nx: 5, ny: 2, nz: 4, wys: 0.4, ziarno: s + 3 }).translate(x, 0.115, 0.50), ...mat('plotno', '#23262a'))); g(pipe([[x - 0.06, 0.17, 0.5], [x, 0.215, 0.5], [x + 0.06, 0.17, 0.5]], 0.007, { sides: 5, bend: 0.03 }), O); }
  for (const x of [-1.3, 0, 1.3]) { g(pipe([[x, 2.36, 0.03], [x, 2.47, 0.02], [x, 2.53, -0.16], [x, 2.52, -0.34]], 0.009, { sides: 6, bend: 0.07 }), O); g(softBox(0.20, 0.035, 0.09, 0.01, 1).rotateX(-0.35).translate(x, 2.50, -0.38), O); d.add(na(x, 2.4795, -0.3865), kier([-1, 0, 0]), kier([0, -sin(0.35), -cos(0.35)]), 0.17, 0.065, [201, 2862, 5, 60], 1.2); } // świecące szybki lampek
  const zw = -0.0295, F = (x, y, w, h, f) => foto.quad([[x + w / 2, y - h / 2, zw], [x - w / 2, y - h / 2, zw], [x - w / 2, y + h / 2, zw], [x + w / 2, y + h / 2, zw]].map((p) => na(...p)), kier([0, 0, -1]), f, 0.4); // patrzącemu od −z prawo to −x
  for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) { const y = 0.235 + j * 0.325, x = 1.56 - i * 0.78; if ((i + j) % 2) F(x, y, 0.60, 0.15, fotoOn(fotoUv(SPONSORZY[((i + j * 5 - 1) / 2 | 0) * 2 % 9]), LOOK.PLOTNO, i * 3, j)); else d.add(na(x, y, zw), kier([-1, 0, 0]), kier(Y), 0.50, 0.281, 'sponsorzy', 0.25); }
}
