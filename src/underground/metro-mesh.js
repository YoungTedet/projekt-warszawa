// Klocki stacji metra: budowanie siatek w układzie (s, t) wzdłuż łuku i jeden wspólny materiał z wzorami liczonymi w shaderze.
import * as THREE from 'three';
import earcut from 'earcut';
import { CENTRUM_FRAME } from './metro-frame.js';
import { NOISE } from '../world/noise.js';
import { TEX, TEX_GLSL, texUniforms } from '../world/textures.js';
import { worldUniforms } from '../world/shared.js';

// Rodzaje powierzchni (trzecia liczba aTile); czwarta to parametr wzoru.
export const K = { plain: 0, granite: 1, tile: 2, stripes: 3, grid: 4, navy: 5, concrete: 6, steel: 7, glow: 8, dots: 9, ribs: 10, bed: 11, panel: 12, plaster: 13 };
const cache = new Map();
const col = (c) => { let v = cache.get(c); if (!v) cache.set(c, (v = new THREE.Color(c))); return v; };
const STEP = 6; // co tyle metrów łuk dostaje nowy przekrój

export class Mesh3 {
  constructor(frame = CENTRUM_FRAME) { this.f = frame; this.p = []; this.n = []; this.c = []; this.e = []; this.i = []; }
  get count() { return this.p.length / 3; }
  vert(x, y, z, n, c, u, v, k, a) { this.p.push(x, y, z); this.n.push(...n); this.c.push(c.r, c.g, c.b); this.e.push(u, v, k, a); return this.count - 1; }
  // Czworokąt o wierzchołkach w metrach świata; n = normalna, uv = cztery pary.
  quad(q, n, c, uv, k = 0, a = 0) {
    const C = col(c), b = this.count;
    q.forEach((p, i) => this.vert(p[0], p[1], p[2], n, C, uv[i][0], uv[i][1], k, a));
    const e = [0, 1, 2].map((i) => q[2][i] - q[0][i]), f = [0, 1, 2].map((i) => q[3][i] - q[1][i]); // przekątne: działają też dla trójkąta
    const w = (e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2];
    if (w > 0) this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); else this.i.push(b, b + 2, b + 1, b, b + 3, b + 2);
  }
  cuts(s0, s1) { const n = Math.max(1, Math.ceil(Math.abs(s1 - s0) / STEP)); return Array.from({ length: n + 1 }, (_, i) => s0 + ((s1 - s0) * i) / n); }
  // Pozioma płyta; up = 1 widziana z góry, −1 z dołu. y1: druga wysokość (pochylenie wzdłuż s).
  slab(s0, s1, t0, t1, y, c, k = 0, a = 0, up = 1, y1 = y) {
    const S = this.cuts(s0, s1);
    for (let i = 1; i < S.length; i++) {
      const p = S[i - 1], q = S[i], Yp = y + ((y1 - y) * (p - s0)) / (s1 - s0), Yq = y + ((y1 - y) * (q - s0)) / (s1 - s0), at = (s, t, h) => { const [x, z] = this.f.P(s, t); return [x, h, z]; };
      this.quad([at(p, t0, Yp), at(q, t0, Yq), at(q, t1, Yq), at(p, t1, Yp)], [0, up, 0], c, [[p, t0], [q, t0], [q, t1], [p, t1]], k, a);
    }
  }
  // Ściana równoległa do torów, face = ±1: strona rosnącego albo malejącego t. ya/yb: [dół, góra] na końcach.
  wallS(t, s0, s1, y0, y1, face, c, k = 0, a = 0, y0b = y0, y1b = y1) {
    const S = this.cuts(s0, s1), at = (s, h) => { const [x, z] = this.f.P(s, t); return [x, h, z]; }, m = (A, B, s) => A + ((B - A) * (s - s0)) / (s1 - s0);
    for (let i = 1; i < S.length; i++) { const p = S[i - 1], q = S[i], [nx, nz] = this.f.across((p + q) / 2); this.quad([at(p, m(y0, y0b, p)), at(q, m(y0, y0b, q)), at(q, m(y1, y1b, q)), at(p, m(y1, y1b, p))], [nx * face, 0, nz * face], c, [[p, m(y0, y0b, p)], [q, m(y0, y0b, q)], [q, m(y1, y1b, q)], [p, m(y1, y1b, p)]], k, a); }
  }
  wallT(s, t0, t1, y0, y1, face, c, k = 0, a = 0) {
    const at = (t, h) => { const [x, z] = this.f.P(s, t); return [x, h, z]; }, [nx, nz] = this.f.along(s);
    this.quad([at(t0, y0), at(t1, y0), at(t1, y1), at(t0, y1)], [nx * face, 0, nz * face], c, [[t0, y0], [t1, y0], [t1, y1], [t0, y1]], k, a);
  }
  // Ściana między dwoma punktami świata; n = normalna, wysokości osobno na obu końcach.
  wall(a, b, n, ya, yb, c, k = 0, p = 0) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), [s] = this.f.ST((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), [ax, az] = this.f.along(s), u = Math.abs(n[0] * ax + n[1] * az) > 0.7 ? 1 : 0, ua = this.f.ST(...a)[u], q = this.f.ST(...b)[u] > ua ? 1 : -1;
    this.quad([[a[0], ya[0], a[1]], [b[0], ya[1], b[1]], [b[0], yb[1], b[1]], [a[0], yb[0], a[1]]], [n[0], 0, n[1]], c, [[ua, ya[0]], [ua + q * L, ya[1]], [ua + q * L, yb[1]], [ua, yb[0]]], k, p);
  }
  box(s0, s1, t0, t1, y0, y1, c, k = 0, a = 0, { bottom = false, top = true } = {}) {
    this.wallS(t0, s0, s1, y0, y1, -1, c, k, a); this.wallS(t1, s0, s1, y0, y1, 1, c, k, a); this.wallT(s0, t0, t1, y0, y1, -1, c, k, a); this.wallT(s1, t0, t1, y0, y1, 1, c, k, a);
    if (top) this.slab(s0, s1, t0, t1, y1, c, k, a); if (bottom) this.slab(s0, s1, t0, t1, y0, c, k, a, -1);
  }
  // Wielokąt poziomy w metrach świata.
  area(ring, y, c, k = 0, a = 0, up = 1) {
    const C = col(c), b = this.count, flat = ring.flat(); for (const [x, z] of ring) { const [s, t] = this.f.ST(x, z); this.vert(x, y, z, [0, up, 0], C, s, t, k, a); }
    const T = earcut(flat); for (let i = 0; i < T.length; i += 3) { const [p, q, r] = [ring[T[i]], ring[T[i + 1]], ring[T[i + 2]]], cr = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); if (cr > 0 === up > 0) this.i.push(b + T[i], b + T[i + 2], b + T[i + 1]); else this.i.push(b + T[i], b + T[i + 1], b + T[i + 2]); }
  }
  // Walec pionowy; u = długość łuku, więc pasy i kafle zawijają się bez szwu, gdy obwód jest wielokrotnością wzoru.
  cyl(s, t, r, y0, y1, c, k = 0, a = 0, n = 20, cap = false) {
    const [x, z] = this.f.P(s, t), C = col(c), b = this.count, U = Math.round((2 * Math.PI * r) / 0.4) * 0.4; // parzysta liczba kafli po 20 cm, żeby pasy się zamykały
    for (let i = 0; i <= n; i++) { const q = (i / n) * Math.PI * 2, X = Math.cos(q), Z = Math.sin(q); for (const y of [y0, y1]) this.vert(x + X * r, y, z + Z * r, [X, 0, Z], C, (i / n) * U, y, k, a); }
    for (let i = 0; i < n; i++) { const p = b + i * 2; this.i.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); }
    if (cap) this.area(Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.28319) * r, z + Math.sin((i / n) * 6.28319) * r]), y1, c, 0, 0);
  }
  // Pręt między punktami świata [x, y, z] o przekroju sześciokątnym.
  bar(A, B, r, c, k = K.steel, n = 6) {
    const d = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize(), p = new THREE.Vector3().crossVectors(d, Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize(), q = new THREE.Vector3().crossVectors(d, p), C = col(c), b = this.count;
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, N = [p.x * Math.cos(a) + q.x * Math.sin(a), p.y * Math.cos(a) + q.y * Math.sin(a), p.z * Math.cos(a) + q.z * Math.sin(a)]; for (const E of [A, B]) this.vert(E[0] + N[0] * r, E[1] + N[1] * r, E[2] + N[2] * r, N, C, 0, 0, k, 0); }
    for (let i = 0; i < n; i++) { const e = b + i * 2; this.i.push(e, e + 2, e + 1, e + 1, e + 2, e + 3); }
  }
  at(s, t, y) { const [x, z] = this.f.P(s, t); return [x, y, z]; }
  build() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aTile', new THREE.Float32BufferAttribute(this.e, 4));
    g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}

