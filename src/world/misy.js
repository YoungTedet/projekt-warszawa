import * as THREE from 'three';
import { NOISE } from './noise.js';

// Misy przy drzewach rosnących w bruku: kwadrat ziemi w stalowej ramie, a w części miejsc żeliwna krata. Leżą na y = 0 jak inne nawierzchnie (bez zapisu głębi, materiał nieprzezroczysty, bo inaczej three zignoruje kolejność warstw), nad chodnikiem, a pod jezdnią.
export const PIT = 0.7; // połowa boku w metrach
export function pitMesh(most) {
  const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), m = new THREE.MeshLambertMaterial({ depthWrite: false });
  m.customProgramCacheKey = () => 'misy-1';
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 mP; varying vec3 mW;').replace('#include <project_vertex>', '#include <project_vertex>\nmW = (instanceMatrix * vec4(transformed, 1.)).xyz; mP = vec3(position.xz, length(instanceMatrix[0].xyz)); { vec2 o = floor(instanceMatrix[3].xz / 46.); mP.z *= fract(sin(dot(o, vec2(12.9898, 78.233))) * 43758.5453) < 0.4 ? -1. : 1.; }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 mP; varying vec3 mW; ${NOISE}`)
      .replace('#include <color_fragment>', `
        float half_ = abs(mP.z), px = length(fwidth(mW.xz)), fine = 1. - smoothstep(0.012, 0.05, px); vec2 p = mP.xy * half_, q = mW.xz; float e = half_ - max(abs(p.x), abs(p.y)), r = length(p);
        vec3 soil = mix(vec3(0.070, 0.061, 0.049), vec3(0.200, 0.172, 0.130), smoothstep(0.30, 0.72, nVal(q * 4.1 + 9.) * 0.65 + 0.35 * nVal(q * 13.))); soil *= 1. + fine * ((nVal(q * 90.) - 0.5) * 0.6 + (nVal(q * 31.) - 0.5) * 0.5);
        soil = mix(soil, vec3(0.085, 0.120, 0.045), 0.55 * smoothstep(0.56, 0.74, nVal(q * 3.3 + 40.)) * smoothstep(0.05, 0.25, e)); // trochę mchu i chwastów
        vec3 iron = vec3(0.060, 0.055, 0.050) * (0.8 + 0.5 * nVal(q * 22.)); iron = mix(iron, vec3(0.16, 0.075, 0.035), 0.45 * smoothstep(0.55, 0.8, nVal(q * 6.)));
        if (mP.z < 0.) { // krata: cztery płyty ze szczelinami i otwór przy pniu
          vec2 a = abs(p); float bar = a.x > a.y ? a.y : a.x, gap = smoothstep(0.42, 0.42 + max(0.12, px * 30.), abs(fract(bar / 0.042) - 0.5) * 2.), open = mix(0.55, gap, fine) * step(0.05, e) * step(0.045, abs(a.x - a.y) * 0.7071 + 0.02);
          soil = mix(iron, soil * 0.45, open * step(0.36, r) + step(r, 0.33)); }
        diffuseColor.rgb = mix(soil * smoothstep(0.02, 0.09, e), iron * 1.6, 1. - smoothstep(0.045, 0.045 + max(px, 0.002), e)) * mix(0.55, 1., smoothstep(0.18, 0.55, r)); // przy pniu ciemniej`);
  };
  const o = new THREE.InstancedMesh(g, m, most); o.count = 0; o.frustumCulled = false; o.receiveShadow = true; o.renderOrder = -45.4; o.name = 'misy drzew'; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return o;
}
