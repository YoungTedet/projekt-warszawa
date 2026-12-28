import * as THREE from 'three';
import { bakeClips } from './clips.js';
import { siatkaRzeczy, SLOT, MAT } from './rzeczy-siatka.js';
import { ROW, J, BONE } from './rig.js';
import { NOISE } from '../world/noise.js';
import { worldUniforms } from '../world/shared.js';
import { dopisz, Nagrania, PARTIA, WIOTKIE } from './nagrania.js';

// Wspólne dla wszystkich ludzi: tekstura ruchu, warstwa gestów, cienie stóp i materiał rzeczy trzymanych w dłoniach (siatka: rzeczy-siatka.js, kolory i zestaw rzeczy osoby: tekstura `tLook`).
// Samych ludzi rysuje miasto.js. Dawny shader skóry, twarzy, włosów i ubrań leży w archiwum/ludzie/src/human.js.
export const LOOK_W = 14, MAX_PEOPLE = 1664;
const baked = bakeClips();
export const CLIPS = baked.CLIPS, COLS = dopisz(CLIPS, baked.height); // nagrania (nagrania.js) leżą w dalszych kolumnach tekstury
// `cykle`: ile pełnych kroków ma nagranie chodu; f zawsze liczy pojedyncze cykle.
export const rowOf = (clip, f) => { const c = CLIPS[clip]; if (c.cykle > 1) f /= c.cykle; return c.row + 0.5 + (f - Math.floor(f)) * c.n; };

