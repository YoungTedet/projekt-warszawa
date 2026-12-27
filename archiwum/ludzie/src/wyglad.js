// Wygląd skatera widzianego z bliska: jedna siatka na naszym szkielecie 16 kości (rig.js), głowa i dłonie Microsoft Rocketbox (MIT, docs/postacie-zrodla.md), ubrania i włosy własne.
// Pliki public/skaterzy wypieka robocza szwalnia: <id>.bin (siatka) i obrazy WebP. Bez DOM działa rozpakowanie i `Skater` bez obrazów, więc testy w Node mierzą tę samą siatkę.
import * as THREE from 'three';
import { boneTexture } from '../people/human.js';
import { solve, BONES, ROW } from '../people/rig.js';
import { worldUniforms } from '../world/shared.js';
import { Kabel, PUNKTY } from './kabel.js';

// Rodzaj powierzchni w aMeta.x: 0 głowa, 1 dłonie i przedramiona, 2 ubranie, 3 włosy, 4 kabel (aMeta.y numer punktu, aMeta.z kąt na obwodzie).
const VERT = `attribute vec4 aBone, aWeight, aMeta; attribute vec3 aHalf, aFist; attribute vec4 aCol; uniform sampler2D tBones; uniform float uTall; uniform vec2 uFist; uniform vec3 uKabel[${PUNKTY}], uPed, uWiatr; uniform float uDetal, uTime;
  varying vec3 vFa, vFb, vPoz; varying vec2 vMapa; varying vec3 vMeta; varying vec4 vKol; vec3 sN;
  vec4 bx(float x){ return texelFetch(tBones, ivec2(int(x + .5), 0), 0); }
  // Zgięcie stawu: oś dalszej kości w układzie bliższej (prosto = 0, 1, 0). Zwraca siłę fałd, położenie względem wewnętrznej strony zgięcia (−1…1) i wysokość nad stawem.
  vec3 zgiecie(float up, float lo, vec3 p, vec3 j, float w, float s){ up *= 3.; lo *= 3.; vec3 d = bx(lo).y * bx(up).xyz + bx(lo + 1.).y * bx(up + 1.).xyz + bx(lo + 2.).y * bx(up + 2.).xyz; float y = p.y - j.y;
    return vec3(smoothstep(.04, .75, 1. - d.y) * exp(-y * y / (w * w)), dot(normalize(p.xz - j.xz + vec2(1e-5)), d.xz * s / max(length(d.xz), 1e-4)), y); }
  vec3 skater(vec3 p, vec3 n){ vFa = vFb = vec3(0.); vPoz = p; bool szmata = uDetal > .5 && aMeta.x > 1.5 && aMeta.x < 2.5 && aMeta.y > .5 && aMeta.y < 3.5;
    if (szmata) { float L = p.z < 0. ? 0. : 1., q = p.z < 0. ? -1. : 1.;
      if (aMeta.y > 1.5 && aMeta.y < 2.5) { vFa = zgiecie(10. + L, 12. + L, p, vec3(0., .495, .088 * q), .105, -1.); vFb = zgiecie(0., 10. + L, p, vec3(0., .875, .088 * q), .075, -1.); }
      else if (aBone.x > 3.5) vFa = zgiecie(4. + L, 6. + L, p, vec3(0., 1.125, .172 * q), .095, -1.); else vFa = zgiecie(0., 2., p, vec3(0., 1.06, 0.), .085, 1.);
      p += aFist * .005 * (vFa.x * max(vFa.y, 0.) + vFb.x * max(vFb.y, 0.)); } // ściśnięty materiał wybrzusza się po wewnętrznej stronie
    vMapa = uv; vMeta = aMeta.xyz; vKol = vec4(aCol.rgb * 1.4, min(1., aCol.a * 1.4));
    if (aMeta.x > 3.5) { int i = int(aMeta.y + .5); vec3 c = uKabel[i], d = normalize(uKabel[min(i + 1, ${PUNKTY - 1})] - uKabel[max(i - 1, 0)] + vec3(1e-5)), s = normalize(cross(d, abs(d.x) < .8 ? vec3(1., 0., 0.) : vec3(0., 0., 1.))), t = cross(d, s); sN = s * cos(aMeta.z * 1.0472) + t * sin(aMeta.z * 1.0472); return (c + sN * aWeight.x * .012) * uTall; }
    if (aMeta.x > .5 && aMeta.x < 1.5) { float f = aBone.x == 8. || aBone.x == 6. ? uFist.x : uFist.y; p += f < .5 ? aHalf * f * 2. : mix(aHalf, aFist, f * 2. - 1.); }
    vec4 a = vec4(0.), b = vec4(0.), c = vec4(0.); for (int i = 0; i < 4; i++) { float w = aWeight[i], x = aBone[i] * 3.; if (w < .004) continue; a += w * bx(x); b += w * bx(x + 1.); c += w * bx(x + 2.); }
    vec4 q = vec4(p, 1.); sN = normalize(vec3(dot(a.xyz, n), dot(b.xyz, n), dot(c.xyz, n))); vec3 r = vec3(dot(a, q), dot(b, q), dot(c, q));
    if (aMeta.x > 2.5 && uDetal > .5) { vec3 g = normalize(p - vec3(0., 1.66, 0.)); sN = normalize(mix(sN, vec3(dot(a.xyz, g), dot(b.xyz, g), dot(c.xyz, g)), .62)); float w = smoothstep(.085, .165, length(p - vec3(0., 1.675, 0.))), v = length(uPed); r += uPed * w * (.75 + .5 * fract(p.x * 91. + p.z * 57.)) + .22 * v * w * w * vec3(sin(uTime * 13. + p.y * 60.), sin(uTime * 17. + p.x * 70.), sin(uTime * 15. + p.z * 65.)); } // loki zostają za głową i drżą w pędzie
    if (szmata && aHalf.x > .004) { vec3 o = vec3(dot(a.xyz, aFist), dot(b.xyz, aFist), dot(c.xyz, aFist)), w = uWiatr; float v = length(w), k = dot(w, o); if (k < 0.) w -= o * k; // pęd odchyla poły i nogawki tylko na zewnątrz, nigdy w ciało
      r += aHalf.x * (w + o * v * (.38 + .30 * sin(uTime * 15. - p.y * 34. + p.z * 21.) + .16 * sin(uTime * 23. + p.y * 51.))); }
    return r * uTall; }`;
