import * as THREE from 'three';
import { NOISE } from './noise.js';
import { TEX, MALE, TEX_GLSL, MALE_GLSL, texUniforms, maleUniforms } from './textures.js';
import { worldUniforms } from './shared.js';

// Faktura przedmiotów: ławek, parasoli, koszy, znaków, mebli i detali landmarków. Kolor zostaje w wierzchołkach, a materiał jest schowany w tej samej liczbie:
// mat('drewno', r, g, b) zwraca barwę z ujemnym r, z której shader odczytuje rodzaj, kierunek słojów i los deski. Dzięki temu nie ma nowego atrybutu,
// więc geometrie z materiałem i bez niego dalej się łączą. Barwa bez materiału dostaje delikatny lakier.
// Kolumny: warstwa tekstury, siła jasności, wypukłość, gładkość 0…1, odbicie na wprost (0,04 farba i plastik, 0,3–0,5 goły metal).
const small = (name) => MALE[name] ?? -1, big = (name) => -2 - TEX[name]; // ujemne od −2 w dół: warstwa wspólna z ulicą i ścianami, −1: brak pliku
const KINDS = {
  zwykly:    [small('metal-malowany'), 1.10, 0.15, 0.30, 0.03],
  lakier:    [small('metal-malowany'), 1.90, 0.40, 0.55, 0.04],
  stal:      [small('stal'), 1.40, 0.20, 0.72, 0.34],
  ocynk:     [small('ocynk'), 1.60, 0.20, 0.50, 0.22],
  zeliwo:    [small('zeliwo'), 1.50, 0.60, 0.42, 0.05],
  rdza:      [small('rdza'), 1.00, 0.50, 0.10, 0.03],
  plastik:   [small('plastik'), 1.30, 0.30, 0.45, 0.04],
  guma:      [small('guma'), 0.80, 0.40, 0.15, 0.03],
  drewno:    [small('drewno'), 1.70, 0.45, 0.18, 0.03],
  olejne:    [small('drewno-malowane'), 1.10, 0.45, 0.35, 0.04],
  sklejka:   [small('sklejka'), 1.10, 0.25, 0.20, 0.03],
  gres:      [small('gres'), 1.10, 0.20, 0.55, 0.04],
  plotno:    [small('plotno'), 1.20, 0.50, 0.00, 0.02],
  wiklina:   [small('wiklina'), 1.00, 0.80, 0.15, 0.03],
  papier:    [small('papier'), 1.20, 0.25, 0.05, 0.02],
  blacha:    [small('blacha'), 1.20, 0.40, 0.50, 0.12],
  skora:     [small('skora'), 0.80, 0.45, 0.30, 0.04],
  beton:     [big('beton'), 0.75, 0.45, 0.05, 0.02],
  lany:      [small('beton-gladki'), 1.10, 0.45, 0.08, 0.02],
  granit:    [big('granit'), 0.75, 0.30, 0.25, 0.03],
  kamien:    [big('kamien'), 0.80, 0.40, 0.10, 0.02],
  tynk:      [big('tynk'), 0.75, 0.40, 0.03, 0.02],
  cegla:     [big('cegla'), 0.80, 0.50, 0.05, 0.02],
  braz:      [small('stal'), 0.35, 0.05, 0.85, 0.55], // gładki, złocisty brąz rzeźby: poza zakresem kurzu i zacieków
};
const NAMES = Object.keys(KINDS), ID = Object.fromEntries(NAMES.map((k, i) => [k, i])), tint = new THREE.Color();
if (NAMES.length > 32) throw new Error('przedmioty.js: najwyżej 32 materiały, bo tyle mieści kod w kolorze');

// Barwa z materiałem: liczby liniowe jak w paint() albo zapis '#rrggbb' lub 0xrrggbb jak w rzezbiarz.js. Mnóż barwę przed wywołaniem, nie po nim.
export const mat = (name, r, g = r, b = r) => {
  if (!(name in ID)) throw new Error(`przedmioty.js: nieznany materiał ${name}`);
  if (typeof r === 'string' || r > 4) [r, g, b] = tint.set(r).toArray();
  return [-(ID[name] * 4 + r), g, b];
};
export const matColor = (name, ...c) => new THREE.Color(...mat(name, ...c));
// Część, której nie barwi instanceColor (np. koła przy barwionej ramie): bit 9 kodu.
export const staly = ([r, g, b]) => [(r < 0 ? r : -r) - 4 * 512, g, b];
export const shade = ([r, g, b], k) => [r < 0 ? 4 * Math.ceil(r / 4) - plain(r) * k : r * k, g * k, b * k]; // ta sama powierzchnia, jaśniejsza lub ciemniejsza
export const plain = (r) => (r < 0 ? -r - 4 * Math.floor(-r / 4) : r); // sama barwa, dla kodu czytającego kolory poza shaderem

