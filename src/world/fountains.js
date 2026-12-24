import * as THREE from 'three';
import earcut from 'earcut';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { fountains, pads, RIM, WATER, COPING, BOWL_BASE, BOWL_TOP } from '../data/fountains.js';
import { Carver } from '../landmarks/decor/rzezbiarz.js';
import { sweeper } from '../landmarks/decor/palac-rzezba.js';
import { paint } from './parts.js';
import { NOISE } from './noise.js';
import { TEX, TEX_GLSL, texUniforms } from './textures.js';
import { worldUniforms } from './shared.js';
import { inPolygon } from '../geo/polygon.js';

// Cztery siatki na całe miasto: kamień, tafle wody, ciągłe strugi i krople. Strugi i krople lecą po parabolach liczonych w shaderze.
// Wygląd według zdjęć w docs/referencje-zielen.md: oliwkowa woda z widocznym dnem, granitowa cembrowina, biała mgła pośrodku.
const G = 9.81, LIONS = [-71.3, -220.5]; // fontanna w Parku Świętokrzyskim: strugi biją z kamiennych łbów na cembrowinie
const water = new THREE.MeshLambertMaterial({ color: '#ffffff' });
water.customProgramCacheKey = () => 'woda-2';
water.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, { uTime: worldUniforms.uTime, uLamps: worldUniforms.uLamps, uSkyTop: worldUniforms.uSkyTop, uSkyLow: worldUniforms.uSkyLow });
  sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute vec4 aPool; varying vec4 vPool; varying vec3 vW;\nvoid main() { vPool = aPool; vW = position;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
    uniform float uTime, uLamps; uniform vec3 uSkyTop, uSkyLow; varying vec4 vPool; varying vec3 vW; ${NOISE}
    float wave(vec2 p, float fine){ return nVal(p * 1.3 + vec2(uTime * 0.42, -uTime * 0.31)) * 0.50 + nVal(p * 3.7 + vec2(-uTime * 0.8, uTime * 0.6)) * 0.22 + nVal(p * 9.5 + vec2(uTime * 1.3, uTime * 1.1)) * 0.085 * fine; }
    float web(vec2 p){ return 1. - abs(nVal(p) * 2. - 1.); }`)
    .replace('#include <color_fragment>', `
      vec3 wv = cameraPosition - vW; float wd = length(wv); wv /= wd; vec2 wp = vW.xz, wc = wp - vPool.xy; float wl = length(wc) + 1e-3, px = wd * 0.0016, fine = 1. - smoothstep(0.02, 0.09, px);
      float w0 = wave(wp, fine); vec2 rp = vec2(wave(wp + vec2(0.05, 0.), fine) - w0, wave(wp + vec2(0., 0.05), fine) - w0) * 20. * 0.16;
      if (vPool.w > 0.) rp += wc / wl * cos(wl * 6.5 - uTime * 6.) * exp(-max(0., wl - vPool.w) * 0.55) * 0.10 * smoothstep(0.12, 0.03, px); // kręgi od spadającej wody
      rp *= 1. / (1. + wd * 0.035); vec3 wn = normalize(vec3(-rp.x, 1., -rp.y));
      vec2 bed = wp - wv.xz / max(wv.y, 0.22) * 0.38 + rp * 0.5; float path = 0.5 / max(wv.y, 0.12), net = pow(web(bed * 1.9 + uTime * 0.22) * web(bed * 2.6 - uTime * 0.19 + 7.), 5.) * smoothstep(0.10, 0.02, px);
      vec3 floorC = mix(vec3(0.062, 0.070, 0.024), vec3(0.135, 0.130, 0.055), nFbm(bed * 0.8)) * (0.85 + 0.3 * nVal(bed * 7.) * fine) * (1. + 2.4 * net);
      floorC = mix(vec3(0.036, 0.046, 0.017), floorC, exp(-path * 0.62)); // mętna, zielonkawa woda gasi dno, gdy patrzy się płasko
      float froth = vPool.w > 0. ? smoothstep(0.30, 0.62, (nVal(wp * 5. - wc / wl * uTime * 1.6) * 0.6 + nVal(wp * 13. - uTime) * 0.4) * 1.25 * exp(-pow((wl - vPool.w * 0.75) / (vPool.w * 0.5), 2.))) : 0.;
      diffuseColor.rgb = mix(floorC, vec3(0.62, 0.66, 0.66), froth * 0.75);`)
    .replace('#include <opaque_fragment>', `vec3 wr = reflect(-wv, wn); float wf = 0.03 + 0.97 * pow(1. - max(dot(wn, wv), 0.), 5.);
      vec3 trees = mix(vec3(0.055, 0.075, 0.03), vec3(0.012, 0.018, 0.016), uLamps); // nad brzegiem odbijają się drzewa, dopiero wyżej niebo
      vec3 mirror = mix(trees, mix(uSkyLow, uSkyTop, smoothstep(0.15, 0.7, wr.y)) * (1. - 0.6 * uLamps), smoothstep(0.14, 0.40, wr.y + rp.y * 0.5));
      outgoingLight = mix(outgoingLight, mirror, min(0.55, wf) * (1. - 0.8 * froth));
      #if NUM_DIR_LIGHTS > 0
        if (kwSunDir.w < 0.5) outgoingLight += directionalLights[0].color * kwLit * min(1.2, pow(max(0., dot(wr, kwSunDir.xyz)), 420.) * 5.); // drobne iskry słońca zamiast jednej plamy
      #endif
      float edge = smoothstep(0.55, 1., wl / vPool.z); outgoingLight += uLamps * vec3(0.055, 0.080, 0.070) * (0.10 + 0.70 * edge * edge) * max(0., 0.9 + (rp.x + rp.y) * 1.2); // światło spod wody
      #include <opaque_fragment>`);
};
// Granit cembrowiny i łbów: ziarno z tekstury, spoiny co ok. 1,1 m i ciemny, mokry pas nad wodą. Żeliwo czasz (ciemny kolor wierzchołka) zostaje gładkie.
const granite = new THREE.MeshLambertMaterial({ vertexColors: true });
granite.customProgramCacheKey = () => 'cembrowina-1';
granite.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, texUniforms);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aRing; varying vec3 vRing, vW, vNo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRing = aRing; vW = position; vNo = normal;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vRing, vW, vNo; ${NOISE} ${TEX_GLSL}`).replace('#include <color_fragment>', `#include <color_fragment>
    { vec2 c = vW.xz - vRing.xy; float l = length(c), a = atan(c.y, c.x) * vRing.z; vec2 p = abs(vNo.y) > 0.6 ? vW.xz : vec2(abs(vNo.x) > abs(vNo.z) ? vW.z : vW.x, vW.y), dx = dFdx(p), dy = dFdy(p); float px = length(fwidth(vW)), tk = texOn();
      if (vColor.r > 0.12) { float k = 0.90 + 0.2 * nFbm(vW.xz * 1.1 + vW.y); if (tk > 0. && px < 0.05) k *= mix(1., texWide(${TEX.granit}, p, dx, dy).x, 0.75 * tk * (1. - smoothstep(0.012, 0.05, px)));
        float n = max(8., floor(6.2832 * vRing.z / 1.1)), q = fract(atan(c.y, c.x) / 6.2832 * n), e = min(q, 1. - q) * 6.2832 * vRing.z / n; if (l > vRing.z - 0.55 && vW.y < 0.51) k *= 1. - 0.45 * (1. - smoothstep(0.004, 0.006 + px, e)) * (1. - smoothstep(0.02, 0.06, px));
        k *= mix(0.55, 1., smoothstep(${WATER.toFixed(2)} + 0.01, ${WATER.toFixed(2)} + 0.07, vW.y + 0.02 * nVal(vW.xz * 6.)) + step(vRing.z - 0.2, l)); diffuseColor.rgb *= min(k, 1.4); } }`);
};
// Wodotrysk w posadzce: mokre, ciemne płyty pod cienką warstwą wody, przy brzegu kratka odpływu. Leży na y = 0 jak inne nawierzchnie, więc nie zapisuje głębi.
// aPad: x, z w osiach płyt, odległość od brzegu (m), miejsce wzdłuż brzegu (m).
const STEP = 2.4, GRATE = 0.24, WET_ORDER = -38.5, wet = new THREE.MeshLambertMaterial({ color: '#ffffff', depthWrite: false });
wet.customProgramCacheKey = () => 'wodotrysk-1';
wet.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, texUniforms, { uTime: worldUniforms.uTime, uLamps: worldUniforms.uLamps, uSkyTop: worldUniforms.uSkyTop, uSkyLow: worldUniforms.uSkyLow });
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aPad; varying vec4 vPad; varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPad = aPad; vW = position;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uTime, uLamps; uniform vec3 uSkyTop, uSkyLow; varying vec4 vPad; varying vec3 vW; ${NOISE} ${TEX_GLSL}
    float film(vec2 p){ return nVal(p * 2.1 + uTime * vec2(0.35, -0.28)) * 0.6 + nVal(p * 5.7 - uTime * vec2(0.6, 0.5)) * 0.25; }`)
    .replace('#include <color_fragment>', `
      vec3 pv = cameraPosition - vW; float pd = length(pv); pv /= pd; vec2 pp = vPad.xy, dx = dFdx(vW.xz), dy = dFdy(vW.xz); float px = max(length(dx), length(dy)), fine = 1. - smoothstep(0.02, 0.10, px);
      bool grate = vPad.z < ${GRATE.toFixed(2)}; vec2 cell = vec2(1.2, 0.6), sp = pp / cell; sp.x += 0.5 * mod(floor(sp.y), 2.); vec2 id = floor(sp), e = min(fract(sp), 1. - fract(sp)) * cell;
      float joint = (1. - smoothstep(0.004, 0.007 + px, min(e.x, e.y))) * (1. - smoothstep(0.03, 0.12, px)), grain = 0.86 + 0.28 * nFbm(vW.xz * 1.3);
      if (texOn() > 0. && px < 0.05) grain *= mix(1., texWide(${TEX.granit}, vW.xz, dx, dy).x, 0.8 * texOn() * (1. - smoothstep(0.012, 0.05, px)));
      vec3 slab = vec3(0.070, 0.073, 0.074) * (0.80 + 0.40 * nHash(id)) * grain * (1. - 0.6 * joint);
      vec2 jet = pp - floor(pp / ${STEP.toFixed(1)} + 0.5) * ${STEP.toFixed(1)}; float jl = length(jet) + 1e-3, splash = exp(-jl * 3.4) * smoothstep(0.45, 0.95, nVal(pp * 23. + uTime * 5.) * 0.6 + nVal(pp * 47. - uTime * 7.) * 0.5) * fine;
      slab = mix(slab, vec3(0.015), (1. - smoothstep(0.045, 0.05 + px, jl)) * fine); // dysza
      float bars = mix(0.55, smoothstep(0.30, 0.42, abs(fract(vPad.w / 0.034) - 0.5) * 2.), 1. - smoothstep(0.006, 0.016, px)), lip = max(smoothstep(0.03, 0.02, vPad.z), smoothstep(${(GRATE - 0.03).toFixed(2)}, ${(GRATE - 0.02).toFixed(2)}, vPad.z));
      diffuseColor.rgb = grate ? mix(vec3(0.012), vec3(0.17, 0.175, 0.18), max(bars, lip)) : mix(slab, vec3(0.50, 0.54, 0.55), splash * 0.45);
      float f0 = film(pp); vec2 rp = vec2(film(pp + vec2(0.06, 0.)) - f0, film(pp + vec2(0., 0.06)) - f0) * 0.55 * fine; rp += jet / jl * cos(jl * 17. - uTime * 9.) * exp(-jl * 1.5) * 0.045 * fine; // kręgi od spadających kropel`)
    .replace('#include <opaque_fragment>', `if (!grate) { vec3 wn = normalize(vec3(-rp.x, 1., -rp.y)), wr = reflect(-pv, wn); float fr = 0.05 + 0.95 * pow(1. - max(dot(wn, pv), 0.), 4.), pool = 0.55 + 0.45 * smoothstep(0.35, 0.60, nFbm(vW.xz * 0.45)); // woda stoi nierówno, więc odbija plamami
        vec3 around = mix(uSkyLow * 0.22 + vec3(0.02, 0.025, 0.015), vec3(0.014, 0.017, 0.016), uLamps), mirror = mix(around, mix(uSkyLow, uSkyTop, smoothstep(0.15, 0.7, wr.y)) * (1. - 0.6 * uLamps), smoothstep(0.16, 0.50, wr.y + (nFbm(vW.xz * 0.35) - 0.5) * 0.25 + rp.y)); // nisko odbijają się drzewa i domy, wyżej niebo
        outgoingLight = mix(outgoingLight, mirror, min(0.62, fr) * pool * (1. - 0.7 * splash));
        #if NUM_DIR_LIGHTS > 0
          if (kwSunDir.w < 0.5) outgoingLight += directionalLights[0].color * kwLit * min(1., pow(max(0., dot(wr, kwSunDir.xyz)), 300.) * 2.5) * pool;
        #endif
      }
      #include <opaque_fragment>`);
};
function padMesh(list) {
  const p = [], a = [];
  for (const f of list) {
    const c = Math.cos(f.angle), s = Math.sin(f.angle), n = f.ring.length, W = 0.4, unit = (i) => { const [ax, az] = f.ring[i % n], [bx, bz] = f.ring[(i + 1) % n], l = Math.hypot(bx - ax, bz - az); return [(bx - ax) / l, (bz - az) / l, l]; };
    const inner = f.ring.map(([x, z], i) => { const u = unit(i + n - 1), v = unit(i), k = W / Math.max(0.3, 1 + u[0] * v[0] + u[1] * v[1]); return [x - (u[1] + v[1]) * k, z + (u[0] + v[0]) * k]; }); // przesunięcie w głąb: pierścień ma dodatnie pole
    const put = ([x, z], d, along) => { const u = x - f.x, v = z - f.z; p.push(x, 0, z); a.push(u * c + v * s, -u * s + v * c, d, along); }, tri = (q) => { const [A, B, C] = q.map((k) => k[0]); if ((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 0) q.reverse(); q.forEach((k) => put(...k)); }; // trójkąt patrzy w górę
    let run = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = unit(i)[2], A = [f.ring[i], 0, run], B = [f.ring[j], 0, run + l], C = [inner[j], W, run + l], D = [inner[i], W, run]; tri([A, B, C]); tri([A, C, D]); run += l; }
    const idx = earcut(inner.flat()); for (let i = 0; i < idx.length; i += 3) tri([0, 1, 2].map((k) => [inner[idx[i + k]], W, 0])); f.inner = inner;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('aPad', new THREE.Float32BufferAttribute(a, 4));
  const m = new THREE.Mesh(g, wet); m.receiveShadow = true; return m;
}
const SHINE = 'mix(mix(vec3(1.), uSkyLow, 0.55) * 0.82, vec3(0.36, 0.42, 0.44), uLamps)', OUT = '#include <tonemapping_fragment>\n#include <colorspace_fragment>';
// aT: przesunięcie w czasie, czas lotu, powiększenie (1 = kropla, więcej = kłąb mgły).
const spray = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uTime: worldUniforms.uTime, uLamps: worldUniforms.uLamps, uSkyLow: worldUniforms.uSkyLow, uPx: { value: 760 } },
  vertexShader: `attribute vec3 aV, aT; uniform float uTime, uPx, uLamps; varying float vA;
    void main(){ float t = fract(uTime / aT.y + aT.x) * aT.y, k = t / aT.y; vec3 p = position + aV * t - vec3(0., ${(G / 2).toFixed(3)} * t * t, 0.); p.xz += vec2(sin(uTime * 0.7), cos(uTime * 0.5)) * 0.05 * t * t;
      vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; float s = uPx * (0.026 + 0.050 * k) * aT.z / max(0.5, -v.z); gl_PointSize = clamp(s, 1.4, aT.z > 1.5 ? 90. : 9.); vA = (aT.z > 1.5 ? mix(0.075, 0.040, uLamps) * sin(3.14159 * min(1., k + 0.08)) : mix(0.50, 0.22, k)) * min(1., s / 1.4) * smoothstep(90., 60., -v.z); }`,
  fragmentShader: `uniform float uLamps; uniform vec3 uSkyLow; varying float vA;
    void main(){ float d = length(gl_PointCoord - 0.5) * 2.; if (d > 1.) discard; gl_FragColor = vec4(${SHINE}, vA * (1. - d * d));
      ${OUT}
    }`,
});
// Struga: wstęga zwrócona do kamery. aS: strona, ułamek lotu, czas lotu, ziarno. Przy dyszy zwarta, dalej się rwie.
const stream = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: worldUniforms.uTime, uLamps: worldUniforms.uLamps, uSkyLow: worldUniforms.uSkyLow },
  vertexShader: `attribute vec3 aV; attribute vec4 aS; varying vec4 vS; varying float vFar;
    void main(){ float t = aS.y * aS.z; vec3 v = aV - vec3(0., ${G.toFixed(2)} * t, 0.), p = position + aV * t - vec3(0., ${(G / 2).toFixed(3)} * t * t, 0.), e = p - cameraPosition; float d = length(e);
      p += normalize(cross(v, e)) * aS.x * max(mix(0.030, 0.17, aS.y), d * 0.0011); vS = vec4(aS.x, aS.y, t * length(aV), aS.w); vFar = smoothstep(110., 70., d); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
  fragmentShader: `uniform float uTime, uLamps; uniform vec3 uSkyLow; varying vec4 vS; varying float vFar; ${NOISE}
    void main(){ float k = vS.y, n = nVal(vec2(vS.z * 2.6 - uTime * 17. + vS.w, vS.x * 1.6 + vS.w)) * 0.6 + nVal(vec2(vS.z * 9. - uTime * 60., vS.x * 4. + vS.w)) * 0.4;
      float a = (1. - vS.x * vS.x) * mix(0.90, 0.55, k) * smoothstep(k * 0.62 - 0.12, k * 0.62 + 0.22, n) * vFar; if (a < 0.01) discard; gl_FragColor = vec4(${SHINE} * (0.86 + 0.2 * n), a);
      ${OUT}
    }`,
});
// Kamienny łeb lwa na cembrowinie (zdjęcia 2 i 3 z parku), ok. 0,7 m długości. Kształt to obwiednia elipsoid widzianych ze środka głowy: x, y, z środka i trzy promienie; −x to pysk.
const LION = [
  [-0.05, 0.08, 0, 0.46, 0.46, 0.44], [0.16, 0.08, 0, 0.36, 0.80, 0.78], [0.42, 0.00, 0, 0.56, 0.66, 0.68],   // czaszka, kryza wokół twarzy, tył grzywy
  [-0.46, 0.03, 0, 0.36, 0.23, 0.30], [-0.76, 0.17, 0, 0.09, 0.08, 0.13], [-0.46, 0.22, 0, 0.36, 0.12, 0.11], // górna szczęka, nos, grzbiet nosa
  [-0.66, 0.00, 0.14, 0.17, 0.15, 0.16], [-0.66, 0.00, -0.14, 0.17, 0.15, 0.16],                              // poduszki pyska
  [-0.40, -0.40, 0, 0.34, 0.14, 0.24], [-0.16, -0.12, 0.30, 0.28, 0.26, 0.20], [-0.16, -0.12, -0.30, 0.28, 0.26, 0.20], // żuchwa, policzki
  [-0.36, 0.37, 0.20, 0.14, 0.07, 0.15], [-0.36, 0.37, -0.20, 0.14, 0.07, 0.15],                              // łuki brwiowe
  [0.02, 0.60, 0.42, 0.10, 0.17, 0.15], [0.02, 0.60, -0.42, 0.10, 0.17, 0.15],                                // uszy schowane w grzywie
];
let headGeo;
function headShape() {
  if (headGeo) return headGeo;
  const raw = new THREE.IcosahedronGeometry(1, 14); raw.deleteAttribute('uv'); raw.deleteAttribute('normal');
  const g = mergeVertices(raw, 1e-4), p = g.attributes.position, v = new THREE.Vector3(), tone = [], bell = (d, w) => Math.exp(-(d * d) / (w * w)), step = THREE.MathUtils.smoothstep;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize(); let sum = 0;
    for (const [cx, cy, cz, a, b, c] of LION) { // dalszy punkt przecięcia promienia z elipsoidą, łączenie miękkim maksimum
      const A = (v.x / a) ** 2 + (v.y / b) ** 2 + (v.z / c) ** 2, B = (v.x * cx) / (a * a) + (v.y * cy) / (b * b) + (v.z * cz) / (c * c), C = (cx / a) ** 2 + (cy / b) ** 2 + (cz / c) ** 2 - 1, D = B * B - A * C;
      if (D > 0) sum += Math.exp(((B + Math.sqrt(D)) / A) * 26);
    }
    let t = sum > 0 ? Math.log(sum) / 26 : 0.3, dark = 1; const x = v.x * t, y = v.y * t, z = v.z * t, az = Math.abs(z), side = Math.hypot(y - 0.05, z);
    const eye = bell(Math.hypot((x + 0.42) * 0.8, y - 0.25, az - 0.20), 0.085), jaws = bell(y + 0.17 - 0.25 * (x + 0.4), 0.085) * step(-x, 0.22, 0.42) * (1 - step(az, 0.20, 0.30));
    t -= 0.075 * eye; t += 0.040 * bell(Math.hypot(x + 0.43, y - 0.245, az - 0.20), 0.042); dark *= 1 - 0.55 * eye;    // oczodoły i gałki
    t -= 0.24 * jaws; dark *= 1 - 0.70 * jaws;                                                                          // otwarta paszcza
    const nose = bell(Math.hypot(x + 0.83, y - 0.13, az - 0.065), 0.035), split = bell(z, 0.022) * step(-x, 0.62, 0.74) * (y < 0.1 && y > -0.14 ? 1 : 0); t -= 0.035 * nose + 0.03 * split; dark *= 1 - 0.6 * nose - 0.4 * split;
    const mane = step(side, 0.40, 0.56) * step(x, -0.24, -0.04) + step(x, 0.16, 0.34) * (1 - step(side, 0.40, 0.56)), a = Math.atan2(z, y - 0.05), run = side + x * 0.9;                       // pukle biegną od twarzy na zewnątrz i do tyłu
    const lock = 0.72 * Math.sin(a * 15 + 2.4 * Math.sin(run * 5.5 + a * 2)) + 0.45 * (1 - step(x, 0.05, 0.35)) * Math.sin(a * 27 - 2 * Math.sin(run * 8 + a * 3)); t += Math.min(1, mane) * 0.046 * lock * step(side, 0.06, 0.30); dark *= 1 - 0.50 * Math.min(1, mane) * step(-lock, 0.05, 0.9);
    p.setXYZ(i, v.x * t, v.y * t, v.z * t); tone.push(dark);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(tone.flatMap((k) => [0.56 * k, 0.515 * k, 0.45 * k]), 3)); g.computeVertexNormals();
  return (headGeo = g);
}
function lion(x, z, a) {
  const g = headShape().clone(), p = g.attributes.position, c = Math.cos(a), s = Math.sin(a);
  for (let i = 0; i < p.count; i++) { const X = p.getX(i) * 0.46, Y = Math.max(-0.03, p.getY(i) * 0.40 + 0.25), Z = p.getZ(i) * 0.40; p.setXYZ(i, x + X * c - Z * s, RIM + Y, z + X * s + Z * c); }
  g.computeVertexNormals(); return g.toNonIndexed();
}

// Fontanna sprzed Pałacu Kultury (zdjęcie z 23.09.2026, docs/referencje-palac.md): cokół, cztery klęczące figury, żłobkowana czasza i trzon z mniejszą czaszą; szczyt ok. 5,4 m.
function bowlFountain(f) {
  const c = new Carver({ x: f.x, z: f.z, angle: 25 }), { sweep, limb } = sweeper(c), IRON = 0x343836, STONE = 0x9f9a8c, RING = 0xb0a996, Q = f.r, T = Math.PI * 2, B = BOWL_BASE, y0 = BOWL_TOP;
  c.lathe(0, 0, [[Q + 0.1, 0], [Q + 0.1, 0.1], [Q + 0.02, 0.14], [Q + 0.02, 0.3], [Q + 0.09, 0.35], [Q + 0.12, 0.42], [Q + 0.09, 0.49], [Q, 0.53], [Q - 0.36, 0.53], [Q - 0.43, 0.49], [Q - 0.43, 0.24]], 72, RING); // profilowana cembrowina
  c.box(-B * 0.92, B * 0.92, -B * 0.92, B * 0.92, 0.1, y0 - 0.32, STONE); c.box(-B * 0.8, B * 0.8, -B * 0.8, B * 0.8, y0 - 0.32, y0 - 0.12, STONE); c.box(-B * 0.64, B * 0.64, -B * 0.64, B * 0.64, y0 - 0.12, y0, IRON);
  c.lathe(0, 0, [[0.42, y0], [0.3, y0 + 0.2], [0.24, y0 + 0.7], [0.3, y0 + 1.1], [0.62, y0 + 1.25]], 16, IRON);
  sweep([[0.6, 2.2], [1.0, 2.36], [1.18, 2.62], [1.22, 2.8]].map(([r, y]) => [0, y, 0, r, r]), IRON, 96, 0.035, 24); // żłobkowany spód
  c.lathe(0, 0, [[1.2, 2.78], [1.55, 2.86], [1.86, 2.98], [1.92, 3.04], [1.9, 3.1], [1.82, 3.1], [1.4, 3.02], [0.5, 2.96]], 48, IRON);
  for (let i = 0; i < 64; i++) { const a = (i / 64) * T, b = a + 0.05; c.bar([Math.cos(a) * 1.8, 3.11, Math.sin(a) * 1.8], [Math.cos(b) * 1.94, 3.06, Math.sin(b) * 1.94], 0.05, IRON); }
  c.lathe(0, 0, [[0.4, 2.96], [0.24, 3.15], [0.2, 3.5], [0.26, 3.65], [0.15, 3.8], [0.14, 4.35], [0.22, 4.55], [0.4, 4.66], [0.42, 4.74], [0.32, 4.74], [0.12, 4.78], [0.1, 5], [0.22, 5.08], [0.22, 5.13], [0.09, 5.16], [0.1, 5.28], [0, 5.36]], 18, IRON);
  for (let i = 0; i < 4; i++) { // klęcząca postać z ogonem, podpiera czaszę uniesionymi ramionami
    const a = (i / 4) * T + T / 8, x = Math.cos(a), z = Math.sin(a), at = (r, y, s = 0) => [x * r - z * s, y, z * r + x * s];
    sweep([[0.72, y0, 0.12], [0.74, y0 + 0.12, 0.22], [0.66, y0 + 0.4, 0.17], [0.62, y0 + 0.62, 0.2], [0.6, y0 + 0.78, 0.15], [0.62, y0 + 0.86, 0.06], [0.63, y0 + 0.92, 0.1], [0.64, y0 + 1.04, 0.1], [0.63, y0 + 1.13, 0.02]].map(([r, y, q]) => { const [u, , v] = at(r, 0); return [u, y, v, q, q]; }), IRON, 14, 0.02, 5);
    for (const s of [-1, 1]) { limb(at(0.62, y0 + 0.74, s * 0.15), at(0.78, y0 + 0.98, s * 0.3), 0.06, 0.05, IRON); limb(at(0.78, y0 + 0.98, s * 0.3), at(0.95, y0 + 1.32, s * 0.2), 0.05, 0.045, IRON); }
    limb(at(0.74, y0 + 0.12), at(0.86, y0 + 0.1, 0.42), 0.15, 0.09, IRON); limb(at(0.86, y0 + 0.1, 0.42), at(0.98, y0 + 0.28, 0.66), 0.08, 0.03, IRON);
  }
  const g = c.mb.build().toNonIndexed(); g.deleteAttribute('aWall'); return g;
}

export function buildFountains(city) {
  const list = fountains(city), flat0 = pads(city); if (!list.length) return [];
  const stone = [], pools = [], P = [], V = [], T = [], S = { p: [], v: [], s: [], i: [] };
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const jet = (x, y, z, vx, vy, vz, m, spread, low = WATER, size = 1) => { const life = (vy + Math.sqrt(vy * vy + 2 * G * (y - low))) / G; for (let i = 0; i < m; i++) { P.push(x, y, z); V.push(vx + (rnd() - 0.5) * spread, vy * (0.93 + rnd() * 0.1), vz + (rnd() - 0.5) * spread); T.push(rnd(), life * (0.96 + rnd() * 0.05), size); } };
  const flow = (x, y, z, vx, vy, vz, low = WATER) => { const life = (vy + Math.sqrt(vy * vy + 2 * G * (y - low))) / G, N = 26, base = S.p.length / 3, w = rnd() * 50; for (let k = 0; k <= N; k++) for (const q of [-1, 1]) { S.p.push(x, y, z); S.v.push(vx, vy, vz); S.s.push(q, k / N, life, w); if (k < N && q > 0) { const o = base + 2 * k; S.i.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } } };
  for (const f of list) {
    const from = stone.length, lions = Math.hypot(f.x - LIONS[0], f.z - LIONS[1]) < 3;
    const shift = (d) => f.ring.map(([x, z]) => { const l = Math.hypot(x - f.x, z - f.z) || 1, k = Math.max(0.3, (l - d) / l); return [f.x + (x - f.x) * k, f.z + (z - f.z) * k]; });
    const inner = f.ring.map(([x, z]) => { const d = Math.hypot(x - f.x, z - f.z) || 1, k = Math.max(0.3, (d - COPING) / d); return [f.x + (x - f.x) * k, f.z + (z - f.z) * k]; });
    const p = [], quad = (a, b, y0, y1, c = a, d = b) => p.push(a[0], y0, a[1], c[0], y1, c[1], b[0], y0, b[1], b[0], y0, b[1], c[0], y1, c[1], d[0], y1, d[1]);
    const n = f.ring.length, rows = [[0, 0], [0, 0.40], [0.035, 0.465], [0.10, RIM], [COPING - 0.11, RIM], [COPING - 0.03, 0.46], [COPING, 0.39], [COPING, WATER - 0.1]].map(([d, y]) => ({ at: shift(d), y })); // zaokrąglone krawędzie kamienia
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = f.ring[i], b = f.ring[j]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-3) continue;
      for (let k = 1; k < rows.length; k++) quad(rows[k - 1].at[i], rows[k - 1].at[j], rows[k - 1].y, rows[k].y, rows[k].at[i], rows[k].at[j]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); stone.push(paint(g, 0.56, 0.54, 0.50));
    // dysza na środku i niski talerz przy większych basenach
    const big = f.r > 3.5 && !f.bowl; if (f.bowl) stone.push(bowlFountain(f));
    if (lions) for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * Math.PI * 2; stone.push(lion(f.x + Math.cos(a) * (f.r - 0.23), f.z + Math.sin(a) * (f.r - 0.23), a)); }
    if (big && !lions) { const c = new THREE.CylinderGeometry(f.r * 0.16, f.r * 0.09, 0.5, 20).translate(f.x, WATER + 0.2, f.z).toNonIndexed(); c.deleteAttribute('uv'); stone.push(paint(c, 0.52, 0.50, 0.47)); }
    for (let i = from; i < stone.length; i++) stone[i].setAttribute('aRing', new THREE.Float32BufferAttribute(Array.from({ length: stone[i].attributes.position.count * 3 }, (_, k) => [f.x, f.z, f.r][k % 3]), 3));
    const flat = inner.flat(), idx = earcut(flat), w = []; for (let i = 0; i < idx.length; i += 3) for (const k of [idx[i], idx[i + 2], idx[i + 1]]) w.push(flat[k * 2], WATER, flat[k * 2 + 1]);
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(w, 3));
    // kolejność z earcut bywa różna: tafla ma patrzeć w górę
    if ((w[3] - w[0]) * (w[8] - w[2]) - (w[5] - w[2]) * (w[6] - w[0]) > 0) for (let i = 0; i < w.length; i += 9) for (let k = 0; k < 3; k++) { const q = wg.attributes.position.array, t = q[i + 3 + k]; q[i + 3 + k] = q[i + 6 + k]; q[i + 6 + k] = t; }
    wg.setAttribute('normal', new THREE.Float32BufferAttribute(w.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); wg.setAttribute('aPool', new THREE.Float32BufferAttribute(Array.from({ length: (w.length / 3) * 4 }, (_, i) => [f.x, f.z, f.r, f.bowl ? 2.1 : lions ? 2.4 : big ? f.r * 0.12 : 0.5][i % 4]), 4)); pools.push(wg);
    if (lions) { // dwanaście strug (liczba oszacowana) spotyka się w białym obłoku pośrodku
      for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), vy = 6.6, y = RIM + 0.17, life = (vy + Math.sqrt(vy * vy + 2 * G * (y - WATER))) / G, v = (f.r - 2.9) / life; flow(f.x + c * (f.r - 0.56), y, f.z + s * (f.r - 0.56), -c * v, vy, -s * v); jet(f.x + c * (f.r - 0.56), y, f.z + s * (f.r - 0.56), -c * v, vy, -s * v, 70, 0.45); }
      jet(f.x, WATER, f.z, 0, 8.2, 0, 1000, 2.8); jet(f.x, WATER, f.z, 0, 7.4, 0, 260, 2.3, WATER, 12); jet(f.x, WATER, f.z, 0, 5.4, 0, 300, 4.2, WATER, 15); jet(f.x, WATER, f.z, 0, 3.2, 0, 180, 7.5, WATER, 14);
      continue;
    }
    if (f.bowl) { // woda spływa z krawędzi czasz, w dużej czaszy bije wieniec małych strug, a figury plują łukiem do basenu
      const ring = (n, r, y, out, vy, m, spread, low) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.2, x = Math.cos(a), z = Math.sin(a); jet(f.x + x * r, y, f.z + z * r, x * out, vy, z * out, m, spread, low); } };
      ring(72, 1.93, 3.04, 0.12, 0.05, 26, 0.1); ring(12, 0.42, 4.7, 0.1, 0.05, 26, 0.1, 3.05); ring(10, 0.62, 3.1, 0, 4.1, 90, 0.18, 3.05); ring(4, 1, BOWL_TOP + 0.35, 1.9, 2.1, 120, 0.12);
      continue;
    }
    const up = Math.min(7.6, 3.2 + f.r * 0.45); jet(f.x, WATER + (big ? 0.5 : 0.1), f.z, 0, up, 0, big ? 1300 : 420, 0.75);
    const m = big ? Math.round(f.r * 2.2) + 4 : 0, R = f.r - 1.1; // wieniec strug od brzegu do środka
    for (let i = 0; i < m; i++) { const a = (i / m) * Math.PI * 2, vy = 4.1, life = (2 * vy) / G, v = (R * 0.62) / life; const at = [f.x + Math.cos(a) * R, WATER + 0.05, f.z + Math.sin(a) * R, -Math.cos(a) * v, vy, -Math.sin(a) * v]; flow(...at); jet(...at, 40, 0.22); }
  }
  const floor = flat0.length ? padMesh(flat0) : null;
  for (const f of flat0) { // niskie strumienie z posadzki, co STEP metrów, niższe przy brzegu
    const c = Math.cos(f.angle), s = Math.sin(f.angle);
    for (let i = -6; i <= 6; i++) for (let j = -4; j <= 4; j++) {
      const u = i * STEP, v = j * STEP, x = f.x + u * c - v * s, z = f.z + u * s + v * c; if (![[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].every(([a, b]) => inPolygon(x + a, z + b, [f.inner]))) continue;
      const vy = 3.1 + 1.3 * Math.exp(-(u * u) / 40) + 0.3 * rnd(), w = rnd() * 6.283, vx = Math.cos(w) * 0.12, vz = Math.sin(w) * 0.12; flow(x, 0.02, z, vx, vy, vz, 0); jet(x, 0.02, z, vx, vy, vz, 46, 0.42, 0);
    }
  }
  const rim = new THREE.Mesh(mergeGeometries(stone), granite); rim.castShadow = rim.receiveShadow = true;
  const pool = new THREE.Mesh(mergeGeometries(pools), water); pool.receiveShadow = true;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aV', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 3));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...[0, 3, 0]), 1e4);
  const drops = new THREE.Points(g, spray); drops.renderOrder = 7;
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(S.p, 3)); b.setAttribute('aV', new THREE.Float32BufferAttribute(S.v, 3)); b.setAttribute('aS', new THREE.Float32BufferAttribute(S.s, 4)); b.setIndex(S.i); b.boundingSphere = g.boundingSphere;
  const flows = new THREE.Mesh(b, stream); flows.renderOrder = 7; flows.visible = S.i.length > 0;
  const out = [rim, pool, flows, drops]; if (floor) { floor.renderOrder = WET_ORDER; out.push(floor); } out.forEach((o) => { o.name = 'fontanny'; o.matrixAutoUpdate = false; }); return out;
}