const HEAD = `varying vec2 vMapa; varying vec3 vMeta; varying vec4 vKol; uniform sampler2D tGlowa, tCialo, tUbior, tWlosy, tGlowaN, tUbiorN; uniform float uLamps; uniform vec3 uSkora; uniform highp sampler2DArray tTkaniny; uniform float uTkanina, uDetal; float cloth; vec3 pasmo; varying vec3 vFa, vFb, vPoz; float wys;
  // Fałda: szerokie grzbiety i wąskie doliny, gęste po wewnętrznej stronie zgięcia, rozchodzące się ku bokom. Zwraca 0 (dolina) … 1.
  float falda(vec3 f, float s){ float u = f.z / mix(.034, .0135, clamp(f.y * .5 + .5, 0., 1.)) + .55 * sin(vPoz.x * 38. + s) + .45 * sin(vPoz.z * 47. + vPoz.y * 21. + s * 2.), c = .5 - .5 * cos(u * 3.1416); return 1. - c * c * c; }
#if NUM_DIR_LIGHTS > 0 && defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1 && defined( SHADOWMAP_TYPE_PCF )
  #define KW_CIEN(l) (kwSunDir.w < .5 ? kwSun(l) : 0.)
#else
  #define KW_CIEN(l) 1.
#endif
`;
// Barwy; w kanale A mapy ubrania siedzi zacienienie fałd, w aCol odcień wierzchołka i jego odsłonięcie.
const COLOR = `{ float k = vMeta.x; vec4 t; vec2 dx = dFdx(vMapa), dy = dFdy(vMapa); cloth = 0.; wys = 0.; vec3 c; float bl = uDetal * (1. - smoothstep(6., 11., length(vViewPosition)));
    if (k < .5) { t = textureGrad(tGlowa, vMapa, dx, dy); c = t.rgb * uSkora; } else if (k < 1.5) { t = textureGrad(tCialo, vMapa, dx, dy); c = t.rgb * uSkora; } else if (k < 2.5) { t = textureGrad(tUbior, vMapa, dx, dy); c = t.rgb; cloth = 1.; if (vMeta.y > .5) c *= mix(1., texture(tTkaniny, vec3(vMapa * uTkanina, floor(vMeta.y - .5))).b * 2., .85); }
    else if (k < 3.5) { t = textureGrad(tWlosy, vMapa, dx, dy); float lod = max(0., log2(max(length(dx), length(dy)) * 512.)); diffuseColor.a = min(1., t.a * (1. + .4 * lod)); if (uDetal > .5) { // karta widziana z kanta znika, a brzeg fryzury jest rzadszy: zostają pojedyncze włosy
        vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition), fn = cross(q0, q1); float kant = abs(dot(fn, normalize(vViewPosition))) / max(length(fn), 1e-12); pasmo = q1 * dx.x - q0 * dy.x; pasmo /= max(length(pasmo), 1e-9);
        float tor = vMapa.x * 12., bok = 1. - abs(fract(tor) * 2. - 1.), wl = floor(vMapa.x * 300.), hh = fract(sin(wl * 12.99) * 43758.5), zw = 1. - smoothstep(.0012, .0045, length(dx)); // tor: jedna karta w atlasie, bok: 0 na jej brzegu, wl: numer włosa
        float gest = smoothstep(.0, .55, bok) * (1. - .75 * smoothstep(.55, 1., vMapa.y)); diffuseColor.a *= smoothstep(.04, .30, kant) * mix(mix(.35, 1., gest), smoothstep(hh * .8 - .05, hh * .8 + .12, gest), zw); // brzegi i końce rzedną do pojedynczych włosów
        c = t.rgb * mix(1., mix(.62, 1.30, fract(hh * 7.13)), zw * .9 + .1) * mix(vec3(1.), vec3(1.12, 1.04, .94), smoothstep(.55, 1., vMapa.y) * smoothstep(.25, .6, vKol.a));
      } else c = t.rgb;
      if (diffuseColor.a < (uDetal > .5 ? .12 : .25)) discard; } else c = vec3(.80, .79, .76);
    if (bl > .01) { // wys: wysokość drobnej rzeźby w metrach, z niej BUMP liczy normalną
      if (k < 1.5) wys = dot(t.rgb, vec3(.3, .6, .1)) * (k < .5 ? .0007 : .0016) * bl; // pory i zmarszczki skóry z jej barwy
      else if (k < 2.5 && vMeta.y > 3.5) { float g = smoothstep(.085, .110, vPoz.x) * (1. - smoothstep(.150, .172, vPoz.x)) * smoothstep(.030, .048, vPoz.y), u = vPoz.x * 420. + 1.4 * sin(vPoz.z * 90.) + .8 * sin(vPoz.z * 41. + 2.), q = .5 - .5 * cos(u); q *= q; wys = -.0011 * g * q * bl; c *= 1. - .30 * g * q * bl; c = mix(c, vec3(.20, .17, .14) * (.6 + .8 * dot(c, vec3(.33))), .35 * bl * (1. - smoothstep(.004, .026, vPoz.y + .004 * sin(vPoz.x * 130. + vPoz.z * 70.)))); } // but: zagniecenia nad palcami i kurz przy podeszwie
      else if (k < 2.5 && vMeta.y > .5) { float a1 = vFa.x * mix(.25, 1., smoothstep(-.4, .7, vFa.y)), a2 = vFb.x * mix(.12, 1., smoothstep(-.2, .7, vFb.y)), f1 = a1 > .01 ? falda(vFa, 1.) : 1., f2 = a2 > .01 ? falda(vFb, 4.) : 1.; wys = (a1 * f1 + a2 * f2) * .0036 * bl; c *= 1. - bl * min(.5, .42 * (a1 * (1. - f1) + a2 * (1. - f2))); } }
    diffuseColor.rgb = c * vKol.rgb * mix(.35, 1., vKol.a); }`;
