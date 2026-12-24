// Wnętrze i szklane ściany hali Dworca Centralnego. Plan i kolizje: landmarks/dworzec-hala.js, źródła: docs/referencje-dworzec.md.
// Wnętrze ma własne, wspólne oświetlenie (lampy + dzień wpadający przez szyby), bo mapy światła z góry nie znają pomieszczeń.
import * as THREE from 'three';
import earcut from 'earcut';
import { NOISE } from '../../world/noise.js';
import { GLASS_GLSL, bindGlass, glassUniforms } from '../../world/glass.js';
import { GLASS } from '../../world/glass-kinds.js';
import { People } from '../../people/crowd.js';
import { MAX_PEOPLE, CLIPS, rowOf } from '../../people/human.js';
import { person } from '../../people/wardrobe.js';
import { worldUniforms } from '../../world/shared.js';
import { Carver } from './rzezbiarz.js';
import { print, uvOf, sign, ad, poster, CELL } from './dworzec-druk.js';
import { HALL, toWorld, soffit, U0, U1, V1, UNDER, DECK, RAIL, DOORS, TRUNK, VOIDS, STAIRS, QUEUES, KIOSK, stairY, openRail, hallWells, TAXI } from '../dworzec-hala.js';

const F = (v) => v.toFixed(4), LOCAL = `mat2(${F(HALL.c)}, ${F(-HALL.s)}, ${F(HALL.s)}, ${F(HALL.c)}) * (p - vec2(${F(HALL.x)}, ${F(HALL.z)}))`;
const T = { PLAIN: 0, CEIL: 1, SHOP: 2, GLOW: 3, PRINT: 5 };
// Światło hali: ciepłe lampy z góry i dzień gasnący w głąb od szklanych ścian.
const LIGHT = `uniform float uNight; uniform vec3 uSkyLow, uSkyTop;
  vec2 hallAt(vec2 p){ return ${LOCAL}; }
  vec3 hallLight(vec2 q, vec3 n){ // q: położenie w hali, n: normalna w osiach świata
    float day = 1. - uNight, near = exp(-max(0., ${F(V1)} - abs(q.y)) / 10.), up = 0.5 + 0.5 * n.y; vec2 out2 = vec2(${F(-HALL.s)}, ${F(HALL.c)}) * sign(q.y); float face = 0.5 + 0.5 * dot(n.xz, out2);
    return vec3(1.0, 0.93, 0.82) * (0.17 + 0.17 * up + 0.05 * abs(n.x)) + day * mix(uSkyLow, uSkyTop, 0.25) * (0.05 + 0.07 * up + 0.40 * near * face + 0.14 * near); }`;

function inside(map) {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.customProgramCacheKey = () => 'hala-dworca';
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uNight: worldUniforms.uNight, uSkyLow: worldUniforms.uSkyLow, uSkyTop: worldUniforms.uSkyTop, tPrint: { value: map } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aK; varying vec4 vK; varying vec3 vP, vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = aK; vP = position; vN = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vK; varying vec3 vP, vN; uniform sampler2D tPrint; ${NOISE} ${LIGHT}
      float ln(float x, float h, float w){ float d = abs(fract(x) - 0.5); return 1. - smoothstep(h, h + w, 0.5 - d); }
      // Lokal za szybą: półki na trzech ścianach, wyspa z towarem, oprawy w suficie. at metry na witrynie, w szerokość lokalu, D kierunek wzroku.
      vec3 shop(vec2 at, float w, vec3 D, float seed, vec3 accent, float px){
        const float HH = 2.75, ZZ = 4.2; vec3 a = max(abs(D), vec3(1e-3)); float tx = (D.x > 0. ? w - at.x : at.x) / a.x, ty = (D.y > 0. ? HH - at.y : at.y) / a.y, tz = ZZ / a.z, t = min(tx, min(ty, tz));
        vec3 p = vec3(at, 0.) + D * t, c; float r = nHash(vec2(seed, 7.)), fine = 1. - smoothstep(0.02, 0.10, px * (1. + 0.3 * t));
        if (t == ty) c = D.y > 0. ? vec3(0.62) + vec3(1.5, 1.4, 1.2) * smoothstep(0.42, 0.45, 0.5 - abs(fract(p.x / 1.7) - 0.5) + 0.0) * step(abs(fract(p.z / 1.4) - 0.5), 0.2) : mix(vec3(0.36, 0.33, 0.29), vec3(0.40, 0.27, 0.16), step(0.5, r)) * (0.85 + 0.2 * nHash(floor(p.xz / 0.6)));
        else { float s = t == tz ? p.x : p.z + 11.; vec2 g = vec2(s / 0.17, p.y / 0.42), i = floor(g), f = fract(g); float n = nHash(i + seed * 13.); vec3 goods = mix(accent, vec3(0.75, 0.70, 0.60), fract(n * 7.3)); goods = mix(goods, vec3(0.62, 0.16, 0.12), step(0.88, fract(n * 3.1))); goods = mix(goods, vec3(0.14, 0.26, 0.46), step(0.90, fract(n * 5.7)));
          float on = step(0.10, f.x) * step(0.10, f.y) * step(f.y, 0.55 + 0.4 * n) * step(p.y, 2.15); c = mix(accent * 0.35 + 0.12, mix(accent * 0.3 + 0.18, goods * (0.55 + 0.6 * n), on), fine); c = mix(c, accent * 0.8 + 0.25, step(2.15, p.y)); c *= t == tz ? 1. : 0.8; }
        float ti = 1.5 / a.z; if (ti < t) { vec2 q = at + D.xy * ti; float k = floor(q.x / 1.5), h = 0.75 + 0.5 * nHash(vec2(k, seed)); if (q.y < h && fract(q.x / 1.5) < 0.72 && q.x > 0. && q.x < w) c = mix(vec3(0.42, 0.33, 0.24), mix(accent, vec3(0.8, 0.74, 0.6), nHash(floor(q / vec2(0.2, 0.16)) + seed)), step(h - 0.36, q.y)) * 0.9; }
        return c * (0.78 + 0.34 * at.y / HH) * vec3(1., 0.95, 0.86); }`)
      .replace('#include <opaque_fragment>', `
      { int kind = int(vK.x + 0.5); vec3 n = normalize(vN), V = vP - cameraPosition; float dist = length(V); V /= dist; if (dot(n, V) > 0.) n = -n; vec2 q = hallAt(vP.xz); vec3 col = diffuseColor.rgb;
        if (kind == 1) { float w = fwidth(q.y), fade = 1. - smoothstep(0.04, 0.16, w); // lamele z miedzianym połyskiem i poprzeczne żebra
          float s = ln(q.y / 0.17, 0.16, w / 0.17); col *= mix(0.80, 1.12 - 0.85 * s, fade); float wu = fwidth(q.x); col = mix(col, vec3(0.34, 0.33, 0.32), ln(q.x / 4.42, 0.022, wu / 4.42));
          vec2 g = vec2(q.x / 4.42 + 0.5, q.y / 3.2), c = (fract(g) - 0.5) * vec2(4.42, 3.2); float lamp = 1. - smoothstep(0.07, 0.10 + 2. * w, length(c)); outgoingLight = col * (hallLight(q, vec3(0., -1., 0.)) * (0.7 + 0.8 * exp(-max(0., ${F(V1)} - abs(q.y)) / 7.))) + vec3(1.3, 1.2, 1.0) * lamp; }
        else if (kind == 2) { vec3 N = normalize(vN), Tn = vec3(-N.z, 0., N.x); float w = fract(vK.w) * 100., seed = floor(vK.w); vec2 at = vK.yz; vec3 D = vec3(dot(V, Tn), V.y, max(0.03, -dot(V, N))); float px = dist * 0.0014; col = shop(at, w, D, seed, diffuseColor.rgb, px);
          float bars = max(1. - smoothstep(0.045, 0.045 + px, min(at.x, w - at.x)), 1. - smoothstep(0.025, 0.025 + px, abs(fract(at.x / (w / 3.) + 0.5) - 0.5) * w / 3.)); bars = max(bars, 1. - smoothstep(0.06, 0.06 + px, at.y)); float c1 = 1. + dot(V, N), fr = 0.05 + 0.6 * c1 * c1 * c1 * c1;
          outgoingLight = mix(mix(col * 0.95, vec3(0.30, 0.31, 0.32) * (1. - 0.5 * uNight), fr), vec3(0.07, 0.075, 0.08), bars); }
        else if (kind == 3) outgoingLight = col;
        else if (kind == 5) { vec3 t = texture2D(tPrint, vK.yz).rgb; outgoingLight = t * mix(hallLight(q, n), vec3(1.), min(vK.w, 1.)) * max(1., vK.w); }
        else outgoingLight = col * hallLight(q, n);
      }
      #include <opaque_fragment>`);
  };
  return m;
}

