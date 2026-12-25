// Wygląd ludzi z siatek i tekstur Microsoft Rocketbox (MIT, docs/postacie-zrodla.md). Wczytuje się po mieście; ?postacie=stare go wyłącza, ?postacie=patelnia zostawia tylko scenę na patelni. Bez BC7 albo przy błędzie pliku zostają dawne postacie.
// Ruch, światło, miejsce i rola zostają te same: siatki mają nasz szkielet (scripts/postacie.mjs), a shader czyta te same bufory instancji i teksturę ruchu co human.js.
// Z naszej postaci zostają tylko rzeczy trzymane i noszone (torba, telefon, kubek): `slots()` wycina resztę z wiersza wyglądu.
import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { SLOT as S } from './body.js';
import { J, ROW } from './rig.js';
import { clipTexture, MAX_PEOPLE } from './human.js';
import { MODELE, KSZTALTY, NA_PATELNI } from './postacie-spis.js';
import { person } from './wardrobe.js';
import { hash } from './roles.js';
import { worldUniforms } from '../world/shared.js';
import { compile } from '../world/shaders.js';

// Wszystkie modele leżą w jednej geometrii i idą jednym wywołaniem WEBGL_multi_draw na siatkę (bliska: lod 0, daleka: lod 1 i 2), a dane osób w jednej teksturze. Liczba modeli nie zmienia więc liczby wywołań ani wysyłek.
// Tekstura osób: kolumna = osoba (0…BLISKO−1 siatka bliska, dalej DALEKO miejsc siatki dalekiej), wiersze = POLA, potem iId (cztery osoby w punkcie) i iHand (dwie w punkcie). Obie liczby muszą się dzielić przez 4.
const BLISKO = 96, DALEKO = 800, POLA = ['iA', 'iB', 'iFx', 'iTurn', 'iMouth'], KEEP = [S.backpack, S.tote, S.cross, S.phone, S.cup, S.ice, S.sack, S.trolley, S.cane, S.book, S.laptop, S.glass, S.can, S.vegL, S.vegR, S.mat, S.ballbag, S.latte, S.keys, S.lapclosed], K = KSZTALTY.length, F = (v) => v.toFixed(4);
// Układ dłoni w ruchu: [lewa, prawa]; 0 rozluźniona, ok. 0,5 trzyma telefon lub kubek, 1 pięść, −1 wskazuje palcem.
const LUZ = [0, 0], OBIE = [0.95, 0.95], PRAWA = [0, 0.85], TEL = [0, 0.5], DLONIE = { plakat: OBIE, plakatHej: OBIE, transparent: [0.8, 0.8], transparentHej: [0.8, 0.8], mowa: [0.85, 0], mowaPiesc: [0.85, 1], mowaPalec: [0.85, -1], mowaRece: [0.85, 0], mowaCisza: [0.85, 0], phone: TEL, call: TEL, walkPhone: TEL, walkCall: TEL, sitPhone: TEL, photo: [0.45, 0.45], drink: TEL, sitDrink: TEL, walkCup: TEL, eat: TEL, fist: [0, 1], shout: [0.3, 0.6], push: [0.8, 0.8], pushStand: [0.8, 0.8], trolley: PRAWA, tow: PRAWA, leash: PRAWA, leashStand: PRAWA, walkSack: PRAWA, straps: OBIE, crossed: [0.5, 0.35], hip: [0.35, 0.35], pole: PRAWA, strap: PRAWA,
  // Nagrane ruchy (nagrania-spis.js) i zachowania typów.
  pCallR: TEL, pCallRS: TEL, qPhone: TEL, nPalm: TEL, sFold: [0.5, 0.35], sFoldS: [0.5, 0.35], sAkimboS: [0.35, 0.35], nWaitE: [0.35, 0.35], sBack: [0.5, 0.5], sBackS: [0.5, 0.5], sPocket: [0.25, 0.25], sPocketS: [0.25, 0.25], nSit4: [0.35, 0.35], nSitThink: [0.5, 0.5], pSelfS: TEL, pSelfT: TEL, pSelfW: TEL, pFit: TEL, pTabSip: TEL, pLapW: [0.6, 0], pLapS: [0.6, 0], pBagsW: OBIE, pBagsS: OBIE, pCane: PRAWA, pCaneS: PRAWA };