const BUMP = `#include <normal_fragment_maps>
  if (vMeta.x > 1.5 && vMeta.x < 2.5) { vec3 fn = normalize(cross(dFdx(-vViewPosition), dFdy(-vViewPosition))); normal = normalize(mix(fn, normal, smoothstep(-.2, .6, dot(fn, normal)))); } /* mocno zgięty materiał: normalna nie odbiega od powierzchni */
  if (vMeta.x < 2.5 && (vMeta.x < .5 || vMeta.x > 1.5)) { vec2 px = fwidth(vMapa); float near = 1. - smoothstep(.002, .010, max(px.x, px.y)); vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vMapa), s1 = dFdy(vMapa); vec3 q1p = cross(q1, normal), q0p = cross(normal, q0), T = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y; float det = max(dot(T, T), dot(B, B)), sc = det == 0. ? 0. : inversesqrt(det);
    vec2 r = ((vMeta.x < .5 ? texture(tGlowaN, vMapa).xy : texture(tUbiorN, vMapa).xy) * 2. - 1.) * near; if (vMeta.x > 1.5 && vMeta.y > .5) r += (texture(tTkaniny, vec3(vMapa * uTkanina, floor(vMeta.y - .5))).xy * 2. - 1.) * 2.6; r.y = -r.y; normal = normalize(T * sc * r.x + B * sc * r.y + normal * sqrt(max(.05, 1. - dot(r, r)))); }
  { vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition), r1 = cross(q1, normal), r2 = cross(normal, q0); float hx = dFdx(wys), hy = dFdy(wys), det = dot(q0, r1) * (gl_FrontFacing ? 1. : -1.); vec3 g = sign(det) * (hx * r1 + hy * r2); if (uDetal > .5 && vMeta.x < 2.5) { float l = length(g), m = abs(det) * .9; if (l > m) g *= m / max(l, 1e-12); normal = normalize(abs(det) * normal - g + normal * 1e-12); } }`;
