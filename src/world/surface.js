import * as THREE from 'three';
import { NOISE } from './noise.js';
import { worldUniforms } from './shared.js';
import { GRASS_TONE } from './grass.js';

// Faktury nawierzchni liczone z pozycji w świecie. Drobne wzory zanikają z odległością (fwidth), więc nie migoczą.
// Osie kostki i płyt idą zgodnie z siatką ulic wokół Pałacu (skręt ok. 19°).
const CITY = 'mat2(0.9455, 0.3256, -0.3256, 0.9455)';
const HELPERS = `
  // Prostokąty w układzie cegiełkowym: x ton elementu, y fuga (0…1). Oba zanikają z odległością.
  vec2 bond(vec2 q, vec2 size, float joint, float freq){ q /= size; q.x += 0.5 * mod(floor(q.y), 2.); vec2 c = floor(q), f = (0.5 - abs(fract(q) - 0.5)) * size;
    float w = max(gpw, 1e-4); return vec2(nHash(c) - 0.5, 1. - smoothstep(joint * 0.5, joint * 0.5 + w, min(f.x, f.y))) * fade(freq); }
  vec3 warm(float t){ return mix(vec3(0.94, 0.985, 1.05), vec3(1.07, 1.01, 0.93), clamp(t + 0.5, 0., 1.)); }`;
