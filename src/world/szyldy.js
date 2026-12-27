import * as THREE from 'three';
import { SZYLDY, SZYLD_ATLAS as A } from '../data/szyldy.js';

// Szyldy zwykłych lokali: każda nazwa ma własny projekt z atlasu, który rysuje scripts/szyldy (opis w docs/szyldy.md).
// Trzy pliki: jasność, barwa w połowie rozdzielczości (Cb nad Cr) i maska (krycie nad blaskiem). Barwa i maska mają ten sam układ, więc trafiają do jednej tekstury (r barwa, g maska): witryna mieści się wtedy w limicie 16 tekstur. Do czasu wczytania uSzyld = 0 i widać gładkie płyty bez napisów.
const blank = (v) => { const t = new THREE.DataTexture(new Uint8Array([v]), 1, 1, THREE.RedFormat); t.needsUpdate = true; return t; };
export const szyldUniforms = { tSzyldY: { value: blank(128) }, tSzyldC: { value: blank(128) }, uSzyld: { value: 0 } };
// szyldMaska: x krycie, y blask. Wymaga fotoKolor() z grafiki.js.
export const SZYLD_GLSL = `
  uniform sampler2D tSzyldY, tSzyldC; uniform float uSzyld;
  vec3 szyldKolor(vec2 uv, vec2 dx, vec2 dy){ return fotoKolor(tSzyldY, tSzyldC, uv, dx, dy); }
  vec2 szyldMaska(vec2 uv, vec2 dx, vec2 dy){ vec2 h = vec2(1., 0.5), q = uv * h; return vec2(textureGrad(tSzyldC, q + vec2(0., 0.5), dx * h, dy * h).g, textureGrad(tSzyldC, q, dx * h, dy * h).g); }`;

// Skleja dwie tekstury jednokanałowe w jedną dwukanałową (raz, na karcie), a źródła zwalnia.
// Wymiary trzeba podać: po wysłaniu na kartę obraz jest zamknięty i ma szerokość 0, a wtedy wszystkie szyldy zielenieją.
function sklej(renderer, r, g, width, height) {
  const cel = new THREE.WebGLRenderTarget(width, height, { format: THREE.RGFormat, type: THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 8 });
  const mat = new THREE.ShaderMaterial({ uniforms: { a: { value: r }, b: { value: g } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 vUv; uniform sampler2D a, b; void main(){ gl_FragColor = vec4(textureLod(a, vUv, 0.).r, textureLod(b, vUv, 0.).r, 0., 1.); }' });
  const siatka = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), scena = new THREE.Scene(); siatka.frustumCulled = false; scena.add(siatka);
  const dawny = renderer.getRenderTarget(), cienie = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(cel); renderer.render(scena, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)); renderer.setRenderTarget(dawny); renderer.shadowMap.autoUpdate = cienie;
  siatka.geometry.dispose(); mat.dispose(); r.dispose(); g.dispose(); return cel.texture;
}

const uv = (x, y, w, h) => [(x + 0.5) / A.w, 1 - (y + h - 0.5) / A.h, (x + w - 0.5) / A.w, 1 - (y + 0.5) / A.h], cache = new Map();
// Projekt lokalu albo null (sieci ze znakiem i nazwy spoza spisu). typ: P płyta, K kaseton, L litery na murze, R portal, M markiza; w i h w metrach.
export function szyld(name) {
  if (cache.has(name)) return cache.get(name);
  const s = SZYLDY[name], c = (v) => new THREE.Color(v), out = s ? { typ: s[0], uv: uv(s[1], s[2], s[3], s[4]), w: s[5] / 100, h: s[6] / 100, pelny: s[7] === 1, tarcza: s[8] < 0 ? null : uv(s[8], s[9], A.semafor, A.semafor), okragla: s[10] === 1, lewa: c(s[11]), prawa: c(s[12]), napis: c(s[13]), dodatek: c(s[14]), gladki: s[15] === 1 } : null;
  cache.set(name, out); return out;
}

export async function loadSzyldy(renderer) {
  try {
    const T = await Promise.all(['y', 'c', 'm'].map(async (k) => { const res = await fetch(`${import.meta.env.BASE_URL}img/szyldy-${k}.webp`); if (!res.ok) throw new Error(`${k}: ${res.status}`); return createImageBitmap(await res.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }));
    const { width, height } = T[1], [y, c, m] = T.map((img, i) => { const t = new THREE.Texture(img); const gl = i === 0; Object.assign(t, { format: THREE.RedFormat, flipY: false, anisotropy: gl ? 8 : 1, minFilter: gl ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, generateMipmaps: gl, needsUpdate: true }); t.onUpdate = () => { t.onUpdate = null; img.close(); }; return t; });
    for (const t of [y, c, m]) { await new Promise(requestAnimationFrame); renderer.initTexture(t); } // po jednej na klatkę, bez zacięcia
    await new Promise(requestAnimationFrame); const bm = sklej(renderer, c, m, width, height);
    szyldUniforms.tSzyldY.value = y; szyldUniforms.tSzyldC.value = bm; szyldUniforms.uSzyld.value = 1;
  } catch (e) { console.warn('Szyldy:', e.message); }
}
