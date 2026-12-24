import * as THREE from 'three';
import { worldUniforms } from './shared.js';
import { SIZE, CELLS, SIDE, MID } from '../data/grafiki.js';

// Zdjęcia i plakaty reklamowe (obrazy z AI, spis w docs/grafiki.md) w jednym atlasie dla całej gry.
// Atlas leży w dwóch teksturach jednokanałowych: jasność 4096² i barwa 2048 × 4096 (Cb nad Cr), więc zajmuje 34 MB zamiast 90 MB. Kolor składa fotoTex() w shaderze.
// Do czasu wczytania uFoto = 0 i wszędzie widać dawną grafikę rysowaną kodem.
const blank = () => { const t = new THREE.DataTexture(new Uint8Array([128]), 1, 1, THREE.RedFormat); t.needsUpdate = true; return t; };
export const fotoUniforms = { tFotoY: { value: blank() }, tFotoC: { value: blank() }, uFoto: { value: 0 } };
export const FOTO_GLSL = `
  uniform sampler2D tFotoY, tFotoC; uniform float uFoto;
  vec3 fotoTex(vec2 uv, vec2 dx, vec2 dy){ float y = textureGrad(tFotoY, uv, dx, dy).r; vec2 q = uv * vec2(1., 0.5), a = dx * vec2(1., 0.5), b = dy * vec2(1., 0.5), c = vec2(textureGrad(tFotoC, q + vec2(0., 0.5), a, b).r, textureGrad(tFotoC, q, a, b).r) - 0.50196;
    vec3 g = clamp(vec3(y + 1.402 * c.y, y - 0.344136 * c.x - 0.714136 * c.y, y + 1.772 * c.x), 0., 1.); return g * (g * (g * 0.305306011 + 0.682171111) + 0.012522878); }`;

// Pole atlasu w uv: [lewo, dół, prawo, góra] z marginesem 1 px.
export function fotoUv(name) { const [x, y, w, h] = CELLS[name]; return [(x + 1) / SIZE, 1 - (y + h - 1) / SIZE, (x + w - 1) / SIZE, 1 - (y + 1) / SIZE]; }
// Wycinek o podanych proporcjach (szerokość : wysokość); fy = środek wycinka od góry, gdy obraz jest za wysoki.
export function fotoCrop(name, aspect, fy = 0.5) {
  const [u0, v0, u1, v1] = fotoUv(name), w = u1 - u0, h = v1 - v0;
  if (w / h > aspect) { const d = w - h * aspect, l = d * (SIDE[name] ?? 0.5); return [u0 + l, v0, u1 - d + l, v1]; }
  const k = w / aspect, top = Math.min(v1, Math.max(v0 + k, v1 - h * fy + k / 2)); return [u0, top - k, u1, top];
}

// Cały obraz, gdy proporcje różnią się najwyżej o 13% (lekkie rozciągnięcie nie ucina napisów), a inaczej wycinek.
export function fotoFit(name, aspect) { const k = CELLS[name][2] / CELLS[name][3] / aspect; return k > 0.87 && k < 1.15 ? fotoUv(name) : fotoCrop(name, aspect, MID[name]); }

// Dokłada zdjęcia do materiału, który ma już własną teksturę `map`: atrybut aFoto (u, v), a −1 zostawia dawny obraz. night = dodatkowe światło zdjęcia po zmroku.
export function fotoPatch(sh, night = 0) {
  Object.assign(sh.uniforms, fotoUniforms, { uLamps: worldUniforms.uLamps });
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aFoto; varying vec2 vFoto;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFoto = aFoto;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vFoto; ${sh.fragmentShader.includes('uniform float uLamps') ? '' : 'uniform float uLamps;'} ${FOTO_GLSL}`)
    .replace('#include <map_fragment>', '#include <map_fragment>\nvec2 fDx = dFdx(vFoto), fDy = dFdy(vFoto); bool isFoto = uFoto > 0.5 && vFoto.x > -0.5; if (isFoto) diffuseColor = vec4(fotoTex(vFoto, fDx, fDy), 1.);')
    .replace('#include <opaque_fragment>', `${night ? `if (isFoto) outgoingLight += diffuseColor.rgb * uLamps * ${night.toFixed(3)};\n` : ''}#include <opaque_fragment>`);
}

// Materiał samych zdjęć: przed wczytaniem atlasu nic nie rysuje, więc widać to, co jest za nim.
let shared;
export function fotoMaterial() {
  if (shared) return shared;
  shared = new THREE.MeshLambertMaterial();
  shared.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, fotoUniforms, { uLamps: worldUniforms.uLamps });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aFoto; varying vec3 vFoto;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFoto = aFoto;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vFoto; uniform float uLamps; ${FOTO_GLSL}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nif (uFoto < 0.5) discard; diffuseColor.rgb = fotoTex(vFoto.xy, dFdx(vFoto.xy), dFdy(vFoto.xy));')
      .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * (vFoto.z > 1.5 ? vFoto.z - 2. : vFoto.z * (0.06 + uLamps));\n#include <opaque_fragment>');
  };
  return shared;
}
// Zbiera zdjęcia w jedną siatkę. Punkty [x, y, z] w metrach świata w kolejności: lewy dół, prawy dół, prawa góra, lewa góra, patrząc z przodu.
// glow: światło własne po zmroku (0 zwykły papier, 0,35 oświetlona ściana, 0,8 podświetlana gablota). Wartość 2 + x świeci zawsze z siłą x, także w dzień: do podziemi.
export class FotoBuilder {
  constructor() { this.p = []; this.n = []; this.f = []; }
  quad(P, N, [u0, v0, u1, v1], glow = 0) { const U = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; for (const i of [0, 1, 2, 0, 2, 3]) { this.p.push(...P[i]); this.n.push(...N); this.f.push(...U[i], glow); } }
  mesh(name, at = 300) {
    const g = new THREE.BufferGeometry(); for (const [k, d] of [['position', this.p], ['normal', this.n], ['aFoto', this.f]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, 3)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, fotoMaterial()); m.name = name; m.receiveShadow = true; m.boundingSphere = g.boundingSphere; m.userData.lod = { at, near: g, far: null }; return m;
  }
}

// Wczytuje atlas po uruchomieniu gry; bez plików zostaje grafika z kodu.
export async function loadFoto(renderer) {
  const load = async (file) => {
    const res = await fetch(`${import.meta.env.BASE_URL}img/${file}`); if (!res.ok) throw new Error(`${file}: ${res.status}`);
    const img = await createImageBitmap(await res.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    const t = new THREE.Texture(img); Object.assign(t, { format: THREE.RedFormat, flipY: false, anisotropy: 8, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true });
    t.onUpdate = () => { t.onUpdate = null; img.close(); }; // kopia w pamięci karty wystarcza
    await new Promise(requestAnimationFrame); renderer.initTexture(t); return t;
  };
  try {
    const y = await load('grafiki-y.webp'), c = await load('grafiki-c.webp');
    fotoUniforms.tFotoY.value = y; fotoUniforms.tFotoC.value = c; fotoUniforms.uFoto.value = 1;
  } catch (e) { console.warn('Grafiki:', e.message); }
}