// Wzory: każdy zanika z odległością do średniej barwy, żeby nie migotał.
const GLSL = /* glsl */`
varying vec4 vTile; varying vec3 vAt; uniform vec4 uAxis; uniform float uGlass;
float mHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float mNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mHash(i), mHash(i + vec2(1, 0)), f.x), mix(mHash(i + vec2(0, 1)), mHash(i + vec2(1, 1)), f.x), f.y); }
float mLine(float x, float h) { float w = max(fwidth(x), 1e-4), d = abs(fract(x + .5) - .5); return w > .6 ? 2. * h : clamp((h - d) / w + .5, 0., 1.) * min(1., 2. * h / w + .35); }
float mFade(vec2 p) { vec2 w = fwidth(p); return 1. - smoothstep(.3, .9, max(w.x, w.y)); }
vec3 mGlow = vec3(0.); float mGloss = 0., mGlaze = 0.; vec2 mTilt = vec2(0.);
vec3 mPaint(vec3 c) {
  int k = int(vTile.z + .5); vec2 p = vTile.xy, dx = dFdx(p), dy = dFdy(p); float a = vTile.w, tk = texOn(), px = max(length(dx), length(dy));
  if (k == 1) { // granit lastryko: ciemne i jasne ziarna, płyty 60 x 60; a = siła ziarna (0 = pełna)
    vec2 q = p * 62., r = p * 26.; float f = mFade(q), g = mFade(r);
    float n = (mHash(floor(q)) - .5) * .26 * f + (mNoise(r) - .5) * .34 * g + (mNoise(p * .55) - .5) * .1;
    c *= 1. + n * (a > 0. ? a : 1.); c = mix(c, c * .72, max(mLine(p.x / .6, .004), mLine(p.y / .6, .004)) * .5);
    // Zdjęcie granitu (Poly Haven), osobne przesunięcie na płytę; płyty różnią się tonem, środek przejścia jest wytarty, przy fugach i plamami zostaje brud.
    vec2 id = floor(p / .6), e = abs(fract(p / .6) - .5); float s = 1. - smoothstep(.10, .5, px), wear = mNoise(p * .38 + 5.), spot = mNoise(p * 2.3 + 11.) * mNoise(p * .9);
    if (tk > 0.) { vec4 t = texUnpack(textureGrad(tMat, vec3(p / 4.8, float(${TEX.lastryko})), dx / 4.8, dy / 4.8)); float q2 = tk * (a > 0. ? .5 + .5 * a : 1.); c *= mix(1., max(t.x, .55 + .45 * t.x), .75 * q2); mTilt = t.yz * .10 * q2 * s; wear = mix(wear, 1.25 - t.w, .5 * q2); }
    c *= mix(1., .90 + .20 * mHash(id + 3.), s); c *= 1. - .20 * smoothstep(.40, .5, max(e.x, e.y)) * s * (1. - .6 * wear); c *= .88 + .22 * wear; c = mix(c, c * vec3(.62, .58, .53), .45 * smoothstep(.40, .68, spot));
    mTilt += (vec2(mHash(id + 9.), mHash(id + 21.)) - .5) * .010; mGloss = .55 * (.55 + .45 * wear) * (1. - .7 * smoothstep(.34, .62, spot)); mGlaze = .75;
  } else if (k == 2) { // kafle z ciemną fugą; a = bok kafla
    // Szkliwiony kafel: każdy minimalnie inaczej pochylony i o innym tonie, wypukły przy brzegu; fuga matowa i ciemniejsza, brudniejsza przy podłodze.
    vec2 q = p / a, id = floor(q), e = fract(q) - .5; float f = mFade(q), g = max(mLine(q.x, .012), mLine(q.y, .012)), h1 = mHash(id), h2 = mHash(id + 31.);
    c *= 1. + ((h1 - .5) * .16 + (h2 > .94 ? -.10 : 0.)) * f + (mNoise(p * 34.) - .5) * .06 * mFade(p * 34.); c *= .93 + .14 * mNoise(p * .5 + 4.);
    if (tk > 0.) c *= mix(1., texWide(${TEX.beton}, p * .7, dx * .7, dy * .7).x, .16 * tk);
    c = mix(c, vec3(.13, .095, .07) * (.8 + .4 * mNoise(p * 3.)), g * .85); mTilt = ((vec2(h1, h2) - .5) * .05 + e * smoothstep(.36, .5, max(abs(e.x), abs(e.y))) * .35) * f; mGloss = .62 * (1. - .9 * g); mGlaze = 1.;
  } else if (k == 3) { // słup: pionowe pasy z kafli o dwóch barwach; a = 0 piaskowe, 1 ceglane, 2 żółtobrązowe
    vec2 q = p / vec2(.2, .3); float s = smoothstep(.3, .7, abs(fract(q.x * .5) - .5) * 2.);
    float m = mod(floor(q.x), 2.); vec3 d = a < .5 ? vec3(.30, .165, .075) : a < 1.5 ? vec3(.255, .098, .052) : vec3(.33, .135, .045);
    c = mix(mix(c, d, m), mix(c, d, .5), smoothstep(.4, 1.2, fwidth(q.x))); c *= 1. + (mHash(floor(q)) - .5) * .09 * mFade(q);
    c = mix(c, vec3(.13, .08, .05), max(mLine(q.x, .012), mLine(q.y, .012)) * .8); mTilt = (vec2(mHash(floor(q)), mHash(floor(q) + 31.)) - .5) * .05 * mFade(q); mGloss = .5 * (1. - .9 * max(mLine(q.x, .012), mLine(q.y, .012))); mGlaze = 1.;
  } else if (k == 4) { // raster sufitowy: kratownica 12 cm głęboka na 10 cm, nad nią świetlówki co a metrów
    vec3 v = normalize(vAt - cameraPosition); vec2 d = vec2(dot(v.xz, uAxis.xy), dot(v.xz, uAxis.zw)) / max(v.y, .05);
    vec2 q = p / .16, e = d * .12 / .16, h = fract(q) + e; float f = mFade(q * 1.4);
    vec2 cross = abs(floor(h)); float side = clamp(cross.x + cross.y, 0., 1.);
    float open = clamp(1. - abs(e.x) , 0., 1.) * clamp(1. - abs(e.y), 0., 1.); side = mix(1. - open, side, f);
    vec2 l = p + d * .35; vec2 g = vec2((fract(l.x / a + .5) - .5) * a, (fract(l.y / 2.4 + .5) - .5) * 2.4);
    float lamp = smoothstep(1.45, .35, abs(g.x)) * smoothstep(1.2, .25, abs(g.y)), rib = max(mLine(q.x, .035), mLine(q.y, .035));
    vec3 blade = c * (.40 + .62 * lamp), top = vec3(.02) + c * lamp * 1.0;
    c = mix(mix(top, blade * .75, side), blade, rib); mGlow += vec3(1., .93, .80) * lamp * (mix(1.7, .42, side) * (1. - rib) + .12);
  } else if (k == 5) { // granatowa farba na betonie, łuszcząca się
    float n = mNoise(p * vec2(1.7, .8)) * .6 + mNoise(p * vec2(7., 3.)) * .3 + mNoise(p * 23.) * .1 * mFade(p * 23.); c *= .3 + n * 1.15; c = mix(c, vec3(.055, .06, .085), smoothstep(.66, .8, n) * .6);
  } else if (k == 6) { float n = mNoise(p * 1.3) * .5 + mNoise(p * 7.) * .3 + mNoise(p * 40.) * .2 * mFade(p * 40.); c *= .82 + n * .36; c *= 1. - mLine(p.x / 1.2, .008) * .25; if (tk > 0.) c *= mix(1., texWide(${TEX['beton-zacieki']}, p, dx, dy).x, tk * .9); }
  else if (k == 7) { float n = mNoise(vec2(p.x * 3., p.y * 90.)); c *= .92 + .16 * n; if (tk > 0.) c *= mix(1., texWide(${TEX.stal}, p, dx, dy).x, tk * .7 * (1. - smoothstep(.004, .03, px))); mTilt = vec2(n - .5, 0.) * .06 * mFade(vec2(p.y * 90.)); mGloss = .8; }
  else if (k == 8) { mGlow += c * a; }
  else if (k == 9) { vec2 q = p / .1; float r = length(fract(q) - .5), f = mFade(q); c = mix(c, c * mix(.42, 1.12, step(r, .2)), smoothstep(.34, .24, r) * f); c *= 1. - .16 * (1. - f); }
  else if (k == 10) { float q = (a < .5 ? p.y : p.x) / .055, f = 1. - smoothstep(.3, .9, fwidth(q)); c *= mix(.9, .74 + .4 * smoothstep(.2, .45, abs(fract(q) - .5)), f); }
  else if (k == 11) { // podtorze; a = odległość osi toru od osi stacji (0 = bez podkładów)
    if (a > 0.) { float d = abs(abs(p.y) - a), q = p.x / .65, w = fwidth(q), sl = smoothstep(.22 + w, .18 - w, abs(fract(q) - .5)) * step(d, 1.18) * (1. - smoothstep(.3, .9, w));
      c = mix(c, vec3(.16, .15, .135) * (.8 + .4 * mHash(vec2(floor(q), 3.))), sl * .85); c *= 1. - .35 * smoothstep(.55, .1, d) * (.6 + .8 * mNoise(p * vec2(.4, 3.))); c = mix(c, c * vec3(1.25, .82, .60), .5 * smoothstep(.22, .04, abs(d - .72)));
      c *= 1. - .45 * smoothstep(1.25, 1.75, d); }
    float n = mNoise(p * 2.) * .5 + mNoise(p * 11.) * .5; c *= .6 + n * .8; if (tk > 0.) c *= mix(1., texWide(${TEX.tluczen}, p, dx, dy).x, tk); }
  else if (k == 12) { c *= 1. - .35 * max(mLine(p.x / a, .004), 0.) ; c *= .96 + .08 * mNoise(p * .8); if (uGlass > .5 && a < 1.4) { mGloss = .4 * (1. - .9 * mLine(p.x / a, .006)); mGlaze = .8; } }
  else if (k == 13) { // gładki tynk sufitowy: duże plamy tonu, zatarte pasma łączeń co ok. 3 m, kurz i delikatne ziarno
    float big = mNoise(p * .22 + 7.), mid = mNoise(p * .9 + 3.), near = 1. - smoothstep(.02, .10, px), bend = (mNoise(p * .6) - .5) * .10;
    c *= .88 + .16 * big + .06 * mid; c *= 1. - .05 * near * smoothstep(.10, .0, abs(fract(p.x / 3.1 + bend) - .5) * 3.1) + .04 * near * smoothstep(.02, .0, abs(fract(p.x / 3.1 + bend) - .5) * 3.1);
    c = mix(c, c * vec3(.86, .83, .78), .5 * smoothstep(.45, .85, big * .6 + mid * .4)); if (tk > 0.) c *= mix(1., texWide(${TEX.tynk}, p, dx, dy).x, tk * .45 * (1. - smoothstep(.006, .04, px))); mGloss = .04;
  }
  return c;
}`;
export function stationMaterial(frame = CENTRUM_FRAME) { // kierunki wzorów są uniformem, więc wszystkie stacje dzielą jeden program
  const m = new THREE.MeshLambertMaterial({ vertexColors: true }), [a, b] = frame.along(60), [c, d] = frame.across(60);
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, texUniforms); sh.uniforms.uGlass = worldUniforms.uGlass; sh.uniforms.uAxis = { value: new THREE.Vector4(a, b, c, d) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aTile; varying vec4 vTile; varying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTile = aTile; vAt = (modelMatrix * vec4(position, 1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${NOISE}\n${TEX_GLSL}\n${GLSL}`).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mPaint(diffuseColor.rgb);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += mGlow;').replace('#include <opaque_fragment>', `if (mGloss > 0.) { vec3 V = normalize(cameraPosition - vAt), N0 = normalize(kwN), T1 = abs(N0.y) > .5 ? vec3(1., 0., 0.) : vec3(-N0.z, 0., N0.x), N1 = normalize(N0 + T1 * mTilt.x + cross(N0, T1) * mTilt.y);
  float nv = clamp(abs(dot(V, N1)), 0., 1.), F = mGloss * (.02 + .98 * pow(1. - nv, 5.)); vec3 R = reflect(-V, N1);
  outgoingLight = mix(outgoingLight, outgoingLight / max(diffuseColor.rgb, vec3(.06)) * .30, F * .8 * step(.05, dot(diffuseColor.rgb, vec3(1.))));
  float px = length(fwidth(vAt)), near = 1. - smoothstep(.003, .014, px); // z daleka fuga i krawędź kafla są węższe niż piksel, więc połysk liczy się z gładkiej ściany i słabnie, inaczej iskrzy
  if (kwBelow(vAt)) { if (mGlaze > 0. && uGlass > .5 && abs(N0.y) < .5) { vec2 w = kwGlaze(vAt, reflect(-V, normalize(mix(N0, N1, near)))); outgoingLight += kwUCol.rgb * mGlaze * (w.x * 5.5 + w.y * .7) * min(.13 * mGloss + F, .34) * (.55 + .45 * near); }
  else outgoingLight += kwUCol.rgb * kwMirror(vAt, R, N0.y > .5 ? 3. : 1.6) * (.05 * mGloss + F) * 1.9; } }
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'metro'; m.name = 'metro'; return m;
}
