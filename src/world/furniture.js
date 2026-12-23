import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import earcut from 'earcut';
import { MeshBuilder, polygon } from './geometry.js';
import { signedArea } from '../geo/polygon.js';
import { readProps, readSlabs, FENCE_WIDTH, PROP } from '../data/props.js';
import { CAR } from '../data/furniture.js';
import { paint, box, cyl, propMaterial } from './parts.js';
import { worldUniforms } from './shared.js';

// Bryła o trapezowym profilu bocznym (x wzdłuż auta), wyciągnięta na szerokość z lekkim zwężeniem ku górze.
function hull(profile, w0, w1) {
  const p = [], y0 = Math.min(...profile.map((q) => q[1])), y1 = Math.max(...profile.map((q) => q[1]));
  const at = ([x, y], s) => [x, y, (s * (w0 + ((w1 - w0) * (y - y0)) / (y1 - y0))) / 2], n = profile.length;
  for (let i = 0; i < n; i++) { const a = profile[i], b = profile[(i + 1) % n], q = [at(a, -1), at(b, -1), at(b, 1), at(a, 1)]; p.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]); }
  for (let i = 1; i < n - 1; i++) { p.push(...at(profile[0], 1), ...at(profile[i], 1), ...at(profile[i + 1], 1), ...at(profile[0], -1), ...at(profile[i + 1], -1), ...at(profile[i], -1)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals();
  return g;
}
const L = CAR.length / 2, W = CAR.width;
// Kolor wierzchołka mnoży się przez kolor lakieru, więc szyby i opony są po prostu bardzo ciemne.
function car(roofBack) {
  const parts = [
    paint(hull([[-L, 0.32], [L, 0.32], [L, 0.62], [L - 0.15, 0.78], [0.95, 0.92], [-L + 0.12, 0.95], [-L, 0.7]], W, W - 0.1), 1),
    paint(hull([[-roofBack, 0.93], [1.0, 0.92], [0.35, 1.38], [-roofBack + 0.45, 1.4]], W - 0.14, W - 0.42), 0.1, 0.115, 0.13),
    paint(hull([[-roofBack + 0.4, 1.385], [0.38, 1.365], [0.3, 1.44], [-roofBack + 0.5, 1.45]], W - 0.4, W - 0.46), 1),
    paint(box(0.05, 0.13, W - 0.35, L, 0.62, 0), 1.6, 1.6, 1.5), paint(box(0.05, 0.12, W - 0.35, -L, 0.74, 0), 0.7, 0.05, 0.04),
  ];
  for (const x of [-1.32, 1.36]) for (const z of [-1, 1]) parts.push(paint(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 10).rotateX(Math.PI / 2).translate(x, 0.32, z * (W / 2 - 0.09)), 0.05));
  return mergeGeometries(parts);
}
const CARS = [car(2.05), car(1.45)];
const LAMP = mergeGeometries([
  paint(new THREE.CylinderGeometry(0.06, 0.11, 8.4, 6, 1, true).translate(0, 4.2, 0), 0.2, 0.21, 0.22),
  paint(box(1.7, 0.07, 0.07, 0.8, 8.38, 0), 0.2, 0.21, 0.22), paint(box(0.7, 0.1, 0.24, 1.75, 8.36, 0), 0.2, 0.21, 0.22),
  paint(box(0.56, 0.03, 0.18, 1.75, 8.295, 0), 3, 2.9, 2.6), // oprawa: wartości > 2 oznaczają powierzchnię świecącą
]);
// Ławki, murki, poręcze i kosze. Długość 1 m wzdłuż x, skalowana do długości obiektu.
const steel = [0.42, 0.44, 0.46], WOOD = [0.42, 0.27, 0.16], STONE = [0.55, 0.54, 0.52];
const PROPS = {
  [PROP.BENCH]: mergeGeometries([...[-0.17, 0, 0.17].map((z) => paint(box(1, 0.05, 0.145, 0, 0.425, z), ...WOOD)), ...[-0.4, 0.4].map((x) => paint(box(0.05, 0.4, 0.44, x, 0.2, 0), 0.16, 0.17, 0.18))]),
  [PROP.LEDGE]: mergeGeometries([paint(box(1, 0.40, 0.68, 0, 0.2, 0), ...STONE), paint(box(1, 0.025, 0.7, 0, 0.4075, 0), 0.48, 0.47, 0.46), ...[-0.34, 0.34].map((z) => paint(box(1, 0.035, 0.03, 0, 0.405, z), 0.75, 0.68, 0.45))]),
  [PROP.RAIL]: mergeGeometries([paint(box(1, 0.06, 0.06, 0, 0.37, 0), 0.72, 0.16, 0.1), ...[-0.46, 0, 0.46].map((x) => paint(box(0.008, 0.37, 0.05, x, 0.185, 0), 0.3, 0.3, 0.32)), ...[-0.46, 0, 0.46].map((x) => paint(box(0.03, 0.012, 0.3, x, 0.006, 0), 0.3, 0.3, 0.32))]),
  [PROP.BOLLARD]: mergeGeometries([paint(cyl(0.055, 0.065, 0.88, 8, 0, 0.44, 0), 0.17, 0.18, 0.19), paint(cyl(0.075, 0.075, 0.05, 8, 0, 0.9, 0), 0.17, 0.18, 0.19), paint(cyl(0.069, 0.069, 0.09, 8, 0, 0.74, 0), 0.8, 0.8, 0.78)]),
  [PROP.COLUMN]: mergeGeometries([paint(cyl(0.62, 0.66, 0.35, 20, 0, 0.175, 0), 0.25, 0.27, 0.26), paint(cyl(0.58, 0.58, 2.5, 20, 0, 1.6, 0), 0.9), paint(cyl(0.72, 0.64, 0.22, 20, 0, 2.95, 0), 0.14, 0.2, 0.17), paint(cyl(0.05, 0.66, 0.42, 20, 0, 3.27, 0), 0.14, 0.2, 0.17)]),
  [PROP.SHELTER]: mergeGeometries([ // tył w osi x, dach w stronę +z
    ...[-2, 0, 2].map((x) => paint(box(0.08, 2.4, 0.08, x, 1.2, 0), 0.16, 0.17, 0.19)), ...[-2, 2].map((x) => paint(box(0.07, 0.07, 1.5, x, 2.38, 0.7), 0.16, 0.17, 0.19)),
    paint(box(4.3, 0.09, 1.7, 0, 2.45, 0.7), 0.24, 0.26, 0.29), paint(box(3.2, 0.03, 0.12, 0, 2.39, 0.8), 3, 2.9, 2.6), paint(box(3.9, 1.7, 0.02, 0, 1.3, 0), 0.42, 0.50, 0.53),
    paint(box(0.06, 1.75, 1.15, 2, 1.2, 0.65), 0.75, 0.74, 0.7), paint(box(0.10, 1.95, 1.25, 2, 1.2, 0.65), 0.17, 0.18, 0.2), paint(box(2.2, 0.06, 0.4, -0.5, 0.48, 0.32), 0.42, 0.28, 0.17), ...[-1.4, 0.4].map((x) => paint(box(0.05, 0.46, 0.34, x, 0.23, 0.32), 0.16, 0.17, 0.19)),
    paint(box(0.7, 0.45, 0.04, -1.2, 2.72, 1.45), 0.75, 0.06, 0.07)]),
  [PROP.SIGNAL]: mergeGeometries([paint(cyl(0.05, 0.07, 3.3, 8, 0, 1.65, 0), 0.2, 0.21, 0.22), paint(box(0.2, 0.86, 0.3, 0, 3.0, 0), 0.05), paint(box(0.03, 1.02, 0.46, 0.05, 3.0, 0), 0.04)]),
  [PROP.RACK]: mergeGeometries([...[-0.4, 0.4].map((x) => paint(box(0.045, 0.78, 0.045, x, 0.39, 0), 0.5, 0.52, 0.54)), paint(box(0.845, 0.045, 0.045, 0, 0.79, 0), 0.5, 0.52, 0.54)]),
  [PROP.LOCKER]: mergeGeometries([paint(box(1, 2.05, 0.6, 0, 1.03, 0), 0.72, 0.62, 0.12), paint(box(1.02, 0.08, 0.72, 0, 2.1, 0.04), 0.1), ...Array.from({ length: 8 }, (_, i) => paint(box(0.105, 1.8, 0.01, -0.43 + i * 0.123, 1.05, 0.305), 0.52, 0.53, 0.54)), ...[0.45, 0.8, 1.15, 1.5].map((y) => paint(box(0.98, 0.012, 0.012, 0, y, 0.308), 0.2))]),
  [PROP.KIOSK]: mergeGeometries([paint(box(1, 2.4, 2.1, 0, 1.2, 0), 0.2, 0.3, 0.27), paint(box(1.08, 0.2, 2.5, 0, 2.55, 0.08), 0.14, 0.17, 0.17), paint(box(0.86, 1.15, 0.03, 0, 1.5, 1.05), 2.6, 2.3, 1.7), paint(box(0.94, 0.06, 0.35, 0, 0.9, 1.18), 0.5), paint(box(0.02, 1.2, 0.05, 0, 1.5, 1.07), 0.1)]),
  [PROP.POST]: mergeGeometries([paint(box(0.45, 0.8, 0.36, 0, 0.9, 0), 0.62, 0.05, 0.06), paint(cyl(0.05, 0.05, 0.5, 6, 0, 0.25, 0), 0.2), paint(box(0.3, 0.03, 0.02, 0, 1.15, 0.185), 0.05)]),
  [PROP.BILLBOARD]: mergeGeometries([paint(box(1, 2.2, 0.16, 0, 3.0, 0), 0.9), paint(box(1.03, 0.1, 0.22, 0, 1.88, 0), 0.15), paint(box(1.03, 0.1, 0.22, 0, 4.1, 0), 0.15), paint(cyl(0.05, 0.09, 1.9, 8, 0, 0.95, 0), 0.2)]),
  [PROP.BIN]: mergeGeometries([paint(new THREE.CylinderGeometry(0.5, 0.45, 0.85, 12).translate(0, 0.425, 0), 0.16, 0.2, 0.18), paint(new THREE.CylinderGeometry(0.53, 0.53, 0.05, 12).translate(0, 0.9, 0), ...steel)]),
};
const POSTER = ['#d8cfae', '#b7c7cf', '#d3a79a', '#c9c3d6', '#b9cdb4', '#d9d9d6'].map((c) => new THREE.Color(c));
const PAINT = ['#d9dadb', '#d9dadb', '#2e3034', '#3a3d42', '#8d9195', '#b4b8bc', '#5d6268', '#9a2a2c', '#2f4f86', '#4a6656', '#a08d70'].map((c) => new THREE.Color(c));

