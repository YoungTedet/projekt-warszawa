// Złudzenie głębokiego wykopu: kwadrat na poziomie chodnika, w którym shader śledzi promień po ścianach, rozporach, rurach i wodzie na dnie (pomysł z ../schody.js).
// Nic nie leży poniżej ziemi, bo ziemia niczego nie zasłania. Rodzaje: 0 wykop pod ciepłociąg (ściany z wyprasek), 1 dół pod fundament latarni (ziemia i piasek).
import * as THREE from 'three';

export const DOL_GLSL = `
  float dolH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float dolN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(dolH(i), dolH(i + vec2(1., 0.)), f.x), mix(dolH(i + vec2(0., 1.)), dolH(i + vec2(1., 1.)), f.x), f.y); }
  float dolWalec(vec2 o, vec2 d, vec2 c, float r){ vec2 m = o - c; float a = dot(d, d), b = dot(m, d), k = dot(m, m) - r * r, h = b * b - a * k; if (h < 0. || a < 1e-9) return 1e6; float t = (-b - sqrt(h)) / a; return t > 0. ? t : 1e6; }
  vec3 dol(vec2 q, vec3 d, vec4 D){
    d.y = min(d.y, -1e-3); float H = D.z, best = H / -d.y, t; int co = 0; vec3 o = vec3(q.x, 0., q.y), N = vec3(0., 1., 0.);
    t = ((d.x > 0. ? D.x : -D.x) - q.x) / (abs(d.x) < 1e-5 ? 1e-5 : d.x); if (t > 0. && t < best) { best = t; co = 1; N = vec3(-sign(d.x), 0., 0.); }
    t = ((d.z > 0. ? D.y : -D.y) - q.y) / (abs(d.z) < 1e-5 ? 1e-5 : d.z); if (t > 0. && t < best) { best = t; co = 2; N = vec3(0., 0., -sign(d.z)); }
    vec3 zel = vec3(0.23, 0.17, 0.125), kolor; float mk = 0.;
    if (D.w < 0.5) {
      for (int i = 0; i < 6; i++) {
        vec2 c = vec2(i < 3 ? -1.45 + 1.5 * float(i) : -0.7 + 1.5 * float(i - 3), i < 3 ? -0.62 : -1.75); if (i == 5) c = vec2(-1.9, -1.75);
        t = dolWalec(o.zy, d.zy, c, 0.065); if (t < best) { best = t; co = 3; vec3 p = o + d * t; N = vec3(0., p.y - c.y, p.z - c.x) / 0.065; mk = p.x + float(i) * 0.37; } }
      for (int i = 0; i < 2; i++) {
        vec2 c = vec2(i == 0 ? -0.95 : 0.15, 0.42 - H); t = dolWalec(o.xy, d.xy, c, 0.27); vec3 p = o + d * t;
        if (t < best && (i == 0 || p.z > 0.35)) { best = t; co = 4 + i; N = vec3(p.x - c.x, p.y - c.y, 0.) / 0.27; }
        if (i == 1 && d.z > 0.) { t = (0.35 - o.z) / d.z; p = o + d * t; float r = length(p.xy - c); if (t > 0. && t < best && r < 0.27) { best = t; co = 6; N = vec3(0., 0., -1.); mk = r; } } }
      if (d.z < 0.) { t = (-D.y + 0.14 - o.z) / d.z; vec3 p = o + d * t; float a = abs(p.x - 1.6), s = abs(fract(p.y / 0.3) - 0.5); if (t > 0. && t < best && ((a > 0.17 && a < 0.21) || (a < 0.19 && s < 0.07))) { best = t; co = 7; N = vec3(0., 0., 1.); } }
    } else {
      t = dolWalec(o.zy, d.zy, vec2(0.12, -0.62), 0.045); vec3 p = o + d * t; if (t < best && p.x > -0.1) { best = t; co = 8; N = vec3(0., p.y + 0.62, p.z - 0.12) / 0.045; mk = p.x; }
    }
    vec3 p = o + d * best; float dep = -p.y, far = length(d) * best, k = 1. - smoothstep(14., 40., far), s = co == 1 ? p.z : p.x, n = dolN(vec2(s * 5., dep * 5.)), drob = dolN(vec2(s, dep) * 26.);
    float swiatlo = 0.16 + 0.84 * exp(-dep * (D.w < 0.5 ? 0.62 : 1.05)), kat = min(min(D.x - abs(p.x), D.y - abs(p.z)), H - dep); kat = 0.55 + 0.45 * smoothstep(0., 0.35, max(kat, 0.));
    if (co == 0) {
      float blot = dolN(p.xz * 1.7 + 3.) * 0.6 + 0.4 * dolN(p.xz * 6.), woda = D.w < 0.5 ? smoothstep(0.52, 0.46, blot) : 0.; vec3 r = vec3(d.x, -d.y, d.z), g = p + r * (H / r.y); bool niebo = abs(g.x) < D.x && abs(g.z) < D.y;
      kolor = mix(vec3(0.115, 0.082, 0.052), vec3(0.20, 0.15, 0.10), dolN(p.xz * 9.)) * (0.75 + 0.5 * dolN(p.xz * 31.)); if (D.w > 0.5) kolor = mix(vec3(0.40, 0.39, 0.36), vec3(0.30, 0.29, 0.27), dolN(p.xz * 7.)) * (0.85 + 0.3 * drob);
      vec3 lustro = niebo ? vec3(0.62, 0.72, 0.82) : vec3(0.06, 0.05, 0.04); return mix(kolor * swiatlo * kat, mix(vec3(0.05, 0.045, 0.035), lustro, 0.25 + 0.55 * pow(1. - clamp(-normalize(d).y, 0., 1.), 2.)), woda * 0.9);
    }
    if (co == 3) { float gw = step(1.55, abs(p.x)); kolor = mix(vec3(0.60, 0.17, 0.035), vec3(0.40, 0.40, 0.39) * (0.6 + 0.4 * step(0.5, fract(p.x * 28.))), gw * k); return kolor * (0.35 + 0.65 * max(N.y, 0.)) * swiatlo * 1.35; }
    if (co == 4) { float obejma = step(fract(p.z / 1.1), 0.05), rdza = smoothstep(0.45, 0.62, dolN(vec2(p.z * 2., atan(N.x, N.y) * 2.))); kolor = mix(vec3(0.42, 0.43, 0.43), vec3(0.25, 0.12, 0.05), rdza); return mix(kolor, vec3(0.6), obejma) * (0.30 + 0.70 * max(N.y, 0.)) * swiatlo * 1.5; }
    if (co == 5) { float pas = step(fract((p.z - 0.35) / 1.6), 0.07); return mix(vec3(0.028), vec3(0.45, 0.32, 0.04), pas) * (0.35 + 0.65 * max(N.y, 0.)) * swiatlo * 2. + 0.05 * pow(max(N.y, 0.), 8.); }
    if (co == 6) { kolor = mk < 0.13 ? vec3(0.015) : mk < 0.15 ? vec3(0.42, 0.42, 0.40) : mk < 0.245 ? vec3(0.66, 0.50, 0.20) * (0.85 + 0.3 * dolN(p.xy * 40.)) : vec3(0.03); return kolor * swiatlo * 1.5; }
    if (co == 7) return vec3(0.62, 0.63, 0.64) * swiatlo * 1.25;
    if (co == 8) return vec3(0.05, 0.16, 0.42) * (0.55 + 0.45 * step(0.5, fract(mk * 45.))) * (0.35 + 0.65 * max(N.y, 0.)) * swiatlo * 1.6;
    if (D.w > 0.5) {
      float gr = dep + 0.05 * (n - 0.5); kolor = gr < 0.08 ? vec3(0.40, 0.39, 0.37) * (0.8 + 0.2 * step(0.04, fract(s / 0.5))) : gr < 0.20 ? vec3(0.42, 0.33, 0.20) : gr < 0.42 ? vec3(0.21, 0.19, 0.17) : mix(vec3(0.27, 0.165, 0.085), vec3(0.16, 0.10, 0.055), dolN(vec2(s * 2., dep * 9.)));
      float kam = smoothstep(0.76, 0.84, dolN(vec2(s, dep * 1.3) * 19. + 7.)); kolor = mix(kolor, vec3(0.25, 0.225, 0.195), kam * step(0.2, dep)) * (0.72 + 0.56 * drob); return kolor * swiatlo * kat * 1.25;
    }
    float f = fract(s / 0.42), przod = step(f, 0.42), skos = step(0.42, f) * step(f, 0.5) + step(0.92, f), cien = przod > 0.5 ? 1. : skos > 0.5 ? (f > 0.7 ? 1.12 : 0.55) : 0.72; float zam = 1. - smoothstep(0.004, 0.012, abs(f - 0.71) * 0.42);
    kolor = mix(zel, vec3(0.29, 0.27, 0.245), 0.8 * smoothstep(0.3, 0.8, n)) * mix(0.85, cien, k) * (0.8 + 0.4 * drob) * (1. - 0.5 * zam * k); kolor = mix(kolor, vec3(0.30, 0.13, 0.05), 0.55 * smoothstep(0.55, 0.8, dolN(vec2(s * 7., dep * 1.1))));
    float pas = min(abs(dep - 0.62), abs(dep - 1.75)); if (co == 1 && pas < 0.11) kolor = vec3(0.30, 0.31, 0.32) * (pas < 0.085 ? 0.75 : 1.5) * (0.8 + 0.4 * n);
    kolor = mix(kolor, vec3(0.17, 0.115, 0.07) * (0.7 + 0.6 * drob), smoothstep(H - 0.5, H - 0.38, dep + 0.12 * n)); kolor *= 1. + 0.8 * smoothstep(0.05, 0.0, dep);
    return kolor * swiatlo * kat * 1.3;
  }`;

