import * as THREE from 'three';
import { Kaluze, GLEBIA, RODZAJ, ZAPAS, SADZAWKA, wodotryski } from '../data/kaluze.js';
import { zamek } from '../obszar.js';
import { pads } from '../data/fountains.js';
import { NOISE } from './noise.js';
import { worldUniforms } from './shared.js';
import { GLASS_GLSL, bindGlass, glassUniforms } from './glass.js';

// Kałuże: jedna siatka na całe miasto, płasko na y = 0, rysowana po wszystkim, co zapisuje głębię, więc karta liczy tylko widoczne piksele.
// Woda nie ma własnej barwy: przyciemnia to, co pod nią (asfalt, kratkę, liście), i dokłada odbicie z glass.js (niebo, chmury, budynki z mapy wysokości).
// Ludzi, auta i lampy dokłada w odbiciu post.js z obrazu (ODBICIE w efekty.js) na podstawie tej samej listy zapisanej w teksturze.
const RINGS = 10, KROPLE = 900, SLADY = 140, G = 9.81, CELL = 8;
// Kręgi na wodzie: x, z, chwila, siła. Czyta je siatka wody i odbicie w post.js.
export const kregi = { value: Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, -99, 0)) };
export const kaluzeMapa = { tKal: { value: null }, tKalList: { value: null }, uKal: { value: new THREE.Vector4(0, 0, 1 / CELL, 0) }, uKregi: kregi, uTime: worldUniforms.uTime }; // uKal: róg siatki, 1/bok pola, włączone

// Nachylenie tafli: lekki wiatr i rozchodzące się kręgi po kole albo bucie.
export const FALE = `uniform vec4 uKregi[${RINGS}]; ${GLEBIA}
  vec2 kFala(vec2 p, float fine, float t){
    vec2 n = vec2(nVal(p * 2.3 + t * vec2(0.5, 0.32)) - 0.5, nVal(p * 2.3 + 31. - t * vec2(0.37, 0.46)) - 0.5) * 0.016 + vec2(nVal(p * 11. + t * vec2(1.3, 0.9)) - 0.5, nVal(p * 11. + 17. - t * vec2(1.1, 1.4)) - 0.5) * 0.010 * fine;
    for (int i = 0; i < ${RINGS}; i++) { vec4 k = uKregi[i]; float a = t - k.z; if (k.w <= 0. || a < 0. || a > 2.6) continue; vec2 d = p - k.xy; float l = length(d) + 1e-3, R = 0.12 + a * 0.62; if (l > R + 0.35) continue;
      n += d / l * cos((l - R) * 34.) * exp(-pow((l - R) / (0.10 + 0.16 * a), 2.)) * k.w * exp(-a * 1.7) * 0.17 * smoothstep(0.05, 0.14, l); }
    return n; }`;