const LIGHT = `#include <lights_fragment_end>
  { vec3 V = normalize(vViewPosition);
  #if NUM_DIR_LIGHTS > 0
    vec3 Ld = directionalLights[0].direction, H = normalize(Ld + V); float nl = dot(normal, Ld), lit = min(1., reflectedLight.directDiffuse.g / max(.02, diffuseColor.g));
    if (vMeta.x < 1.5) reflectedLight.directDiffuse += directionalLights[0].color * (diffuseColor.rgb * vec3(.020, .0085, .0055) * smoothstep(-.35, .05, nl) * smoothstep(.45, .05, nl) * (.35 + .65 * lit) + lit * mix(.012, .0045 + .009 * smoothstep(.25, .75, dot(diffuseColor.rgb, vec3(.33)) + .2 * sin(vPoz.y * 95.) * sin(vPoz.z * 80.)), uDetal) * pow(max(dot(normal, H), 0.), mix(18., 11., uDetal))); // z bliska połysk szerszy, słabszy i nierówny
    if (vMeta.x < 1.5 && uDetal > .5) { // cienkie miejsca: uszy i palce przepuszczają światło
      float cienko = vMeta.x < .5 ? smoothstep(.069, .080, abs(vPoz.z)) * (1. - smoothstep(.012, .030, abs(vPoz.y - 1.625) - .022)) * smoothstep(-.06, -.04, vPoz.x) * (1. - smoothstep(.016, .030, vPoz.x)) : .55 * (1. - smoothstep(.755, .825, vPoz.y)), tyl = cienko * (1. - smoothstep(-.55, .10, nl)) * (.35 + .65 * max(dot(-V, Ld), 0.));
      if (tyl > .01 && !kwU) reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * vec3(.20, .055, .028) * tyl * KW_CIEN(Ld); }
    if (vMeta.x > 2.5 && vMeta.x < 3.5 && uDetal < .5) reflectedLight.directDiffuse += directionalLights[0].color * lit * (diffuseColor.rgb * .9 + .012) * pow(max(dot(normal, H), 0.), 22.) * .5; // połysk loków
    if (vMeta.x > 2.5 && vMeta.x < 3.5 && uDetal > .5) { // połysk w poprzek pasma (Kajiya i Kay): wąski biały przy nasadzie, szerszy w barwie włosa; pod słońce włosy przepuszczają światło
      vec3 t1 = normalize(pasmo + normal * .12), t2 = normalize(pasmo - normal * .18); float s1 = sqrt(max(0., 1. - dot(t1, H) * dot(t1, H))), s2 = sqrt(max(0., 1. - dot(t2, H) * dot(t2, H))), odsl = smoothstep(.12, .7, vKol.a), pod = pow(max(dot(-V, Ld), 0.), 3.) * odsl, przez = 1.;
      reflectedLight.directDiffuse += directionalLights[0].color * lit * smoothstep(-.1, .5, nl) * odsl * (vec3(.030, .027, .024) * pow(s1, 90.) + diffuseColor.rgb * .34 * pow(s2, 14.));
      if (pod > .01) przez = KW_CIEN(kwSunDir.xyz);
      if (kwU) przez = 0.; reflectedLight.directDiffuse += directionalLights[0].color * mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.33))), .5) * vec3(.95, 1., 1.) * pod * przez * .24; }
  #endif
    if (vMeta.x > 2.5 && vMeta.x < 3.5 || vMeta.y < .5 && cloth > .5) reflectedLight.indirectDiffuse *= 1.7; // włosy w cieniu zostają brązowe
    if (cloth > .5) { float l = dot(reflectedLight.indirectDiffuse, vec3(.3, .6, .1)); reflectedLight.indirectDiffuse = mix(l * diffuseColor.rgb / max(.02, dot(diffuseColor.rgb, vec3(.3, .6, .1))), reflectedLight.indirectDiffuse, .2) * 1.06; } // odbicie od jasnego podłoża: cień pod pachą nie jest niebieski
    if (cloth > .5) reflectedLight.indirectDiffuse *= .94 + .5 * pow(1. - max(dot(normal, V), 0.), 3.); }`;

