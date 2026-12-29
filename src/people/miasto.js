// Mieszkańcy miasta: 238 osób z Przymiarki-15 i trzy dołożone tym samym sposobem (I01–I03, scripts/miasto/nowi.json) (ChatGPT na zlecenie Tadeusza, bazy MakeHuman CC0; docs/ludzie.md). Pakuje je scripts/miasto.mjs, wybiera obsada.js, a ruch, skręt głowy i światło są te same dla wszystkich.
// Osoba ma cztery poziomy szczegółów. Trzy dalsze (ok. 4000, 1200 i 350 trójkątów) leżą w jednej geometrii i idą jednym WEBGL_multi_draw; najbliższy (do 15 tys.) dociąga się osobno dla osób, do których podchodzi gracz, i zajmuje jedno z BLISKO miejsc na końcu tej samej geometrii.
import * as THREE from 'three';
import { J, ROW, solve } from './rig.js';
import { MAX_PEOPLE, GORA, boneTexture, clipTexture } from './human.js';
import { worldUniforms } from '../world/shared.js';
import { compile } from '../world/shaders.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { karta, Porcje, tablicaKTX2, wgrajSiatke } from '../world/porcje.js';
import { wepnijPalce, palceSetki } from './palce.js';
import { wepnijZycie, zywe, OKO_GLSL, OKO_KOLOR } from './zywe.js';
import { OSOBY, GRACZ_WPIS } from './obsada.js';
import { grubosc } from './grubosc.js';