const carMaterial = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: '#555' });
// Lakier i szyby odbijają niebo, dzięki czemu auta nie gasną w cieniu.
carMaterial.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, { uSkyTop: worldUniforms.uSkyTop, uSkyLow: worldUniforms.uSkyLow });
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 cPos; varying vec3 cNor; varying float cTyre;')
    .replace('#include <project_vertex>', '#include <project_vertex>\ncPos = (instanceMatrix * vec4(transformed, 1.)).xyz; cNor = mat3(instanceMatrix) * objectNormal; cTyre = step(color.r, 0.06);');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 cPos; varying vec3 cNor; varying float cTyre; uniform vec3 uSkyTop, uSkyLow;')
    .replace('#include <opaque_fragment>', `vec3 V = normalize(cPos - cameraPosition), N = normalize(cNor), R = reflect(V, N);
      vec3 env = mix(uSkyLow * 0.35, mix(uSkyLow, uSkyTop, smoothstep(0.1, 0.8, R.y)), smoothstep(-0.05, 0.2, R.y));
      outgoingLight += env * (0.07 + 0.6 * pow(1. - clamp(dot(-V, N), 0., 1.), 4.)) * (1. - cTyre) + diffuseColor.rgb * uSkyLow * 0.12;
      #include <opaque_fragment>`);
};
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
  fragmentShader: 'varying vec2 p; uniform float uLamps; void main(){ float d = length(p); gl_FragColor = vec4(vec3(1., 0.62, 0.30) * pow(max(0., 1. - d), 1.7) * 0.62 * uLamps, 1.); }',
});
// Poświata wokół oprawy.
const glowMaterial = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uLamps: worldUniforms.uLamps },
  vertexShader: 'void main(){ vec4 v = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; gl_PointSize = clamp(2600. / -v.z, 3., 260.); }',
  fragmentShader: 'uniform float uLamps; void main(){ float d = length(gl_PointCoord - 0.5) * 2.; if (d > 1. || uLamps < 0.01) discard; gl_FragColor = vec4(vec3(1., 0.70, 0.38) * (pow(1. - d, 3.) * 0.75 + smoothstep(0.16, 0.05, d)) * uLamps, 1.); }',
});
const POOL = new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2);

