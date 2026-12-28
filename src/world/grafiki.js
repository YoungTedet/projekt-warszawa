import * as THREE from 'three';
import { worldUniforms } from './shared.js';
import { ATLAS, ATLAS2, CELLS, GRID, PLAKATY, SIDE, MID } from '../data/grafiki.js';
import { PLAKATY_ATLAS } from '../data/witryny.js';

// Zdjęcia i plakaty reklamowe (obrazy z AI, spis w docs/grafiki.md) w jednym atlasie dla całej gry.
// Atlas leży w dwóch teksturach jednokanałowych: jasność 4096 × 8192 i barwa 2048 × 8192 (Cb nad Cr), więc zajmuje 67 MB zamiast 179 MB. Kolor składa fotoTex() w shaderze.
// Drugi atlas (towary-*.webp: ściany z towarem i sylwetki do wnętrz lokali) dochodzi po pierwszym; uTowar rośnie wtedy od 0 do 1, a do tego czasu wnętrza są ciemne.
// Pod zdjęciami towaru leżą plakaty na szyby zwykłych lokali (witryny-*.webp, scripts/witryny). Obie pary plików sklejamy na karcie, bo witryna ma już komplet 16 tekstur.
export const TOWAR_ATLAS = { w: ATLAS2.w, h: ATLAS2.h + PLAKATY_ATLAS.h };
// Do czasu wczytania uFoto = 0 i wszędzie widać dawną grafikę rysowaną kodem.
const blank = () => { const t = new THREE.DataTexture(new Uint8Array([128]), 1, 1, THREE.RedFormat); t.needsUpdate = true; return t; };
export const fotoUniforms = { tFotoY: { value: blank() }, tFotoC: { value: blank() }, uFoto: { value: 0 }, tTowarY: { value: blank() }, tTowarC: { value: blank() }, uTowar: { value: 0 }, uFotoTime: worldUniforms.uTime, uFotoSky: worldUniforms.uSkyLow };
const E = GRID.EKRANY, f1 = (v) => v.toFixed(1);
export const FOTO_GLSL = `
  uniform sampler2D tFotoY, tFotoC; uniform float uFoto, uFotoTime; uniform vec3 uFotoSky;
  // Ekrany: obraz z siatki EKRANY co 8 s zmienia się na następny, część przewija się z dołu do góry, reszta przeskakuje.
  vec2 fotoRoll(vec2 uv){ ${E.n < 2 ? 'return uv;' : `const vec2 A = vec2(${f1(ATLAS.w)}, ${f1(ATLAS.h)}), O = vec2(${f1(E.x)}, ${f1(E.y)}), S = vec2(${f1(E.dx)}, ${f1(E.dy)}), C = vec2(${f1(E.w)}, ${f1(E.h)}); vec2 p = vec2(uv.x, 1. - uv.y) * A - O, c = floor(p / S); float i = c.x + c.y * ${f1(E.cols)};
    if (p.x < 0. || p.y < 0. || c.x > ${f1(E.cols - 0.5)} || i > ${f1(E.n - 0.5)}) return uv; vec2 l = p - c * S; float T = uFotoTime / 8. + i * 0.02, e = fract(T), y = l.y / C.y + (mod(i, 2.) < 0.5 ? smoothstep(0., 0.09, e) : 1.) - 1., j = mod(i + floor(T) - (y < 0. ? 1. : 0.), ${f1(E.n)});
    p = O + vec2(mod(j, ${f1(E.cols)}), floor(j / ${f1(E.cols)})) * S + vec2(l.x, clamp(fract(y) * C.y, 1., C.y - 1.)); return vec2(p.x / A.x, 1. - p.y / A.y);`} }
  float kfH(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float kfN(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(kfH(i), kfH(i + vec2(1., 0.)), f.x), mix(kfH(i + vec2(0., 1.)), kfH(i + 1.), f.x), f.y); }
  float kfL(float v, float w, float p){ v = abs(v); return (1. - smoothstep(w, w + p, v)) * min(1., 3. * w / p); }
  // Wygląd nośnika. zw = położenie na nośniku 0–1 (od lewego dołu) + 2 · rodzaj i 2 · ziarno; p = wielkość piksela w tych jednostkach.
  // 1 gablota, 2 papier na słupie, 3 siatka na elewacji, 4 papier na tablicy, 5 ekran LED, 6 płótno, 7 resztki starych plakatów, 8 folia na ścianie, 9 gablota pod ziemią.
  vec3 fotoLook(vec3 c, vec2 zw, vec2 p){
    float k = floor(zw.x * 0.5 + 0.002); if (k < 0.5) return c; float s = floor(zw.y * 0.5 + 0.002), h = fract(s * 0.377 + 0.13), h2 = fract(s * 0.713 + 0.29), px = max(p.x, p.y), near = 1. - smoothstep(0.006, 0.03, px); vec2 q = clamp(zw - 2. * vec2(k, s), 0., 1.), m = min(q, 1. - q); float e = min(m.x, m.y), g = dot(c, vec3(0.3, 0.59, 0.11));
    if (k == 1. || k == 9.) { c = mix(c, vec3(g) * vec3(1.02, 1., 0.95), 0.22 * h * h); return c * (0.86 + 0.20 * smoothstep(0., 0.35, m.y)) * mix(0.45, 1., smoothstep(0., 0.014 + p.x, e)); }
    if (k == 2. || k == 7.) { float w = kfN(q * vec2(8., 2.2) + s * 7.1), n = mix(0.5, kfN(q * vec2(31., 19.) + s * 3.7), near);
      if (k == 7.) { float t = kfN(q * vec2(13., 7.) + s * 3.3) * 0.62 + kfN(q * vec2(29., 23.) + s) * 0.38; c = mix(c, vec3(0.40, 0.375, 0.32) * (0.5 + g), 0.62); return mix(vec3(0.42, 0.40, 0.35), c, smoothstep(0.46, 0.49 + px, t)) * (0.72 + 0.30 * w + 0.10 * n) * (0.65 + 0.35 * smoothstep(0., 0.2, q.y)); }
      vec2 o = abs(q - vec2(step(0.5, h), step(0.35, h2))); float rim = min(e - 0.005 * n, length(o * vec2(0.7, 1.)) - (0.34 * fract(h * 7.3) - 0.10 + 0.09 * kfN(q * 11. + s))); if (rim < 0.) discard; // oderwany róg odsłania to, co pod spodem
      c = mix(c, vec3(g) * vec3(1.08, 1., 0.86) + 0.03, 0.10 + 0.42 * h2 * h2); c *= 0.82 + 0.26 * w + 0.10 * n; float f = step(0.45, h) * near; c *= 1. - 0.16 * f * max(kfL(q.x - 0.5, 0.002, p.x), kfL(q.y - 0.5, 0.0015, p.y)); c *= 1. - 0.28 * smoothstep(0.22, 0., q.y) * kfN(q * vec2(7., 15.) + s);
      return mix(vec3(0.60, 0.58, 0.53), c, smoothstep(0., 0.010 + px, rim)); }
    if (k == 3.) { vec2 f = abs(fract(q * vec2(4., 3.)) - 0.5); c = mix(c, vec3(g), 0.10); c *= 0.86 + 0.22 * kfN(q * vec2(3.1, 2.1) + s) ; c *= 1. - 0.13 * smoothstep(0.38, 0.30, f.x) * smoothstep(0.40, 0.30, f.y); // okna prześwitują
      c *= 1. - 0.20 * max(kfL(fract(q.x * 3.) * 0.3333 - 0.16667, 0.0012, p.x), kfL(q.y - 0.52, 0.0012, p.y)); return c * (1. - 0.30 * smoothstep(0.020, 0., e - 0.007 * abs(sin((m.x < m.y ? q.y : q.x) * 44.)))); }
    if (k == 4.) { vec2 a = floor(q * vec2(4., 2.)), f = fract(q * vec2(4., 2.)) - 0.5; c = mix(c, vec3(g) * vec3(1.04, 1., 0.92), 0.08 + 0.30 * h * h); c *= (0.94 + 0.09 * kfH(a + s)) * (0.88 + 0.20 * kfN(q * vec2(15., 5.) + s * 5.)); c *= 1. - 0.22 * max(kfL(0.5 - abs(f.x), 0.004, p.x * 4.), kfL(0.5 - abs(f.y), 0.004, p.y * 2.)); return mix(c, vec3(0.55, 0.53, 0.48), step(0.55, h2) * smoothstep(0.03, 0.02, length((q - vec2(step(0.5, h), 0.)) * vec2(1., 0.6)) - 0.05 * kfN(q * 24. + s))); }
    if (k == 5.) { vec2 r = vec2(240., 150.), d = fract(q * r) - 0.5; float on = 1. - smoothstep(0.25, 0.6, max(p.x * r.x, p.y * r.y)); return c * c * 0.25 + c * 0.88 * mix(1., 1.7 * smoothstep(0.52, 0.18, length(d)), on); }
    if (k == 6.) return c * (0.90 + 0.09 * sin(q.x * 17. + 1.6 * sin(q.y * 4. + s)) + 0.06 * kfN(q * vec2(6., 3.) + s));
    c *= 0.93 + 0.10 * kfN(q * vec2(9., 5.) + s); return c * (1. - 0.18 * kfL(q.x - 0.5, 0.0015, p.x)); }
  // Górna granica jasności nocą: przygasza całą barwę naraz, więc czerwień zostaje czerwienią, a biel nie zalewa napisu.
  vec3 fotoCap(vec3 o, float night){ float m = max(o.r, max(o.g, o.b)), k = 0.30 + 0.20 * (1. - exp(-(m - 0.30) / 0.24)); return m > 0.30 ? o * mix(1., k / m, night) : o; }
  // Odbicie w szybie gabloty: niebo pod ostrym kątem i ukośna smuga, która przesuwa się z widzem.
  vec3 fotoGlass(vec3 o, vec2 zw, vec3 v, vec3 n){ float k = floor(zw.x * 0.5 + 0.002); if (k != 1. && k != 9.) return o; vec2 q = zw - 2. * floor(zw * 0.5 + 0.002); v = normalize(v); float a = 1. - abs(dot(v, n)), F = 0.045 + 0.55 * a * a * a * a, b = fract(q.x * 0.55 + q.y * 0.30 + v.x * 1.3 + 0.2), t = smoothstep(0.30, 0.34, b) * smoothstep(0.52, 0.46, b) + 0.6 * smoothstep(0.58, 0.60, b) * smoothstep(0.66, 0.64, b); return mix(o, k == 9. ? vec3(0.34, 0.31, 0.26) : uFotoSky, clamp(F * (0.55 + 0.75 * t) + 0.035 * t, 0., 1.)); }
  vec3 fotoKolor(sampler2D tY, sampler2D tC, vec2 uv, vec2 dx, vec2 dy){ float y = textureGrad(tY, uv, dx, dy).r; vec2 q = uv * vec2(1., 0.5), a = dx * vec2(1., 0.5), b = dy * vec2(1., 0.5), c = vec2(textureGrad(tC, q + vec2(0., 0.5), a, b).r, textureGrad(tC, q, a, b).r) - 0.50196;
    vec3 g = clamp(vec3(y + 1.402 * c.y, y - 0.344136 * c.x - 0.714136 * c.y, y + 1.772 * c.x), 0., 1.); return g * (g * (g * 0.305306011 + 0.682171111) + 0.012522878); }
  vec3 fotoTex(vec2 uv, vec2 dx, vec2 dy){ return fotoKolor(tFotoY, tFotoC, fotoRoll(uv), dx, dy); }`;