const CAP = 768, POLA = ['iA', 'iB', 'iFx', 'iTurn', 'iUp'], WIERSZY = 9, F = (v) => v.toFixed(4), KAT = 0.42; // rad: o tyle siatki mają odwiedzione ręce (pole `kat` w nagłówku plików, pilnuje go obsada-test), a nasz szkielet ma je opuszczone
export { KAT };
export const BLISKO = 32, MAX_V = 14000, MAX_I = 45000; // miejsca najdokładniejszego poziomu i największa osoba, jaka się w nich mieści
export const PROGI = [7.2, 20, 52], PO_PLIK = 15; // m: do tylu metrów rysuje się poziom 0, 1 i 2 (razy pool.far z ustawień grafiki); PO_PLIK: od ilu metrów zaczyna się pobierać poziom 0
export const GLOWA_DZIECKA = 1.22; // dziecko to pomniejszona młoda osoba z obsady z większą głową
const ATRYBUTY = [['position', 'pos', Int16Array, 4, true], ['normal', 'nor', Int8Array, 4, true], ['uv', 'uv', Int16Array, 2, true], ['aBone', 'bone', Uint8Array, 4, false], ['aWeight', 'wag', Uint8Array, 4, true], ['aKol', 'kol', Uint8Array, 4, true], ['aMeta', 'meta', Uint8Array, 4, false], ['aUsta', 'usta', Int8Array, 4, false]];
const VERT = (shade) => `#undef USE_BATCHING
  #ifndef GL_ANGLE_multi_draw
    #define gl_DrawID _gl_DrawID
    uniform int _gl_DrawID;
  #endif
  attribute vec4 aBone, aWeight, aKol, aMeta, aUsta; uniform float uUv; uniform highp sampler2D tKto, tOsoby; uniform sampler2D tBones; uniform float uRows, uCols; varying vec4 vTk; varying vec3 vPig; varying float vIn; vec3 pN; vec4 iA, iB, iFx, iTurn, iUp;
  vec4 bx(float x, float row){ float y = row / uRows, q = floor(y); return textureLod(tBones, vec2((x + .5 + q * ${ROW}.) / (${ROW}. * uCols), y - q), 0.); }
  void bone(float b, float w, inout vec4 r0, inout vec4 r1, inout vec4 r2){ float k = iB.z, x = b * 3.; vec4 a = bx(x, iB.x), c = bx(x + 1., iB.x), d = bx(x + 2., iB.x); if (k > .004) { a = mix(a, bx(x, iB.y), k); c = mix(c, bx(x + 1., iB.y), k); d = mix(d, bx(x + 2., iB.y), k); } r0 += w * a; r1 += w * c; r2 += w * d; }${GORA('bx')}
  void gestem(float b, float w, inout vec4 r0, inout vec4 r1, inout vec4 r2){ float x = b * 3.; naklad(w * gest(x), w * gest(x + 1.), w * gest(x + 2.), w, r0, r1, r2); }
  void glowa(inout vec3 p, float head){ float cy = cos(iTurn.x * head), sy = sin(iTurn.x * head), cp = cos(iTurn.y * head), sp = sin(iTurn.y * head); p.xy = vec2(p.x * cp + p.y * sp, p.y * cp - p.x * sp); p.xz = vec2(p.x * cy + p.z * sy, p.z * cy - p.x * sy); }
  vec3 postac(vec3 p, vec3 n){
    int k = gl_DrawID; iA = texelFetch(tKto, ivec2(k, 0), 0); iB = texelFetch(tKto, ivec2(k, 1), 0); iFx = texelFetch(tKto, ivec2(k, 2), 0); iTurn = texelFetch(tKto, ivec2(k, 3), 0); iUp = texelFetch(tKto, ivec2(k, 4), 0); vec4 kto = texelFetch(tKto, ivec2(k, 5), 0); float dziecko = step(999.5, kto.x);
    p *= 2.; { vec3 u = aUsta.xyz / 6500.; p.y += u.x * kto.y * (1. - kto.w) + u.z * kto.w * .5; p.z -= u.y * kto.z; p.x += u.x * .13 * kto.y + u.z * max(0., -kto.z); } vTk = vec4(uv * uUv, aMeta.x + 256. * floor(aMeta.y * .5) - 1., aMeta.z); vPig = aKol.rgb * aKol.rgb; vIn = mod(iFx.x, 4.); ${shade ? 'if (vIn > .5) { pN = n; return vec3(0.); }' : ''}
    float head = 0., up = 0., bok = 0.; vec4 a0 = vec4(0.), a1 = a0, a2 = a0, r0 = a0, r1 = a0, r2 = a0;
    for (int i = 0; i < 4; i++) { float b = aBone[i], w = aWeight[i]; if (w < .004) continue; if (abs(b - 3.) < .5) head += w; if (b < 9.5) up += w * clamp((b - .5) * .5 + .25, 0., 1.); float g = gora(b); if (b > 3.5 && b < 9.5) { bok = mod(b + .5, 2.) > 1. ? 1. : -1.; bone(b, w * (1. - g), r0, r1, r2); if (g > 0.) gestem(b, w * g, r0, r1, r2); } else { bone(b, w * (1. - g), a0, a1, a2); if (g > 0.) gestem(b, w * g, a0, a1, a2); } }
    if (dziecko > .5) { p.y -= ${F(J.neckY)}; p *= 1. + ${F(GLOWA_DZIECKA - 1)} * head; p.y += ${F(J.neckY)}; }
    if (head > 0. && (iTurn.x != 0. || iTurn.y != 0.)) { p.y -= ${F(J.neckY)}; glowa(p, head); p.y += ${F(J.neckY)}; glowa(n, head); }
    vec4 q = vec4(p, 1.); vec3 o = vec3(dot(a0, q), dot(a1, q), dot(a2, q)), u = vec3(dot(a0.xyz, n), dot(a1.xyz, n), dot(a2.xyz, n));
    if (bok != 0.) { float c = ${F(Math.cos(KAT))}, s = bok * ${F(Math.sin(KAT))}, y = q.y - ${F(J.shoulderY)}, w = q.z - bok * ${F(J.shoulderZ)}; q.yz = vec2(y * c - w * s + ${F(J.shoulderY)}, y * s + w * c + bok * ${F(J.shoulderZ)}); n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c); o += vec3(dot(r0, q), dot(r1, q), dot(r2, q)); u += vec3(dot(r0.xyz, n), dot(r1.xyz, n), dot(r2.xyz, n)); }
    p = o * iB.w; n = u; if (iTurn.z != 0.) { float t = iTurn.z * up, cy = cos(t), sy = sin(t); p.xz = vec2(p.x * cy + p.z * sy, p.z * cy - p.x * sy); n.xz = vec2(n.x * cy + n.z * sy, n.z * cy - n.x * sy); }
    if (iFx.y != 0.) { float r = sin(iFx.y), c = cos(iFx.y); p.yz = vec2(p.y * c - p.z * r, p.z * c + p.y * r); n.yz = vec2(n.y * c - n.z * r, n.z * c + n.y * r); }
    float s = sin(iA.w), c = cos(iA.w); pN = normalize(vec3(n.x * c - n.z * s, n.y, n.x * s + n.z * c)); return vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c) + iA.xyz; }`;
