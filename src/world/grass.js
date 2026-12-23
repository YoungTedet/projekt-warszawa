import * as THREE from 'three';
import { NOISE } from './noise.js';
import { worldUniforms } from './shared.js';
import { foliageAtlas, tileUV, TILE } from './flowers-atlas.js';

// Barwa trawnika, wspólna dla nawierzchni i kępek: bujna zieleń, koniczyna, suchsze łaty, ślady koszenia.
export const GRASS_TONE = `
float grassWild(vec2 p){ return smoothstep(0.52, 0.62, nFbm(p * 0.021 + 11.)); }
vec3 grassTone(vec2 p, float wild){
  float big = nFbm(p * 0.045), mid = nFbm(p * 0.45 + 3.), clover = smoothstep(0.58, 0.70, nFbm(p * 0.8 + 21.));
  vec3 c = vec3(0.80 + 0.40 * mid);
  c *= mix(vec3(1.), vec3(1.30, 1.10, 0.95), smoothstep(0.52, 0.78, big) * 0.75);
  c *= mix(vec3(1.), vec3(0.72, 0.92, 0.95), clover * 0.55);
  return c * mix(vec3(1.), vec3(1.18, 1.02, 0.98), wild * 0.6);
}`;
export const GRASS_COLOR = '#526d3a';

// Mapa 0,5 m: gdzie jest trawa, a gdzie coś ją przykrywa. Obszary OSM wychodzą poza kafel, więc mapa jest jedna.
const S = 0.5, W = 3600, H = 3000, X0 = -1000, Z0 = -720, GRASS = 1, COVER = 2, BED = 4;
const mask = new Uint8Array(W * H);
export const isLawn = (x, z) => mask[Math.floor((z - Z0) / S) * W + Math.floor((x - X0) / S)] === GRASS;
export const isBed = (x, z) => (mask[Math.floor((z - Z0) / S) * W + Math.floor((x - X0) / S)] & (BED | COVER)) === BED;
function stamp(rings, flag) {
  let lo = 1e9, hi = -1e9;
  for (const [, z] of rings[0]) { lo = Math.min(lo, z); hi = Math.max(hi, z); }
  const a = Math.max(0, Math.ceil((lo - Z0) / S - 0.5)), b = Math.min(H - 1, Math.floor((hi - Z0) / S - 0.5)), xs = [];
  for (let j = a; j <= b; j++) {
    const z = Z0 + (j + 0.5) * S; xs.length = 0;
    for (const r of rings) for (let i = 0, k = r.length - 1; i < r.length; k = i++) { const p = r[k], q = r[i]; if (p[1] > z !== q[1] > z) xs.push(p[0] + ((z - p[1]) / (q[1] - p[1])) * (q[0] - p[0])); }
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, Math.ceil((xs[i] - X0) / S - 0.5)), e = Math.min(W - 1, Math.floor((xs[i + 1] - X0) / S - 0.5)); x <= e; x++) mask[j * W + x] |= flag;
  }
}
function stampLine(pts, width) {
  const h = width / 2;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az) || 1, tx = ((bx - ax) / L) * h * 0.7, tz = ((bz - az) / L) * h * 0.7, ox = (-(bz - az) / L) * h, oz = ((bx - ax) / L) * h;
    stamp([[[ax - tx + ox, az - tz + oz], [ax - tx - ox, az - tz - oz], [bx + tx - ox, bz + tz - oz], [bx + tx + ox, bz + tz + oz]]], COVER);
  }
}
let version = 0;
export const maskVersion = () => version;
export function markGround({ grass, cover, lines, beds }) {
  for (const r of grass) stamp(r, GRASS);
  for (const r of cover) stamp(r, COVER);
  for (const [pts, w] of lines) stampLine(pts, w + 0.35);
  for (const r of beds) stamp(r, BED);
  version++;
}

