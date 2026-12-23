import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { readProps, PROP } from '../data/props.js';
import { CAR } from '../data/furniture.js';
import { worldUniforms } from './shared.js';

const paint = (g, r, gg = r, b = r) => {
  g = g.index ? g.toNonIndexed() : g;
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([r, gg, b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv');
  return g;
};
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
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
  [PROP.BIN]: mergeGeometries([paint(new THREE.CylinderGeometry(0.5, 0.45, 0.85, 12).translate(0, 0.425, 0), 0.16, 0.2, 0.18), paint(new THREE.CylinderGeometry(0.53, 0.53, 0.05, 12).translate(0, 0.9, 0), ...steel)]),
};
const propMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });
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
const lampMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });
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

export function buildFurniture(tile) {
  const out = [], lamps = triples(tile.lamps), cars = triples(tile.cars);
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
    if (list.length) out.push(instances(PROPS[type], propMaterial, list, true, (p) => o.scale.set(p[3], 1, type === PROP.BIN ? p[3] : 1)));
  }
  const pick = (c) => Math.abs(Math.round(c[0] * 7.3 + c[1] * 13.1));
  CARS.forEach((g, k) => {
    const list = cars.filter((c) => pick(c) % 5 < 2 === (k === 1));
    if (list.length) out.push(instances(g, carMaterial, list, true, (c, i, m) => m.setColorAt(i, PAINT[pick(c) % PAINT.length])));
    if (list.length) out.at(-1).userData.lod = { at: 650, near: g, far: null };
  });
  return out;
}