const PATTERN = {
  asphalt: `
    float big = nFbm(gp * 0.09), mid = nFbm(gp * 0.7);
    k *= 0.88 + 0.24 * big; k *= 0.94 + 0.12 * mid;
    k *= 1. + (nHash(floor(gp * 70.)) - 0.5) * 0.34 * fade(70.) + (nVal(gp * 22.) - 0.5) * 0.14 * fade(22.);
    vec2 pq = ${CITY} * gp; float cut = step(0.80, nHash(floor(pq / vec2(9., 5.)) + 3.)) * fade(0.4); k *= 1. - 0.09 * cut; // łaty po wykopach
    float crack = abs(nFbm(gp * 0.8 + 9.) - 0.5); k *= 1. - 0.30 * (1. - smoothstep(0.001, 0.006, crack)) * fade(9.) * smoothstep(0.50, 0.60, big);
    float oil = smoothstep(0.74, 0.86, nFbm(gp * 1.1 + 31.)); k *= 1. - 0.18 * oil; diffuseColor.rgb *= warm(big - 0.6);`,
  // Chodniki: duże płyty 60 × 90 cm z zaschniętymi gumami.
  slab: `
    vec2 q = ${CITY} * gp; vec2 b = bond(q, vec2(0.90, 0.60), 0.010, 1.8);
    k *= 1. + b.x * 0.17; diffuseColor.rgb *= warm(b.x * 0.9); k *= 1. - 0.42 * b.y;
    k *= 0.90 + 0.20 * nFbm(gp * 0.16); k *= 1. + (nHash(floor(gp * 90.)) - 0.5) * 0.13 * fade(90.);
    k *= 1. - 0.13 * smoothstep(0.60, 0.80, nFbm(gp * 0.8 + 5.)); { vec2 g = gp * 4., c = floor(g); k *= 1. - 0.24 * step(0.93, nHash(c)) * (1. - smoothstep(0.07, 0.11, length(fract(g) - 0.5))) * fade(16.); }`,
  // Place: prostokątna kostka granitowa 21 × 12 cm o mocno zróżnicowanych odcieniach.
  sett: `
    vec2 q = ${CITY} * gp; vec2 b = bond(q, vec2(0.21, 0.12), 0.010, 6.);
    k *= 1. + b.x * 0.42; diffuseColor.rgb *= warm(b.x * 1.3); k *= 1. - 0.45 * b.y;
    k *= 0.86 + 0.28 * nFbm(gp * 0.12); k *= 0.93 + 0.14 * nVal(gp * 1.7); k *= 1. + (nHash(floor(gp * 80.)) - 0.5) * 0.12 * fade(80.);`,
  // Tło miasta: przy Pałacu ciemne pola granitu w ramach z jasnej drobnej kostki, dalej zwykłe płyty.
  base: `
    vec2 q = ${CITY} * gp; float court = 1. - smoothstep(215., 235., distance(gp, vec2(40., 10.)));
    vec2 cell = vec2(3.2, 2.5), m = mod(q, cell); float w = max(gpw, 1e-4);
    float band = 1. - smoothstep(-w, w, min(m.x, m.y) - 0.42); band = mix(0.27, band, fade(0.55));
    vec2 slab = bond(m - 0.42, vec2(1.39, 1.04), 0.012, 1.6), set = bond(q, vec2(0.10, 0.10), 0.014, 9.), plain = bond(q, vec2(0.5, 0.5), 0.010, 2.2);
    vec3 a = vec3(0.70, 0.70, 0.705) * (1. + slab.x * 0.16) * (1. - 0.4 * slab.y), c = vec3(1.12, 1.09, 1.03) * (1. + set.x * 0.30) * (1. - 0.42 * set.y);
    vec3 d = vec3(1. + plain.x * 0.15) * warm(plain.x) * (1. - 0.34 * plain.y);
    diffuseColor.rgb *= mix(d, mix(a, c, band), court);
    k *= 0.89 + 0.22 * nFbm(gp * 0.13); k *= 1. + (nHash(floor(gp * 80.)) - 0.5) * 0.11 * fade(80.); k *= 1. - 0.14 * smoothstep(0.60, 0.80, nFbm(gp * 0.8 + 5.));`,
  grass: `
    if (diffuseColor.g > diffuseColor.r * 1.15) {
      float wild = grassWild(gp); diffuseColor.rgb *= grassTone(gp, wild);
      vec2 q = ${CITY} * gp; k *= 1. + 0.05 * smoothstep(-0.3, 0.3, sin(q.x * 3.6)) * (1. - wild) * fade(0.9); // pasy koszenia
      float blade = nVal(gp * vec2(46., 37.)), fine = nVal(gp * 11.); k *= 1. + (fine - 0.5) * 0.42 * fade(11.); k *= 1. + (blade - 0.5) * 0.85 * fade(42.);
      vec2 c = floor(gp * 3.3), f = fract(gp * 3.3) - 0.5 - (vec2(nHash(c + 5.), nHash(c + 9.)) - 0.5) * 0.7; float dot_ = 1. - smoothstep(0.05, 0.09, length(f)); // stokrotki i mlecze
      float bloom = step(0.80, nHash(c)) * smoothstep(0.50, 0.66, nFbm(gp * 0.12 + 50.)) * dot_ * fade(14.);
      diffuseColor.rgb = mix(diffuseColor.rgb, nHash(c + 2.) > 0.3 ? vec3(0.80, 0.80, 0.74) : vec3(0.78, 0.60, 0.06), bloom);
    } else { k *= 0.88 + 0.24 * nFbm(gp * 0.6); k *= 1. + (nHash(floor(gp * 60.)) - 0.5) * 0.2 * fade(60.); }`,
  soil: `float leafy = 1. - fade(2.2); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.115, 0.150, 0.055), leafy * 0.85); // z daleka widać rośliny, nie ziemię
    k *= 0.75 + 0.5 * nFbm(gp * 1.3); k *= 1. + (nVal(gp * 24.) - 0.5) * 0.9 * fade(24.);`,
  stone: `k *= 0.90 + 0.2 * nFbm(gp * 0.5); k *= 1. + (nHash(floor(gp * 40.)) - 0.5) * 0.14 * fade(40.);`,
  // Ściek przy krawężniku z dwóch rzędów kostki i ciemna spoina.
  gutter: `vec2 b = bond(gp, vec2(0.14, 0.14), 0.016, 7.); k *= (1. + b.x * 0.35) * (1. - 0.4 * b.y) * (0.88 + 0.24 * nFbm(gp * 0.7));`,
  paint: `k *= 1. - 0.30 * smoothstep(0.48, 0.72, nFbm(gp * 2.2)) - 0.10 * nVal(gp * 14.) * fade(14.); k *= 1. - 0.35 * step(0.80, nVal(gp * 30.)) * fade(30.);`,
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
        float gpw; float fade(float freq){ return 1. - smoothstep(0.25, 0.9, gpw * freq); } ${kind === 'grass' ? GRASS_TONE : ''} ${HELPERS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { gpw = max(length(dFdx(gp)), length(dFdy(gp))); float k = 1.; ${PATTERN[kind]} diffuseColor.rgb *= k; }`);
  };
  return m;
}