// Ruch, który teraz widać: zachowania.js zmienia wiersze tekstury bez zmiany `a.clip`, a na postoju pieszy ma ruch `a.rest`.
const ruch = (a) => { const z = a.zach; if (z && z.spot === a.spot && !a.talk && !a.play && !(a.dodge && a.dodge.stage !== 'wait')) return (z.do && z.k > 0.5 ? z.do : z.od).c; return a.gait > 1.5 && DLONIE[a.rest] ? a.rest : a.clip; };
const VERT = (near, shade) => `#undef USE_BATCHING
  #ifndef GL_ANGLE_multi_draw
    #define gl_DrawID _gl_DrawID
    uniform int _gl_DrawID;
  #endif
  attribute vec4 aBone, aWeight, aMeta; vec4 iA, iB, iFx, iTurn, iMouth; vec2 iHand; float iId; uniform highp sampler2D tOsoby; uniform int uDalej, uOd[${MODELE.length}]; uniform sampler2D tBones, tLook;
  vec4 pole(int k, int w){ return texelFetch(tOsoby, ivec2(k, w), 0); }
  void osoba(){ int k = ${near ? 'gl_DrawID' : `gl_DrawID < uDalej ? gl_DrawID + ${BLISKO} : gl_DrawID - uDalej`}; iA = pole(k, 0); iB = pole(k, 1); iFx = pole(k, 2); iTurn = pole(k, 3); iMouth = pole(k, 4); iId = pole(k >> 2, 5)[k & 3]; vec4 h = pole(k >> 1, 6); iHand = (k & 1) == 0 ? h.xy : h.zw; }
  ${near ? '/* numer wierzchołka w swoim modelu, bo tak ułożona jest tFace */ int nr(){ return gl_VertexID - uOd[int(aMeta.z + .5)]; }' : ''} uniform float uRows, uCols; uniform vec4 uInfo[${MODELE.length}]; ${near ? 'uniform highp sampler2D tFace; uniform float uTime;' : ''}
  varying vec2 vMapa; varying vec4 vMeta; ${shade ? '' : 'varying vec3 vTop, vLow; varying vec4 vZ; varying float vIn;'} vec3 pN;
  vec4 bx(float x, float row){ float y = row / uRows, q = floor(y); return textureLod(tBones, vec2((x + .5 + q * ${ROW}.) / (${ROW}. * uCols), y - q), 0.); } // nagrane ruchy leżą w dalszych kolumnach, jak w human.js
  void bone(float b, float w, inout vec4 r0, inout vec4 r1, inout vec4 r2){ if (w < .004) return; float k = iB.z, x = b * 3.; vec4 a = bx(x, iB.x), c = bx(x + 1., iB.x), d = bx(x + 2., iB.x); if (k > .004) { a = mix(a, bx(x, iB.y), k); c = mix(c, bx(x + 1., iB.y), k); d = mix(d, bx(x + 2., iB.y), k); } r0 += w * a; r1 += w * c; r2 += w * d; }
  ${near ? `void ksztalt(int k, float w, inout vec3 p){ if (abs(w) > .004) p += w * texelFetch(tFace, ivec2(nr(), int(aMeta.z + .5) * ${K} + k), 0).xyz; }` : ''}
  ${near ? `// Dłoń: 0 rozluźniona, 1 pięść, −1 wskazuje. Układy (połowa, pięść, wskazanie; przesunięcie i normalna) leżą w tFace za kolumnami twarzy.
  void dlon(float h, float w, inout vec3 p, inout vec3 n){ int v = nr(), r = int(aMeta.z + .5) * ${K}; float a = h < 0. ? 0. : h < .5 ? h * 2. : 2. - h * 2., b = h < 0. ? -h : max(0., h * 2. - 1.); int k = h < 0. ? 4 : 2; if (a > .004) { p += a * texelFetch(tFace, ivec2(v, r), 0).xyz; n += a * texelFetch(tFace, ivec2(v, r + 1), 0).xyz; } if (b > .004) { p += b * texelFetch(tFace, ivec2(v, r + k), 0).xyz; n += b * texelFetch(tFace, ivec2(v, r + k + 1), 0).xyz; } }` : ''}
  vec4 wyglad(int k){ return texelFetch(tLook, ivec2(k, int(iId + .5)), 0); }
  vec3 postac(vec3 p, vec3 n){
    osoba(); p *= 2.; vMapa = uv; vMeta = aMeta; float ins = mod(iFx.x, 4.); ${shade ? 'if (ins > .5) { pN = n; return vec3(0.); }' : ''}
    float head = 0., hand = 0., arm = 0., foot = 0., up = 0.; for (int i = 0; i < 4; i++) { float b = aBone[i], w = aWeight[i]; if (abs(b - 3.) < .5) head += w; if (b > 3.5 && b < 7.5) arm += w; if (b > 7.5 && b < 9.5) hand += w; if (b > 13.5) foot += w; if (b < 9.5) up += w * clamp((b - .5) * .5 + .25, 0., 1.); }
    vec4 sec = wyglad(6); float girth = clamp(wyglad(4).a - 1., -.06, .13);
    ${near ? `if (nr() < int(uInfo[int(aMeta.z + .5)].w + .5)) { float bt = fract(uTime * (.17 + .09 * fract(sec.a * 17.)) + sec.a * 7.) * 5., bl = smoothstep(0., .09, bt) * smoothstep(.26, .13, bt); // mruganie jak w human.js
      ksztalt(0, iMouth.x, p); ksztalt(1, iMouth.y, p); ksztalt(2, iMouth.z, p); ksztalt(3, iMouth.w, p); ksztalt(4, max(iFx.z, 0.) + .12 * fract(sec.a * 41.), p); ksztalt(5, max(-iFx.z, 0.), p); ksztalt(6, max(iFx.w, 0.), p); ksztalt(7, max(-iFx.w, 0.), p); ksztalt(8, bl, p); }
    else if (hand > .01) dlon(p.z < 0. ? iHand.x : iHand.y, hand, p, n);` : ''}
    ${shade ? '' : `vTop = wyglad(0).rgb; vLow = wyglad(1).rgb; vZ = vec4(p.y, hand, foot, arm); vIn = ins; { int m = int(aMeta.z + .5); int f = int(uInfo[m].z + .5); float own = step(.3, fract(sec.a * 71.)); if ((f & 1) == 0 || own < .5) vTop.r = -1.; if ((f & 2) == 0 || fract(sec.a * 113.) < .4) vLow.r = -1.; }`}
    if (head > 0.) { p.y += (p.y - ${F(1.64)}) * (fract(sec.a * 29.) - .5) * .05 * head; p.z *= 1. + (sec.a - .5) * .07 * head; } // każda głowa ma trochę inny kształt
    { float g = girth * (1. - head) * smoothstep(.45, .95, p.y) * (1. - hand); p.x *= 1. + g; if (abs(p.z) < .16) p.z *= 1. + g; else p.z += sign(p.z) * .16 * g; }
    if (head > 0. && (iTurn.x != 0. || iTurn.y != 0.)) { float cy = cos(iTurn.x * head), sy = sin(iTurn.x * head), cp = cos(iTurn.y * head), sp = sin(iTurn.y * head); vec3 q = p - vec3(0., ${F(J.neckY)}, 0.); q.xy = vec2(q.x * cp + q.y * sp, q.y * cp - q.x * sp); q.xz = vec2(q.x * cy + q.z * sy, q.z * cy - q.x * sy); p = q + vec3(0., ${F(J.neckY)}, 0.); n.xy = vec2(n.x * cp + n.y * sp, n.y * cp - n.x * sp); n.xz = vec2(n.x * cy + n.z * sy, n.z * cy - n.x * sy); }
    vec4 a = vec4(0.), b = vec4(0.), c = vec4(0.); for (int i = 0; i < 4; i++) bone(aBone[i], aWeight[i], a, b, c); vec4 q = vec4(p, 1.); p = vec3(dot(a, q), dot(b, q), dot(c, q)) * iB.w; n = vec3(dot(a.xyz, n), dot(b.xyz, n), dot(c.xyz, n));
    if (iTurn.z != 0.) { float t = iTurn.z * up, cy = cos(t), sy = sin(t); p.xz = vec2(p.x * cy + p.z * sy, p.z * cy - p.x * sy); n.xz = vec2(n.x * cy + n.z * sy, n.z * cy - n.x * sy); }
    if (iFx.y != 0.) { float r = sin(iFx.y), k = cos(iFx.y); p.yz = vec2(p.y * k - p.z * r, p.z * k + p.y * r); n.yz = vec2(n.y * k - n.z * r, n.z * k + n.y * r); }
    float s = sin(iA.w), o = cos(iA.w); pN = normalize(vec3(n.x * o - n.z * s, n.y, n.x * s + n.z * o)); return vec3(p.x * o - p.z * s, p.y, p.x * s + p.z * o) + iA.xyz; }`;
