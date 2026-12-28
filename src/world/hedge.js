import * as THREE from 'three';
import { NOISE } from './noise.js';
import { worldUniforms } from './shared.js';
import { foliageAtlas, tileUV, TILE } from './flowers-atlas.js';

// Żywopłoty i rośliny w donicach: ciemny, zaokrąglony rdzeń z nierówną powierzchnią, a na nim karty z drobnymi liśćmi.
const hash = (a, b, c = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return s - Math.floor(s); };
const smooth = (x, z, k) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), h = (a, b) => hash(a, b, k); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
const [U0, V0, U1, V1] = tileUV(TILE.krzew);

class Leaves {
  constructor() { this.p = []; this.n = []; this.uv = []; this.l = []; this.i = []; }
  vert(p, n, u, v, ao, hue) { this.p.push(...p); this.n.push(...n); this.uv.push(u, v); this.l.push(ao, hue); return this.p.length / 3 - 1; }
  card(p, n, size, seed, ao) { // karta prawie styczna do powierzchni krzewu, przechylona losowo
    const t = (k) => hash(seed, p[0], k) - 0.5, q = new THREE.Vector3(n[0] + t(1) * 1.1, n[1] + t(2) * 1.1, n[2] + t(3) * 1.1).normalize(), a = new THREE.Vector3(0, 1, 0).cross(q); if (a.lengthSq() < 0.01) a.set(1, 0, 0); a.normalize();
    const b = new THREE.Vector3().crossVectors(q, a), r = hash(seed, p[2], 4) * 6.283, c = Math.cos(r) * size / 2, s = Math.sin(r) * size / 2, hue = hash(seed, p[0] + p[2], 5), id = [];
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const u = i * c - j * s, v = i * s + j * c; id.push(this.vert([p[0] + a.x * u + b.x * v, Math.max(0.03, p[1] + a.y * u + b.y * v), p[2] + a.z * u + b.z * v], n, i < 0 ? U0 : U1, j < 0 ? V0 : V1, ao, hue)); }
    this.i.push(id[0], id[1], id[2], id[0], id[2], id[3]);
  }
  build(count = this.i.length) {
    const g = new THREE.BufferGeometry(), set = (k, d, m) => g.setAttribute(k, new THREE.Float32BufferAttribute(d, m)); set('position', this.p, 3); set('normal', this.n, 3); set('uv', this.uv, 2); set('aLeaf', this.l, 2); g.setIndex(this.i.slice(0, count)); g.computeBoundingSphere(); return g;
  }
}