// Szyby: z zewnątrz odbijają miasto (ten sam model co pozostałe szkło), od środka i w balustradach są prawie czyste. color.r = 1: ściana zewnętrzna.
function panes() {
  const m = bindGlass(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.customProgramCacheKey = () => 'szyby-hali';
  m.onBeforeCompile = (sh) => {
    glassUniforms(sh);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP, vNo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vNo = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP, vNo; uniform float uNight; uniform vec3 uSkyTop, uSkyLow; ${NOISE}`).replace('#include <lights_pars_begin>', `#include <lights_pars_begin>\n${GLASS_GLSL}`)
      .replace('#include <opaque_fragment>', `{ vec3 N = normalize(vNo), V = vP - cameraPosition; float dist = length(V); V /= dist; float side = -dot(V, N), c1 = 1. - abs(side), F = 0.10 + 0.90 * c1 * c1 * c1 * c1 * c1, tint = 0.10;
        if (vColor.r > 0.5 && side > 0.) { vec2 at = vec2(dot(vP.xz, vec2(-N.z, N.x)), vP.y), f = fract(at / 2.13); float r = nHash(floor(at / 2.13)); vec3 Nb = gBend(N, f, at, r, 0.007, 1. - smoothstep(0.3, 0.9, dist * 0.001), 0.), R = reflect(V, Nb); if (dot(R, N) < 0.01) R = normalize(R - N * (dot(R, N) - 0.01)); float open;
          vec3 s = gMirror(vP, R, 0.001, dist, F, open) * vec3(0.80, 0.92, 0.98); tint = 0.24; float a = F + (1. - F) * tint; outgoingLight = (s * F + vec3(0.012, 0.018, 0.022) * (1. - F) * tint) / a; diffuseColor.a = a; }
        else if (vColor.r > 0.5) { outgoingLight = vec3(0.10, 0.12, 0.13); diffuseColor.a = 0.10 + 0.35 * F; }
        else { outgoingLight = mix(vec3(0.42, 0.50, 0.50), uSkyLow, 0.35) * mix(1., 0.45, uNight); diffuseColor.a = 0.07 + 0.45 * (F - 0.1); } }
      #include <opaque_fragment>`);
  };
  return m;
}

// Posadzka: ciemne lastryko z listwami, ścieżkami dotykowymi i odbiciem okien, lamp i tablic.
function terrazzo(pits) {
  const m = new THREE.MeshBasicMaterial({ depthWrite: false });
  m.customProgramCacheKey = () => 'lastryko-hali';
  const seg = [[[-9.5, -25.5], [-9.5, -7]], [[-9.6, 25.5], [-9.6, 7]], [[10.4, -25.5], [10.4, 25.5]], [[-9.55, -7], [-9.55, 7]], [[-9.5, 13.3], [10.4, 13.3]], [[-9.5, -13.3], [10.4, -13.3]]];
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uNight: worldUniforms.uNight, uSkyLow: worldUniforms.uSkyLow, uSkyTop: worldUniforms.uSkyTop });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP; ${NOISE} ${LIGHT}
      float sg(vec2 p, vec2 a, vec2 b){ vec2 e = b - a, w = p - a; return length(w - e * clamp(dot(w, e) / dot(e, e), 0., 1.)); }`)
      .replace('#include <opaque_fragment>', `{ vec2 q = hallAt(vP.xz); vec3 V = vP - cameraPosition; float dist = length(V); V /= dist; float px = max(fwidth(q.x), fwidth(q.y)), fine = 1. - smoothstep(0.01, 0.05, px);
        vec3 c = vec3(0.092, 0.085, 0.080) * (0.92 + 0.16 * nFbm(q * 0.35)); float sp = nHash(floor(q / 0.021)); c *= 1. + fine * (step(0.88, sp) * 0.55 - step(sp, 0.14) * 0.35);
        vec2 g = abs(fract(q / 1.5) - 0.5) * 1.5; c *= 1. - 0.22 * (1. - smoothstep(0.004, 0.006 + px, 0.75 - max(g.x, g.y))) * (1. - smoothstep(0.03, 0.12, px));
        float d = 1e3; ${seg.map(([a, b]) => `d = min(d, sg(q, vec2(${a.map(F)}), vec2(${b.map(F)})));`).join(' ')} float strips = step(d, 0.24) * (0.5 + 0.5 * cos(d * 6.2832 / 0.08)); c = mix(c, vec3(0.52, 0.50, 0.46), strips * (1. - smoothstep(0.02, 0.09, px)) * 0.85); c = mix(c, vec3(0.34, 0.33, 0.30), step(d, 0.24) * smoothstep(0.02, 0.09, px) * 0.85);
        vec3 L = hallLight(q, vec3(0., 1., 0.)); outgoingLight = c * L * 0.95;
        // Odbicie: promień trafia w szklaną ścianę, w ścianę boczną z tablicami albo w sufit z lampami.
        vec3 R = vec3(V.x, abs(V.y) + 1e-3, V.z); vec2 rl = mat2(${F(HALL.c)}, ${F(-HALL.s)}, ${F(HALL.s)}, ${F(HALL.c)}) * R.xz; float tv = (sign(rl.y) * ${F(V1)} - q.y) / (rl.y + sign(rl.y) * 1e-4), tu = ((rl.x > 0. ? ${F(U1)} : ${F(U0)}) - q.x) / (rl.x + sign(rl.x) * 1e-4), t = min(tv, tu), h = R.y * t, rough = 1.1 + 0.10 * t;
        vec3 s = vec3(0.10, 0.095, 0.09); { if (tv < tu) { float win = smoothstep(${F(DECK + 0.3)} - rough, ${F(DECK + 0.3)} + rough, h) * smoothstep(12.8, 12.8 - rough, h), x = q.x + rl.x * t; s = mix(vec3(0.32, 0.29, 0.25), mix(uSkyLow * 0.9, vec3(0.05, 0.06, 0.09), uNight) * (0.82 + 0.18 * cos(x * 2.95)), win); }
          else s = mix(vec3(0.20, 0.18, 0.15), vec3(0.17), smoothstep(2.5, 5.5, h)) + vec3(0.03, 0.12, 0.55) * smoothstep(6.4, 7.2, h) * smoothstep(9.8, 9., h) * smoothstep(5.2, 4.2, abs(q.y + rl.y * t)); }
        { vec2 z = (q + rl * (13. / R.y)) / vec2(4.42, 3.2), e = fract(z) - 0.5; float near2 = exp(-13. / R.y * 0.03); s = mix(s, vec3(0.10, 0.095, 0.09) + vec3(0.26, 0.24, 0.20) * exp(-dot(e, e) * 9.) * near2 * 1.4, smoothstep(9., 17., h)); }
        float c1 = 1. - abs(V.y), F = 0.045 + 0.40 * c1 * c1 * c1 * c1 * c1; outgoingLight = mix(outgoingLight, s, F * (0.92 + 0.08 * nVal(q * 3.))); }
      #include <opaque_fragment>`);
  };
  const p = []; const add = (u0, u1, v0, v1) => { const P = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => { const [x, z] = toWorld(u, v); return [x, 0, z]; }); p.push(...P[0], ...P[2], ...P[1], ...P[0], ...P[3], ...P[2]); };
  add(U0, U1, -V1, V1); for (const d of DOORS) add(d.u - d.w, d.u + d.w, d.s > 0 ? V1 : -26.3, d.s > 0 ? 26.3 : -V1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.computeBoundingSphere();
  const o = new THREE.Mesh(g, m); o.name = 'posadzka hali'; o.renderOrder = -45.7; return o;
}

