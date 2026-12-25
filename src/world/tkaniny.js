import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOISE } from './noise.js';
import { MALE, TEX_GLSL, MALE_GLSL, texUniforms, maleUniforms } from './textures.js';

// Ogródek z płóciennym parasolem i drewnianymi krzesłami oraz płótno markiz dla shopfront.js.
// aK opisuje powierzchnię: [rodzaj, u, v w metrach, szew 0…1 między żebrami]. Kolor instancji barwi tylko płótno; wcześniej barwił też krzesła i stolik.
const METAL = 0, WOOD = 1, CLOTH = 2, TOP = 3, { sin, cos, PI } = Math;
const put = (g, kind, [r, gg, b], uv) => {
  g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, p = g.attributes.position, c = new Float32Array(n * 3), k = new Float32Array(n * 4), was = g.attributes.aK;
  for (let i = 0; i < n; i++) { c.set([r, gg, b], i * 3); if (was) for (let j = 0; j < 4; j++) k[i * 4 + j] = was.array[i * 4 + j]; else k.set([kind, ...(uv ? uv(p.getX(i), p.getY(i), p.getZ(i)) : [0, 0]), 0], i * 4); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aK', new THREE.BufferAttribute(k, 4)); g.deleteAttribute('uv'); return g;
};
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), cyl = (a, b, h, n, x, y, z) => new THREE.CylinderGeometry(a, b, h, n).translate(x, y, z);

// Czasza: osiem klinów napiętych między żebrami. Płótno zwisa pośrodku klina, tym mocniej, im bliżej brzegu, a falbana faluje.
function canopy() {
  const N = 8, U = 4, V = 4, R = 1.45, TOPY = 2.80, RIM = 2.30, out = [];
  const rib = (i, t) => { const a = ((i + 0.5) / N) * 2 * PI, r = 0.04 + (R - 0.04) * t; return [cos(a) * r, sin(a) * r]; };
  const at = (i, w, t) => { const [ax, az] = rib(i, t), [bx, bz] = rib(i + 1, t), bow = 4 * w * (1 - w); return [ax + (bx - ax) * w, TOPY - (TOPY - RIM) * t ** 1.12 - 0.055 * bow * t * t, az + (bz - az) * w]; };
  const sheet = (rows, point, uv) => {
    for (let i = 0; i < N; i++) {
      const p = [], k = [], ix = []; for (let j = 0; j <= rows; j++) for (let q = 0; q <= U; q++) { const w = q / U, t = j / rows; p.push(...point(i, w, t)); k.push(CLOTH, ...uv(i, w, t), w); }
      for (let j = 0; j < rows; j++) for (let q = 0; q < U; q++) { const a = j * (U + 1) + q, b = a + 1, c = a + U + 1, d = c + 1; ix.push(a, b, c, b, d, c); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 4)); g.setIndex(ix); g.computeVertexNormals(); out.push(put(g, CLOTH, [1, 1, 1]));
    }
  }, wide = 2 * R * sin(PI / N);
  sheet(V, at, (i, w, t) => [i * 3 + (w - 0.5) * wide * t, t * 1.53]);
  sheet(1, (i, w, t) => { const [x, y, z] = at(i, w, 1), k = 1 + 0.012 * sin(w * 4 * PI) * t; return [x * k, y - t * (0.15 + 0.012 * cos(w * 2 * PI)), z * k]; }, (i, w, t) => [i * 3 + (w - 0.5) * wide, 1.53 + t * 0.16]);
  return out;
}

