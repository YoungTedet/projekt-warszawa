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
import { print, uvOf, sign, ad, poster, portret, znakLokalu, CELL } from './dworzec-druk.js';
import { FOTO_GLSL, fotoUniforms, fotoFit } from '../../world/grafiki.js';
import { MIEJSCA } from '../../data/grafiki.js';
// Plakaty na ścianach pod antresolą: najpierw ściany patrzące na zachód, potem na wschód.
const PLAKATY_HALI = ['tram', 'pa_odlot', 'pa_glodo', 'taras', 'pa_nieflix', 'metro', 'rotunda', 'bz_ranoair', 'pa_boba', 'kartki', 'pa_outpost', 'pa_mbanan', 'palma', 'pa_calf', 'pa_tmeble', 'syrena'];
import { HALL, toWorld, soffit, U0, U1, V1, GLASS0, UNDER, DECK, RAIL, DOORS, TRUNKS, CORE, KASY, BLOCKS, EDGES, deckPlan, rails, LIFT, liftY, STAIRS, PIT, PITWALLS, PYLONS, QUEUES, TAXI } from '../dworzec-hala.js';

const F = (v) => v.toFixed(4), LOCAL = `mat2(${F(HALL.c)}, ${F(-HALL.s)}, ${F(HALL.s)}, ${F(HALL.c)}) * (p - vec2(${F(HALL.x)}, ${F(HALL.z)}))`;
const T = { PLAIN: 0, CEIL: 1, SHOP: 2, GLOW: 3, PRINT: 5, FOTO: 6 }; // FOTO: zdjęcie z atlasu grafik, 1,5 cm przed drukiem z kodu; przed wczytaniem atlasu znika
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
    Object.assign(sh.uniforms, fotoUniforms, { uNight: worldUniforms.uNight, uSkyLow: worldUniforms.uSkyLow, uSkyTop: worldUniforms.uSkyTop, tPrint: { value: map } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aK; uniform float uFoto; varying vec4 vK; varying vec3 vP, vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = aK; vP = position; vN = normal;').replace('#include <project_vertex>', '#include <project_vertex>\nif (aK.x > 5.5 && uFoto < 0.5) gl_Position = vec4(2., 2., 2., 1.);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vK; varying vec3 vP, vN; uniform sampler2D tPrint; ${FOTO_GLSL} ${NOISE} ${LIGHT}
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
      { int kind = int(vK.x + 0.5); vec2 fX = dFdx(vK.yz), fY = dFdy(vK.yz); vec3 n = normalize(vN), V = vP - cameraPosition; float dist = length(V); V /= dist; if (dot(n, V) > 0.) n = -n; vec2 q = hallAt(vP.xz); vec3 col = diffuseColor.rgb;
        if (kind == 1) { float w = fwidth(q.y), fade = 1. - smoothstep(0.04, 0.16, w); // lamele z miedzianym połyskiem i poprzeczne żebra
          float s = ln(q.y / 0.17, 0.16, w / 0.17); col *= mix(0.80, 1.12 - 0.85 * s, fade); float wu = fwidth(q.x); col = mix(col, vec3(0.24, 0.235, 0.23), ln(q.x / 4.42, 0.016, wu / 4.42));
          vec2 g = vec2(q.x / 8.84 + 0.25, q.y / 7.2 + 0.5), c = (fract(g) - 0.5) * vec2(8.84, 7.2); float lamp = (1. - smoothstep(0.06, 0.08 + w, length(c))) * 0.8; outgoingLight = col * (hallLight(q, vec3(0., -1., 0.)) * (0.7 + 0.8 * exp(-max(0., ${F(V1)} - abs(q.y)) / 7.))) + vec3(1.3, 1.2, 1.0) * lamp; }
        else if (kind == 2) { vec3 N = normalize(vN), Tn = vec3(-N.z, 0., N.x); float w = fract(vK.w) * 100., seed = floor(vK.w); vec2 at = vK.yz; vec3 D = vec3(dot(V, Tn), V.y, max(0.03, -dot(V, N))); float px = dist * 0.0014; col = shop(at, w, D, seed, diffuseColor.rgb, px);
          float bars = max(1. - smoothstep(0.045, 0.045 + px, min(at.x, w - at.x)), 1. - smoothstep(0.025, 0.025 + px, abs(fract(at.x / (w / 3.) + 0.5) - 0.5) * w / 3.)); bars = max(bars, 1. - smoothstep(0.06, 0.06 + px, at.y)); float c1 = 1. + dot(V, N), fr = 0.05 + 0.6 * c1 * c1 * c1 * c1;
          outgoingLight = mix(mix(col * 0.95, vec3(0.30, 0.31, 0.32) * (1. - 0.5 * uNight), fr), vec3(0.07, 0.075, 0.08), bars); }
        else if (kind == 3) outgoingLight = col;
        else if (kind >= 5) { vec3 t = kind == 6 ? fotoTex(vK.yz, fX, fY) : texture2D(tPrint, vK.yz).rgb; outgoingLight = t * mix(hallLight(q, n), vec3(1.), min(vK.w, 1.)) * max(1., vK.w); }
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
  const seg = [[[-20, -13.6], [26, -13.6]], [[-20, 13.8], [26, 13.8]], [[-9.5, -25.5], [-9.5, -13.6]], [[-9.6, 25.5], [-9.6, 13.8]], [[10.4, -25.5], [10.4, -13.6]], [[10.4, 25.5], [10.4, 13.8]], [[22.2, -13.6], [22.2, 13.8]], [[-11.6, -13.6], [-11.6, 13.8]]];
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uNight: worldUniforms.uNight, uSkyLow: worldUniforms.uSkyLow, uSkyTop: worldUniforms.uSkyTop });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP; ${NOISE} ${LIGHT}
      float sg(vec2 p, vec2 a, vec2 b){ vec2 e = b - a, w = p - a; return length(w - e * clamp(dot(w, e) / dot(e, e), 0., 1.)); }`)
      .replace('#include <opaque_fragment>', `{ vec2 q = hallAt(vP.xz); vec3 V = vP - cameraPosition; float dist = length(V); V /= dist; float px = max(fwidth(q.x), fwidth(q.y)), fine = 1. - smoothstep(0.01, 0.05, px);
        vec3 c = vec3(0.060, 0.057, 0.055) * (0.92 + 0.16 * nFbm(q * 0.35)); float sp = nHash(floor(q / 0.021)); c *= 1. + fine * (step(0.88, sp) * 0.55 - step(sp, 0.14) * 0.35);
        vec2 g = abs(fract(q / 1.5) - 0.5) * 1.5; c *= 1. - 0.22 * (1. - smoothstep(0.004, 0.006 + px, 0.75 - max(g.x, g.y))) * (1. - smoothstep(0.03, 0.12, px));
        float d = 1e3; ${seg.map(([a, b]) => `d = min(d, sg(q, vec2(${a.map(F)}), vec2(${b.map(F)})));`).join(' ')} float strips = step(d, 0.24) * (0.5 + 0.5 * cos(d * 6.2832 / 0.08)); c = mix(c, vec3(0.34, 0.33, 0.31), strips * (1. - smoothstep(0.02, 0.09, px)) * 0.85); c = mix(c, vec3(0.21, 0.205, 0.195), step(d, 0.24) * smoothstep(0.02, 0.09, px) * 0.85);
        vec3 L = hallLight(q, vec3(0., 1., 0.)); outgoingLight = c * L * 0.95;
        // Odbicie: promień trafia w szklaną ścianę, w ścianę boczną z tablicami albo w sufit z lampami.
        vec3 R = vec3(V.x, abs(V.y) + 1e-3, V.z); vec2 rl = mat2(${F(HALL.c)}, ${F(-HALL.s)}, ${F(HALL.s)}, ${F(HALL.c)}) * R.xz; float tv = (sign(rl.y) * ${F(V1)} - q.y) / (rl.y + sign(rl.y) * 1e-4), tu = ((rl.x > 0. ? ${F(U1)} : ${F(U0)}) - q.x) / (rl.x + sign(rl.x) * 1e-4), t = min(tv, tu), h = R.y * t, rough = 1.1 + 0.10 * t;
        vec3 s = vec3(0.10, 0.095, 0.09); { vec3 sw, su; { float t = tv, h = R.y * t; float win = smoothstep(${F(DECK + 0.3)} - rough, ${F(DECK + 0.3)} + rough, h) * smoothstep(12.8, 12.8 - rough, h), x = q.x + rl.x * t; sw = mix(vec3(0.32, 0.29, 0.25), mix(uSkyLow * 0.9, vec3(0.05, 0.06, 0.09), uNight) * (0.82 + 0.18 * cos(x * 2.95)), win); }
          { float t = tu, h = R.y * t; su = mix(vec3(0.20, 0.18, 0.15), vec3(0.17), smoothstep(2.5, 5.5, h)) + vec3(0.03, 0.12, 0.55) * smoothstep(6.4, 7.2, h) * smoothstep(9.8, 9., h) * smoothstep(5.2, 4.2, abs(q.y + rl.y * t)); }
          s = mix(su, sw, smoothstep(-3., 3., tu - tv)); }
        { vec2 z = (q + rl * (13. / R.y)) / vec2(4.42, 3.2), e = fract(z) - 0.5; float near2 = exp(-13. / R.y * 0.03); s = mix(s, vec3(0.10, 0.095, 0.09) + vec3(0.26, 0.24, 0.20) * exp(-dot(e, e) * 9.) * near2 * 1.4, smoothstep(9., 17., h)); }
        float c1 = 1. - abs(V.y), F = 0.075 + 0.46 * c1 * c1 * c1 * c1 * c1; outgoingLight = mix(outgoingLight, s, F * (0.92 + 0.08 * nVal(q * 3.))); }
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
  foto(a, b, y0, y1, name, gain = 1, out = 0.03) { const f = fotoFit(name, Math.hypot(b[0] - a[0], b[1] - a[1]) / (y1 - y0)); this.wall(a, b, y0, y1, [1, 1, 1], (s, t) => [T.FOTO, f[0] + (f[2] - f[0]) * s, f[3] + (f[1] - f[3]) * t, gain], out); }
  // Witryna lokalu z szyldem; seed wybiera towar i nazwę.
  shop(a, b, seed, y = 0, out = 0.12, h = 2.75, top = y + UNDER, name) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 6)), HUE = [[0.55, 0.34, 0.16], [0.16, 0.30, 0.42], [0.18, 0.46, 0.22], [0.55, 0.28, 0.46], [0.42, 0.40, 0.36], [0.62, 0.24, 0.16], [0.24, 0.50, 0.46], [0.30, 0.28, 0.26], [0.30, 0.52, 0.28], [0.38, 0.24, 0.14], [0.62, 0.42, 0.18], [0.58, 0.18, 0.15]];
    for (let i = 0; i < n; i++) { const at = (s) => [a[0] + ((b[0] - a[0]) * s) / n, a[1] + ((b[1] - a[1]) * s) / n], A = at(i), B = at(i + 1), w = L / n, id = name ?? (seed + i * 5) % 12; this.wall(A, B, y, y + h, HUE[id], (s, t) => [T.SHOP, s * w, (1 - t) * h, seed + i + 1 + w / 100], out); this.wall(A, B, y + h, top, [0.10, 0.105, 0.11], [0, 0, 0, 0], out + 0.02); const m = (w - Math.min(w - 0.6, 3.4)) / 2 / w, q = (s) => [A[0] + (B[0] - A[0]) * s, A[1] + (B[1] - A[1]) * s]; this.print(q(m), q(1 - m), y + h + 0.18, y + h + 0.18 + (Math.min(w - 0.6, 3.4) * 96) / 512, sign(id), 1.05, out + 0.05); const zn = znakLokalu(id), sh = (Math.min(w - 0.6, 3.4) * 96) / 512, hw = (sh * 2) / w; if (zn) this.foto(q(0.5 - hw), q(0.5 + hw), y + h + 0.18, y + h + 0.18 + sh, zn, 1.05, out + 0.065); if (w > 2.4) { const f = 0.62 / w; this.foto(q(0.12 / w + 0.02), q(0.12 / w + 0.02 + f), y + 0.95, y + 1.88, WINDOW[id], 0.95, out + 0.02); } } }
  mesh(mat, name) { const g = new THREE.BufferGeometry(); for (const [k, d, n] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['aK', this.k, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, n)); g.setIndex(this.i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.name = name; return m; }
}