// Siatka z danymi instancji (x, z, obrót, skala), którą wypełnia `fill` po przejściu paru metrów.
export function followMesh(geometry, material, { cap, step, maxY, fill }) {
  const g = new THREE.InstancedBufferGeometry(); g.index = geometry.index;
  for (const k in geometry.attributes) g.setAttribute(k, geometry.attributes[k]);
  const data = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage), extra = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('iPos', data); g.setAttribute('iVar', extra); g.instanceCount = 0;
  const m = new THREE.Mesh(g, material); m.frustumCulled = false; m.receiveShadow = true;
  let px = 1e9, pz = 0, seen = -1, next = -1;
  m.onBeforeRender = (r, s, camera) => {
    if (next >= 0) { g.instanceCount = next; next = -1; }
    const e = camera.matrixWorld.elements, x = e[12], z = e[14];
    if (e[13] > maxY) { g.instanceCount = 0; px = 1e9; return; }
    if (seen === version && Math.hypot(x - px, z - pz) < step) return;
    seen = version; px = x; pz = z;
    next = fill(x, z, data.array, extra.array, cap);
    for (const a of [data, extra]) { a.clearUpdateRanges(); a.addUpdateRange(0, next * 4); a.needsUpdate = true; }
  };
  return m;
}
// n pionowych, skrzyżowanych kart o podstawie w y = 0.
export function crossCards(tile, n, w, h, spherical = false) {
  const p = [], nor = [], uv = [], idx = [], [u0, v0, u1, v1] = tileUV(tile);
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI, c = Math.cos(a), s = Math.sin(a), f = p.length / 3;
    for (const [i, j] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push((c * i * w) / 2, j * h, (s * i * w) / 2); nor.push(...(spherical ? [c * i * 0.7, j ? 0.9 : 0.35, s * i * 0.7] : [0, 1, 0])); uv.push(i < 0 ? u0 : u1, j ? v1 : v0); }
    idx.push(f, f + 1, f + 2, f, f + 2, f + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
// Materiał kart ustawianych przez iPos; `size` skaluje w wierzchołku, `color` liczy barwę z tekstury `lf`.
export function plantMaterial(key, { size, color, fade, sway }) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaTest: 0.5, alphaToCoverage: true });
  m.customProgramCacheKey = () => `plant-${key}`;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uTime: worldUniforms.uTime, tFoliage: { value: foliageAtlas() } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 iPos, iVar; uniform float uTime; varying vec4 vI; varying vec2 vP, tUv; varying float vH, vWild; ${NOISE} ${GRASS_TONE}`)
      .replace('#include <beginnormal_vertex>', 'float ca = cos(iPos.z), sa = sin(iPos.z); vec3 objectNormal = vec3(ca * normal.x - sa * normal.z, normal.y, sa * normal.x + ca * normal.z);')
      .replace('#include <begin_vertex>', `vI = iVar; vP = iPos.xy; tUv = uv; vH = uv.y; vWild = grassWild(vP); vH = step(0.001, position.y);
        vec3 transformed = position * iPos.w; ${size}
        transformed *= 1. - smoothstep(${fade[0].toFixed(1)}, ${fade[1].toFixed(1)}, distance(iPos.xy, cameraPosition.xz));
        transformed = vec3(ca * transformed.x - sa * transformed.z, transformed.y, sa * transformed.x + ca * transformed.z);
        transformed.xz += iPos.xy + vec2(0.8, 0.5) * vH * ${sway.toFixed(3)} * (sin(uTime * 1.7 + iPos.x * 0.6 + iPos.y * 0.4) + 0.5 * sin(uTime * 3.9 + iPos.x * 2.1));`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D tFoliage; varying vec4 vI; varying vec2 vP, tUv; varying float vH, vWild; ${NOISE} ${GRASS_TONE}`)
      .replace('#include <color_fragment>', `vec4 lf = texture2D(tFoliage, tUv); ${color} diffuseColor.a = lf.a;`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  return m;
}

const cellHash = (i, j, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const R = 13, STEP = 0.30;
// Kępki trawy tylko tuż przy graczu; dalej wystarcza wzór nawierzchni.
export function buildTufts() {
  const c = new THREE.Color(GRASS_COLOR), rgb = `vec3(${[c.r, c.g, c.b].map((v) => v.toFixed(4)).join(', ')})`;
  const material = plantMaterial('trawa', {
    size: 'transformed.y *= 0.55 + 1.2 * vWild;', fade: [R - 5.5, R - 0.5], sway: 0.010,
    color: `diffuseColor.rgb = ${rgb} * grassTone(vP, vWild) * (0.50 + 1.0 * lf.r) * mix(vec3(1.), vec3(1.55, 1.22, 1.0), step(0.83, lf.g) * (0.25 + 0.6 * vWild));`,
  });
  return followMesh(crossCards(TILE.trawa, 2, 0.52, 0.15), material, {
    cap: 7200, step: 1.2, maxY: 9,
    fill(x, z, a, b, cap) {
      let n = 0; const i0 = Math.floor((x - R) / STEP), i1 = Math.floor((x + R) / STEP), j0 = Math.floor((z - R) / STEP), j1 = Math.floor((z + R) / STEP);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1 && n < cap; i++) {
        const px = (i + cellHash(i, j, 1)) * STEP, pz = (j + cellHash(i, j, 2)) * STEP;
        if ((px - x) ** 2 + (pz - z) ** 2 > R * R || !isLawn(px - 0.3, pz - 0.3) || !isLawn(px + 0.3, pz - 0.3) || !isLawn(px - 0.3, pz + 0.3) || !isLawn(px + 0.3, pz + 0.3)) continue; // z zapasem od krawędzi
        const o = n++ * 4; a[o] = px; a[o + 1] = pz; a[o + 2] = cellHash(i, j, 3) * 6.283; a[o + 3] = 0.75 + 0.55 * cellHash(i, j, 4); b[o] = 0;
      }
      return n;
    },
  });
}