// Cały model z jednego materiału: części, które mają już własny, oraz świecące (r > 2) zostają bez zmian.
export const made = (name, g) => { const c = g.attributes.color, a = c.array, k = ID[name] * 4; if (!(name in ID)) throw new Error(`przedmioty.js: nieznany materiał ${name}`); for (let i = 0; i < a.length; i += c.itemSize) if (a[i] >= 0 && a[i] <= 2) a[i] = -(k + a[i]); return g; };

// Ten sam model z samą barwą, dla materiałów bez withMaterial() (gotowe.js).
export const goly = (g) => { const a = g.attributes.color.array; for (let i = 0; i < a.length; i += g.attributes.color.itemSize) a[i] = plain(a[i]); return g; };

// Dopisuje do barwy kierunek słojów (najdłuższy bok części: 1 = x, 2 = y, 3 = z) i los 0…3, żeby sąsiednie deski się różniły. Wywołuje to paint().
let turn = 0;
export function grain(g, r) {
  if (r >= 0) return r;
  g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3()), axis = s.y >= s.x && s.y >= s.z ? 2 : s.x >= s.z ? 1 : 3; turn = (turn + 1) % 4;
  return r - 4 * 32 * (axis + 4 * turn);
}

const F = (i) => NAMES.map((k) => { const v = KINDS[k][i]; return i ? v.toFixed(3) : String(v); }).join(', '), N = NAMES.length;
const HEAD = `
  varying vec3 oP, oN; varying float oK; uniform vec3 uSkyTop, uSkyLow; ${NOISE} ${TEX_GLSL} ${MALE_GLSL}
  const int O_L[${N}] = int[${N}](${F(0)}); const vec4 O_S[${N}] = vec4[${N}](${NAMES.map((k) => `vec4(${KINDS[k].slice(1).map((v) => v.toFixed(3)).join(', ')})`).join(', ')});
  float oSmooth = 0., oBare = 0.;`;
const VERT = `#include <color_vertex>
  { float code = color.r < 0. ? floor(-color.r * 0.25) : 0.; oK = code; oP = position; oN = normal;
    #ifdef USE_INSTANCING
      oP *= vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); 
      #ifndef RUCHOMY
        oP.xz += fract(instanceMatrix[3].xz * vec2(0.731, 0.417)) * 6.; // każda sztuka ma inny fragment tekstury
      #endif
    #endif
    if (color.r < 0.) { vColor.r = -color.r - code * 4.;
      #ifdef USE_INSTANCING_COLOR
        if (code > 511.5) vColor.gb = color.gb; else vColor.r *= instanceColor.r;
      #endif
    } }`;
// Tekstura leży na ścianach pionowych wzdłuż ich własnego kierunku, a na poziomych w osiach x i z. Kierunek na obłych przedmiotach zmienia się co 1/16 obrotu,
// więc wystarcza jeden odczyt, a wzór nigdzie się nie rozciąga.
const COLOR = `#include <color_fragment>
  { vec3 dx = dFdx(oP), dy = dFdy(oP); float px = max(length(dx), length(dy)), on = texOn() * maleOn(); int code = int(oK + 0.5), id = code & 31, axis = (code >> 5) & 3, lot = (code >> 7) & 3; vec4 S = O_S[id];
    oSmooth = code > 0 ? S.z : 0.; oBare = S.w; float k = 1. + (nVal(oP.xz * 1.7 + oP.y * 1.3) - 0.5) * 0.10 * (1. - smoothstep(0.1, 0.4, px));
    if (code > 0 && on > 0. && px < 0.30 && O_L[id] != -1) { // sam kolor obsługuje brud() z tworzywo.js
      vec3 T = vec3(1., 0., 0.), B = vec3(0., 0., 1.);
      if (abs(oN.y) < 0.7071) { float a = floor(atan(oN.z, oN.x) * 2.546479 + 0.5) * 0.3926991; T = vec3(-sin(a), 0., cos(a)); B = vec3(0., 1., 0.); if (axis == 2) { T = B; B = vec3(-sin(a), 0., cos(a)); } }
      else if (axis == 3) { T = vec3(0., 0., 1.); B = vec3(1., 0., 0.); }
      vec2 uv = vec2(dot(oP, T), dot(oP, B)), gx = vec2(dot(dx, T), dot(dx, B)), gy = vec2(dot(dy, T), dot(dy, B)), shift = vec2(float(lot) * 0.37, float(lot) * 0.59);
      vec4 t = O_L[id] >= 0 ? maleAt(O_L[id], uv, shift, gx, gy) : texAt(-2 - O_L[id], uv, shift, gx, gy);
      float near = 1. - smoothstep(0.10, 0.30, px); k *= mix(1., t.x, S.x * on * near); oSmooth *= mix(1., clamp(1.55 - 1.1 * t.w, 0.35, 1.5), on);
      if (code > 31 && (id == ${ID.drewno} || id == ${ID.olejne})) k *= 0.84 + 0.30 * fract(float(lot) * 0.37 + 0.2);
      if ((id >= ${ID.lakier} && id <= ${ID.guma}) || id == ${ID.blacha}) { // kurz i zacieki: ciemną farbę rozjaśniają, jasną przyciemniają
        float side = axis == 2 ? uv.y : uv.x, run = abs(oN.y) < 0.7071 ? smoothstep(0.50, 0.95, nVal(vec2(side * 16. + 3., oP.y * 1.3))) * smoothstep(0.25, 0.75, nVal(vec2(side * 2.7, oP.y * 2.1 + 5.))) : 0.8 * nVal(oP.xz * 5.);
        float spot = smoothstep(0.55, 0.85, nVal(uv * 6.3 + 9.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.27, 0.25, 0.22), on * near * (0.24 * run + 0.12 * spot)); }
      if (uTex > 1.5 && px < 0.02) { vec3 n = normalize(vNormal), pu = dFdx(-vViewPosition), pv = dFdy(-vViewPosition), ru = cross(pv, n), rv = cross(n, pu); float det = dot(pu, ru);
        if (abs(det) > 1e-12) kwBump = ((dot(t.yz, gx) * ru + dot(t.yz, gy) * rv) / det) * mat3(viewMatrix) * S.y * on * (1. - smoothstep(0.004, 0.02, px)); }
    }
    if (code > 0) { float low = 1. - smoothstep(0.02, 0.10 + 0.22 * nVal(oP.xz * 6. + 3.), oP.y); k *= 1. - 0.26 * low * step(-0.01, oP.y); } // kurz i zacieki od ziemi
    if (id == ${ID.drewno}) { float old = smoothstep(0.35, 0.75, nVal(oP.xz * 2.3 + float(lot) * 5.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.40, 0.40, 0.20))), 0.40 * old); } // drewno na dworze szarzeje płatami
    diffuseColor.rgb *= k; }`;