function material(U) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaToCoverage: true }), d = new THREE.MeshDepthMaterial({ depthPacking: THREE.BasicDepthPacking, side: THREE.DoubleSide }); m.customProgramCacheKey = () => 'skater'; d.customProgramCacheKey = () => 'skater-cien';
  const vert = (sh, shade) => { Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${VERT}`); sh.vertexShader = shade ? sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = skater(position, vec3(0., 1., 0.));') : sh.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 pP = skater(position, normal); vec3 objectNormal = sN;').replace('#include <begin_vertex>', 'vec3 transformed = pP;'); };
  m.onBeforeCompile = (sh) => { vert(sh, false); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <color_fragment>', COLOR).replace('#include <normal_fragment_maps>', BUMP).replace('#include <lights_fragment_end>', LIGHT); };
  d.onBeforeCompile = (sh) => { vert(sh, true); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vMapa; varying vec3 vMeta; varying vec4 vKol; uniform sampler2D tWlosy;').replace('#include <map_fragment>', 'if (vMeta.x > 2.5 && vMeta.x < 3.5 && texture(tWlosy, vMapa).a < .5) discard;'); };
  return { m, d };
}

// Plik siatki: długość nagłówka (uint32), JSON, bufory.
export function unpack(buf) {
  const n = new DataView(buf).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), at = 4 + n, g = new THREE.BufferGeometry(), A = { f: Float32Array, i16: Int16Array, i8: Int8Array, u8: Uint8Array, u16: Uint16Array };
  for (const [name, [type, offset, size, norm]] of Object.entries(info.at)) g.setAttribute(name, new THREE.BufferAttribute(new A[type](buf, at + offset, info.v * size), size, !!norm));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, at + info.idx, info.i), 1)); g.setDrawRange(0, info.blisko ?? info.i); return { info, g }; // za trójkątami z bliska leży prostsza wersja na daleko
}

// To samo, co Solo z human.js: `mesh`, `data`, `tex`, `pose(P)`. Do tego `touchPoints` dla gleby i `update(dt)` dla kabla.
export class Skater {
  constructor({ info, g }, maps = {}) {
    this.info = info; this.maps = maps; this.data = new Float32Array(ROW * 4); this.tex = boneTexture(this.data, 1); this.touchPoints = info.points; this.coat = info.coat ?? [0.03, 0.07]; /* o ile kurtka odstaje z przodu i na bokach: rider.js odsuwa o tyle ręce */ this.kabel = info.kabel ? new Kabel(info.kabel) : null;
    const U = this.uniforms = { tBones: { value: this.tex }, uTall: { value: info.tall ?? 1 }, uFist: { value: new THREE.Vector2() }, uPed: { value: new THREE.Vector3() }, uWiatr: { value: new THREE.Vector3() }, uDetal: { value: 0 }, uTime: worldUniforms.uTime, uKabel: { value: this.kabel?.points ?? Array.from({ length: PUNKTY }, () => new THREE.Vector3()) }, uSkora: { value: new THREE.Color(...(info.skora ?? [1, 1, 1])) }, uLamps: worldUniforms.uLamps, tTkaniny: { value: maps.tTkaniny ?? null }, uTkanina: { value: info.tkanina ?? 9 } };
    for (const k of ['tGlowa', 'tCialo', 'tUbior', 'tWlosy', 'tGlowaN', 'tUbiorN']) U[k] = { value: maps[k] ?? null };
    const { m, d } = material(U); this.mesh = new THREE.Mesh(g, m); this.mesh.customDepthMaterial = d; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.name = `skater ${info.id}`;
    this.mesh.onBeforeRender = (r, s, cam) => { const e = cam.matrixWorld.elements, w = this.mesh.matrixWorld.elements, d = Math.hypot(e[12] - w[12], e[13] - w[13] - 1, e[14] - w[14]), far = d > (this.far ? 11 : 12); this.uniforms.uDetal.value = worldUniforms.uTex.value > 1.5 && d < 12 ? 1 : 0; /* dokładny wygląd tylko z bliska i przy najwyższych teksturach */ if (!info.blisko) return; if (far !== this.far) this.far = far; if (far) g.setDrawRange(info.blisko, info.i - info.blisko); else g.setDrawRange(0, info.blisko); };
    // Zgodność z Solo: iFx.array[0] niesie zaciśnięcie dłoni (+4 obie, +8 prawa).
    const fig = this; this.grip = [0, 0]; this.mesh.iFx = { array: new Float32Array(4), set needsUpdate(v) { const k = Math.floor(this.array[0] / 4); fig.grip = k & 1 ? [1, 1] : k & 2 ? [0, 1] : [0, 0]; } };
  }
  pose(P) { const j = solve(P, this.data); this.write(); return j; }
  write() { const h = this.tex.image.data; for (let i = 0; i < h.length; i++) h[i] = THREE.DataUtils.toHalfFloat(this.data[i]); this.tex.needsUpdate = true; } // same kości z `data` do shadera
  update(dt) { const f = this.uniforms.uFist.value, k = 1 - Math.exp(-Math.max(0, dt) * 14); for (const [n, i] of [['x', 0], ['y', 1]]) f[n] += (Math.max(0.3, this.grip[i]) - f[n]) * k; // luźna dłoń ma lekko zgięte palce
    this.ped(dt); this.kabel?.update(dt, this.data); }
  // Włosy i kurtka na sprężynach: `uPed` to wychylenie loków, `uWiatr` pół i nogawek, w metrach i w układzie siatki, z ruchu głowy i klatki w świecie.
  ped(dt) { if (!(dt > 0)) return; const L = this.liny ??= [36, 24].map(() => ({ on: false, ...Object.fromEntries(['p', 'was', 'd', 'v', 'x', 's'].map((k) => [k, new THREE.Vector3()])) })); this.lina(L[0], 36, 1.68, dt, 0.0028, 330, 11, 0.024, this.uniforms.uPed.value); this.lina(L[1], 24, 1.2, dt, 0.0046, 190, 9, 0.034, this.uniforms.uWiatr.value); }
  lina(S, o, y, dt, na, moc, opor, max, out) {
    const D = this.data; if (!Number.isFinite(D[o + 3])) return; S.p.set(D[o + 1] * y + D[o + 3], D[o + 5] * y + D[o + 7], D[o + 9] * y + D[o + 11]).applyMatrix4(this.mesh.matrixWorld);
    if (!S.on || S.p.distanceToSquared(S.was) > 4) { S.was.copy(S.p); S.x.set(0, 0, 0); S.s.set(0, 0, 0); S.v.set(0, 0, 0); S.on = true; } // przeskok w inne miejsce nie szarpie
    S.d.copy(S.p).sub(S.was).divideScalar(dt); S.was.copy(S.p); S.v.lerp(S.d, 1 - Math.exp(-dt * 20)); const h = Math.min(dt, 0.05), n = Math.ceil(h / 0.012), q = h / n; for (let i = 0; i < n; i++) for (const k of ['x', 'y', 'z']) { S.s[k] += ((-S.v[k] * na - S.x[k]) * moc - S.s[k] * opor) * q; S.x[k] += S.s[k] * q; }
    const l = S.x.length(); if (l > max) S.x.multiplyScalar(max / l); const e = this.mesh.matrixWorld.elements, { x, y: g, z } = S.x; out.set(e[0] * x + e[1] * g + e[2] * z, e[4] * x + e[5] * g + e[6] * z, e[8] * x + e[9] * g + e[10] * z);
  }
  // Druga siatka z tych samych buforów i obrazów (ciało gracza widziane z oczu); bez kabla.
  blizniak() { const f = new Skater({ info: { ...this.info, kabel: null }, g: this.mesh.geometry }, this.maps); return f; }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.customDepthMaterial.dispose(); this.tex.dispose(); for (const k in this.uniforms) if (k[0] === 't' && k !== 'tBones' && k !== 'tTkaniny') this.uniforms[k].value?.dispose(); }
}

// Splot tkanin ze zdjęć (Poly Haven, CC0): cztery powtarzane faktury jedna pod drugą: płótno, dżins, dzianina, zamsz; RG normalna, B jasność. Wspólne dla wszystkich strojów.
let tkaniny = null;
const splot = (url) => tkaniny ??= new THREE.ImageLoader().loadAsync(url).then((im) => {
  const n = im.width, k = Math.round(im.height / n), c = document.createElement('canvas'); c.width = n; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
  const t = new THREE.DataArrayTexture(new Uint8Array(x.getImageData(0, 0, n, im.height).data.buffer), n, n, k); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
});

export async function wyglad(id, base = `${import.meta.env?.BASE_URL ?? '/'}skaterzy/`) {
  const res = await fetch(`${base}${id}.bin`); if (!res.ok) throw new Error(`Skater ${id}: ${res.status}`); const data = unpack(await res.arrayBuffer()), L = new THREE.TextureLoader(), maps = {};
  await Promise.all(Object.entries(data.info.maps).map(async ([k, file]) => { const t = maps[k] = await L.loadAsync(base + file); t.flipY = false; t.anisotropy = 8; t.colorSpace = k.endsWith('N') ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.needsUpdate = true; }));
  maps.tTkaniny = await splot(`${base}tkaniny.webp`); return new Skater(data, maps);
}
