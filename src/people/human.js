import * as THREE from 'three';
import { bakeClips } from './clips.js';
import { buildBody, SLOT, MAT, CHIN } from './body.js';
import { ROW, solve, J, BONE } from './rig.js';
import { NOISE } from '../world/noise.js';
import { worldUniforms } from '../world/shared.js';

// Materiał postaci: kości z tekstury klatek, wygląd osoby z tekstury `tLook`, twarz i wzory tkanin liczone w shaderze.
export const LOOK_W = 13, MAX_PEOPLE = 1024;
const baked = bakeClips();
export const CLIPS = baked.CLIPS;
export const rowOf = (clip, f) => { const c = CLIPS[clip]; return c.row + 0.5 + (f - Math.floor(f)) * c.n; };

export function boneTexture(data, height) {
  const h = new Uint16Array(data.length); for (let i = 0; i < data.length; i++) h[i] = THREE.DataUtils.toHalfFloat(data[i]);
  const t = new THREE.DataTexture(h, ROW, height, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
export function lookTexture(rows = MAX_PEOPLE) { const t = new THREE.DataTexture(new Float32Array(LOOK_W * 4 * rows), LOOK_W, rows, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; }
let clipTex; export const clipTexture = () => (clipTex ??= boneTexture(baked.data, baked.height));

const F = (v) => v.toFixed(4);
const VERT = (far) => `attribute vec4 aSkin; attribute vec3 aMat, aUv; varying vec3 vHair, vSkin; attribute vec4 iA, iB; attribute float iId; attribute vec2 iFx; attribute vec3 iTurn; varying float vIn; uniform sampler2D tBones, tLook; uniform float uRows;
  varying vec4 vCol, vSec; varying vec4 vBind; varying vec4 vMisc; varying vec4 vPlus; vec3 sN;
  vec4 look(int k){ return texelFetch(tLook, ivec2(k, int(iId + 0.5)), 0); }
  void addBone(float b, float row, float w, inout vec4 r0, inout vec4 r1, inout vec4 r2){ if (w < 0.004) return; float y = row / uRows, x = b * 3. + 0.5; r0 += w * textureLod(tBones, vec2(x / ${ROW}., y), 0.); r1 += w * textureLod(tBones, vec2((x + 1.) / ${ROW}., y), 0.); r2 += w * textureLod(tBones, vec2((x + 2.) / ${ROW}., y), 0.); }
  vec3 human(vec3 p, vec3 n, float shade){
    vIn = mod(iFx.x, 4.); if (shade > 0.5 && vIn > 0.5) { sN = n; return vec3(0.); } // kto siedzi w pojeździe, nie rzuca własnego cienia
    vec4 m = look(8); float slot = aSkin.w, bits0 = ${far ? 'm.z' : 'm.x'}, bits = slot < 15.5 ? ${far ? 'm.z' : 'm.x'} : slot < 31.5 ? ${far ? 'm.w' : 'm.y'} : look(10).${far ? 'y' : 'x'}; if (((uint(bits + 0.5) >> uint(mod(slot + 0.5, 16.))) & 1u) == 0u) { sN = n; return vec3(0.); }
    if (aMat.x > 14.5 && (uint(look(10).z + 0.5) & 6u) != 0u) { sN = n; return vec3(0.); } // sandały i buty bez sznurówek
    float girth = look(4).a - 1., hs = look(5).a; vec4 sec = look(6), cut = look(11), fig = look(12); uint flag = uint(look(10).z + 0.5);
    bool men = (slot > 10.5 && slot < 11.5) || slot > 39.5; if ((men || (slot > 11.5 && slot < 12.5)) && p.y > ${F(CHIN + 0.08)}) { float up = smoothstep(${F(CHIN + 0.165)}, ${F(CHIN + 0.21)}, p.y) * smoothstep(-0.05, 0.07, p.x); if (men) { p.y += (cut.w - 0.35) * 0.024 * up; p.x += (cut.w - 0.5) * 0.014 * up; p.z += (fract(cut.w * 7.) - 0.5) * 0.022 * up; } else { vec3 k = vec3(0.004, ${F(CHIN + 0.115)}, 0.); p = k + (p - k) * (1. + (cut.w - 0.45) * 0.32 * smoothstep(${F(CHIN + 0.08)}, ${F(CHIN + 0.13)}, p.y)); } } // objętość fryzury
    if (slot > 12.5 && slot < 15.5 && ((uint(m.${far ? 'w' : 'y'} + 0.5) & 6u) != 0u || (uint(look(10).${far ? 'y' : 'x'} + 0.5) & 1u) != 0u)) p.y = min(p.y, ${F(CHIN + 0.153)}); // długie włosy wychodzą spod ronda, nie przez kapelusz
    if (slot > 29.5 && slot < 30.5 && (uint(m.${far ? 'z' : 'x'} + 0.5) & 24576u) != 0u) { float in_ = 0.12 * smoothstep(0.066, 0.04, p.x) * smoothstep(${F(CHIN + 0.198)}, ${F(CHIN + 0.172)}, p.y); p.xz *= 1. - in_; } // pod rozpuszczonymi włosami dolna warstwa chowa się przy skórze
    if (slot > 12.5 && slot < 15.5 && fract(sec.a * 97.) > 0.45) { float amp = 0.013 * (fract(sec.a * 97.) - 0.35) * smoothstep(${F(CHIN + 0.15)}, ${F(CHIN - 0.03)}, p.y), t = atan(p.z, p.x + 0.02), f = p.y * 95. + 1.7 * sin(t * 5.) + sec.a * 9.; p.x += amp * 1.5 * cos(t) * sin(f); p.z += amp * 1.5 * sin(t) * sin(f) + amp * 0.7 * cos(f); } // włosy falowane
    if (aSkin.x > 2.5 && aSkin.x < 3.5) { vec3 c = vec3(0., ${F(CHIN - 0.02)}, 0.); p = c + (p - c) * hs; float low = 1. - smoothstep(${F(CHIN)}, ${F(CHIN + 0.09)}, p.y); p.z *= 1. + (sec.a - 0.5) * 0.12 * (1. - 0.4 * low) + (fract(sec.a * 7.) - 0.5) * 0.18 * low + 0.05 * look(7).a * low; if (p.x > 0.1) p.x += (p.x - 0.1) * (fract(sec.a * 13.) - 0.45) * 0.8; p.x += (fract(sec.a * 19.) - 0.5) * 0.013 * low * smoothstep(0.03, 0.07, p.x); float hh = p.y - ${F(CHIN)}; if (slot < 0.5 && p.x > 0.02) { float nz = exp(-pow((hh - 0.082) / 0.016, 2.)) * smoothstep(0.024, 0.012, abs(p.z)) * smoothstep(0.075, 0.088, p.x), v1 = fract(sec.a * 53.) - 0.5, v2 = fract(sec.a * 67.) - 0.5, v3 = fract(sec.a * 79.) - 0.5;
        p.z *= 1. + 0.42 * v1 * nz + 0.08 * v2 * exp(-pow((hh - 0.12) / 0.022, 2.)) + 0.16 * v3 * exp(-pow((hh - 0.05) / 0.016, 2.)) * smoothstep(0.045, 0.025, abs(p.z)); p.x += 0.0035 * v2 * exp(-pow((hh - 0.104) / 0.009, 2.)) * smoothstep(0.012, 0.004, abs(p.z)) - 0.004 * v3 * exp(-pow((hh - 0.055) / 0.012, 2.)) * smoothstep(0.03, 0.01, abs(p.z)); p.y -= 0.007 * v1 * nz - 0.010 * v3 * (1. - smoothstep(0., 0.045, hh)); } // szerokość i garb nosa, rozstaw oczu, usta, długość brody
      p.z *= 1. + clamp(girth, -0.1, 0.25) * 0.75 * exp(-pow((hh - 0.045) / 0.04, 2.)); p.y += (p.y - ${F(CHIN + 0.11)}) * (fract(sec.a * 29.) - 0.5) * 0.09 - 0.034; }
    if (slot < 0.5 && aSkin.x > 0.5 && aSkin.x < 2.5 && abs(aMat.y) < 0.12 && (uint(bits0 + 0.5) & 16u) != 0u) p.xz *= 1. - 0.035 * smoothstep(1.41, 1.36, p.y); // skóra pod koszulką na ramiączkach nie przebija jej brzegu
    else if (slot < 0.5 && aSkin.x > 0.5 && aSkin.x < 2.5 && abs(aMat.y) < 0.12) p.xz *= 1. - (0.10 + max(-girth, 0.)) * smoothstep(1.462, 1.438, p.y); // kark chowa się pod kołnierzykiem koszulki
    if (slot > 8.5 && slot < 9.5 && (uint(bits0 + 0.5) & 6u) != 0u) { float up = 0.42 * smoothstep(1.21, 1.28, p.y); p.x *= 1. - up; p.z -= (p.z - aMat.y) * up; p.y -= 0.055 * smoothstep(1.32, 1.42, p.y); } // ramię pod rękawem koszulki
    if ((flag & 1u) != 0u && slot > 1.5 && slot < 2.5 && abs(aMat.y) > 0.12 && p.y < 1.125) { float k = clamp((p.y - 0.88) / 0.245, 0., 1.), e = 0.010 * sin(k * 3.1416); p.y = 1.092 + 0.033 * k; vec2 q = vec2(p.x, p.z - aMat.y), g = q / max(length(q), 1e-3); q = g * (0.047 + e); p.x = q.x; p.z = aMat.y + q.y; } // podwinięty rękaw koszuli
    if (slot > 4.5 && slot < 5.5 && p.y < 0.86 && abs(aMat.y) > 0.05) { float k = cut.x * smoothstep(0.86, 0.56, p.y); p.x *= 1. + k; p.z += (p.z - aMat.y) * k; p.y -= 0.03 * max(cut.x, 0.) * smoothstep(0.3, 0.05, p.y); } // krój nogawki: wąska, prosta, szeroka
    if (slot > 9.5 && slot < 10.5 && (uint(bits0 + 0.5) & 384u) != 0u) p.y = min(p.y, 0.70); // uda nie wychodzą przez spódnicę
    if (slot > 6.5 && slot < 8.5 && p.y < 0.86) { float k = cut.y; p.y = 0.86 - (0.86 - p.y) * k; float w = 1. + (k - 1.) * 0.22 * smoothstep(0.86, 0.6, p.y); p.x *= w; p.z *= w; } // długość spódnicy
    if (aMat.x > 3.5 && aMat.x < 4.5 && (flag & 2u) != 0u) { float k = smoothstep(-0.02, 0.1, p.x); p.y = p.y < 0.014 ? p.y : 0.014 + (p.y - 0.014) * mix(0.95, 0.52, k); p.z -= (p.z - aMat.y) * 0.08 * step(0.014, p.y); } // sandał: stopa bez cholewki
    bool tuck = (flag & 8u) != 0u; if ((tuck || (slot > 3.5 && (uint(bits0 + 0.5) & 256u) != 0u)) && slot > 0.5 && slot < 4.5 && (slot < 2.5 || slot > 3.5) && abs(aMat.y) < 0.12) { float in_ = 0.26 * smoothstep(1.072, 1.035, p.y) - 0.035 * exp(-pow((p.y - 1.085) / 0.022, 2.)); p.xz *= 1. - in_; p.y = max(p.y, 0.975); } // góra wpuszczona w spodnie albo spódnicę; w sukience schodzi pod dół w talii
    if (!tuck && slot > 4.5 && slot < 6.5) { float in_ = 0.13 * smoothstep(0.835, 0.9, p.y); p.x *= 1. - in_; p.z -= (p.z - aMat.y) * in_; } // spodnie chowają się pod górą ubrania
    if (slot > 0.5 && slot < 1.5) { // koszulka: długość rękawa i dołu, luz
      if (abs(aMat.y) > 0.12) { float k = smoothstep(1.35, 1.28, p.y); p.y = 1.33 - (1.33 - p.y) * (p.y < 1.33 ? 1. + fig.z : 1.); p.x *= 1. + 0.22 * max(fig.z, 0.) * k; p.z += (p.z - aMat.y) * 0.22 * max(fig.z, 0.) * k; }
      else { p.xz *= 1. + 0.10 * max(fig.z, 0.) * smoothstep(1.40, 1.25, p.y); if (!tuck && p.y < 1.) p.y = 1. - (1. - p.y) * (1. + fig.w); } }
    if (slot > 17.5 && slot < 18.5) { float r = length(p.xz), k = fract(sec.a * 89.) < 0.45 ? 0.45 : 0.; if (r > 0.105) { float e = (r - 0.105) * k; p.xz *= (r - e) / r; p.y -= 1.15 * e; } } // rondo szerokie albo krótkie, opuszczone
    if (aSkin.x < 2.5 || abs(aMat.y) > 0.12) { float sh = fig.x * smoothstep(1.12, 1.32, p.y) * (abs(aMat.y) > 0.12 ? 1. : 1. - smoothstep(1.40, 1.46, p.y)); if (abs(aMat.y) > 0.12) p.z += sign(aMat.y) * 0.172 * fig.x; else p.z *= 1. + sh; }
    if ((aSkin.x < 1.5 || (aSkin.x > 9.5 && aSkin.x < 11.5)) && abs(aMat.y) < 0.12) { float hp = fig.y * exp(-pow((p.y - 0.89) / 0.11, 2.)); p.z *= 1. + hp; if (p.x < 0.) p.x *= 1. + 1.2 * hp; } // barki i biodra
    if (aMat.z > 0.85 && p.x > 0.) p.x += cut.z * 0.075 * exp(-pow((p.y - 1.04) / 0.10, 2.)) * smoothstep(0., 0.08, p.x) * (1. - 0.4 * smoothstep(0.08, 0.17, abs(p.z))); // brzuch
    p.x += p.x * girth * aMat.z * (1. + 0.9 * step(0., p.x) * step(0., girth) * smoothstep(0.85, 1.0, p.y) * (1. - smoothstep(1.15, 1.3, p.y))); p.z += (p.z - aMat.y) * girth * aMat.z + sign(aMat.y) * step(0.12, abs(aMat.y)) * girth * 0.13;
    ${far ? '' : `if (slot < 0.5 && aSkin.y > 7.5 && aSkin.y < 9.5 && p.y < 0.785 && p.x < 0.041 && (iFx.x < 3.5 || (iFx.x > 7.5 && aSkin.y < 8.5)) && !(aSkin.y > 8.5 && (uint(m.y + 0.5) & 256u) != 0u)) { // rozluźniona dłoń: palce lekko zgięte, mały najmocniej
      float s = sign(aMat.y), kk = (aSkin.y > 8.5 && ((uint(m.y + 0.5) & 1536u) != 0u || (uint(look(10).x + 0.5) & 1024u) != 0u) ? 17. : 7.5 + 5. * fract(sec.a * 41.)) * (1. - p.x * 7.), f = kk * (0.785 - p.y), d = (p.z - aMat.y) * s, a = -n.y, b = n.z * s; p.y = 0.785 - sin(f) / kk - d * sin(f); p.z = aMat.y + s * (d * cos(f) - (1. - cos(f)) / kk); n.y = -a * cos(f) - b * sin(f); n.z = s * (b * cos(f) - a * sin(f)); }
    if (iFx.x > 3.5 && aSkin.y > 7.5 && aSkin.y < 9.5 && p.y < 0.792 && p.x < 0.041 && (iFx.x < 7.5 || aSkin.y > 8.5)) { // palce zaciśnięte na drążku
      float s = sign(aMat.y), d = (p.z - aMat.y) * s, w = min((0.792 - p.y) / 0.027, 3.5), e = 0.027 + max(d, -0.02); vec2 u = vec2(-n.y, n.z * s); p.z = aMat.y + s * (e * cos(w) - 0.027); p.y = 0.792 - e * sin(w); n.y = -(u.x * cos(w) + u.y * sin(w)); n.z = s * (u.y * cos(w) - u.x * sin(w)); }`}
    if (iTurn.x != 0. || iTurn.y != 0.) { float w = (aSkin.x > 2.5 && aSkin.x < 3.5 ? 1. - aSkin.z : 0.) + (aSkin.y > 2.5 && aSkin.y < 3.5 ? aSkin.z : 0.); if (w > 0.) { // spojrzenie: skręt i pochylenie głowy
      float cy = cos(iTurn.x * w), sy = sin(iTurn.x * w), cp = cos(iTurn.y * w), sp = sin(iTurn.y * w); vec3 q = p - vec3(0., ${F(J.neckY)}, 0.); q.xy = vec2(q.x * cp + q.y * sp, q.y * cp - q.x * sp); q.xz = vec2(q.x * cy + q.z * sy, q.z * cy - q.x * sy); p = q + vec3(0., ${F(J.neckY)}, 0.); n.xy = vec2(n.x * cp + n.y * sp, n.y * cp - n.x * sp); n.xz = vec2(n.x * cy + n.z * sy, n.z * cy - n.x * sy); } }
    vec4 a = vec4(0.), b = vec4(0.), c = vec4(0.); float k = iB.z;
    float hem = aSkin.x < 0.5 && aSkin.y > 9.5 && aSkin.y < 11.5 && slot > 0.5 ? (slot > 6.5 && slot < 8.5 ? smoothstep(-0.15, 0.15, position.z) : smoothstep(-0.075, 0.075, position.z)) : -1.;
    addBone(aSkin.x, iB.x, (1. - aSkin.z) * (1. - k), a, b, c); if (hem < 0.) addBone(aSkin.y, iB.x, aSkin.z * (1. - k), a, b, c); else { addBone(10., iB.x, aSkin.z * (1. - hem) * (1. - k), a, b, c); addBone(11., iB.x, aSkin.z * hem * (1. - k), a, b, c); }
    if (k > 0.004) { addBone(aSkin.x, iB.y, (1. - aSkin.z) * k, a, b, c); if (hem < 0.) addBone(aSkin.y, iB.y, aSkin.z * k, a, b, c); else { addBone(10., iB.y, aSkin.z * (1. - hem) * k, a, b, c); addBone(11., iB.y, aSkin.z * hem * k, a, b, c); } }
    vec4 q = vec4(p, 1.); p = vec3(dot(a, q), dot(b, q), dot(c, q)) * iB.w; n = vec3(dot(a.xyz, n), dot(b.xyz, n), dot(c.xyz, n));
    if (iTurn.z != 0.) { vec2 up = clamp((aSkin.xy - 0.5) * 0.5 + 0.25, 0., 1.); up = mix(up, vec2(0.), step(9.5, aSkin.xy)); float t = iTurn.z * mix(up.x, up.y, aSkin.z), cy = cos(t), sy = sin(t); p.xz = vec2(p.x * cy + p.z * sy, p.z * cy - p.x * sy); n.xz = vec2(n.x * cy + n.z * sy, n.z * cy - n.x * sy); } // skręt tułowia nad biodrami
    if (iFx.y != 0.) { float r = sin(iFx.y), k = cos(iFx.y); p.yz = vec2(p.y * k - p.z * r, p.z * k + p.y * r); n.yz = vec2(n.y * k - n.z * r, n.z * k + n.y * r); } // przechył w zakręcie
    float s = sin(iA.w), o = cos(iA.w); sN = normalize(vec3(n.x * o - n.z * s, n.y, n.x * s + n.z * o)); return vec3(p.x * o - p.z * s, p.y, p.x * s + p.z * o) + iA.xyz;
  }`;
const PAINT = `
    vec4 sec = look(6); int mt = int(aMat.x + 0.5); vec4 c0 = look(mt == 0 || mt == 1 ? 2 : mt == 2 ? 0 : mt == 3 ? 1 : mt == 4 ? 5 : mt == 5 ? 3 : mt == 6 ? 4 : mt == 8 ? 6 : mt == 9 ? 7 : mt == 11 ? 9 : 2);
    vec3 col = mt == 7 ? vec3(0.018, 0.018, 0.02) : mt == 10 ? vec3(0.05, 0.07, 0.1) : mt == 12 ? vec3(0.86, 0.72, 0.58) : mt == 13 ? vec3(0.42, 0.2, 0.075) : mt == 14 ? vec3(0.62, 0.38, 0.17) : mt == 15 ? mix(look(5).rgb * 1.25 + 0.05, vec3(0.74, 0.73, 0.70), step(0.35, fract(sec.a * 37.))) : c0.rgb;
    vCol = vec4(col, aMat.x); vec4 hair = look(3); vSec = vec4(mt == 1 || mt == 5 ? hair.rgb : mt == 11 || mt == 2 ? sec.rgb : mt == 4 ? look(2).rgb : look(5).rgb, mt == 1 ? hair.a : mt == 2 ? look(0).a : mt == 3 ? look(1).a : 0.); vBind = vec4(position, aMat.y); vMisc = vec4(look(2).a, look(7).a, sec.a, look(9).a); vPlus = vec4(look(10).zw, look(11).w, aSkin.w); vHair = aUv; vSkin = look(2).rgb;`;

const FRAG_HEAD = `varying vec4 vCol, vSec; varying vec4 vBind; varying vec4 vMisc; varying vec4 vPlus; varying vec3 vHair, vSkin; vec3 hairT; float bareK = 0.; uniform float uTime; varying float vIn; float gloss, wet; ${NOISE}
  float hairline(float a){ return 0.190 + 0.004 * exp(-pow((a - 0.62) / 0.226, 2.)) - 0.054 * smoothstep(0.74, 1.14, a) - 0.042 * smoothstep(1.12, 1.42, a) - 0.024 * smoothstep(1.75, 2.1, a) - 0.03 * smoothstep(2.1, 3.0, a); }
  float ridge(float n){ n = 2. * n - 1.; return sqrt(n * n + 0.012); } // okrągłe grzbiety, ostre doliny
  float g2(float x, float s){ return exp(-x * x / (2. * s * s)); }
  // Twarz malowana w układzie głowy: h nad brodą, z w bok.
  vec3 face(vec3 skin, vec3 p, vec3 hair, float w){
    float h = p.y - ${F(CHIN)}, az = abs(p.z), beard = vMisc.x, age = vMisc.y, seed = vMisc.z, lipK = vMisc.w; vec3 c = skin; float fr = smoothstep(0.03, 0.06, p.x), on = 1. - smoothstep(0.004, 0.011, w);
{ float al = max(h - 0.0705, 0.), brow = g2(h - 0.128, 0.006) * g2(az - 0.027, 0.014), nose = g2(az - 0.0135 - 0.05 * max(0.095 - h, 0.), 0.0036) * smoothstep(0.072, 0.080, h) * smoothstep(0.122, 0.1, h), under = g2(h - 0.0705, 0.0034) * g2(az, 0.0125); // miękkie cienie, których nie da samo światło: oczodół, bok nosa, pod nosem, pod wargą
      c *= 1. - fr * clamp(0.20 * brow + 0.16 * g2(h - 0.119, 0.007) * g2(az - 0.0145, 0.0045) + 0.10 * nose + 0.20 * under + 0.17 * g2(h - 0.0385, 0.0038) * g2(az, 0.015), 0., 0.6); c *= mix(vec3(1.), vec3(1.05, 0.92, 0.90), 0.45 * g2(h - 0.088, 0.016) * g2(az - 0.043, 0.017) * fr); }
    c *= mix(vec3(1.), vec3(1.04, 0.95, 0.94), g2(h - 0.086, 0.011) * g2(az, 0.012) * fr); c *= 1. - 0.12 * smoothstep(0.012, -0.006, h);
    c *= 1. + (nVal3(p * 95. + seed * 50.) - 0.5) * 0.09 * on + (nVal3(p * 30. + seed * 20.) - 0.5) * 0.10 * age; c *= mix(vec3(1.), vec3(0.94, 0.90, 0.91), 0.4 * g2(h - 0.1065, 0.0045) * g2(az - 0.031, 0.011) * fr * (0.4 + age)); c *= 1. - 0.10 * g2(h - 0.0685, 0.0045) * g2(az, 0.012) * fr; // plamki, cienie pod oczami i nosem
    c *= 1. - age * 0.34 * fr * (g2(az - 0.024 - (0.085 - h) * 0.45, 0.0022) * smoothstep(0.045, 0.06, h) * smoothstep(0.09, 0.075, h) + 0.22 * g2(sin(h * 390. + 1.1 * sin(p.z * 42. + seed * 9.) + 2.5 * nVal(vec2(p.z * 34., h * 60.))), 0.22) * smoothstep(0.148, 0.155, h) * smoothstep(0.18, 0.165, h) * smoothstep(0.045, 0.02, az) + 0.8 * g2(h - 0.109, 0.0022) * g2(az - 0.031, 0.012));
    { float blood = 0.55 * g2(h - 0.080, 0.013) * g2(az, 0.017) * fr + 0.42 * g2(h - 0.084, 0.018) * g2(az - 0.047, 0.018) * fr + 0.25 * g2(h - 0.016, 0.012) * g2(az, 0.02) * fr, mot = nVal3(p * 52. + seed * 31.) - 0.5; blood = blood * (0.45 + 0.9 * fract(seed * 47.)) + 0.30 * mot; c *= mix(vec3(1.), vec3(1.05, 0.83, 0.80), clamp(blood, -0.4, 1.)); // cieplejszy nos, policzki i broda
      c *= mix(vec3(1.), vec3(1.02, 1.0, 0.93), 0.6 * smoothstep(0.135, 0.165, h) * fr); float pore = nVal3(p * 1050.); c *= 1. - 0.13 * on * smoothstep(0.60, 0.85, pore) * (0.5 + g2(az - 0.022, 0.018)); // żółtsze czoło, pory
      if (fract(seed * 61.) < 0.28) c = mix(c, c * vec3(0.72, 0.55, 0.42), 0.42 * fr * smoothstep(0.70, 0.84, nVal3(p * 560. + seed)) * g2(h - 0.092, 0.020) * smoothstep(0.075, 0.05, az) * smoothstep(0.006, 0.002, w)); // piegi
      vec2 mo = vec2(p.z, h) - vec2(fract(seed * 71.) * 0.1 - 0.05, 0.03 + 0.12 * fract(seed * 83.)); c *= 1. - 0.6 * fr * step(0.55, fract(seed * 29.)) * smoothstep(0.0013 + w, 0.0007, length(mo)); }
    // zarost: gęstnieje od policzka do brody, wąsy zwężają się do kącików ust
    float jaw = max(smoothstep(0.082, 0.046, h + 0.32 * (0.055 - min(az, 0.055))), smoothstep(0.108, 0.072, h) * smoothstep(0.050, 0.062, az)), mst = smoothstep(0.0085, 0.0035, abs(h - 0.0655 + 0.10 * az)) * smoothstep(0.034, 0.018, az) * fr, lipHole = smoothstep(0.0112, 0.0075, abs(h - 0.0515)) * smoothstep(0.026, 0.020, az) * fr;
    float grain = mix(1., 0.45 + 1.1 * nVal3(vec3(p.x * 900., p.y * 520., p.z * 900.)), on), bd = clamp(max(jaw * (1. - lipHole), mst), 0., 1.) * beard * smoothstep(-0.034, 0.012, p.x) * (0.35 + 0.65 * smoothstep(-0.012, 0.014, h)) * grain; c = mix(c, mix(hair, vec3(dot(hair, vec3(0.33))), 0.3) * 0.7, clamp(bd * mix(1., 0.45, smoothstep(0.25, 0.6, dot(hair, vec3(0.33)))), 0., 0.9));
    // usta
    float lx = az / mix(0.0226, 0.0240, step(0.01, lipK)), up = (0.0056 + 0.0013 * step(0.01, lipK)) * (1. - lx * lx) * (0.82 + 0.35 * smoothstep(0., 0.25, lx) * (1. - smoothstep(0.3, 0.9, lx))), dn = (0.0076 + 0.0016 * step(0.01, lipK)) * (1. - lx * lx), lh = h - 0.052 - 0.0036 * lx * lx * (fract(seed * 5.) - 0.38), lip = fr * step(lx, 1.) * smoothstep(-dn - w - 0.0006, -dn + w + 0.0010, lh) * smoothstep(up + w + 0.0004, up - w - 0.0006, lh);
    c = mix(c, mix(skin * mix(vec3(0.68, 0.36, 0.34), vec3(0.84, 0.55, 0.53), step(0.01, lipK)), vec3(0.42, 0.06, 0.07), lipK), lip * (0.62 + 0.23 * lipK + 0.18 * nVal(vec2(p.z * 420., h * 150.)))); c *= 1. - 0.10 * lip * smoothstep(-0.001, 0.004, lh); c *= 1. - vec3(0.50, 0.62, 0.62) * fr * smoothstep(1.05, 0.9, lx) * smoothstep(0.0011 + w, 0.0002, abs(lh)); c *= 1. - 0.16 * fr * g2(h - 0.0405, 0.003) * g2(az, 0.013);
    c *= 1. - 0.78 * fr * smoothstep(0.0040 + w, 0.0014, length(vec2(az - 0.0068, (h - 0.0755) * 1.5))); // nozdrza
    // oczy
    vec2 e = vec2(az - 0.0315, h - 0.1195) / (1. + 0.20 * step(0.01, lipK)); float bt = fract(uTime * (0.17 + 0.09 * fract(seed * 17.)) + seed * 7.) * 5., blink = clamp(smoothstep(0., 0.09, bt) * smoothstep(0.26, 0.13, bt) + step(0.6, fract(seed * 3.)) * smoothstep(0.42, 0.5, bt) * smoothstep(0.66, 0.54, bt), 0., 1.), open = mix(1., 0.06, blink) * (1. - 0.25 * age), ex = e.x / 0.0148, eu = 0.0058 * open * (1. - ex * ex) * (1. - 0.22 * ex), ed = 0.0040 * (1. - ex * ex) * (1. + 0.25 * ex), eye = fr * step(abs(ex), 1.) * smoothstep(-ed - w, -ed + w, e.y) * smoothstep(eu + w, eu - w, e.y);
    float gaze = (nVal(vec2(uTime * 0.6, seed * 40.)) - 0.5) * 0.006 * sign(p.z), r = length(vec2(e.x - gaze, e.y - 0.0010)), fib = nVal(vec2(atan(e.y - 0.0010, e.x - gaze) * 9., r * 300.)); vec3 iris = skin.g < 0.24 ? vec3(0.07, 0.035, 0.015) : fract(seed * 11.) < 0.45 ? vec3(0.10, 0.17, 0.23) : fract(seed * 11.) < 0.7 ? vec3(0.13, 0.15, 0.08) : vec3(0.09, 0.045, 0.02);
    vec3 ball = mix(mix(vec3(0.60, 0.565, 0.54), vec3(0.50, 0.22, 0.19), max(smoothstep(-0.72, -0.98, ex), 0.35 * smoothstep(0.75, 1., ex))) * (1. - 0.55 * smoothstep(0.0055, 0.0005, eu - e.y)), mix(iris * (0.40 + 0.5 * fib) * mix(1.25, 0.35, smoothstep(0.0042, 0.0060, r)) * (1. - 0.5 * smoothstep(0.004, 0., eu - e.y)), vec3(0.006), smoothstep(0.0027 + w, 0.0021, r)), smoothstep(0.0062 + w, 0.0055, r)); ball += 0.45 * smoothstep(0.0011 + w * 0.5, 0.0005, length(e - vec2(0.0018 * sign(p.z), 0.0030))) * (1. - blink);
    c = mix(c, ball, eye); float lash = fr * smoothstep(1.12, 0.95, abs(ex)); c = mix(c, vec3(0.035, 0.025, 0.02), lash * smoothstep(0.0014 + 0.0012 * lipK + w, 0.0003, abs(e.y - eu)) * 0.9); c = mix(c, skin * vec3(0.92, 0.62, 0.58), 0.55 * lash * smoothstep(0.0011 + w, 0.0003, abs(e.y + ed + 0.0004))); c *= 1. - 0.30 * lash * smoothstep(0.0030, 0.0012, abs(e.y + ed + 0.0022)) * (0.35 + 0.65 * nVal(vec2(az * 2600., 3.))) * on * (0.5 + lipK); c *= 1. - 0.28 * lash * smoothstep(0.0011 + w, 0., abs(e.y - eu - 0.0042));
    // brwi
    float fem = step(0.01, lipK), bx = (az - 0.0155) / 0.036, by = h - 0.1375 - 0.0018 * fem - mix(0.0026 + 0.002 * fract(seed * 37.), 0.0056, fem) * sin(clamp(bx, 0., 1.) * mix(2.2, 2.55, fem)), bw = mix(0.0036, 0.0014, clamp(bx, 0., 1.)) * mix(1.05 + 0.4 * fract(seed * 43.), 0.86, fem); c = mix(c, hair * 0.55, (0.62 + 0.5 * nVal(vec2(az * 1500. + h * 1700. * (0.4 + bx), h * 260.))) * fr * smoothstep(-0.06, 0.05, bx) * smoothstep(1.03, 0.9, bx) * smoothstep(bw + w, bw * 0.3, abs(by)) * 0.85);
    // skóra głowy pod włosami
    float a = abs(atan(p.z, p.x - 0.012)), hl = hairline(a) + 0.004 * nVal(vec2(a * 60., 3.)) + vPlus.y * 0.034 * g2(a - 0.5, 0.3) + 0.030 * step(0.01, lipK) * g2(a - 1.27, 0.15); c = mix(c, hair * (0.78 + 0.22 * nVal3(p * 420.) * (1. - smoothstep(0.0010, 0.0028, w))), smoothstep(hl - 0.006, hl + 0.016, h) * mix(0.88, 0.76 + 0.32 * nVal3(p * vec3(900., 520., 900.)), 1. - smoothstep(0.0008, 0.0022, w)) * min(1., vSec.a));
    return c;
  }
  // Drobna rzeźba twarzy w metrach: brzeg i fałd powieki, wargi, nozdrza, bruzdy i zmarszczki, pory, włoski brwi.
  float relief(vec3 p, float w){
    float h = p.y - ${F(CHIN)}, az = abs(p.z), age = vMisc.y, seed = vMisc.z, fr = smoothstep(0.03, 0.06, p.x), ex = (az - 0.0315) / 0.0158, k = max(0., 1. - ex * ex), e = h - 0.1195, lx = az / 0.0255, lk = max(0., 1. - lx * lx);
    float r = 0.0016 * smoothstep(0.0040, 0.0060, e) * smoothstep(0.0125, 0.0085, e) * k - 0.0011 * g2(e - 0.0108 * sqrt(k), 0.0010) * step(0.02, k) + 0.0008 * g2(e + 0.0062, 0.0016) * k - 0.0006 * g2(e + 0.0105 - 0.02 * abs(ex) * 0.1, 0.0014) * k * (0.5 + age);
    r += 0.0013 * lk * (g2(h - 0.0560, 0.0026) + 1.2 * g2(h - 0.0470, 0.0032)) - 0.0018 * smoothstep(1.12, 0.8, lx) * g2(h - 0.052 - 0.0036 * lx * lx * (fract(seed * 5.) - 0.38), 0.0010) + 0.00010 * lk * (nVal(vec2(p.z * 1500., h * 160.)) - 0.5) * smoothstep(0.0095, 0.004, abs(h - 0.0515));
    r -= 0.0022 * g2(length(vec2(az - 0.0072, (h - 0.0748) * 1.5)), 0.0021) + 0.0009 * g2(az - 0.0165 - 0.06 * max(0.082 - h, 0.), 0.0014) * g2(h - 0.0805, 0.0058); // nozdrza, bruzda skrzydełka
    r -= (0.0003 + 0.0016 * age) * g2(az - 0.021 - (0.083 - h) * 0.42, 0.0020) * smoothstep(0.045, 0.058, h) * smoothstep(0.086, 0.074, h);
    r += age * (0.00016 * (sin(h * 780. + 2.2 * sin(p.z * 42. + seed * 9.) + 5. * nVal(vec2(p.z * 34., h * 60.))) - 0.3) * smoothstep(0.045, 0.02, az) * smoothstep(0.145, 0.153, h) * smoothstep(0.186, 0.168, h) + 0.00016 * sin((e + 0.35 * (az - 0.05) * sign(e)) * 1300.) * smoothstep(0.045, 0.05, az) * smoothstep(0.062, 0.055, az) * g2(e, 0.010));
    r += (nVal3(p * 620.) - 0.5) * 0.00005 + (nVal3(p * 210. + seed) - 0.5) * 0.00009 * (1. + age); return r * fr; }
  // Wysokość fałd: grzbiety ułożone tak, jak ciągnie się materiał – pierścienie przy łokciach, kolanach i kostkach, ukośne od pachy do pasa, promienie w kroku.
  float folds(vec3 p, int m){
    float ax = vBind.w, side = abs(p.z), seed = vMisc.z * 31.; vec3 o = vec3(seed, seed * 1.7, 0.);
    float some = smoothstep(0.38, 0.72, nVal3(p * 7. + o.yxz)); // fałdy zbierają się tu i ówdzie, reszta materiału leży gładko
    if (abs(ax) > 0.12) { float z = p.z - ax, el = exp(-pow((p.y - 1.12) / 0.06, 2.)) + 0.8 * smoothstep(0.96, 0.9, p.y), wa = nVal3(p * 9. + o); return (0.25 + 1.0 * el) * some * ridge(nVal3(vec3(p.x * 7. + wa * 2., (p.y + 0.5 * p.x + 0.35 * z) * 19. + wa * 3., z * 7.) + o)) + 0.45 * smoothstep(1.2, 1.34, p.y) * ridge(nVal3(vec3(p.x * 16., p.y * 6. - z * 8., z * 13.) + o)) + 0.25 * ridge(nVal3(vec3(p.x * 14., p.y * 4., z * 14.) + o)); }
    float wa = nVal3(p * 6. + o);
    if (m == 3) { float z = p.z - ax, kn = exp(-pow((p.y - 0.50) / 0.07, 2.)) * (0.45 + 0.55 * smoothstep(0.03, -0.04, p.x)), an = smoothstep(0.20, 0.07, p.y), hp = smoothstep(0.68, 0.84, p.y);
      return (0.8 * kn + 1.0 * an) * some * ridge(nVal3(vec3(p.x * 5. + wa, (p.y + 0.42 * p.x + 0.22 * z) * 19. + wa * 2.5, z * 5.) + o)) + 0.7 * hp * ridge(nVal3(vec3(p.x * 6., (p.y - 0.84) * 13. + side * 34. + wa, side * 6.) + o)) + 0.42 * (1. - hp) * ridge(nVal3(vec3(p.x * 9. + wa, p.y * 2.6 + z * 3., z * 10.) + o)); }
    float wt = exp(-pow((p.y - 1.0) / 0.075, 2.)), arm = smoothstep(1.02, 1.3, p.y) * smoothstep(0.05, 0.15, side);
    return 0.75 * wt * some * ridge(nVal3(vec3(p.x * 4., p.y * 17. + side * 8. + wa * 3., p.z * 4.) + o)) + 0.85 * arm * ridge(nVal3(vec3(p.x * 5., p.y * 11. - side * 16. + wa * 2., side * 4.) + o)) + 0.7 * ridge(nVal3(vec3(p.x * 6.5 + wa * 1.4, p.y * 2.2 + side * 3., p.z * 8.) + o)); }
  // Włosy: x w poprzek pasma, y wzdłuż; od pasm po pojedyncze włoski.
  vec2 comb(vec3 p){ return vHair.z > 0.5 ? vec2(vHair.x * 1.6 + vHair.z * 37., vHair.y * 2.2) : vPlus.w > 29.5 && vPlus.w < 30.5 ? vec2(mix(p.x + 0.5 * abs(p.z - 0.014) - 0.9 * p.y, 1.1 * abs(p.z - 0.014) - 0.25 * p.y - 1.1, smoothstep(0.0, 0.07, p.x)) * 105., (abs(p.z) - p.y) * 11.) : vec2(atan(p.z, p.x - 0.004) * 11., p.y * 13.); }
  float strands(vec3 p, float w){ vec2 q = comb(p); float f = 1. - smoothstep(0.0003, 0.0010, w); return 0.52 * nVal(vec2(q.x * 2.3, q.y * 0.55)) + 0.28 * nVal(vec2(q.x * 6.5, q.y * 0.45 + 7.)) + 0.20 * mix(0.5, nVal(vec2(q.x * 17., q.y * 0.28)), f); }`;
const FRAG_COLOR = `#include <color_fragment>
  { vec3 p = vBind.xyz; int m = int(vCol.a + 0.5); vec3 c = vCol.rgb; float w = max(length(dFdx(p)), length(dFdy(p))), near = 1. - smoothstep(0.004, 0.02, w), mid = 1. - smoothstep(0.012, 0.05, w); gloss = 0.; wet = 0.; uint flag = uint(vPlus.x + 0.5);
    if (vPlus.w > 3.5 && vPlus.w < 4.5 && p.y > 1.25) { // bluzka na ramiączkach: głębokość dekoltu i szerokość ramiączek zależą od osoby
      float q = fract(vMisc.z * 23.), low = p.x > 0. ? mix(1.362, 1.325, q) - 0.012 * cos(p.z * 24.) : mix(1.345, 1.30, fract(q * 5.)), sw = mix(0.007, 0.026, fract(q * 9.)), up = p.y - low, bd = sw + 0.040 * exp(-max(up, 0.) / 0.017), z0 = 0.083 + 0.010 * smoothstep(0., 0.08, up), e = max(-up, bd - abs(abs(p.z) - z0)); if (e < 0.) discard; c *= 1. - 0.25 * near * smoothstep(0.0014 + w, 0., abs(e - 0.007)); }
    if (m == 5 && vHair.z > 0.5) { // pasmo: prześwity między włoskami, końce i brzegi rzedną
      vec2 q = comb(p); float n = 0.55 * nVal(vec2(q.x * 4.6, q.y * 0.55)) + 0.45 * nVal(vec2(q.x * 13., q.y * 0.8)), th = 0.92 * smoothstep(0.30, 1.03, vHair.y) + 0.62 * smoothstep(0.42, 1., abs(vHair.x)) + 0.75 * smoothstep(0.09, 0., vHair.y) - 0.06; float a = clamp((n - th) / max(fwidth(n - th), 0.03) + 0.5, 0., 1.); if (a < 0.04) discard; diffuseColor.a = a; }
    if (m == 5 && vBind.w > 0.005 && vBind.w < 0.05) { // postrzępiona krawędź włosów: linia przy skórze albo końce kosmyków
      float h = p.y - ${F(CHIN)}, a = atan(p.z, p.x - 0.012), n = mix(0.5, nVal(vec2(a * 150., vMisc.z * 40.)) * 0.6 + nVal(vec2(a * 41., vMisc.z * 70.)) * 0.35, mid);
      if (vBind.w < 0.015) { float e = h - hairline(abs(a)) - vPlus.y * 0.034 * g2(abs(a) - 0.5, 0.3) + 0.010 - 0.012 * n - (vPlus.w > 29.5 && vPlus.w < 30.5 ? 0.030 * g2(abs(a) - 1.27, 0.15) : 0.), st = nVal(comb(p) * vec2(9., 0.6)); if (e < 0.) discard; if (e < 0.024) { float k = clamp((e / 0.024 * 1.5 - st) / 0.35 + 0.2, 0., 1.); if (k < 0.05) discard; diffuseColor.a = mix(diffuseColor.a, k, mid); c = mix(c, vSkin, 0.30 * (1. - e / 0.024) * mid); } } else { float tip = vBind.w < 0.025 ? ${F(1.335 - 1.53)} : vBind.w < 0.035 ? ${F(1.497 - 1.53)} : 0.156 + 0.010 * a * a; if (h < tip + (vBind.w < 0.025 ? 0.085 : 0.012) * n * n) discard; } }
    if (m < 2) c = mix(c, vec3(dot(c, vec3(0.3, 0.59, 0.11))) * vec3(1.10, 0.97, 0.90), 0.14); // skóra mniej pomarańczowa
    if (m == 1) { c = face(c, p, vSec.rgb, w); gloss = 0.10; }
    else if (m == 0) { gloss = 0.08; float az = abs(p.z); // dłonie: przerwy między palcami, paznokcie; szyja w cieniu brody
      if (p.y < 0.9 && p.y > 0.62 && az > 0.13) { c *= mix(vec3(1.), vec3(1.05, 0.90, 0.87), smoothstep(0.80, 0.72, p.y)); float o = (p.z - vBind.w) * sign(vBind.w), fx = p.x, tip = 0.697 + (fx > 0.004 ? 14. : 21.) * (fx - 0.004) * (fx - 0.004);
        if (p.y < 0.78 && fx < 0.041) { float lane = min(min(abs(fx - 0.021), abs(fx - 0.0006)), abs(fx + 0.019)); c *= 1. - 0.38 * near * smoothstep(0.0030 + w, 0.0004, lane) * smoothstep(0.772, 0.764, p.y); c = mix(c, c * vec3(1.18, 1.10, 1.10) + 0.05, near * smoothstep(-0.0015, 0.001, o) * smoothstep(tip + 0.0145, tip + 0.0125, p.y) * smoothstep(0.0022, 0.0034, lane)); c *= 1. - 0.13 * near * smoothstep(0., 0.004, o) * (g2(p.y - tip - 0.030, 0.0022) + g2(p.y - tip - 0.052, 0.0024)); } // paznokcie i stawy
        c *= 1. - 0.10 * near * smoothstep(0.004, 0.012, o) * smoothstep(0.55, 0.8, nVal(vec2(fx * 210., p.y * 30.))) * smoothstep(0.78, 0.80, p.y); } if (az < 0.09 && p.y > 1.38) { c *= mix(vec3(1.), vec3(0.66, 0.60, 0.58), smoothstep(1.418, 1.492, p.y) * smoothstep(-0.075, 0.02, p.x)); // cień pod żuchwą
        c *= 1. - 0.12 * g2(az - 0.012 - (p.y - 1.43) * 0.42, 0.006) * smoothstep(0.0, 0.03, p.x) * smoothstep(1.40, 1.43, p.y); c *= 1. - 0.14 * g2(p.y - 1.428, 0.006) * smoothstep(0.012, 0.03, az) * step(0., p.x); }
      if (p.y < 0.6) c = mix(c, vec3(0.74) * (0.9 + 0.1 * step(0.5, fract(p.y * 260.)) * near), step(0.5, vSec.r) * float((flag & 2u) == 0u) * smoothstep(0.125 + w, 0.12 - w, p.y)); c *= 1. + 0.05 * (nVal3(p * 60.) - 0.5) * near; if (vPlus.w > 33.5) { c *= 1. - 0.30 * smoothstep(1.41, 1.45, p.y); c *= 1. - 0.12 * smoothstep(0.006, 0., abs(p.z)); } }
    else if (m == 2 || m == 11 || m == 3) {
      float pat = vSec.a, torso = step(abs(vBind.w), 0.12);
      if (m == 2) {
        if (pat > 0.5 && pat < 1.5) c = mix(c, vSec.rgb, smoothstep(-0.12, 0.12, sin(p.y * 210.)) * mix(0.5, 1., mid) * step(p.y, 1.40)); // paski
        else if (pat > 1.5 && pat < 2.5) { float s = atan(p.z - vBind.w, p.x) * (torso > 0.5 ? 0.17 : 0.06), a = smoothstep(0.35, 0.65, abs(fract(p.y * 17.) - 0.5) * 2.), b = smoothstep(0.35, 0.65, abs(fract(s * 17.) - 0.5) * 2.); c = mix(c, vSec.rgb, mix(0.5, 0.5 * (a + b), mid)); } // krata
        else if (pat > 2.5 && pat < 3.5) { vec2 q = vec2(p.z, p.y - 1.27); float d = torso * step(0.04, p.x), sh = fract(vMisc.z * 9.); float r = sh < 0.4 ? smoothstep(0.055 + w, 0.055 - w, length(q)) * step(0.35, fract(q.y * 60. + q.x * 14.)) : sh < 0.7 ? smoothstep(0.075 + w, 0.075 - w, abs(q.x)) * smoothstep(0.014 + w, 0.014 - w, abs(abs(q.y) - 0.016)) * step(0.28, nVal(vec2(q.x * 130., floor(q.y * 31.)))) : smoothstep(0.012 + w, 0.012 - w, length(q - vec2(-0.075, 0.045))); c = mix(c, vSec.rgb, d * r); } // nadruk
        else if (pat > 3.5 && pat < 4.5) { vec2 q = vec2(atan(p.z, p.x) * 0.17, p.y) * 21.; vec2 i = floor(q), f = fract(q) - 0.5 + (vec2(nHash(i), nHash(i + 7.)) - 0.5) * 0.45; float t = atan(f.y, f.x), r = length(f); c = mix(c, mix(vSec.rgb, vec3(0.75, 0.62, 0.18), smoothstep(0.1, 0.06, r)), mid * smoothstep(0.26 + w * 20., 0.24, r * (1.25 - 0.3 * cos(t * 5.))) * step(0.25, nHash(i + 3.))); } // kwiaty
        else if (pat > 6.5 && pat < 7.5) { float y = p.y - 1.25; c = mix(c, vSec.rgb, smoothstep(0.052 + w, 0.052 - w, abs(y))); c = mix(c, vCol.rgb, smoothstep(0.005 + w, 0.005 - w, abs(abs(y) - 0.038)) * mid); } // szeroki pas
        else if (pat > 7.5 && pat < 8.5) { vec2 q = vec2(atan(p.z - vBind.w, p.x) * (torso > 0.5 ? 0.17 : 0.055), p.y) * 30.; q.x += 0.5 * step(0.5, fract(q.y * 0.5)); c = mix(c, vSec.rgb, mix(0.12, smoothstep(0.20 + w * 25., 0.18, length(fract(q) - 0.5)), mid)); } // groszki
        else if (pat > 8.5 && pat < 9.5) { float s = atan(p.z - vBind.w, p.x) * (torso > 0.5 ? 0.17 : 0.055); c = mix(c, vSec.rgb, mix(0.35, smoothstep(0.30 + w * 60., 0.24, abs(fract(s * 62.) - 0.5) * 1.0), mid) * 0.8); } // pionowe prążki
        else if (pat > 9.5 && pat < 10.5) { float rg = max(1. - torso, smoothstep(-0.002 - w, 0.002 + w, abs(p.z) - 0.105 + 0.55 * max(p.y - 1.33, 0.) - 0.03 * step(p.y, 1.2))) * step(1.2, p.y + (1. - torso)); c = mix(c, vSec.rgb, rg); } // reglan
        else if (pat > 10.5 && pat < 11.5) { float s = nVal3(p * vec3(26., 17., 26.) + vMisc.z * 40.), t = nVal3(p * vec3(41., 30., 41.) + 7.); c = mix(c, vSec.rgb, smoothstep(0.52, 0.58, s)); c = mix(c, vec3(dot(vSec.rgb, vec3(0.33))) * vec3(0.9, 0.5, 0.3), smoothstep(0.66, 0.70, t) * 0.7); } // plamy: liście, batik
        else if (pat > 11.5) { float f = step(0.03, p.x) * torso, yk = p.y - 1.06; c *= 1. - 0.30 * f * mid * smoothstep(0.003 + w, 0.0005, abs(max(abs(p.z) - 0.10 + 0.5 * max(yk, 0.), abs(yk) - 0.075))); c = mix(c, vec3(0.75), f * near * smoothstep(0.0028 + w, 0.0016, abs(abs(p.z) - 0.028)) * step(1.29, p.y) * step(p.y, 1.42)); } // bluza: kieszeń i sznurki
        else if (pat > 4.5) { c = mix(c, vSec.rgb, 0.8 * mid * step(0.0, p.x) * torso * smoothstep(0.0055 + w, 0.0045, length(vec2(p.z * 1.0, (fract(p.y * 11.) - 0.5) / 11.)))); c *= 1. - 0.18 * near * step(0.03, p.x) * torso * smoothstep(0.0012 + w, 0., abs(p.z - 0.017)); } // guziki i plisa
        c *= 1. - 0.18 * near * smoothstep(0.0015 + w, 0., abs(p.y - (torso > 0.5 ? 0.874 : 1.215))); if (torso > 0.5 && vPlus.w < 1.5) { float yb = p.y - 1.4555 + 0.029 * smoothstep(0.01, 0.055, p.x); c *= 1. - 0.30 * near * smoothstep(0.0014 + w, 0., abs(yb)); c *= 1. - 0.10 * near * step(0., yb) * step(0.5, fract(atan(p.z, p.x) * 36.)); } // szwy, ściągacz
        if (torso > 0.5 && p.x > 0. && p.y > 1.30 && (flag & 48u) != 0u && vPlus.w < 2.5) { // rozpięta koszula albo dekolt w serek
          bool vee = (flag & 16u) != 0u; float q = fract(vMisc.z * 31.), y0 = vee ? mix(1.352, 1.318, q) : mix(1.372, 1.325, q), dy = p.y - y0, hw = vee ? min(0.054, dy * 0.62 + 0.10 * max(dy, 0.) * dy) : min(0.05, dy * 0.40), e = hw - abs(p.z); bareK = smoothstep(-w, w, e) * step(0., dy); vec3 sk = vSkin * (1. - 0.30 * smoothstep(0.012, 0., e) * near) * (1. - 0.12 * smoothstep(0.010, 0.0, abs(p.z)) * smoothstep(1.36, 1.42, p.y)); c *= 1. - 0.22 * near * smoothstep(0.0016 + w, 0., abs(e + 0.0085)); c = mix(c, sk, bareK); }
        c *= 1. - 0.10 * smoothstep(0.05, 0.16, abs(p.z)) * torso * smoothstep(1.36, 1.2, p.y);
      } else if (m == 3) {
        if (pat > 0.5 && pat < 1.5) { float f = nVal(vec2(p.z * 900., p.y * 260.)) * near; c *= 0.86 + 0.22 * f; float fade = exp(-pow((p.y - 0.66) / 0.12, 2.)) * smoothstep(0.02, 0.08, p.x) + 0.5 * exp(-pow((p.y - 0.47) / 0.06, 2.)) * smoothstep(0.03, 0.07, p.x); c = mix(c, c * 1.7 + 0.03, 0.6 * fade); c *= 1. - 0.30 * near * smoothstep(0.0016 + w, 0., abs(p.x)) * step(p.y, 0.88); } // dżins
        else if (pat > 1.5 && pat < 2.5) { float s = atan(p.z - vBind.w, p.x) * 0.075, a = smoothstep(0.40, 0.46, abs(fract(p.y * 13.) - 0.5)), b = smoothstep(0.40, 0.46, abs(fract(s * 13.) - 0.5)); c = mix(c, c * 0.55 + 0.05, 0.6 * max(a, b) * mid); } // drobna krata
        else if (pat > 2.5) { float o = (p.z - vBind.w) * sign(vBind.w); c = mix(c, vec3(0.72), step(0.03, o) * step(0.05, abs(vBind.w)) * smoothstep(0.004 + w, 0.004 - w, abs(abs(p.x) - 0.010)) * step(p.y, 0.95)); } // lampasy
        c *= 1. - 0.24 * smoothstep(0.045, 0.012, abs(p.z)) * smoothstep(0.87, 0.80, p.y) * smoothstep(0.62, 0.8, p.y); // cień w kroku
        c = mix(c, vec3(0.03, 0.022, 0.018), step(vPlus.w, 6.5) * smoothstep(1.006 - w, 1.006, p.y) * smoothstep(1.036 + w, 1.036, p.y)); c = mix(c, vec3(0.42, 0.38, 0.30), near * step(vPlus.w, 6.5) * step(0.05, p.x) * step(abs(p.z), 0.019) * step(abs(p.y - 1.021), 0.017) * step(0.011, max(abs(p.z), abs(p.y - 1.021) * 1.2))); // pasek i klamra
      } else { // marynarka: klapy, koszula i krawat w wycięciu
        float v = p.x > 0.0 && torso > 0.5 ? 1. : 0., hw = (p.y - 1.13) * 0.235; float in_ = v * step(0.001, hw) * smoothstep(hw + w, hw - w, abs(p.z)); c *= 1. - 0.35 * near * v * step(p.y, 1.13) * smoothstep(0.002 + w, 0., abs(p.z - 0.012)); c *= 1. - 0.30 * v * mid * smoothstep(0.004 + w, 0.001, abs(abs(p.z) - hw - 0.036 - 0.012 * step(1.33, p.y))) * step(1.14, p.y);
        vec3 shirt = vSec.rgb; if (vMisc.w < 0.25 && fract(vMisc.z * 3.) < 0.55) shirt = mix(shirt, vec3(0.05, 0.06, 0.12) + 0.25 * vec3(fract(vMisc.z * 5.), 0.02, 0.05), smoothstep(0.017 + 0.015 * smoothstep(1.4, 1.15, p.y) + w, 0.016 + 0.015 * smoothstep(1.4, 1.15, p.y) - w, abs(p.z))); c = mix(c, shirt, in_); c *= 1. - 0.35 * near * v * smoothstep(0.0025 + w, 0., abs(p.y - 0.99)) * step(0.06, abs(p.z)) * step(abs(p.z), 0.13);
      }
      if (w < 0.03) { float f = folds(p, m) * (1. - smoothstep(0.014, 0.03, w)); if (bareK < 0.5) c *= m == 2 ? 0.86 + 0.22 * smoothstep(0.04, 0.6, f) : m == 3 ? 0.87 + 0.20 * smoothstep(0.03, 0.55, f) : 0.90 + 0.15 * f; c *= 1. + 0.05 * (nVal(vec2(p.z + p.x, p.y) * 900.) - 0.5) * near; }
    }
    else if (m == 4 && (flag & 2u) != 0u) { float z = p.z - vBind.w, sole = smoothstep(0.0145 + w, 0.0135 - w, p.y), st = max(smoothstep(0.016 + w, 0.014, abs(p.x - 0.098 + 0.25 * abs(z))), max(smoothstep(0.007 + w, 0.005, abs(p.y - 0.078)), smoothstep(0.007 + w, 0.005, abs(p.x - 0.045 - 0.6 * z)))); vec3 sk = vSec.rgb * (1. - 0.35 * near * step(0.128, p.x) * smoothstep(0.0022 + w, 0., abs(fract(z * 58. + 0.5) - 0.5) / 58.)); c = mix(mix(sk, c, st), c * 0.45, sole); gloss = 0.05; }
    else if (m == 4) { float z = abs(p.z - vBind.w), plain = float((flag & 4u) != 0u), light = step(0.12, dot(vCol.rgb, vec3(0.33))), mids = smoothstep(0.0235 + w, 0.022 - w, p.y), out_ = smoothstep(0.0075 + w, 0.0065 - w, p.y), toe = smoothstep(0.128 - w, 0.130 + w, p.x + 0.35 * z); // podeszwa dwuwarstwowa, czubek, język i szwy cholewki
      vec3 sole = plain > 0.5 ? vec3(0.03, 0.022, 0.018) : mix(vec3(0.62, 0.61, 0.58), vec3(0.72, 0.71, 0.68), light); c *= 1. - 0.16 * toe * (1. - plain) - 0.12 * smoothstep(-0.038, -0.045, p.x) * (1. - plain); float tong = (1. - plain) * smoothstep(0.0165 + w, 0.0155 - w, z) * smoothstep(0.006, 0.012, p.x) * smoothstep(0.097 + w, 0.095 - w, p.x) * smoothstep(0.04, 0.05, p.y); c *= 1. - 0.28 * tong;
      c *= 1. - 0.32 * near * (1. - mids) * (smoothstep(0.0012 + w, 0., abs(p.x + 0.35 * z - 0.128)) + smoothstep(0.0012 + w, 0., abs(p.x + 0.041)) * (1. - plain) + smoothstep(0.0012 + w, 0., abs(z - 0.019)) * step(0.0, p.x) * step(p.x, 0.1) * (1. - plain)); c *= 1. + 0.10 * (nVal3(p * 190.) - 0.5) * near; c *= 1. - 0.30 * smoothstep(0.034, 0.024, p.y) * (1. - mids);
      c = mix(c, sole * (0.92 + 0.08 * step(0.5, fract(p.x * 160.)) * near), mids); c = mix(c, vec3(0.05), out_); gloss = plain > 0.5 ? 0.45 : 0.12; }
    else if (m == 5) { float s = strands(p, w), one = fract(vHair.z * 13.7) - 0.5; c *= mix(1., 0.50 + 0.95 * s, mid) * (1. + 0.13 * one * step(0.5, vHair.z)); c *= vHair.z > 0.5 ? 0.84 + 0.16 * smoothstep(0., 0.45, vHair.y) : 0.82; c *= 1. + 0.35 * smoothstep(1.60, 1.40, p.y) * step(vBind.w, 0.035) * step(0.015, vBind.w); c *= 1. - 0.45 * near * step(vBind.w, 0.015) * smoothstep(0.004, 0., abs(p.z - 0.014)) * step(${F(CHIN + 0.2)}, p.y) * step(12.5, vPlus.w); c = c * 1.05 + vec3(0.010, 0.0075, 0.006) * (0.4 + s); gloss = 0.5 * s; wet = 1.; }
    else if (m == 6 || m == 9) { c *= 0.94 + 0.1 * nVal(p.zy * 400.) * near; if (m == 9) c *= 1. - 0.2 * near * smoothstep(0.0015 + w, 0., abs(fract(atan(p.z, p.x) / 1.0472) - 0.5) * 0.09); }
    else if (m == 7) gloss = 0.9; else if (m == 13) { gloss = 0.4; c *= 0.8 + 0.4 * nVal(vec2(p.y * 90., p.z * 12.)); } else if (m == 14) c *= 0.75 + 0.4 * step(0.5, fract((p.y + p.x) * 90.));
    diffuseColor.rgb = c; }`;
const FRAG_BUMP = `#include <normal_fragment_maps>
  { int m = int(vCol.a + 0.5); float w = fwidth(vBind.y) + fwidth(vBind.x); bool cloth = m == 2 || m == 3 || m == 11; if ((cloth || m == 5 || (m == 1 && w < 0.005)) && w < 0.02) { float h = (cloth ? (1. - bareK) * folds(vBind.xyz, m) * (m == 11 ? 0.014 : m == 3 ? 0.027 : 0.035) : m == 1 ? relief(vBind.xyz, w) * 1.5 * (1. - smoothstep(0.0022, 0.005, w)) : strands(vBind.xyz, w) * 0.0022) * (1. - smoothstep(cloth ? 0.0035 : 0.006, cloth ? 0.013 : 0.02, w)); vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec3 gr = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); gr *= min(1., 0.62 * abs(det) / max(length(gr), 1e-12)); normal = normalize(abs(det) * normal - gr); }
    if (m == 5) { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), t = sx * dFdy(vHair.x) - sy * dFdx(vHair.x); if (vHair.z < 0.5 || dot(t, t) < 1e-20) { t = (viewMatrix * vec4(0., 1., 0., 0.)).xyz; } t -= normal * dot(t, normal); hairT = normalize(t + normal * (length(t) * 0.5 * (strands(vBind.xyz, w) - 0.5)) + 1e-6); } }`; // ograniczone nachylenie: bez białych schodków na fałdach
// Połysk skóry, włosów i okularów, prześwit czerwieni na granicy cienia, ekran telefonu nocą.
const FRAG_LIGHT = `#include <lights_fragment_end>
  { int m = int(vCol.a + 0.5); vec3 V = normalize(vViewPosition);
  #if NUM_DIR_LIGHTS > 0
    vec3 Ld = directionalLights[0].direction, H = normalize(Ld + V); float nh = max(dot(normal, H), 0.), lit = min(1., reflectedLight.directDiffuse.g / max(0.02, diffuseColor.g)); if (m == 5) { float th = dot(hairT, H), sn = sqrt(max(0., 1. - th * th)), sh = lit * smoothstep(-0.2, 0.4, dot(normal, Ld)); reflectedLight.directDiffuse += directionalLights[0].color * sh * (0.012 * pow(sn, 90.) + diffuseColor.rgb * 0.10 * pow(sn, 14.)); } // połysk wzdłuż włosa
    else reflectedLight.directDiffuse += directionalLights[0].color * lit * gloss * vec3(0.16 * pow(nh, m == 7 ? 90. : 22.));
    if (m < 2) { float nl = dot(normal, Ld); reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * vec3(0.055, 0.018, 0.010) * smoothstep(-0.35, 0.05, nl) * smoothstep(0.45, 0.05, nl) * 0.8; }
  #endif
    if (m == 5) reflectedLight.indirectDiffuse *= 1.12 + 0.9 * pow(1. - max(dot(normal, V), 0.), 3.); // światło przenika przez brzeg fryzury
    if (m < 2) reflectedLight.indirectDiffuse *= vec3(1.06, 0.99, 0.96); if (m == 7) reflectedLight.indirectDiffuse += 0.10 * pow(1. - max(dot(normal, V), 0.), 3.); if (m == 10) totalEmissiveRadiance += vec3(0.35, 0.45, 0.6) * (0.35 + 0.8 * uLamps);
    if (vIn > 0.5) { reflectedLight.directDiffuse *= 0.12; reflectedLight.indirectDiffuse *= 0.8; if (vIn > 1.5) reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1., 0.93, 0.8) * (0.08 + 0.75 * uLamps) * (0.55 + 0.45 * normalize(normal * mat3(viewMatrix)).y); } }`; // wnętrze pojazdu: bez słońca, w autobusie i tramwaju lampy w suficie

export function humanMaterial(tBones, tLook, rows, far = false) {
  const U = { tBones: { value: tBones }, tLook: { value: tLook }, uRows: { value: rows } }, vert = VERT(far);
  const m = new THREE.MeshLambertMaterial({ alphaToCoverage: !far }), d = new THREE.MeshDepthMaterial({ depthPacking: THREE.BasicDepthPacking });
  m.customProgramCacheKey = () => `ludzie${far}`; d.customProgramCacheKey = () => `ludzie-cien${far}`;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, { uTime: worldUniforms.uTime, uLamps: worldUniforms.uLamps });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${vert}`).replace('#include <beginnormal_vertex>', 'vec3 sP = human(position, normal, 0.); vec3 objectNormal = sN;').replace('#include <begin_vertex>', `vec3 transformed = sP; {${PAINT}}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uLamps;\n${FRAG_HEAD}`).replace('#include <color_fragment>', FRAG_COLOR).replace('#include <normal_fragment_maps>', FRAG_BUMP).replace('#include <lights_fragment_end>', FRAG_LIGHT);
  };
  d.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${vert}`).replace('#include <begin_vertex>', 'vec3 transformed = human(position, vec3(0., 1., 0.), 1.);'); };
  return { material: m, depth: d };
}

