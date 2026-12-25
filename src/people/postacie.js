// Nowe postacie na próbę (?postacie=nowe): część pieszych dostaje siatki i tekstury Microsoft Rocketbox (MIT, docs/postacie-zrodla.md). Bez parametru ten plik się nie wczytuje.
// Ruch, światło, miejsce i rola zostają te same: siatki mają nasz szkielet (scripts/postacie.mjs), a shader czyta te same bufory instancji i teksturę ruchu co human.js.
// Z naszej postaci zostają tylko rzeczy trzymane i noszone (torba, telefon, kubek): `slots()` wycina resztę z wiersza wyglądu.
import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { SLOT as S } from './body.js';
import { J, ROW } from './rig.js';
import { clipTexture, COLS, MAX_PEOPLE } from './human.js';
import { MODELE, KSZTALTY, NA_PATELNI } from './postacie-spis.js';
import { person } from './wardrobe.js';
import { hash } from './roles.js';
import { worldUniforms } from '../world/shared.js';
import { compile } from '../world/shaders.js';

const ROOM = 10, EACH = 4, KEEP = [S.backpack, S.tote, S.cross, S.phone, S.cup, S.ice, S.sack, S.trolley], K = KSZTALTY.length, F = (v) => v.toFixed(4);
const VERT = (near, shade) => `attribute vec4 aBone, aWeight, aMeta, iA, iB, iFx, iTurn, iMouth; attribute float iId; uniform sampler2D tBones, tLook; uniform float uRows, uCols; uniform vec4 uInfo[${MODELE.length}]; ${near ? 'uniform highp sampler2D tFace; uniform float uTime;' : ''}
  varying vec2 vMapa; varying vec4 vMeta; ${shade ? '' : 'varying vec3 vTop, vLow; varying vec4 vZ; varying float vIn;'} vec3 pN;
  vec4 bx(float x, float row){ float y = row / uRows, q = floor(y); return textureLod(tBones, vec2((x + .5 + q * ${ROW}.) / (${ROW}. * uCols), y - q), 0.); }
  void bone(float b, float w, inout vec4 r0, inout vec4 r1, inout vec4 r2){ if (w < .004) return; float k = iB.z, x = b * 3.; vec4 a = bx(x, iB.x), c = bx(x + 1., iB.x), d = bx(x + 2., iB.x); if (k > .004) { a = mix(a, bx(x, iB.y), k); c = mix(c, bx(x + 1., iB.y), k); d = mix(d, bx(x + 2., iB.y), k); } r0 += w * a; r1 += w * c; r2 += w * d; }
  ${near ? `void ksztalt(int k, float w, inout vec3 p){ if (abs(w) > .004) p += w * texelFetch(tFace, ivec2(gl_VertexID, int(aMeta.z + .5) * ${K} + k), 0).xyz; }` : ''}
  vec4 wyglad(int k){ return texelFetch(tLook, ivec2(k, int(iId + .5)), 0); }
  vec3 postac(vec3 p, vec3 n){
    p *= 2.; vMapa = uv; vMeta = aMeta; float ins = mod(iFx.x, 4.); ${shade ? 'if (ins > .5) { pN = n; return vec3(0.); }' : ''}
    float head = 0., hand = 0., arm = 0., foot = 0., up = 0.; for (int i = 0; i < 4; i++) { float b = aBone[i], w = aWeight[i]; if (abs(b - 3.) < .5) head += w; if (b > 3.5 && b < 7.5) arm += w; if (b > 7.5 && b < 9.5) hand += w; if (b > 13.5) foot += w; if (b < 9.5) up += w * clamp((b - .5) * .5 + .25, 0., 1.); }
    vec4 sec = wyglad(6); float girth = clamp(wyglad(4).a - 1., -.06, .13);
    ${near ? `if (gl_VertexID < int(uInfo[int(aMeta.z + .5)].w + .5)) { float bt = fract(uTime * (.17 + .09 * fract(sec.a * 17.)) + sec.a * 7.) * 5., bl = smoothstep(0., .09, bt) * smoothstep(.26, .13, bt); // mruganie jak w human.js
      ksztalt(0, iMouth.x, p); ksztalt(1, iMouth.y, p); ksztalt(2, iMouth.z, p); ksztalt(3, iMouth.w, p); ksztalt(4, max(iFx.z, 0.) + .12 * fract(sec.a * 41.), p); ksztalt(5, max(-iFx.z, 0.), p); ksztalt(6, max(iFx.w, 0.), p); ksztalt(7, max(-iFx.w, 0.), p); ksztalt(8, bl, p); }` : ''}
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
  constructor(pool) { this.pool = pool; this.model = new Int8Array(MAX_PEOPLE).fill(-1); this.bare = new Uint8Array(MAX_PEOPLE); this.wait = new Map(); this.by = new Map(); this.on = false; this.meshes = []; }
  credits = { label: 'Postacie przechodniów', value: '', sub: 'Microsoft Rocketbox (MIT, © 2020 Microsoft; Mar Gonzalez-Franco, Eyal Ofek, Markus Wojcik, Fang Ma), wersja rocketbox-threejs (MIT, © 2026 bassem chagra). Teksty licencji: /postacie/licencje.txt' };
  // Wczytuje pliki i przygotowuje shadery; dopiero potem ktokolwiek zmienia wygląd.
  async load(renderer, camera, target, base = `${import.meta.env.BASE_URL}postacie/`) {
    const loader = new KTX2Loader().setTranscoderPath(`${base}basis/`).detectSupport(renderer), W = loader.workerConfig, res = await fetch(`${base}siatki.bin`); if (!res.ok) throw new Error(`Postacie: ${res.status}`); // Jeden format dla plików z przezroczystością i bez niej, bo inaczej nie złożą się w tablicę: BC7 (Maki i karty stacjonarne). Bez niego zostają dawne postacie.
    if (!W.bptcSupported) throw new Error('karta bez BC7'); for (const k in W) if (k.endsWith('Supported')) W[k] = k === 'bptcSupported';
    const buf = await res.arrayBuffer(), n = new DataView(buf).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), at = 4 + n;
    const layers = Array(info.warstwy).fill(null); MODELE.forEach((m, i) => info.modele[i].w.forEach((l, k) => { if (k < 2 || l) layers[l] = `${m.id}-${k}`; })); const [kolor, rzezba] = await Promise.all([stack(loader, layers, base, true), stack(loader, MODELE.flatMap((m) => [`${m.id}-n0`, `${m.id}-n1`]), base, false)]); loader.dispose();
    // Kształty twarzy: wiersz = model × kształt, kolumna = numer wierzchołka.
    const wide = Math.max(...info.modele.map((m) => m.lod[0].fv)), face = new Uint16Array(wide * 4 * MODELE.length * K); info.modele.forEach((m, i) => m.lod[0].face.forEach(([o, s], k) => { const a = new Int8Array(buf, at + o, m.lod[0].fv * 3); for (let v = 0; v < m.lod[0].fv; v++) for (let c = 0; c < 3; c++) face[((i * K + k) * wide + v) * 4 + c] = THREE.DataUtils.toHalfFloat((a[v * 3 + c] / 127) * s); }));
    const tFace = new THREE.DataTexture(face, wide, MODELE.length * K, THREE.RGBAFormat, THREE.HalfFloatType); tFace.needsUpdate = true; const clips = clipTexture(), v4 = (f) => ({ value: MODELE.map((m, i) => new THREE.Vector4(...f(m, info.modele[i]))) });
    const U = { tBones: { value: clips }, uRows: { value: clips.image.height }, uCols: { value: COLS }, tLook: { value: this.pool.look }, tFace: { value: tFace }, tKolor: { value: kolor }, tRzezba: { value: rzezba }, uTime: worldUniforms.uTime, uLamps: worldUniforms.uLamps, uInfo: v4((m, q) => [...q.mean, (m.gora ? 1 : 0) + (m.dol ? 2 : 0) + (m.nogi ? 4 : 0), q.lod[0].fv]), uSkora: v4((m, q) => [...q.skin, m.kraj]) }, mats = [materials(U, true), materials(U, false)];
    this.sets = [0, 1, 2].map((lod) => info.modele.map((m, i) => this.mesh(m.lod[lod], buf, at, mats[lod ? 1 : 0], `postacie ${MODELE[i].id}-${lod}`)));
    this.meshes = this.sets.flat(); this.pool.scene.add(...this.meshes); for (const t of [kolor, rzezba, tFace]) { renderer.initTexture(t); await new Promise((r) => setTimeout(r, 30)); } await compile(renderer, [this.sets[0][0], this.sets[1][0]], camera, this.pool.scene, target); for (const m of this.meshes) m.visible = false; this.on = true; return this;
  }
  mesh(l, buf, at, { m, d }, name) {
    const g = new THREE.InstancedBufferGeometry(), a = (T, o, n, k, norm) => new THREE.BufferAttribute(new T(buf, at + o, n * k), k, norm); g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, at + l.idx, l.i), 1)); g.setAttribute('position', a(Int16Array, l.pos, l.v, 4, true)); g.setAttribute('normal', a(Int8Array, l.nor, l.v, 4, true)); g.setAttribute('uv', a(Uint16Array, l.uv, l.v, 2, true)); g.setAttribute('aBone', a(Uint8Array, l.bone, l.v, 4, false)); g.setAttribute('aWeight', a(Uint8Array, l.w, l.v, 4, true)); g.setAttribute('aMeta', a(Uint8Array, l.meta, l.v, 4, false));
    const o = new THREE.Mesh(g, m); for (const [k, s] of [['iA', 4], ['iB', 4], ['iId', 1], ['iFx', 4], ['iTurn', 4], ['iMouth', 4]]) { o[k] = new THREE.InstancedBufferAttribute(new Float32Array(ROOM * s), s).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, o[k]); } g.instanceCount = 0; o.n = 0; o.customDepthMaterial = d; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.name = name; o.userData.place = 'both'; return o;
  }
  // Wybór osób: ta sama płeć, wiek i karnacja co w garderobie, więc skład tłumu się nie zmienia. Czarnoskóry model dostają tylko przyjezdni, bo oni rozmawiają po angielsku.
  cast(actors) {
    const used = MODELE.map(() => 0); for (const a of actors) { const P = a.who; if (!P || P.kid) continue; const h = hash(P.seed, 61); const fit = MODELE.map((m, i) => i).filter((i) => { const m = MODELE[i]; return m.w === !!P.woman && m.shade === P.shade && (P.shade !== 2 || P.guest) && (m.w || !P.slots.has(S.backpack)) && P.age >= m.wiek[0] && P.age <= m.wiek[1] && used[i] < EACH; }); if (!fit.length) continue;
      const low = Math.min(...fit.map((i) => used[i])), l = fit.filter((i) => used[i] === low), i = l[Math.floor(h * l.length)]; used[i]++; this.wait.set(a.row, [i, a, P]); } this.used = used;
  }
  // Zmiana wyglądu wtedy, gdy nikt nie patrzy: poza kadrem, daleko albo gdy osoby nie ma na ulicy.
  swap(a) { const q = this.wait.get(a.row); if (!q || q[1] !== a || !this.on) return; this.wait.delete(a.row); this.by.set(q[2], q[0]); if (a.who === q[2]) this.pool.dress(a, a.who); }
  // Osoby w stałych miejscach: `list` = { id miejsca: id modelu }. Pula idlers.js przebiera ludzi przy zmianie miejsca, dlatego model idzie za osobą (`by`), a nie za wierszem.
  place(idlers, list) { for (const s of idlers.spots) { const i = MODELE.findIndex((m) => m.id === list[s.id]); if (i < 0) continue; s.who ??= person(s.seed, s.opt); const a = idlers.people.find((p) => p.spot === s); this.by.set(s.who, i); if (a) this.pool.dress(a, s.who); } }
  worn(a, P) { const i = this.by.get(P) ?? -1; this.model[a.row] = i; if (i < 0) return P; const slots = new Set(KEEP.filter((s) => P.slots.has(s))); this.bare[a.row] = slots.size ? 0 : 1; return { slots, look: P.look }; }
  begin() { for (const m of this.meshes) m.n = 0; }
  // Miejsce w buforach albo null, gdy osoba wygląda po staremu.
  take(a, l) { const i = this.model[a.row]; if (i < 0) return null; const m = this.sets[l][i]; return m.n < ROOM ? m : null; }
  // Usta: rozwarcie z głośności nagrania (a.open), a kształt samogłoski zmienia się z każdą sylabą; w przerwach mówiący zamyka wargi.
  lips(a, m, i, dt) {
    const L = (a.usta ??= { k: 0, o: 0, on: false, w: [0, 0, 0, 0] }), o = a.open ?? 0; if (o > 0.22 && !L.on) { L.on = true; L.k++; } else if (o < 0.12) L.on = false;
    const u = hash(a.row * 0.013 + 0.1, L.k), kind = u < 0.42 ? 0 : u < 0.68 ? 1 : 2, says = !!a.talk?.says, k = Math.min(1, dt * 22); for (let j = 0; j < 4; j++) { const want = j === 3 ? (says && o < 0.1 ? 0.45 : 0) : j === kind ? Math.min(1, o * (j ? 1.15 : 0.75)) : 0.12 * o; L.w[j] += (want - L.w[j]) * k; m.iMouth.array[i * 4 + j] = L.w[j] < 0.004 ? 0 : L.w[j]; }
  }
  end() { for (const m of this.meshes) { m.visible = m.n > 0; m.geometry.instanceCount = m.n; if (!m.n) continue; for (const k of ['iA', 'iB', 'iId', 'iFx', 'iTurn', 'iMouth']) { const b = m[k]; b.clearUpdateRanges(); b.addUpdateRange(0, m.n * b.itemSize); b.needsUpdate = true; } } }
}

// Piesi z symulacji i ich towarzysze. Zwraca obiekt widoczny w People jako `nowe`; błąd zostawia dawne postacie.
export async function wlacz(crowd, idlers, renderer, camera, target, all) { const N = new Postacie(crowd.pool); await N.load(renderer, camera, target); if (all) N.cast(crowd.walkers.flatMap((a) => (a.mate ? [a, a.mate] : [a]))); crowd.pool.nowe = N; N.place(idlers, NA_PATELNI); return N; }