// Połysk: niebo i słońce, a pod ziemią oprawy, odbite w lakierze, stali i plastiku. Bez tego metal i drewno różniłyby się tylko barwą.
export const SHINE = `if (oSmooth > 0.02) { vec3 V = normalize(cameraPosition - kwP), R = reflect(-V, kwN); float g = min(oSmooth, 1.), f = oBare + (1. - oBare) * pow(1. - max(dot(kwN, V), 0.), 5.) * g, soft = mix(0.9, 0.12, g);
    vec3 around = kwBelow(kwP) ? kwUCol.rgb * (0.12 + 1.9 * kwMirror(kwP, R, 2.2)) : mix(uSkyLow * 0.30, mix(uSkyLow, uSkyTop, smoothstep(0., 0.7, R.y)), smoothstep(-soft, soft, R.y)) * kwSky; outgoingLight += around * f * g * (oBare > 0.1 ? diffuseColor.rgb * 1.6 : vec3(1.));
    #if NUM_DIR_LIGHTS > 0
      float p = exp2(2. + 6. * g); outgoingLight += directLight.color * f * g * (p + 8.) * 0.0398 * pow(max(dot(geometryNormal, normalize(directLight.direction + geometryViewDir)), 0.), p) * max(dot(geometryNormal, directLight.direction), 0.);
    #endif
  }
  #include <opaque_fragment>`;

// Dokłada fakturę do shadera Lambert z kolorem w wierzchołkach. Wołać na początku onBeforeCompile, bo zamienia te same znaczniki co reszta kodu.
export function withMaterial(sh) {
  Object.assign(sh.uniforms, texUniforms, maleUniforms, { uSkyTop: worldUniforms.uSkyTop, uSkyLow: worldUniforms.uSkyLow });
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 oP, oN; varying float oK;').replace('#include <color_vertex>', VERT);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>${HEAD}`).replace('#include <color_fragment>', COLOR).replace('#include <opaque_fragment>', SHINE);
}

// Materiał rzeczy, które jeżdżą lub spadają (pociągi, wózki, deski): faktura trzyma się przedmiotu, a nie miejsca na mapie, więc wszystkie sztuki mają ten sam jej fragment.
// `dalej` dopisuje własne zmiany w shaderze; woła się je przed fakturą, więc kod dodany po <color_fragment> widzi już gotową barwę i oSmooth.
export function ruchomy(key, params = {}, dalej = null) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...params }); m.defines = { RUCHOMY: 1 };
  m.onBeforeCompile = (sh) => { dalej?.(sh); withMaterial(sh); }; m.customProgramCacheKey = () => `ruchomy ${key}`; return m;
}
// Barwa w wierzchołkach dla geometrii bez niej, np. do materiału z własnym `color`.
export const okryj = (g, ...c) => { const [r, gg, b] = c, a = new Float32Array(g.attributes.position.count * 3), k = grain(g, r); for (let i = 0; i < a.length; i += 3) a.set([k, gg, b], i); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
