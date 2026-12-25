// Wygląd ludzi z siatek i tekstur Microsoft Rocketbox (MIT, docs/postacie-zrodla.md). Wczytuje się po mieście; ?postacie=stare go wyłącza, ?postacie=patelnia zostawia tylko scenę na patelni. Bez BC7 albo przy błędzie pliku zostają dawne postacie.
// Ruch, światło, miejsce i rola zostają te same: siatki mają nasz szkielet (scripts/postacie.mjs), a shader czyta te same bufory instancji i teksturę ruchu co human.js.
// Z naszej postaci zostają tylko rzeczy trzymane i noszone (torba, telefon, kubek): `slots()` wycina resztę z wiersza wyglądu.
import { stylOsoby } from './typy.js';
import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { SLOT as S } from './body.js';
import { J } from './rig.js';
import { uklad, UKLAD } from './uklad.js';
import { clipTexture, MAX_PEOPLE } from './human.js';
import { MODELE, KSZTALTY, NA_PATELNI } from './postacie-spis.js';
import { zestawy, wiersz, schowany, dobierz, OBOK } from './szafa.js';
import { person } from './wardrobe.js';
import { hash } from './roles.js';
import { worldUniforms } from '../world/shared.js';
import { compile } from '../world/shaders.js';
import { karta, Porcje, tablicaKTX2, wgrajPasami, wgrajSiatke } from '../world/porcje.js';
// Barwa skóry (liniowo) tam, gdzie pomiar z dłoni w siatki.dat trafił na mankiety kurtki.
const SKORA_POPR = { m12: [0.155, 0.066, 0.036] };

// Wszystkie modele leżą w jednej geometrii i idą jednym wywołaniem WEBGL_multi_draw na siatkę (bliska: lod 0, daleka: lod 1 i 2), a dane osób w jednej teksturze. Liczba modeli nie zmienia więc liczby wywołań ani wysyłek.
// Tekstura osób: kolumna = osoba (0…BLISKO−1 siatka bliska, dalej DALEKO miejsc siatki dalekiej), wiersze = POLA, potem iId (cztery osoby w punkcie) i iHand (dwie w punkcie). Obie liczby muszą się dzielić przez 4.
const BLISKO = 96, DALEKO = 800, POLA = ['iA', 'iB', 'iFx', 'iTurn', 'iMouth'], KEEP = [S.backpack, S.tote, S.cross, S.phone, S.cup, S.ice, S.sack, S.trolley, S.glass, S.can, S.vegL, S.vegR, S.mat, S.ballbag, S.latte, S.keys, S.lapclosed, S.cane, S.book, S.laptop], K = KSZTALTY.length, M = MODELE.length, NUM = M + 3 /* modele, dwie sylwetki, szafa */, F = (v) => v.toFixed(4);
// Układ dłoni w ruchu: [lewa, prawa]; 0 rozluźniona, ok. 0,5 trzyma telefon lub kubek, 1 pięść, −1 wskazuje palcem.
const LUZ = [0, 0], OBIE = [0.95, 0.95], PRAWA = [0, 0.85], TEL = [0, 0.5], DLONIE = { plakat: OBIE, plakatHej: OBIE, transparent: [0.8, 0.8], transparentHej: [0.8, 0.8], mowa: [0.85, 0], mowaPiesc: [0.85, 1], mowaPalec: [0.85, -1], mowaRece: [0.85, 0], mowaCisza: [0.85, 0], phone: TEL, call: TEL, walkPhone: TEL, walkCall: TEL, sitPhone: TEL, photo: [0.45, 0.45], drink: TEL, sitDrink: TEL, walkCup: TEL, eat: TEL, fist: [0, 1], shout: [0.3, 0.6], push: [0.8, 0.8], pushStand: [0.8, 0.8], trolley: PRAWA, tow: PRAWA, leash: PRAWA, leashStand: PRAWA, walkSack: PRAWA, straps: OBIE, crossed: [0.5, 0.35], hip: [0.35, 0.35], pole: PRAWA, strap: PRAWA,
  // Nagrane ruchy (nagrania-spis.js) i zachowania typów.
  sCallR: TEL, sCallRS: TEL, pCallR: TEL, pCallRS: TEL, pBagsW: OBIE, pBagsS: OBIE, pCane: PRAWA, pCaneS: PRAWA, qPhone: TEL, nPalm: TEL, sFold: [0.5, 0.35], sFoldS: [0.5, 0.35], sAkimboS: [0.35, 0.35], nWaitE: [0.35, 0.35], sBack: [0.5, 0.5], sBackS: [0.5, 0.5], sPocket: [0.25, 0.25], sPocketS: [0.25, 0.25], nSit4: [0.35, 0.35], nSitThink: [0.5, 0.5], pSelfS: TEL, pSelfT: TEL, pSelfW: TEL, pFit: TEL, pTabSip: TEL, pLapW: [0.6, 0], pLapS: [0.6, 0] };
// Ruch, który teraz widać: zachowania.js zmienia wiersze tekstury bez zmiany `a.clip`, a na postoju pieszy ma ruch `a.rest`.
const ruch = (a) => { const z = a.zach; if (z && z.spot === a.spot && !a.talk && !a.play && !(a.dodge && a.dodge.stage !== 'wait')) return (z.do && z.k > 0.5 ? z.do : z.od).c; return a.gait > 1.5 && DLONIE[a.rest] ? a.rest : a.clip; };
// Zarost jako pole na skórze głowy; u = punkt względem ust. Shader wierzchołków odsuwa nim skórę, a pikseli maluje włoski.
const ZAROST = `float zarost(vec3 u, float r){ float t = -u.x, z = abs(u.z), usta = smoothstep(.030, .024, z) * smoothstep(.0095, .0065, abs(u.y + .001)) * smoothstep(.035, .02, t);
    float was = smoothstep(.040, .030, z) * smoothstep(.0215, .017, u.y + .22 * z) * smoothstep(-.006, .004, u.y + .28 * z) * smoothstep(.045, .03, t), lin_ = mix(.004, .062, smoothstep(.028, .112, t)), br = smoothstep(lin_ + .006, lin_ - .005, u.y) * smoothstep(0., .02, u.y - mix(-.080, -.040, smoothstep(.045, .115, t))) * smoothstep(.130, .114, t), kozia = smoothstep(.034, .024, z) * smoothstep(-.008, -.016, u.y) * smoothstep(-.075, -.058, u.y) * smoothstep(.055, .04, t);
    float m = r < .5 ? 0. : r < 1.5 ? max(was, br) : r < 2.5 ? was : r < 4.5 ? max(was, br) : max(was, kozia); return m * (1. - usta); }`;
