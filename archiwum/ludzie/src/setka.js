// Zestawy ludzi: sto z garderoby i 119 postaci z paczki Miasto-02 (ChatGPT na zlecenie Tadeusza, MakeHuman CC0; docs/postacie-zrodla.md). Pakuje je scripts/setka.mjs, wczytuje i wybiera postacie.js; ?setka=0 je wyłącza.
// Zestaw to gotowa lista trójkątów ze wspólnych części, więc osoba jest jednym rysowaniem, a wszystkie idą jednym WEBGL_multi_draw. Ruch, skręt głowy i światło są te same co u reszty ludzi.
import * as THREE from 'three';
import { SLOT as S } from './body.js';
import { J, ROW } from './rig.js';
import { MAX_PEOPLE, GORA } from './human.js';
import { hash } from './roles.js';
import { worldUniforms } from '../world/shared.js';
import { compile } from '../world/shaders.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { ULTRA } from './setka-ultra.js';
import { Porcje, tablicaKTX2, wgrajSiatke } from '../world/porcje.js';
import { wepnijPalce, palceSetki } from './palce.js';
import { wepnijZycie, zywe, skoraGlowy, OKO_GLSL, OKO_KOLOR } from './zywe.js';

export const UDZIAL = 0.85; // jaka część pasujących osób o jasnej karnacji dostaje zestaw (dzieci 0,3, seniorzy 0,5, bo mają po kilka wyglądów)
export const ZOSTAJE = [S.phone, S.cup, S.ice, S.sack, S.trolley, S.glass, S.can, S.butelka, S.paczek, S.vegL, S.vegR, S.mat, S.ballbag, S.latte, S.keys, S.lapclosed, S.book, S.laptop, S.cane]; // rzeczy, które dorysowuje dawna siatka
const CAP = 512, POLA = ['iA', 'iB', 'iFx', 'iTurn', 'iUp'], F = (v) => v.toFixed(4), KAT = (42 * Math.PI) / 180; // części mają ręce odwiedzione o 42°, a nasz szkielet opuszczone
const VERT = (shade) => `#undef USE_BATCHING
  #ifndef GL_ANGLE_multi_draw
    #define gl_DrawID _gl_DrawID
    uniform int _gl_DrawID;
  #endif
  attribute vec4 aBone, aWeight, aKol, aMeta, aUsta; uniform float uUv; uniform highp sampler2D tKto, tBarwy; uniform sampler2D tBones; uniform float uRows, uCols; varying vec4 vTk; varying vec3 vPig; varying float vIn; vec3 pN; vec4 iA, iB, iFx, iTurn, iUp;
  vec4 bx(float x, float row){ float y = row / uRows, q = floor(y); return textureLod(tBones, vec2((x + .5 + q * ${ROW}.) / (${ROW}. * uCols), y - q), 0.); }
  void bone(float b, float w, inout vec4 r0, inout vec4 r1, inout vec4 r2){ float k = iB.z, x = b * 3.; vec4 a = bx(x, iB.x), c = bx(x + 1., iB.x), d = bx(x + 2., iB.x); if (k > .004) { a = mix(a, bx(x, iB.y), k); c = mix(c, bx(x + 1., iB.y), k); d = mix(d, bx(x + 2., iB.y), k); } r0 += w * a; r1 += w * c; r2 += w * d; }${GORA('bx')}
  void gestem(float b, float w, inout vec4 r0, inout vec4 r1, inout vec4 r2){ float x = b * 3.; naklad(w * gest(x), w * gest(x + 1.), w * gest(x + 2.), w, r0, r1, r2); }
  void glowa(inout vec3 p, float head){ float cy = cos(iTurn.x * head), sy = sin(iTurn.x * head), cp = cos(iTurn.y * head), sp = sin(iTurn.y * head); p.xy = vec2(p.x * cp + p.y * sp, p.y * cp - p.x * sp); p.xz = vec2(p.x * cy + p.z * sy, p.z * cy - p.x * sy); }
  vec3 postac(vec3 p, vec3 n){
    int k = gl_DrawID; iA = texelFetch(tKto, ivec2(k, 0), 0); iB = texelFetch(tKto, ivec2(k, 1), 0); iFx = texelFetch(tKto, ivec2(k, 2), 0); iTurn = texelFetch(tKto, ivec2(k, 3), 0); iUp = texelFetch(tKto, ivec2(k, 4), 0); vec4 kto = texelFetch(tKto, ivec2(k, 5), 0); int z = int(kto.x + .5), m = int(aMeta.w + .5);
    p *= 2.; { vec3 u = aUsta.xyz / 6500.; p.y += u.x * kto.y * (1. - kto.w) + u.z * kto.w * .5; p.z -= u.y * kto.z; p.x += u.x * .13 * kto.y + u.z * max(0., -kto.z); } vTk = vec4(uv * uUv, aMeta.x - 1., aMeta.z); vPig = aKol.rgb * aKol.rgb * (aMeta.y > .5 && m < 4 ? texelFetch(tBarwy, ivec2(m, z), 0).rgb : vec3(1.)); vIn = mod(iFx.x, 4.); ${shade ? 'if (vIn > .5) { pN = n; return vec3(0.); }' : ''}
    float head = 0., up = 0., bok = 0.; vec4 a0 = vec4(0.), a1 = a0, a2 = a0, r0 = a0, r1 = a0, r2 = a0;
    for (int i = 0; i < 4; i++) { float b = aBone[i], w = aWeight[i]; if (w < .004) continue; if (abs(b - 3.) < .5) head += w; if (b < 9.5) up += w * clamp((b - .5) * .5 + .25, 0., 1.); float g = gora(b); if (b > 3.5 && b < 9.5) { bok = mod(b + .5, 2.) > 1. ? 1. : -1.; bone(b, w * (1. - g), r0, r1, r2); if (g > 0.) gestem(b, w * g, r0, r1, r2); } else { bone(b, w * (1. - g), a0, a1, a2); if (g > 0.) gestem(b, w * g, a0, a1, a2); } }
    if (head > 0. && (iTurn.x != 0. || iTurn.y != 0.)) { p.y -= ${F(J.neckY)}; glowa(p, head); p.y += ${F(J.neckY)}; glowa(n, head); }
    vec4 q = vec4(p, 1.); vec3 o = vec3(dot(a0, q), dot(a1, q), dot(a2, q)), u = vec3(dot(a0.xyz, n), dot(a1.xyz, n), dot(a2.xyz, n));
    if (bok != 0.) { float c = ${F(Math.cos(KAT))}, s = bok * ${F(Math.sin(KAT))}, y = q.y - ${F(J.shoulderY)}, w = q.z - bok * ${F(J.shoulderZ)}; q.yz = vec2(y * c - w * s + ${F(J.shoulderY)}, y * s + w * c + bok * ${F(J.shoulderZ)}); n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c); o += vec3(dot(r0, q), dot(r1, q), dot(r2, q)); u += vec3(dot(r0.xyz, n), dot(r1.xyz, n), dot(r2.xyz, n)); }
    p = o * iB.w; n = u; if (iTurn.z != 0.) { float t = iTurn.z * up, cy = cos(t), sy = sin(t); p.xz = vec2(p.x * cy + p.z * sy, p.z * cy - p.x * sy); n.xz = vec2(n.x * cy + n.z * sy, n.z * cy - n.x * sy); }
    if (iFx.y != 0.) { float r = sin(iFx.y), c = cos(iFx.y); p.yz = vec2(p.y * c - p.z * r, p.z * c + p.y * r); n.yz = vec2(n.y * c - n.z * r, n.z * c + n.y * r); }
    float s = sin(iA.w), c = cos(iA.w); pN = normalize(vec3(n.x * c - n.z * s, n.y, n.x * s + n.z * c)); return vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c) + iA.xyz; }`;