const WINDOW = ['chleb', 'hi_zaluski', 'wi_bozenka', 'wi_rozmaz', 'wi_makdonica', 'pyzy', 'apteka', 'podroz', 'kwiaty', 'kawa', 'hi_obiady', 'winyle']; // zdjęcie na szybie lokalu, w kolejności szyldów z dworzec-druk.js
const WHITE = [0.74, 0.74, 0.73], STEEL = [0.46, 0.47, 0.48], DARK = [0.075, 0.08, 0.085], GOLD = [1.35, 0.95, 0.50];
export default function hala({ propMaterial }) {
  const B = new Build(), D = new Build(), G = new Build(), X = new Carver({ ...HALL, as: 'stal' }), ceil = (v) => soffit(v) - 0.3, CLEAR = [0, 0, 0], FACADE = [1, 0, 0], K0 = [0, 0, 0, 0], GLOW = [T.GLOW, 0, 0, 0], BLACK = [0.045, 0.047, 0.05], CONC = [0.52, 0.52, 0.51];
  // --- sufit i ściany szczytowe piętra ---
  const vs = Array.from({ length: 25 }, (_, i) => -V1 + (2 * V1 * i) / 24); for (let i = 0; i < 24; i++) {
    const a = vs[i], b = vs[i + 1]; B.quad([[U0, ceil(a), a], [U1, ceil(a), a], [U1, ceil(b), b], [U0, ceil(b), b]], [0, -1, 0], [0.135, 0.128, 0.125], [T.CEIL, 0, 0, 0]);
    for (const [u, s] of [[U0 + 0.13, 1], [U1 - 0.13, -1]]) { B.quad([[u, GLASS0, a], [u, GLASS0, b], [u, 7.9, b], [u, 7.9, a]], [s, 0, 0], s > 0 ? [0.50, 0.505, 0.51] : [0.66, 0.67, 0.67]); B.quad([[u, 7.9, a], [u, 7.9, b], [u, ceil(b), b], [u, ceil(a), a]], [s, 0, 0], [0.085, 0.09, 0.095]); }
  }
  { // zachód: market na antresoli, czarny pas z szyldem i duży ekran nad nim
    const u = U0 + 0.13; B.shop([u, 5], [u, -5], 2, DECK, 0.05, 2.75, DECK + 2.9, 2); B.wall([u, 8.4], [u, -8.4], 7.9, 8.75, BLACK, K0, 0.14); B.print([u, 2.2], [u, -2.2], 7.92, 8.74, sign(2), 1.15, 0.17); B.box(u, u + 0.25, 8.85, 13, -8.7, 8.7, BLACK); B.print([u, 8.6], [u, -8.6], 8.93, 12.92, ad(0), 1.2, 0.28); B.foto([u, 8.6], [u, 0.03], 8.93, 12.92, MIEJSCA.hala1, 1.15, 0.295); B.foto([u, -0.03], [u, -8.6], 8.93, 12.92, MIEJSCA.hala2, 1.15, 0.295);
    for (const v of [-13.4, 13.4]) for (let y = DECK; y < 12; y += 2.3) B.wall([u, v + 3.6], [u, v - 3.6], y + 0.05, y + 2.2, [0.30, 0.34, 0.36], K0, 0.05); // przeszklone klatki po bokach
  }
  { // wschód: ażurowa biała ściana z portretami, nad nią ciemny pas z szyldami i lampami baru
    const u = U1 - 0.13; for (let i = 0; i < 8; i++) { const v = -10.6 + i * 3.03; B.print([u, v - 0.78], [u, v + 0.78], DECK + 0.75, DECK + 2.7, portret(i), 0.95, 0.06); } for (let y = DECK + 0.3; y < 7.8; y += 0.3) B.wall([u, -14], [u, 14], y, y + 0.05, [0.42, 0.43, 0.43], K0, 0.03);
    B.wall([u, -22], [u, 22], 7.9, 9.1, BLACK, K0, 0.1); B.print([u, -6.2], [u, -2], 8.12, 8.9, sign(9), 1.15, 0.13); B.print([u, 1.6], [u, 6.4], 8.05, 8.95, sign(4), 1.15, 0.13); for (let v = -20; v <= 20; v += 1.25) B.quad([[u - 0.3, 7.88, v - 0.09], [u - 1.9, 7.88, v - 0.09], [u - 1.9, 7.88, v + 0.09], [u - 0.3, 7.88, v + 0.09]], [0, -1, 0], [1.6, 1.4, 1.05], GLOW);
    B.box(u - 2.1, u, 7.9, 8.0, -22, 22, BLACK); for (let v = -21; v <= 21; v += 3) B.wall([u, v - 1.4], [u, v + 1.4], 9.3, 11.6, [0.26, 0.30, 0.32], K0, 0.04);
  }
  // --- antresola: posadzka, podsufitka i miękko wywinięta krawędź z linią światła ---
  const flat = (rings, y, n, c) => { const id = earcut(rings.flat(2), rings.slice(0, -1).reduce((o, r) => [...o, (o.at(-1) ?? 0) + r.length], [])), P = rings.flat(), base = P.map(([u, v]) => B.vert(u, y, v, n, c, K0)); B.i.push(...id.map((i) => base[i])); };
  flat(deckPlan(), DECK + 0.005, [0, 1, 0], [0.50, 0.48, 0.44]); flat(deckPlan(1), UNDER - 0.012, [0, -1, 0], [0.72, 0.72, 0.71]);
  const PROFILE = [[0.2, DECK + 0.13], [0.02, DECK + 0.12], [-0.02, DECK - 0.15], [0.02, DECK - 0.42], [0.16, DECK - 0.66], [0.42, DECK - 0.86], [0.74, UNDER + 0.03], [1, UNDER - 0.012]];
  for (const e of EDGES) {
    const { r, n: N, open } = e, last = r.length - (open ? 1 : 0), off = (q, d) => [r[q][0] + N[q][0] * d, r[q][1] + N[q][1] * d];
    const rows = PROFILE.map(([d, y], j) => { const a = PROFILE[Math.max(0, j - 1)], b = PROFILE[Math.min(PROFILE.length - 1, j + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nd = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L; return r.map((_, i) => { const [u, v] = off(i, d); return B.vert(u, y, v, [N[i][0] * nd, ny, N[i][1] * nd], WHITE, K0); }); });
    for (let i = 0; i < last; i++) { const m = (i + 1) % r.length; for (let j = 0; j < rows.length - 1; j++) B.i.push(rows[j][i], rows[j][m], rows[j + 1][m], rows[j][i], rows[j + 1][m], rows[j + 1][i]); B.quad([off(i, 0.9), off(m, 0.9), off(m, 0.97), off(i, 0.97)].map(([u, v]) => [u, UNDER - 0.02, v]), [0, -1, 0], GOLD, GLOW); }
    for (const [q, w, i] of rails(e)) { // szkło, gęste ciemne słupki i pochwyt
      const n = [N[i][0], 0, N[i][1]], L = Math.hypot(w[0] - q[0], w[1] - q[1]), c = Math.max(1, Math.round(L / 0.75)); G.quad([[q[0], DECK + 0.13, q[1]], [w[0], DECK + 0.13, w[1]], [w[0], RAIL - 0.05, w[1]], [q[0], RAIL - 0.05, q[1]]], n, CLEAR);
      B.quad([[q[0], RAIL - 0.05, q[1]], [w[0], RAIL - 0.05, w[1]], [w[0], RAIL, w[1]], [q[0], RAIL, q[1]]], n, STEEL); B.quad([[q[0], RAIL, q[1]], [w[0], RAIL, w[1]], [w[0] + n[0] * 0.07, RAIL, w[1] + n[2] * 0.07], [q[0] + n[0] * 0.07, RAIL, q[1] + n[2] * 0.07]], [0, 1, 0], STEEL);
      for (let j = 0; j < c; j++) { const u = q[0] + ((w[0] - q[0]) * j) / c, v = q[1] + ((w[1] - q[1]) * j) / c, h = [(w[0] - q[0]) / L * 0.035, (w[1] - q[1]) / L * 0.035]; B.wall([u - h[0], v - h[1]], [u + h[0], v + h[1]], DECK + 0.1, RAIL, [0.16, 0.18, 0.19], K0); }
    }
  }
  for (const [u, v] of [[8.5, -2.6], [8.5, 2.6], [12.4, -8], [12.4, 8], [9.5, -11.2], [-12, -11.2], [-12, 11.2], [9.5, 11.2], [20, 11.2], [20, -11.2], [31, -8], [31, 0], [31, 8], [-31, -8], [-31, 2], [-31, 10]]) B.quad([[u - 0.12, UNDER - 0.03, v - 0.12], [u + 0.12, UNDER - 0.03, v - 0.12], [u + 0.12, UNDER - 0.03, v + 0.12], [u - 0.12, UNDER - 0.03, v + 0.12]], [0, -1, 0], [1.6, 1.45, 1.15], GLOW); // oczka w podsufitce
  // --- parter: ściany lokali. Każdy bok bryły od strony hali dostaje witrynę albo ścianę ---
  const face = (a, b, seed, name) => (seed == null ? B.wall(a, b, 0, UNDER, CONC, K0, 0.1) : B.shop(a, b, seed, 0, 0.12, 2.75, UNDER, name));
  face([-28.9, -13.8], [-25.6, -22.6]); face([-40, -13.8], [-28.9, -13.8]); // centrum obsługi: niebieskie szkło
  for (const [p, q] of [[[-28.9, -13.8], [-25.6, -22.6]], [[-40, -13.8], [-28.9, -13.8]]]) { const n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.9), at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; for (let i = 0; i < n; i++) B.wall(at((i + 0.03) / n), at((i + 0.97) / n), 0.08, 2.7, [0.30, 0.325, 0.335], K0, 0.14); B.wall(p, q, 2.75, 3.45, [0.035, 0.055, 0.34], K0, 0.16); }
  face([-28.9, 16], [-40, 16], 3, 3); face([-25.6, 22.6], [-28.9, 16], 8, 3); face([-40, CORE.v0], [CORE.u, CORE.v0]); face([CORE.u, CORE.v1], [-40, CORE.v1], 6, 6); face([-40, -5.5], [-40, -13.8]); face([-40, 16], [-40, 8], 10);
  for (const s of [-1, 1]) {
    const P = (a, b, v) => (s < 0 ? [[a, v * s], [b, v * s]] : [[b, v * s], [a, v * s]]), Q = (u, a, b, f) => { const lo = Math.min(a * s, b * s), hi = Math.max(a * s, b * s); return f > 0 ? [[u, hi], [u, lo]] : [[u, lo], [u, hi]]; }, o = (a, b, v) => P(a, b, v).reverse();
    face(...P(-21, -14.4, 20.4), 7 + s); face(...P(-4.6, 5.5, 20.4), 5 + s); face(...P(15.3, 20.3, 20.4), 10 + s); face(...P(20.3, 29.4, 23.3)); face(...P(29.4, 33.6, 20.9)); face(...P(-25.6, -21, 22.6));
    for (const [u, f, a, b] of [[-14.4, 1, 20.4, 23.6], [-4.6, -1, 20.4, 23.6], [5.5, 1, 20.4, 23.6], [15.3, -1, 20.4, 23.6], [20.3, 1, 20.4, 23.3], [-21, -1, 20.4, 22.6], [29.4, -1, 20.9, 23.3]]) { const [p, q] = Q(u, a, b, f); B.wall(p, q, 0, UNDER, CONC, K0, 0.1); if (b === 23.6) { // dwie podświetlane gabloty w ciemnej ramie na całą szerokość ściany
      const m = (x) => [u, p[1] + (q[1] - p[1]) * x]; B.wall(m(0.03), m(0.97), 0.62, 2.86, BLACK, K0, 0.125);
      for (let i = 0; i < 2; i++) { const c = 0.265 + i * 0.47; B.wall(m(c - 0.219), m(c + 0.219), 0.69, 2.79, [0.42, 0.43, 0.44], K0, 0.135); B.foto(m(c - 0.206), m(c + 0.206), 0.75, 2.73, PLAKATY_HALI[(f > 0 ? 8 : 0) + (p[1] > 0 ? 4 : 0) + (u > 0 ? 2 : 0) + i], 1.05, 0.15); } } }
    B.shop(...o(15.4, 35, 23.6), 4 + s, 0, 0.12, 2.55, 3.28); B.shop(...o(-4.5, 5.4, 23.6), 6 + s, 0, 0.12, 2.55, 3.28); B.shop(...o(-38, -14.5, 23.6), 9 + s, 0, 0.12, 2.55, 3.28); // od strony podcienia
  }
  { // napisy na wschodniej elewacji
    D.print([60.12, 9.6], [60.12, 4.9], 3.36, 4.0, CELL.bank, 0.55, 0.05); D.print([60.12, 20.4], [60.12, 15.6], 8.6, 9.28, CELL.bar, 0.55, 0.05);
  }
  { // ściana z kantorem: podwójna tablica odjazdów, zegar po lewej, okienko kantoru
    const u = CORE.u + 0.14, c = (CORE.v0 + CORE.v1) / 2; B.wall([u, CORE.v1], [u, CORE.v0], 0, DECK - 0.05, WHITE, K0, 0.02); B.box(u, u + 0.2, 2.95, 5.02, c - 3.25, c + 3.25, DARK); B.print([u, c + 3.2], [u, c + 0.03], 3, 4.97, CELL.board0, 0.95, 0.23); B.print([u, c - 0.03], [u, c - 3.2], 3, 4.97, CELL.board1, 0.95, 0.23);
    B.box(u, u + 0.16, 2.5, 2.93, c - 1.9, c + 1.9, BLACK); B.print([u, c + 1.7], [u, c - 1.7], 2.52, 2.91, CELL.kantor, 1.3, 0.18); B.shop([u, c + 1.6], [u, c - 1.6], 4, 0, 0.06, 2.45, 2.5, 6);
    const y = 4.05, v = c + 4.7, R = 0.42, id = []; for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2; id.push(B.vert(u + 0.12, y + Math.cos(t) * R, v - Math.sin(t) * R, [1, 0, 0], [1, 1, 1], [T.PRINT, ...uvOf(CELL.clock, 0.5 + Math.sin(t) * 0.48, 0.5 - Math.cos(t) * 0.48), 1.05])); } for (let i = 1; i < 23; i++) B.i.push(id[0], id[i], id[i + 1]);
    for (let i = 0; i < 3; i++) B.print([u, c + 3.6 + i * 0.75], [u, c + 3 + i * 0.75], 1.35, 2.2, poster(i % 3), 0.85, 0.05);
  }
  { // kasy: granitowa lada, okienka, niebieski pas z numerami, biała ściana z podwójną tablicą
    const { u, v0, v1 } = KASY, a = [u, v0], b = [u, v1], L = v1 - v0; B.box(u - 0.42, u, 0, 1.08, v0, v1, [0.15, 0.14, 0.135], [0.30, 0.29, 0.28]); B.print(a, b, 1.08, 2.5, CELL.kasa, 0.95, 0.2, 4); B.box(u - 0.3, u, 2.5, 3.3, v0, v1, [0.08, 0.12, 0.5]); B.print(a, b, 2.52, 3.3, CELL.tickets, 0.62, 0.32); B.box(u - 0.34, u, 3.3, 3.38, v0, v1, WHITE);
    const rise = [[0, 3.38], [0.12, 3.9], [0.4, 4.4], [1.1, 4.92]]; for (let j = 0; j < 3; j++) { const [d, y] = rise[j], [e, z] = rise[j + 1]; B.quad([[u + d, y, v0], [u + d, y, v1], [u + e, z, v1], [u + e, z, v0]], [-0.95, -0.25, 0], [0.76, 0.76, 0.75]); }
    const c = 0.4; B.box(u - 0.12, u + 0.12, 3.42, 6, c - 3.75, c + 3.75, DARK); B.print([u - 0.12, c - 3.7], [u - 0.12, c - 0.04], 3.47, 5.95, CELL.board0, 0.95, 0.03); B.print([u - 0.12, c + 0.04], [u - 0.12, c + 3.7], 3.47, 5.95, CELL.board1, 0.95, 0.03); B.box(u - 0.9, u - 0.12, 3.42, 3.46, c - 0.1, c + 0.1, STEEL);
    B.print([u, c - 6.3], [u, c - 4.4], 3.5, 4.4, CELL.emblem, 1, 0.02); B.print([u, c + 4.6], [u, c + 8.2], 3.55, 4.17, CELL.logo, 1, 0.02);
    face([u, v0], [58, v0]); face([58, v1], [u, v1]);
  }
  // --- trzy trzony z okrągłymi ladami; nad bocznymi po dwa świetlne płatki ---
  const turn = (t, prof, n, c, k = K0) => { const rows = prof.map(([r, y], j) => { const a = prof[Math.max(0, j - 1)], b = prof[Math.min(prof.length - 1, j + 1)], L = Math.hypot(b[1] - a[1], a[0] - b[0]) || 1, nr = (b[1] - a[1]) / L, ny = (a[0] - b[0]) / L; return Array.from({ length: n }, (_, i) => { const q = (i / n) * Math.PI * 2; return B.vert(t.u + Math.cos(q) * r, y, t.v + Math.sin(q) * r, [Math.cos(q) * nr, ny, Math.sin(q) * nr], c, k); }); }); for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const m = (i + 1) % n; B.i.push(rows[j][i], rows[j + 1][i], rows[j + 1][m], rows[j][i], rows[j + 1][m], rows[j][m]); } };
  for (const t of TRUNKS) {
    turn(t, [[1.2, 0], [1.0, 1], [0.98, 1.7], [1.12, 2.3], [1.45, 2.9], [1.95, 3.4], [2.5, 3.8], [2.9, UNDER - 0.012]], 32, WHITE); turn(t, [[2.32, 0], [2.32, 0.12]], 32, DARK); turn(t, [[2.26, 0.12], [2.45, 0.32], [2.45, 1.02], [2.42, 1.1], [1.75, 1.1], [1.75, 0.75]], 32, [0.80, 0.80, 0.80]); turn(t, [[2.95, UNDER - 0.03], [3.05, UNDER - 0.03]], 32, GOLD, GLOW);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4, c = Math.cos(a), s = Math.sin(a), P = (r, d) => [t.u + c * r - s * d, t.v + s * r + c * d]; if (t.v) B.print(P(2.48, 0.6), P(2.48, -0.6), 0.4, 0.66, CELL.kawa, 0.95, 0.01); else B.wall(P(2.4, 0.55), P(2.4, -0.55), 0.3, 0.9, BLACK, K0, 0.03); }
    if (!t.v) continue;
    for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2, r = 2.05; if (i % 7 === 6) continue; const u = t.u + Math.cos(a) * r, v = t.v + Math.sin(a) * r; B.box(u - 0.13, u + 0.13, 1.1, 1.24 + (i % 3) * 0.07, v - 0.13, v + 0.13, [[0.30, 0.45, 0.16], [0.72, 0.52, 0.25], [0.62, 0.20, 0.14]][i % 3]); }
    const s0 = Math.sign(t.v); for (const [a, h, w] of [[s0 * -2.75, 7, 1.15], [s0 * 2.05, 5.7, 0.95]]) { // płatek: łukowata wstęga rozszerzona u góry, od wewnątrz świeci
      const c = Math.cos(a), s = Math.sin(a), M = 16, row = (q, k, d) => { const o = 0.3 + 1.7 * q ** 2.4, y = DECK + h * q, half = w * (0.22 + 0.62 * Math.sin(Math.PI * Math.min(1, Math.max(0, (q - 0.3) / 0.78))) ** 0.8) * (q > 0.96 ? Math.sqrt(Math.max(0, 1 - ((q - 0.96) / 0.045) ** 2)) + 0.05 : 1) * k; return [-1, -0.5, 0, 0.5, 1].map((x) => { const r = o + 0.16 * x * x * half + d; return [t.u + c * r - s * x * half, y, t.v + s * r + c * x * half]; }); };
      for (let j = 0; j < M; j++) { const A0 = row(j / M, 1, 0), A1 = row((j + 1) / M, 1, 0), I0 = row(j / M, 0.72, 0.05), I1 = row((j + 1) / M, 0.72, 0.05); for (let q = 0; q < 4; q++) { B.quad([A0[q], A0[q + 1], A1[q + 1], A1[q]], [-c * 0.8, 0.2, -s * 0.8], WHITE); if (j > 6 && j < M - 1) B.quad([I0[q], I0[q + 1], I1[q + 1], I1[q]], [c, -0.2, s], [1.75, 1.42, 1.0], GLOW); } }
    }
  }
  // --- schody ruchome: biegi po bokach, stałe w środku, szklane balustrady z czarną poręczą ---
  const { a: L0, b: L1 } = LIFT, NS = 28, side = (u, v0, v1, h0, h1) => [[u, liftY(u) + h0, v0], [u, liftY(u) + h1, v1]];
  LIFT.lanes.forEach(([v0, v1], l) => { const move = l !== 1; for (let i = 0; i < NS; i++) { const u = L0 + ((L1 - L0) * i) / NS, w = L0 + ((L1 - L0) * (i + 1)) / NS, y = (DECK * (i + 1)) / NS, q = y - DECK / NS, edge = i === 0 || i === NS - 1; B.quad([[u, q, v0], [u, q, v1], [u, y, v1], [u, y, v0]], [-1, 0, 0], move ? [0.17, 0.175, 0.18] : [0.42, 0.41, 0.39]); B.quad([[u, y, v0], [w, y, v0], [w, y, v1], [u, y, v1]], [0, 1, 0], edge ? [0.70, 0.54, 0.08] : move ? [0.30, 0.31, 0.32] : [0.50, 0.49, 0.46]); }
    if (move) for (const [p, q, y] of [[L0 - 1.4, L0, 0.02], [L1, L1 + 1.4, DECK + 0.02]]) B.quad([[p, y, v0], [q, y, v0], [q, y, v1], [p, y, v1]], [0, 1, 0], STEEL); });
  const gap = LIFT.lanes, bal = [gap[0][0] - 0.12, (gap[0][1] + gap[1][0]) / 2, (gap[1][1] + gap[2][0]) / 2, gap[2][1] + 0.12];
  for (const v of bal) { const us = [L0 - 1.4, L0, L1, L1 + 1.4]; for (let j = 0; j < 3; j++) { const [a0, a1] = side(us[j], v, v, 0.12, 0.92), [b0, b1] = side(us[j + 1], v, v, 0.12, 0.92); G.quad([a0, b0, b1, a1], [0, 0, 1], CLEAR); for (const e of [-0.1, 0.1]) { const n = [0, 0, Math.sign(e)], m = (p, d) => [p[0], p[1] + d, p[2] + e]; B.quad([m(a0, -0.12), m(b0, -0.12), m(b0, 0.1), m(a0, 0.1)], n, [0.60, 0.61, 0.62]); B.quad([m(a1, 0), m(b1, 0), m(b1, 0.08), m(a1, 0.08)], n, BLACK); } const t = (p, e, d) => [p[0], p[1] + d, p[2] + e]; B.quad([t(a1, -0.1, 0.08), t(b1, -0.1, 0.08), t(b1, 0.1, 0.08), t(a1, 0.1, 0.08)], [0, 1, 0], [0.09, 0.09, 0.095]); B.quad([t(a0, -0.1, 0.1), t(b0, -0.1, 0.1), t(b0, 0.1, 0.1), t(a0, 0.1, 0.1)], [0, 1, 0], [0.60, 0.61, 0.62]); } }
  for (const [v, s] of [[bal[0] - 0.12, -1], [bal[3] + 0.12, 1]]) B.quad([[L0 - 0.6, 0, v], [L1, 0, v], [L1, DECK, v], [L0, 0.12, v]], [0, 0, s], [0.72, 0.72, 0.71]); B.quad([[L1, 0, bal[0]], [L1, 0, bal[3]], [L1, DECK - 0.2, bal[3]], [L1, DECK - 0.2, bal[0]]], [1, 0, 0], [0.72, 0.72, 0.71]);
  // --- schody L przy szklanych ścianach ---
  for (const t of STAIRS) {
    const s = t.s, step = (n, P, nz) => { for (let i = 0; i < n; i++) { const [p, q] = [P(i / n), P((i + 1) / n)], y0 = p.y, y1 = q.y; B.quad([[...p.a, 0], [...p.b, 0]].map(([u, v]) => [u, y0, v]).concat([[p.b[0], y1, p.b[1]], [p.a[0], y1, p.a[1]]]), nz, [0.26, 0.255, 0.25]); B.quad([[p.a[0], y1, p.a[1]], [p.b[0], y1, p.b[1]], [q.b[0], y1, q.b[1]], [q.a[0], y1, q.a[1]]], [0, 1, 0], i === 0 || i === n - 1 ? [0.70, 0.54, 0.08] : [0.40, 0.39, 0.375]); } };
    step(12, (k) => { const v = (t.va + (t.vb - t.va) * k) * s; return { a: [t.u0, v], b: [t.u1, v], y: t.mid * k }; }, [0, 0, -s]); step(18, (k) => { const u = t.u1 + (t.u2 - t.u1) * k; return { a: [u, t.vb * s], b: [u, t.vc * s], y: t.mid + (DECK - t.mid) * k }; }, [-1, 0, 0]);
    B.quad([[t.u0, t.mid, t.vb * s], [t.u1, t.mid, t.vb * s], [t.u1, t.mid, t.vc * s], [t.u0, t.mid, t.vc * s]], [0, 1, 0], [0.40, 0.39, 0.375]);
    B.quad([[t.u1, 0, t.vb * s], [t.u2, 0, t.vb * s], [t.u2, DECK, t.vb * s], [t.u1, t.mid, t.vb * s]], [0, 0, -s], CONC); for (const [u, f] of [[t.u0, -1], [t.u1, 1]]) B.quad([[u, 0, t.va * s], [u, 0, t.vb * s], [u, t.mid, t.vb * s], [u, 0.04, t.va * s]], [f, 0, 0], CONC);
    const rail = (p, q, n) => { G.quad([[p[0], p[1] + 0.1, p[2]], [q[0], q[1] + 0.1, q[2]], [q[0], q[1] + 1, q[2]], [p[0], p[1] + 1, p[2]]], n, CLEAR); B.quad([[p[0], p[1] + 1, p[2]], [q[0], q[1] + 1, q[2]], [q[0], q[1] + 1.06, q[2]], [p[0], p[1] + 1.06, p[2]]], n, STEEL); for (let i = 0; i <= 6; i++) { const m = p.map((x, j) => x + ((q[j] - x) * i) / 6); B.box(m[0] - 0.02, m[0] + 0.02, m[1], m[1] + 1, m[2] - 0.02, m[2] + 0.02, [0.16, 0.18, 0.19]); } };
    for (const [u, f] of [[t.u0, -1], [t.u1, 1]]) rail([u, 0, t.va * s], [u, t.mid, t.vb * s], [f, 0, 0]); rail([t.u1, t.mid, t.vb * s], [t.u2, DECK, t.vb * s], [0, 0, -s]); rail([t.u1, t.mid, (t.vc + 0.06) * s], [t.u2, DECK, (t.vc + 0.06) * s], [0, 0, -s]);
  }
  // --- zejście na perony: białe murki, poręcz pośrodku, niebieska tabliczka na belce ---
  for (const [a, b, c, d] of PITWALLS) B.box(a, b, 0, 1.02, c, d, [0.70, 0.70, 0.68], [0.80, 0.80, 0.78]);
  { const u = PIT.u1 - 0.3, v0 = PIT.v - 8, v1 = PIT.v + 8; B.box(u, u + 0.3, 0.02, 1.02, v0, v1, [0.70, 0.70, 0.68], [0.80, 0.80, 0.78]); B.box(u + 0.3, u + 0.4, 0.38, 0.98, PIT.v - 2.7, PIT.v + 2.7, DARK); B.print([u, PIT.v + 2.65], [u, PIT.v - 2.65], 0.41, 0.95, CELL.perony, 0.8, 0.42); for (const s of [-0.28, 0.28]) { B.box(PIT.u0 - 0.1, PIT.u0 + 1, 0.86, 0.94, PIT.v + s - 0.05, PIT.v + s + 0.05, [0.72, 0.72, 0.71]); for (const p of [0, 0.9]) B.box(PIT.u0 + p, PIT.u0 + p + 0.06, 0, 0.9, PIT.v + s - 0.03, PIT.v + s + 0.03, STEEL); } }
  // --- drobiazgi: słupki z ekranem odjazdów, taśmy przed kasami, znak TAXI ---
  const toczek = (u, v, prof, c, n = 14) => prof.slice(1).forEach(([r1, y1], k) => { const [r0, y0] = prof[k], L = Math.hypot(r1 - r0, y1 - y0) || 1, a = (y1 - y0) / L, b = (r0 - r1) / L, P = (r, y, q) => D.vert(u + Math.cos(q) * r, y, v + Math.sin(q) * r, [Math.cos(q) * a, b, Math.sin(q) * a], c, K0); for (let i = 0; i < n; i++) { const [q, w] = [i, i + 1].map((e) => (e / n) * 2 * Math.PI), id = [P(r0, y0, q), P(r0, y0, w), P(r1, y1, w), P(r1, y1, q)]; D.i.push(id[0], id[1], id[2], id[0], id[2], id[3]); } });
  PYLONS.forEach(([u, v, f], nr) => { // biały korpus na cofniętym cokole; z przodu ekran złożony z wierszy tablicy odjazdów, z tyłu plakat w ramce
    const BIEL = [0.80, 0.80, 0.79], RAMKA = [0.055, 0.058, 0.062], SZ = [0.30, 0.31, 0.32], b = (g, d0, d1, y0, y1, v0, v1, c) => D.box(Math.min(u + g * d0, u + g * d1), Math.max(u + g * d0, u + g * d1), y0, y1, v + v0, v + v1, c), kol = (y0, y1, l, r, cell, g = f) => D.print([u, v + l * g], [u, v + r * g], y0, y1, cell, 1.2, 0.172);
    D.box(u - 0.13, u + 0.13, 0, 0.08, v - 0.48, v + 0.48, DARK); D.box(u - 0.155, u + 0.155, 0.08, 2.23, v - 0.515, v + 0.515, BIEL); D.box(u - 0.16, u + 0.16, 2.23, 2.25, v - 0.52, v + 0.52, STEEL); D.box(u - 0.24, u + 0.24, 0, 0.012, v - 0.62, v + 0.62, STEEL); for (const s of [-1, 1]) { D.box(u - 0.16, u + 0.16, 0.08, 2.23, Math.min(v + s * 0.505, v + s * 0.52), Math.max(v + s * 0.505, v + s * 0.52), STEEL); D.box(u - 0.004, u + 0.004, 0.1, 2.2, v + s * 0.5205 - 0.0006, v + s * 0.5205 + 0.0006, SZ); for (const g of [-1, 1]) for (const e of [-0.56, 0.56]) toczek(u + g * 0.2, v + e, [[0.018, 0.012], [0.018, 0.022], [0, 0.024]], SZ, 6); }
    for (const [y0, y1, l, r] of [[0.885, 0.935, -0.43, 0.43], [2.045, 2.095, -0.43, 0.43], [0.935, 2.045, -0.43, -0.385], [0.935, 2.045, 0.385, 0.43]]) b(f, 0.155, 0.186, y0, y1, l, r, RAMKA); b(f, 0.155, 0.17, 0.935, 2.045, -0.385, 0.385, RAMKA);
    kol(1.9655, 2.042, 0.38, -0.38, [12, 2, 624, 64]); [[0, 1.4275, 1.9655, 66, 442], [1, 0.9385, 1.4275, 66, 402]].forEach(([k, y0, y1, a, h]) => { kol(y0, y1, 0.38, -0.32, [12 + k * 1024, a, 576, h]); kol(y0, y1, -0.32, -0.38, [844 + k * 1024, a, 49, h]); }); // godzina, pociąg, kierunek i peron
    D.print([u, v + 0.26 * f], [u, v - 0.26 * f], 2.115, 2.205, CELL.logo, 1, 0.158); for (let i = 0; i < 5; i++) b(f, 0.155, 0.157, 0.74 + i * 0.016, 0.747 + i * 0.016, -0.06, 0.06, RAMKA); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const e = v + s * 0.5205; D.box(u - 0.09, u + 0.09, 0.22 + i * 0.03, 0.234 + i * 0.03, e - 0.0008, e + 0.0008, RAMKA); }
    for (const [y0, y1, l, r] of [[0.62, 0.66, -0.4, 0.4], [1.96, 2.0, -0.4, 0.4], [0.66, 1.96, -0.4, -0.36], [0.66, 1.96, 0.36, 0.4]]) b(-f, 0.155, 0.18, y0, y1, l, r, SZ); b(-f, 0.155, 0.162, 0.66, 1.96, -0.36, 0.36, RAMKA); D.foto([u, v - 0.355 * f], [u, v + 0.355 * f], 0.665, 1.955, ['bz_ranoair', 'taras', 'metro', 'kartki'][nr % 4], 1.05, 0.17);
  });
  for (const q of QUEUES) { // słupki na ciężkich podstawach, taśma z głowicy do głowicy z zaczepem na każdym słupku
    const n = Math.round((q.v1 - q.v0) / 2), POMARANCZ = [0.90, 0.25, 0.06]; for (let i = 0; i <= n; i++) { const v = q.v0 + ((q.v1 - q.v0) * i) / n; toczek(q.u, v, [[0.165, 0], [0.165, 0.012]], DARK, 20); toczek(q.u, v, [[0.16, 0.012], [0.16, 0.022], [0.13, 0.034], [0.05, 0.046], [0.034, 0.062], [0.027, 0.07]], STEEL, 20); toczek(q.u, v, [[0.027, 0.07], [0.027, 0.835]], STEEL); toczek(q.u, v, [[0.027, 0.835], [0.036, 0.845], [0.036, 0.965]], DARK); toczek(q.u, v, [[0.036, 0.965], [0.038, 0.97], [0.034, 0.99], [0, 1]], STEEL); for (const e of [-1, 1]) if (i !== (e < 0 ? 0 : n)) { const w = [v + e * 0.034, v + e * 0.062].sort((a, b) => a - b); D.box(q.u - 0.012, q.u + 0.012, 0.872, 0.948, ...w, DARK); } }
    for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((k) => q.v0 + ((q.v1 - q.v0) * k) / n), c = [a + 0.06, b - 0.06]; for (const e of [-1, 1]) { const [p, r] = e < 0 ? c : [c[1], c[0]]; D.wall([q.u, p], [q.u, r], 0.884, 0.936, POMARANCZ, K0, 0.001); for (const y of [0.888, 0.928]) D.wall([q.u, p], [q.u, r], y, y + 0.004, [0.6, 0.15, 0.04], K0, 0.0016); } }
  }
  const both = (u, v0, v1, y0, y1, cell) => { D.print([u, v1], [u, v0], y0, y1, cell, 1.1, 0.05); D.print([u, v0], [u, v1], y0, y1, cell, 1.1, 0.05); D.box(u - 0.045, u + 0.045, y0 - 0.02, y1 + 0.02, v0 - 0.02, v1 + 0.02, DARK); };
  for (const [u, v] of TAXI) { both(u, v - 0.6, v + 0.6, 2.5, 3.1, CELL.taxi); D.box(u - 0.04, u + 0.04, 0, 2.5, v - 0.04, v + 0.04, STEEL); }
  { const v = -23.72, a = 6.6, y = 2.05; D.box(a - 1.72, a - 0.62, y - 0.55, y + 0.55, v - 0.08, v, DARK); D.print([a - 0.67, v], [a - 1.67, v], y - 0.5, y + 0.5, CELL.clock, 1, 0.1); } // kwadratowy zegar na ścianie przy północnym wejściu
  // --- szklane ściany, słupki i wiatrołapy (na zewnątrz, w zwykłym świetle) ---
  const top = soffit(V1), M = 33, STE = 0x2b3034, FR = 0x9da2a4; for (const s of [-1, 1]) {
    G.quad([[U0, GLASS0, s * V1], [U1, GLASS0, s * V1], [U1, top, s * V1], [U0, top, s * V1]], [0, 0, s], FACADE);
    for (let i = 0; i <= M; i++) { const u = U0 + ((U1 - U0) * i) / M; X.box(u - 0.04, u + 0.04, s * V1 - 0.09, s * V1 + 0.09, GLASS0, top, STE); } for (const y of [GLASS0 + 0.05, 5.4, 7.55, 9.7, 11.85]) X.box(U0, U1, s * V1 - 0.07, s * V1 + 0.07, y - 0.045, y + 0.045, STE, { bottom: true });
  }
  for (const d of DOORS) {
    const s = d.s, v0 = 23.6 * s, v1 = 26.3 * s, a = d.u - d.w, b = d.u + d.w, lo = Math.min(v0, v1), hi = Math.max(v0, v1); X.box(a - 0.1, b + 0.1, Math.min(V1 * s, v1 + 0.15 * s), Math.max(V1 * s, v1 + 0.15 * s), 3, 3.28, STE, { bottom: true, top: 0x55595b });
    for (const u of [a, b]) G.quad([[u, 0.1, v0], [u, 0.1, v1], [u, 3, v1], [u, 3, v0]], [Math.sign(u - d.u), 0, 0], FACADE); for (const [p, q] of [[a, d.u - d.open], [d.u + d.open, b]]) G.quad([[p, 0.1, v1], [q, 0.1, v1], [q, 3, v1], [p, 3, v1]], [0, 0, s], FACADE); G.quad([[d.u - d.open, 2.42, v1], [d.u + d.open, 2.42, v1], [d.u + d.open, 3, v1], [d.u - d.open, 3, v1]], [0, 0, s], FACADE);
    for (const u of [a, d.u - d.open - 1.55, d.u - d.open, d.u + d.open, d.u + d.open + 1.55, b]) X.box(u - 0.04, u + 0.04, v1 - 0.06, v1 + 0.06, 0, 3, FR); X.box(a, b, v1 - 0.05, v1 + 0.05, 2.38, 2.46, FR, { bottom: true }); for (const [p, q] of [[a, d.u - d.open], [d.u + d.open, b]]) X.box(p, q, v1 - 0.05, v1 + 0.05, 0, 0.12, FR); for (const u of [a, b]) X.box(u - 0.04, u + 0.04, lo, hi, 0, 0.12, FR);
  }
  const map = print(), mat = inside(map), room = B.mesh(mat, 'hala dworca'), bits = D.mesh(mat, 'drobiazgi hali'), glass = G.mesh(panes(), 'szyby hali'), frame = X.mesh(propMaterial, { cast: false }); glass.renderOrder = 4; frame.name = 'stolarka hali';
  bits.userData.lod = { at: 120, near: bits.geometry, far: null }; crowd(room);
  return [terrazzo(), room, bits, frame, glass];
}

