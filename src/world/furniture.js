import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import earcut from 'earcut';
import { MeshBuilder, polygon } from './geometry.js';
import { readProps, readSlabs, slabHeight, benchBack, PROP } from '../data/props.js';
import { parkCars } from './cars.js';
import { paint, box, cyl, propMaterial } from './parts.js';
import { wallMaterial } from './surface.js';
import { worldUniforms } from './shared.js';
import { readyMaterial, readyModel, readyWall, readyLod } from './gotowe.js';

// Latarnia uliczna: czarny maszt 10,5 m z krótkim wysięgnikiem i płaską oprawą LED.
const MAST = [0.028, 0.03, 0.033], HEAD = { reach: 1.75, y: 10.42 };
const LAMP = mergeGeometries([
  paint(new THREE.CylinderGeometry(0.055, 0.10, 9.5, 8, 1, true).translate(0, 5.65, 0), ...MAST), paint(cyl(0.125, 0.135, 1.05, 10, 0, 0.525, 0), ...MAST), paint(cyl(0.10, 0.125, 0.08, 10, 0, 1.09, 0), ...MAST), paint(box(0.02, 0.32, 0.1, 0.125, 0.62, 0), 0.07),
  paint(new THREE.CylinderGeometry(0.035, 0.045, 1.62, 6, 1, true).rotateZ(-Math.PI / 2 + 0.06).translate(0.78, 10.42, 0), ...MAST), paint(cyl(0.065, 0.065, 0.22, 8, 0, 10.42, 0), ...MAST),
  paint(box(0.66, 0.065, 0.26, HEAD.reach, 10.48, 0), ...MAST), paint(box(0.5, 0.02, 0.19, HEAD.reach, 10.44, 0), 3, 2.9, 2.6), // wartości > 2 oznaczają powierzchnię świecącą
]);
// Ławki, murki, poręcze i kosze. Długość 1 m wzdłuż x, skalowana do długości obiektu.
const steel = [0.42, 0.44, 0.46], WOOD = [0.40, 0.255, 0.14], IRON = [0.03, 0.032, 0.035], STONE = [0.55, 0.54, 0.52];
const FRAME = [0.045, 0.048, 0.052];
const PROPS = {
  [PROP.BENCH]: mergeGeometries([...[-0.2, -0.067, 0.067, 0.2].map((z) => paint(box(1, 0.042, 0.115, 0, 0.43, z), ...WOOD)), ...[-0.4, 0.4].flatMap((x) => [paint(box(0.03, 0.40, 0.05, x, 0.2, 0.19), ...IRON), paint(box(0.03, 0.40, 0.05, x, 0.2, -0.19), ...IRON), paint(box(0.03, 0.035, 0.46, x, 0.395, 0), ...IRON), paint(box(0.034, 0.03, 0.5, x, 0.015, 0), ...IRON)])]),
  [PROP.LEDGE]: mergeGeometries([paint(box(1, 0.40, 0.68, 0, 0.2, 0), ...STONE), paint(box(1, 0.025, 0.7, 0, 0.4075, 0), 0.48, 0.47, 0.46), ...[-0.34, 0.34].map((z) => paint(box(1, 0.035, 0.03, 0, 0.405, z), 0.75, 0.68, 0.45))]),
  [PROP.RAIL]: mergeGeometries([paint(box(1, 0.06, 0.06, 0, 0.37, 0), 0.72, 0.16, 0.1), ...[-0.46, 0, 0.46].map((x) => paint(box(0.008, 0.37, 0.05, x, 0.185, 0), 0.3, 0.3, 0.32)), ...[-0.46, 0, 0.46].map((x) => paint(box(0.03, 0.012, 0.3, x, 0.006, 0), 0.3, 0.3, 0.32))]),
  [PROP.BOLLARD]: mergeGeometries([paint(cyl(0.04, 0.055, 0.86, 8, 0, 0.43, 0), 0.05, 0.052, 0.055), paint(cyl(0.062, 0.062, 0.04, 8, 0, 0.7, 0), 0.05, 0.052, 0.055), paint(cyl(0.075, 0.085, 0.1, 8, 0, 0.05, 0), 0.05, 0.052, 0.055), paint(new THREE.SphereGeometry(0.075, 8, 6).translate(0, 0.92, 0), 0.82, 0.58, 0.08)]),
  [PROP.COLUMN]: mergeGeometries([paint(cyl(0.62, 0.66, 0.35, 20, 0, 0.175, 0), 0.25, 0.27, 0.26), paint(cyl(0.58, 0.58, 2.5, 20, 0, 1.6, 0), 0.9), paint(cyl(0.72, 0.64, 0.22, 20, 0, 2.95, 0), 0.14, 0.2, 0.17), paint(cyl(0.05, 0.66, 0.42, 20, 0, 3.27, 0), 0.14, 0.2, 0.17)]),
  [PROP.SHELTER]: mergeGeometries([ // tył w osi x, dach w stronę +z; szyby osobno (GLASS), plakaty i rozkład w street.js
    ...[-2, -0.67, 0.67, 2].map((x) => paint(box(0.06, 2.42, 0.06, x, 1.21, 0), ...FRAME)), ...[-2, 0.67].map((x) => paint(box(0.05, 0.05, 1.5, x, 2.40, 0.7), ...FRAME)), ...[0.32, 2.05].map((y) => paint(box(4, 0.045, 0.045, 0, y, 0), ...FRAME)),
    ...[[0, 1.56], [0, -0.13]].map(([x, z]) => paint(box(4.36, 0.13, 0.07, x, 2.46, z), ...FRAME)), ...[-2.16, 2.16].map((x) => paint(box(0.07, 0.13, 1.7, x, 2.46, 0.71), ...FRAME)), paint(box(3.6, 0.03, 0.09, 0, 2.40, 0.72), 3, 2.9, 2.6), paint(box(4.3, 0.04, 0.05, 0, 2.43, 0.72), ...FRAME),
    paint(box(0.115, 1.98, 1.28, 2, 1.28, 0.65), ...FRAME), paint(box(0.13, 0.3, 1.2, 2, 0.15, 0.65), ...FRAME), ...[0.2, 0.33, 0.46].map((z) => paint(box(2.3, 0.04, 0.11, -0.55, 0.48, z), ...WOOD)), ...[-1.5, 0.4].map((x) => paint(box(0.05, 0.46, 0.34, x, 0.23, 0.32), ...FRAME))]),
  [PROP.RACK]: mergeGeometries([...[-0.4, 0.4].map((x) => paint(box(0.045, 0.78, 0.045, x, 0.39, 0), 0.5, 0.52, 0.54)), paint(box(0.845, 0.045, 0.045, 0, 0.79, 0), 0.5, 0.52, 0.54)]),
  [PROP.LOCKER]: mergeGeometries([paint(box(1, 2.05, 0.6, 0, 1.03, 0), 0.72, 0.62, 0.12), paint(box(1.02, 0.08, 0.72, 0, 2.1, 0.04), 0.1), ...Array.from({ length: 8 }, (_, i) => paint(box(0.105, 1.8, 0.01, -0.43 + i * 0.123, 1.05, 0.305), 0.52, 0.53, 0.54)), ...[0.45, 0.8, 1.15, 1.5].map((y) => paint(box(0.98, 0.012, 0.012, 0, y, 0.308), 0.2))]),
  [PROP.KIOSK]: mergeGeometries([ // przeszklony z trzech stron, z tyłu żaluzja i drzwi; x skaluje się do długości
    paint(box(1, 0.55, 2.1, 0, 0.275, 0), 0.10, 0.12, 0.125), paint(box(0.98, 1.6, 2.04, 0, 1.35, 0), 0.035, 0.045, 0.05), paint(box(1.07, 0.34, 2.35, 0, 2.32, 0.06), 0.13, 0.16, 0.165), paint(box(1.09, 0.05, 2.41, 0, 2.52, 0.06), 0.30, 0.31, 0.31), paint(box(0.9, 0.16, 0.02, 0, 2.32, 1.24), 3, 2.9, 2.6),
    ...[-0.485, 0.485].flatMap((x) => [-1.02, 1.02].map((z) => paint(box(0.035, 1.62, 0.09, x, 1.35, z), 0.13, 0.16, 0.165))), ...[-0.2, 0.2].map((x) => paint(box(0.016, 1.6, 0.05, x, 1.35, 1.03), 0.13, 0.16, 0.165)), paint(box(1.02, 0.05, 0.4, 0, 0.98, 1.16), 0.45, 0.46, 0.46),
    ...Array.from({ length: 24 }, (_, i) => { const c = [[0.26, 0.05, 0.04], [0.32, 0.25, 0.09], [0.05, 0.12, 0.22], [0.40, 0.39, 0.35], [0.07, 0.15, 0.11], [0.20, 0.09, 0.14]][(i * 5 + (i >> 3)) % 6]; return paint(box(0.075, 0.27, 0.012, -0.42 + (i % 8) * 0.12, 1.20 + (i >> 3) * 0.33, 1.026), ...c); }),
    ...[-1, 1].flatMap((k) => Array.from({ length: 10 }, (_, i) => paint(box(0.006, 0.27, 0.2, k * 0.493, 1.25 + (i >= 5 ? 0.42 : 0), -0.62 + (i % 5) * 0.31), ...[[0.36, 0.35, 0.31], [0.22, 0.06, 0.05], [0.07, 0.14, 0.21], [0.29, 0.22, 0.08]][(i * 3 + k + 1) % 4]))),
    ...Array.from({ length: 7 }, (_, i) => paint(box(0.42, 0.05, 0.02, 0.22, 0.75 + i * 0.2, -1.03), 0.20, 0.23, 0.235)), paint(box(0.3, 1.95, 0.02, -0.25, 1.0, -1.055), 0.15, 0.18, 0.19), paint(box(0.012, 0.14, 0.05, -0.13, 1.05, -1.08), 0.5)]),
  [PROP.POST]: mergeGeometries([paint(box(0.45, 0.8, 0.36, 0, 0.9, 0), 0.62, 0.05, 0.06), paint(cyl(0.05, 0.05, 0.5, 6, 0, 0.25, 0), 0.2), paint(box(0.3, 0.03, 0.02, 0, 1.15, 0.185), 0.05)]),
  [PROP.BILLBOARD]: mergeGeometries([paint(box(1, 2.2, 0.16, 0, 3.0, 0), 0.9), paint(box(1.03, 0.1, 0.22, 0, 1.88, 0), 0.15), paint(box(1.03, 0.1, 0.22, 0, 4.1, 0), 0.15), paint(cyl(0.05, 0.09, 1.9, 8, 0, 0.95, 0), 0.2)]),
  [PROP.CAFE]: mergeGeometries([ // parasol z podstawą (tkanina przyjmuje kolor instancji); stolik i krzesła to TABLE
    paint(cyl(0.03, 0.03, 2.5, 6, 0, 1.25, 0), 0.55, 0.42, 0.28), paint(cyl(0.22, 0.25, 0.06, 10, 0, 0.03, 0), 0.25),
    paint(new THREE.CylinderGeometry(0.04, 1.45, 0.5, 8, 1, true).rotateY(Math.PI / 8).translate(0, 2.55, 0), 1), paint(new THREE.CylinderGeometry(1.44, 0.03, 0.46, 8, 1, true).scale(1, -1, 1).rotateY(Math.PI / 8).translate(0, 2.52, 0), 0.55), paint(new THREE.CylinderGeometry(1.45, 1.45, 0.16, 8, 1, true).rotateY(Math.PI / 8).translate(0, 2.23, 0), 1)]),
  [PROP.BIN]: mergeGeometries([paint(new THREE.CylinderGeometry(0.48, 0.48, 0.76, 14).translate(0, 0.44, 0), 0.055, 0.06, 0.06), paint(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 12).translate(0, 0.04, 0), 0.03), ...[0.2, 0.68].map((y) => paint(new THREE.CylinderGeometry(0.492, 0.492, 0.03, 14, 1, true).translate(0, y, 0), ...steel)),
    ...[0, 1, 2, 3].map((k) => paint(box(0.12, 0.17, 0.05, 0, 0.9, 0.44).rotateY(k * Math.PI / 2), 0.055, 0.06, 0.06)), paint(new THREE.CylinderGeometry(0.30, 0.51, 0.09, 14).translate(0, 1.02, 0), 0.055, 0.06, 0.06), paint(new THREE.CylinderGeometry(0.40, 0.40, 0.02, 12).translate(0, 0.83, 0), 0.008)]),
};
// Ławka z oparciem po stronie −z; bez kolizji oparcia, więc deskorolka dalej wjeżdża na siedzisko niskiej wersji.
const BACKED = mergeGeometries([PROPS[PROP.BENCH], ...[0.60, 0.74].map((y, i) => paint(box(1, 0.105, 0.035, 0, 0, 0).rotateX(-0.2).translate(0, y, -0.265 - i * 0.03), ...WOOD)), ...[-0.4, 0.4].map((x) => paint(box(0.03, 0.44, 0.04, 0, 0, 0).rotateX(-0.2).translate(x, 0.61, -0.25), ...IRON)), ...[-0.4, 0.4].map((x) => paint(box(0.03, 0.03, 0.4, x, 0.64, -0.03), ...IRON))]);
const TABLE = readyModel('cafe', mergeGeometries([paint(cyl(0.38, 0.38, 0.03, 14, 0, 0.74, 0), 0.75, 0.73, 0.68),
    ...[0, 1, 2, 3].flatMap((k) => { const r = (g) => g.translate(0.72, 0, 0).rotateY((k * Math.PI) / 2 + Math.PI / 4); return [paint(r(box(0.4, 0.035, 0.4, 0, 0.45, 0)), 0.42, 0.29, 0.18), paint(r(box(0.03, 0.42, 0.4, 0.2, 0.68, 0)), 0.42, 0.29, 0.18), ...[[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].map(([x, z]) => paint(r(box(0.028, 0.44, 0.028, x, 0.22, z)), 0.2, 0.2, 0.21))]; })]), [0.26, 0.12, 0.045, 0.25]);
const TIMBER = [0.14, 0.06, 0.028, 0.25], BENCH = readyModel('bench', PROPS[PROP.BENCH], TIMBER), BENCH_BACK = readyModel('backed', BACKED, TIMBER);
const LIGHT = paint(box(3.6, 0.03, 0.09, 0, 2.40, 0.72), 3, 2.9, 2.6), STOP = readyWall('shelter', PROPS[PROP.SHELTER], LIGHT); // wiata z meble.dat; świetlówka zostaje nasza
const GLASS = mergeGeometries([box(3.94, 1.70, 0.012, 0, 1.18, 0), box(4.26, 0.014, 1.66, 0, 2.49, 0.71), box(0.012, 1.70, 1.0, -2, 1.18, 0.55)]);
const glassMaterial = new THREE.MeshLambertMaterial({ color: '#9fc0c4', transparent: true, opacity: 0.22, depthWrite: false });
const CLOTH = ['#e9e2d0', '#e9e2d0', '#a63c34', '#3d6b57', '#d9a441'].map((c) => new THREE.Color(c));
const POSTER = ['#d8cfae', '#b7c7cf', '#d3a79a', '#c9c3d6', '#b9cdb4', '#d9d9d6'].map((c) => new THREE.Color(c));

export const lampMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });
lampMaterial.onBeforeCompile = (sh) => {
  sh.uniforms.uLamps = worldUniforms.uLamps;
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLamps;')
    .replace('#include <color_fragment>', '#include <color_fragment>\nbool head = vColor.r > 2.; if (head) diffuseColor.rgb = vec3(0.7);')
    .replace('#include <opaque_fragment>', 'if (head) outgoingLight += vec3(3.2, 2.1, 1.1) * uLamps;\n#include <opaque_fragment>');
};
// Plama światła na ziemi: dodawana do nawierzchni, widoczna tylko nocą.
const poolMaterial = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uLamps: worldUniforms.uLamps },
  vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
  fragmentShader: 'varying vec2 p; uniform float uLamps; void main(){ float d = length(p); gl_FragColor = vec4(vec3(1., 0.62, 0.30) * pow(max(0., 1. - d), 1.7) * 0.12 * uLamps, 1.); }',
});
// Poświata wokół oprawy.
const glowMaterial = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uLamps: worldUniforms.uLamps },
  vertexShader: 'void main(){ vec4 v = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; gl_PointSize = clamp(2600. / -v.z, 3., 260.); }',
  fragmentShader: 'uniform float uLamps; void main(){ float d = length(gl_PointCoord - 0.5) * 2.; if (d > 1. || uLamps < 0.01) discard; gl_FragColor = vec4(vec3(1., 0.70, 0.38) * (pow(1. - d, 3.) * 0.75 + smoothstep(0.16, 0.05, d)) * uLamps, 1.); }',
});
const POOL = new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2);

