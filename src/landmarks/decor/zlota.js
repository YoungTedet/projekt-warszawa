// Rysunek ogrodu na Złotej z ../zlota.js: lampy ze stożkowym kloszem, liny na palikach, maty na pniach, głazy, polne kamienie, ławki, kostki i mgła.
// Gotowych zestawów takiej małej architektury na wolnej licencji nie znaleźliśmy, a głazy i bloki rysują narzędzia z palac-plac.js.
import * as THREE from 'three';
import { Carver } from './rzezbiarz.js';
import { MeshBuilder } from '../../world/geometry.js';
import { mat, matColor } from '../../world/przedmioty.js';
import { markGround } from '../../world/grass.js';
import { worldUniforms } from '../../world/shared.js';
import { glaz, blok, mieszaj, krok, ZIEMIA } from './palac-plac.js';
import { szum } from '../palac-plac.js';
import { GLAZY_ZLOTA, STAPNIE, LAWY_ZLOTA, KOSTKI, LAMPY, LAMPA, LINY, PALIK, PNIE, KAMIENIE, MGLA } from '../zlota.js';

const PIASEK = [[0.60, 0.555, 0.47], [0.56, 0.535, 0.49], [0.63, 0.60, 0.54]], POLNE = [[0.30, 0.27, 0.24], [0.36, 0.34, 0.32], [0.33, 0.25, 0.21], [0.42, 0.39, 0.34], [0.22, 0.215, 0.22]], BIALY = [0.66, 0.65, 0.62];
const los = (n) => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };

// Otoczak: spłaszczona kula o nierównym obrysie, do połowy w ziemi.
function otoczak(q, x, z, r, h, k, kolor) {
  const N = 9, J = 4, first = q.count, a0 = los(k) * 6.28, wyd = 0.8 + 0.35 * los(k + 3);
  for (let j = 0; j <= J; j++) for (let i = 0; i < N; i++) { const t = (j / J) * 1.5708, a = (i / N) * 6.2832, g = 1 + 0.16 * Math.sin(a * 2 + k) + 0.09 * Math.sin(a * 3 + k * 2.3), c = Math.cos(t) * r * g, u = Math.cos(a) * c, v = Math.sin(a) * c * wyd, X = x + u * Math.cos(a0) - v * Math.sin(a0), Z = z + u * Math.sin(a0) + v * Math.cos(a0), y = Math.sin(t) * h;
    const n = [Math.cos(a + a0) * Math.cos(t) * h, Math.sin(t) * r + 0.02, Math.sin(a + a0) * Math.cos(t) * h], L = Math.hypot(...n), p = szum(X * 14, y * 14, Z * 14); q.vert(X, y, Z, n[0] / L, n[1] / L, n[2] / L, matColor('granit', ...mieszaj(kolor.map((e) => e * (0.72 + 0.56 * p)), ZIEMIA, 0.7 * krok(0.35 * h, 0, y))), 0, 0, -1, 0.31); }
  for (let j = 0; j < J; j++) for (let i = 0; i < N; i++) { const a = first + j * N + i, b = first + j * N + ((i + 1) % N); q.tri(a, a + N, b); q.tri(b, a + N, b + N); }
}
// Lampa: cienki słup na okrągłej stopie, u góry przezroczysty stożek ze świecącym pierścieniem.
function lampa(c, [x, z]) {
  const s = new Carver({ x, z }); s.mb = c.mb; const G = mat('lakier', 0x3a3e41), { h, r } = LAMPA;
  s.lathe(0, 0, [[0.13, 0], [0.13, 0.012], [r + 0.02, 0.02], [r + 0.012, 0.09], [r, 0.11], [r, 0.9], [r * 0.72, h - 0.5], [r * 0.62, h - 0.06], [0.05, h - 0.05], [0.055, h + 0.03], [0.02, h + 0.05], [0, h + 0.052]], 14, G);
  s.lathe(0, 0, [[0.225, h - 0.44], [0.245, h - 0.445], [0.245, h - 0.425], [0.062, h - 0.015], [0.05, h - 0.01], [0.225, h - 0.44]], 20, mat('lakier', 0x6d7376)); s.lathe(0, 0, [[0.05, h - 0.48], [0.17, h - 0.485], [0.215, h - 0.465], [0.215, h - 0.43], [0.05, h - 0.40]], 16, [3, 2.9, 2.6]);
}
function lina(c, rzad) {
  const D = mat('drewno', 0x8a6f4e), L = mat('drewno', 0xb39a6b), { h, r } = PALIK, s = new Carver(); s.mb = c.mb;
  rzad.forEach(([x, z], i) => {
    s.lathe(x, z, [[r, 0], [r * 1.03, h * 0.5], [r, h - 0.02], [r * 0.7, h], [0, h + 0.004]], 9, D); s.lathe(x, z, [[r + 0.012, h - 0.105], [r + 0.017, h - 0.085], [r + 0.012, h - 0.065]], 9, L); if (!i) return;
    const a = rzad[i - 1], n = 9, zwis = 0.07 + 0.05 * los(x * 3 + z), at = (t) => [a[0] + (x - a[0]) * t, h - 0.085 - 4 * zwis * t * (1 - t), a[1] + (z - a[1]) * t]; for (let k = 0; k < n; k++) s.bar(at(k / n), at((k + 1) / n), 0.019, L);
  });
}
// Mata z trzciny na pniu młodego drzewa: jasne pasy w pionie i trzy obwiązania sznurkiem; pod nią krąg z kory.
function mata(q, [x, z], i) {
  const N = 14, J = 12, H = 1.75 + 0.35 * los(i), first = q.count, R = 0.105;
  for (let j = 0; j <= J; j++) for (let k = 0; k <= N; k++) { const a = (k / N) * 6.2832, y = 0.06 + ((H - 0.06) * j) / J, w = [0.2, 0.52, 0.86].some((e) => Math.abs(j / J - e) < 0.05), rr = R * (w ? 0.90 : 1) * (1 + 0.05 * los(k + i * 7)) + (j ? 0 : 0.012), p = 0.72 + 0.5 * los((k % N) * 3.7 + i) * (0.7 + 0.3 * los(j + k)); q.vert(x + Math.cos(a) * rr, y, z + Math.sin(a) * rr, Math.cos(a), 0, Math.sin(a), matColor('wiklina', ...(w ? [0.16, 0.12, 0.075] : [0.47 * p, 0.375 * p, 0.225 * p])), 0, 0, -1, 0.31); }
  for (let j = 0; j < J; j++) for (let k = 0; k < N; k++) { const a = first + j * (N + 1) + k, b = a + N + 1; q.tri(a, b, a + 1); q.tri(a + 1, b, b + 1); }
}
function lawa(q, o) {
  const { L, W, h } = LAWY_ZLOTA; blok(q, o, [-L + 0.05, L - 0.05, -W + 0.05, W - 0.05, 0, h - 0.055], 'beton', BIALY, { r: 0.012, oczko: 0.3 });
  const c = new Carver(o); c.mb = q; const n = 5, d = (2 * W) / n; for (let k = 0; k < n; k++) for (const [a, b] of [[-L, -0.004], [0.004, L]]) c.box(a, b, -W + k * d + 0.004, -W + (k + 1) * d - 0.004, h - 0.045, h, mat('drewno', [0x9a7a54, 0x8c6d49, 0xa5855e][(k + (a < 0 ? 1 : 0)) % 3]), { bottom: true });
}