// Pole atlasu w uv: [lewo, dół, prawo, góra] z marginesem 1 px.
// Nieznana nazwa dostaje któryś plakat, żeby zmiana spisu nie psuła budowania miasta.
const cell = (name) => CELLS[name] ?? CELLS[PLAKATY[[...`${name}`].reduce((s, c) => s + c.charCodeAt(0), 0) % PLAKATY.length]];
export function fotoUv(name) { const [x, y, w, h] = cell(name); return [(x + 1) / ATLAS.w, 1 - (y + h - 1) / ATLAS.h, (x + w - 1) / ATLAS.w, 1 - (y + 1) / ATLAS.h]; }
// Rodzaj nośnika: papier, siatka, szyba… (opis przy fotoLook). Dopisuje do pola rodzaj i ziarno, więc przechodzi przez wszystkie funkcje rysujące.
export const LOOK = { GABLOTA: 1, PAPIER: 2, SIATKA: 3, TABLICA: 4, EKRAN: 5, PLOTNO: 6, RESZTKI: 7, FOLIA: 8, GABLOTA_DOL: 9 };
export const fotoOn = (F, kind, x = 0, z = 0) => [F[0], F[1], F[2], F[3], kind, Math.abs(Math.round(x * 7.3 + z * 13.7)) % 97];
// Składowe atrybutu aFoto w punkcie nośnika (s w prawo, t w górę, 0–1).
export const fotoAt = (F, s, t) => [F[0] + (F[2] - F[0]) * s, F[1] + (F[3] - F[1]) * t, s + 2 * (F[4] ?? 0), t + 2 * (F[5] ?? 0)];
export const NO_FOTO = [-1, -1, 0, 0];
// Wycinek o podanych proporcjach (szerokość : wysokość); fy = środek wycinka od góry, gdy obraz jest za wysoki.
export function fotoCrop(name, aspect, fy = 0.5) {
  aspect *= ATLAS.h / ATLAS.w; const [u0, v0, u1, v1] = fotoUv(name), w = u1 - u0, h = v1 - v0;
  if (w / h > aspect) { const d = w - h * aspect, l = d * (SIDE[name] ?? 0.5); return [u0 + l, v0, u1 - d + l, v1]; }
  const k = w / aspect, top = Math.min(v1, Math.max(v0 + k, v1 - h * fy + k / 2)); return [u0, top - k, u1, top];
}