const HEAD = `varying vec2 vMapa; varying vec4 vMeta; varying vec3 vTop, vLow; varying vec4 vZ; varying float vIn; uniform sampler2DArray tKolor, tRzezba; uniform float uLamps; uniform vec4 uInfo[${MODELE.length}], uSkora[${MODELE.length}];
  // Nowa barwa zachowuje jasność punktu, więc fałdy i szwy zostają; skórę rozpoznaje odcień zmierzony na dłoni.
  vec3 barwa(vec3 c, vec3 t, float mean, float k){ float l = dot(c, vec3(.2126, .7152, .0722)); return mix(c, t * clamp(l / max(mean, .02), .25, 2.2), k); }`;
const COLOR = `{ int m = int(vMeta.z + .5); float kind = vMeta.y; vec4 t = texture(tKolor, vec3(vMapa, floor(vMeta.x + .5))); vec3 c = t.rgb; float lod = max(0., log2(max(length(dFdx(vMapa)), length(dFdy(vMapa))) * 1024.)); diffuseColor.a = kind > 1.5 ? min(1., t.a * (1. + .35 * lod)) : 1.; // rzęsy i kosmyki nie znikają z daleka
    if (kind > .5 && kind < 1.5) { vec3 h = c / max(c.r + c.g + c.b, 1e-3), s = uSkora[m].rgb; float tone = 1. - smoothstep(.07, .11, distance(h, s / (s.r + s.g + s.b))), own = max(smoothstep(.3, .6, vZ.y), smoothstep(.05, .3, vZ.z)), skin = max(tone, own), legs = (int(uInfo[m].z + .5) & 4) != 0 ? skin : max(smoothstep(.3, .6, vZ.y), smoothstep(.55, .85, vZ.z)), top = max(smoothstep(uSkora[m].w - .012, uSkora[m].w + .012, vZ.x), smoothstep(.35, .6, vZ.w)); c = barwa(c, vTop, uInfo[m].x, (1. - skin) * step(0., vTop.r) * top); c = barwa(c, vLow, uInfo[m].y, (1. - legs) * step(0., vLow.r) * (1. - top)); }
    float hi = dot(c, vec3(.3, .59, .11)); diffuseColor.rgb = c * (1. - .26 * smoothstep(.42, .95, hi)); }`;
