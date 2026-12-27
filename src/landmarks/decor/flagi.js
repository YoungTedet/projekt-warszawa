// Flagi na masztach z landmarks/maszty.js. Płótno rusza vertex shader: podmuch je rozwija, a w ciszy zwisa; fale biegną od masztu do wolnego brzegu.
// Normalną liczymy z sąsiednich punktów tej samej funkcji, więc fałdy mają prawdziwe światło, a cień na chodniku rusza się razem z flagą.
import * as THREE from 'three';
import { Carver } from './rzezbiarz.js';
import { MASZTY } from '../maszty.js';
import { NOISE } from '../../world/noise.js';
import { CLOTH_GLSL, clothThrough } from '../../world/tkaniny.js';

const FLY = 1.92, HOIST = 1.2, WHITE = 0xdfe2e2, STEEL = 0x9aa0a3, WIND = 0.55; // rozmiar flagi w metrach, kierunek wiatru w radianach (od wschodu ku południowi), jak liście w sciolka.js

const MOVE = `attribute vec4 iF; uniform float uTime; varying vec2 vQ; varying float vPh; flat varying int vK;
  vec3 plachta(vec2 q, float ph){
    float s = q.x, t = q.y, T = uTime, g = 0.30 + 0.70 * smoothstep(-0.55, 0.85, sin(T * 0.43 + ph * 0.35) * sin(T * 0.19 + ph * 0.21 + 2.) + 0.35 * sin(T * 0.83 + ph));
    float sag = (1. - g) * 1.25, a = sag * s, x = ${FLY.toFixed(2)} * s * (1. - a * a / 6.), y = -${FLY.toFixed(2)} * s * a * 0.5; // im słabszy wiatr, tym niżej opada wolny brzeg
    float free = smoothstep(0., 0.30, s) * (0.45 + 0.55 * s), A = 0.055 + 0.075 * g, u = s * 8.2 - t * 1.1;
    float z = A * free * (sin(u - T * 5.6 + ph) + 0.42 * sin(u * 1.9 - T * 9.1 + ph * 1.7 + t * 1.6) + 0.16 * sin(u * 4.1 - T * 15.7 + t * 3.));
    x -= 0.05 * free * (1. + cos(2. * (u - T * 5.6 + ph))) + 0.10 * a * a * (0.5 - t); y += 0.020 * free * sin(u * 0.7 - T * 4.3 + ph) + 0.05 * (0.5 - t) * a * free;
    return vec3(x, y + (t - 0.5) * ${HOIST.toFixed(2)}, z); }`;
const PLACE = 'vec2 fq = uv; float fp = iF.z; vec3 fA = plachta(fq, fp); vQ = uv; vPh = fp; vK = int(iF.w + 0.5); float sw = 0.16 * sin(uTime * 0.37 + fp) + 0.08 * sin(uTime * 1.13 + fp * 2.); vec2 fd = normalize(iF.xy + sw * vec2(-iF.y, iF.x)); mat3 fM = mat3(vec3(fd.x, 0., fd.y), vec3(0., 1., 0.), vec3(-fd.y, 0., fd.x));';
// Barwy w skali liniowej. Gwiazdy UE: dwanaście na okręgu o promieniu ⅓ wysokości, każda w kole o promieniu 1/18.
const COLOR = `{ vec2 m = vec2(vQ.x * ${FLY.toFixed(2)}, vQ.y * ${HOIST.toFixed(2)}); float px = max(length(dFdx(m)), length(dFdy(m))), e = max(px, 0.002); vec3 c, W = vec3(0.80, 0.80, 0.78), R = vec3(0.62, 0.014, 0.040); float low = smoothstep(0.5 * ${HOIST.toFixed(2)} + e, 0.5 * ${HOIST.toFixed(2)} - e, m.y);
    if (vK == 0) c = mix(W, R, low); else if (vK == 2) c = mix(vec3(0.86, 0.56, 0.012), R, low);
    else if (vK == 1) { vec2 o = m - vec2(${(FLY / 2).toFixed(2)}, ${(HOIST / 2).toFixed(2)}); float k = floor(atan(o.x, o.y) / 0.5235988 + 0.5) * 0.5235988; vec2 p = o - ${(HOIST / 3).toFixed(3)} * vec2(sin(k), cos(k)); float b = abs(mod(atan(p.x, p.y) + 0.6283185, 1.2566371) - 0.6283185), r = ${(HOIST / 18).toFixed(4)}, d = length(p) * (cos(b) * 0.309017 + sin(b) * 0.951057) / (r * 0.309017) - 1.; c = mix(vec3(0.86, 0.60, 0.01), vec3(0.004, 0.030, 0.30), smoothstep(-e / r * 0.8, e / r * 0.8, d)); }
    else { vec3 a = vK == 3 ? vec3(0.010, 0.028, 0.100) : vK == 4 ? vec3(0.170, 0.012, 0.022) : vK == 5 ? vec3(0.040, 0.046, 0.052) : vec3(0.012, 0.110, 0.060), b = vK == 4 ? vec3(0.60, 0.42, 0.16) : W; vec2 o = m - vec2(${(FLY / 2).toFixed(2)}, ${(HOIST / 2).toFixed(2)}); // znak firmy: romb w pierścieniu albo trzy pasy
      float d = vK == 5 ? max(abs(o.x) - 0.42, abs(abs(o.y) - 0.13) - 0.045) : min(abs(length(o) - 0.33) - 0.028, abs(o.x) + abs(o.y) - 0.19); c = mix(b, a, smoothstep(-e, e, d)); }
    float seam = min(min(vQ.x * ${FLY.toFixed(2)}, (1. - vQ.x) * ${FLY.toFixed(2)}), min(vQ.y, 1. - vQ.y) * ${HOIST.toFixed(2)}); c *= 1. - 0.18 * (1. - smoothstep(0.02, 0.028 + e, seam)) * (1. - smoothstep(0.004, 0.03, px)); c = mix(c, W * 0.95, smoothstep(0.045 + e, 0.045 - e, vQ.x * ${FLY.toFixed(2)})); // biała taśma przy maszcie
    diffuseColor.rgb = c * plotno(m, fract(vPh * 0.37), px) * (0.95 - 0.10 * vQ.x); }`;