// Cały obraz, gdy proporcje różnią się najwyżej o 17% (lekkie rozciągnięcie nie ucina napisów), a inaczej wycinek.
export function fotoFit(name, aspect) { const c = cell(name), k = c[2] / c[3] / aspect; return k > 0.83 && k < 1.18 ? fotoUv(name) : fotoCrop(name, aspect, MID[name]); }

// Dokłada zdjęcia do materiału, który ma już własną teksturę `map`: atrybut aFoto (u, v, położenie + 2 · rodzaj, wysokość + 2 · ziarno; patrz fotoAt), a −1 zostawia dawny obraz. night = dodatkowe światło zdjęcia po zmroku.
export function fotoPatch(sh, night = 0) {
  Object.assign(sh.uniforms, fotoUniforms, { uLamps: worldUniforms.uLamps });
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aFoto; varying vec4 vFoto;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFoto = aFoto;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vFoto; ${sh.fragmentShader.includes('uniform float uLamps') ? '' : 'uniform float uLamps;'} ${FOTO_GLSL}`)
    .replace('#include <map_fragment>', '#include <map_fragment>\nvec4 fDx = dFdx(vFoto), fDy = dFdy(vFoto); bool isFoto = uFoto > 0.5 && vFoto.x > -0.5; if (isFoto) diffuseColor = vec4(fotoLook(fotoTex(vFoto.xy, fDx.xy, fDy.xy), vFoto.zw, abs(fDx.zw) + abs(fDy.zw)), 1.);')
    .replace('#include <opaque_fragment>', `${night ? `if (isFoto) outgoingLight += diffuseColor.rgb * uLamps * ${night.toFixed(3)};\n` : ''}if (isFoto) outgoingLight = fotoGlass(outgoingLight, vFoto.zw, vViewPosition, normal);\n#include <opaque_fragment>`);
}