export function boneTexture(data, height, cols = 1) {
  const h = new Uint16Array(data.length * cols), W = ROW * 4; for (let i = 0; i < data.length; i++) h[cols === 1 ? i : Math.floor(i / W) * W * cols + (i % W)] = THREE.DataUtils.toHalfFloat(data[i]);
  const t = new THREE.DataTexture(h, ROW * cols, height, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
export function lookTexture(rows = MAX_PEOPLE) { const t = new THREE.DataTexture(new Float32Array(LOOK_W * 4 * rows), LOOK_W, rows, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; }
let clipTex; export const clipTexture = () => (clipTex ??= boneTexture(baked.data, baked.height, COLS));
// Kości z klipu w fazie f (jak rowOf), wpisane do `out`; dla postaci z własną teksturą kości.
export function kosciKlipu(clip, f, out) { const c = CLIPS[clip], W = ROW * 4, y = (f - Math.floor(f)) * c.n, i = Math.floor(y), k = y - i, a = (c.row + i) * W, b = (c.row + ((i + 1) % c.n)) * W, D = baked.data; for (let j = 0; j < W; j++) out[j] = D[a + j] + (D[b + j] - D[a + j]) * k; return out; }
export const maKosci = (clip) => !!CLIPS[clip] && CLIPS[clip].row + CLIPS[clip].n <= baked.height; // nagrania są tylko w teksturze
let recorded; export const nagrania = () => { if (!recorded) { const b = new THREE.DataTexture(new Uint16Array(ROW * 4 * PARTIA), ROW, PARTIA, THREE.RGBAFormat, THREE.HalfFloatType); recorded = new Nagrania(CLIPS, clipTexture(), baked.height, THREE.DataUtils.toHalfFloat, b); recorded.box = new THREE.Box2(new THREE.Vector2(), new THREE.Vector2()); recorded.to = new THREE.Vector3(); recorded.zywe = new THREE.DataTexture(new Uint16Array(ROW * 4 * WIOTKIE), ROW, WIOTKIE, THREE.RGBAFormat, THREE.HalfFloatType); } return recorded; }; // People.update() woła tick(), main.js start()

const F = (v) => v.toFixed(4);
// Druga warstwa ruchu: głowa i ręce z innego klipu niż nogi (gesty w marszu, gesty.js). iUp = (wiersz, waga gestu, maska, ±(1 + waga rzeczy w dłoni)). Maska: 1 głowa, 2 lewa ręka, 4 prawa ręka gestu, 8, 16 i 32 to samo dla rzeczy niesionej; minus = odbicie lustrzane (gest nagrany prawą ręką robi lewa).
// Kości z warstwy liczymy względem jej klatki piersiowej i przenosimy na klatkę z chodu, więc tułów dalej pracuje w rytmie kroku. `kosc(x, wiersz)` = teksel z tekstury ruchu.
export const GORA = (kosc) => `
  float gora(float b){ float p = abs(iUp.w) - 1.; if (b < 2.5 || b > 9.5 || max(p, iUp.y) < .004) return 0.; int bit = b < 3.5 ? 1 : mod(b + .5, 2.) < 1. ? 2 : 4, m = int(iUp.z + .5); return max((m & (bit << 3)) != 0 ? p : 0., (m & bit) != 0 ? iUp.y : 0.); }
  // Teksel kości z warstwy; w odbiciu bierze kość z drugiej strony i odwraca oś z.
  vec4 gest(float x){ if (iUp.w > -.5) return ${kosc}(x, iUp.x); float b = floor(x / 3. + .01), i = x - b * 3.; if (b > 3.5) b += mod(b + .5, 2.) < 1. ? 1. : -1.; return ${kosc}(b * 3. + i, iUp.x) * (i < 1.5 ? vec4(1., 1., -1., 1.) : vec4(-1., -1., 1., -1.)); }
  void naklad(vec4 g0, vec4 g1, vec4 g2, float w, inout vec4 r0, inout vec4 r1, inout vec4 r2){ float k = iB.z; vec4 c0 = ${kosc}(6., iB.x), c1 = ${kosc}(7., iB.x), c2 = ${kosc}(8., iB.x), h0 = gest(6.), h1 = gest(7.), h2 = gest(8.); if (k > .004) { c0 = mix(c0, ${kosc}(6., iB.y), k); c1 = mix(c1, ${kosc}(7., iB.y), k); c2 = mix(c2, ${kosc}(8., iB.y), k); }
    vec3 a = vec3(dot(c0.xyz, h0.xyz), dot(c0.xyz, h1.xyz), dot(c0.xyz, h2.xyz)), b = vec3(dot(c1.xyz, h0.xyz), dot(c1.xyz, h1.xyz), dot(c1.xyz, h2.xyz)), c = vec3(dot(c2.xyz, h0.xyz), dot(c2.xyz, h1.xyz), dot(c2.xyz, h2.xyz)), t = vec3(h0.w, h1.w, h2.w);
    r0 += a.x * g0 + a.y * g1 + a.z * g2; r1 += b.x * g0 + b.y * g1 + b.z * g2; r2 += c.x * g0 + c.y * g1 + c.z * g2; r0.w += w * (c0.w - dot(a, t)); r1.w += w * (c1.w - dot(b, t)); r2.w += w * (c2.w - dot(c, t)); }`;
const VERT = (far) => `attribute vec4 aSkin; attribute vec3 aMat; attribute vec4 iA, iB; attribute float iId; attribute vec4 iFx, iTurn, iUp; uniform sampler2D tBones, tLook; uniform float uRows, uCols; varying float vIn; varying vec4 vCol; varying vec3 vP; vec3 sN;
  vec4 look(int k){ return texelFetch(tLook, ivec2(k, int(iId + 0.5)), 0); }
  vec4 klatka(float x, float row){ float y = row / uRows, q = floor(y); return textureLod(tBones, vec2((x + .5 + q * ${ROW}.) / (${ROW}. * uCols), y - q), 0.); }${GORA('klatka')}
  void addBone(float b, float row, float w, inout vec4 r0, inout vec4 r1, inout vec4 r2){ if (w < 0.004) return; float x = b * 3.; r0 += w * klatka(x, row); r1 += w * klatka(x + 1., row); r2 += w * klatka(x + 2., row); }
  vec3 rzecz(vec3 p, vec3 n, float shade){
    vIn = mod(iFx.x, 4.); if (shade > 0.5 && vIn > 0.5) { sN = n; return vec3(0.); } // kto siedzi w pojeździe, nie rzuca własnego cienia
    vec4 m = look(8); float slot = aSkin.w, bits = slot < 15.5 ? m.${far ? 'z' : 'x'} : slot < 31.5 ? m.${far ? 'w' : 'y'} : slot < 47.5 ? look(10).${far ? 'y' : 'x'} : look(13).${far ? 'y' : 'x'}; if (((uint(bits + 0.5) >> uint(mod(slot + 0.5, 16.))) & 1u) == 0u) { sN = n; return vec3(0.); } // tej rzeczy osoba nie ma
    vec4 a = vec4(0.), b = vec4(0.), c = vec4(0.); float k = iB.z, g0 = gora(aSkin.x), g1 = gora(aSkin.y), wx = (1. - aSkin.z) * (1. - g0), wy = aSkin.z * (1. - g1); addBone(aSkin.x, iB.x, wx * (1. - k), a, b, c); addBone(aSkin.y, iB.x, wy * (1. - k), a, b, c);
    if (k > 0.004) { addBone(aSkin.x, iB.y, wx * k, a, b, c); addBone(aSkin.y, iB.y, wy * k, a, b, c); }
    if (g0 + g1 > 0.) { float x = (1. - aSkin.z) * g0, y = aSkin.z * g1, s = aSkin.x * 3., t = aSkin.y * 3.; vec4 u = vec4(0.), v = u, w = u; if (x > .004) { u += x * gest(s); v += x * gest(s + 1.); w += x * gest(s + 2.); } if (y > .004) { u += y * gest(t); v += y * gest(t + 1.); w += y * gest(t + 2.); } naklad(u, v, w, x + y, a, b, c); } // gest w marszu
    vec4 q = vec4(p, 1.); p = vec3(dot(a, q), dot(b, q), dot(c, q)) * iB.w; n = vec3(dot(a.xyz, n), dot(b.xyz, n), dot(c.xyz, n));
    if (iTurn.z != 0.) { vec2 up = clamp((aSkin.xy - 0.5) * 0.5 + 0.25, 0., 1.); up = mix(up, vec2(0.), step(9.5, aSkin.xy)); float t = iTurn.z * mix(up.x, up.y, aSkin.z), cy = cos(t), sy = sin(t); p.xz = vec2(p.x * cy + p.z * sy, p.z * cy - p.x * sy); n.xz = vec2(n.x * cy + n.z * sy, n.z * cy - n.x * sy); }
    if (iFx.y != 0.) { float r = sin(iFx.y), k = cos(iFx.y); p.yz = vec2(p.y * k - p.z * r, p.z * k + p.y * r); n.yz = vec2(n.y * k - n.z * r, n.z * k + n.y * r); } // przechył w zakręcie
    float s = sin(iA.w), o = cos(iA.w); sN = normalize(vec3(n.x * o - n.z * s, n.y, n.x * s + n.z * o)); return vec3(p.x * o - p.z * s, p.y, p.x * s + p.z * o) + iA.xyz;
  }`;
const PAINT = `int mt = int(aMat.x + 0.5); float ziarno = look(6).a; vP = position; vCol = vec4(mt == 6 ? look(4).rgb : mt == 8 ? look(6).rgb : mt == 7 ? vec3(0.018, 0.018, 0.02) : mt == 10 ? vec3(0.05, 0.07, 0.1) : mt == 12 ? vec3(0.86, 0.72, 0.58) : mt == 13 ? vec3(0.42, 0.2, 0.075) : mt == 14 ? vec3(0.62, 0.38, 0.17) : mt == 16 ? vec3(0.30, 0.42, 0.09)
      : mt == 17 ? vec3(0.07, 0.16, 0.04) : mt == 18 ? vec3(0.72, 0.72, 0.60) : mt == 19 ? vec3(0.78, 0.25, 0.36) : mt == 20 ? (fract(ziarno * 53.) < 0.5 ? vec3(0.33, 0.46, 0.14) : vec3(0.23, 0.11, 0.045)) /* matcha albo mrożona kawa */ : look(6).rgb, aMat.x);`;
const FRAG_HEAD = `varying vec4 vCol; varying vec3 vP; varying float vIn; uniform float uLamps; float gloss = 0.; ${NOISE}`;
const FRAG_COLOR = `#include <color_fragment>
  { vec3 c = vCol.rgb; int m = int(vCol.a + 0.5); float near = 1. - smoothstep(0.0012, 0.006, max(fwidth(vP.x) + fwidth(vP.z), fwidth(vP.y))); if (m == 6) c *= 0.94 + 0.1 * nVal(vP.zy * 400.) * near; else if (m == 7) gloss = 0.9; else if (m == 13) { gloss = 0.4; c *= 0.8 + 0.4 * nVal(vec2(vP.y * 90., vP.z * 12.)); } else if (m == 14) c *= mix(0.95, 0.75 + 0.4 * step(0.5, fract((vP.y + vP.x) * 90.)), near);
    if (m != 10) c *= 1. - 0.30 * smoothstep(0.38, 0.95, dot(c, vec3(0.3, 0.59, 0.11))); diffuseColor.rgb = c; }`;
// Połysk plastiku i lakieru, ekran telefonu nocą, wnętrze pojazdu (bez słońca, w autobusie i tramwaju światło lamp).
const FRAG_LIGHT = `#include <lights_fragment_end>
  { vec3 V = normalize(vViewPosition);
  #if NUM_DIR_LIGHTS > 0
    float nh = max(dot(normal, normalize(directionalLights[0].direction + V)), 0.), lit = min(1., reflectedLight.directDiffuse.g / max(0.02, diffuseColor.g)); reflectedLight.directDiffuse += directionalLights[0].color * lit * gloss * vec3(0.16 * pow(nh, gloss > .8 ? 90. : 22.));
  #endif
    if (gloss > .8) reflectedLight.indirectDiffuse += 0.10 * pow(1. - max(dot(normal, V), 0.), 3.); if (int(vCol.a + 0.5) == 10) totalEmissiveRadiance += vec3(0.35, 0.45, 0.6) * (0.35 + 0.8 * uLamps);
    if (vIn > 0.5) { reflectedLight.directDiffuse *= 0.12; reflectedLight.indirectDiffuse *= 0.8; if (vIn > 1.5) reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1., 0.93, 0.8) * (0.08 + 0.75 * uLamps) * (0.55 + 0.45 * normalize(normal * mat3(viewMatrix)).y); } }`;

export function materialRzeczy(tBones, tLook, far = false) {
  const U = { tBones: { value: tBones }, tLook: { value: tLook }, uRows: { value: tBones.image.height }, uCols: { value: tBones.image.width / ROW } }, vert = VERT(far);
  const m = new THREE.MeshLambertMaterial(), d = new THREE.MeshDepthMaterial({ depthPacking: THREE.BasicDepthPacking });
  m.customProgramCacheKey = () => `rzeczy-ludzi${far}`; d.customProgramCacheKey = () => `rzeczy-ludzi-cien${far}`;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, { uLamps: worldUniforms.uLamps });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${vert}`).replace('#include <beginnormal_vertex>', 'vec3 sP = rzecz(position, normal, 0.); vec3 objectNormal = sN;').replace('#include <begin_vertex>', `vec3 transformed = sP; { ${PAINT} }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${FRAG_HEAD}`).replace('#include <color_fragment>', FRAG_COLOR).replace('#include <lights_fragment_end>', FRAG_LIGHT);
  };
  d.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${vert}`).replace('#include <begin_vertex>', 'vec3 transformed = rzecz(position, vec3(0., 1., 0.), 1.);'); };
  return { material: m, depth: d };
}