// Siatka z buforami instancji: iA = pozycja i kąt, iB = wiersze klatek, mieszanie, wzrost, iId = wiersz wyglądu, iFx = (0 ulica, 1 auto, 2 autobus lub tramwaj, do tego +4 obie dłonie zaciśnięte, +8 tylko prawa; przechył w prawo), iTurn = skręt głowy w lewo, pochylenie głowy, skręt tułowia w lewo.
const bodies = new Map();
export function humanMesh(woman, lod, mats, capacity) {
  const key = `${woman}${lod}`; if (!bodies.has(key)) bodies.set(key, buildBody(woman, lod));
  const src = bodies.get(key), g = new THREE.InstancedBufferGeometry(); g.index = src.index; for (const k in src.attributes) g.setAttribute(k, src.attributes[k]);
  const at = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(capacity * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
  const o = new THREE.Mesh(g, mats.material); o.iA = at('iA', 4); o.iB = at('iB', 4); o.iId = at('iId', 1); o.iFx = at('iFx', 2); o.iTurn = at('iTurn', 3); g.instanceCount = 0; o.customDepthMaterial = mats.depth; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.name = `ludzie ${woman ? 'k' : 'm'}${lod}`; return o;
}
export { SLOT, MAT };

// Cienie kontaktowe: trzy miękkie plamy na osobę (lewa stopa, prawa stopa, tułów) na podłożu. Stopy biorą położenie z kości, więc plama znika, gdy but idzie w górę.
export function contactMesh(capacity) {
  const g = new THREE.InstancedBufferGeometry(), P = [], I = []; for (let k = 0; k < 3; k++) { for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push(x, k, z); const o = k * 4; I.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const at = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
  const t = clipTexture(), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: { tBones: { value: t }, uRows: { value: t.image.height } },
    vertexShader: `attribute vec4 iA, iB; uniform sampler2D tBones; uniform float uRows; varying vec3 vQ; varying float vK;
      vec4 tx(float x, float row){ return textureLod(tBones, vec2((x + 0.5) / ${ROW}., row / uRows), 0.); }
      vec3 at(float b, vec3 p){ vec4 q = vec4(p, 1.); vec3 u = vec3(dot(tx(b * 3., iB.x), q), dot(tx(b * 3. + 1., iB.x), q), dot(tx(b * 3. + 2., iB.x), q)); if (iB.z > 0.004) u = mix(u, vec3(dot(tx(b * 3., iB.y), q), dot(tx(b * 3. + 1., iB.y), q), dot(tx(b * 3. + 2., iB.y), q)), iB.z); return u * iB.w; }
      void main(){ float k = position.y; vK = k; vec2 q = position.xz; vec3 c, h; vec2 d = vec2(1., 0.), r; float a;
        if (k < 1.5) { float s = k < 0.5 ? -1. : 1., b = k < 0.5 ? ${BONE.footL}. : ${BONE.footR}.; c = at(b, vec3(-0.045, 0., s * ${F(J.hipZ)})); h = at(b, vec3(0.155, 0., s * ${F(J.hipZ)})); d = h.xz - c.xz; float L = max(length(d), 1e-3); d /= L; float lo = min(c.y, h.y), up = max(c.y, h.y); a = 0.88 * smoothstep(0.10, 0.0, lo) * (1. - 0.45 * smoothstep(0.02, 0.14, up)); c = mix(c, h, up == h.y ? 0.5 - min(up * 2.5, 0.35) : 0.5 + min(up * 2.5, 0.35)); r = vec2(0.10 + L * 0.52, 0.135); }
        else { c = at(0., vec3(0.04, 0.95, 0.)); a = 0.50 * smoothstep(1.6, 0.5, c.y); r = vec2(0.46, 0.52); }
        vec2 o = c.xz + d * q.x * r.x + vec2(-d.y, d.x) * q.y * r.y; float s = sin(iA.w), n = cos(iA.w); vec4 V = viewMatrix * vec4(o.x * n - o.y * s + iA.x, iA.y + 0.006, o.x * s + o.y * n + iA.z, 1.); vQ = vec3(q, a * smoothstep(34., 22., -V.z)); gl_Position = projectionMatrix * V; }`,
    fragmentShader: `varying vec3 vQ; varying float vK; void main(){ float r = length(vQ.xy); if (r > 1.) discard; float f = 1. - r * r; gl_FragColor = vec4(0., 0., 0., vQ.z * f * (vK > 1.5 ? f : 0.35 + 0.65 * f)); }` });
  const o = new THREE.Mesh(g, m); o.iA = at('iA'); o.iB = at('iB'); g.instanceCount = 0; o.frustumCulled = false; o.renderOrder = -1; o.name = 'ludzie cienie stóp'; return o;
}

// Pojedyncza postać sterowana pozą z kodu (jeździec), z tą samą siatką i shaderem co tłum.
export class Solo {
  constructor(P, write) {
    this.data = new Float32Array(ROW * 4); this.tex = boneTexture(this.data, 1); const look = lookTexture(1), mats = humanMaterial(this.tex, look, 1); write(look, 0, P);
    this.mesh = humanMesh(P.woman, 0, mats, 1); this.mesh.geometry.instanceCount = 1; this.mesh.iB.array.set([0.5, 0.5, 0, P.tall]);
  }
  pose(P) { const j = solve(P, this.data), h = this.tex.image.data; for (let i = 0; i < h.length; i++) h[i] = THREE.DataUtils.toHalfFloat(this.data[i]); this.tex.needsUpdate = true; return j; }
}