let wspolny = null;
const material = () => {
  if (wspolny) return wspolny; const m = (wspolny = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false }));
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aDol, aOs; varying vec4 vDol; varying vec2 vAt; varying vec3 vRay;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 kuDol = position - cameraPosition; vDol = aDol; vAt = aOs.zw; vRay = vec3(dot(kuDol.xz, aOs.xy), kuDol.y, dot(kuDol.xz, vec2(-aOs.y, aOs.x)));');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vDol; varying vec2 vAt; varying vec3 vRay;\n${DOL_GLSL}`).replace('#include <color_fragment>', 'diffuseColor.rgb = dol(vAt, vRay, vDol);');
  };
  m.customProgramCacheKey = () => 'spoty40 a dol'; return m;
};
// Siatka dołu: środek (u, v) w osiach części m, połowy boków a i b, głębokość H, rodzaj 0 albo 1.
export function dol(m, u, v, a, b, H, rodzaj = 0) {
  const p = [], os = [], w = []; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [x, z] = m.world(u + i * a, v + j * b); p.push(x, m.y, z); os.push(m.c, m.s, i * a, j * b); w.push(a, b, H, rodzaj); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('aOs', new THREE.Float32BufferAttribute(os, 4)); g.setAttribute('aDol', new THREE.Float32BufferAttribute(w, 4)); g.setIndex([0, 2, 1, 0, 3, 2]);
  const s = new THREE.Mesh(g, material()); s.name = 'druk dół'; s.renderOrder = -33; return s; // „druk” w nazwie: nie rzuca cienia
}