export function cafeGeometry() {
  const pale = [0.60, 0.55, 0.46], wood = [0.36, 0.235, 0.135], iron = [0.055, 0.057, 0.06], pole = [0.42, 0.30, 0.18];
  const chair = (k) => {
    const turn = (g) => g.translate(0.72, 0, 0).rotateY((k * PI) / 2 + PI / 4), slat = (g, along, across, id) => turn(put(g, WOOD, wood, (x, y, z) => [(along === 'x' ? x : z) + 7 * (k * 6 + id), across === 'x' ? x : across === 'y' ? y : z]));
    return [ // siedzisko z czterech listew i oparcie z dwóch na metalowym stelażu; wysokości i miejsca takie jak wcześniej, bo siedzą na nich goście
      ...[-0.15, -0.05, 0.05, 0.15].map((x, i) => slat(box(0.084, 0.022, 0.40, x, 0.4565, 0), 'z', 'x', i)), ...[0.66, 0.82].map((y, i) => slat(box(0.018, 0.095, 0.40, 0.205, y, 0), 'z', 'y', 4 + i)),
      ...[-0.18, 0.18].flatMap((z) => [turn(put(box(0.022, 0.445, 0.022, -0.17, 0.2225, z), METAL, iron)), turn(put(box(0.022, 0.88, 0.022, 0.19, 0.44, z), METAL, iron)), turn(put(box(0.36, 0.02, 0.02, 0.01, 0.436, z), METAL, iron))])];
  };
  return mergeGeometries([put(cyl(0.38, 0.38, 0.03, 20, 0, 0.74, 0), TOP, pale, (x, y, z) => [x, z]), put(cyl(0.386, 0.386, 0.014, 20, 0, 0.728, 0), METAL, iron), put(cyl(0.024, 0.024, 2.56, 8, 0, 1.28, 0), WOOD, pole, (x, y, z) => [y, x + z]), put(cyl(0.22, 0.25, 0.06, 14, 0, 0.03, 0), METAL, [0.20, 0.20, 0.20]), ...canopy(), ...[0, 1, 2, 3].flatMap(chair)]);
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
    #endif
    #ifdef USE_INSTANCING_COLOR
      if (aK.x < 1.5 || aK.x > 2.5) vColor.rgb = color.rgb; // drewno, metal i blat mają własną barwę
    #endif`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vK; varying float vS; ${NOISE} ${TEX_GLSL} ${MALE_GLSL} ${CLOTH_GLSL}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      int mk = int(vK.x + 0.5); { vec2 q = vK.yz, qx = dFdx(q), qy = dFdy(q); float px = max(length(qx), length(qy)), seam = fwidth(vK.w), on = texOn() * maleOn();
        if (mk == ${CLOTH}) {${photo('plotno', 0.9)} diffuseColor.rgb *= 0.88 * plotno(q, vS, min(px, 0.2)); diffuseColor.rgb *= 1. - 0.22 * (1. - smoothstep(0.006, 0.014 + seam, min(vK.w, 1. - vK.w))) * (1. - smoothstep(0.05, 0.2, seam)); diffuseColor.rgb *= mix(1., 0.86, smoothstep(1.2, 1.69, q.y) * nVal(vec2(q.x * 7., vS * 40.))); } // szew na żebrze i przybrudzony brzeg
        else if (mk == ${WOOD}) {${photo('drewno', 1)} float dull = ${MALE.drewno === undefined ? '1.' : '1. - 0.8 * on'}, n = nVal(vec2(q.x * 5., q.y * 170.) + vS * 60.), g = nVal(vec2(q.x * 1.6, q.y * 46.) + vS * 20.), tone = nHash(vec2(floor(q.x / 7. + 0.5), vS * 91.)); diffuseColor.rgb *= (0.74 + 0.42 * vS) * (0.86 + 0.28 * tone); diffuseColor.rgb *= 1. + (g - 0.5) * 0.40 * dull * (1. - smoothstep(0.004, 0.012, px)) + (n - 0.5) * 0.36 * dull * (1. - smoothstep(0.0012, 0.004, px)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.333))) * 1.15, 0.25 * tone); } // matowe, miejscami spłowiałe
        else if (mk == ${TOP}) {${photo('gres', 0.9)} diffuseColor.rgb *= 1. + (nVal(q * 22. + vS * 50.) - 0.5) * 0.12 * (1. - smoothstep(0.01, 0.04, px)); } }`)
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${clothThrough(`mk == ${CLOTH}`)}`);
};