// Materiał samych zdjęć: przed wczytaniem atlasu nic nie rysuje, więc widać to, co jest za nim.
let shared;
export function fotoMaterial() {
  if (shared) return shared;
  shared = new THREE.MeshLambertMaterial();
  shared.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, fotoUniforms, { uLamps: worldUniforms.uLamps });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aFoto; attribute float aBlask; varying vec4 vFoto; varying float vBlask;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFoto = aFoto; vBlask = aBlask;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vFoto; varying float vBlask; uniform float uLamps; ${FOTO_GLSL}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nbool pusta = uFoto < 0.5; if (pusta && floor(vFoto.z * 0.5 + 0.002) != 9.) discard; if (pusta) diffuseColor.rgb = vec3(0.62, 0.63, 0.61); else diffuseColor.rgb = fotoLook(fotoTex(vFoto.xy, dFdx(vFoto.xy), dFdy(vFoto.xy)), vFoto.zw, fwidth(vFoto.zw));')
      .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * (vBlask > 1.5 ? vBlask - 2. : vBlask * (0.06 + uLamps)); if (vBlask < 1.5 && vBlask > 0.01) outgoingLight = fotoCap(outgoingLight, uLamps); outgoingLight = fotoGlass(outgoingLight, vFoto.zw, vViewPosition, normal);\n#include <opaque_fragment>');
  };
  return shared;
}
// Zbiera zdjęcia w jedną siatkę. Punkty [x, y, z] w metrach świata w kolejności: lewy dół, prawy dół, prawa góra, lewa góra, patrząc z przodu.
// glow: światło własne po zmroku (0 zwykły papier, 0,35 oświetlona ściana, 0,8 podświetlana gablota). Wartość 2 + x świeci zawsze z siłą x, także w dzień: do podziemi.
export class FotoBuilder {
  constructor() { this.p = []; this.n = []; this.f = []; this.g = []; }
  quad(P, N, F, glow = 0) { const U = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (const i of [0, 1, 2, 0, 2, 3]) { this.p.push(...P[i]); this.n.push(...N); this.f.push(...fotoAt(F, ...U[i])); this.g.push(glow); } }
  mesh(name, at = 300) {
    const g = new THREE.BufferGeometry(); for (const [k, d, s] of [['position', this.p, 3], ['normal', this.n, 3], ['aFoto', this.f, 4], ['aBlask', this.g, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, s)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, fotoMaterial()); m.name = name; m.receiveShadow = true; m.boundingSphere = g.boundingSphere; m.userData.lod = { at, near: g, far: null }; return m;
  }
}

// Skleja jednokanałowe obrazy w jedną teksturę. części: [tekstura, wycinek źródła od dołu, miejsce od dołu], oba jako [dół, wysokość] w ułamku.
function sklej(renderer, w, h, czesci) {
  const cel = new THREE.WebGLRenderTarget(w, h, { format: THREE.RedFormat, type: THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 8 });
  const mat = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, z: { value: new THREE.Vector2() }, na: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vUv; uniform vec2 z, na; void main(){ vUv = vec2(uv.x, z.x + uv.y * z.y); gl_Position = vec4(position.x, (na.x + uv.y * na.y) * 2. - 1., 0., 1.); }', fragmentShader: 'varying vec2 vUv; uniform sampler2D t; void main(){ gl_FragColor = vec4(textureLod(t, vUv, 0.).r, 0., 0., 1.); }' });
  const siatka = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), scena = new THREE.Scene(), kamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); siatka.frustumCulled = false; scena.add(siatka);
  const dawny = renderer.getRenderTarget(), cienie = renderer.shadowMap.autoUpdate, czysc = renderer.autoClear; renderer.shadowMap.autoUpdate = false; renderer.autoClear = false; renderer.setRenderTarget(cel);
  czesci.forEach(([t, z, na], i) => { cel.texture.generateMipmaps = i === czesci.length - 1; mat.uniforms.t.value = t; mat.uniforms.z.value.set(...z); mat.uniforms.na.value.set(...na); renderer.render(scena, kamera); });
  renderer.setRenderTarget(dawny); renderer.shadowMap.autoUpdate = cienie; renderer.autoClear = czysc; siatka.geometry.dispose(); mat.dispose(); return cel.texture;
}