const HEAD = OKO_GLSL + ' varying vec4 vTk; varying vec3 vPig; varying float vIn; uniform highp sampler2DArray tSetka, tUltra, tWypuk; uniform float uLamps; uniform int uUltra, uMapa[32]; uniform float uStare; int gU = -1;';
const COLOR = `{ vec2 gx = dFdx(vTk.xy), gy = dFdy(vTk.xy); int w = int(floor(vTk.z + .5)); if (uUltra == 1 && w >= 0 && w < 32) gU = uMapa[w]; vec4 t = w < 0 ? vec4(1.) : gU >= 0 ? textureGrad(tUltra, vec3(vTk.xy, float(gU)), gx, gy) : textureGrad(tSetka, vec3(vTk.xy - vOko.yz, float(w)), gx, gy); ${OKO_KOLOR} if (vTk.w > .5 && t.a < (vTk.z < uStare - .5 ? .32 : mix(.41, .19, clamp(72. * length(gx) + 72. * length(gy), 0., 1.)))) discard; diffuseColor.rgb *= vPig * t.rgb; }`;
// Wypukłość z pełnych modeli: styczne z pochodnych, jak w postacie.js; zanika z odległością.
const BUMP = `#include <normal_fragment_maps>
  if (gU >= 0) { vec2 s0 = dFdx(vTk.xy), s1 = dFdy(vTk.xy), px = abs(s0) + abs(s1); float blisko = 1. - smoothstep(.003, .012, max(px.x, px.y)); vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition), q1p = cross(q1, normal), q0p = cross(normal, q0), T = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y; float det = max(dot(T, T), dot(B, B)), sc = det == 0. ? 0. : inversesqrt(det);
    vec2 r = (textureGrad(tWypuk, vec3(vTk.xy, float(gU)), s0, s1).xy * 2. - 1.) * vec2(1., -1.) * blisko; normal = normalize(T * sc * r.x + B * sc * r.y + normal * sqrt(max(.05, 1. - dot(r, r)))); }`;
