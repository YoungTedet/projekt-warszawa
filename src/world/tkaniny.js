import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOISE } from './noise.js';
import { isFine } from './parts.js';
import { MALE, TEX_GLSL, MALE_GLSL, texUniforms, maleUniforms } from './textures.js';

// Czasze parasoli w ogródkach (meble: ogrodek.js) oraz płótno markiz dla shopfront.js.
// aK opisuje płótno: [rodzaj, u, v w metrach, szew 0…1 między żebrami]. Barwę daje instancja.
const CLOTH = 2, { sin, cos, exp, abs, max, PI } = Math;
// 0: okrągły z falbaną, 1: kwadratowy z daszkiem wentylacyjnym. sag: zwis płótna pośrodku klina, val: długość falbany.
export const OPEN = [{ N: 8, R: 1.45, top: 2.80, rim: 2.30, pow: 1.12, sag: 0.055, val: 0.15 }, { N: 8, R: 1.30, top: 2.80, rim: 2.27, pow: 1.04, sag: 0.035, val: 0.17, square: true }];
export function ribPoint(kind, i, t) { const S = OPEN[kind], a = ((i + (S.square ? 0 : 0.5)) / S.N) * 2 * PI, r = 0.04 + (S.R / (S.square ? max(abs(cos(a)), abs(sin(a))) : 1) - 0.04) * t; return [cos(a) * r, S.top - (S.top - S.rim) * t ** S.pow, sin(a) * r]; }

// Kliny napięte między żebrami. Płótno zwisa pośrodku klina, tym mocniej, im bliżej brzegu, a falbana faluje. Wersja dokładna (parts.js) ma ten sam kształt z gęstszą siatką,
// zmarszczkami przy żebrach i daszkiem na szczycie.
export function canopyGeometry(kind) {
  if (kind === 2) return closed(); const S = OPEN[kind], { N, R } = S, f = isFine(), U = f ? 12 : 4, V = f ? 12 : 4, out = [];
  const at = (i, w, t) => {
    const [ax, ay, az] = ribPoint(kind, i, t), [bx, , bz] = ribPoint(kind, i + 1, t), bow = 4 * w * (1 - w), k = f ? 1 - 0.010 * bow * t : 1;
    const fold = f ? 0.0045 * t * sin(t * 23 + i * 2.1) * (exp(-w * 9) + exp((w - 1) * 9)) * bow * 3 + 0.004 * sin(w * 19 + i) * exp(-t * 6) * bow : 0;
    return [(ax + (bx - ax) * w) * k, ay - S.sag * bow * t * t + fold, (az + (bz - az) * w) * k];
  };
  const sheet = (rows, point, uv) => { for (let i = 0; i < N; i++) out.push(cloth(rows, U, (w, t) => point(i, w, t), (w, t) => uv(i, w, t))); };
  const wide = 2 * R * sin(PI / N), long = R + 0.08, q = f ? 6 : 1;
  sheet(V, at, (i, w, t) => [i * 3 + (w - 0.5) * wide * t, t * long]);
  sheet(q, (i, w, t) => { const [x, y, z] = at(i, w, 1), k = 1 + (0.010 * sin(w * 4 * PI) + (f ? 0.007 * sin(w * 9 * PI + i * 1.9) : 0)) * t; return [x * k, y - t * (S.val + (S.square ? 0.004 : 0.012) * cos(w * 2 * PI)), z * k]; }, (i, w, t) => [i * 3 + (w - 0.5) * wide, long + t * 0.16]);
  if (f) { // daszek nad otworem wentylacyjnym
    const r = S.square ? 0.26 : 0.24, k = (i, w, t) => { const [ax, , az] = ribPoint(kind, i, t * r), [bx, , bz] = ribPoint(kind, i + 1, t * r), s = 1.16; return [(ax + (bx - ax) * w) * s, S.top + 0.035 - (S.top - S.rim) * (t * r) ** S.pow * 0.86 - 0.008 * sin(w * PI) * t, (az + (bz - az) * w) * s]; };
    sheet(4, k, (i, w, t) => [i * 3 + 1 + (w - 0.5) * wide * t * r, t * long * r]); sheet(1, (i, w, t) => { const [x, y, z] = k(i, w, 1); return [x, y - 0.03 * t, z]; }, (i, w, t) => [i * 3 + 1 + (w - 0.5) * wide * r, long * r + t * 0.03]);
  }
  return mergeGeometries(out);
}
// Złożony parasol: płótno w fałdach wokół masztu, spięte paskiem.
function closed() {
  const f = isFine(), U = f ? 10 : 2, V = f ? 18 : 6, N = 8, out = [], r = (t) => 0.035 + 0.075 * t ** 0.7 + 0.03 * t * t - 0.045 * exp(-(((t - 0.56) / 0.07) ** 2));
  for (let i = 0; i < N; i++) out.push(cloth(V, U, (w, t) => { const fold = 1 + 0.34 * t * (cos(w * 2 * PI) + 0.35 * cos(w * 4 * PI + i)) * (1 - 0.6 * exp(-(((t - 0.56) / 0.08) ** 2))), a = ((i + w + 0.12 * sin(t * 5 + i * 2)) / N) * 2 * PI, k = r(t) * fold; return [cos(a) * k, 2.78 - 1.42 * t - 0.03 * t * sin(i * 2.7 + w * 3), sin(a) * k]; }, (w, t) => [i * 3 + (w - 0.5) * 0.9 * t, t * 1.4]));
  return mergeGeometries(out);
}
function cloth(rows, cols, point, uv) {
  const p = [], k = [], ix = []; for (let j = 0; j <= rows; j++) for (let q = 0; q <= cols; q++) { const w = q / cols, t = j / rows; p.push(...point(w, t)); k.push(CLOTH, ...uv(w, t), w); }
  for (let j = 0; j < rows; j++) for (let q = 0; q < cols; q++) { const a = j * (cols + 1) + q, b = a + 1, c = a + cols + 1, d = c + 1; ix.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 4)); g.setIndex(ix); g.computeVertexNormals();
  const o = g.toNonIndexed(); o.setAttribute('color', new THREE.BufferAttribute(new Float32Array(o.attributes.position.count * 3).fill(1), 3)); return o;
}

