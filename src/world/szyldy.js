import * as THREE from 'three';
import { SZYLDY, SZYLD_ATLAS as A } from '../data/szyldy.js';

// Szyldy zwykłych lokali: każda nazwa ma własny projekt z atlasu, który rysuje scripts/szyldy (opis w docs/szyldy.md).
// Trzy tekstury jednokanałowe: jasność, barwa w połowie rozdzielczości (Cb nad Cr) i maska (krycie nad blaskiem). Do czasu wczytania uSzyld = 0 i widać gładkie płyty bez napisów.
const blank = (v) => { const t = new THREE.DataTexture(new Uint8Array([v]), 1, 1, THREE.RedFormat); t.needsUpdate = true; return t; };
export const szyldUniforms = { tSzyldY: { value: blank(128) }, tSzyldC: { value: blank(128) }, tSzyldM: { value: blank(0) }, uSzyld: { value: 0 } };
// szyldMaska: x krycie, y blask. Wymaga fotoKolor() z grafiki.js.
export const SZYLD_GLSL = `
  uniform sampler2D tSzyldY, tSzyldC, tSzyldM; uniform float uSzyld;
  vec3 szyldKolor(vec2 uv, vec2 dx, vec2 dy){ return fotoKolor(tSzyldY, tSzyldC, uv, dx, dy); }
  vec2 szyldMaska(vec2 uv, vec2 dx, vec2 dy){ vec2 h = vec2(1., 0.5), q = uv * h; return vec2(textureGrad(tSzyldM, q + vec2(0., 0.5), dx * h, dy * h).r, textureGrad(tSzyldM, q, dx * h, dy * h).r); }`;

const uv = (x, y, w, h) => [(x + 0.5) / A.w, 1 - (y + h - 0.5) / A.h, (x + w - 0.5) / A.w, 1 - (y + 0.5) / A.h], cache = new Map();
// Projekt lokalu albo null (sieci ze znakiem i nazwy spoza spisu). typ: P płyta, K kaseton, L litery na murze, R portal, M markiza; w i h w metrach.
export function szyld(name) {
  if (cache.has(name)) return cache.get(name);
  const s = SZYLDY[name], c = (v) => new THREE.Color(v), out = s ? { typ: s[0], uv: uv(s[1], s[2], s[3], s[4]), w: s[5] / 100, h: s[6] / 100, pelny: s[7] === 1, tarcza: s[8] < 0 ? null : uv(s[8], s[9], A.semafor, A.semafor), okragla: s[10] === 1, lewa: c(s[11]), prawa: c(s[12]), napis: c(s[13]), dodatek: c(s[14]) } : null;
  cache.set(name, out); return out;
}

export async function loadSzyldy(renderer) {
  try {
    const T = await Promise.all(['y', 'c', 'm'].map(async (k) => { const res = await fetch(`${import.meta.env.BASE_URL}img/szyldy-${k}.webp`); if (!res.ok) throw new Error(`${k}: ${res.status}`); return createImageBitmap(await res.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }));
    const [y, c, m] = T.map((img) => { const t = new THREE.Texture(img); Object.assign(t, { format: THREE.RedFormat, flipY: false, anisotropy: 8, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true }); t.onUpdate = () => { t.onUpdate = null; img.close(); }; return t; });
    for (const t of [y, c, m]) { await new Promise(requestAnimationFrame); renderer.initTexture(t); } // po jednej na klatkę, bez zacięcia
    szyldUniforms.tSzyldY.value = y; szyldUniforms.tSzyldC.value = c; szyldUniforms.tSzyldM.value = m; szyldUniforms.uSzyld.value = 1;
  } catch (e) { console.warn('Szyldy:', e.message); }
}