// Podróżni: kolejki do kas, czekający pod tablicą, z walizkami. Korzystają z puli ludzi miasta (src/people) i pojawiają się, gdy gracz jest blisko.
function crowd(mesh) {
  const N = (u, v, clip, face, y = 0) => ({ u, v, clip, face, y }), W = Math.PI, spots = [
    ...Array.from({ length: 9 }, (_, k) => N(26.4 - (k % 2) * 0.5, -8.6 + k * 1.75 + (k % 3) * 0.3, ['phone', 'tow', 'wait', 'idle', 'bag'][k % 5], [0, 0.3, W / 2][k % 3])), N(24.3, -4, 'tow', W / 2), N(24.3, -2.8, 'wait', W / 2), N(24.3, -1.5, 'phone', W / 2),
    N(-10.4, -1, 'tow', W), N(-9.6, 1.8, 'idle', W), N(-10.8, 4.6, 'wait', W), N(-10.2, -6.4, 'phone', W), N(-8.4, 14.8, 'tow', 0), N(5.6, 14.9, 'phone', -1.2), N(16.8, 9.2, 'talk', 0.2), N(17.9, 9.3, 'listen', W + 0.2), N(12, -5.6, 'bag', 0), N(12.4, 5.4, 'drink', 0), N(8.6, -0.4, 'idle', 0), N(4.4, -14.4, 'tow', W), N(5.2, -14.9, 'call', W),
    N(9.4, -6.4, 'idle', W, DECK), N(9.6, 6.8, 'phone', W, DECK), N(31.4, -6, 'talk', W / 2, DECK), N(31.4, -4.9, 'listen', -W / 2, DECK), N(-27.5, 3, 'wait', 0, DECK), N(-6, 11.2, 'call', -1.5, DECK), N(12, -11.2, 'idle', 1.6, DECK),
  ]; let list = null;
  mesh.onBeforeRender = (r, scene) => {
    if (list || !scene.userData.people) return; const pool = People.of(scene); list = [];
    if (pool.free + spots.length > MAX_PEOPLE - 40) return; // zapas dla przechodniów
    const base = Math.atan2(HALL.s, HALL.c); spots.forEach((s, i) => { const [x, z] = toWorld(s.u, s.v), seed = (i * 0.6180339 + 0.137) % 1, tow = s.clip === 'tow', a = pool.add({ live: false, x, z, y: s.y, ang: base + s.face, rowA: 1, rowB: 1, mix: 0, turn: 0, nod: 0, twist: 0, grip: tow ? 8 : 0, clip: s.clip, shift: seed * 7 }); pool.dress(a, person(seed, { clip: s.clip, with: tow ? ['trolley'] : s.clip === 'phone' || s.clip === 'call' ? ['phone'] : s.clip === 'drink' ? ['cup'] : s.clip === 'bag' ? ['tote'] : [], without: tow ? ['tote'] : [] })); list.push(a); });
    pool.hooks.push((dt, t, C) => { const on = Math.hypot(C.x - HALL.x, C.z - HALL.z) < 105; for (const a of list) { a.live = on; if (on) a.rowA = rowOf(a.clip, t / CLIPS[a.clip].dur + a.shift); } });
  };
}