class Build {
  constructor() { this.p = []; this.n = []; this.c = []; this.k = []; this.i = []; }
  vert(u, y, v, n, c, k) { const [x, z] = toWorld(u, v); this.p.push(x, y, z); this.n.push(n[0] * HALL.c - n[2] * HALL.s, n[1], n[0] * HALL.s + n[2] * HALL.c); this.c.push(...c); this.k.push(...k); return this.p.length / 3 - 1; }
  // Czworokąt z punktów [u, y, v]; k: jedna czwórka albo cztery.
  quad(P, n, c, k = [T.PLAIN, 0, 0, 0]) { const id = P.map((q, i) => this.vert(...q, n, c, Array.isArray(k[0]) ? k[i] : k)); this.i.push(id[0], id[1], id[2], id[0], id[2], id[3]); }
  box(u0, u1, y0, y1, v0, v1, c, top = c, k) {
    this.quad([[u0, y0, v0], [u1, y0, v0], [u1, y1, v0], [u0, y1, v0]], [0, 0, -1], c, k); this.quad([[u0, y0, v1], [u1, y0, v1], [u1, y1, v1], [u0, y1, v1]], [0, 0, 1], c, k); this.quad([[u0, y0, v0], [u0, y0, v1], [u0, y1, v1], [u0, y1, v0]], [-1, 0, 0], c, k); this.quad([[u1, y0, v0], [u1, y0, v1], [u1, y1, v1], [u1, y1, v0]], [1, 0, 0], c, k);
    this.quad([[u0, y1, v0], [u1, y1, v0], [u1, y1, v1], [u0, y1, v1]], [0, 1, 0], top, k); if (y0 > 0.02) this.quad([[u0, y0, v0], [u1, y0, v0], [u1, y0, v1], [u0, y0, v1]], [0, -1, 0], c, k); }
  // Pionowy prostokąt od a do b (lewy i prawy koniec widziane od przodu), wysunięty o out; f(s, t) → k, t od góry.
  wall(a, b, y0, y1, c, f, out = 0) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / L, 0, (b[0] - a[0]) / L], A = [a[0] + n[0] * out, a[1] + n[2] * out], B = [b[0] + n[0] * out, b[1] + n[2] * out]; this.quad([[A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]]], n, c, typeof f === 'function' ? [f(0, 1), f(1, 1), f(1, 0), f(0, 0)] : f); return L; }
  print(a, b, y0, y1, cell, gain = 1, out = 0.03, rep = 1) { for (let i = 0; i < rep; i++) { const at = (s) => [a[0] + ((b[0] - a[0]) * s) / rep, a[1] + ((b[1] - a[1]) * s) / rep]; this.wall(at(i), at(i + 1), y0, y1, [1, 1, 1], (s, t) => [T.PRINT, ...uvOf(cell, s, t), gain], out); } }
  // Witryna lokalu z szyldem; seed wybiera towar i nazwę.
  shop(a, b, seed, y = 0, out = 0.12, h = 2.55) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 6)), HUE = [[0.55, 0.34, 0.16], [0.16, 0.30, 0.42], [0.18, 0.46, 0.22], [0.55, 0.28, 0.46], [0.42, 0.40, 0.36], [0.62, 0.24, 0.16], [0.24, 0.50, 0.46], [0.30, 0.28, 0.26], [0.30, 0.52, 0.28], [0.38, 0.24, 0.14], [0.62, 0.42, 0.18], [0.58, 0.18, 0.15]];
    for (let i = 0; i < n; i++) { const at = (s) => [a[0] + ((b[0] - a[0]) * s) / n, a[1] + ((b[1] - a[1]) * s) / n], A = at(i), B = at(i + 1), w = L / n, id = (seed + i * 5) % 12; this.wall(A, B, y, y + h, HUE[id], (s, t) => [T.SHOP, s * w, (1 - t) * h, seed + i + 1 + w / 100], out); this.wall(A, B, y + h, y + 3.28, [0.10, 0.105, 0.11], [0, 0, 0, 0], out + 0.02); const m = (w - Math.min(w - 0.6, 3.4)) / 2 / w, q = (s) => [A[0] + (B[0] - A[0]) * s, A[1] + (B[1] - A[1]) * s]; this.print(q(m), q(1 - m), y + h + 0.05, y + h + 0.05 + (Math.min(w - 0.6, 3.4) * 96) / 512, sign(id), 1.05, out + 0.05); } }
  mesh(mat, name) { const g = new THREE.BufferGeometry(); for (const [k, d, n] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['aK', this.k, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, n)); g.setIndex(this.i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.name = name; return m; }
}