const VERT = (near, shade) => `#undef USE_BATCHING
  #ifndef GL_ANGLE_multi_draw
    #define gl_DrawID _gl_DrawID
    uniform int _gl_DrawID;
  #endif
  attribute vec4 aBone, aWeight, aMeta; vec4 iA, iB, iFx, iTurn, iMouth; vec2 iHand; float iId; uniform highp sampler2D tOsoby; uniform int uDalej, uOd[${NUM}]; uniform sampler2D tLook; ${UKLAD} uniform highp sampler2D tStroj; uniform vec4 uGlowa[${M}], uUsta[${M}]; varying vec4 vTint, vZar;
  vec4 stroj(int k){ return texelFetch(tStroj, ivec2(k, int(iId + .5)), 0); }
  ${ZAROST}
  vec4 pole(int k, int w){ return texelFetch(tOsoby, ivec2(k, w), 0); }
  void osoba(){ int k = ${near ? 'gl_DrawID' : `gl_DrawID < uDalej ? gl_DrawID + ${BLISKO} : gl_DrawID - uDalej`}; iA = pole(k, 0); iB = pole(k, 1); iFx = pole(k, 2); iTurn = pole(k, 3); iMouth = pole(k, 4); iId = pole(k >> 2, 5)[k & 3]; vec4 h = pole(k >> 1, 6); iHand = (k & 1) == 0 ? h.xy : h.zw; }
  ${near ? '/* numer wierzchołka w swoim modelu, bo tak ułożona jest tFace */ int nr(){ return gl_VertexID - uOd[int(aMeta.z + .5)]; }' : ''} uniform vec4 uInfo[${NUM}]; ${near ? 'uniform highp sampler2D tFace; uniform float uTime;' : ''}
  varying vec2 vMapa; varying vec4 vMeta; ${shade ? '' : 'varying vec3 vTop, vLow; varying vec4 vZ; varying float vIn;'} vec3 pN;
  vec4 bx(float x, float row){ return kosc(klatka(row), x); }
  void bone(float b, float w, inout vec4 r0, inout vec4 r1, inout vec4 r2){ if (w < .004) return; float k = iB.z, x = b * 3.; vec4 a = bx(x, iB.x), c = bx(x + 1., iB.x), d = bx(x + 2., iB.x); if (k > .004) { a = mix(a, bx(x, iB.y), k); c = mix(c, bx(x + 1., iB.y), k); d = mix(d, bx(x + 2., iB.y), k); } r0 += w * a; r1 += w * c; r2 += w * d; }
  ${near ? `void ksztalt(int k, float w, inout vec3 p){ if (abs(w) > .004) p += w * texelFetch(tFace, ivec2(nr(), int(aMeta.z + .5) * ${K} + k), 0).xyz; }` : ''}
  ${near ? `// Dłoń: 0 rozluźniona, 1 pięść, −1 wskazuje. Układy (połowa, pięść, wskazanie; przesunięcie i normalna) leżą w tFace za kolumnami twarzy.
  void dlon(float h, float w, inout vec3 p, inout vec3 n){ int v = nr(), r = int(aMeta.z + .5) * ${K}; float a = h < 0. ? 0. : h < .5 ? h * 2. : 2. - h * 2., b = h < 0. ? -h : max(0., h * 2. - 1.); int k = h < 0. ? 4 : 2; if (a > .004) { p += a * texelFetch(tFace, ivec2(v, r), 0).xyz; n += a * texelFetch(tFace, ivec2(v, r + 1), 0).xyz; } if (b > .004) { p += b * texelFetch(tFace, ivec2(v, r + k), 0).xyz; n += b * texelFetch(tFace, ivec2(v, r + k + 1), 0).xyz; } }` : ''}
  vec4 wyglad(int k){ return texelFetch(tLook, ivec2(k, int(iId + .5)), 0); }
  vec3 postac(vec3 p, vec3 n){
    osoba(); p *= 2.; vMapa = uv; vMeta = aMeta; vTint = vec4(0.); vZar = vec4(0.); int rodz = int(aMeta.y + .5);
    if (rodz > 2) { int w = int(aMeta.w + .5) & 31; vec4 t = stroj(rodz == 5 ? 0 : w & 7); vTint = vec4(t.rgb, 1.); if (w > 23) vTint.a = 1. - stroj(6).r; if (w > 7) { int g = int(stroj(7).a + .5); vec4 G = uGlowa[g]; if (w > 23) p.xy += uUsta[g].xy; else if (w > 15) { p.x += G.w; } else { float k = rodz == 4 ? mix(.75, 1., smoothstep(1.38, 1.6, p.y)) : 1.; p += vec3(G.x * k, G.y * k, 0.); p.z *= 1. + (G.z - 1.) * k; } } }
    else if (rodz == 2) vTint = vec4(stroj(5).rgb, stroj(6).g);
    else if (rodz == 0) { vec4 b = stroj(5); if (b.a > .5 || stroj(0).a > .5) { vec3 u = p - vec3(uUsta[int(aMeta.z + .5)].xy, 0.); vTint = vec4(b.rgb, stroj(6).r); vZar = vec4(u, b.a + 10. * stroj(0).a); float m = zarost(u, b.a); p += n * m * (b.a > 3.5 && b.a < 4.5 ? .004 + .010 * smoothstep(.0, -.045, u.y) * smoothstep(.09, .03, -u.x) : b.a > 1.5 ? .0022 : 0.); } } float ins = mod(iFx.x, 4.); ${shade ? 'if (ins > .5) { pN = n; return vec3(0.); }' : ''}
    float head = 0., hand = 0., arm = 0., foot = 0., up = 0.; for (int i = 0; i < 4; i++) { float b = aBone[i], w = aWeight[i]; if (abs(b - 3.) < .5) head += w; if (b > 3.5 && b < 7.5) arm += w; if (b > 7.5 && b < 9.5) hand += w; if (b > 13.5) foot += w; if (b < 9.5) up += w * clamp((b - .5) * .5 + .25, 0., 1.); }
    vec4 sec = wyglad(6); float girth = clamp(wyglad(4).a - 1., -.06, .13);
    ${near ? `if (nr() < int(uInfo[int(aMeta.z + .5)].w + .5)) { float bt = fract(uTime * (.17 + .09 * fract(sec.a * 17.)) + sec.a * 7.) * 5., bl = smoothstep(0., .09, bt) * smoothstep(.26, .13, bt); // mruganie jak w human.js
      ksztalt(0, iMouth.x, p); ksztalt(1, iMouth.y, p); ksztalt(2, iMouth.z, p); ksztalt(3, iMouth.w, p); ksztalt(4, max(iFx.z, 0.) + .12 * fract(sec.a * 41.), p); ksztalt(5, max(-iFx.z, 0.), p); ksztalt(6, max(iFx.w, 0.), p); ksztalt(7, max(-iFx.w, 0.), p); ksztalt(8, bl, p); }
    else if (hand > .01 && (rodz == 1 || rodz == 5)) dlon(p.z < 0. ? iHand.x : iHand.y, hand, p, n);` : ''}
    ${shade ? '' : `vTop = wyglad(0).rgb; vLow = wyglad(1).rgb; vZ = vec4(p.y, hand, foot, arm); vIn = ins; { int m = int(aMeta.z + .5); int f = int(uInfo[m].z + .5); float own = step(.3, fract(sec.a * 71.)); if ((f & 1) == 0 || own < .5) vTop.r = -1.; if ((f & 2) == 0 || fract(sec.a * 113.) < .4) vLow.r = -1.; }`}
    if (head > 0.) { p.y += (p.y - ${F(1.64)}) * (fract(sec.a * 29.) - .5) * .05 * head; p.z *= 1. + (sec.a - .5) * .07 * head; } // każda głowa ma trochę inny kształt
    { float g = girth * (1. - head) * smoothstep(.45, .95, p.y) * (1. - hand); p.x *= 1. + g; if (abs(p.z) < .16) p.z *= 1. + g; else p.z += sign(p.z) * .16 * g; }
    if (head > 0. && (iTurn.x != 0. || iTurn.y != 0.)) { float cy = cos(iTurn.x * head), sy = sin(iTurn.x * head), cp = cos(iTurn.y * head), sp = sin(iTurn.y * head); vec3 q = p - vec3(0., ${F(J.neckY)}, 0.); q.xy = vec2(q.x * cp + q.y * sp, q.y * cp - q.x * sp); q.xz = vec2(q.x * cy + q.z * sy, q.z * cy - q.x * sy); p = q + vec3(0., ${F(J.neckY)}, 0.); n.xy = vec2(n.x * cp + n.y * sp, n.y * cp - n.x * sp); n.xz = vec2(n.x * cy + n.z * sy, n.z * cy - n.x * sy); }
    vec4 a = vec4(0.), b = vec4(0.), c = vec4(0.); for (int i = 0; i < 4; i++) bone(aBone[i], aWeight[i], a, b, c); vec4 q = vec4(p, 1.); p = vec3(dot(a, q), dot(b, q), dot(c, q)) * iB.w; n = vec3(dot(a.xyz, n), dot(b.xyz, n), dot(c.xyz, n));
    if (iTurn.z != 0.) { float t = iTurn.z * up, cy = cos(t), sy = sin(t); p.xz = vec2(p.x * cy + p.z * sy, p.z * cy - p.x * sy); n.xz = vec2(n.x * cy + n.z * sy, n.z * cy - n.x * sy); }
    if (iFx.y != 0.) { float r = sin(iFx.y), k = cos(iFx.y); p.yz = vec2(p.y * k - p.z * r, p.z * k + p.y * r); n.yz = vec2(n.y * k - n.z * r, n.z * k + n.y * r); }
    float s = sin(iA.w), o = cos(iA.w); pN = normalize(vec3(n.x * o - n.z * s, n.y, n.x * s + n.z * o)); return vec3(p.x * o - p.z * s, p.y, p.x * s + p.z * o) + iA.xyz; }`;