const o = new THREE.Object3D(); let here = []; // perony kafla, gdy rysujemy ławki i kosze
function instances(geometry, material, list, shadow, each) {
  const m = new THREE.InstancedMesh(geometry, material, list.length);
  list.forEach((it, i) => { o.scale.setScalar(1); o.position.set(it[0], slabHeight(here, it[0], it[1]), it[1]); o.rotation.set(0, -it[2], 0); each?.(it, i, m); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.castShadow = shadow; m.receiveShadow = shadow; m.computeBoundingSphere();
  return m;
}
const triples = (f) => { const out = []; for (let i = 0; i < (f?.length ?? 0); i += 3) out.push([f[i] / 100, f[i + 1] / 100, f[i + 2] / 1000]); return out; };

// Latarnia parkowa: niski słup z kloszem.
const PARK_LAMP = mergeGeometries([paint(cyl(0.04, 0.07, 3.7, 8, 0, 1.85, 0), 0.13, 0.15, 0.15), paint(cyl(0.2, 0.13, 0.34, 10, 0, 3.85, 0), 3, 2.9, 2.6), paint(cyl(0.06, 0.25, 0.1, 10, 0, 4.07, 0), 0.13, 0.15, 0.15)]);

// Płoty, murki i perony jako jedna siatka na kafel; żywopłoty buduje hedge.js.
function buildBarriers(tile) {
  const mb = new MeshBuilder(), C = { f: new THREE.Color('#3b4044'), w: new THREE.Color('#9d978b'), foot: new THREE.Color('#77736a'), cap: new THREE.Color('#b4aea1'), slab: new THREE.Color('#b9b4aa'), edge: new THREE.Color('#d8d2c2') };
  const prism = (r, y0, y1, col, topCol = col) => { // r przeciwnie do wskazówek w (x, z), jak obrysy budynków
    r.forEach((p, i) => { const q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n = [(q[1] - p[1]) / L, 0, -(q[0] - p[0]) / L], v = (P, y) => mb.vert(P[0], y, P[1], ...n, col), a = v(p, y0), b = v(p, y1), c = v(q, y1), d = v(q, y0); mb.tri(a, b, c); mb.tri(a, c, d); });
    polygon(mb, earcut, [r], y1, topCol, []);
  };
  const strip = (a, b, w, y0, y1, col) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / L) * w / 2, nz = ((b[0] - a[0]) / L) * w / 2; prism([[a[0] - nx, a[1] - nz], [b[0] - nx, b[1] - nz], [b[0] + nx, b[1] + nz], [a[0] + nx, a[1] + nz]], y0, y1, col); };
  // Murek: trzon z cokołem i wystającą czapą, narożniki ścięte wspólnie, żeby nie było między odcinkami szpar.
  const wall = (f) => {
    const p = []; for (let i = 0; i < f.p.length; i += 2) { const q = [f.p[i] / 100, f.p[i + 1] / 100], l = p[p.length - 1]; if (!l || Math.hypot(q[0] - l[0], q[1] - l[1]) > 0.05) p.push(q); }
    if (p.length < 2) return; const n = p.length, h = f.h / 100, shut = n > 3 && Math.hypot(p[0][0] - p[n - 1][0], p[0][1] - p[n - 1][1]) < 0.06, dir = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; };
    const N = p.map((q, i) => { const a = i ? dir(p[i - 1], q) : shut ? dir(p[n - 2], q) : dir(q, p[1]), b = i < n - 1 ? dir(q, p[i + 1]) : shut ? dir(q, p[1]) : a, k = 1 / Math.max(0.35, 1 + a[0] * b[0] + a[1] * b[1]); return [(a[0] + b[0]) * k, (a[1] + b[1]) * k]; });
    for (let i = 1; i < n; i++) for (const [w, y0, y1, c] of [[0.125, 0.07, h - 0.07, C.w], [0.14, 0, 0.07, C.foot], [0.165, h - 0.07, h, C.cap]]) { const at = (j, e) => [p[j][0] + N[j][0] * w * e, p[j][1] + N[j][1] * w * e]; prism([at(i - 1, -1), at(i, -1), at(i, 1), at(i - 1, 1)], y0, y1, c); }
  };
  for (const f of tile.fences ?? []) if (f.k === 'w') wall(f); else if (f.k !== 'h') for (let i = 2; i < f.p.length; i += 2) {
    const a = [f.p[i - 2] / 100, f.p[i - 1] / 100], b = [f.p[i] / 100, f.p[i + 1] / 100], h = f.h / 100, L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    strip(a, b, 0.05, h - 0.05, h, C.f); strip(a, b, 0.05, 0.1, 0.15, C.f);
    const n = Math.max(1, Math.round(L / 0.32)), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    for (let k = 0; k <= n; k++) { const w = k % 7 ? 0.011 : 0.03, m = at(k / n), e = [((b[0] - a[0]) / L) * w, ((b[1] - a[1]) / L) * w]; strip([m[0] - e[0], m[1] - e[1]], [m[0] + e[0], m[1] + e[1]], w * 2, 0, h, C.f); }
  }
  const g = mb.build(); if (!g) return null;
  const m = new THREE.Mesh(g, wallMaterial); m.castShadow = m.receiveShadow = true;
  return m;
}

