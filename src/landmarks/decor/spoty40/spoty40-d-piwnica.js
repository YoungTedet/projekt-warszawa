// Otwarta klapa do piwnicy baru: kwadrat na poziomie chodnika, w którym shader śledzi promień po ceglanych ścianach, zjeżdżalni do kegów i kegach na dole (sposób z spoty40-a-dol.js).
// W środku pali się żarówka, więc nocą dziura świeci od dołu. Nic nie leży poniżej ziemi.
import * as THREE from 'three';

export const PIWNICA_GLSL = `
  float piH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float piN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(piH(i), piH(i + vec2(1., 0.)), f.x), mix(piH(i + vec2(0., 1.)), piH(i + vec2(1., 1.)), f.x), f.y); }
  vec3 piwnica(vec2 q, vec3 d, vec3 D, out float cieplo){
    d.y = min(d.y, -1e-3); float H = D.z, best = H / -d.y, t; int co = 0; vec3 o = vec3(q.x, 0., q.y), N = vec3(0., 1., 0.);
    t = ((d.x > 0. ? D.x : -D.x) - q.x) / (abs(d.x) < 1e-5 ? 1e-5 : d.x); if (t > 0. && t < best) { best = t; co = 1; N = vec3(-sign(d.x), 0., 0.); }
    t = ((d.z > 0. ? D.y : -D.y) - q.y) / (abs(d.z) < 1e-5 ? 1e-5 : d.z); if (t > 0. && t < best) { best = t; co = 2; N = vec3(0., 0., -sign(d.z)); }
    vec3 M = normalize(vec3(H, 1.7 * D.x, 0.)); float mk = 0.; t = -dot(o + vec3(D.x, 0., 0.), M) / min(dot(d, M), -1e-4); vec3 p = o + d * t; float a = abs(p.z), l = -p.y;
    if (t > 0. && t < best && ((a > 0.15 && a < 0.22) || (a < 0.16 && fract(l / 0.42) < 0.12))) { best = t; co = 3; N = M; mk = l; }
    for (int i = 0; i < 2; i++) { vec2 c = i == 0 ? vec2(0.30, 0.26) : vec2(0.34, -0.24), e = o.xz - c; float R = 0.19, A = dot(d.xz, d.xz), B = dot(e, d.xz), C = dot(e, e) - R * R, h = B * B - A * C; t = (0.37 - H) / d.y; vec3 g = o + d * t; if (t > 0. && t < best && length(g.xz - c) < R) { best = t; co = 5; N = vec3(0., 1., 0.); mk = length(g.xz - c); }
      if (h > 0. && A > 1e-9) { t = (-B - sqrt(h)) / A; g = o + d * t; if (t > 0. && t < best && g.y < 0.37 - H) { best = t; co = 4; N = vec3(g.x - c.x, 0., g.z - c.y) / R; mk = g.y + H; } } }
    p = o + d * best; float dep = -p.y, far = length(d) * best, k = 1. - smoothstep(9., 26., far), s = co == 1 ? p.z : p.x; vec3 kolor;
    vec3 L = vec3(0.35, 0.62 - H + 0.9, 0.) - p; float dl = length(L); cieplo = (0.25 + 0.75 * max(dot(N, L / dl), 0.)) / (0.35 + dl * dl) * 0.75; float dzien = 0.05 + 0.75 * exp(-dep * 1.9);
    if (co == 0) kolor = vec3(0.30, 0.29, 0.27) * (0.7 + 0.5 * piN(p.xz * 9.));
    else if (co == 3) kolor = vec3(0.46, 0.32, 0.18) * (0.7 + 0.5 * piN(vec2(p.z * 40., mk * 3.)));
    else if (co == 4) { kolor = mk > 0.14 && mk < 0.23 ? vec3(0.03, 0.16, 0.10) : vec3(0.42, 0.44, 0.45); kolor *= 0.75 + 0.25 * step(0.03, abs(mk - 0.11)) * step(0.03, abs(mk - 0.27)); }
    else if (co == 5) kolor = vec3(0.40, 0.42, 0.43) * (mk > 0.17 ? 1.3 : mk < 0.03 ? 0.4 : 0.6);
    else { float r = dep / 0.077, w = floor(r), b = s / 0.26 + 0.5 * mod(w, 2.), fug = max(1. - smoothstep(0.04, 0.09, min(fract(b), 1. - fract(b)) * 1.6), 1. - smoothstep(0.06, 0.15, min(fract(r), 1. - fract(r)))); float los = piH(vec2(floor(b), w) + (co == 1 ? 7. : 0.));
      kolor = mix(vec3(0.34, 0.13, 0.075), vec3(0.24, 0.085, 0.05), los) * (0.8 + 0.4 * piN(vec2(s, dep) * 24.)); kolor = mix(kolor, vec3(0.36, 0.33, 0.29), fug * k * 0.85); kolor = mix(kolor, vec3(0.52, 0.50, 0.46), smoothstep(0.55, 0.7, piN(vec2(s * 1.7 + 4., dep * 1.4))) * 0.75);
      if (dep < 0.14) kolor = vec3(0.37, 0.36, 0.34) * (0.8 + 0.3 * piN(vec2(s, dep) * 30.)); }
    return kolor * dzien * 0.62;
  }`;

let wspolny = null;
const material = () => {
  if (wspolny) return wspolny; const m = (wspolny = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false }));
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aDol; attribute vec4 aOs; varying vec3 vDol; varying vec2 vAt; varying vec3 vRay;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 kuDol = position - cameraPosition; vDol = aDol; vAt = aOs.zw; vRay = vec3(dot(kuDol.xz, aOs.xy), kuDol.y, dot(kuDol.xz, vec2(-aOs.y, aOs.x)));');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vDol; varying vec2 vAt; varying vec3 vRay;\n${PIWNICA_GLSL}`).replace('#include <color_fragment>', 'float cieplo = 0.; diffuseColor.rgb = piwnica(vAt, vRay, vDol, cieplo);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += (diffuseColor.rgb + 0.03) * cieplo * vec3(1.0, 0.62, 0.28);');
  };
  m.customProgramCacheKey = () => 'spoty40 d piwnica'; return m;
};
// Siatka dziury: środek (u, v) w osiach części m, połowy boków a i b, głębokość H; zjeżdżalnia biegnie od −u.
export function piwnica(m, u, v, a, b, H) {
  const p = [], os = [], w = []; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [x, z] = m.world(u + i * a, v + j * b); p.push(x, m.y, z); os.push(m.c, m.s, i * a, j * b); w.push(a, b, H); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('aOs', new THREE.Float32BufferAttribute(os, 4)); g.setAttribute('aDol', new THREE.Float32BufferAttribute(w, 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
  const s = new THREE.Mesh(g, material()); s.name = 'druk piwnica'; s.renderOrder = -33; return s; // „druk” w nazwie: nie rzuca cienia
}