const HEAD = `#define KW_OFF 1.2
  varying vec4 vTint, vZar; uniform vec3 uTat; uniform float uSzafa, uTatW, uSplot; ${ZAROST}
  vec3 gN = vec3(0.); float gSk = 0., gWl = 0., gOk = 0., gTl = 0., gPas = .5; // skóra, włosy, oczy, tłustość skóry (czoło, nos, usta) i jasność pasma włosów; liczy je COLOR, czyta LIGHT
  float los(vec3 p){ return fract(sin(dot(floor(p), vec3(12.99, 78.23, 37.72))) * 43758.55); }
  varying vec2 vMapa; varying vec4 vMeta; varying vec3 vTop, vLow; varying vec4 vZ; varying float vIn; uniform sampler2DArray tKolor, tRzezba; uniform float uLamps; uniform vec4 uInfo[${NUM}], uSkora[${NUM}];
  // Nowa barwa zachowuje jasność punktu, więc fałdy i szwy zostają; skórę rozpoznaje odcień zmierzony na dłoni.
  vec3 barwa(vec3 c, vec3 t, float mean, float k){ float l = dot(c, vec3(.2126, .7152, .0722)); return mix(c, t * clamp(l / max(mean, .02), .25, 2.2), k); }`;
const COLOR = `{ int m = int(vMeta.z + .5); float kind = vMeta.y; vec4 t = texture(tKolor, vec3(vMapa, floor(vMeta.x + .5))); vec3 c = t.rgb; float lod = max(0., log2(max(length(dFdx(vMapa)), length(dFdy(vMapa))) * 1024.)); diffuseColor.a = (kind > 1.5 && kind < 2.5) || (kind > 3.5 && kind < 4.5) ? min(1., t.a * (1. + .35 * lod)) : 1.; // rzęsy i kosmyki nie znikają z daleka
    if (kind > .5 && kind < 1.5) { vec3 h = c / max(c.r + c.g + c.b, 1e-3), s = uSkora[m].rgb; float tone = 1. - smoothstep(.07, .11, distance(h, s / (s.r + s.g + s.b))), own = max(smoothstep(.3, .6, vZ.y), smoothstep(.05, .3, vZ.z)), skin = max(tone, own), legs = (int(uInfo[m].z + .5) & 4) != 0 ? skin : max(smoothstep(.3, .6, vZ.y), smoothstep(.55, .85, vZ.z)), top = max(smoothstep(uSkora[m].w - .012, uSkora[m].w + .012, vZ.x), smoothstep(.35, .6, vZ.w)); c = barwa(c, vTop, uInfo[m].x, (1. - skin) * step(0., vTop.r) * top); c = barwa(c, vLow, uInfo[m].y, (1. - legs) * step(0., vLow.r) * (1. - top)); gSk = tone * max(own, step(vTop.r, 0.)); }
    if (kind > 1.5 && kind < 2.5 && vTint.a > .5) c = vTint.rgb * clamp(pow(dot(c, vec3(.2126, .7152, .0722)) / .040, .38), .45, 1.45); // farbowane włosy
    if (kind > 3.5 && kind < 4.5) { float ps = fract(sin(floor(vMapa.x * 1400.) * 78.23) * 43758.5); c *= mix(.62, 1., smoothstep(1.80, 1.60, vZ.x)) * (1. + (ps - .5) * .34 / (1. + lod * lod)); } // włosy: ciemniejsze odrosty i drobniejsze pasma
    if (kind > 4.5) gSk = 1.; if (kind > 1.5 && kind < 2.5 || kind > 3.5 && kind < 4.5) { gWl = 1.; gPas = fract(sin(floor(vMapa.x * 700.) * 45.1) * 43758.5); }
    if (kind > 2.5) c *= kind > 4.5 ? vTint.rgb : kind > 3.5 ? mix(vTint.rgb * .35 + vec3(.20, .19, .18), vTint.rgb, step(fract(sin(floor(vMapa.x * 900.) * 12.99) * 43758.5), vTint.a)) * 2. : mix(vec3(1.), vTint.rgb * 2. * clamp(pow(dot(t.rgb, vec3(.2126, .7152, .0722)) / .5, .7), .62, 1.18), t.a); // fałdy wypalone w szarej tkaninie są blade, stąd większy kontrast
    else if (kind < .5 && vZar.w > .5) { float rz = mod(vZar.w, 10.), tat = step(9.5, vZar.w), z = zarost(vZar.xyz, rz), px = length(fwidth(vZar.xyz)), bl = clamp(1. - px / .0016, 0., 1.); vec3 q = vZar.xyz; q.xz += .0016 * sin(q.y * 420. + q.zx * 260.); float w = mix(.5, los(vec3(q.x * 1100., q.y * 170., q.z * 1100.)), bl), w2 = los(vec3(q.x * 1700. + 7., q.y * 130., q.z * 1700.)); vec3 b = mix(vTint.rgb, vTint.rgb * .35 + vec3(.20, .19, .18), step(1. - vTint.a, w2) * bl + vTint.a * (1. - bl)) * (.68 + .75 * w);
      z *= rz < 1.5 ? .34 * (.5 + w) : rz > 3.5 && rz < 4.5 ? min(1., .82 + .5 * w) : clamp(.45 + .75 * w, 0., .93); c = mix(c, b, clamp(z, 0., 1.));
      if (tat > .5 && uTat.z > 0.) { vec2 u = vec2((vZar.x + .098) / .052, (-.066 - vZar.y) / .052); if (vZar.z > .02 && all(greaterThan(u, vec2(0.))) && all(lessThan(u, vec2(1.)))) c = mix(c, c * vec3(.16, .19, .24), .82 * texture(tKolor, vec3(uTat.xy + u * uTat.z, uTatW)).a); } }
    if (kind < .5) { // Wszystkie głowy mają ten sam układ mapy: oko w (.262, .934), twarz wokół (.5, .33), usta (.5, .406), wnętrze ust w rogu.
      vec2 u = vMapa, a = vec2(abs(u.x - .5), u.y); float ls = dot(uSkora[m].rgb, vec3(.2126, .7152, .0722)), l = dot(c, vec3(.2126, .7152, .0722)), tw = length((u - vec2(.5, .33)) / vec2(.165, .20)), jama = step(u.x, .24) * step(.60, u.y);
      gOk = smoothstep(.058, .050, distance(u, vec2(.262, .934))); gWl = (1. - gOk) * (1. - jama) * smoothstep(.62, .36, l / max(ls, .02)) * smoothstep(1., 1.2, tw) * (1. - smoothstep(.40, .43, u.y) * smoothstep(.24, .20, a.x)); gPas = clamp(l / max(ls * .28, .01), 0., 1.); gSk = (1. - gOk) * (1. - jama) * (1. - gWl);
      float usta = smoothstep(1., .7, length((a - vec2(0., .406)) / vec2(.055, .022))), nos = smoothstep(1., .3, length((a - vec2(0., .34)) / vec2(.034, .075))), czolo = smoothstep(1., .2, length((a - vec2(0., .20)) / vec2(.12, .07))), rumien = smoothstep(1., .1, length((a - vec2(.10, .365)) / vec2(.062, .055)));
      gTl = max(max(usta, nos), .7 * czolo); c *= mix(vec3(1.), vec3(1.06, .93, .90), gSk * max(rumien, .7 * nos)); if (gOk > .01) { float z = distance(u, vec2(.262, .934)); c *= mix(1., mix(.80, .58, smoothstep(.016, .034, z)), gOk); } }
    float hi = dot(c, vec3(.3, .59, .11)); diffuseColor.rgb = c * (1. - .26 * smoothstep(.42, .95, hi)); }`;