// Płótno. p: położenie w metrach wzdłuż wątku i osnowy, s: los, px: piksel w metrach. Zwraca mnożnik barwy: splot, zgrubienia nitek, plamy i spłowienie; każdy wzór gaśnie, zanim zrówna się z pikselem.
export const CLOTH_GLSL = `
  vec3 plotno(vec2 p, float s, float px){
    float k = 1. + 0.16 * sin(p.x * 2513.) * sin(p.y * 2513.) * (1. - smoothstep(0.0004, 0.0011, px)); // nitka co 2,5 mm
    k *= 1. + ((nVal(vec2(p.x * 240., p.y * 13. + s * 9.)) + nVal(vec2(p.x * 13., p.y * 240. + s * 5.))) * 0.5 - 0.5) * 0.24 * (1. - smoothstep(0.0012, 0.0036, px));
    float a = nVal(p * 2.7 + s * 31.), b = nVal(p * 9. + s * 17.); k *= 1. + ((a - 0.5) * 0.20 + (b - 0.5) * 0.10) * (1. - smoothstep(0.03, 0.10, px)); return k * mix(vec3(1.), vec3(1.03, 1., 0.95), a); }`;
// Światło, które przeszło przez płótno, widziane od spodu: barwa nasyca się po drodze. Cień sprawdzamy po drugiej stronie, bo od spodu płótno zasłania samo siebie.
export const clothThrough = (when) => `
  if (${when}) { vec3 thru = diffuseColor.rgb * mix(vec3(1.), diffuseColor.rgb, 0.45), back = -kwN; reflectedLight.indirectDiffuse += thru * kwSkyLight.rgb * kwSky * 0.10 * max(back.y, 0.);
    #if NUM_DIR_LIGHTS > 0
      float face = dot(back, kwSunDir.xyz); if (face > 0. && kwSunDir.w < 0.5) { float lt = 1.;
        #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1 && defined( SHADOWMAP_TYPE_PCF )
          if (receiveShadow) { vDirectionalShadowCoord[0] = kwMatA * vec4(kwP + back * 0.14, 1.); vDirectionalShadowCoord[1] = kwMatB * vec4(kwP + back * 0.06, 1.); lt = kwSun(back); }
        #endif
        reflectedLight.directDiffuse += directionalLights[0].color * lt * thru * face * RECIPROCAL_PI * 0.55; }
    #endif
  }`;

// Zdjęcie materiału na wzór z kodu: jasność i nachylenie. Bez pliku (−1) zostaje sam wzór.
const photo = (name, str) => (MALE[name] === undefined ? '' : ` if (on > 0. && px < 0.1) diffuseColor.rgb *= mix(1., maleAt(${MALE[name]}, q, vec2(vS * 7.3, vS * 3.1), qx, qy).x, ${str.toFixed(2)} * on);`);
export const cafeMaterial = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
cafeMaterial.customProgramCacheKey = () => 'ogrodek';
cafeMaterial.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, texUniforms, maleUniforms);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aK; varying vec4 vK; varying float vS;').replace('#include <color_vertex>', `#include <color_vertex>
    vK = aK; vS = 0.;
    #ifdef USE_INSTANCING
      vS = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
    #endif`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vK; varying float vS; ${NOISE} ${TEX_GLSL} ${MALE_GLSL} ${CLOTH_GLSL}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      int mk = int(vK.x + 0.5); { vec2 q = vK.yz, qx = dFdx(q), qy = dFdy(q); float px = max(length(qx), length(qy)), seam = fwidth(vK.w), on = texOn() * maleOn();
        if (mk == ${CLOTH}) {${photo('plotno', 0.9)} diffuseColor.rgb *= 0.88 * plotno(q, vS, min(px, 0.2)); diffuseColor.rgb *= 1. - 0.22 * (1. - smoothstep(0.006, 0.014 + seam, min(vK.w, 1. - vK.w))) * (1. - smoothstep(0.05, 0.2, seam)); diffuseColor.rgb *= mix(1., 0.86, smoothstep(1.2, 1.69, q.y) * nVal(vec2(q.x * 7., vS * 40.))); } }`) // szew na żebrze i przybrudzony brzeg
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${clothThrough(`mk == ${CLOTH}`)}`);
};