// Mgła: duże, miękkie kłęby wychodzą z dysz, rosną, znosi je wiatr i gasną po kilku sekundach.
function mgla() {
  const P = [], T = [], n = 34; MGLA.dysze.forEach(([x, z], d) => { for (let i = 0; i < n; i++) { P.push(x, MGLA.h, z); T.push(i / n + los(i + d * 50) * 0.02, 4.6 + 2.4 * los(i * 3 + d), los(i * 7 + d * 11) * 6.283); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(MGLA.x, 1, MGLA.z), 8);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: worldUniforms.uTime, uLamps: worldUniforms.uLamps, uSkyLow: worldUniforms.uSkyLow, uPx: { value: 760 } },
    vertexShader: `attribute vec3 aT; uniform float uTime, uPx; varying float vA; varying vec2 vR;
      void main(){ float k = fract(uTime / aT.y + aT.x), t = k * aT.y, b = aT.z; vec3 p = position + vec3(cos(b), 0., sin(b)) * (0.10 + 0.95 * sqrt(k)) * (0.35 + 0.65 * fract(b * 3.7)) + vec3(0.30, 0., 0.16) * t * (0.6 + 0.4 * sin(uTime * 0.31 + b)); p.y += 0.55 * sin(min(1., k * 2.6) * 1.5708) * (0.4 + 0.6 * fract(b * 5.3)) - 0.42 * k * k;
        vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; float s = uPx * (0.22 + 1.5 * k) / max(0.6, -v.z); gl_PointSize = min(s, 420.); vA = 0.17 * smoothstep(0., 0.06, k) * pow(1. - k, 1.4) * smoothstep(70., 40., -v.z) * smoothstep(0.5, 1.6, -v.z); vR = vec2(cos(b + t * 0.25), sin(b + t * 0.25)); }`,
    fragmentShader: `uniform float uLamps; uniform vec3 uSkyLow; varying float vA; varying vec2 vR;
      void main(){ vec2 q = (gl_PointCoord - 0.5) * 2.; q = mat2(vR.x, -vR.y, vR.y, vR.x) * q; float d = length(q), w = 0.82 + 0.18 * sin(q.x * 5. + q.y * 3.) * sin(q.y * 6. - q.x * 2.); if (d > 1.) discard; gl_FragColor = vec4(mix(uSkyLow * 0.85 + 0.12, vec3(0.10, 0.085, 0.07), uLamps), vA * w * (1. - d * d) * (1. - d * d));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const o = new THREE.Points(g, m); o.name = 'mgła na Złotej'; o.renderOrder = 8; return o;
}

export function zlota({ propMaterial, lampMaterial }) {
  if (!LAMPY.length) return []; const siatka = (name, at, rob, material = propMaterial) => { const c = new Carver(); c.mb = new MeshBuilder(true); rob(c); const m = c.mesh(material); m.name = name; m.boundingSphere = m.geometry.boundingSphere; m.userData.lod = { at, near: m.geometry, far: null }; return m; };
  const kolo = (x, z, r) => Array.from({ length: 7 }, (_, i) => [x + Math.cos((i / 7) * 6.283) * r, z + Math.sin((i / 7) * 6.283) * r]);
  markGround({ grass: [], lines: [], beds: [], cover: [...GLAZY_ZLOTA.map((g) => [g.ring.map(([u, v]) => g.w(u, v))]), ...STAPNIE.map(([x, z, r]) => [kolo(x, z, r)]), ...KAMIENIE.map(([x, z, r]) => [kolo(x, z, r)])] });
  return [
    siatka('głazy na Złotej', 150, (c) => { GLAZY_ZLOTA.forEach((g, i) => glaz(c.mb, g, 0, g, g.ziarno, false, PIASEK[i % 3], 0.12)); STAPNIE.forEach(([x, z, r, k], i) => otoczak(c.mb, x, z, r, 0.05, k * 9, PIASEK[i % 3].map((v) => v * 0.8))); }),
    siatka('polne kamienie', 90, (c) => KAMIENIE.forEach(([x, z, r, k]) => otoczak(c.mb, x, z, r, r * 1.15, k, POLNE[k % 5]))),
    siatka('ławki na Złotej', 120, (c) => { LAWY_ZLOTA.lista.forEach((o) => lawa(c.mb, o)); KOSTKI.lista.forEach((o) => blok(c.mb, o, [-KOSTKI.a, KOSTKI.a, -KOSTKI.a, KOSTKI.a, 0, KOSTKI.h], 'beton', BIALY.map((v) => v * 1.12), { r: 0.014, oczko: 0.15 })); for (const [x, z] of MGLA.dysze) { const s = new Carver({ x, z }); s.mb = c.mb; s.lathe(0, 0, [[0.05, 0], [0.05, 0.008], [0.017, 0.014], [0.016, MGLA.h - 0.05], [0.03, MGLA.h - 0.045], [0.03, MGLA.h - 0.01], [0.012, MGLA.h], [0, MGLA.h]], 12, mat('stal', 0x9aa0a3)); } }),
    siatka('liny na palikach', 80, (c) => LINY.forEach((r) => lina(c, r))),
    siatka('maty na pniach', 110, (c) => PNIE.forEach((p, i) => mata(c.mb, p, i))),
    siatka('lampy na Złotej', 320, (c) => LAMPY.forEach((p) => lampa(c, p)), lampMaterial),
    mgla(),
  ];
}
