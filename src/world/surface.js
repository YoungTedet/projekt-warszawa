import * as THREE from 'three';
import { NOISE } from './noise.js';
import { worldUniforms } from './shared.js';

// Faktury nawierzchni liczone z pozycji w świecie. Drobne wzory zanikają z odległością (fwidth), więc nie migoczą.
const PATTERN = {
  asphalt: `
    float big = nFbm(gp * 0.09), mid = nFbm(gp * 0.7);
    k *= 0.86 + 0.28 * big; k *= 0.93 + 0.14 * mid;
    k *= 1. + (nHash(floor(gp * 45.)) - 0.5) * 0.30 * fade(45.);
    float patchy = smoothstep(0.62, 0.64, nVal(gp * 0.13 + 40.)); k *= 1. - 0.10 * patchy;
    float crack = abs(nFbm(gp * 0.8 + 9.) - 0.5); k *= 1. - 0.16 * (1. - smoothstep(0.001, 0.006, crack)) * fade(9.) * smoothstep(0.52, 0.62, big);`,
  slab: `
    vec2 q = mat2(0.9455, -0.3256, 0.3256, 0.9455) * gp * 2.; vec2 c = floor(q), f = abs(fract(q) - 0.5);
    float w = max(fwidth(q.x), fwidth(q.y)); float line = smoothstep(0.47 - w, 0.485, max(f.x, f.y));
    k *= 1. + (nHash(c) - 0.5) * 0.13 * fade(2.); k *= 1. - 0.24 * line * fade(2.);
    k *= 0.90 + 0.20 * nFbm(gp * 0.16); k *= 1. + (nHash(floor(gp * 60.)) - 0.5) * 0.10 * fade(60.);
    k *= 1. - 0.16 * smoothstep(0.62, 0.80, nFbm(gp * 0.8 + 5.));`,
  grass: `
    float big = nFbm(gp * 0.06), mid = nFbm(gp * 0.55), fine = nVal(gp * 9.), blade = nVal(gp * vec2(38., 31.));
    k *= 0.74 + 0.52 * mid; k *= 1. + (fine - 0.5) * 0.45 * fade(9.); k *= 1. + (blade - 0.5) * 0.75 * fade(35.);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.28, 1.08, 0.72), smoothstep(0.45, 0.75, big) * 0.7);`,
  stone: `k *= 0.90 + 0.2 * nFbm(gp * 0.5); k *= 1. + (nHash(floor(gp * 40.)) - 0.5) * 0.14 * fade(40.);`,
  paint: `k *= 1. - 0.38 * smoothstep(0.48, 0.72, nFbm(gp * 2.2)) - 0.10 * nVal(gp * 14.) * fade(14.);`,
  water: `diffuseColor.rgb = mix(diffuseColor.rgb, uSkyTop, 0.35 + 0.25 * nFbm(gp * vec2(1.3, 2.1))); k *= 0.92 + 0.16 * nVal(gp * 3.);`,
};

export function surfaceMaterial(kind, params = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, depthWrite: false, ...params });
  m.customProgramCacheKey = () => `surface-${kind}`;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSkyTop = worldUniforms.uSkyTop;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 gp;').replace('#include <begin_vertex>', '#include <begin_vertex>\ngp = position.xz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec2 gp; uniform vec3 uSkyTop; ${NOISE}
        float gpw; float fade(float freq){ return 1. - smoothstep(0.25, 0.9, gpw * freq); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { gpw = max(length(dFdx(gp)), length(dFdy(gp))); float k = 1.; ${PATTERN[kind]} diffuseColor.rgb *= k; }`);
  };
  return m;
}
