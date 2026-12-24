import * as THREE from 'three';
import earcut from 'earcut';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fountains, RIM, WATER, COPING, BOWL_BASE, BOWL_TOP } from '../data/fountains.js';
import { Carver } from '../landmarks/decor/rzezbiarz.js';
import { sweeper } from '../landmarks/decor/palac-rzezba.js';
import { propMaterial, paint } from './parts.js';
import { worldUniforms } from './shared.js';

// Trzy siatki na całe miasto: kamień, tafle wody i krople. Krople lecą po parabolach liczonych w shaderze.
const G = 9.81;
const water = new THREE.MeshPhongMaterial({ color: '#35565c', specular: '#8fa3ad', shininess: 160 });
water.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, { uTime: worldUniforms.uTime, uLamps: worldUniforms.uLamps, uSkyTop: worldUniforms.uSkyTop, uSkyLow: worldUniforms.uSkyLow });
  sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute vec3 aPool; varying vec3 vPool; varying vec3 vW;\nvoid main() { vPool = aPool; vW = position;');
  sh.fragmentShader = sh.fragmentShader.replace('void main() {', `uniform float uTime, uLamps; uniform vec3 uSkyTop, uSkyLow; varying vec3 vPool; varying vec3 vW;
    vec2 ripple(vec2 p, float r){ // kręgi od spadających kropel i drobna fala
      vec2 g = vec2(0.); for (int i = 0; i < 5; i++) { float a = float(i) * 2.4 + 0.7, k = 7. + float(i) * 2.3; vec2 c = vec2(cos(a), sin(a)) * r * (0.25 + 0.11 * float(i)), d = p - c; float l = length(d) + 1e-3; g += d / l * cos(l * k - uTime * (5. + float(i))) * exp(-l * 0.55) * 0.55; }
      return g + vec2(sin(p.x * 5.1 + uTime * 1.7 + p.y * 2.), cos(p.y * 4.7 - uTime * 1.3 + p.x * 1.6)) * 0.12; }
    void main() {`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      float wd = length(vW - cameraPosition), wk = 0.30 / (1. + wd * 0.05); vec2 rp = ripple(vW.xz - vPool.xy, vPool.z) * wk;
      vec3 wn = normalize(vec3(-rp.x, 1., -rp.y)); normal = normalize((viewMatrix * vec4(wn, 0.)).xyz);`)
    .replace('#include <opaque_fragment>', `vec3 wv = normalize(cameraPosition - vW), wr = reflect(-wv, wn); float wf = 0.04 + 0.96 * pow(1. - max(dot(wn, wv), 0.), 5.);
      vec3 trees = mix(vec3(0.10, 0.15, 0.08), vec3(0.012, 0.018, 0.016), uLamps); // nad brzegiem odbijają się drzewa, dopiero wyżej niebo
      vec3 mirror = mix(trees, mix(uSkyLow, uSkyTop, smoothstep(0.15, 0.7, wr.y)) * (1. - 0.6 * uLamps), smoothstep(0.10, 0.34, wr.y + rp.y * 0.6));
      outgoingLight = mix(outgoingLight, mirror, min(0.72, wf + 0.06));
      float edge = smoothstep(0.55, 1., length(vW.xz - vPool.xy) / vPool.z); outgoingLight += uLamps * vec3(0.10, 0.20, 0.23) * (0.12 + 0.88 * edge * edge) * max(0., 0.8 + (rp.x + rp.y) * 3.); // światło spod wody
      #include <opaque_fragment>`);
};
const spray = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uTime: worldUniforms.uTime, uLamps: worldUniforms.uLamps, uSkyLow: worldUniforms.uSkyLow, uPx: { value: 760 } },
  vertexShader: `attribute vec3 aV; attribute vec2 aT; uniform float uTime, uPx; varying float vA;
    void main(){ float t = fract(uTime / aT.y + aT.x) * aT.y, k = t / aT.y; vec3 p = position + aV * t - vec3(0., ${(G / 2).toFixed(3)} * t * t, 0.); p.xz += vec2(sin(uTime * 0.7), cos(uTime * 0.5)) * 0.05 * t * t;
      vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; float s = uPx * (0.030 + 0.085 * k) / max(0.5, -v.z); gl_PointSize = clamp(s, 1.4, 15.); vA = mix(0.36, 0.10, k) * min(1., s / 1.4) * smoothstep(90., 60., -v.z); }`,
  fragmentShader: `uniform float uLamps; uniform vec3 uSkyLow; varying float vA;
    void main(){ float d = length(gl_PointCoord - 0.5) * 2.; if (d > 1.) discard; gl_FragColor = vec4(mix(mix(vec3(1.), uSkyLow, 0.55) * 0.82, vec3(0.62, 0.74, 0.80), uLamps), vA * (1. - d * d)); 
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});

// Fontanna sprzed Pałacu Kultury (zdjęcie z 23.09.2026, docs/referencje-palac.md): cokół, cztery klęczące figury, żłobkowana czasza i trzon z mniejszą czaszą; szczyt ok. 5,4 m.
function bowlFountain(f) {
  const c = new Carver({ x: f.x, z: f.z, angle: 25 }), { sweep, limb } = sweeper(c), IRON = 0x343836, STONE = 0x9f9a8c, RING = 0xb0a996, Q = f.r, T = Math.PI * 2, B = BOWL_BASE, y0 = BOWL_TOP;
  c.lathe(0, 0, [[Q + 0.1, 0], [Q + 0.1, 0.1], [Q + 0.02, 0.14], [Q + 0.02, 0.3], [Q + 0.09, 0.35], [Q + 0.12, 0.42], [Q + 0.09, 0.49], [Q, 0.53], [Q - 0.36, 0.53], [Q - 0.43, 0.49], [Q - 0.43, 0.24]], 72, RING); // profilowana cembrowina
  c.box(-B * 0.92, B * 0.92, -B * 0.92, B * 0.92, 0.1, y0 - 0.32, STONE); c.box(-B * 0.8, B * 0.8, -B * 0.8, B * 0.8, y0 - 0.32, y0 - 0.12, STONE); c.box(-B * 0.64, B * 0.64, -B * 0.64, B * 0.64, y0 - 0.12, y0, IRON);
  c.lathe(0, 0, [[0.42, y0], [0.3, y0 + 0.2], [0.24, y0 + 0.7], [0.3, y0 + 1.1], [0.62, y0 + 1.25]], 16, IRON);
  sweep([[0.6, 2.2], [1.0, 2.36], [1.18, 2.62], [1.22, 2.8]].map(([r, y]) => [0, y, 0, r, r]), IRON, 96, 0.035, 24); // żłobkowany spód
  c.lathe(0, 0, [[1.2, 2.78], [1.55, 2.86], [1.86, 2.98], [1.92, 3.04], [1.9, 3.1], [1.82, 3.1], [1.4, 3.02], [0.5, 2.96]], 48, IRON);
  for (let i = 0; i < 64; i++) { const a = (i / 64) * T, b = a + 0.05; c.bar([Math.cos(a) * 1.8, 3.11, Math.sin(a) * 1.8], [Math.cos(b) * 1.94, 3.06, Math.sin(b) * 1.94], 0.05, IRON); }
  c.lathe(0, 0, [[0.4, 2.96], [0.24, 3.15], [0.2, 3.5], [0.26, 3.65], [0.15, 3.8], [0.14, 4.35], [0.22, 4.55], [0.4, 4.66], [0.42, 4.74], [0.32, 4.74], [0.12, 4.78], [0.1, 5], [0.22, 5.08], [0.22, 5.13], [0.09, 5.16], [0.1, 5.28], [0, 5.36]], 18, IRON);
  for (let i = 0; i < 4; i++) { // klęcząca postać z ogonem, podpiera czaszę uniesionymi ramionami
    const a = (i / 4) * T + T / 8, x = Math.cos(a), z = Math.sin(a), at = (r, y, s = 0) => [x * r - z * s, y, z * r + x * s];
    sweep([[0.72, y0, 0.12], [0.74, y0 + 0.12, 0.22], [0.66, y0 + 0.4, 0.17], [0.62, y0 + 0.62, 0.2], [0.6, y0 + 0.78, 0.15], [0.62, y0 + 0.86, 0.06], [0.63, y0 + 0.92, 0.1], [0.64, y0 + 1.04, 0.1], [0.63, y0 + 1.13, 0.02]].map(([r, y, q]) => { const [u, , v] = at(r, 0); return [u, y, v, q, q]; }), IRON, 14, 0.02, 5);
    for (const s of [-1, 1]) { limb(at(0.62, y0 + 0.74, s * 0.15), at(0.78, y0 + 0.98, s * 0.3), 0.06, 0.05, IRON); limb(at(0.78, y0 + 0.98, s * 0.3), at(0.95, y0 + 1.32, s * 0.2), 0.05, 0.045, IRON); }
    limb(at(0.74, y0 + 0.12), at(0.86, y0 + 0.1, 0.42), 0.15, 0.09, IRON); limb(at(0.86, y0 + 0.1, 0.42), at(0.98, y0 + 0.28, 0.66), 0.08, 0.03, IRON);
  }
  const g = c.mb.build().toNonIndexed(); g.deleteAttribute('aWall'); return g;
}

export function buildFountains(city) {
  const list = fountains(city); if (!list.length) return [];
  const stone = [], pools = [], P = [], V = [], T = [];
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const f of list) {
    const inner = f.ring.map(([x, z]) => { const d = Math.hypot(x - f.x, z - f.z) || 1, k = Math.max(0.3, (d - COPING) / d); return [f.x + (x - f.x) * k, f.z + (z - f.z) * k]; });
    const p = [], quad = (a, b, y0, y1, c = a, d = b) => p.push(a[0], y0, a[1], c[0], y1, c[1], b[0], y0, b[1], b[0], y0, b[1], c[0], y1, c[1], d[0], y1, d[1]);
    const n = f.ring.length;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = f.ring[i], b = f.ring[j]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-3) continue;
      quad(a, b, 0, RIM); quad(a, b, RIM, RIM, inner[i], inner[j]); quad(inner[j], inner[i], WATER - 0.1, RIM); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); stone.push(paint(g, 0.56, 0.54, 0.50));
    // dysza na środku i niski talerz przy większych basenach
    const big = f.r > 3.5 && !f.bowl; if (f.bowl) stone.push(bowlFountain(f));
    if (big) { const c = new THREE.CylinderGeometry(f.r * 0.16, f.r * 0.09, 0.5, 20).translate(f.x, WATER + 0.2, f.z).toNonIndexed(); c.deleteAttribute('uv'); stone.push(paint(c, 0.52, 0.50, 0.47)); }
    const flat = inner.flat(), idx = earcut(flat), w = []; for (let i = 0; i < idx.length; i += 3) for (const k of [idx[i], idx[i + 2], idx[i + 1]]) w.push(flat[k * 2], WATER, flat[k * 2 + 1]);
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(w, 3));
    // kolejność z earcut bywa różna: tafla ma patrzeć w górę
    if ((w[3] - w[0]) * (w[8] - w[2]) - (w[5] - w[2]) * (w[6] - w[0]) > 0) for (let i = 0; i < w.length; i += 9) for (let k = 0; k < 3; k++) { const q = wg.attributes.position.array, t = q[i + 3 + k]; q[i + 3 + k] = q[i + 6 + k]; q[i + 6 + k] = t; }
    wg.setAttribute('normal', new THREE.Float32BufferAttribute(w.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); wg.setAttribute('aPool', new THREE.Float32BufferAttribute(Array.from({ length: w.length }, (_, i) => [f.x, f.z, f.r][i % 3]), 3)); pools.push(wg);
    const jet = (x, y, z, vx, vy, vz, m, spread, low = WATER) => { const life = (vy + Math.sqrt(vy * vy + 2 * G * (y - low))) / G; for (let i = 0; i < m; i++) { P.push(x, y, z); V.push(vx + (rnd() - 0.5) * spread, vy * (0.93 + rnd() * 0.1), vz + (rnd() - 0.5) * spread); T.push(rnd(), life * (0.96 + rnd() * 0.05)); } };
    if (f.bowl) { // woda spływa z krawędzi czasz, w dużej czaszy bije wieniec małych strug, a figury plują łukiem do basenu
      const ring = (n, r, y, out, vy, m, spread, low) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.2, x = Math.cos(a), z = Math.sin(a); jet(f.x + x * r, y, f.z + z * r, x * out, vy, z * out, m, spread, low); } };
      ring(72, 1.93, 3.04, 0.12, 0.05, 26, 0.1); ring(12, 0.42, 4.7, 0.1, 0.05, 26, 0.1, 3.05); ring(10, 0.62, 3.1, 0, 4.1, 90, 0.18, 3.05); ring(4, 1, BOWL_TOP + 0.35, 1.9, 2.1, 120, 0.12);
      continue;
    }
    const up = Math.min(7.6, 3.2 + f.r * 0.45); jet(f.x, WATER + (big ? 0.5 : 0.1), f.z, 0, up, 0, big ? 1300 : 420, 0.75);
    const m = big ? Math.round(f.r * 2.2) + 4 : 0, R = f.r - 1.1; // wieniec strug od brzegu do środka
    for (let i = 0; i < m; i++) { const a = (i / m) * Math.PI * 2, vy = 4.1, life = (2 * vy) / G, v = (R * 0.62) / life; jet(f.x + Math.cos(a) * R, WATER + 0.05, f.z + Math.sin(a) * R, -Math.cos(a) * v, vy, -Math.sin(a) * v, 170, 0.16); }
  }
  const rim = new THREE.Mesh(mergeGeometries(stone), propMaterial); rim.castShadow = rim.receiveShadow = true;
  const pool = new THREE.Mesh(mergeGeometries(pools), water); pool.receiveShadow = true;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aV', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 2));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...[0, 3, 0]), 1e4);
  const drops = new THREE.Points(g, spray); drops.renderOrder = 7;
  const out = [rim, pool, drops]; out.forEach((o) => { o.name = 'fontanny'; o.matrixAutoUpdate = false; }); return out;
}