const woda = bindGlass(new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
woda.customProgramCacheKey = () => 'kaluze-4';
woda.onBeforeCompile = (sh) => {
  glassUniforms(sh); sh.uniforms.uKregi = kregi; sh.uniforms.uTime = worldUniforms.uTime;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aKal; attribute vec2 aZiarno; attribute float aObrot; flat varying float kObrot; varying vec4 vKal; varying vec2 vZiarno; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nkObrot = aObrot; vKal = aKal; vZiarno = aZiarno; vP = position;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nflat varying float kObrot; varying vec4 vKal; varying vec2 vZiarno; varying vec3 vP; uniform float uNight, uTime; uniform vec3 uSkyTop, uSkyLow; ${NOISE} ${FALE} float kW = 0., kT = 1.; vec3 kB = vec3(0.);`)
    .replace('#include <lights_pars_begin>', `#include <lights_pars_begin>\n${GLASS_GLSL}`)
    .replace('#include <opaque_fragment>', `{ vec3 V = vP - cameraPosition; float dist = length(V), px = dist * 0.0012 / max(0.06, abs(V.y) / dist); V /= dist; float fine = 1. - smoothstep(0.02, 0.12, px);
        float d = kGlebia(vKal.xy, vKal.zw, vZiarno.x, vZiarno.y) - ((nFbm(vP.xz * 4.3) - 0.5) * 0.22 + (nVal(vP.xz * 21.) - 0.5) * 0.050 * fine); // brzeg poszarpany nierównością nawierzchni
        if (vZiarno.y < 0.5) d = min(d, vKal.y + 0.05);
        float mokro = smoothstep(-0.20, -0.02, d + (nVal(vP.xz * 9.) - 0.5) * 0.10), w = smoothstep(0., 0.012 + min(px, 0.2), d); if (mokro <= 0.) discard;
        vec2 dysze = vec2(0.); if (vZiarno.y > 3.5 && vZiarno.y < 5.5) { vec2 j = vKal.xy - floor(vKal.xy / 2.4 + 0.5) * 2.4; float l = length(j) + 1e-3, ca = cos(kObrot), sa = sin(kObrot); j *= cos(l * 17. - uTime * 9.) * exp(-l * 1.6) * 0.075 * fine / l; dysze = vec2(j.x * ca - j.y * sa, j.x * sa + j.y * ca); } // kręgi od strug wodotrysku; dysze co 2,4 m jak STEP w fountains.js
        vec2 f = (kFala(vP.xz, fine, uTime) + dysze) * smoothstep(0., 0.10, d) / (1. + dist * 0.03); vec3 N = normalize(vec3(-f.x, 1., -f.y)), R = reflect(V, N); R.y = abs(R.y); float c = clamp(-dot(V, N), 0., 1.), F = 0.10 + 0.90 * pow(1. - c, 3.5), open = 0.; vec3 s = vec3(0.); float gl = 0.;
        if (w > 0.) { s = gMirror(vP + vec3(0., 0.02, 0.), R, 0.0012, dist, F, open);
          #if NUM_DIR_LIGHTS > 0
            float z = max(dot(R, kwSunDir.xyz), 0.); if (z > 0.95 && kwSunDir.w < 0.5) { gl = (smoothstep(0.9995, 0.9999, z) + pow(z, 1400.) * 0.55 + pow(z, 160.) * 0.10) * kwLit * open; s += directionalLights[0].color * gl * 3.; }
          #endif
          if (kwSunDir.w > 0.3) { vec2 to = normalize(R.xz + 1e-4) * min(7.5 * length(R.xz) / max(R.y, 0.05), 60.), at = (vP.xz - kwBox.xy) * kwBox.zw; vec3 e = vec3(0.); for (int i = 0; i < 2; i++) { vec4 l = textureLod(kwLamp, at + to * (0.7 + 0.4 * float(i)) * kwBox.zw, 0.); float q = min(l.x * 0.24, 1.); e += q * q * q * kwTon(l.w / max(l.x, 1e-4)); } s += e * 0.8; } // latarnie
        }
        outgoingLight = s; float gleb = smoothstep(0.02, 0.34, d);
        kW = w * min(1., F * 1.25 + gl); kT = mix(1., 0.70, mokro); kT = mix(kT, (0.58 - 0.16 * gleb) * pow(1. - F, 0.6), w); kB = vec3(0.022, 0.019, 0.013) * w * gleb * (1. - F) * (1. - 0.75 * uNight); // drobny muł nad dnem
        float gone = smoothstep(260., 150., dist); kW *= gone; kB *= gone; kT = mix(1., kT, gone); }
      #include <opaque_fragment>`)
    .replace('#include <dithering_fragment>', 'gl_FragColor = vec4(gl_FragColor.rgb * kW + kB, kT);');
};

function siatka(list) {
  const p = [], a = [], s = [], o = [], idx = []; for (const q of list) {
    const c = Math.cos(q.a), n = Math.sin(q.a), U = q.L * ZAPAS + 0.25, V = q.W * ZAPAS + 0.25, v0 = q.k === RODZAJ.KRAWEZNIK ? 0 : -V, i = p.length / 3;
    for (const [u, v] of [[-U, v0], [U, v0], [U, V], [-U, V]]) { p.push(q.x + u * c - v * n, 0, q.z + u * n + v * c); a.push(u, v, q.L, q.W); s.push(q.s, q.k); o.push(q.a); } idx.push(i, i + 2, i + 1, i, i + 3, i + 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('aKal', new THREE.Float32BufferAttribute(a, 4)); g.setAttribute('aZiarno', new THREE.Float32BufferAttribute(s, 2)); g.setAttribute('aObrot', new THREE.Float32BufferAttribute(o, 1)); g.setIndex(idx); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, woda); m.renderOrder = -2; m.receiveShadow = true; m.name = 'kałuże'; return m;
}
function mapa(list, B) {
  const w = Math.ceil((B.maxX - B.minX) / CELL) + 1, h = Math.ceil((B.maxZ - B.minZ) / CELL) + 1, t = new Float32Array(w * h * 4), l = new Float32Array(list.length * 8);
  list.forEach((q, n) => {
    l.set([q.x, q.z, q.a, q.s, q.L, q.W, q.k, 0], n * 8); const R = Math.max(q.L, q.W) * ZAPAS; // w polu mieszczą się cztery numery
    for (let i = Math.floor((q.x - R - B.minX) / CELL); i <= Math.floor((q.x + R - B.minX) / CELL); i++) for (let j = Math.floor((q.z - R - B.minZ) / CELL); j <= Math.floor((q.z + R - B.minZ) / CELL); j++) { if (i < 0 || j < 0 || i >= w || j >= h) continue; const o = (j * w + i) * 4; for (let k = 0; k < 4; k++) if (!t[o + k]) { t[o + k] = n + 1; break; } }
  });
  const tex = (d, a, b) => { const x = new THREE.DataTexture(d, a, b, THREE.RGBAFormat, THREE.FloatType); x.needsUpdate = true; return x; };
  kaluzeMapa.tKal.value = tex(t, w, h); kaluzeMapa.tKalList.value = tex(l, 2, list.length); kaluzeMapa.uKal.value.set(B.minX, B.minZ, 1 / CELL, 1);
}

// Krople i strugi: czworokąt rozciągnięty wzdłuż toru lotu, wszystko liczy shader. aO: miejsce i chwila, aV: prędkość i wielkość (powyżej 0,05 m to kłąb mgły).
const krople = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: worldUniforms.uTime, uLamps: worldUniforms.uLamps, uSkyLow: worldUniforms.uSkyLow },
  vertexShader: `attribute vec4 aO, aV; uniform float uTime; varying vec2 vQ; varying float vA, vM;
    vec3 tor(float t){ float k = aV.w > 0.05 ? 3.2 : 1.1, e = (1. - exp(-k * t)) / k; return aO.xyz + vec3(aV.x * e, (aV.y + ${G} / k) * e - ${G} / k * t, aV.z * e); }
    void main(){ float t = uTime - aO.w; vec3 p = tor(t); bool mgla = aV.w > 0.05; float life = mgla ? 0.75 : 1.6; if (t < 0. || t > life || p.y < -0.02 || aV.w <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; }
      vec4 b = viewMatrix * vec4(p, 1.); if (mgla) { float s = aV.w * (1. + 3.2 * t); b.xy += vec2(position.x, position.y * 2. - 1.) * s; vA = 0.24 * (1. - t / life); }
      else { vec4 a = viewMatrix * vec4(tor(max(0., t - 0.013)), 1.); vec2 d = b.xy - a.xy; float l = length(d); d = l > 1e-4 ? d / l : vec2(0., 1.); float s = max(aV.w, -b.z * 0.0009); b.xy = mix(a.xy - d * s, b.xy + d * s, position.y) + vec2(-d.y, d.x) * position.x * s; vA = 0.50 * min(1., aV.w / s) * smoothstep(life, life * 0.6, t); }
      vQ = position.xy; vM = mgla ? 1. : 0.; vA *= smoothstep(80., 45., -b.z); gl_Position = projectionMatrix * b; }`,
  fragmentShader: `uniform float uLamps; uniform vec3 uSkyLow; varying vec2 vQ; varying float vA, vM;
    void main(){ vec2 q = vec2(vQ.x, vQ.y * 2. - 1.); float a = vM > 0.5 ? smoothstep(1., 0.1, length(q)) : (1. - q.x * q.x) * smoothstep(1., 0.7, abs(q.y)); if (a * vA < 0.004) discard; gl_FragColor = vec4(mix(mix(vec3(1.), uSkyLow, 0.55) * 0.80, vec3(0.34, 0.38, 0.40), uLamps), a * vA);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
// Mokre ślady kół: odcinki między kolejnymi miejscami, każdy to dwa ciemne paski. aA: początek i koniec, aK: pół rozstawu, pół szerokości, siła, chwila.
const slady = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uTime: worldUniforms.uTime },
  vertexShader: `attribute vec4 aA, aK; uniform float uTime; varying vec2 vS; varying vec3 vK;
    void main(){ float t = uTime - aK.w; if (t < 0. || t > 16. || aK.z <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; } vec2 d = aA.zw - aA.xy, n = vec2(-d.y, d.x) / max(length(d), 1e-3); float h = aK.x + aK.y + 0.02, s = position.x * h;
      vS = vec2(s, 0.); vK = vec3(aK.xy, aK.z * (1. - smoothstep(4., 16., t))); vec2 p = mix(aA.xy, aA.zw, position.y) + n * s; gl_Position = projectionMatrix * viewMatrix * vec4(p.x, 0., p.y, 1.); }`,
  fragmentShader: `varying vec2 vS; varying vec3 vK; void main(){ float w = fwidth(vS.x) + 0.004, a = 1. - smoothstep(vK.y - w, vK.y + w, abs(abs(vS.x) - vK.x)); if (a < 0.01) discard; gl_FragColor = vec4(0., 0., 0., 1. - 0.30 * a * vK.z); }`,
});
function pula(mat, n, names, order) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
  const at = names.map((k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }), m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = order; m.visible = false;
  let i = 0, dirty = false; const put = (...v) => { at.forEach((a, k) => a.array.set(v[k], i * 4)); i = (i + 1) % n; dirty = true; m.visible = true; }, flush = () => { if (dirty) { for (const a of at) a.needsUpdate = true; dirty = false; } }; return { m, put, flush };
}

// Rozbryzgi, kręgi, ślady i dźwięk; `opts`: { deska(k), kola(x, z, k), krok(k) } to dźwięki.
export class Woda {
  constructor(scene, city, dzwiek = {}) {
    this.map = new Kaluze([...(city.kaluze ?? []), ...wodotryski(pads(city)), ...(city.tiles && !zamek ? [SADZAWKA] : [])]); this.dz = dzwiek; this.t = 0; this.ring = 0; this.drops = pula(krople, KROPLE, ['aO', 'aV'], 3); this.marks = pula(slady, SLADY, ['aA', 'aK'], -1.9); this.trail = new Map(); this.last = -9; this.k = 0; this.mesh = null; this.quiet = new WeakMap();
    if (this.map.list.length) { mapa(this.map.list, city.bounds); this.mesh = siatka(this.map.list); scene.add(this.mesh); } scene.add(this.drops.m, this.marks.m);
  }
  get now() { return worldUniforms.uTime.value; }
  krag(x, z, k) { kregi.value[this.ring].set(x, z, this.now, k); this.ring = (this.ring + 1) % RINGS; }
  kropla(x, y, z, vx, vy, vz, r) { this.drops.put([x, y, z, this.now - Math.random() * 0.016], [vx, vy, vz, r]); this.last = this.now; }
  // Woda spod koła: dwie wachlarzowate strugi na boki i trochę do przodu. dir: jednostkowy kierunek jazdy, v: m/s, n: ile kropel, h: jak wysoko, side: 0 na obie strony, ±1 na jedną.
  strugi(x, z, dx, dz, v, n, h, side = 0) {
    for (let i = 0; i < n; i++) {
      const s = side && Math.random() < 0.8 ? side : Math.random() < 0.5 ? -1 : 1, u = Math.random(), plat = Math.random() < 0.65, a = plat ? 0.75 + 0.35 * u : 0.35 + 1.0 * Math.random(), f = v * (plat ? 0.20 + 0.34 * u : 0.15 + 0.45 * Math.random()), c = Math.cos(a) * f, b = Math.sin(a) * f * s; // plat: krople układają się w ciągłą płachtę wody
      this.kropla(x - dz * 0.05 * s, 0.02, z + dx * 0.05 * s, dx * c - dz * b, h * (plat ? 0.95 - 0.55 * u + 0.10 * Math.random() : 0.2 + 0.7 * Math.random()), dz * c + dx * b, 0.003 + 0.011 * Math.random() ** 2.5);
    }
  }
  mgla(x, z, dx, dz, v, n, h) { for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, b = s * v * (0.10 + 0.22 * Math.random()), c = v * (0.10 + 0.2 * Math.random()); this.kropla(x, 0.05, z, dx * c - dz * b, h * (0.3 + 0.5 * Math.random()), dz * c + dx * b, 0.052 + 0.05 * Math.random()); } }
  // Mokry ślad: kto wyjechał z wody, zostawia dwa paski, które słabną z drogą i schną po kilkunastu sekundach.
  slad(who, x, z, wet, gauge, wide, dry) {
    let q = this.trail.get(who); if (wet) { if (!q) this.trail.set(who, (q = { x, z, k: 1 })); q.k = 1; q.x = x; q.z = z; return; } if (!q) return;
    const d = Math.hypot(x - q.x, z - q.z); if (d > 4) { this.trail.delete(who); return; } if (d < 0.4) return; q.k *= Math.exp(-d / dry); this.marks.put([q.x, q.z, x, z], [gauge, wide, q.k, this.now]); this.last = this.now; q.x = x; q.z = z; if (q.k < 0.06) this.trail.delete(who);
  }
  // Deska: s = Skater. Zwraca głębokość wody pod kołami.
  deska(s, dt, on) {
    const roll = on && s.state === 'roll' && s.y < 0.06 && s.y > -0.05, d = roll ? this.map.at(s.x, s.z) : 0, fx = -Math.sin(s.dir), fz = -Math.cos(s.dir), v = Math.abs(s.v);
    if (d > 0.02 && v > 0.5) {
      const k = Math.min(1, v / 7), into = !this.in; this.in = true; if (into) { this.krag(s.x, s.z, 0.5 + 0.5 * k); this.strugi(s.x + fx * 0.3, s.z + fz * 0.3, fx, fz, v * 1.15, Math.round(50 + 130 * k), 1.0 + 2.2 * k); this.mgla(s.x + fx * 0.3, s.z + fz * 0.3, fx, fz, v, Math.round(6 + 14 * k), 1.1 + 1.3 * k); this.dz.deska?.(k); this.k = 0; }
      this.k += v * dt * (16 + 34 * k); const n = Math.floor(this.k); this.k -= n; this.strugi(s.x - fx * 0.3, s.z - fz * 0.3, fx, fz, v, n, 0.5 + 1.5 * k); this.dist = (this.dist ?? 0) + v * dt; if (this.dist > 0.55) { this.dist = 0; this.krag(s.x, s.z, 0.35 + 0.4 * k); }
    } else if (d <= 0) { if (this.in && roll) this.in = false; else if (!roll && s.state !== 'roll') this.in = false; }
    if (roll) this.slad('deska', s.x, s.z, d > 0.02, 0.085, 0.022, 7); else this.trail.delete('deska'); return d;
  }
  krok(x, z, k = 1) { const d = this.map.at(x, z); if (d <= 0.02) return false; this.krag(x, z, 0.5 * k); for (let i = 0; i < 9; i++) { const a = Math.random() * 6.283, v = 0.4 + 0.8 * Math.random(); this.kropla(x, 0.02, z, Math.cos(a) * v, 0.5 + 0.9 * k * Math.random(), Math.sin(a) * v, 0.003 + 0.005 * Math.random()); } this.dz.krok?.(k); return true; }
  auta(cars, me) {
    for (const c of cars) {
      if (c.away || c.y || !(c.v > 1.5) || Math.abs(c.fx - me.x) > 60 || Math.abs(c.fz - me.z) > 60) continue; const ux = Math.cos(c.ang), uz = Math.sin(c.ang), L = c.kind.length, W = (c.kind.width ?? 1.8) / 2 - 0.16, k = Math.min(1, c.v / 13); let wet = 0, st = this.quiet.get(c) ?? 0, now = 0;
      for (let i = 0; i < 4; i++) { const f = i < 2 ? L * 0.18 : L * 0.80, s = i % 2 ? W : -W, x = c.fx - ux * f - uz * s, z = c.fz - uz * f + ux * s; if (this.map.at(x, z) <= 0.02) continue; now |= 1 << i; wet = 1; if (st & (1 << i)) { if (Math.random() < 0.6) this.strugi(x, z, ux, uz, c.v * 0.7, 5, 0.5 + 1.6 * k, Math.sign(s)); continue; }
        this.strugi(x, z, ux, uz, c.v * 0.8, Math.round(30 + 70 * k), 0.8 + 3.2 * k, Math.sign(s)); this.mgla(x, z, ux, uz, c.v * 0.6, Math.round(5 + 14 * k), 1 + 1.8 * k); this.krag(x, z, 1); if (i < 2) this.dz.kola?.(x, z, k); }
      if (now !== st) this.quiet.set(c, now); this.slad(c, c.fx - ux * L * 0.8, c.fz - uz * L * 0.8, wet, W, 0.09, 9);
    }
  }
  update() { this.drops.flush(); this.marks.flush(); const old = this.now - this.last; if (old > 2) this.drops.m.visible = false; if (old > 17) this.marks.m.visible = false; }
}