const o = new THREE.Object3D();
function instances(geometry, material, list, shadow, each) {
  const m = new THREE.InstancedMesh(geometry, material, list.length);
  list.forEach((it, i) => { o.scale.setScalar(1); o.position.set(it[0], 0, it[1]); o.rotation.set(0, -it[2], 0); each?.(it, i, m); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.castShadow = shadow; m.receiveShadow = shadow; m.computeBoundingSphere();
  return m;
}
const triples = (f) => { const out = []; for (let i = 0; i < (f?.length ?? 0); i += 3) out.push([f[i] / 100, f[i + 1] / 100, f[i + 2] / 1000]); return out; };

// Latarnia parkowa: niski słup z kloszem.
const PARK_LAMP = mergeGeometries([paint(cyl(0.04, 0.07, 3.7, 8, 0, 1.85, 0), 0.13, 0.15, 0.15), paint(cyl(0.2, 0.13, 0.34, 10, 0, 3.85, 0), 3, 2.9, 2.6), paint(cyl(0.06, 0.25, 0.1, 10, 0, 4.07, 0), 0.13, 0.15, 0.15)]);

// Płoty, murki, żywopłoty i perony jako jedna siatka na kafel.
function buildBarriers(tile) {
  const mb = new MeshBuilder(), C = { f: new THREE.Color('#3b4044'), w: new THREE.Color('#9d978b'), h: new THREE.Color('#4c6a33'), slab: new THREE.Color('#b9b4aa'), edge: new THREE.Color('#d8d2c2') };
  const prism = (r, y0, y1, col, topCol = col) => { // r przeciwnie do wskazówek w (x, z), jak obrysy budynków
    r.forEach((p, i) => { const q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n = [(q[1] - p[1]) / L, 0, -(q[0] - p[0]) / L], v = (P, y) => mb.vert(P[0], y, P[1], ...n, col), a = v(p, y0), b = v(p, y1), c = v(q, y1), d = v(q, y0); mb.tri(a, b, c); mb.tri(a, c, d); });
    polygon(mb, earcut, [r], y1, topCol, []);
  };
  const strip = (a, b, w, y0, y1, col) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / L) * w / 2, nz = ((b[0] - a[0]) / L) * w / 2; prism([[a[0] - nx, a[1] - nz], [b[0] - nx, b[1] - nz], [b[0] + nx, b[1] + nz], [a[0] + nx, a[1] + nz]], y0, y1, col); };
  for (const f of tile.fences ?? []) for (let i = 2; i < f.p.length; i += 2) {
    const a = [f.p[i - 2] / 100, f.p[i - 1] / 100], b = [f.p[i] / 100, f.p[i + 1] / 100], h = f.h / 100, L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (f.k !== 'f') { strip(a, b, FENCE_WIDTH[f.k], 0, h, C[f.k]); continue; }
    strip(a, b, 0.05, h - 0.05, h, C.f); strip(a, b, 0.05, 0.1, 0.15, C.f);
    const n = Math.max(1, Math.round(L / 0.32)), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    for (let k = 0; k <= n; k++) { const w = k % 7 ? 0.011 : 0.03, m = at(k / n), e = [((b[0] - a[0]) / L) * w, ((b[1] - a[1]) / L) * w]; strip([m[0] - e[0], m[1] - e[1]], [m[0] + e[0], m[1] + e[1]], w * 2, 0, h, C.f); }
  }
  for (const { ring, h } of readSlabs(tile.slabs)) prism(signedArea(ring) > 0 ? ring : [...ring].reverse(), 0, h, C.edge, C.slab);
  const g = mb.build(); if (!g) return null;
  const m = new THREE.Mesh(g, propMaterial); m.castShadow = m.receiveShadow = true;
  return m;
}