const PARK = readyWall('parklamp', PARK_LAMP, paint(new THREE.SphereGeometry(0.21, 12, 8).translate(0, 3.85, 0), 3, 2.9, 2.6)); // klosz świeci, słup z meble.dat
export function buildFurniture(tile) {
  here = [];
  const out = [], barriers = buildBarriers(tile), park = triples(tile.parkLamps);
  if (barriers) out.push(barriers);
  if (park.length) {
    const L = instances(PARK.near, lampMaterial, park, true); L.userData.lod = readyLod(PARK, 45, 4000); out.push(L);
    const p = instances(POOL, poolMaterial, park, false, () => { o.position.y = 0.13; o.scale.setScalar(12); }); p.renderOrder = 5; out.push(p);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(park.flatMap((l) => [l[0], 3.85, l[1]]), 3)); g.computeBoundingSphere();
    const glow = new THREE.Points(g, glowMaterial); glow.renderOrder = 6; out.push(glow);
  }
  const lamps = triples(tile.lamps), cars = triples(tile.cars);
  if (lamps.length) {
    out.push(instances(LAMP, lampMaterial, lamps, true));
    const pools = instances(POOL, poolMaterial, lamps, false, (l) => { o.position.x += Math.cos(l[2]) * 2; o.position.z += Math.sin(l[2]) * 2; o.position.y = 0.13; o.scale.setScalar(16); }); // nad krawężnikiem
    pools.renderOrder = 5; out.push(pools);
    const p = new Float32Array(lamps.flatMap((l) => [l[0] + Math.cos(l[2]) * HEAD.reach, HEAD.y, l[1] + Math.sin(l[2]) * HEAD.reach])), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.computeBoundingSphere();
    const glow = new THREE.Points(g, glowMaterial); glow.renderOrder = 6; out.push(glow);
  }
  const props = readProps(tile.props);
  for (const type of Object.values(PROP)) {
    const list = props.filter((p) => p.type === type).map((p) => [p.x, p.z, p.a, p.len]);
    if (!list.length || !PROPS[type]) continue; // pozostałe typy składa street.js
    here = type === PROP.BENCH || type === PROP.BIN ? readSlabs(tile.slabs) : [];
    if (type === PROP.SHELTER) { const g = instances(GLASS, glassMaterial, list, false); g.userData.lod = { at: 160, near: GLASS, far: null }; g.renderOrder = 2; out.push(g); }
    if (type === PROP.BENCH) { // część ławek ma oparcie; ławka miejscówki (2,4 m) zostaje niska, bo jeździ po niej deska
      const tall = (p) => benchBack(p[0], p[1], p[3]), backed = list.filter(tall), low = list.filter((p) => !tall(p));
      for (const [G, l] of [[BENCH_BACK, backed], [BENCH, low]]) if (l.length) { const m = instances(G.near, readyMaterial, l, true, (p) => o.scale.set(p[3], 1, 1)); m.userData.lod = readyLod(G, 40, 220); out.push(m); }
      continue;
    }
    if (type === PROP.CAFE) { const m = instances(TABLE.near, readyMaterial, list, true); m.userData.lod = readyLod(TABLE, 40, 380); out.push(m); }
    const poster = type === PROP.COLUMN || type === PROP.BILLBOARD || type === PROP.CAFE, solid = type === PROP.BENCH || type === PROP.LEDGE || type === PROP.RAIL || type === PROP.LOCKER || type === PROP.KIOSK || type === PROP.BILLBOARD, lit = type === PROP.SHELTER || type === PROP.KIOSK;
    const m = instances(PROPS[type], lit ? lampMaterial : propMaterial, list, true, (p, i, mesh) => { o.scale.set(solid || type === PROP.BIN ? p[3] : 1, 1, type === PROP.BIN ? p[3] : 1); if (poster) mesh.setColorAt(i, type === PROP.CAFE ? CLOTH[Math.abs(Math.round((p[0] + p[1]) / 12)) % CLOTH.length] : POSTER[Math.abs(Math.round(p[0] * 3 + p[1])) % POSTER.length]); });
    m.userData.lod = { at: { [PROP.BOLLARD]: 170, [PROP.RACK]: 200, [PROP.BIN]: 260, [PROP.BENCH]: 320, [PROP.CAFE]: 380 }[type] ?? 700, near: PROPS[type], far: null }; if (type === PROP.SHELTER) { m.geometry = STOP.near; m.userData.lod = readyLod(STOP, 70, 700); } out.push(m);
  }
  if (cars.length) parkCars(cars, tile.trees); // rysuje je wspólne stado z poziomami szczegółów
  return out;
}