const WHITE = [0.74, 0.74, 0.73], STEEL = [0.46, 0.47, 0.48], DARK = [0.075, 0.08, 0.085], GOLD = [1.35, 0.95, 0.50];
const out2 = (r) => { let a = 0; r.forEach(([x, z], i) => { const [p, q] = r[(i + 1) % r.length]; a += x * q - p * z; }); const s = a > 0 ? 1 : -1; return r.map((_, i) => { const p = r[(i + r.length - 1) % r.length], q = r[(i + 1) % r.length], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz) || 1; return [(dz / L) * s, (-dx / L) * s]; }); }; // normalne od środka studni ku antresoli

export default function hala({ propMaterial }) {
  const B = new Build(), D = new Build(), G = new Build(), X = new Carver(HALL), ceil = (v) => soffit(v) - 0.3, CLEAR = [0, 0, 0], FACADE = [1, 0, 0];
  // --- sufit, ściany szczytowe ---
  const vs = Array.from({ length: 25 }, (_, i) => -V1 + (2 * V1 * i) / 24); for (let i = 0; i < 24; i++) {
    const a = vs[i], b = vs[i + 1]; B.quad([[U0, ceil(a), a], [U1, ceil(a), a], [U1, ceil(b), b], [U0, ceil(b), b]], [0, -1, 0], [0.235, 0.205, 0.185], [T.CEIL, 0, 0, 0]);
    for (const [u, s] of [[U0 + 0.13, 1], [U1 - 0.13, -1]]) B.quad([[u, UNDER, a], [u, UNDER, b], [u, ceil(b), b], [u, ceil(a), a]], [s, 0, 0], [0.50, 0.505, 0.51]);
  }
  for (const s of [-1, 1]) { // piętro: lokale i ekrany na ścianach szczytowych. s = 1: zachód
    const u = s > 0 ? U0 + 0.13 : U1 - 0.13, W = (v0, v1) => (s > 0 ? [[u, v1], [u, v0]] : [[u, v0], [u, v1]]);
    B.shop(...W(-22.5, -10.5), 3 + s, DECK); B.shop(...W(10.5, 22.5), 8 + s, DECK); B.wall(...W(-4, 4), DECK, DECK + 2.6, [0.12, 0.13, 0.14], [0, 0, 0, 0], 0.05); B.print(...W(-1.8, 1.8), DECK + 2.75, DECK + 3.45, CELL.wyjscie, 1.1, 0.06);
    B.print(...W(-20.5, -8.5), 8.3, 11.15, ad(s > 0 ? 0 : 2), 1.35, 0.12); B.print(...W(8.5, 20.5), 8.3, 11.15, ad(s > 0 ? 1 : 3), 1.35, 0.12); for (const v of [-14.5, 14.5]) B.box(s > 0 ? u : u - 0.1, s > 0 ? u + 0.1 : u, 8.2, 11.25, v - 6.1, v + 6.1, DARK);
    // Podwójna tablica odjazdów nad końcem kładki, na linkach od sufitu.
    const p = s > 0 ? -26.6 : 25.2, P = (v0, v1) => (s > 0 ? [[p, v1], [p, v0]] : [[p, v0], [p, v1]]); B.box(p - 0.14, p + 0.14, 6.85, 9.25, -4.75, 4.75, DARK); B.print(...P(-4.65, -0.05), 6.93, 9.18, CELL[s > 0 ? 'board1' : 'board0'], 1.25, 0.16); B.print(...P(0.05, 4.65), 6.93, 9.18, CELL[s > 0 ? 'board0' : 'board1'], 1.25, 0.16);
    for (const v of [-4, 4]) B.box(p - 0.02, p + 0.02, 9.25, ceil(v), v - 0.02, v + 0.02, STEEL); B.print(...P(-0.5, 0.5), 5.7, 6.7, CELL.clock, 1.1, 0.16); B.box(p - 0.12, p + 0.12, 5.66, 6.74, -0.54, 0.54, DARK);
  }
  // --- antresola: posadzka, podsufitka i miękko wywinięta krawędź ---
  const flat = (rings, y, n, c) => { const id = earcut(rings.flat(2), rings.slice(0, -1).reduce((o, r) => [...o, (o.at(-1) ?? 0) + r.length], [])), P = rings.flat(), base = P.map(([u, v]) => B.vert(u, y, v, n, c, [0, 0, 0, 0])); B.i.push(...id.map((i) => base[i])); };
  const rect = [[U0, -V1], [U1, -V1], [U1, V1], [U0, V1]], N = VOIDS.map(out2), grow = (k, d) => VOIDS[k].map(([u, v], i) => [u + N[k][i][0] * d, v + N[k][i][1] * d]);
  flat([rect, VOIDS[0], VOIDS[1]], DECK + 0.005, [0, 1, 0], [0.30, 0.295, 0.285]); flat([rect, grow(0, 1.7), grow(1, 1.7)], UNDER - 0.012, [0, -1, 0], [0.70, 0.70, 0.69]);
  const PROFILE = [[0.2, DECK + 0.13], [0.02, DECK + 0.12], [-0.02, DECK - 0.12], [0.02, DECK - 0.36], [0.2, DECK - 0.58], [0.6, DECK - 0.76], [1.15, UNDER + 0.03], [1.7, UNDER - 0.012]];
  VOIDS.forEach((r, k) => {
    const rows = PROFILE.map(([d, y], j) => { const a = PROFILE[Math.max(0, j - 1)], b = PROFILE[Math.min(PROFILE.length - 1, j + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nd = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L; return r.map(([u, v], i) => B.vert(u + N[k][i][0] * d, y, v + N[k][i][1] * d, [N[k][i][0] * nd, ny, N[k][i][1] * nd], WHITE, [0, 0, 0, 0])); });
    for (let j = 0; j < rows.length - 1; j++) r.forEach((_, i) => { const m = (i + 1) % r.length; B.i.push(rows[j][i], rows[j][m], rows[j + 1][m], rows[j][i], rows[j + 1][m], rows[j + 1][i]); });
    r.forEach((a, i) => { // świetlna linia w podsufitce, balustrada ze szkła i pochwyt
      const m = (i + 1) % r.length, b = r[m], e = (q, d) => [r[q][0] + N[k][q][0] * d, r[q][1] + N[k][q][1] * d], p = [e(i, 1.62), e(m, 1.62), e(m, 1.72), e(i, 1.72)]; B.quad(p.map(([u, v]) => [u, UNDER - 0.02, v]), [0, -1, 0], GOLD, [T.GLOW, 0, 0, 0]);
      for (const [q, w] of openRail(a, b)) { const n = [N[k][i][0], 0, N[k][i][1]]; G.quad([[q[0], DECK + 0.13, q[1]], [w[0], DECK + 0.13, w[1]], [w[0], RAIL - 0.05, w[1]], [q[0], RAIL - 0.05, q[1]]], n, CLEAR); B.quad([[q[0], RAIL - 0.05, q[1]], [w[0], RAIL - 0.05, w[1]], [w[0], RAIL, w[1]], [q[0], RAIL, q[1]]], n, STEEL); B.quad([[q[0], RAIL, q[1]], [w[0], RAIL, w[1]], [w[0] + n[0] * 0.07, RAIL, w[1] + n[2] * 0.07], [q[0] + n[0] * 0.07, RAIL, q[1] + n[2] * 0.07]], [0, 1, 0], STEEL);
        const L = Math.hypot(w[0] - q[0], w[1] - q[1]), c = Math.max(1, Math.round(L / 1.6)); for (let j = 0; j < c; j++) { const u = q[0] + ((w[0] - q[0]) * j) / c, v = q[1] + ((w[1] - q[1]) * j) / c; B.wall([u - 0.03, v], [u + 0.03, v], DECK + 0.1, RAIL, STEEL, [0, 0, 0, 0]); B.wall([u, v - 0.03], [u, v + 0.03], DECK + 0.1, RAIL, STEEL, [0, 0, 0, 0]); } }
    });
  });
  // --- lokale na parterze, kasy, gabloty w przejściach ---
  B.shop([27.5, -18.6], [27.5, -4.5], 0); B.shop([27.5, 4.5], [27.5, 18.6], 4); B.shop([-29, -4.5], [-29, -18.6], 6);
  [[-1, 1], [1, 5]].forEach(([s, seed]) => { const at = (a, b) => (s < 0 ? [[a, 18.6 * s], [b, 18.6 * s]] : [[b, 18.6 * s], [a, 18.6 * s]]); B.shop(...at(15.3, 27.5), seed + 2); B.shop(...at(-4.6, 5.5), seed + 7); B.shop(...at(-29, -14.4), seed + 9);
    const o = (a, b) => (s < 0 ? [[b, 23.6 * s], [a, 23.6 * s]] : [[a, 23.6 * s], [b, 23.6 * s]]); B.shop(...o(15.4, 35), seed + 3); B.shop(...o(-4.5, 5.4), seed + 4); B.shop(...o(-38, -14.5), seed + 8);
    for (const [u, f] of [[-14.4, 1], [-4.6, -1], [5.5, 1], [15.3, -1]]) { const P = (a, b) => (f * s > 0 ? [[u, b], [u, a]] : [[u, a], [u, b]]), v0 = 18.9, v1 = 23.3; const [p, q] = f > 0 ? [[u, Math.max(v0 * s, v1 * s)], [u, Math.min(v0 * s, v1 * s)]] : [[u, Math.min(v0 * s, v1 * s)], [u, Math.max(v0 * s, v1 * s)]]; B.wall(p, q, 0, 3.28, [0.52, 0.52, 0.51], [0, 0, 0, 0], 0.1); for (let i = 0; i < 3; i++) { const m = (x) => [u, p[1] + (q[1] - p[1]) * x]; B.print(m(0.06 + i * 0.32), m(0.30 + i * 0.32), 0.85, 0.85 + 1.56, poster(i + (f > 0 ? 0 : 3)), 0.75, 0.13); } } });
  { const a = [-29, 17.8], b = [-29, 5]; B.wall([-29, 18.6], [-29, 4.5], 0, 3.28, [0.56, 0.56, 0.55], [0, 0, 0, 0], 0.1); B.wall(a, b, 0, 1.0, [0.16, 0.155, 0.15], [0, 0, 0, 0], 0.32); B.box(-29, -28.62, 0.98, 1.06, 5, 17.8, STEEL); B.print(a, b, 1.06, 2.46, CELL.kasa, 0.95, 0.14, 2); B.print(a, b, 2.5, 3.1, CELL.tickets, 1.1, 0.3); B.box(-29, -28.72, 2.46, 3.14, 4.98, 17.82, [0.05, 0.10, 0.30]); }
  // --- trzon z informacją i świetlne płatki nad kładką ---
  const turn = (prof, n, c, k = [0, 0, 0, 0], sq = 1) => { const rows = prof.map(([r, y], j) => { const a = prof[Math.max(0, j - 1)], b = prof[Math.min(prof.length - 1, j + 1)], L = Math.hypot(b[1] - a[1], a[0] - b[0]) || 1, nr = (b[1] - a[1]) / L, ny = (a[0] - b[0]) / L; return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return B.vert(TRUNK.u + Math.cos(t) * r, y, TRUNK.v + Math.sin(t) * r * sq, [Math.cos(t) * nr, ny, Math.sin(t) * nr], c, k); }); }); for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const m = (i + 1) % n; B.i.push(rows[j][i], rows[j + 1][i], rows[j + 1][m], rows[j][i], rows[j + 1][m], rows[j][m]); } };
  turn([[1.25, 0], [1.05, 0.9], [1.0, 1.4], [1.1, 1.9], [1.4, 2.4], [1.95, 2.85], [2.7, 3.15], [3.6, UNDER - 0.012]], 40, WHITE); turn([[2.62, 0], [2.62, 0.12]], 40, DARK); turn([[2.55, 0.12], [2.75, 0.35], [2.75, 1.02], [2.72, 1.1], [2.1, 1.1], [2.1, 0.75]], 40, [0.80, 0.80, 0.80]); turn([[2.78, 1.0], [2.78, 1.03]], 40, GOLD, [T.GLOW, 0, 0, 0]);
  for (let i = 0; i < 3; i++) { const t = (i / 3) * Math.PI * 2 + 0.5, r = 1.75, c = Math.cos(t), s = Math.sin(t), P = (d) => [TRUNK.u + c * r - s * d, s * r + c * d]; B.print(P(0.95), P(-0.95), 1.72, 2.12, CELL.info, 1.1, 0.02); }
  for (const [a, h, w] of [[0.55, 5.6, 1], [2.9, 4.7, 0.92], [4.6, 5.1, 0.85]]) { // płatek: łukowata wstęga rozszerzona u góry, od wewnątrz świeci
    const c = Math.cos(a), s = Math.sin(a), M = 16, row = (t, k, d) => { const o = 0.35 + 1.75 * t ** 2.4, y = DECK + h * t, half = w * (0.22 + 0.72 * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.22) / 0.86))) ** 0.8) * (t > 0.96 ? Math.sqrt(Math.max(0, 1 - ((t - 0.96) / 0.045) ** 2)) + 0.05 : 1) * k; return [-1, -0.5, 0, 0.5, 1].map((q) => { const r = o + 0.16 * q * q * half + d; return [TRUNK.u + c * r - s * q * half, y, TRUNK.v + s * r + c * q * half]; }); };
    for (let j = 0; j < M; j++) { const A0 = row(j / M, 1, 0), A1 = row((j + 1) / M, 1, 0), I0 = row(j / M, 0.72, -0.05), I1 = row((j + 1) / M, 0.72, -0.05); for (let q = 0; q < 4; q++) { B.quad([A0[q], A0[q + 1], A1[q + 1], A1[q]], [c * 0.8, -0.2, s * 0.8], WHITE); if (j > 5 && j < M - 1) B.quad([I0[q], I0[q + 1], I1[q + 1], I1[q]], [-c, 0.2, -s], [1.75, 1.42, 1.0], [T.GLOW, 0, 0, 0]); } } }
  // --- schody na antresolę ---
  for (const t of STAIRS) {
    const n = 25, dv = (t.vb - t.va) / n, nz = [0, 0, -t.s]; for (let i = 0; i < n; i++) { const y = (DECK * (i + 1)) / n, v = t.va + dv * i; B.quad([[t.u0, y - DECK / n, v], [t.u1, y - DECK / n, v], [t.u1, y, v], [t.u0, y, v]], nz, [0.24, 0.235, 0.23]); B.quad([[t.u0, y, v], [t.u1, y, v], [t.u1, y, v + dv], [t.u0, y, v + dv]], [0, 1, 0], i % 24 ? [0.36, 0.355, 0.345] : [0.62, 0.48, 0.10]); }
    for (const [u, s] of [[t.u0, -1], [t.u1, 1]]) { B.quad([[u, 0, t.va], [u, 0, t.vb], [u, DECK, t.vb], [u, 0.05, t.va]], [s, 0, 0], WHITE); const P = (v, h) => [u, stairY(t, v) + h, v]; G.quad([P(t.va, 0.1), P(t.vb, 0.1), P(t.vb, 1.0), P(t.va, 1.0)], [s, 0, 0], CLEAR); B.quad([P(t.va, 1.0), P(t.vb, 1.0), P(t.vb, 1.06), P(t.va, 1.06)], [s, 0, 0], STEEL); for (let i = 0; i <= 6; i++) { const v = t.va + ((t.vb - t.va) * i) / 6, y = stairY(t, v); B.wall([u, v - 0.025], [u, v + 0.025], y, y + 1.0, STEEL, [0, 0, 0, 0]); } }
  }
  // --- drobiazgi: kierunkowskazy, taśmy, wyspa z kawą, balustrady zejść ---
  const both = (u, v0, v1, y0, y1, cell) => { D.print([u, v1], [u, v0], y0, y1, cell, 1.1, 0.05); D.print([u, v0], [u, v1], y0, y1, cell, 1.1, 0.05); D.box(u - 0.045, u + 0.045, y0 - 0.02, y1 + 0.02, v0 - 0.02, v1 + 0.02, DARK); };
  for (const w of hallWells) { const [u, v] = w.a; both(u - 0.1, v - 1.4, v + 1.4, 2.4, 3.0, CELL.perony); for (const s of [-1.45, 1.45]) D.box(u - 0.15, u - 0.05, 0, 3.02, v + s - 0.05, v + s + 0.05, STEEL); }
  both(-9.5, -2.2, 2.2, 2.45, 3.2, CELL.name); for (const d of DOORS) { const v = 17.6 * d.s; D.box(d.u - 1.5, d.u + 1.5, 2.55, 3.2, v - 0.045, v + 0.045, DARK); D.print([d.u - 1.48, v], [d.u + 1.48, v], 2.57, 3.18, CELL.wyjscie, 1.1, 0.05); D.print([d.u + 1.48, v], [d.u - 1.48, v], 2.57, 3.18, d.s < 0 ? CELL.perony : CELL.perony, 1.1, 0.05); }
  for (const q of QUEUES) for (let i = 0; i <= 2; i++) { const u = q.u0 + ((q.u1 - q.u0) * i) / 2; D.box(u - 0.025, u + 0.025, 0.02, 1, q.v - 0.025, q.v + 0.025, STEEL); D.box(u - 0.16, u + 0.16, 0, 0.03, q.v - 0.16, q.v + 0.16, STEEL); if (i < 2) D.wall([u, q.v], [u + (q.u1 - q.u0) / 2, q.v], 0.88, 0.94, [0.85, 0.16, 0.05], [0, 0, 0, 0]); }
  { const [a, b, c, d] = KIOSK; D.box(a, b, 0, 1.1, c, d, [0.32, 0.20, 0.12], [0.6, 0.58, 0.54]); D.box(a + 0.7, b - 0.7, 1.1, 2.0, c + 0.7, d - 0.7, [0.20, 0.17, 0.15]); D.box(a - 0.1, b + 0.1, 2.1, 2.5, c - 0.1, d + 0.1, [0.09, 0.06, 0.05]); for (const [u, v] of [[a, c], [b, c], [a, d], [b, d]]) D.box(u - 0.05, u + 0.05, 1.1, 2.1, v - 0.05, v + 0.05, DARK);
    D.print([a, d], [b, d], 2.12, 2.48, CELL.kawa, 1.1, 0.12); D.print([b, c], [a, c], 2.12, 2.48, CELL.kawa, 1.1, 0.12); D.print([a, c], [a, d], 2.12, 2.48, CELL.kawa, 1.1, 0.12); D.print([b, d], [b, c], 2.12, 2.48, CELL.kawa, 1.1, 0.12); for (let i = 0; i < 9; i++) D.box(a + 0.3 + i * 0.3, a + 0.48 + i * 0.3, 1.1, 1.24 + (i % 3) * 0.08, d - 0.45, d - 0.2, [[0.7, 0.5, 0.25], [0.75, 0.7, 0.62], [0.45, 0.2, 0.12]][i % 3]); }
  for (const [u, v] of TAXI) { both(u, v - 0.6, v + 0.6, 2.5, 3.1, CELL.taxi); D.box(u - 0.04, u + 0.04, 0, 2.5, v - 0.04, v + 0.04, STEEL); }
  // --- szklane ściany, słupki i wiatrołapy (na zewnątrz, w zwykłym świetle) ---
  const top = soffit(V1), M = 33, STE = 0x2b3034, FR = 0x9da2a4; for (const s of [-1, 1]) {
    G.quad([[U0, UNDER, s * V1], [U1, UNDER, s * V1], [U1, top, s * V1], [U0, top, s * V1]], [0, 0, s], FACADE); B.quad([[U0, UNDER, s * (V1 - 0.25)], [U1, UNDER, s * (V1 - 0.25)], [U1, DECK + 0.02, s * (V1 - 0.25)], [U0, DECK + 0.02, s * (V1 - 0.25)]], [0, 0, s], [0.30, 0.31, 0.32]);
    for (let i = 0; i <= M; i++) { const u = U0 + ((U1 - U0) * i) / M; X.box(u - 0.04, u + 0.04, s * V1 - 0.09, s * V1 + 0.09, UNDER, top, STE); } for (const y of [UNDER + 0.05, 5.4, 7.55, 9.7, 11.85]) X.box(U0, U1, s * V1 - 0.07, s * V1 + 0.07, y - 0.045, y + 0.045, STE, { bottom: true });
  }
  for (const d of DOORS) {
    const s = d.s, v0 = 23.6 * s, v1 = 26.3 * s, a = d.u - d.w, b = d.u + d.w, lo = Math.min(v0, v1), hi = Math.max(v0, v1); X.box(a - 0.1, b + 0.1, Math.min(V1 * s, v1 + 0.15 * s), Math.max(V1 * s, v1 + 0.15 * s), 3, 3.28, STE, { bottom: true, top: 0x55595b });
    for (const u of [a, b]) G.quad([[u, 0.1, v0], [u, 0.1, v1], [u, 3, v1], [u, 3, v0]], [Math.sign(u - d.u), 0, 0], FACADE); for (const [p, q] of [[a, d.u - d.open], [d.u + d.open, b]]) G.quad([[p, 0.1, v1], [q, 0.1, v1], [q, 3, v1], [p, 3, v1]], [0, 0, s], FACADE); G.quad([[d.u - d.open, 2.42, v1], [d.u + d.open, 2.42, v1], [d.u + d.open, 3, v1], [d.u - d.open, 3, v1]], [0, 0, s], FACADE);
    for (const u of [a, d.u - d.open - 1.55, d.u - d.open, d.u + d.open, d.u + d.open + 1.55, b]) X.box(u - 0.04, u + 0.04, v1 - 0.06, v1 + 0.06, 0, 3, FR); X.box(a, b, v1 - 0.05, v1 + 0.05, 2.38, 2.46, FR, { bottom: true }); for (const [p, q] of [[a, d.u - d.open], [d.u + d.open, b]]) X.box(p, q, v1 - 0.05, v1 + 0.05, 0, 0.12, FR); for (const u of [a, b]) X.box(u - 0.04, u + 0.04, lo, hi, 0, 0.12, FR);
    const P = (u0, u1, w = v1 + 0.16 * s) => (s > 0 ? [[u0, w], [u1, w]] : [[u1, w], [u0, w]]); D.print(...P(d.u - 1.5, d.u + 1.5), 3.32, 3.64, CELL.name, 1.05, 0.01); D.box(d.u - 1.55, d.u + 1.55, 3.28, 3.68, Math.min(v1, v1 + 0.15 * s), Math.max(v1, v1 + 0.15 * s), DARK);
    D.box(d.u - 0.05, d.u + 0.05, 3.68, 3.9, v1 - 0.05, v1 + 0.05, DARK); D.print(...P(d.u - 0.6, d.u + 0.6, v1 + 0.1 * s), 3.9, 5.1, CELL.clock, 1.0, 0.01); D.box(d.u - 0.64, d.u + 0.64, 3.86, 5.14, v1 - 0.09, v1 + 0.09, DARK); D.print(...P(d.u + 0.6, d.u - 0.6, v1 - 0.1 * s), 3.9, 5.1, CELL.clock, 1.0, 0.01);
  }
  const map = print(), mat = inside(map), room = B.mesh(mat, 'hala dworca'), bits = D.mesh(mat, 'drobiazgi hali'), glass = G.mesh(panes(), 'szyby hali'), frame = X.mesh(propMaterial, { cast: false }); glass.renderOrder = 4; frame.name = 'stolarka hali';
  bits.userData.lod = { at: 120, near: bits.geometry, far: null }; crowd(room);
  return [terrazzo(), room, bits, frame, glass];
}