const material = new THREE.MeshLambertMaterial({ alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide });
material.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, { uTime: worldUniforms.uTime, tFoliage: { value: foliageAtlas() } });
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aLeaf; uniform float uTime; varying vec2 tUv, tLeaf; varying vec3 tPos, tNor;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\ntNor = normal; tUv = uv; tLeaf = aLeaf; tPos = position; if (aLeaf.y >= 0.) transformed.xz += vec2(0.7, 0.5) * sin(uTime * 2.6 + aLeaf.y * 30. + position.x * 2.) * 0.006 * min(position.y, 2.);');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D tFoliage; varying vec2 tUv, tLeaf; varying vec3 tPos, tNor; ${NOISE}
      vec4 sprig(vec2 p, float k){ // gałązka z atlasu w losowo obróconym polu siatki; pochodne liczone przed fract, żeby nie było szwów
        vec2 c = floor(p), f = fract(p) - 0.5; float a = nHash(c + k) * 6.283, s = sin(a), q = cos(a); mat2 R = mat2(q, s, -s, q); vec2 S = vec2(${(U1 - U0).toFixed(5)}, ${(V1 - V0).toFixed(5)}), u = R * f * 0.92; if (max(abs(u.x), abs(u.y)) > 0.5) return vec4(0.);
        return textureGrad(tFoliage, vec2(${((U0 + U1) / 2).toFixed(5)}, ${((V0 + V1) / 2).toFixed(5)}) + u * S, R * dFdx(p) * S, R * dFdy(p) * S); }
      vec4 leafy(vec2 p){ vec4 a = sprig(p, 1.), b = sprig(p + vec2(0.5, 0.37), 5.), c = sprig(p * 1.13 + vec2(0.21, 0.71), 9.); vec4 r = vec4(0.16, 0.4, 0., 1.); r = mix(r, vec4(c.rgb * vec3(0.55, 1., 1.), 1.), step(0.45, c.a)); r = mix(r, vec4(b.rgb * vec3(0.75, 1., 1.), 1.), step(0.45, b.a)); return mix(r, vec4(a.rgb, 1.), step(0.45, a.a)); }`)
    .replace('#include <color_fragment>', `vec4 lf = texture2D(tFoliage, tUv); float age = nVal(tPos.xz * 0.31);
      if (tLeaf.y < 0.) { vec3 an = abs(tNor); vec2 q = an.y > max(an.x, an.z) ? tPos.xz : an.x > an.z ? tPos.zy : tPos.xy; float w = 1. - smoothstep(0.25, 1.0, length(fwidth(tPos)) * 14.); lf = mix(vec4(0.52, 0.5, 0., 1.), leafy(q * 3.1), w); lf.a = 1.; }
      float red = tLeaf.y < 0. ? clamp(-tLeaf.y - 1., 0., 1.) : step(1.5, tLeaf.y), hue = tLeaf.y < 0. ? -1. : mod(tLeaf.y, 2.); // liść z numerem od 2 albo rdzeń poniżej −1: jesienna czerwień winorośli
      vec3 leafCol = mix(mix(vec3(0.085, 0.165, 0.040), vec3(0.165, 0.235, 0.060), clamp(0.55 * lf.g + 0.45 * hue + 0.5 * (age - 0.5), 0., 1.)), mix(vec3(0.235, 0.040, 0.028), vec3(0.40, 0.150, 0.040), clamp(0.5 * lf.g + 0.6 * max(hue, 0.), 0., 1.)), red * 0.88);
      diffuseColor.rgb = leafCol * (0.34 + 1.35 * lf.r) * tLeaf.x;
      diffuseColor.a = lf.a * smoothstep(0.25, 0.7, distance(tPos, cameraPosition));`)
    .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
};
const depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); // cień rzuca sam rdzeń
depth.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aLeaf;').replace('vHighPrecisionZW = gl_Position.zw;', 'if (aLeaf.y >= 0.) gl_Position = vec4(2., 2., 2., 1.); vHighPrecisionZW = gl_Position.zw;'); };

// Przekrój: od ziemi po lewej, przez zaokrąglony wierzch, do ziemi po prawej. [w bok, w górę, normalna]
const RING = Array.from({ length: 11 }, (_, i) => { const t = i / 10, a = Math.PI * (1 - t), c = Math.cos(a), s = Math.sin(a), q = 1 / (Math.abs(c) ** 3.4 + Math.abs(s) ** 3.4) ** (1 / 3.4); return [c * q, s * q, c, s]; });

// lines: { p: [[x, z]…], h, w }; pots: { x, z, r, h, y } – kępy w donicach.
export function buildHedges(lines, pots = []) {
  const L = new Leaves(), cards = [];
  const bump = (x, y, z) => (smooth(x * 1.7 + y, z * 1.7, 1) - 0.5) * 0.16 + (smooth(x * 5, z * 5 + y * 5, 2) - 0.5) * 0.10;
  for (const { p, h, w } of lines) {
    let total = 0; for (let i = 1; i < p.length; i++) total += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (total < 0.4) continue;
    const step = Math.min(0.35, total / 6), n = Math.max(6, Math.round(total / step)), at = (s) => { for (let i = 1; i < p.length; i++) { const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) || 1e-6; if (s <= d + 1e-6 || i === p.length - 1) return [p[i - 1][0] + ((p[i][0] - p[i - 1][0]) * s) / d, p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * s) / d, (p[i][0] - p[i - 1][0]) / d, (p[i][1] - p[i - 1][1]) / d]; s -= d; } };
    const rows = [];
    for (let k = 0; k <= n; k++) {
      const s = (total * k) / n, [x, z, ux, uz] = at(s), end = Math.max(0, Math.min(s, total - s)), taper = end < 0.35 ? Math.sqrt(1 - (1 - end / 0.35) ** 2) * 0.72 + 0.28 : 1, tilt = end < 0.35 ? (s < total / 2 ? -1 : 1) * (1 - end / 0.35) : 0;
      rows.push(RING.map(([c, v, nx, ny]) => {
        const b = bump(x + c, v, z + c * 0.7), half = (w / 2) * taper + b * 0.7, X = x - uz * c * half, Z = z + ux * c * half, Y = v * (h * (0.62 + 0.38 * taper) + b), N = new THREE.Vector3(-uz * nx + ux * tilt * 1.4, ny + 0.12, ux * nx + uz * tilt * 1.4).normalize().toArray();
        return { P: [X, Y, Z], N, id: L.vert([X, Y, Z], N, 0, 0, 0.42 + 0.58 * v, -1) };
      }));
    }
    for (let k = 0; k < n; k++) for (let j = 0; j < 10; j++) { const a = rows[k][j].id, b = rows[k][j + 1].id, c = rows[k + 1][j].id, d = rows[k + 1][j + 1].id; L.i.push(a, c, b, b, c, d); }
    for (const r of [rows[0], rows[n]]) for (let j = 1; j < 10; j++) L.i.push(r[0].id, r[j].id, r[j + 1].id);
    const per = 2 * h + w, count = Math.round(total * per * 26);
    for (let i = 0; i < count; i++) {
      const s = hash(i, total, 1) * n, k = Math.min(n - 1, Math.floor(s)), t = hash(i, total, 2) * 10, j = Math.min(9, Math.floor(t)), f = s - k, g = t - j, A = rows[k][j], B = rows[k][j + 1], C = rows[k + 1][j], D = rows[k + 1][j + 1], mix = (q) => [0, 1, 2].map((m) => (A[q][m] * (1 - g) + B[q][m] * g) * (1 - f) + (C[q][m] * (1 - g) + D[q][m] * g) * f), P = mix('P'), N = mix('N');
      cards.push([P.map((v, m) => v + N[m] * 0.03), N, 0.25 + 0.17 * hash(i, 3), i, 0.55 + 0.45 * Math.min(1, P[1] / h)]);
    }
    for (const r of [rows[0], rows[n]]) for (let i = 0; i < 40 * h; i++) { const q = r[1 + Math.floor(hash(i, total, 6) * 9)], m = hash(i, total, 7); cards.push([[r[0].P[0] * (1 - m) + q.P[0] * m, q.P[1] * (0.25 + 0.7 * m), r[0].P[2] * (1 - m) + q.P[2] * m], q.N, 0.32, i + 0.5, 0.7]); }
  }
  for (const { x, z, r, h, y } of pots) {
    for (let i = 0; i < 46; i++) { const t = (i + 0.5) / 46, a = i * 2.4, e = Math.sqrt(1 - t * t) * r * 0.95, N = [Math.cos(a) * Math.sqrt(1 - t * t), t + 0.2, Math.sin(a) * Math.sqrt(1 - t * t)]; cards.push([[x + Math.cos(a) * e, y + t * h * (0.8 + 0.4 * hash(i, x)), z + Math.sin(a) * e], N, 0.34, i + x, 0.5 + 0.5 * t]); }
  }
  if (!L.i.length && !cards.length) return null;
  const core = L.i.length; for (const q of cards) L.card(...q);
  const near = L.build(), far = core ? L.build(core) : null, m = new THREE.Mesh(near, material); m.customDepthMaterial = depth; m.castShadow = m.receiveShadow = true;
  if (far) far.boundingSphere = near.boundingSphere; m.boundingSphere = near.boundingSphere; m.userData.lod = { at: 75, near, far, gone: 900 };
  return m;
}

// Winorośl na kratach. list: { w(u, d) → [x, z], n: [nx, nz], u0, u1, y1, g, k }; d = odległość od kraty, g = gęstość 0–1, k = ziarno. Rdzeń jest nierówną skorupą z dziurami, liście leżą na niej jak w żywopłocie.
export function buildClimbers(list) {
  const L = new Leaves(), cards = [], S = 0.4, clamp = (v) => Math.max(0, Math.min(1, v));
  for (const { w, n, u0, u1, y1, g, k } of list) {
    const nu = Math.max(2, Math.round((u1 - u0) / S)), ny = Math.round(y1 / S), du = (u1 - u0) / nu, dy = y1 / ny, t = [w(1, 0)[0] - w(0, 0)[0], w(1, 0)[1] - w(0, 0)[1]];
    const thick = (u, y) => { const m = 0.62 * smooth(u * 0.62, y * 0.11, k) + 0.38 * smooth(u * 1.7 + y * 0.3, y * 0.45, k + 3) + 0.30 * clamp(1 - y / 3) - 0.10 * clamp((y - y1 + 3) / 3) - (1 - g) * 0.62; return m < 0.02 ? 0 : 0.05 + 0.30 * clamp(m * 1.6) + 0.10 * (smooth(u * 3.1, y * 3.1, k + 5) - 0.5); };
    const autumn = (u, y) => clamp((smooth(u * 0.35 + 7, y * 0.22, k + 9) - 0.52) * 4) * (0.35 + 0.65 * clamp(y / y1 + 0.2)), T = [], V = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nu; i++) T.push(thick(u0 + i * du, j * dy)); const at = (i, j) => T[j * (nu + 1) + i];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nu; i++) {
      const u = u0 + i * du, y = j * dy, d = Math.max(0.02, at(i, j)), gu = (at(Math.min(nu, i + 1), j) - at(Math.max(0, i - 1), j)) / (2 * du), gy = (at(i, Math.min(ny, j + 1)) - at(i, Math.max(0, j - 1))) / (2 * dy), [x, z] = w(u, d), N = new THREE.Vector3(n[0] - t[0] * gu, -gy + 0.12, n[1] - t[1] * gu).normalize().toArray();
      V.push(L.vert([x, y, z], N, 0, 0, 0.38 + 0.9 * d, -1 - 0.6 * autumn(u, y)));
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nu; i++) {
      const c = [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)], full = c.filter((q) => q > 0).length; if (!full) continue; const a = V[j * (nu + 1) + i], b = V[j * (nu + 1) + i + 1], e = V[(j + 1) * (nu + 1) + i], f = V[(j + 1) * (nu + 1) + i + 1];
      if (full > 2) { const [p, q] = [L.p.slice(a * 3, a * 3 + 3), L.p.slice(b * 3, b * 3 + 3)], out = (q[0] - p[0]) * -n[1] + (q[2] - p[2]) * n[0]; if (out > 0) L.i.push(a, e, b, b, e, f); else L.i.push(a, b, e, b, f, e); }
      const y = (j + 0.5) * dy, many = (y < 4.4 ? 3.6 : 1.7) * (full / 4), count = Math.floor(many + hash(i, j, k));
      for (let m = 0; m < count; m++) { const fu = hash(i + m * 7, j, k + 1), fy = hash(i, j + m * 7, k + 2), u = u0 + (i + fu) * du, h = (j + fy) * dy, d = (c[0] * (1 - fu) + c[1] * fu) * (1 - fy) + (c[2] * (1 - fu) + c[3] * fu) * fy, [x, z] = w(u, d + 0.04), red = hash(i * 3 + m, j, k + 4) < autumn(u, h) * 0.9; cards.push([hash(m, i, j), [x, h, z], [n[0], 0.15, n[1]], (y < 4.4 ? 0.26 : 0.38) + 0.16 * hash(i, j + m, k + 6), i * 31 + j * 7 + m + k, 0.55 + 0.45 * clamp(d * 3), red]); }
    }
  }
  if (!L.i.length) return null; const core = L.i.length; cards.sort((a, b) => a[0] - b[0]);
  for (const [, p, n, size, seed, ao, red] of cards) { const first = L.l.length; L.card(p, n, size, seed, ao); if (red) for (let q = first + 1; q < L.l.length; q += 2) L.l[q] += 2; }
  const near = L.build(), far = L.build(core + Math.floor(cards.length * 0.35) * 6), m = new THREE.Mesh(near, material); m.customDepthMaterial = depth; m.castShadow = m.receiveShadow = true;
  far.boundingSphere = near.boundingSphere; m.boundingSphere = near.boundingSphere; m.userData.lod = { at: 70, near, far, gone: 900 }; return m;
}
