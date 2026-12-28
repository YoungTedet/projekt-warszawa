import * as THREE from 'three';
import { worldUniforms } from './shared.js';
import { zamek } from '../obszar.js';
import { BARWY } from './sciany-barwy.js';
import { BARWY_STAROWKI } from './starowka-barwy.js';

// Prawdziwe faktury materiałów (CC0, Poly Haven; źródła i autorzy: docs/tekstury.md) w jednej tablicy tekstur. Każda warstwa niesie: r jasność względem
// średniej (0,5 = bez zmiany), gb normalną, a czwarty kanał: chropowatość, w cegle 1 = cegła i 0 = spoina, w trawie 1 = zielona i 0 = sucha.
// Kolor zostaje z danych i wzorów w kodzie, tekstura daje sam materiał, więc barwy budynków i układ płyt się nie zmieniają.
// Pliki dochodzą po starcie; do tego czasu (uTexIn = 0) działa sam wzór z kodu, a potem faktura pojawia się płynnie.
// Na Starym Mieście nie ma metra, więc jego cztery warstwy zajmują materiały Starówki (scripts/tekstury/starowka.py): tyle samo pamięci, a TEX zna wtedy ich nazwy.
const STAROWKA = { lastryko: ['bruk', 1.35], 'beton-zacieki': ['bruk-wachlarz', 2.6], stal: ['cegla-gotycka', 2.8], tluczen: ['dachowka-stara', 2.2] };
const LAYERS = [['asfalt', 4.04], ['granit', 2.4], ['beton', 2.12], ['tynk', 2.0], ['kamien', 2.0], ['cegla', 1.4], ['trawa', 2.0], ['ziemia', 2.07], ['kora', 2.15], ['papa', 2.2], ['spekany', 3.0], ['plamy', 30.0], ['beton-lany', 2.71], ['tynk-stary', 1.0],
  // materiały ścian z odcieniem w czwartym kanale (scripts/tekstury/sciany.py)
  ['cegla-czerwona', 3.0], ['cegla-stara', 2.01], ['klinkier-ciemny', 1.9], ['tynk-drobny', 1.5], ['tynk-odpryski', 2.4], ['tynk-zacieki', 2.6], ['tynk-do-cegly', 2.6], ['beton-plyty', 2.4], ['beton-plukany', 1.4], ['plytki-biale', 1.27],
  ['drzwi', 1],
  ['lastryko', 4.8], ['beton-zacieki', 1.1], ['stal', 1.0], ['tluczen', 1.6]].map((l) => (zamek && STAROWKA[l[0]]) || l); // drzwi z pobranych modeli (scripts/tekstury/drzwi.py): cztery pola 512 × 512. Wpis: plik w public/tex i bok kafla w metrach
export const TEX = Object.fromEntries(LAYERS.map(([k], i) => [k, i]));
if (zamek) Object.assign(TEX, { lastryko: TEX.granit, 'beton-zacieki': TEX.beton, stal: TEX['beton-lany'], tluczen: TEX.ziemia }); // wspólne shadery przedmiotów pytają też o warstwy, których tu nie ma
const FULL = 1024, HALF = 512; // bok warstwy: pełny tylko przy „Teksturach: pełne”, niżej połowa, czyli cztery razy mniej pamięci karty
// Drugi zestaw, 512 × 512: materiały przedmiotów (przedmioty.js, tkaniny.js). Pliki leżą w public/tex/male; kolejność dowolna, bo numery bierze się z MALE.
const SMALL = [['drewno', 0.6], ['drewno-malowane', 1.0], ['sklejka', 1.0], ['plotno', 0.5], ['metal-malowany', 1.2], ['stal', 0.5], ['plastik', 0.4], ['wiklina', 0.5], ['zeliwo', 0.6], ['ocynk', 0.6], ['papier', 0.5], ['rdza', 0.8], ['guma', 0.4], ['blacha', 2.0], ['dachowka', 2.4], ['kostka', 2.5], ['gres', 2.4], ['dzins', 0.27], ['bawelna', 0.26], ['dzianina', 0.27], ['skora', 0.3], ['beton-gladki', 1.5]]; // [plik, bok kafla w metrach]
export const MALE = Object.fromEntries(SMALL.map(([k], i) => [k, i]));
const SMALL_SIZE = 512;

const array = (data, n, depth) => Object.assign(new THREE.DataArrayTexture(data, n, n, depth), { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 });
const empty = array(new Uint8Array([128, 128, 128, 128]), 1, 1); empty.minFilter = THREE.LinearFilter; empty.needsUpdate = true;
export const texUniforms = { tMat: { value: empty }, uTexIn: { value: 0 }, uTex: worldUniforms.uTex };
export const maleUniforms = { tMale: { value: empty }, uMaleIn: { value: 0 } };