const BUMP = `#include <normal_fragment_maps>
  if (vMeta.y < 1.5 || vMeta.y > 2.5 && (vMeta.y < 3.5 || vMeta.y > 4.5)) { vec2 px = fwidth(vMapa); float near = 1. - smoothstep(.003, .012, max(px.x, px.y)); if (near > 0.) { vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vMapa), s1 = dFdy(vMapa); vec3 q1p = cross(q1, normal), q0p = cross(normal, q0), T = q1p * s0.x + q0p * s1.x, Bt = q1p * s0.y + q0p * s1.y; float det = max(dot(T, T), dot(Bt, Bt)), sc = det == 0. ? 0. : inversesqrt(det);
    vec2 r = (texture(tRzezba, vec3(vMapa, vMeta.y > 2.5 ? floor(vMeta.x + .5) + uSzafa : floor(vMeta.z + .5) * 2. + vMeta.y)).xy * 2. - 1.) * near; if (gSk > .5) { float por = 1. - smoothstep(.0005, .0016, max(px.x, px.y)); if (por > 0.) { vec3 q = vec3(vMapa * 760., 3.); r += por * .16 * (vec2(los(q), los(q + 17.)) + .5 * vec2(los(q * 1.9), los(q * 1.9 + 5.)) - .75); } } // pory
    if (vMeta.y > .5 && vMeta.y < 1.5) r *= mix(1.5, 1., gSk); if (vMeta.y > 2.5 && vMeta.y < 3.5) { r.y = -r.y; r *= 1.75; float tk = floor(vMeta.w / 32. + .01); /* szafa ma zieloną oś w górę; splot tkaniny ze zdjęć powtarza się co 27 cm */
      if (tk > .5) { vec3 w = texture(tRzezba, vec3(vMapa * 3.4, uSplot + tk)).xyz * 2.; float bl = near * (1. - smoothstep(.0020, .0065, max(px.x, px.y))); r += (w.xy - 1.) * vec2(1., -1.) * (tk > 2.5 && tk < 3.5 ? 3.6 : 2.4) * bl; diffuseColor.rgb *= mix(1., w.z, .9 * bl); } }
    gN = normal; normal = normalize(T * sc * r.x + Bt * sc * r.y + normal * sqrt(max(.05, 1. - dot(r, r)))); } }`;