const BUMP = `#include <normal_fragment_maps>
  if (vMeta.y < 1.5) { vec2 px = fwidth(vMapa); float near = 1. - smoothstep(.003, .012, max(px.x, px.y)); if (near > 0.) { vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vMapa), s1 = dFdy(vMapa); vec3 q1p = cross(q1, normal), q0p = cross(normal, q0), T = q1p * s0.x + q0p * s1.x, Bt = q1p * s0.y + q0p * s1.y; float det = max(dot(T, T), dot(Bt, Bt)), sc = det == 0. ? 0. : inversesqrt(det);
    vec2 r = (texture(tRzezba, vec3(vMapa, floor(vMeta.z + .5) * 2. + vMeta.y)).xy * 2. - 1.) * near; normal = normalize(T * sc * r.x + Bt * sc * r.y + normal * sqrt(max(.05, 1. - dot(r, r)))); } }`;
const LIGHT = `#include <lights_fragment_end>
  { vec3 V = normalize(vViewPosition);
  #if NUM_DIR_LIGHTS > 0
    if (vMeta.y < .5) { vec3 Ld = directionalLights[0].direction, H = normalize(Ld + V); float nl = dot(normal, Ld), lit = min(1., reflectedLight.directDiffuse.g / max(.02, diffuseColor.g)); reflectedLight.directDiffuse += directionalLights[0].color * (diffuseColor.rgb * vec3(.020, .0085, .0055) * smoothstep(-.35, .05, nl) * smoothstep(.45, .05, nl) * (.35 + .65 * lit) + lit * .012 * pow(max(dot(normal, H), 0.), 18.)); }
  #endif
    if (vMeta.y > .5) reflectedLight.indirectDiffuse *= .94 + .5 * pow(1. - max(dot(normal, V), 0.), 3.);
    if (vIn > .5) { reflectedLight.directDiffuse *= .12; reflectedLight.indirectDiffuse *= .8; if (vIn > 1.5) reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1., .93, .8) * (.08 + .75 * uLamps) * .6; } }`;