// Wczytuje atlas po uruchomieniu gry; bez plików zostaje grafika z kodu.
export async function loadFoto(renderer) {
  const load = async (file, mip = true) => {
    const res = await fetch(`${import.meta.env.BASE_URL}img/${file}`); if (!res.ok) throw new Error(`${file}: ${res.status}`);
    const img = await createImageBitmap(await res.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    const t = new THREE.Texture(img); Object.assign(t, { format: THREE.RedFormat, flipY: false, anisotropy: mip ? 8 : 1, minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, generateMipmaps: mip, needsUpdate: true });
    t.onUpdate = () => { t.onUpdate = null; img.close(); }; // kopia w pamięci karty wystarcza
    await new Promise(requestAnimationFrame); renderer.initTexture(t); return t;
  };
  try {
    const y = await load('grafiki-y.webp'), c = await load('grafiki-c.webp');
    fotoUniforms.tFotoY.value = y; fotoUniforms.tFotoC.value = c; fotoUniforms.uFoto.value = 1;
    const T = []; for (const f of ['towary-y', 'witryny-y', 'towary-c', 'witryny-c']) T.push(await load(`${f}.webp`, false));
    const d = PLAKATY_ATLAS.h / TOWAR_ATLAS.h, g = 1 - d, klatka = () => new Promise(requestAnimationFrame), { w, h } = TOWAR_ATLAS; await klatka();
    fotoUniforms.tTowarY.value = sklej(renderer, w, h, [[T[0], [0, 1], [d, g]], [T[1], [0, 1], [0, d]]]); await klatka(); // barwa: Cb w górnej połowie, Cr w dolnej, w każdej towar nad plakatami
    fotoUniforms.tTowarC.value = sklej(renderer, w / 2, h, [0.5, 0].flatMap((p) => [[T[2], [p, 0.5], [p + d / 2, g / 2]], [T[3], [p, 0.5], [p, d / 2]]])); T.forEach((t) => t.dispose());
    const t0 = performance.now(), rise = () => { const k = Math.min(1, (performance.now() - t0) / 700); fotoUniforms.uTowar.value = k; if (k < 1) requestAnimationFrame(rise); }; rise(); // łagodnie, żeby wnętrza nie mignęły
  } catch (e) { console.warn('Grafiki:', e.message); }
}