const LIGHT = `#include <lights_fragment_end>
  { vec3 V = normalize(vViewPosition), niebo = irradiance * RECIPROCAL_PI, gora = viewMatrix[1].xyz; float nv = max(dot(normal, V), 0.), brzeg = pow(1. - nv, 4.), odb = smoothstep(-.25, .75, dot(reflect(-V, normal), gora)); // niebo: jasność otoczenia, odb: czy odbija się niebo, czy chodnik
  #if NUM_DIR_LIGHTS > 0
    vec3 Ld = directionalLights[0].direction, H = normalize(Ld + V), slonce = directionalLights[0].color * RECIPROCAL_PI; float nl = dot(normal, Ld), nh = max(dot(normal, H), 0.), F = .028 + .97 * pow(1. - max(dot(V, H), 0.), 5.);
    if (gSk > .01) { float dal = kwLit; // skóra przepuszcza światło: granica cienia jest miękka i czerwonawa
      #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1 && defined( SHADOWMAP_TYPE_PCF )
        dal = nl > -.36 && kwSunDir.w < .5 && kwShade.y > -.5 ? kwTap(directionalShadowMap[0], vDirectionalShadowCoord[0].xyz, vec2(0.), kwUp.w, vec2(0.), 3.5) : 0.;
      #endif
      vec3 w = clamp((nl + vec3(.34, .13, .08)) / vec3(1.34, 1.13, 1.08), 0., 1.); w = max(vec3(0.), w - max(nl, 0.)); reflectedLight.directDiffuse += gSk * slonce * diffuseColor.rgb * w * mix(dal, max(kwLit, .35 * dal), smoothstep(0., .25, nl));
      reflectedLight.directDiffuse += gSk * directLight.color * max(nl, 0.) * F * (mix(.55, .8, gTl) * pow(nh, 12.) + mix(.35, 1.9, gTl) * pow(nh, 54.)) * RECIPROCAL_PI * 2.6; }
    if (gWl > .01) { float sh = (gPas - .5) * .30; vec3 T1 = gora - normal * dot(gora, normal); T1 = normalize(T1 + 1e-3); float a = dot(normalize(T1 + normal * (sh - .06)), H), b = dot(normalize(T1 + normal * (sh + .22)), H); // włosy: połysk w poprzek pasm, biały i drugi w ich barwie
      reflectedLight.directDiffuse += gWl * directLight.color * smoothstep(-.1, .4, nl) * RECIPROCAL_PI * (.10 * pow(1. - a * a, 60.) + (diffuseColor.rgb * 2.2 + .015) * .5 * pow(1. - b * b, 16.)); }
    if (gOk > .01) reflectedLight.directDiffuse += gOk * directLight.color * .5 * pow(nh, 220.);
  #endif
    if (gSk > .01) reflectedLight.indirectDiffuse += gSk * niebo * odb * (.022 + .035 * gTl + .30 * brzeg);
    if (gWl > .01) { vec3 T1 = normalize(gora - normal * dot(gora, normal) + 1e-3), Hn = normalize(gora * .9 + V); float a = dot(normalize(T1 + normal * ((gPas - .5) * .36 - .05)), Hn); reflectedLight.indirectDiffuse += gWl * niebo * (.05 + diffuseColor.rgb * 1.6) * pow(1. - a * a, 22.) * (.35 + .9 * gPas); }
    if (gOk > .01) reflectedLight.indirectDiffuse += gOk * niebo * (.05 + .5 * brzeg) * smoothstep(.12, .5, dot(reflect(-V, normal), gora));
    if (vMeta.y > .5 && gSk + gWl < .5) { reflectedLight.indirectDiffuse *= .94 + .5 * pow(1. - nv, 3.); if (dot(gN, gN) > .5) reflectedLight.indirectDiffuse *= clamp(1. + 1.1 * dot(normal - gN, gora), .55, 1.3); } // tkanina: meszek na brzegu i głębsze fałdy
    if (vIn > .5) { reflectedLight.directDiffuse *= .12; reflectedLight.indirectDiffuse *= .8; if (vIn > 1.5) reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1., .93, .8) * (.08 + .75 * uLamps) * .6; } }`;

