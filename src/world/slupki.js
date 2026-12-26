// Czarne żeliwne słupki z żółtą kulą („syrenka”). Kształt i proporcje ze zdjęć na wolnej licencji: docs/referencje-slupki.md.
// Dwa poziomy: z bliska żłobiony trzon, tarcza, odpryski i brud liczone w shaderze, z daleka prosta bryła tym samym materiałem.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from './parts.js';

const BLACK = [0.030, 0.031, 0.034], YELLOW = [0.86, 0.44, 0.004], GRIT = [0.2, 0.19, 0.17];
const H = 0.98, BALL = 0.052; // wysokość całości i promień kuli
// Przekrój od ziemi w górę: [promień, wysokość]. Trzon jest między 0,215 a 0,675, tarcza między 0,725 a 0,835.
const NEAR = [[0.081, 0], [0.081, 0.165], [0.076, 0.178], [0.079, 0.19], [0.072, 0.203], [0.061, 0.215], [0.058, 0.675], [0.068, 0.685], [0.072, 0.698], [0.066, 0.713], [0.060, 0.722], [0.060, 0.838], [0.073, 0.85], [0.078, 0.862], [0.074, 0.876], [0.058, 0.887], [0.034, 0.897]];
const FAR = [[0.081, 0], [0.078, 0.185], [0.060, 0.21], [0.058, 0.68], [0.070, 0.70], [0.060, 0.725], [0.060, 0.84], [0.077, 0.862], [0.034, 0.897]];
const lathe = (p, n) => new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), n);
const model = (p, n, w, h, foot) => mergeGeometries([
  paint(lathe(p, n), ...BLACK), paint(new THREE.SphereGeometry(BALL, w, h).translate(0, H - BALL, 0), ...YELLOW),
  ...(foot ? [paint(lathe([[0.112, 0.002], [0.097, 0.009], [0.080, 0.012]], n), ...GRIT)] : []), // resztka zaprawy wokół stopy
]);
export const POST = { near: model(NEAR, 14, 14, 9, true), far: model(FAR, 7, 7, 5, false) };
export const postLod = () => ({ at: 26, near: POST.near, far: POST.far, gone: 200 });

export const postMaterial = new THREE.MeshPhongMaterial({ vertexColors: true, specular: '#ffffff', shininess: 46 });
postMaterial.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSp; varying vec3 vSt; varying float vSr;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vSp = position; vSr = 0.; mat3 sI = mat3(1.);
      #ifdef USE_INSTANCING
        vSr = fract(sin(dot(floor(instanceMatrix[3].xz * 50.), vec2(12.9898, 78.233))) * 43758.5453); sI = mat3(instanceMatrix);
      #endif
      vSt = normalMatrix * (sI * vec3(-position.z, 0., position.x));`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vSp; varying vec3 vSt; varying float vSr; float sGloss;
    float sHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float sNoise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(sHash(i), sHash(i + vec3(1, 0, 0)), f.x), mix(sHash(i + vec3(0, 1, 0)), sHash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(sHash(i + vec3(0, 0, 1)), sHash(i + vec3(1, 0, 1)), f.x), mix(sHash(i + vec3(0, 1, 1)), sHash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      float sNear = 1. - smoothstep(9., 24., vViewPosition.z), sBall = step(0.3, diffuseColor.r), sGrit = step(0.1, diffuseColor.b) * (1. - sBall);
      vec3 sQ = vSp + vSr * 37.; float sWorn = 0.2 + 0.8 * vSr, sDust = (1. - smoothstep(0.02, 0.2, vSp.y)) * (1. - sGrit);
      sGloss = 0.55 - 0.45 * sDust; float sBig = sNoise(sQ * 21.);
      if (sNear > 0.) {
        float n = mix(sBig, sNoise(sQ * 55.), 0.75 * sBall) * 0.6 + sNoise(sQ * mix(73., 160., sBall)) * 0.4 - 0.05 * sBall, chip = smoothstep(0.815 - 0.13 * sWorn, 0.84 - 0.13 * sWorn, n + 0.07 * sDust) * sNear * (1. - sGrit);
        vec3 rust = mix(vec3(0.10, 0.042, 0.018), vec3(0.16, 0.15, 0.14), sNoise(sQ * 40.));
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(rust, vec3(0.09, 0.06, 0.03), sBall), chip * mix(1., 0.8, sBall)); sGloss *= 1. - 0.85 * chip;
      }
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.125, 0.115, 0.1), (1. - sBall) * (1. - sGrit) * (0.42 * sDust + 0.05 * sBig));
      diffuseColor.rgb *= mix(1., 0.8 + 0.2 * sBig, sBall); sGloss *= 1. - sGrit;`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float a = atan(vSp.z, vSp.x), k = smoothstep(0.235, 0.255, vSp.y) * (1. - smoothstep(0.625, 0.65, vSp.y)) * sNear, s = sin(a * 14.);
        float t = s * k * 0.55; diffuseColor.rgb *= 1. - 0.45 * k * smoothstep(0.35, 1., -cos(a * 14.));
        vec2 q = vec2((abs(a) - 1.5708) * 0.06, vSp.y - 0.782); // tarcza z syrenką od strony jezdni i chodnika
        if (abs(q.x) < 0.045 && abs(q.y) < 0.055 && sNear > 0.) {
          float w = 0.027 * (1. - smoothstep(-0.005, -0.046, q.y) * 0.75), e = max(abs(q.x) - w, abs(q.y) - 0.044), rim = 1. - smoothstep(0.0015, 0.004, abs(e));
          vec2 b = q - vec2(0.004 * sin(q.y * 90.), 0.004); float body = 1. - smoothstep(0.006, 0.010, length(b * vec2(1., 0.32))), arm = 1. - smoothstep(0.0025, 0.005, abs(q.y - 0.014 - q.x * 0.5) + max(0., abs(q.x) - 0.016));
          float up = max(rim, max(body, arm)); t += dFdx(up) * sign(dFdx(a)) * 0.9 * sNear; diffuseColor.rgb *= 1. + (0.9 * up - 0.35 * step(e, 0.)) * sNear;
        }
        normal = normalize(normal + normalize(vSt + 1e-6) * t); }`)
    .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      { float f = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.), up = 0.5 + 0.5 * kwN.y; reflectedLight.indirectSpecular += irradiance * RECIPROCAL_PI * sGloss * (1. - 0.6 * sBall) * (0.035 + 0.55 * f + 0.12 * up * up * up) * (0.35 + 0.65 * up); } // niebo w lakierze`)
    .replace('#include <specularmap_fragment>', 'float specularStrength = sGloss * 0.32;');
};
postMaterial.customProgramCacheKey = () => 'slupki';

// Pochylenie po najechaniu: większość stoi prawie prosto, co czternasty jest wyraźnie krzywy. Z ziarna położenia, więc zawsze tak samo.
const hash = (x, z, k) => { const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
export function postLean(x, z) {
  const r = hash(x, z, 1), a = hash(x, z, 2) * Math.PI * 2, t = r < 0.07 ? 0.045 + 0.075 * hash(x, z, 3) : 0.011 * hash(x, z, 3);
  return [Math.cos(a) * t, Math.sin(a) * t];
}