// Podróżni: kolejki do kas, czekający pod tablicą, z walizkami. Korzystają z puli ludzi miasta (src/people) i pojawiają się, gdy gracz jest blisko.
function crowd(mesh) {
  const N = (u, v, clip, face, y = 0) => ({ u, v, clip, face, y }), W = Math.PI, spots = [
    ...QUEUES.slice(0, 3).flatMap((q, i) => [0, 1, 2, 3].slice(0, 4 - i).map((k) => N(-25.9 + k * 1.02, q.v + 1.35, ['phone', 'tow', 'wait', 'idle'][(k + i) % 4], W))),
    N(-6.2, 3.6, 'tow', W), N(-5.6, 2.9, 'idle', W), N(-13.4, -11.8, 'wait', W), N(-6.8, -11, 'tow', 0), N(5.6, 9.4, 'phone', -1.2), N(16.8, 9.8, 'talk', 0.2), N(17.9, 10, 'listen', W + 0.2), N(7, -4.1, 'bag', 2.0), N(2.2, -3.5, 'tow', 1.1), N(4.4, 3.5, 'idle', -1.6), N(13.6, 2.6, 'drink', 0.5), N(15.5, 2.7, 'crossed', -1.5), N(16.6, -8, 'tow', W), N(17.4, -8.6, 'call', W), N(24.6, 1.2, 'phone', W),
    N(-20, 0.3, 'idle', 0.1, DECK), N(-6, -1.6, 'phone', 1.5, DECK), N(12, 1.7, 'talk', W, DECK), N(10.9, 1.8, 'listen', 0, DECK), N(-31, 8, 'wait', 0, DECK), N(-20, 20.6, 'call', -1.5, DECK), N(4, -20.4, 'idle', 1.6, DECK),
  ]; let list = null;
  mesh.onBeforeRender = (r, scene) => {
    if (list || !scene.userData.people) return; const pool = People.of(scene); list = [];
    if (pool.free + spots.length > MAX_PEOPLE - 40) return; // zapas dla przechodniów
    const base = Math.atan2(HALL.s, HALL.c); spots.forEach((s, i) => { const [x, z] = toWorld(s.u, s.v), seed = (i * 0.6180339 + 0.137) % 1, tow = s.clip === 'tow', a = pool.add({ live: false, x, z, y: s.y, ang: base + s.face, rowA: 1, rowB: 1, mix: 0, turn: 0, nod: 0, twist: 0, grip: tow ? 8 : 0, clip: s.clip, shift: seed * 7 }); pool.dress(a, person(seed, { clip: s.clip, with: tow ? ['trolley'] : s.clip === 'phone' || s.clip === 'call' ? ['phone'] : s.clip === 'drink' ? ['cup'] : s.clip === 'bag' ? ['tote'] : [], without: tow ? ['tote'] : [] })); list.push(a); });
    pool.hooks.push((dt, t, C) => { const on = Math.hypot(C.x - HALL.x, C.z - HALL.z) < 105; for (const a of list) { a.live = on; if (on) a.rowA = rowOf(a.clip, t / CLIPS[a.clip].dur + a.shift); } });
  };
}