export function buildFurniture(tile) {
  const out = [], barriers = buildBarriers(tile), park = triples(tile.parkLamps);
  if (barriers) out.push(barriers);
  if (park.length) {
    out.push(instances(PARK_LAMP, lampMaterial, park, true));
    const p = instances(POOL, poolMaterial, park, false, () => o.scale.setScalar(9)); p.renderOrder = 5; out.push(p);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(park.flatMap((l) => [l[0], 3.85, l[1]]), 3)); g.computeBoundingSphere();
    const glow = new THREE.Points(g, glowMaterial); glow.renderOrder = 6; out.push(glow);
  }
  const lamps = triples(tile.lamps), cars = triples(tile.cars);
  if (lamps.length) {
    out.push(instances(LAMP, lampMaterial, lamps, true));
    const pools = instances(POOL, poolMaterial, lamps, false, (l) => { o.position.x += Math.cos(l[2]) * 2; o.position.z += Math.sin(l[2]) * 2; o.scale.setScalar(16); });
    pools.renderOrder = 5; out.push(pools);
    const p = new Float32Array(lamps.flatMap((l) => [l[0] + Math.cos(l[2]) * 1.75, 8.25, l[1] + Math.sin(l[2]) * 1.75])), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.computeBoundingSphere();
    const glow = new THREE.Points(g, glowMaterial); glow.renderOrder = 6; out.push(glow);
  }
  const props = readProps(tile.props);
  for (const type of Object.values(PROP)) {
    const list = props.filter((p) => p.type === type).map((p) => [p.x, p.z, p.a, p.len]);
    if (!list.length) continue;
    const poster = type === PROP.COLUMN || type === PROP.BILLBOARD, solid = type === PROP.BENCH || type === PROP.LEDGE || type === PROP.RAIL || type === PROP.LOCKER || type === PROP.KIOSK || type === PROP.BILLBOARD, lit = type === PROP.SHELTER || type === PROP.KIOSK;
    const m = instances(PROPS[type], lit ? lampMaterial : propMaterial, list, true, (p, i, mesh) => { o.scale.set(solid || type === PROP.BIN ? p[3] : 1, 1, type === PROP.BIN ? p[3] : 1); if (poster) mesh.setColorAt(i, POSTER[Math.abs(Math.round(p[0] * 3 + p[1])) % POSTER.length]); });
    m.userData.lod = { at: { [PROP.BOLLARD]: 170, [PROP.RACK]: 200, [PROP.BIN]: 260, [PROP.BENCH]: 320 }[type] ?? 700, near: PROPS[type], far: null }; out.push(m);
  }
  const pick = (c) => Math.abs(Math.round(c[0] * 7.3 + c[1] * 13.1));
  CARS.forEach((g, k) => {
    const list = cars.filter((c) => pick(c) % 5 < 2 === (k === 1));
    if (list.length) out.push(instances(g, carMaterial, list, true, (c, i, m) => m.setColorAt(i, PAINT[pick(c) % PAINT.length])));
    if (list.length) out.at(-1).userData.lod = { at: 650, near: g, far: null };
  });
  return out;
}