function materials(U, near) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaTest: 0.35, alphaToCoverage: true }), d = new THREE.MeshDepthMaterial({ depthPacking: THREE.BasicDepthPacking, side: THREE.DoubleSide }); m.customProgramCacheKey = () => `postacie${near}`; d.customProgramCacheKey = () => 'postacie-cien';
  const vert = (sh, shade) => { Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${VERT(near && !shade, shade)}`).replace('#include <beginnormal_vertex>', 'vec3 pP = postac(position, normal); vec3 objectNormal = pN;').replace('#include <begin_vertex>', shade ? 'vec3 transformed = postac(position, vec3(0., 1., 0.));' : 'vec3 transformed = pP;'); };
  m.onBeforeCompile = (sh) => { vert(sh, false); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <color_fragment>', COLOR).replace('#include <lights_fragment_end>', LIGHT); if (near) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', BUMP); };
  d.onBeforeCompile = (sh) => { vert(sh, true); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vMapa; varying vec4 vMeta; uniform sampler2DArray tKolor;').replace('#include <map_fragment>', 'if (vMeta.y > 1.5 && texture(tKolor, vec3(vMapa, floor(vMeta.x + .5))).a < .5) discard;'); };
  return { m, d };
}

// Osobne pliki KTX2 (ten sam format po rozpakowaniu) złożone w jedną tablicę: jeden materiał na wszystkie postacie.
async function stack(loader, names, base, color) {
  const all = await Promise.all(names.map((n) => (n ? loader.loadAsync(`${base}${n}.ktx2`) : null))), a = all.find(Boolean); for (const t of all) if (t && (t.format !== a.format || t.mipmaps.length !== a.mipmaps.length)) throw new Error('Postacie: różne formaty tekstur');
  const mips = a.mipmaps.map((m, l) => { const data = new Uint8Array(m.data.byteLength * all.length); all.forEach((t, i) => { if (t) { const s = t.mipmaps[l].data; data.set(new Uint8Array(s.buffer, s.byteOffset, s.byteLength), i * m.data.byteLength); } }); return { data, width: m.width, height: m.height }; });
  const t = new THREE.CompressedArrayTexture(mips, a.mipmaps[0].width, a.mipmaps[0].height, all.length, a.format, a.type); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; t.needsUpdate = true; for (const o of all) o?.dispose(); return t;
}

export class Postacie {
  constructor(pool) { this.pool = pool; this.model = new Int8Array(MAX_PEOPLE).fill(-1); this.bare = new Uint8Array(MAX_PEOPLE); this.wait = new Map(); this.by = new Map(); this.wzor = new WeakMap(); this.used = MODELE.map(() => 0); this.on = false; this.meshes = []; this.uDalej = { value: 0 }; }
  credits = { label: 'Postacie przechodniów', value: '', sub: 'Microsoft Rocketbox (MIT, © 2020 Microsoft; Mar Gonzalez-Franco, Eyal Ofek, Markus Wojcik, Fang Ma), wersja rocketbox-threejs (MIT, © 2026 bassem chagra). Teksty licencji: /postacie/licencje.txt' };
  // Wczytuje pliki i przygotowuje shadery; dopiero potem ktokolwiek zmienia wygląd.
  async load(renderer, camera, target, base = `${import.meta.env.BASE_URL}postacie/`) {
    const loader = new KTX2Loader().setTranscoderPath(`${base}basis/`).detectSupport(renderer), W = loader.workerConfig; // Jeden format dla plików z przezroczystością i bez niej, bo inaczej nie złożą się w tablicę: BC7 (Maki i karty stacjonarne). Bez niego zostają dawne postacie.
    if (!W.bptcSupported) { loader.dispose(); throw new Error('karta bez BC7'); } for (const k in W) if (k.endsWith('Supported')) W[k] = k === 'bptcSupported';
    const res = await fetch(`${base}siatki.dat`); if (!res.ok) throw new Error(`Postacie: ${res.status}`);
    const buf = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(buf).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), at = 4 + n;
    const layers = Array(info.warstwy).fill(null); MODELE.forEach((m, i) => info.modele[i].w.forEach((l, k) => { if (k < 2 || l) layers[l] = `${(k === 1 && m.cialo) || m.id}-${k}`; })); const [kolor, rzezba] = await Promise.all([stack(loader, layers, base, true), stack(loader, MODELE.flatMap((m) => [`${m.id}-n0`, `${m.cialo ?? m.id}-n1`]), base, false)]); loader.dispose();
    // Kształty twarzy: wiersz = model × kształt, kolumna = numer wierzchołka.
    const wide = Math.max(...info.modele.map((m) => m.lod[0].fv + (m.lod[0].dv ?? 0))), face = new Uint16Array(wide * 4 * MODELE.length * K); info.modele.forEach((m, i) => m.lod[0].face.forEach(([o, s], k) => { const a = new Int8Array(buf, at + o, m.lod[0].fv * 3); for (let v = 0; v < m.lod[0].fv; v++) for (let c = 0; c < 3; c++) face[((i * K + k) * wide + v) * 4 + c] = THREE.DataUtils.toHalfFloat((a[v * 3 + c] / 127) * s); })); info.modele.forEach((m, i) => m.lod[0].dlon?.forEach(([o, s], k) => { const l = m.lod[0], a = new Int8Array(buf, at + o, l.dv * 3); for (let v = 0; v < l.dv; v++) for (let c = 0; c < 3; c++) face[((i * K + k) * wide + l.fv + v) * 4 + c] = THREE.DataUtils.toHalfFloat((a[v * 3 + c] / 127) * s); }));
    const tFace = new THREE.DataTexture(face, wide, MODELE.length * K, THREE.RGBAFormat, THREE.HalfFloatType); tFace.needsUpdate = true; const clips = clipTexture(), v4 = (f) => ({ value: MODELE.map((m, i) => new THREE.Vector4(...f(m, info.modele[i]))) });
    const U = { tBones: { value: clips }, uRows: { value: clips.image.height }, uCols: { value: clips.image.width / ROW }, tLook: { value: this.pool.look }, tFace: { value: tFace }, tKolor: { value: kolor }, tRzezba: { value: rzezba }, tOsoby: { value: this.osoby() }, uDalej: this.uDalej, uOd: { value: null }, uTime: worldUniforms.uTime, uLamps: worldUniforms.uLamps, uInfo: v4((m, q) => [...q.mean, (m.gora ? 1 : 0) + (m.dol ? 2 : 0) + (m.nogi ? 4 : 0), q.lod[0].fv]), uSkora: v4((m, q) => [...q.skin, m.kraj]) }, mats = [materials(U, true), materials(U, false)];
    this.near = this.mesh(info.modele, [0], buf, at, mats[0], 0, BLISKO, 'postacie blisko'); this.wide = this.mesh(info.modele, [1, 2], buf, at, mats[1], BLISKO, DALEKO, 'postacie dalej'); U.uOd.value = this.near.od[0]; this.near.castShadow = false;
    this.wide.onBeforeShadow = () => { this.wide._multiDrawCount = this.wide.n + this.near.n; }; this.wide.onAfterShadow = () => { this.wide._multiDrawCount = this.wide.n; }; // cień bliskich osób rzuca siatka średnia, jak w crowd.js
    this.meshes = [this.near, this.wide]; this.pool.scene.add(...this.meshes); for (const t of [kolor, rzezba, tFace]) { renderer.initTexture(t); await new Promise((r) => setTimeout(r, 30)); } await compile(renderer, this.meshes, camera, this.pool.scene, target); for (const m of this.meshes) m.visible = false; this.on = true; return this;
  }
  // Tekstura osób; siatki dostają jej wycinki jako iA, iB…, więc People.put() i lips() piszą do nich jak do zwykłych buforów.
  osoby() { const w = BLISKO + DALEKO, h = POLA.length + 2, t = (this.dane = new THREE.DataTexture(new Float32Array(w * h * 4), w, h, THREE.RGBAFormat, THREE.FloatType)); t.needsUpdate = true; return t; }
  // Siatki wszystkich modeli o podanych dokładnościach sklejone w jedną. `start` i `ile` [dokładność][model] = zakres indeksów, `od` = pierwszy wierzchołek modelu.
  mesh(modele, lods, buf, at, { m, d }, from, room, name) {
    const L = lods.flatMap((l) => modele.map((q) => q.lod[l])), V = L.reduce((n, l) => n + l.v, 0), g = new THREE.BufferGeometry(), idx = new Uint32Array(L.reduce((n, l) => n + l.i, 0)), od = [], start = [], ile = []; let v = 0, n = 0;
    for (const l of L) { const s = new Uint16Array(buf, at + l.idx, l.i); for (let k = 0; k < l.i; k++) idx[n + k] = s[k] + v; od.push(v); start.push(n * 4); ile.push(l.i); n += l.i; v += l.v; }
    for (const [key, T, o, k, norm] of [['position', Int16Array, 'pos', 4, true], ['normal', Int8Array, 'nor', 4, true], ['uv', Uint16Array, 'uv', 2, true], ['aBone', Uint8Array, 'bone', 4, false], ['aWeight', Uint8Array, 'w', 4, true], ['aMeta', Uint8Array, 'meta', 4, false]]) { const all = new T(V * k); L.forEach((l, i) => all.set(new T(buf, at + l[o], l.v * k), od[i] * k)); g.setAttribute(key, new THREE.BufferAttribute(all, k, norm)); }
    g.setIndex(new THREE.BufferAttribute(idx, 1)); const o = new THREE.Mesh(g, m), M = modele.length, part = (a) => lods.map((_, i) => a.slice(i * M, i * M + M)), D = this.dane.image, W = D.width * 4, view = (row, size) => ({ array: D.data.subarray(row * W + from * size, row * W + (from + room) * size) });
    // Pola, po których three.js rozpoznaje BatchedMesh. Samej klasy nie używamy: ma własną teksturę macierzy i kolejności, a tu miejsce i ruch osoby liczy nasz shader.
    Object.assign(o, { isBatchedMesh: true, _matricesTexture: null, _indirectTexture: null, _colorsTexture: null, _multiDrawStarts: new Int32Array(room + BLISKO), _multiDrawCounts: new Int32Array(room + BLISKO), _multiDrawCount: 0, od: part(od), start: part(start), ile: part(ile), room, n: 0, kto: new Int16Array(room) });
    POLA.forEach((k, i) => { o[k] = view(i, 4); }); o.iId = view(POLA.length, 1); o.iHand = view(POLA.length + 1, 2);
    o.customDepthMaterial = d; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.name = name; o.userData.place = 'both'; return o;
  }
  // Wybór modelu: ta sama płeć, wiek i karnacja co w garderobie, więc skład tłumu się nie zmienia; z pasujących bierze najrzadszy. Czarnoskóry model dostają tylko przyjezdni, bo oni rozmawiają po angielsku.
  pick(P, clip = '') {
    if (!P || P.kid) return -1; const U = this.used, siad = /^(lotus|hug|lean|lie)/.test(clip); let low = 1e9, l = []; MODELE.forEach((m, i) => { if (m.stary || m.w !== !!P.woman || m.shade !== P.shade || (P.shade === 2 && !P.guest) || (!m.w && clip === 'straps') || P.age < m.wiek[0] || P.age > m.wiek[1] || (siad && m.trawa === false)) return; if (U[i] < low) { low = U[i]; l = []; } if (U[i] === low) l.push(i); });
    if (!l.length) return -1; const i = l[Math.floor(hash(P.seed, 61) * l.length)]; U[i]++; return i;
  }
  cast(actors) { this.all = true; for (const a of actors) { const i = this.pick(a.who, a.clip); if (i >= 0) this.wait.set(a.row, [i, a, a.who]); } }
  // Zmiana wyglądu wtedy, gdy nikt nie patrzy: poza kadrem, daleko albo gdy osoby nie ma na ulicy.
  swap(a) { const q = this.wait.get(a.row); if (!q || q[1] !== a || !this.on) return; this.wait.delete(a.row); this.by.set(q[2], q[0]); if (this.kto(a.who) === q[2]) this.pool.dress(a, a.who); }
  // Osoba odkłada albo bierze rzecz (telefon, kubek): nowy opis `P` prowadzi do pierwotnego, więc model zostaje ten sam także po oddaniu rzeczy.
  kto(P) { return this.wzor.get(P) ?? P; }
  dalej(stary, P) { this.wzor.set(P, this.kto(stary)); }
  // Osoby w stałych miejscach: `list` = { id miejsca: id modelu }. Pula idlers.js przebiera ludzi przy zmianie miejsca, dlatego model idzie za osobą (`by`), a nie za wierszem.
  place(idlers, list) { for (const s of idlers.spots) { const i = MODELE.findIndex((m) => m.id === list[s.id]); if (i < 0) continue; s.who ??= person(s.seed, s.opt); const a = idlers.people.find((p) => p.spot === s); this.by.set(s.who, i); if (a) this.pool.dress(a, s.who); } }
  worn(a, P) { if (this.all && a.spot && !a.spot.rola && !a.spot.opt.fit && !a.spot.opt.style && !this.by.has(this.kto(P))) this.by.set(this.kto(P), this.pick(P, a.spot.clip)); const i = this.by.get(this.kto(P)) ?? -1; this.model[a.row] = i; if (i < 0) return P; const slots = new Set(KEEP.filter((s) => P.slots.has(s) && (s !== S.backpack || P.woman))); /* paski plecaka wchodzą w męskie marynarki */ this.bare[a.row] = slots.size ? 0 : 1; return { slots, look: P.look }; }
  begin() { for (const m of this.meshes) m.n = 0; }
  // Siatka, w której osoba dostaje następne miejsce (`n`), albo null, gdy wygląda po staremu.
  take(a, l) {
    const i = this.model[a.row]; if (i < 0) return null; let m = l ? this.wide : this.near; if (m.n >= m.room) m = this.wide; if (m.n >= m.room) return null;
    const k = m === this.wide && l > 1 ? 1 : 0; m._multiDrawStarts[m.n] = m.start[k][i]; m._multiDrawCounts[m.n] = m.ile[k][i]; m.kto[m.n] = i; return m;
  }
  // Usta: rozwarcie z głośności nagrania (a.open), a kształt samogłoski zmienia się z każdą sylabą; w przerwach mówiący zamyka wargi.
  lips(a, m, i, dt) {
    { const g = (a.grip ?? 0) >= 8 ? 2 : (a.grip ?? 0) >= 4 ? 3 : 0, H = DLONIE[ruch(a)] ?? LUZ, D = (a.dlon ??= [H[0], H[1]]), z = Math.min(1, dt * 9); for (let j = 0; j < 2; j++) { D[j] += ((g & (j + 1) ? 0.85 : H[j]) - D[j]) * z; m.iHand.array[i * 2 + j] = D[j]; } }
    const L = (a.usta ??= { k: 0, o: 0, on: false, w: [0, 0, 0, 0] }), o = a.open ?? 0; if (o > 0.22 && !L.on) { L.on = true; L.k++; } else if (o < 0.12) L.on = false;
    const u = hash(a.row * 0.013 + 0.1, L.k), kind = u < 0.42 ? 0 : u < 0.68 ? 1 : 2, says = !!a.talk?.says, k = Math.min(1, dt * 22); for (let j = 0; j < 4; j++) { const want = j === 3 ? (says && o < 0.1 ? 0.45 : 0) : j === kind ? Math.min(1, o * (j ? 1.15 : 0.75)) : 0.12 * o; L.w[j] += (want - L.w[j]) * k; m.iMouth.array[i * 4 + j] = L.w[j] < 0.004 ? 0 : L.w[j]; }
  }
  end() {
    const N = this.near, W = this.wide; for (let j = 0; j < N.n; j++) { W._multiDrawStarts[W.n + j] = W.start[0][N.kto[j]]; W._multiDrawCounts[W.n + j] = W.ile[0][N.kto[j]]; }
    N._multiDrawCount = N.n; W._multiDrawCount = this.uDalej.value = W.n; N.visible = N.n > 0; W.visible = N.n + W.n > 0; if (W.visible) this.dane.needsUpdate = true;
  }
}

// Piesi z symulacji i ich towarzysze. Zwraca obiekt widoczny w People jako `nowe`; błąd zostawia dawne postacie.
export async function wlacz(crowd, idlers, renderer, camera, target, all) { const N = new Postacie(crowd.pool); try { await N.load(renderer, camera, target); } catch (e) { crowd.pool.scene.remove(...N.meshes); throw e; } if (all) N.cast(crowd.walkers.flatMap((a) => (a.mate ? [a, a.mate] : [a]))); crowd.pool.nowe = N; N.place(idlers, NA_PATELNI); if (all) for (const p of idlers.people) if (p.spot?.who && !p.spot.rola) crowd.pool.dress(p, p.spot.who); return N; }