export const TEX_GLSL = `
  uniform highp sampler2DArray tMat; uniform float uTexIn, uTex;
  const float TEX_M[${LAYERS.length}] = float[${LAYERS.length}](${LAYERS.map((l) => (1 / l[1]).toFixed(5)).join(', ')});
  float texOn(){ return uTexIn * min(uTex, 1.); }
  // p: metry na powierzchni, dx i dy: ich pochodne ekranowe policzone poza rozgałęzieniami. Wynik: x mnożnik jasności, yz nachylenie wzdłuż osi p, w czwarty kanał.
  vec4 texUnpack(vec4 t){ return vec4(t.r * 2., (t.gb * 2. - 1.) * vec2(1., -1.), t.a); }
  // Prosty odczyt dla przedmiotów: shift to przesunięcie części w kaflach.
  vec4 texAt(int layer, vec2 p, vec2 shift, vec2 dx, vec2 dy){ float m = TEX_M[layer]; return texUnpack(textureGrad(tMat, vec3(p * m + shift, float(layer)), dx * m, dy * m)); }
  // Jeden element (płyta, cegła, blok): własne przesunięcie i odbicie, więc sąsiednie nigdy nie są takie same.
  vec4 texCell(int layer, vec2 p, vec2 id, vec2 dx, vec2 dy){
    float m = TEX_M[layer]; vec2 h = vec2(nHash(id + 3.1), nHash(id + 17.7)), s = step(0.5, fract(h * 7.)) * 2. - 1.;
    vec4 t = texUnpack(textureGrad(tMat, vec3(p * m * s + h * 7., float(layer)), dx * m * s, dy * m * s)); t.yz *= s; return t; }
  // Powierzchnia ciągła: dwa kafle o losowych przesunięciach, zmieniane wolnym szumem, zacierają powtarzanie.
  // m podany wprost, bo odczyt TEX_M zmiennym numerem kopiuje na karcie całą tablicę przy każdym pikselu.
  vec4 texWideM(int layer, float m, vec2 p, vec2 dx, vec2 dy){
    float k = nVal(p * m * 0.55 + float(layer) * 9.) * 9., i = floor(k), f = k - i; dx *= m; dy *= m; vec2 a = vec2(nHash(vec2(i, 3.)), nHash(vec2(i, 7.))) * 9., b = vec2(nHash(vec2(i + 1., 3.)), nHash(vec2(i + 1., 7.))) * 9.;
    f = smoothstep(0.30, 0.70, f); if (f <= 0.) return texUnpack(textureGrad(tMat, vec3(p * m + a, float(layer)), dx, dy)); if (f >= 1.) return texUnpack(textureGrad(tMat, vec3(p * m + b, float(layer)), dx, dy));
    return texUnpack(mix(textureGrad(tMat, vec3(p * m + a, float(layer)), dx, dy), textureGrad(tMat, vec3(p * m + b, float(layer)), dx, dy), f)); }
  vec4 texWide(int layer, vec2 p, vec2 dx, vec2 dy){ return texWideM(layer, TEX_M[layer], p, dx, dy); }`;
// Stałe jednego materiału do wpisania w shader: numer warstwy, odwrotność boku kafla i dwa skrajne odcienie.
export const texOf = (k, scale = 1) => ({ layer: TEX[k], m: (scale / LAYERS[TEX[k]][1]).toFixed(5), a: tone(ODCIENIE[k]?.[0]), b: tone(ODCIENIE[k]?.[1]) });
const ODCIENIE = { ...BARWY, ...BARWY_STAROWKI };
const tone = (c = [1, 1, 1]) => `vec3(${c.map((v) => v.toFixed(3)).join(', ')})`;

