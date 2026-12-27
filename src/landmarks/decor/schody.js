// Zejścia pod ziemię bez dachu. Balustrady mają wszystkie; cztery przy muzeum są prawdziwe (stopnie rysuje underground/metro-build.js),
// a w pozostałych głębię udaje kwadrat na poziomie gruntu, w którym shader śledzi promień po stopniach, ścianach i wlocie do przejścia.
import * as THREE from 'three';
import { Carver } from './rzezbiarz.js';
import { WELLS, FAKE, wellAt } from '../schody.js';
import { worldUniforms } from '../../world/shared.js';

const material = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false });
material.onBeforeCompile = (sh) => {
  sh.uniforms.uLamps = worldUniforms.uLamps;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aWell; attribute vec3 aAt; varying vec4 vWell; varying vec3 vAt; varying vec3 vRay;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWell = aWell; vAt = aAt; vRay = position - cameraPosition;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
    uniform float uLamps; varying vec4 vWell; varying vec3 vAt; varying vec3 vRay; vec3 wellEmit = vec3(0.);
    float wellLine(float x, float at, float w, float px){ return 1. - smoothstep(w, w + px, abs(x - at)); } // kreska o połowie szerokości w, wygładzona o piksel
    // Przejście pod ulicą za otworem: posadzka, ściany z pasem lamp i podświetlonymi gablotami, koniec w głębi. q liczone od progu, y od posadzki.
    vec3 wellTunnel(vec3 q, vec3 d, float w, float fade){
      const float DEEP = 17.; float t = q.y / -d.y, u; int hit = 0;
      u = ((d.z > 0. ? w : -w) * 0.5 - q.z) / (abs(d.z) < 1e-5 ? 1e-5 : d.z); if (u > 0. && u < t) { t = u; hit = 1; }
      u = (DEEP - q.x) / max(d.x, 1e-5); if (u < t) { t = u; hit = 2; }
      vec3 p = q + d * t; float lamp = 0.5 + 0.5 * cos(p.x * 2.094), deep = exp(-p.x * 0.035); // lampy co 3 m
      if (hit == 0) { // lastryko z odbiciem lamp i ciemniejszym cokołem przy ścianach
        vec2 g = abs(fract(vec2(p.x, p.z) / 0.6) - 0.5); float joint = smoothstep(0.485, 0.497, max(g.x, g.y)) * fade, mid = exp(-p.z * p.z * 1.1);
        wellEmit = vec3(1., 0.90, 0.74) * (0.055 + 0.085 * lamp + 0.13 * lamp * lamp * mid) * deep * (1. - 0.35 * joint) * smoothstep(0., 0.30, w * 0.5 - abs(p.z)); return vec3(0.05, 0.048, 0.044) * exp(-p.x * 0.8);
      }
      if (hit == 1) {
        float strip = smoothstep(2.22, 2.25, p.y) * step(0.12, fract(p.x / 1.5 + 0.06)), box = step(1.0, mod(p.x + 0.6, 4.)) * step(mod(p.x + 0.6, 4.), 2.9) * step(0.75, p.y) * step(p.y, 1.95), tile = step(0.03, fract(p.x / 0.6)) * step(0.03, fract(p.y / 0.3));
        wellEmit = vec3(0.95, 0.86, 0.68) * (0.07 + 0.10 * smoothstep(0., 2.2, p.y)) * mix(1., 0.80 + 0.20 * tile, fade) * deep;
        wellEmit = mix(wellEmit, mix(vec3(0.20, 0.34, 0.42), vec3(0.46, 0.33, 0.20), step(4., mod(p.x + 0.6, 8.))) * (0.75 + 0.35 * sin(p.y * 9. + p.x * 3.)) * deep, box); wellEmit = mix(wellEmit, vec3(1.5, 1.38, 1.15) * deep, strip); return vec3(0.04);
      }
      wellEmit = vec3(0.9, 0.80, 0.62) * (0.05 + 0.05 * p.y); return vec3(0.03);
    }
    vec3 stairs(vec2 q, vec3 d, float L, float w, float n){
      float run = (L - 0.35) / n, rise = 0.155, best = 1e6, H = n * rise, step0 = 0.; int kind = 0; d.y = min(d.y, -1e-3);
      float t = -H / d.y; best = t;
      t = ((d.z > 0. ? w : -w) * 0.5 - q.y) / (abs(d.z) < 1e-5 ? 1e-5 : d.z); if (t > 0. && t < best) { best = t; kind = 1; }
      if (d.x > 0.) { t = (L - q.x) / d.x; if (t < best) { best = t; kind = 2; } }
      for (int i = 0; i < 25; i++) { float f = float(i); if (f >= n) break;
        t = -(f + 1.) * rise / d.y; float u = q.x + d.x * t; if (t < best && u >= f * run && u <= (f + 1.) * run) { best = t; kind = 3; step0 = f; }
        if (d.x < 0.) { t = (f * run - q.x) / d.x; float y = d.y * t; if (t > 0. && t < best && y < -f * rise && y > -(f + 1.) * rise) { best = t; kind = 4; step0 = f; } } }
      vec3 p = vec3(q.x, 0., q.y) + d * best; float dep = -p.y, far = length(d) * (1. + best), k = 1. - smoothstep(16., 60., far), shade = 0.16 + 0.84 * exp(-dep * 0.55), px = far * 0.0016;
      vec3 stone = vec3(0.34, 0.33, 0.31), warm = vec3(1., 0.84, 0.60); float side = smoothstep(0., 0.45, w * 0.5 - abs(p.z)), low = smoothstep(H - 2.2, H, dep); // u dołu dochodzi światło z przejścia
      if (kind == 2) {
        float up = H - dep; if (up < 2.5) return wellTunnel(vec3(0., up, p.z), d, w, k);
        float sign = step(abs(p.z), 0.95) * step(abs(up - 2.82), 0.17), edge = wellLine(up, 2.53, 0.035, px); // nadproże: jasna krawędź i niebieska tablica
        wellEmit = sign * mix(vec3(0.02, 0.06, 0.20), vec3(0.75), step(abs(up - 2.82), 0.035) * step(abs(p.z), 0.7)) * 0.7; return mix(stone * (0.55 + 0.35 * step(0.02, fract(p.z / 0.9))), vec3(0.62), edge) * shade * (1. - sign);
      }
      if (kind == 1) { // okładzina z płyt, cień wzdłuż stopni i poręcz
        float over = p.x / run * rise + rise - dep, band = mix(1., step(0.02, fract(p.x / 0.9)) * step(0.03, fract((dep + 0.2) / 0.6)) * 0.22 + 0.78, k), rail = wellLine(over, 0.92, 0.024, px), under = wellLine(over, 0.80, 0.05, 0.08);
        wellEmit = warm * 0.05 * low; return mix(stone * 1.05 * band * mix(0.45, 1., smoothstep(0., 0.5, over)) * (1. - 0.35 * under), vec3(0.62, 0.63, 0.64), rail) * shade;
      }
      if (kind == 0) { wellEmit = warm * 0.06 * low; return stone * shade * side; }
      float fr = fract(p.x / run), at = fr * run, wear = 0.94 + 0.12 * fract(sin(step0 * 12.9898) * 43758.5); bool warn = step0 < 0.5 || step0 > n - 1.5; // pierwszy i ostatni stopień oznakowane na żółto
      wellEmit = warm * 0.045 * low * (kind == 4 ? 0.4 : 1.);
      if (kind == 4) { float up = (step0 + 1.) * rise - dep; return stone * (0.20 + 0.16 * up / rise) * shade * mix(0.6, 1., side); } // podstopnica w cieniu noska
      vec3 c = stone * 1.30 * wear * mix(0.40, 1., smoothstep(0., 0.62, fr)); // przy podstopnicy cień
      float nose = smoothstep(run - 0.085 - px, run - 0.085, at); c = mix(c, warn ? vec3(0.62, 0.42, 0.03) : vec3(0.075, 0.073, 0.07), nose * step(at, run - 0.018 + px)); c = mix(c, stone * 1.75, smoothstep(run - 0.018 - px, run - 0.018, at) * (warn ? 0. : 0.8));
      return c * shade * mix(0.62, 1., side);
    }`).replace('#include <color_fragment>', 'diffuseColor.rgb = stairs(vAt.xy, vec3(dot(vRay.xz, vWell.xy), vRay.y, dot(vRay.xz, vec2(-vWell.y, vWell.x))), vWell.z, vWell.w, vAt.z);')
    .replace('#include <opaque_fragment>', 'outgoingLight += wellEmit * mix(1., 0.62, uLamps);\n#include <opaque_fragment>');
};

export default function schody({ propMaterial }) {
  const p = [], well = [], at = [], C = new Carver(), K = new Carver(), STEEL = 0x9da1a3, fake = FAKE();
  for (const s of WELLS) {
    const q = [[0, -1], [s.L, -1], [s.L, 1], [0, 1]].map(([u, k]) => [u, (k * s.w) / 2]);
    if (fake.includes(s)) for (const i of [0, 2, 1, 0, 3, 2]) { const [u, v] = q[i], [x, z] = wellAt(s, u, v); p.push(x, 0, z); well.push(s.ux, s.uz, s.L, s.w); at.push(u, v, s.n); }
    { // granitowy murek wokół otworu, na nim stoją słupki; bez niego balustrada wisiałaby w powietrzu
      const M = new Carver({ x: s.a[0], z: s.a[1], angle: (Math.atan2(s.uz, s.ux) * 180) / Math.PI }), i = s.w / 2 - 0.05, o = i + 0.32, e = s.L + 0.3; M.mb = K.mb;
      for (const k of [-1, 1]) for (const [y0, y1, m, c] of [[0, 0.44, 0, 0x8f8b85], [0.44, 0.5, 0.025, 0xa39f98]]) M.box(-0.05 - m, e + m, Math.min(k * (i - m), k * (o + m)), Math.max(k * (i - m), k * (o + m)), y0, y1, c);
      for (const [y0, y1, m, c] of [[0, 0.44, 0, 0x8f8b85], [0.44, 0.5, 0.025, 0xa39f98]]) M.box(s.L - m, e + m, -i, i, y0, y1, c);
    }
    const bar = (a, b, w) => { const f = ([u, y, v]) => { const [x, z] = wellAt(s, u, v); return [x, y, z]; }; C.bar(f(a), f(b), w, STEEL); }, h = s.w / 2 + 0.12; // balustrada na murkach
    for (const y of [0.8, 1.08]) { for (const v of [-h, h]) bar([0.1, y, v], [s.L + 0.1, y, v], 0.045); bar([s.L + 0.1, y, -h], [s.L + 0.1, y, h], 0.045); }
    for (const v of [-h, h]) for (let i = 0; i <= 5; i++) { const u = 0.1 + (s.L * i) / 5; bar([u, 0.45, v], [u, 1.08, v], 0.04); } for (const v of [-h / 3, h / 3]) bar([s.L + 0.1, 0.45, v], [s.L + 0.1, 1.08, v], 0.04);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('aWell', new THREE.Float32BufferAttribute(well, 4)); g.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 3)); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, material); m.name = 'schody w ziemi'; m.renderOrder = -33; m.receiveShadow = true;
  const r = C.mesh(propMaterial); r.name = 'balustrady schodów'; r.userData.lod = { at: 260, near: r.geometry, far: null };
  const w = K.mesh(propMaterial); w.name = 'murki schodów'; w.userData.lod = { at: 260, near: w.geometry, far: null };
  return fake.length ? [m, r, w] : [r, w];
}