// Siatka z buforami instancji: iA = pozycja i kąt, iB = wiersze klatek, mieszanie, wzrost, iId = wiersz wyglądu, iFx = (0 ulica, 1 auto, 2 autobus lub tramwaj, do tego +4 obie dłonie zaciśnięte, +8 tylko prawa; przechył w prawo), iTurn = skręt głowy w lewo, pochylenie głowy, skręt tułowia, iUp = gest.
const rzeczy = new Map();
export function siatkaWDloniach(woman, lod, mats, capacity) {
  const key = `${woman}${lod}`; if (!rzeczy.has(key)) rzeczy.set(key, siatkaRzeczy(woman, lod));
  const src = rzeczy.get(key), g = new THREE.InstancedBufferGeometry(); g.index = src.index; for (const k in src.attributes) g.setAttribute(k, src.attributes[k]);
  const at = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(capacity * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
  const o = new THREE.Mesh(g, mats.material); o.iA = at('iA', 4); o.iB = at('iB', 4); o.iId = at('iId', 1); o.iFx = at('iFx', 4); o.iTurn = at('iTurn', 4); o.iUp = at('iUp', 4); g.instanceCount = 0; o.customDepthMaterial = mats.depth; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.name = `rzeczy ludzi ${woman ? 'k' : 'm'}${lod}`; return o;
}
export { SLOT, MAT };

// Cienie kontaktowe: trzy miękkie plamy na osobę (lewa stopa, prawa stopa, tułów) na podłożu. Stopy biorą położenie z kości, więc plama znika, gdy but idzie w górę.
// Ujemny wzrost w iB.w = osoba z obsady (miasto.js): ciemniejszy, wyraźniejszy ślad tuż przy podeszwie.
export function contactMesh(capacity) {
  const g = new THREE.InstancedBufferGeometry(), P = [], I = []; for (let k = 0; k < 3; k++) { for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push(x, k, z); const o = k * 4; I.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const at = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
  const t = clipTexture(), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: { tBones: { value: t }, uRows: { value: t.image.height }, uCols: { value: t.image.width / ROW } },
    vertexShader: `attribute vec4 iA, iB; uniform sampler2D tBones; uniform float uRows, uCols; varying vec3 vQ; varying float vK, vN;
      vec4 tx(float x, float row){ float y = row / uRows, q = floor(y); return textureLod(tBones, vec2((x + 0.5 + q * ${ROW}.) / (${ROW}. * uCols), y - q), 0.); }
      vec3 at(float b, vec3 p){ vec4 q = vec4(p, 1.); vec3 u = vec3(dot(tx(b * 3., iB.x), q), dot(tx(b * 3. + 1., iB.x), q), dot(tx(b * 3. + 2., iB.x), q)); if (iB.z > 0.004) u = mix(u, vec3(dot(tx(b * 3., iB.y), q), dot(tx(b * 3. + 1., iB.y), q), dot(tx(b * 3. + 2., iB.y), q)), iB.z); return u * abs(iB.w); }
      void main(){ float k = position.y, nowa = step(iB.w, 0.); vK = k; vN = nowa; vec2 q = position.xz; vec3 c, h; vec2 d = vec2(1., 0.), r; float a;
        if (k < 1.5) { float s = k < 0.5 ? -1. : 1., b = k < 0.5 ? ${BONE.footL}. : ${BONE.footR}.; c = at(b, vec3(-0.045, 0., s * ${F(J.hipZ)})); h = at(b, vec3(0.155, 0., s * ${F(J.hipZ)})); d = h.xz - c.xz; float L = max(length(d), 1e-3); d /= L; float lo = min(c.y, h.y), up = max(c.y, h.y); a = 0.88 * smoothstep(0.10, 0.0, lo) * (1. - 0.45 * smoothstep(0.02, 0.14, up)); c = mix(c, h, up == h.y ? 0.5 - min(up * 2.5, 0.35) : 0.5 + min(up * 2.5, 0.35)); r = vec2(0.10 + L * 0.52, 0.135); if (nowa > .5) { a *= 1.12; r = vec2(0.095 + L * 0.5, 0.115); } }
        else { c = at(0., vec3(0.04, 0.95, 0.)); a = (0.50 + 0.12 * nowa) * smoothstep(1.6, 0.5, c.y); r = vec2(0.46, 0.52); }
        vec2 o = c.xz + d * q.x * r.x + vec2(-d.y, d.x) * q.y * r.y; float s = sin(iA.w), n = cos(iA.w); vec4 V = viewMatrix * vec4(o.x * n - o.y * s + iA.x, iA.y + 0.006, o.x * s + o.y * n + iA.z, 1.); vQ = vec3(q, a * smoothstep(34., 22., -V.z)); gl_Position = projectionMatrix * V; }`,
    fragmentShader: `varying vec3 vQ; varying float vK, vN; void main(){ float r = length(vQ.xy); if (r > 1.) discard; float f = 1. - r * r; gl_FragColor = vec4(0., 0., 0., vQ.z * (vK > 1.5 ? f * f : vN > .5 ? smoothstep(1., .42, r) : f * (0.35 + 0.65 * f))); }` });
  const o = new THREE.Mesh(g, m); o.iA = at('iA'); o.iB = at('iB'); g.instanceCount = 0; o.frustumCulled = false; o.renderOrder = -1; o.name = 'ludzie cienie stóp'; return o;
}