const LIGHT = `#include <lights_fragment_end>
  if (vIn > .5) { reflectedLight.directDiffuse *= .12; reflectedLight.indirectDiffuse *= .8; if (vIn > 1.5) reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1., .93, .8) * (.08 + .75 * uLamps) * .6; }`;
// Odwraca `zwin()` z scripts/setka.mjs: suma różnic, bajty zebrane z osobnych pasów. Porcjami, żeby nie zatrzymać klatki.
async function rozwin(buf, [od, l], T, st, porcje) {
  const by = T.BYTES_PER_ELEMENT, r = new Uint8Array(buf, od, l * by), out = new T(l), c = l / st;
  for (let s = 0; s < st; s++) { let v = 0; for (let a = 0; a < c; a += 65536) { const e = Math.min(c, a + 65536), p = s * by * c; for (let i = a; i < e; i++) { let z = r[p + i]; if (by > 1) z |= r[p + c + i] << 8; if (by > 2) z |= (r[p + 2 * c + i] << 16) | (r[p + 3 * c + i] << 24); v = (v + ((z >>> 1) ^ -(z & 1))) | 0; out[i * st + s] = v; } await porcje.krok(); } }
  return out;
}

function materials(U) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), d = new THREE.MeshDepthMaterial({ depthPacking: THREE.BasicDepthPacking, side: THREE.DoubleSide }); m.customProgramCacheKey = () => 'setka'; d.customProgramCacheKey = () => 'setka-cien';
  const vert = (sh, shade) => { Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${wepnijZycie(wepnijPalce(VERT(shade), 6), 7)}`).replace('#include <beginnormal_vertex>', 'vec3 pP = postac(position, normal); vec3 objectNormal = pN;').replace('#include <begin_vertex>', shade ? 'vec3 transformed = postac(position, vec3(0., 1., 0.));' : 'vec3 transformed = pP;'); };
  m.onBeforeCompile = (sh) => { vert(sh, false); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <color_fragment>', COLOR).replace('#include <normal_fragment_maps>', BUMP).replace('#include <lights_fragment_end>', LIGHT); };
  d.onBeforeCompile = (sh) => { vert(sh, true); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <map_fragment>', 'if (vTk.w > .5 && texture(tSetka, vec3(vTk.xy, floor(vTk.z + .5))).a < .5) discard;'); };
  return { m, d };
}

export class Setka {
  constructor(pool) { this.pool = pool; this.nr = new Int16Array(MAX_PEOPLE).fill(-1); this.by = new WeakMap(); this.n = 0; }
  // `U` = wspólne uniformy ruchu z postacie.js, `loader` = KTX2Loader ustawiony na BC7.
  async load({ renderer, loader, base, U, porcje, camera, target, world }) {
    const res = await fetch(`${base}setka.dat`); if (!res.ok) throw new Error(`setka: ${res.status}`); const buf = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(buf).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), P = {}; for (const [k, o, l] of info.pola) P[k] = [4 + n + o, l]; await porcje.krok();
    this.renderer = renderer; this.base = base; this.zestawy = info.zestawy; for (const z of this.zestawy) z.dluga = z.czesci.includes('legs_11') || /^(F05-K2|F07-K2|F08-K2|B1|B5|B9|D1|P4|V1|V2|V7)$/.test(z.kod ?? ''); /* spódnice i sukienki nie siadają */ this.uzyte = this.zestawy.map(() => 0); const kolor = await tablicaKTX2(renderer, loader, Array.from({ length: info.obrazy }, (_, i) => `${base}z${i}.ktx2`), { kolor: true, powtarzaj: true, porcje });
    const g = new THREE.BufferGeometry(), A = (k, T, size, norm) => rozwin(buf, P[k], T, size, porcje).then((a) => new THREE.BufferAttribute(a, size, norm)); for (const [nazwa, k, T, size, norm] of [['position', 'pos', Int16Array, 4, true], ['normal', 'nor', Int8Array, 4, true], ['uv', 'uv', Int16Array, 2, true], ['aBone', 'bone', Uint8Array, 4, false], ['aWeight', 'wag', Uint8Array, 4, true], ['aKol', 'kol', Uint8Array, 4, true], ['aMeta', 'meta', Uint8Array, 4, false], ['aUsta', 'usta', Int8Array, 4, false]]) g.setAttribute(nazwa, await A(k, T, size, norm));
    // Listy trójkątów zestawów, po jednej na dokładność; te same części w innych kolorach dzielą listę.
    const I = await rozwin(buf, P.idx, Uint32Array, 1, porcje), L = [], mapa = new Map(); let at = 0; this.zakres = [0, 1, 2].map((l) => this.zestawy.map((z) => { const klucz = l + z.czesci.join(); let q = mapa.get(klucz); if (!q) { const od = at; for (const c of z.czesci) { const [o, k] = info.czesci[c][l]; L.push(I.subarray(o, o + k)); at += k; } mapa.set(klucz, (q = [od * 4, at - od])); } return q; }));
    const idx = new Uint32Array(at); let o = 0; for (const l of L) { idx.set(l, o); o += l.length; await porcje.krok(); } g.setIndex(new THREE.BufferAttribute(idx, 1));
    const barwy = new Float32Array(5 * 4 * this.zestawy.length), meta = g.attributes.aMeta.array; this.zestawy.forEach((z, i) => { z.kolor.forEach((c, k) => barwy.set(c, (i * 5 + k) * 4)); barwy.set([skoraGlowy(info, meta, I, z), +z.dluga], (i * 5 + 4) * 4); }); const tB = new THREE.DataTexture(barwy, 5, this.zestawy.length, THREE.RGBAFormat, THREE.FloatType); tB.needsUpdate = true;
    const D = (this.dane = new THREE.DataTexture(new Float32Array(CAP * 9 * 4), CAP, 9, THREE.RGBAFormat, THREE.FloatType)); D.needsUpdate = true; const { m, d } = materials({ tBones: U.tBones, uRows: U.uRows, uCols: U.uCols, tKto: { value: D }, tBarwy: { value: tB }, uUv: { value: info.uv }, uStare: { value: info.stare }, tSetka: { value: kolor }, ...this.ultraU(kolor), uLamps: worldUniforms.uLamps }), e = (this.mesh = new THREE.Mesh(g, m));
    Object.assign(e, { isBatchedMesh: true, _matricesTexture: null, _indirectTexture: null, _colorsTexture: null, _multiDrawStarts: new Int32Array(CAP), _multiDrawCounts: new Int32Array(CAP), _multiDrawCount: 0, iId: { array: new Float32Array(CAP) }, n: 0 }); POLA.forEach((k, i) => { e[k] = { array: D.image.data.subarray(i * CAP * 4, (i + 1) * CAP * 4) }; }); this.co = D.image.data.subarray(5 * CAP * 4, 6 * CAP * 4); this.palce = D.image.data.subarray(6 * CAP * 4, 7 * CAP * 4); this.oczy = D.image.data.subarray(7 * CAP * 4, 8 * CAP * 4); this.wlosy = D.image.data.subarray(8 * CAP * 4, 9 * CAP * 4); // wiersze: 5 = kto i usta, 6 = palce, 7 = oczy, 8 = włosy i ubranie
    // Do cienia idą prostsze siatki.
    const C = { s: new Int32Array(CAP), c: new Int32Array(CAP) }, zamien = () => { [e._multiDrawStarts, C.s] = [C.s, e._multiDrawStarts]; [e._multiDrawCounts, C.c] = [C.c, e._multiDrawCounts]; }; this.cien = C; e.onBeforeShadow = zamien; e.onAfterShadow = zamien;
    e.customDepthMaterial = d; e.castShadow = e.receiveShadow = true; e.frustumCulled = false; e.name = 'postacie setka'; e.userData.place = 'both'; e.visible = false; await wgrajSiatke(renderer, g, porcje); await compile(renderer, [e], camera, this.pool.scene, target); await porcje.krok(Infinity);
    e._multiDrawCounts[0] = C.c[0] = 3; e._multiDrawCount = 1; await world?.prime(renderer, camera, target, 4, [e]).catch((q) => console.warn('Setka, próba:', q.message)); e._multiDrawCount = 0; e.visible = false; this.pool.scene.add(e); return this;
  }
  // Dokładne tekstury (opcja grafiki „Tekstury ludzi”): pobierane dopiero po włączeniu, a po wyłączeniu zwalniają pamięć karty.
  ultraU(kolor) { const mapa = new Int32Array(32).fill(-1); ULTRA.forEach((q, i) => { mapa[q[0]] = i; }); this.zwykle = kolor; return (this.U = { uUltra: { value: 0 }, uMapa: { value: mapa }, tUltra: { value: kolor }, tWypuk: { value: kolor } }); }
  async ultra(tak) {
    this.chce = tak; if (this.trwa) return this.trwa; const U = this.U; if (!tak) { if (U.uUltra.value) { U.uUltra.value = 0; for (const k of ['tUltra', 'tWypuk']) { const t = U[k].value; U[k].value = this.zwykle; t.dispose(); } } return; } if (U.uUltra.value) return;
    const praca = async () => {
      const loader = new KTX2Loader().setTranscoderPath(`${this.base}basis/`).detectSupport(this.renderer), W = loader.workerConfig, T = []; for (const k in W) if (k.endsWith('Supported')) W[k] = k === 'bptcSupported'; const porcje = new Porcje(this.renderer), pliki = (k) => ULTRA.map((_, i) => `${this.base}u${i}${k}.ktx2`);
      try { T.push(await tablicaKTX2(this.renderer, loader, pliki(''), { kolor: true, powtarzaj: true, porcje, naraz: 2 })); T.push(await tablicaKTX2(this.renderer, loader, pliki('-n'), { powtarzaj: true, porcje, naraz: 2 })); [U.tUltra.value, U.tWypuk.value] = T; U.uUltra.value = 1; } catch (e) { for (const t of T) t.dispose(); console.warn('Dokładne tekstury ludzi:', e.message); this.chce = false; } finally { loader.dispose(); }
    }; this.trwa = praca(); await this.trwa; this.trwa = null; if (!this.chce) await this.ultra(false); // zmiana zdania w trakcie pobierania
  }
  // Numer zestawu dla osoby albo −1. Najrzadziej noszony z pasujących, więc w tłumie pojawia się cała setka i nikt nie ma sobowtóra obok.
  // `skejt` = stałe miejsca w Zagrodzie (scenes.js): tylko tam trafiają stroje S1–S8. Dziewięcioro jeżdżących skaterów ma własne modele.
  wybierz(P, clip = '', skejt = false) {
    if (!P || P.skater || P.guard || P.shade !== 0 || (!skejt && (hash(P.seed, 71) > (P.age < 0.2 ? 0.3 : P.age > 0.72 ? 0.5 : UDZIAL) || /^(lotus|hug|lean|lie|straps|tourist|board|guitar|barista)/.test(clip)))) return -1; const siedzi = /sit/i.test(clip);
    let low = 1e9, l = []; this.zestawy.forEach((z, i) => { if (!!z.w !== !!P.woman || (siedzi && z.dluga)) return; if (skejt ? !z.skater : P.age < z.wiek[0] || P.age > z.wiek[1] || z.skater || !z.waga || (z.typ ?? 0) !== (P.typ ?? 0)) return; const u = this.uzyte[i] / (z.waga || 1); if (u < low) { low = u; l = []; } if (u === low) l.push(i); }); if (!l.length) return -1; const i = l[Math.floor(hash(P.seed, 72) * l.length)]; this.uzyte[i]++; return i;
  }
  // Rzeczy, które dalej rysuje dawna postać (telefon, kubek…), albo null, gdy osoba nie nosi zestawu.
  worn(a, P, kto) { const i = this.by.get(kto) ?? -1; this.nr[a.row] = i; return i < 0 ? null : { slots: new Set(ZOSTAJE.filter((s) => P.slots.has(s))), look: P.look }; }
  take(a, l) {
    const i = this.nr[a.row], e = this.mesh; if (i < 0 || e.n >= CAP) return null; const [s, c] = this.zakres[l][i], [cs, cc] = this.zakres[Math.min(2, l + 1)][i], k = e.n; e._multiDrawStarts[k] = s; e._multiDrawCounts[k] = c; this.cien.s[k] = cs; this.cien.c[k] = cc; { const o = k * 4, C = this.co, q = a.open ?? 0, s = Math.sin(a.row + (a.f ?? 0) + worldUniforms.uTime.value * 7); C[o] = i; C[o + 1] = q; C[o + 2] = q * 0.6 * s; C[o + 3] = a.talk?.says && q < 0.1 ? 0.5 : 0; } palceSetki(this.palce, k, a); zywe(this.oczy, this.wlosy, k, a, this.pool.dt, worldUniforms.uTime.value); return e;
  }
  end() { const e = this.mesh; e._multiDrawCount = e.n; e.visible = e.n > 0; if (e.n) this.dane.needsUpdate = true; }
}