const HEAD = OKO_GLSL + ' varying vec4 vTk; varying vec3 vPig; varying float vIn; uniform highp sampler2DArray tLudzie; uniform float uLamps;';
const COLOR = `{ vec2 gx = dFdx(vTk.xy), gy = dFdy(vTk.xy); int w = int(floor(vTk.z + .5)); vec4 t = w < 0 ? vec4(1.) : textureGrad(tLudzie, vec3(vTk.xy - vOko.yz, float(w)), gx, gy); ${OKO_KOLOR} if (vTk.w > .5 && t.a < mix(.41, .19, clamp(72. * length(gx) + 72. * length(gy), 0., 1.))) discard; diffuseColor.rgb *= vPig * t.rgb; }`;
const LIGHT = `#include <lights_fragment_end>
  if (vIn > .5) { reflectedLight.directDiffuse *= .12; reflectedLight.indirectDiffuse *= .8; if (vIn > 1.5) reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1., .93, .8) * (.08 + .75 * uLamps) * .6; }`;
// Odwraca `zwin()` ze scripts/miasto.mjs: suma różnic, bajty zebrane z osobnych pasów. Porcjami, żeby nie zatrzymać klatki. `baza` dodaje się do każdej liczby (indeksy osoby wgranej w swoje miejsce).
export async function rozwin(buf, [od, l], out, st, porcje, baza = 0) {
  const by = out.BYTES_PER_ELEMENT, r = new Uint8Array(buf, od, l * by), c = l / st;
  for (let s = 0; s < st; s++) { let v = baza; for (let a = 0; a < c; a += 65536) { const e = Math.min(c, a + 65536), p = s * by * c; for (let i = a; i < e; i++) { let z = r[p + i]; if (by > 1) z |= r[p + c + i] << 8; if (by > 2) z |= (r[p + 2 * c + i] << 16) | (r[p + 3 * c + i] << 24); v = (v + ((z >>> 1) ^ -(z & 1))) | 0; out[i * st + s] = v; } await porcje.krok(); } }
  return out;
}
// Plik osób: gzip, długość nagłówka (uint32), JSON, pola. Zwraca nagłówek i położenie pól.
export async function otworz(url) {
  const res = await fetch(url); if (!res.ok) throw new Error(`${url}: ${res.status}`); const buf = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(buf).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), P = {}; for (const [k, o, l] of info.pola) P[k] = [4 + n + o, l]; return { buf, info, P };
}