function materials(worldUniforms) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), d = new THREE.MeshDepthMaterial({ depthPacking: THREE.BasicDepthPacking, side: THREE.DoubleSide }); m.customProgramCacheKey = () => 'flaga'; d.customProgramCacheKey = () => 'flaga-cien';
  const vert = (sh) => { sh.uniforms.uTime = worldUniforms.uTime; sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${MOVE}`); };
  m.onBeforeCompile = (sh) => {
    vert(sh); sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', `${PLACE} vec3 fx = plachta(fq + vec2(0.01, 0.), fp) - fA, fy = plachta(fq + vec2(0., 0.01), fp) - fA, objectNormal = fM * normalize(cross(fx, fy));`).replace('#include <begin_vertex>', 'vec3 transformed = fM * fA;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vQ; varying float vPh; flat varying int vK; ${NOISE} ${CLOTH_GLSL}`).replace('#include <color_fragment>', COLOR).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${clothThrough('true')}`);
  };
  d.onBeforeCompile = (sh) => { vert(sh); sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `${PLACE} vec3 transformed = fM * fA;`); };
  return [m, d];
}

// Maszt: zwężana rura na kołnierzu, linka na dwóch knagach i kula na szczycie.
function pole(C, x, z, h, [dx, dz]) {
  const r0 = 0.062, r1 = 0.034, k = (y) => r0 + (r1 - r0) * (y / h);
  C.as = 'lakier'; C.lathe(x, z, [[0.17, 0], [0.17, 0.025], [0.105, 0.04], [0.09, 0.10], [r0, 0.12], [k(h / 2), h / 2], [r1, h - 0.06], [r1 + 0.012, h - 0.05], [r1 + 0.012, h], [0.012, h + 0.01], [0.012, h + 0.05]], 14, WHITE);
  C.as = 'stal'; C.lathe(x, z, Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * Math.PI; return [Math.max(0.001, Math.sin(a) * 0.055), h + 0.10 - Math.cos(a) * 0.055]; }), 12, 0xc7a24a);
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2; C.lathe(x + Math.cos(a) * 0.135, z + Math.sin(a) * 0.135, [[0.014, 0.02], [0.014, 0.045], [0.001, 0.046]], 6, STEEL); }
  const at = (y, e) => [x - dx * (k(y) + e), y, z - dz * (k(y) + e)]; C.bar(at(1.18, 0.03), at(1.36, 0.03), 0.014, STEEL); C.bar(at(1.27, 0), at(1.27, 0.03), 0.018, STEEL); // knaga
  C.bar(at(1.3, 0.022), at(h - 0.08, 0.022), 0.007, 0xd8d6cc); C.bar(at(1.22, 0.034), at(h - 0.08, 0.034), 0.007, 0xd8d6cc);
}

export function flagi({ propMaterial, worldUniforms }) {
  const [m, d] = materials(worldUniforms), sheet = new THREE.PlaneGeometry(1, 1, 26, 8), out = [];
  MASZTY.forEach((row, n) => {
    const { h, at } = row, C = new Carver({ as: 'lakier' }), g = sheet.clone(), F = new Float32Array(at.length * 4), last = at[at.length - 1]; let wx = Math.cos(WIND), wz = Math.sin(WIND);
    if (row.dir) { let a = last[0] - at[0][0], b = last[1] - at[0][1]; const l = Math.hypot(a, b) * (a * wx + b * wz < 0 ? -1 : 1); wx = a / l; wz = b / l; } // przy samej ścianie wiatr idzie wzdłuż niej
    const f = new THREE.InstancedMesh(g, m, at.length), M = new THREE.Matrix4(), box = new THREE.Box3();
    at.forEach(([x, z, k], i) => { pole(C, x, z, h, [wx, wz]); const y = h - 0.14 - HOIST / 2, r = 0.05; f.setMatrixAt(i, M.makeTranslation(x + wx * r, y, z + wz * r)); F.set([wx, wz, (n * 2.7 + i * 0.9) % 6.28, k], i * 4); box.expandByPoint(new THREE.Vector3(x, 0, z)); box.expandByPoint(new THREE.Vector3(x, h, z)); });
    g.setAttribute('iF', new THREE.InstancedBufferAttribute(F, 4)); f.instanceMatrix.setUsage(THREE.DynamicDrawUsage); // ruchome: ich cień nie trafia do zapamiętanej mapy
    const ball = box.getBoundingSphere(new THREE.Sphere()); ball.radius += FLY; f.boundingSphere = g.boundingSphere = ball; f.customDepthMaterial = d; f.castShadow = f.receiveShadow = true; f.name = 'flagi'; f.userData.lod = { at: 900, near: g, far: null };
    const p = C.mesh(propMaterial); p.name = 'maszty flagowe'; p.userData.lod = { at: 620, near: p.geometry, far: null }; p.boundingSphere = p.geometry.boundingSphere; out.push(p, f);
  });
  return out;
}
