import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, box } from '../world/parts.js';
import { worldUniforms } from '../world/shared.js';

// Kody w kolorze wierzchołka: (3,3,3) reflektor, (3,0,0) światło tylne, (0,3,0) szyba oświetlona od środka nocą,
// bardzo ciemny (r ≤ 0.06) matowa opona/plastik. Pozostałe mnożą się przez kolor lakieru z instancji.
const HEAD = [3, 3, 3], TAIL = [3, 0, 0], PANE = [0, 3, 0], GLASS = [0.07, 0.085, 0.1], BLACK = [0.045, 0.047, 0.05], CHROME = [0.5, 0.52, 0.54];

// Profil boczny [x, y] wyciągnięty na szerokość; w(y) pozwala zwężać nadwozie ku górze.
export function hull(profile, w) {
  const p = [], n = profile.length, at = ([x, y], s) => [x, y, (s * w(y, x)) / 2];
  for (let i = 0; i < n; i++) { const a = profile[i], b = profile[(i + 1) % n], q = [at(a, -1), at(b, -1), at(b, 1), at(a, 1)]; p.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]); }
  const c = [profile.reduce((s, q) => s + q[0], 0) / n, profile.reduce((s, q) => s + q[1], 0) / n];
  for (let i = 0; i < n; i++) { const a = profile[i], b = profile[(i + 1) % n]; p.push(...at(c, 1), ...at(a, 1), ...at(b, 1), ...at(c, -1), ...at(b, -1), ...at(a, -1)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
const wheels = (xs, W, r, w = 0.2) => xs.flatMap((x) => [-1, 1].flatMap((s) => [
  paint(new THREE.CylinderGeometry(r, r, w, 16).rotateX(Math.PI / 2).translate(x, r, s * (W / 2 - w / 2 + 0.01)), ...BLACK),
  paint(new THREE.CylinderGeometry(r * 0.62, r * 0.62, 0.02, 10).rotateX(Math.PI / 2).translate(x, r, s * (W / 2 + 0.015)), ...CHROME),
]));
// Szyba boczna: czworokąt przy ścianie kabiny, minimalnie wysunięty.
function sideGlass(quad, w, col = GLASS) {
  const p = []; for (const s of [-1, 1]) { const v = quad.map(([x, y]) => [x, y, s * (w(y, x) / 2 + 0.006)]), o = s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]; o.forEach((i) => p.push(...v[i])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return paint(g, ...col);
}
// Szyba poprzeczna (przednia, tylna) rozpięta między dwoma punktami profilu.
function crossGlass([x0, y0], [x1, y1], w, out, col = GLASS) {
  const L = Math.hypot(x1 - x0, y1 - y0), nx = ((y1 - y0) / L) * out, ny = (-(x1 - x0) / L) * out, k = 0.86, p = [], a = [x0 + nx, y0 + ny, (w(y0) / 2) * k], b = [x1 + nx, y1 + ny, (w(y1) / 2) * k];
  const v = [[a[0], a[1], -a[2]], [b[0], b[1], -b[2]], [b[0], b[1], b[2]], [a[0], a[1], a[2]]]; (out * (y1 - y0) > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).forEach((i) => p.push(...v[i]));
  [...(out * (y1 - y0) > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3])].forEach((i) => p.push(...v[i]));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return paint(g, ...col);
}

// Środek modelu leży w połowie długości, przód w stronę +x.
function passenger({ L, W, body, cabin, r, wheelsAt, roof }) {
  const h = L / 2, wb = (y) => W - Math.max(0, y - 0.55) * 0.18 - Math.max(0, 0.42 - y) * 0.3, top = cabin[2][1], base = cabin[0][1], wc = (y) => W - 0.12 - ((y - base) / (top - base)) * 0.36;
  const [b0, f0, f1, b1] = cabin; // tył-dół, przód-dół, przód-góra, tył-góra
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], mid = (f0[0] + b0[0]) / 2;
  const lo = (x) => [x, base + 0.05], hi = (x) => [x, top - 0.07], fx = (y) => f0[0] + ((f1[0] - f0[0]) * (y - base)) / (top - base), bx = (y) => b0[0] + ((b1[0] - b0[0]) * (y - base)) / (top - base), y0 = base + 0.05, y1 = top - 0.07;
  return mergeGeometries([
    paint(hull(body, wb), 1), paint(hull([b0, f0, f1, [(f1[0] + b1[0]) / 2, top + roof], b1], wc), 1),
    sideGlass([[bx(y0) + 0.14, y0], [mid - 0.03, y0], [mid - 0.03, y1], [bx(y1) + 0.1, y1]], wc), sideGlass([[mid + 0.03, y0], [fx(y0) - 0.16, y0], [fx(y1) - 0.08, y1], [mid + 0.03, y1]], wc),
    crossGlass(mix(f0, f1, 0.08), mix(f0, f1, 0.93), wc, 0.012), crossGlass(mix(b0, b1, 0.12), mix(b0, b1, 0.9), wc, -0.012),
    ...wheels(wheelsAt, W, r), ...[-1, 1].flatMap((s) => [
      paint(box(0.1, 0.13, 0.36, h - 0.07, 0.66, s * (W / 2 - 0.3)), ...HEAD), paint(box(0.08, 0.15, 0.3, -h + 0.05, 0.78, s * (W / 2 - 0.25)), ...TAIL),
      paint(box(0.16, 0.12, 0.17, f0[0] - 0.25, base + 0.08, s * (W / 2 + 0.05)), 1), paint(new THREE.CylinderGeometry(r + 0.05, r + 0.05, 0.03, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2).translate(wheelsAt[0], r, s * (W / 2 - 0.005)), ...BLACK),
    ]),
    paint(box(0.05, 0.13, W * 0.62, h - 0.012, 0.42, 0), ...BLACK), paint(box(0.03, 0.11, 0.5, h + 0.005, 0.5, 0), 0.8, 0.8, 0.78), paint(box(0.03, 0.11, 0.5, -h - 0.005, 0.55, 0), 0.8, 0.8, 0.78), paint(box(L - 0.5, 0.1, W - 0.22, 0, 0.2, 0), ...BLACK),
  ]);
}
const sedan = () => passenger({ L: 4.3, W: 1.8, r: 0.32, wheelsAt: [-1.32, 1.36], roof: 0.035, cabin: [[-1.95, 0.93], [1.02, 0.92], [0.28, 1.41], [-1.25, 1.42]], body: [[-2.15, 0.34], [-2.05, 0.24], [2.02, 0.24], [2.15, 0.36], [2.14, 0.6], [1.98, 0.74], [1.0, 0.93], [-1.95, 0.96], [-2.12, 0.86]] });
const hatch = () => passenger({ L: 4.3, W: 1.8, r: 0.32, wheelsAt: [-1.3, 1.34], roof: 0.03, cabin: [[-2.05, 0.95], [1.1, 0.94], [0.45, 1.46], [-1.62, 1.47]], body: [[-2.15, 0.36], [-2.05, 0.25], [2.02, 0.25], [2.15, 0.38], [2.13, 0.64], [1.95, 0.8], [1.08, 0.95], [-2.05, 0.98], [-2.14, 0.8]] });
const suv = () => passenger({ L: 4.5, W: 1.85, r: 0.37, wheelsAt: [-1.36, 1.39], roof: 0.03, cabin: [[-2.12, 1.06], [1.12, 1.05], [0.5, 1.63], [-1.78, 1.64]], body: [[-2.25, 0.42], [-2.15, 0.32], [2.12, 0.32], [2.25, 0.45], [2.24, 0.78], [2.1, 0.93], [1.1, 1.06], [-2.14, 1.09], [-2.24, 0.9]] });
function van() {
  const L = 5.4, W = 2.0, h = L / 2, w = (y) => W - Math.max(0, y - 1.1) * 0.13;
  return mergeGeometries([paint(hull([[-h, 0.4], [-h + 0.08, 0.3], [h - 0.1, 0.3], [h, 0.45], [h - 0.02, 0.85], [h - 0.45, 1.1], [h - 1.25, 2.08], [h - 1.6, 2.2], [-h + 0.06, 2.2]], w), 1),
    sideGlass([[h - 2.0, 1.15], [h - 0.72, 1.15], [h - 1.32, 1.9], [h - 2.0, 1.9]], w), crossGlass([h - 0.5, 1.16], [h - 1.2, 2.0], w, 0.012), paint(box(0.02, 0.7, 1.4, -h - 0.005, 1.6, 0), ...GLASS), ...wheels([-1.6, 1.75], W, 0.36),
    ...[-1, 1].flatMap((s) => [paint(box(0.1, 0.22, 0.28, h - 0.05, 0.78, s * 0.74), ...HEAD), paint(box(0.06, 0.4, 0.14, -h + 0.02, 1.1, s * 0.88), ...TAIL), paint(box(0.16, 0.3, 0.16, h - 0.75, 1.3, s * 1.08), ...BLACK)]), paint(box(0.06, 0.2, 1.7, h - 0.01, 0.48, 0), ...BLACK)]);
}
// Autobus: czerwono-żółty jak w Warszawie, bez znaków i napisów.
function bus() {
  const L = 12, W = 2.5, h = L / 2, red = [0.55, 0.035, 0.035], yellow = [0.85, 0.58, 0.05], w = () => W, parts = [
    paint(hull([[-h, 0.38], [h - 0.05, 0.38], [h, 0.6], [h - 0.02, 1.05], [-h, 1.05]], w), ...red), paint(hull([[-h, 1.05], [h - 0.02, 1.05], [h - 0.1, 2.62], [-h + 0.03, 2.62]], w), 0.05, 0.055, 0.06), paint(hull([[-h + 0.03, 2.62], [h - 0.1, 2.62], [h - 0.25, 2.98], [-h + 0.1, 2.98]], (y) => W - (y - 2.62) * 0.4), ...yellow), paint(box(L * 0.5, 0.2, 1.7, -0.6, 3.06, 0), ...yellow),
    crossGlass([h - 0.02, 0.98], [h - 0.1, 2.5], w, 0.015, PANE), paint(box(0.03, 0.24, 1.7, h - 0.07, 2.72, 0), 3, 1.6, 0), ...wheels([-3.0, 3.25], W, 0.48, 0.3)];
  for (let i = 0; i < 7; i++) parts.push(sideGlass([[-h + 0.35 + i * 1.6, 1.12], [-h + 1.85 + i * 1.6, 1.12], [-h + 1.85 + i * 1.6, 2.42], [-h + 0.35 + i * 1.6, 2.42]], w, PANE));
  for (const s of [-1, 1]) parts.push(paint(box(0.08, 0.2, 0.42, h - 0.03, 0.72, s * 0.95), ...HEAD), paint(box(0.06, 0.45, 0.16, -h, 1.3, s * 1.12), ...TAIL), paint(box(0.12, 0.5, 0.14, h + 0.12, 2.2, s * 1.33), ...BLACK));
  return mergeGeometries(parts);
}
export const CAR_MODELS = { car: [sedan(), hatch()], suv: [suv()], van: [van()], bus: [bus()] };
// Daleki model auta: dwie bryły.
export const CAR_FAR = mergeGeometries([paint(hull([[-2.15, 0.3], [2.15, 0.3], [2.12, 0.65], [1, 0.93], [-2.1, 0.96]], () => 1.78), 1), paint(hull([[-1.95, 0.93], [1.02, 0.92], [0.28, 1.43], [-1.3, 1.44]], () => 1.5), 0.25, 0.27, 0.3)]);

// Człony tramwaju niskopodłogowego: czoło (i odbity tył) oraz środek. Żółty z czerwonym pasem.
const Y = [0.88, 0.60, 0.04], R = [0.55, 0.03, 0.03], TW = 2.4;
function tramBody(len, nose) {
  const h = len / 2 - 0.16, w = (y) => TW - Math.max(0, y - 2.7) * 0.5, f = nose ? h + 0.1 : h, side = (y0, y1, c, n0 = 0, n1 = 0) => paint(hull([[-h, y0], [f - n0, y0], [f - n1, y1], [-h, y1]], w), ...c), k = nose ? 1 : 0;
  const parts = [side(0.28, 0.95, R, 0.1 * k, 0), side(0.95, 1.15, Y, 0, 0.04 * k), side(1.15, 2.6, [0.05, 0.055, 0.06], 0.04 * k, 0.75 * k), side(2.6, 3.2, Y, 0.75 * k, 1.15 * k), paint(box(len * 0.6, 0.3, 1.6, -0.3, 3.32, 0), 0.45, 0.46, 0.47), paint(box(len * 0.55, 0.3, 1.7, 0, 0.2, 0), ...BLACK)];
  const n = 4, step = (len - (nose ? 2 : 0.6)) / n;
  for (let i = 0; i < n; i++) parts.push(sideGlass([[-h + 0.14 + i * step, 1.2], [-h + step + i * step, 1.2], [-h + step + i * step, 2.52], [-h + 0.14 + i * step, 2.52]], w, PANE));
  if (nose) parts.push(crossGlass([f, 1.25], [f - 0.72, 2.5], w, 0.015), paint(box(0.05, 0.22, 1.3, f - 0.78, 2.78, 0), 3, 1.6, 0), ...[-1, 1].map((s) => paint(box(0.14, 0.16, 0.4, f - 0.06, 0.8, s * 0.82), ...HEAD)));
  else parts.push(paint(box(0.05, 1.0, 0.05, -0.4, 3.85, 0).rotateZ(0), 0.2), paint(box(0.06, 0.04, 1.5, -0.4, 4.35, 0), 0.2));
  parts.push(paint(box(0.4, 2.7, 2.1, -len / 2, 1.75, 0), ...BLACK)); // przegub
  return mergeGeometries(parts);
}
export const TRAM_MODELS = { nose: tramBody(6.3, true), mid: tramBody(6.3, false) };

// Materiał pojazdów: lakier odbija niebo; `lit` włącza światła nocą (zaparkowane auta mają je zgaszone).
export function vehicleMaterial(lit) {
  const m = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: '#555' });
  m.customProgramCacheKey = () => 'pojazd';
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uSkyTop: worldUniforms.uSkyTop, uSkyLow: worldUniforms.uSkyLow, uLamps: worldUniforms.uLamps, uLit: { value: lit ? 1 : 0 } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 cPos; varying vec3 cNor; flat varying vec3 cRaw;')
      .replace('#include <project_vertex>', '#include <project_vertex>\ncPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz; cNor = mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal; cRaw = color;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 cPos; varying vec3 cNor; flat varying vec3 cRaw; uniform vec3 uSkyTop, uSkyLow; uniform float uLamps, uLit;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        bool front = cRaw.r > 2. && cRaw.b > 2., rear = cRaw.r > 2. && cRaw.g < 0.5, board = cRaw.r > 2. && !front && !rear, pane = cRaw.g > 2. && cRaw.r < 1.;
        if (front) diffuseColor.rgb = vec3(0.75); else if (rear) diffuseColor.rgb = vec3(0.32, 0.015, 0.012); else if (board) diffuseColor.rgb = vec3(0.05); else if (pane) diffuseColor.rgb = vec3(0.07, 0.085, 0.1);`)
      .replace('#include <opaque_fragment>', `vec3 V = normalize(cPos - cameraPosition), N = normalize(cNor), R = reflect(V, N);
        vec3 env = mix(uSkyLow * 0.35, mix(uSkyLow, uSkyTop, smoothstep(0.1, 0.8, R.y)), smoothstep(-0.05, 0.2, R.y));
        float dull = max(cRaw.r, max(cRaw.g, cRaw.b)) < 0.06 ? 1. : 0.;
        outgoingLight += env * (0.07 + 0.6 * pow(1. - clamp(dot(-V, N), 0., 1.), 4.)) * (1. - dull) + diffuseColor.rgb * uSkyLow * 0.12;
        if (uLit > 0.5) { if (front) outgoingLight += vec3(3.2, 3., 2.6) * uLamps + 0.25; if (rear) outgoingLight += vec3(1.5, 0.05, 0.03) * uLamps; if (pane) outgoingLight += vec3(0.85, 0.72, 0.50) * 0.55 * uLamps; if (board) outgoingLight += vec3(1.3, 0.62, 0.05); }
        #include <opaque_fragment>`);
  };
  return m;
}