export const MALE_GLSL = `
  uniform highp sampler2DArray tMale; uniform float uMaleIn;
  const float MALE_M[${Math.max(SMALL.length, 1)}] = float[${Math.max(SMALL.length, 1)}](${SMALL.map((l) => (1 / l[1]).toFixed(5)).join(', ') || '1.'});
  float maleOn(){ return uMaleIn * min(uTex, 1.); }
  vec4 maleAt(int layer, vec2 p, vec2 shift, vec2 dx, vec2 dy){ float m = MALE_M[layer]; return texUnpack(textureGrad(tMale, vec3(p * m + shift, float(layer)), dx * m, dy * m)); }
  // Gotowa faktura dla innego shadera: p metry na powierzchni, dx i dy ich pochodne policzone poza rozgałęzieniami, along = włókna wzdłuż drugiej osi p,
  // tone i relief siła jasności i rzeźby. Wynik: x mnożnik jasności, yz nachylenie w osiach p, w chropowatość. Znika z daleka, a przed wczytaniem plików oddaje (1, 0, 0, 0,5).
  vec4 maleSkin(int layer, vec2 p, vec2 dx, vec2 dy, bool along, float tone, float relief){
    float px = max(length(dx), length(dy)), on = maleOn() * (1. - smoothstep(0.10, 0.30, px)); if (on <= 0.) return vec4(1., 0., 0., 0.5);
    vec4 t = along ? maleAt(layer, p.yx, vec2(0.), dx.yx, dy.yx) : maleAt(layer, p, vec2(0.), dx, dy); if (along) t.yz = t.zy;
    return vec4(mix(1., t.x, tone * on), t.yz * relief * on * (1. - smoothstep(0.004, 0.02, px)), mix(0.5, t.w, on)); }`;

let tex = null, male = null, aniso = 8;
async function pack(renderer, files, n) {
  const D = files.length, B = n * n * 4, frame = () => new Promise((r) => setTimeout(r, 30)), workers = [0, 1].map(() => new Worker(new URL('./textures-worker.js', import.meta.url), { type: 'module' })), done = [];
  const queue = files.map((f, layer) => ({ url: new URL(f, location.href).href, layer, n }));
  try {
    await Promise.all(workers.map((w) => new Promise((ok, no) => {
      const next = () => { const job = queue.shift(); if (job) w.postMessage(job); else ok(); };
      w.onerror = () => no(new Error('wątek tekstur')); w.onmessage = ({ data }) => { if (data.error) return no(new Error(data.error)); done.push(data); next(); }; next();
    })));
    const t = array(new Uint8Array(B * D), n, D); t.anisotropy = aniso; t.generateMipmaps = true; // stałe, bo zmiana tego pola tworzy w three nową teksturę
    for (const d of done) { t.image.data.set(d.out, B * d.layer); d.out = null; t.addLayerUpdate(d.layer); t.needsUpdate = true; renderer.initTexture(t); await frame(); }
    t.image.data = null; return t;
  } finally { workers.forEach((w) => w.terminate()); }
}
export const textures = {
  ready: false, get texture() { return tex; },
  // Poziom filtrowania zmieniamy wprost na karcie, bo piksele po wysłaniu są już zwolnione z pamięci.
  setAnisotropy(n, renderer = this.renderer) {
    aniso = n; if (!renderer) return; const g = renderer.getContext(), e = g.getExtension('EXT_texture_filter_anisotropic'); if (!e) return;
    for (const t of [tex, male]) { const q = t && renderer.properties.get(t).__webglTexture; if (!q) continue; renderer.state.bindTexture(g.TEXTURE_2D_ARRAY, q); g.texParameterf(g.TEXTURE_2D_ARRAY, e.TEXTURE_MAX_ANISOTROPY_EXT, Math.max(1, Math.min(n, renderer.capabilities.getMaxAnisotropy()))); }
  },
  // Poziom z menu (0–2). Podniesienie na „pełne” wczytuje większe warstwy, obniżenie niczego nie zmienia do następnego uruchomienia.
  size: HALF, setLevel(v) { this.size = v > 1 ? FULL : HALF; if (this.ready && this.size > tex.image.width) this.load(this.renderer); },
  // Pobiera i rozpakowuje warstwy w tle, a do karty wysyła je po jednej na klatkę. Najpierw ulice i ściany, potem przedmioty.
  async load(renderer, base = import.meta.env?.BASE_URL ?? '/') {
    if (this.busy || (tex && tex.image.width >= this.size)) return; this.busy = true; this.renderer = renderer;
    const show = (u) => { const t0 = performance.now(), fade = () => { u.value = Math.min(1, (performance.now() - t0) / 1200); if (u.value < 1) setTimeout(fade, 16); }; fade(); }; // bez plików zostaje wzór z kodu
    try {
      const old = tex, t = await pack(renderer, LAYERS.map((l) => `${base}tex/${l[0]}.webp`), this.size); tex = t; texUniforms.tMat.value = t; this.ready = true; if (old) old.dispose(); else show(texUniforms.uTexIn);
      if (!male) { male = maleUniforms.tMale.value = await pack(renderer, SMALL.map((l) => `${base}tex/male/${l[0]}.webp`), SMALL_SIZE); show(maleUniforms.uMaleIn); }
    } catch (e) { console.warn('Tekstury:', e.message); if (tex) this.size = tex.image.width; } finally { this.busy = false; if (this.ready && this.size > tex.image.width) this.load(renderer); }
  },
};