function materials(U, klucz = 'ludzie') {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), d = new THREE.MeshDepthMaterial({ depthPacking: THREE.BasicDepthPacking, side: THREE.DoubleSide }); m.customProgramCacheKey = () => klucz; d.customProgramCacheKey = () => `${klucz}-cien`;
  const vert = (sh, shade) => { Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${wepnijZycie(wepnijPalce(VERT(shade), 6, KAT), 7)}`).replace('#include <beginnormal_vertex>', 'vec3 pP = postac(position, normal); vec3 objectNormal = pN;').replace('#include <begin_vertex>', shade ? 'vec3 transformed = postac(position, vec3(0., 1., 0.));' : 'vec3 transformed = pP;'); };
  m.onBeforeCompile = (sh) => { vert(sh, false); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <color_fragment>', COLOR).replace('#include <lights_fragment_end>', LIGHT); };
  d.onBeforeCompile = (sh) => { vert(sh, true); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <map_fragment>', 'if (vTk.w > .5 && texture(tLudzie, vec3(vTk.xy, floor(vTk.z + .5))).a < .5) discard;'); };
  return { m, d };
}
// Siatka rysowana przez WEBGL_multi_draw: pola, po których three.js rozpoznaje BatchedMesh, i tekstura z danymi osób (kolumna = osoba, wiersze = POLA, potem kto i usta, palce, oczy, włosy i ubranie).
function siatka(g, cap, U, klucz) {
  const D = new THREE.DataTexture(new Float32Array(cap * WIERSZY * 4), cap, WIERSZY, THREE.RGBAFormat, THREE.FloatType); D.needsUpdate = true; const { m, d } = materials({ ...U, tKto: { value: D } }, klucz), e = new THREE.Mesh(g, m), w = (i) => D.image.data.subarray(i * cap * 4, (i + 1) * cap * 4);
  Object.assign(e, { isBatchedMesh: true, _matricesTexture: null, _indirectTexture: null, _colorsTexture: null, _multiDrawStarts: new Int32Array(cap), _multiDrawCounts: new Int32Array(cap), _multiDrawCount: 0, iId: { array: new Float32Array(cap) }, n: 0, dane: D, kto: w(5), palce: w(6), oczy: w(7), wlosy: w(8) }); POLA.forEach((k, i) => { e[k] = { array: w(i) }; });
  e.customDepthMaterial = d; e.castShadow = e.receiveShadow = true; e.frustumCulled = false; return e;
}
// Usta: rozwarcie z głośności nagrania, kształt zmienia się z sylabą, a w przerwach mówiący zamyka wargi. Uśmiech poszerza usta.
function usta(C, o, nr, a) { const q = a.open ?? 0, s = Math.sin((a.row ?? 0) + (a.f ?? 0) + worldUniforms.uTime.value * 7); C[o] = nr; C[o + 1] = q; C[o + 2] = q * 0.6 * s + 0.4 * Math.max(0, a.smile ?? 0) * (1 - q); C[o + 3] = a.talk?.says && q < 0.1 ? 0.5 : 0; }

// Trzy punkty stałych danych osoby: obraz skóry, spódnica, obraz oka; miejsce powieki; odcień skóry (zywe.js).
const stala = (o) => new Float32Array([o.skora - 1, +!!o.dluga, (o.oko ?? 0) - 1, 0, ...o.powieka, 0, 0, ...(o.odcien ?? [1, 1, 1]), 0]);
// Jeden format dla obrazów z przezroczystością i bez niej: BC7, a gdzie go nie ma, ASTC albo to, co wybierze three (różne formaty nie złożą się w tablicę i `tablicaKTX2` to zgłosi).
function ktx(renderer, base) { const l = new KTX2Loader().setTranscoderPath(`${base}basis/`).detectSupport(renderer), W = l.workerConfig, jeden = ['bptcSupported', 'astcSupported'].find((k) => W[k]); if (jeden) for (const k in W) if (k.endsWith('Supported')) W[k] = k === jeden; return l; }

export class Miasto {
  constructor(pool) { this.pool = pool; this.on = false; this.blisko = true; /* opcja grafiki „Ludzie z bliska” */ this.gdzie = new Int16Array(OSOBY.length).fill(-1); this.miejsca = Array.from({ length: BLISKO }, () => ({ kto: -1, uzyte: -1, ile: 0 })); this.kolejka = new Map(); this.wToku = 0; this.zle = new Set(); this.licznik = [0, 0, 0, 0]; }
  credits = { label: 'Mieszkańcy miasta', value: '', sub: '296 osób, w tym 238 przygotował ChatGPT na zlecenie Tadeusza. Bazy ciał, twarzy i ubrań: MakeHuman (CC0). Teksty licencji: /miasto/licencje.txt' };
  async load({ renderer, camera, target, world = null, base = `${import.meta.env.BASE_URL}miasto/` }) {
    const porcje = (this.porcje = new Porcje(renderer)); this.renderer = renderer; this.base = base;
    const loader = ktx(renderer, base);
    const { buf, info, P } = await otworz(`${base}miasto.dat`); await porcje.krok(); this.info = info; const N = info.osoby.length; if (N !== OSOBY.length || info.osoby.some((o, i) => o.id !== OSOBY[i].id)) throw new Error('miasto.dat z innej wersji niż obsada-spis.js');
    const V = info.v, I = P.idx[1], g = new THREE.BufferGeometry(); this.V = V; this.I = I;
    for (const [nazwa, k, T, size, norm] of ATRYBUTY) { const a = new T((V + BLISKO * MAX_V) * size); await rozwin(buf, P[k], a.subarray(0, V * size), size, porcje); g.setAttribute(nazwa, new THREE.BufferAttribute(a, size, norm)); }
    const idx = new Uint32Array(I + BLISKO * MAX_I); await rozwin(buf, P.idx, idx.subarray(0, I), 1, porcje); this.zakres = [1, 2, 3].map((l) => info.osoby.map((o) => [o.poziomy[l][0] * 4, o.poziomy[l][1]]));
    for (const o of info.osoby) { let od = Infinity, k = 0; for (const l of [1, 2, 3]) { od = Math.min(od, o.poziomy[l][0]); k = Math.max(k, o.poziomy[l][0] + o.poziomy[l][1]); } for (let i = od; i < k; i++) idx[i] += o.v0; } g.setIndex(new THREE.BufferAttribute(idx, 1)); this.g = g; await porcje.krok(); // w pliku numery wierzchołków są liczone od początku osoby
    const stale = new Float32Array(N * 12); info.osoby.forEach((o, i) => stale.set(stala(o), i * 12)); const tO = new THREE.DataTexture(stale, 3, N, THREE.RGBAFormat, THREE.FloatType); tO.needsUpdate = true;
    const obrazy = await tablicaKTX2(renderer, loader, Array.from({ length: info.obrazy }, (_, i) => { const n = i + 1 - (info.obrazy - (info.nowe ?? 0)); return `${base}m/${n > 0 ? `n${n}` : `t${i + 1}`}.ktx2`; }), { kolor: true, powtarzaj: true, porcje, naraz: 6, pomin: +new URLSearchParams(globalThis.location?.search).has('lekko') });
    const clips = clipTexture(), U = (this.U = { tBones: { value: clips }, uRows: { value: clips.image.height }, uCols: { value: clips.image.width / ROW }, tOsoby: { value: tO }, uUv: { value: info.uv }, tLudzie: { value: obrazy }, uLamps: worldUniforms.uLamps }), e = (this.mesh = siatka(g, CAP, U));
    const C = (this.cien = { s: new Int32Array(CAP), c: new Int32Array(CAP) }), zamien = () => { [e._multiDrawStarts, C.s] = [C.s, e._multiDrawStarts]; [e._multiDrawCounts, C.c] = [C.c, e._multiDrawCounts]; }; e.onBeforeShadow = zamien; e.onAfterShadow = zamien; // do cienia idą prostsze siatki
    e.name = 'ludzie'; e.userData.place = 'both'; e.visible = false; await wgrajSiatke(renderer, g, porcje); await compile(renderer, [e], camera, this.pool.scene, target); await porcje.krok(Infinity);
    e._multiDrawCounts[0] = C.c[0] = 3; e._multiDrawCount = 1; await world?.prime(renderer, camera, target, 4, [e]).catch((q) => console.warn('Ludzie, próba:', q.message)); e._multiDrawCount = 0; e.visible = false; this.pool.scene.add(e); this.on = true;
    import('./rowery.js').then(({ Rowery }) => Rowery.load({ scene: this.pool.scene, renderer, camera, target, base, porcje, loader })).then((r) => { this.rowery = r; }).catch((q) => console.warn('Rowery z obsady:', q.message)).finally(() => loader.dispose()); // bez nich właściciele jeżdżą na zwykłych
    return this;
  }
  begin() { this.mesh.n = 0; this.licznik.fill(0); this.klatka = (this.klatka ?? 0) + 1; }
  // Miejsce osoby w tej klatce albo null, gdy się nie mieści. Poziom zależy od odległości; najdokładniejszy tylko wtedy, gdy jest już wgrany.
  take(a, nr) {
    const e = this.mesh; if (nr < 0 || e.n >= CAP) return null; const far = this.pool.far ?? 1, d = a.d / far; if (d < PO_PLIK && this.blisko) this.popros(nr, d); const m = d < PROGI[0] && this.blisko ? this.gdzie[nr] : -1, l = m >= 0 ? 0 : d < PROGI[1] ? 1 : d < PROGI[2] ? 2 : 3, k = e.n, C = this.cien, [cs, cc] = this.zakres[Math.min(3, l + 1) - 1][nr];
    if (l === 0) { const M = this.miejsca[m]; M.uzyte = this.klatka; e._multiDrawStarts[k] = (this.I + m * MAX_I) * 4; e._multiDrawCounts[k] = M.ile; } else [e._multiDrawStarts[k], e._multiDrawCounts[k]] = this.zakres[l - 1][nr];
    C.s[k] = cs; C.c[k] = d > 75 && this.pool.cam.y < 12 ? 0 : cc; /* okno cieni przy graczu ma ±46 m */ this.licznik[l]++; usta(e.kto, k * 4, nr + (a.who?.kid ? 1000 : 0), a); palceSetki(e.palce, k, a); zywe(e.oczy, e.wlosy, k, a, this.pool.dt, worldUniforms.uTime.value); return e;
  }
  end() { const e = this.mesh; e._multiDrawCount = e.n; e.visible = e.n > 0; if (e.n) e.dane.needsUpdate = true; if (this.kolejka.size && this.wToku < 3) this.nastepny(); }
  // ---------- najdokładniejszy poziom ----------
  popros(nr, d) { const m = this.gdzie[nr]; if (m >= 0) { this.miejsca[m].uzyte = this.klatka; return; } if (!this.zle.has(nr)) { const q = this.kolejka.get(nr); if (!q || (!q.wToku && d < q.d)) this.kolejka.set(nr, { d, klatka: this.klatka }); else q.klatka = this.klatka; } }
  nastepny() {
    let nr = -1, low = Infinity; for (const [k, q] of this.kolejka) { if (q.wToku) continue; if (this.klatka - q.klatka > 60) { this.kolejka.delete(k); continue; } if (q.d < low) { low = q.d; nr = k; } } if (nr < 0) return;
    let m = -1, stare = Infinity; this.miejsca.forEach((q, i) => { if (!q.zajete && q.uzyte < stare) { stare = q.uzyte; m = i; } }); if (m < 0 || (this.miejsca[m].kto >= 0 && this.klatka - stare < 30)) return; // wszystkie miejsca w użyciu
    const M = this.miejsca[m]; if (M.kto >= 0) this.gdzie[M.kto] = -1; M.kto = nr; M.zajete = true; this.kolejka.get(nr).wToku = true; this.wToku++;
    this.wgraj(nr, m).then(() => { this.gdzie[nr] = m; M.uzyte = this.klatka; }, (e) => { M.kto = -1; M.uzyte = -1; this.zle.add(nr); console.warn(`Osoba ${OSOBY[nr].id}:`, e.message); }).finally(() => { M.zajete = false; this.wToku--; this.kolejka.delete(nr); });
  }
  async wgraj(nr, m) {
    const { buf, info, P } = await otworz(`${this.base}m/${OSOBY[nr].id}.dat`), v0 = this.V + m * MAX_V, i0 = this.I + m * MAX_I; if (info.v > MAX_V || P.idx[1] > MAX_I) throw new Error('za duża siatka');
    for (const [nazwa, k, , size] of ATRYBUTY) { const a = this.g.attributes[nazwa]; await rozwin(buf, P[k], a.array.subarray(v0 * size, (v0 + info.v) * size), size, this.porcje); a.addUpdateRange(v0 * size, info.v * size); a.needsUpdate = true; }
    const x = this.g.index; await rozwin(buf, P.idx, x.array.subarray(i0, i0 + P.idx[1]), 1, this.porcje, v0); x.addUpdateRange(i0, P.idx[1]); x.needsUpdate = true; this.miejsca[m].ile = P.idx[1];
  }
}

// Jedna osoba sterowana pozą z kodu (gracz): najdokładniejsza siatka, własna tekstura kości i tylko te obrazy, których używa, więc jest gotowa przed resztą miasta.
// Tego oczekują rider.js i player/body.js: `mesh`, `data`, `tex`, `pose(P)`, `touchPoints`, `update(dt)`, `grip`. Bez `renderer` (testy w Node) zostaje sama siatka.
const STARE = 429; // obrazy t1–t429 mają wszyscy, następne numery obsady to pliki n1…; t430–t451 są tylko gracza
export async function gracz(id, renderer = null, { base = `${import.meta.env?.BASE_URL ?? '/'}miasto/`, plik = null, wersja = 0 } = {}) { // wersja: 0 pełna, 1 i 2 lżejsze (scripts/miasto/lzej.mjs)
  const { buf, info, P } = plik ?? (await otworz(`${base}m/${id}${wersja ? `-${wersja}` : ''}.dat`)), porcje = new Porcje(renderer), g = new THREE.BufferGeometry(); for (const [nazwa, k, T, size, norm] of ATRYBUTY) g.setAttribute(nazwa, new THREE.BufferAttribute(await rozwin(buf, P[k], new T(info.v * size), size, porcje), size, norm)); g.setIndex(new THREE.BufferAttribute(await rozwin(buf, P.idx, new ((buf.byteLength - P.idx[0]) / P.idx[1] >= 4 ? Uint32Array : Uint16Array)(P.idx[1]), 1, porcje), 1)); // lżejsze siatki mają numery wierzchołków w dwóch bajtach
  const o = info.osoba, M = g.attributes.aMeta.array, nowe = new Map(), numer = (w) => { if (!w) return 0; if (!nowe.has(w)) nowe.set(w, nowe.size + 1); return nowe.get(w); }; for (let i = 0; i < M.length; i += 4) { const w = numer(M[i] + 256 * (M[i + 1] >> 1)); M[i] = w; M[i + 1] = 0; }
  const tO = new THREE.DataTexture(stala({ ...o, skora: numer(o.skora), oko: numer(o.oko) }), 3, 1, THREE.RGBAFormat, THREE.FloatType); tO.needsUpdate = true; let obrazy = null; if (renderer) { const loader = ktx(renderer, base); obrazy = await tablicaKTX2(renderer, loader, [...nowe.keys()].map((w) => `${base}m/${w > STARE && id !== GRACZ_WPIS.id ? `n${w - STARE}` : `t${w}`}.ktx2`), { kolor: true, powtarzaj: true, porcje, anizotropia: 8 }); loader.dispose(); }
  return new Osoba(id, g, { tOsoby: { value: tO }, uUv: { value: info.uv }, tLudzie: { value: obrazy }, uLamps: worldUniforms.uLamps });
}
export class Osoba {
  constructor(id, g, U) {
    this.id = id; this.U = U; this.data = new Float32Array(ROW * 4); this.tex = boneTexture(this.data, 1); this.grip = [0, 0]; const kto = id === GRACZ_WPIS.id ? GRACZ_WPIS : OSOBY.find((o) => o.id === id); this.coat = luz(g); this.ubranie = kto.grubosc?.map((v) => v / 1000) ?? grubosc(OSOBY.indexOf(kto)); this.a = { row: 0, d: 1, ang: 0, speed: 0, turn: 0, nod: 0, tall: kto.skala }; const e = (this.mesh = siatka(g, 1, { ...U, tBones: { value: this.tex }, uRows: { value: 1 }, uCols: { value: 1 } }));
    e.iB.array.set([0.5, 0.5, 0, this.a.tall]); e._multiDrawCounts[0] = g.index.count; e._multiDrawCount = 1; e.name = `gracz ${id}`; this.touchPoints = punkty(g); const f = this; e.iFx = { array: new Float32Array(4), set needsUpdate(v) { const k = Math.floor(this.array[0] / 4); f.grip = k & 1 ? [1, 1] : k & 2 ? [0, 1] : [0, 0]; } }; this.update(0);
  }
  pose(P) { const j = solve(P, this.data); this.write(); return j; }
  write() { const h = this.tex.image.data; for (let i = 0; i < h.length; i++) h[i] = THREE.DataUtils.toHalfFloat(this.data[i]); this.tex.needsUpdate = true; } // kości z `data` do shadera; ragdoll wpisuje je wprost
  update(dt) { const e = this.mesh, a = this.a, t = worldUniforms.uTime.value, S = (a.palce ??= { v: new Float32Array(12).fill(0.35) }), k = 1 - Math.exp(-Math.max(0, dt) * 14); for (let i = 0; i < 12; i++) { const z = this.grip[i < 6 ? 0 : 1]; S.v[i] += ((z?.length ? z[i % 6] : z ? (i % 6 === 5 ? 0.25 : 0.85 * z) : i % 6 === 5 ? 0.45 : 0.3) - S.v[i]) * k; } usta(e.kto, 0, 0, a); palceSetki(e.palce, 0, a); zywe(e.oczy, e.wlosy, 0, a, dt, t); e.dane.needsUpdate = true; }
  blizniak() { return new Osoba(this.id, this.mesh.geometry, this.U); } // druga siatka z tych samych buforów i obrazów
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.customDepthMaterial.dispose(); this.tex.dispose(); this.mesh.dane.dispose(); }
}
// Punkt ręki z siatki (ręce odwiedzione o KAT) przeniesiony do pozycji wyjściowej kości z rig.js (ręce opuszczone).
export function opusc([x, y, z]) { const o = z > 0 ? 1 : -1, c = Math.cos(KAT), s = Math.sin(KAT), a = y - J.shoulderY, b = z - o * J.shoulderZ; return [x, a * c - b * o * s + J.shoulderY, a * o * s + b * c + o * J.shoulderZ]; }
// Skrajne wierzchołki siatki w 26 kierunkach dla każdej kości: nimi ciało dotyka ziemi przy glebie. Wpis: punkt w pozycji wyjściowej (ręce opuszczone jak w rig.js), druga kość i jej waga; tak samo czyta je Rider.settle.
// O ile ubranie odstaje od klatki z przodu i z boku (m, od wymiarów w skate/joints.js): tyle miejsca zostawiają mu ręce.
function luz(g) { const { position: p, aBone: b, aWeight: w } = g.attributes, X = [], Z = []; for (let i = 0; i < p.count; i++) { if (b.getX(i) < 1 || b.getX(i) > 2 || w.getX(i) < 0.7) continue; const y = p.getY(i) * 2; if (y < 1.05 || y > 1.36) continue; X.push(p.getX(i) * 2); Z.push(Math.abs(p.getZ(i) * 2)); } const q = (l) => l.sort((a, c) => a - c)[Math.floor(l.length * 0.93)] ?? 0; return [Math.max(0, Math.min(0.09, q(X) - 0.117)), Math.max(0, Math.min(0.09, q(Z) - 0.182))]; }
export function punkty(g) {
  const { position: p, aBone: b, aWeight: w } = g.attributes, D = [], by = Array.from({ length: 16 }, () => []); for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) D.push([x, y, z]);
  for (let i = 0; i < p.count; i++) {
    let k = 0, drugi = -1; for (let q = 1; q < 4; q++) if (w.getComponent(i, q) > w.getComponent(i, k)) k = q; for (let q = 0; q < 4; q++) if (q !== k && w.getComponent(i, q) > 0.02 && (drugi < 0 || w.getComponent(i, q) > w.getComponent(i, drugi))) drugi = q;
    const kosc = b.getComponent(i, k), q = [p.getX(i) * 2, p.getY(i) * 2, p.getZ(i) * 2], v = kosc > 3.5 && kosc < 9.5 ? opusc(q) : q; if (kosc < 0.5 && v[0] < -0.112) v[0] = -0.112 + (v[0] + 0.112) * 0.35; // luźny dół kurtki z tyłu ugina się pod leżącym
    const wpis = [...v, drugi < 0 ? kosc : b.getComponent(i, drugi), drugi < 0 ? 0 : w.getComponent(i, drugi) / (w.getComponent(i, drugi) + w.getComponent(i, k))], L = by[kosc]; D.forEach((d, j) => { const u = d[0] * v[0] + d[1] * v[1] + d[2] * v[2]; if (!L[j] || u > L[j][0]) L[j] = [u, wpis]; });
  }
  return by.map((l) => [...new Set(l.filter(Boolean).map((q) => q[1]))]);
}