export function materials(U, near) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaTest: 0.35, alphaToCoverage: true }), d = new THREE.MeshDepthMaterial({ depthPacking: THREE.BasicDepthPacking, side: THREE.DoubleSide }); m.customProgramCacheKey = () => `postacie${near}`; d.customProgramCacheKey = () => 'postacie-cien';
  const vert = (sh, shade) => { Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${VERT(near && !shade, shade)}`).replace('#include <beginnormal_vertex>', 'vec3 pP = postac(position, normal); vec3 objectNormal = pN;').replace('#include <begin_vertex>', shade ? 'vec3 transformed = postac(position, vec3(0., 1., 0.));' : 'vec3 transformed = pP;'); };
  m.onBeforeCompile = (sh) => { vert(sh, false); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <color_fragment>', COLOR).replace('#include <lights_fragment_end>', LIGHT); if (near) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', BUMP); };
  d.onBeforeCompile = (sh) => { vert(sh, true); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vMapa; varying vec4 vMeta; uniform sampler2DArray tKolor;').replace('#include <map_fragment>', 'if ((vMeta.y > 1.5 && vMeta.y < 2.5 || vMeta.y > 3.5 && vMeta.y < 4.5) && texture(tKolor, vec3(vMapa, floor(vMeta.x + .5))).a < .5) discard;'); };
  return { m, d };
}

// Wymiary głowy do dopasowania czapki, okularów i zarostu, względem głowy wzorcowej z robocze/szafa/kroje.py.
function glowa(buf, at, l) {
  const P = new Int16Array(buf, at + l.pos, l.v * 4), T = new Uint8Array(buf, at + l.meta, l.v * 4), f = new Int8Array(buf, at + l.face[0][0], l.fv * 3), X = (v, c) => (P[v * 4 + c] / 32767) * 2; let przod = -1, bok = 0, czub = 0, nos = -1, ux = -1, uy = 0, un = 0, big = 0; for (let v = 0; v < l.fv * 3; v++) big = Math.max(big, Math.abs(f[v]));
  for (let v = 0; v < l.v; v++) { if (T[v * 4 + 1] !== 0) continue; const x = X(v, 0), y = X(v, 1), z = Math.abs(X(v, 2)); czub = Math.max(czub, y); if (Math.abs(y - 1.7) < 0.02) { przod = Math.max(przod, x); if (x > -0.1) bok = Math.max(bok, z); } if (Math.abs(y - 1.662) < 0.009 && z < 0.012) nos = Math.max(nos, x); if (v < l.fv && Math.hypot(f[v * 3], f[v * 3 + 1], f[v * 3 + 2]) > 0.5 * big) { uy += y; un++; ux = Math.max(ux, x); } }
  return { czapka: [przod - 0.12, czub - 1.784, Math.min(1.12, Math.max(0.97, bok / 0.087)), nos - 0.131], usta: [ux, uy / Math.max(1, un)] };
}
async function szafaDane(base) {
  const pusta = { kolor: [], rzezba: [], ciala: [], czesci: [] }; try {
    const res = await fetch(`${base}szafa.dat`); if (!res.ok) throw new Error(`szafa: ${res.status}`); const buf = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(buf).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), s = Array.from({ length: info.warstwy }, (_, i) => `s${i}`).concat(['cm', 'ck']);
    return { ...info, buf, at: 4 + n, kolor: s, rzezba: s.concat(['t1', 't2', 't3', 't4']).map((k) => `${k}-n`) };
  } catch (e) { console.warn('Szafa:', e.message); return pusta; }
}

const ZWYKLI = 0.75; // jaka część przechodniów bez stylu z typy.js nosi ubrania z szafy (typ 11 w szafa.js); reszta zostaje przy strojach swoich modeli
export class Postacie {
  constructor(pool) { this.pool = pool; this.model = new Int16Array(MAX_PEOPLE).fill(-1); this.bare = new Uint8Array(MAX_PEOPLE); this.wait = new Map(); this.by = new Map(); this.wzor = new WeakMap(); this.nry = new WeakMap(); this.ubrani = new Map(); this.used = MODELE.map(() => 0); this.on = false; this.zmian = 0; this.meshes = []; this.uDalej = { value: 0 }; }
  credits = { label: 'Postacie przechodniów', value: '', sub: 'Microsoft Rocketbox (MIT, © 2020 Microsoft; Mar Gonzalez-Franco, Eyal Ofek, Markus Wojcik, Fang Ma), wersja rocketbox-threejs (MIT, © 2026 bassem chagra). Ubrania: Mindfront (CC BY 4.0), punkduck (CC BY 3.0); CC0: Margaret Toigo, zespół MakeHuman, Poly Haven; zmienione. Teksty licencji: /postacie/licencje.txt' };
  // Wczytuje pliki i przygotowuje shadery; dopiero potem ktokolwiek zmienia wygląd.
  // Wszystko idzie po kawałku (porcje.js), bo gracz już wtedy gra; `world.prime` rysuje siatki raz na próbę.
  async load(renderer, camera, target, world = null, base = `${import.meta.env.BASE_URL}postacie/`) {
    const porcje = new Porcje(renderer), krok = (n) => porcje.krok(n); await karta(renderer);
    const loader = new KTX2Loader().setTranscoderPath(`${base}basis/`).detectSupport(renderer), W = loader.workerConfig; // Jeden format dla plików z przezroczystością i bez niej, bo inaczej nie złożą się w tablicę: BC7 (Maki i karty stacjonarne). Bez niego zostają dawne postacie.
    if (!W.bptcSupported) { loader.dispose(); throw new Error('karta bez BC7'); } for (const k in W) if (k.endsWith('Supported')) W[k] = k === 'bptcSupported';
    const res = await fetch(`${base}siatki.dat`); if (!res.ok) throw new Error(`Postacie: ${res.status}`);
    const buf = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(buf).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), at = 4 + n; await krok(); MODELE.forEach((m, i) => { if (SKORA_POPR[m.id]) info.modele[i].skin = SKORA_POPR[m.id]; });
    const sz = await szafaDane(base); // bez pliku szafy zostają same postacie
    const layers = Array(info.warstwy).fill(null); MODELE.forEach((m, i) => info.modele[i].w.forEach((l, k) => { if (k < 2 || l) layers[l] = `${(k === 1 && m.cialo) || m.id}-${k}`; })); const adres = (l) => l.map((n) => n && `${base}${n}.ktx2`);
    const kolor = await tablicaKTX2(renderer, loader, adres([...layers, ...sz.kolor]), { kolor: true, porcje }), rzezba = await tablicaKTX2(renderer, loader, adres([...MODELE.flatMap((m) => [`${m.id}-n0`, `${m.cialo ?? m.id}-n1`]), ...sz.rzezba]), { powtarzaj: true, porcje }); loader.dispose();
    // Kształty twarzy: wiersz = model × kształt, kolumna = numer wierzchołka.
    const wide = Math.max(...info.modele.map((m) => m.lod[0].fv + (m.lod[0].dv ?? 0)), ...sz.ciala.map((c) => c.dv)), face = new Uint16Array(wide * 4 * (M + 2) * K); const half = new Uint16Array(256);
    const wpisz = async (o, s, n, i, k, od, plik = buf, baza = at) => { const a = new Int8Array(plik, baza + o, n * 3), w = ((i * K + k) * wide + od) * 4; for (let b = -128; b < 128; b++) half[b + 128] = THREE.DataUtils.toHalfFloat((b / 127) * s); for (let v = 0; v < n; v++) for (let c = 0; c < 3; c++) face[w + v * 4 + c] = half[a[v * 3 + c] + 128]; await krok(); };
    for (const [i, { lod: [l] }] of info.modele.entries()) { for (const [k, [o, s]] of l.face.entries()) await wpisz(o, s, l.fv, i, k, 0); for (const [k, [o, s]] of (l.dlon ?? []).entries()) await wpisz(o, s, l.dv, i, k, l.fv); }
    for (const [i, c] of sz.ciala.entries()) for (const [k, d] of c.dlon.entries()) if (d) await wpisz(d[0], d[1], c.dv, M + i, k * 2, 0, sz.buf, sz.at);
    const tFace = new THREE.DataTexture(face, wide, (M + 2) * K, THREE.RGBAFormat, THREE.HalfFloatType); await wgrajPasami(renderer, tFace, porcje); const clips = clipTexture(), v4 = (f) => ({ value: Array.from({ length: NUM }, (_, i) => new THREE.Vector4(...(i < M ? f(MODELE[i], info.modele[i]) : [0, 0, 0, 0]))) }), G = []; for (const m of info.modele) { G.push(glowa(buf, at, m.lod[0])); await krok(); } this.info = info; this.sz = sz;
    const U = this.__U = { ...uklad(clips), tLook: { value: this.pool.look }, tFace: { value: tFace }, tKolor: { value: kolor }, tRzezba: { value: rzezba }, tOsoby: { value: this.osoby() }, uDalej: this.uDalej, uOd: { value: null }, uTime: worldUniforms.uTime, uLamps: worldUniforms.uLamps, tStroj: { value: (this.stroj = new THREE.DataTexture(new Float32Array(8 * 4 * MAX_PEOPLE), 8, MAX_PEOPLE, THREE.RGBAFormat, THREE.FloatType)) }, uGlowa: { value: G.map((g) => new THREE.Vector4(...g.czapka)) }, uUsta: { value: G.map((g) => new THREE.Vector4(...g.usta, 0, 0)) }, uSzafa: { value: 2 * M - info.warstwy }, uTat: { value: new THREE.Vector3(...(sz.tat ? [sz.tat[1], sz.tat[2], sz.tat[3]] : [0, 0, 0])) }, uTatW: { value: info.warstwy + (sz.tat?.[0] ?? 0) }, uSplot: { value: 2 * M + (sz.warstwy ?? 0) + 1 }, uInfo: v4((m, q) => [...q.mean, (m.gora ? 1 : 0) + (m.dol ? 2 : 0) + (m.nogi ? 4 : 0), q.lod[0].fv]), uSkora: v4((m, q) => [...q.skin, m.kraj]) }, mats = [materials(U, true), materials(U, false)];
    this.stroj.needsUpdate = true; this.zest = zestawy((id) => sz.czesci.some((c) => c.id === id)); this.uzyte = this.zest.map(() => 0);
    this.near = await this.mesh(info.modele, [0], buf, at, mats[0], 0, BLISKO, 'postacie blisko', krok); this.wide = await this.mesh(info.modele, [1, 2], buf, at, mats[1], BLISKO, DALEKO, 'postacie dalej', krok); U.uOd.value = [...this.near.od[0], 0, 0, 0].slice(0, NUM); this.near.castShadow = false;
    this.wide.onBeforeShadow = () => { this.wide._multiDrawCount = this.wide.n + this.near.n; }; this.wide.onAfterShadow = () => { this.wide._multiDrawCount = this.wide.n; }; // cień bliskich osób rzuca siatka średnia, jak w crowd.js
    this.meshes = [this.near, this.wide]; for (const m of this.meshes) { m.visible = false; await wgrajSiatke(renderer, m.geometry, porcje); } for (const m of this.meshes) { await compile(renderer, [m], camera, this.pool.scene, target); await krok(Infinity); }
    for (const m of this.meshes) { m._multiDrawStarts[0] = 0; m._multiDrawCounts[0] = 3; m._multiDrawCount = m.n = 1; } await world?.prime(renderer, camera, target, 4, this.meshes).catch((e) => console.warn('Postacie, próba:', e.message)); for (const m of this.meshes) { m._multiDrawCount = m.n = 0; m.visible = false; } this.pool.scene.add(...this.meshes); this.on = true; return this;
  }
  // Tekstura osób; siatki dostają jej wycinki jako iA, iB…, więc People.put() i lips() piszą do nich jak do zwykłych buforów.
  osoby() { const w = BLISKO + DALEKO, h = POLA.length + 2, t = (this.dane = new THREE.DataTexture(new Float32Array(w * h * 4), w, h, THREE.RGBAFormat, THREE.FloatType)); t.needsUpdate = true; return t; }
  // Siatki wszystkich modeli o podanych dokładnościach sklejone w jedną. `start` i `ile` [dokładność][model] = zakres indeksów, `od` = pierwszy wierzchołek modelu.
  async mesh(modele, lods, buf, at, { m, d }, from, room, name, krok) {
    const sz = this.sz, N1 = modele.length + sz.ciala.length + sz.czesci.length, wsp = lods.map((l) => modele.map((q) => ({ ...q.lod[l], buf, at })).concat(sz.ciala.map((c) => ({ ...c.lod[l], buf: sz.buf, at: sz.at, z: M })), sz.czesci.map((c) => ({ ...c.lod[l], buf: sz.buf, at: sz.at, z: M })))), L = wsp.flat(), V = L.reduce((n, l) => n + l.v, 0), g = new THREE.BufferGeometry(), idx = new Uint32Array(L.reduce((n, l) => n + l.i, 0)), od = [], start = [], ile = []; let v = 0, n = 0;
    for (const l of L) { const s = new Uint16Array(l.buf, l.at + l.idx, l.i); for (let k = 0; k < l.i; k++) idx[n + k] = s[k] + v; od.push(v); start.push(n * 4); ile.push(l.i); n += l.i; v += l.v; await krok(); }
    for (const [key, T, o, k, norm] of [['position', Int16Array, 'pos', 4, true], ['normal', Int8Array, 'nor', 4, true], ['uv', Uint16Array, 'uv', 2, true], ['aBone', Uint8Array, 'bone', 4, false], ['aWeight', Uint8Array, 'w', 4, true], ['aMeta', Uint8Array, 'meta', 4, false]]) { const all = new T(V * k); await krok(); for (const [i, l] of L.entries()) { all.set(new T(l.buf, l.at + l[o], l.v * k), od[i] * k); if (key === 'aMeta' && l.z) for (let v = od[i]; v < od[i] + l.v; v++) { all[v * 4] += this.info.warstwy; all[v * 4 + 2] += l.z; } await krok(); } g.setAttribute(key, new THREE.BufferAttribute(all, k, norm)); }
    // Zestawy szafy: lista trójkątów z głowy (bez włosów pod czapką), odkrytych kawałków sylwetki i części; wierzchołki są wspólne.
    const P = g.attributes.position.array, Mt = g.attributes.aMeta.array, X = (v, c) => (P[v * 4 + c] / 32767) * 2, dod = []; let len = n; const szSt = lods.map(() => []), szIl = lods.map(() => []);
    for (const li of lods.keys()) for (const z of this.zest) {
      const T = [], b = li * N1, cz = z.czesci.map((id) => sz.czesci.findIndex((c) => c.id === id)), C = cz.map((i) => sz.czesci[i]), kryje = C.map((c) => c.kryje), czapka = C.some((c) => c.miejsce === 'nakrycie'), wlosy = C.some((c) => c.miejsce === 'wlosy'), S0 = start[b + z.glowa] / 4, G = glowa(buf, at, modele[z.glowa].lod[0]);
      for (let i = S0; i < S0 + ile[b + z.glowa]; i += 3) { const v = [idx[i], idx[i + 1], idx[i + 2]], k = Mt[v[0] * 4 + 1]; if (k === 1) continue; const x = v.map((q) => X(q, 0) - G.czapka[0]), y = v.map((q) => X(q, 1) - G.czapka[1]), nad = (o) => y.every((q, j) => q > 1.700 - 0.036 * (1 - Math.max(-1, Math.min(1, x[j] / 0.115))) / 2 + o); if (czapka && nad(k === 2 ? -0.012 : 0.014)) continue; if (k === 2 && wlosy && !x.every((q, j) => q > 0.08 && Math.abs(y[j] - 1.66) < 0.025)) continue; T.push(...v); }
      const c = z.w ? 1 : 0, q0 = start[b + modele.length + c] / 4, grp = sz.ciala[c].lod[lods[li]].g; let i = q0; grp.forEach((g2, gdzie) => { for (const e = i + g2; i < e; i += 3) if (!schowany(gdzie, kryje, X, idx[i], idx[i + 1], idx[i + 2])) T.push(idx[i], idx[i + 1], idx[i + 2]); });
      const dol = Math.max(-1, ...C.map((q) => (q.miejsce === 'gora' ? q.kryje.dol ?? -1 : -1))); // spodnie schowane pod wypuszczoną górą
      for (const k of cz) { const s = start[b + modele.length + 2 + k] / 4, pas = dol > 0 && sz.czesci[k].miejsce === 'dol'; for (let i = s; i < s + ile[b + modele.length + 2 + k]; i += 3) { if (pas && X(idx[i], 1) > dol && X(idx[i + 1], 1) > dol && X(idx[i + 2], 1) > dol) continue; T.push(idx[i], idx[i + 1], idx[i + 2]); } }
      szSt[li].push(len * 4); szIl[li].push(T.length); len += T.length; dod.push(T); await krok();
    } const wsz = new Uint32Array(len); wsz.set(idx); { let k = n; for (const T of dod) { wsz.set(T, k); k += T.length; await krok(); } }
    g.setIndex(new THREE.BufferAttribute(wsz, 1)); const o = new THREE.Mesh(g, m), part = (a, e) => lods.map((_, i) => a.slice(i * N1, i * N1 + modele.length).concat(e ? e[i] : a.slice(i * N1 + modele.length, i * N1 + modele.length + 3))), D = this.dane.image, W = D.width * 4, view = (row, size) => ({ array: D.data.subarray(row * W + from * size, row * W + (from + room) * size) });
    // Pola, po których three.js rozpoznaje BatchedMesh. Samej klasy nie używamy: ma własną teksturę macierzy i kolejności, a tu miejsce i ruch osoby liczy nasz shader.
    Object.assign(o, { isBatchedMesh: true, _matricesTexture: null, _indirectTexture: null, _colorsTexture: null, _multiDrawStarts: new Int32Array(room + BLISKO), _multiDrawCounts: new Int32Array(room + BLISKO), _multiDrawCount: 0, od: part(od), start: part(start, szSt), ile: part(ile, szIl), room, n: 0, kto: new Int16Array(room) });
    POLA.forEach((k, i) => { o[k] = view(i, 4); }); o.iId = view(POLA.length, 1); o.iHand = view(POLA.length + 1, 2);
    o.customDepthMaterial = d; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.name = name; o.userData.place = 'both'; return o;
  }
  // Wybór modelu: ta sama płeć, wiek i karnacja co w garderobie, więc skład tłumu się nie zmienia; z pasujących bierze najrzadszy. Czarnoskóry model dostają tylko przyjezdni, bo oni rozmawiają po angielsku.
  pick(P, clip = '', x, z, para) { // `para` = osoba idąca obok; wtedy x, z to tylko miejsce startu
    if (!P || P.kid) return -1; if (P.skater) { const i = this.zest?.findIndex((q) => q.typ === 12 && q.wariant === P.skater - 1) ?? -1; if (i < 0) return -1; this.nry.set(P, 0); return M + i; } const typ = P.typ ?? stylOsoby(P.seed, P.age, P.woman, x, z)?.typ ?? (hash(P.seed ?? 0.5, 63) < ZWYKLI ? 11 : 0); if (typ && this.zest?.length) { const i = this.stroj_(P, typ, P.wariant, ...(para === undefined ? [x, z] : [undefined, undefined, para])); if (i >= 0) return i; }
    const U = this.used, siad = /^(lotus|hug|lean|lie)/.test(clip); let low = 1e9, l = []; MODELE.forEach((m, i) => { if (m.stary || m.w !== !!P.woman || m.shade !== P.shade || (P.shade === 2 && !P.guest) || (!m.w && clip === 'straps') || P.age < m.wiek[0] || P.age > m.wiek[1] || (siad && m.trawa === false)) return; if (U[i] < low) { low = U[i]; l = []; } if (U[i] === low) l.push(i); });
    if (!l.length) return -1; const i = l[Math.floor(hash(P.seed, 61) * l.length)]; U[i]++; return i;
  }
  // Zestaw z szafy (`dobierz` w szafa.js). `obok` = osoby w szafie obok tej: stojące i siedzące według miejsca, a w parze idącej ta druga (`para`).
  stroj_(P, typ, wariant, x, z, para) {
    const obok = []; if (para && this.ubrani.has(para)) obok.push({ ...this.ubrani.get(para), d: 0 }); if (x !== undefined) for (const o of this.ubrani.values()) if (o.x !== undefined) { const d = Math.hypot(o.x - x, o.y - z); if (d <= OBOK) obok.push({ ...o, d }); }
    const w = dobierz(this.zest, this.uzyte, P, typ, wariant, obok); if (!w) return -1; this.uzyte[w[0]]++; this.nry.set(P, w[1]); this.ubrani.set(P, { z: this.zest[w[0]], nr: w[1], x, y: z }); return M + w[0];
  }
  barwy(a, i, P, nr) { const D = this.stroj.image.data, o = a.row * 32; if (i < M) { if (D[o + 23] || D[o + 4]) { D.fill(0, o, o + 32); this.stroj.needsUpdate = true; } return; } const z = this.zest[i - M], s = z.T.skora ?? this.info.modele[z.glowa].skin, c = this.sz.ciala[z.w ? 1 : 0].skora, w = wiersz(z, P, nr ?? this.nry.get(P) ?? Math.floor(hash(P.seed, 63) * 997), s.map((v, k) => v / c[k])); w[31] = z.glowa; D.set(w, o); this.stroj.needsUpdate = true; }
  cast(actors) { this.all = true; const para = new Map(); for (const a of actors) if (a.mate) para.set(a.mate, a.who); for (const a of actors) { const i = this.pick(a.who, a.clip, a.x, a.z, para.get(a) ?? null); if (i >= 0) this.wait.set(a.row, [i, a, a.who]); } }
  // Zmiana wyglądu wtedy, gdy nikt nie patrzy: poza kadrem, daleko albo gdy osoby nie ma na ulicy.
  // Najwyżej kilka osób na klatkę, bo na początku poza kadrem jest ich kilkaset.
  swap(a) { if (!this.on || this.zmian <= 0) return; const q = this.wait.get(a.row); if (!q || q[1] !== a) return; this.zmian--; this.wait.delete(a.row); this.by.set(q[2], q[0]); if (this.kto(a.who) === q[2]) this.pool.dress(a, a.who); }
  // Osoba odkłada albo bierze rzecz (telefon, kubek): nowy opis `P` prowadzi do pierwotnego, więc model zostaje ten sam także po oddaniu rzeczy.
  kto(P) { return this.wzor.get(P) ?? P; }
  dalej(stary, P) { this.wzor.set(P, this.kto(stary)); }
  // Osoby w stałych miejscach: `list` = { id miejsca: id modelu }. Pula idlers.js przebiera ludzi przy zmianie miejsca, dlatego model idzie za osobą (`by`), a nie za wierszem.
  place(idlers, list) { for (const s of idlers.spots) { const i = MODELE.findIndex((m) => m.id === list[s.id]); if (i < 0) continue; s.who ??= person(s.seed, s.opt); const a = idlers.people.find((p) => p.spot === s); this.by.set(s.who, i); if (a) this.pool.dress(a, s.who); } }
  worn(a, P) { if (P.skater && !this.by.has(this.kto(P))) this.by.set(this.kto(P), this.pick(P)); if (this.all && a.spot && !a.spot.rola && !a.spot.opt.fit && !a.spot.opt.style && !this.by.has(this.kto(P))) this.by.set(this.kto(P), this.pick(P, a.spot.clip, a.spot.x, a.spot.z)); const i = this.by.get(this.kto(P)) ?? -1; this.model[a.row] = i; this.barwy(a, i, this.kto(P)); if (i < 0) return P; if (i >= M && (a.style === 'plecak' || a.style === 'turysta')) { a.style = null; a.want = a.postoj = null; if (a.clip === 'straps' || a.clip === 'tourist') a.clip = P.woman ? 'walkW' : 'walkM'; } /* bez plecaka dłonie nie trzymają szelek */ const slots = new Set(KEEP.filter((s) => P.slots.has(s) && (s !== S.backpack || (P.woman && i < M)) && (s !== S.tote || i < M))); /* paski plecaka wchodzą w męskie marynarki, a plecaka i torby na ramię w ubrania z szafy */ this.bare[a.row] = slots.size ? 0 : 1; return { slots, look: P.look }; }
  begin() { this.zmian = 10; for (const m of this.meshes) m.n = 0; }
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
export async function wlacz(crowd, idlers, renderer, camera, target, all, world) { const N = new Postacie(crowd.pool); try { await N.load(renderer, camera, target, world); } catch (e) { crowd.pool.scene.remove(...N.meshes); throw e; } if (all) N.cast(crowd.walkers.flatMap((a) => (a.mate ? [a, a.mate] : [a]))); const porcje = new Porcje(renderer, 3); await porcje.krok(Infinity); crowd.pool.nowe = N; N.place(idlers, NA_PATELNI); if (all) for (const p of [...idlers.people]) if (p.spot?.who && !p.spot.rola) { await porcje.krok(); if (p.spot?.who && !p.spot.rola) crowd.pool.dress(p, p.spot.who); } for (const a of crowd.pool.actors ?? []) if (a.who?.skater) crowd.pool.dress(a, a.who); return N; }
