import * as THREE from 'three';
import { NOISE } from './noise.js';
import { worldUniforms } from './shared.js';
import { foliageAtlas, tileUV, TILE } from './flowers-atlas.js';

const cellHash = (i, j, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const GRASS_COLOR = '#546c3a';

// Mapa 0,5 m: gdzie jest trawa, a gdzie coś ją przykrywa. Obszary OSM wychodzą poza kafel, więc mapa jest jedna.
const S = 0.5, W = 3600, H = 3000, X0 = -1000, Z0 = -720, GRASS = 1, COVER = 2, BED = 4;
const mask = new Uint8Array(W * H);
const at = (x, z) => mask[Math.floor((z - Z0) / S) * W + Math.floor((x - X0) / S)];
export const isLawn = (x, z) => at(x, z) === GRASS;
export const isBed = (x, z) => (at(x, z) & (BED | COVER)) === BED;

// Ta sama siatka jako tekstura dla shaderów, tylko w obrębie miasta. R: nawierzchnia obok (rozmyta mipmapą daje brzeg trawnika),
// G: wydeptanie, 0…1 (do ok. 0,4 trawa rzednie, od ok. 0,6 widać ziemię). Na kartę trafia raz, gdy kafle przestaną przybywać.
const GX = -730, GZ = -600, GW = 2660, GH = 2520, ground = new Uint8Array(GW * GH * 2);
const groundTexture = new THREE.DataTexture(ground, GW, GH, THREE.RGFormat); groundTexture.generateMipmaps = true; groundTexture.minFilter = THREE.LinearMipmapLinearFilter; groundTexture.magFilter = THREE.LinearFilter;
// Szum trawnika w powtarzalnej teksturze (64 oczka na 512 px) zamiast liczenia w shaderze: R i G suma czterech oktaw, B i A jedna. Mipmapy gaszą go z odległością.
const grainTexture = (() => {
  const N = 512, P = 64, d = new Uint8Array(N * N * 4), rows = [];
  const noise = (salt, per) => { // siatka per × per, wygładzona i zawinięta
    const g = new Float32Array(per * per), out = new Float32Array(N * N), k = per / N; for (let i = 0; i < g.length; i++) g[i] = cellHash(i % per, Math.floor(i / per), salt);
    for (let j = 0; j < N; j++) { const v = j * k, b = Math.floor(v), fy = v - b, y = fy * fy * (3 - 2 * fy), r0 = b * per, r1 = ((b + 1) % per) * per; for (let i = 0; i < N; i++) { const u = i * k, a = Math.floor(u), fx = u - a, x = fx * fx * (3 - 2 * fx), a1 = (a + 1) % per, t = g[r0 + a] + (g[r0 + a1] - g[r0 + a]) * x, q = g[r1 + a] + (g[r1 + a1] - g[r1 + a]) * x; out[j * N + i] = t + (q - t) * y; } }
    return out;
  };
  for (let c = 0; c < 2; c++) rows.push([[1, 0.5333], [2, 0.2667], [4, 0.1333], [8, 0.0667]].map(([f, w], o) => [noise(20 + c * 10 + o, P * f), w]));
  const one = [noise(50, P), noise(51, P)];
  for (let i = 0; i < N * N; i++) { for (let c = 0; c < 2; c++) { let v = 0; for (const [n, w] of rows[c]) v += n[i] * w; d[4 * i + c] = 255 * v; d[4 * i + 2 + c] = 255 * one[c][i]; } }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
})();
export const GRASS_UNIFORMS = { tGround: { value: groundTexture }, tGrain: { value: grainTexture } };
const DX = (GX - X0) / S, DZ = (GZ - Z0) / S; // przesunięcie okna tekstury względem mapy, w komórkach
// Małe kręgi (drzewa, ławki) mają kilka komórek po 0,5 m, więc ich wartość opada łagodnie: twardy próg dawał kanciasty brzeg ziemi.
export function trample(x, z, r, amount) {
  const soft = r < 3 ? 1.7 : 1, R = r; r *= soft;
  const i0 = Math.max(0, Math.floor((x - r - GX) / S)), i1 = Math.min(GW - 1, Math.floor((x + r - GX) / S)), j0 = Math.max(0, Math.floor((z - r - GZ) / S)), j1 = Math.min(GH - 1, Math.floor((z + r - GZ) / S));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const d = Math.hypot(GX + (i + 0.5) * S - x, GZ + (j + 0.5) * S - z) / R, k = 2 * (j * GW + i) + 1; if (d < soft) ground[k] = Math.max(ground[k], 255 * amount * (soft > 1 ? 0.5 + 0.5 * Math.cos((Math.PI * d) / soft) : Math.min(1, 1.6 * (1 - d * d))));
  }
}
// Przedept: łamana z zaokrąglonym łukiem, węższa i słabsza na końcach.
export function treadPath(pts, width = 1.1, amount = 0.9) {
  for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.4)); for (let k = 0; k <= n; k++) { const t = k / n, w = Math.sin(ax + t * 9) * 0.18; trample(ax + (bx - ax) * t + w, az + (bz - az) * t - w, width * (0.9 + 0.2 * Math.sin(k * 0.7)), amount); } }
}
// Przedepty parku i skwerów przy Pałacu: skróty między alejkami. Przebieg wymyślony, dobrany do układu alejek z OSM.
const TREADS = ['-211,-229 -203,-222 -202,-206 -186,-196', '-152,-199 -130,-207 -110,-218 -91,-221', '-104,-269 -110,-256 -112,-243', '-52,-209 -38,-203 -27,-197', '-53,-232 -30,-245 -12,-261 -5,-270', '18,-234 2,-240 -18,-249 -37,-267', '20,-223 28,-209 35,-203',
  '26,-298 33,-280 38,-263 46,-255', '55,-319 60,-302 66,-287', '87,-275 82,-290 92,-306', '-175,-159 -160,-172 -140,-184', '-107,-172 -100,-186 -84,-203', '110,180 128,187 150,203', '160,170 172,184 179,196', '60,205 70,217 77,226', '143,165 152,180 158,198'].map((s) => s.split(' ').map((p) => p.split(',').map(Number)));

// Barwa trawnika, wspólna dla nawierzchni i kępek: mieszanka traw, koniczyna, suchsze łaty, ziemia przy brzegach i na przedeptach.
// Drobne wzory gasną wraz z rozmiarem piksela na ziemi (grassFade). Bez pochodnych, więc działa też w wierzchołkach.
const base = new THREE.Color(GRASS_COLOR), soil = new THREE.Color('#8d7a60'), ratio = [soil.r / base.r, soil.g / base.g, soil.b / base.b].map((v) => v.toFixed(3)).join(', ');
export const GRASS_TONE = `
uniform sampler2D tGround, tGrain;
vec4 grain(vec2 p){ return texture2D(tGrain, p * 0.015625); }
vec2 grassMap(vec2 p, float lod){ return textureLod(tGround, (p - vec2(${GX}., ${GZ}.)) / vec2(${(GW * S).toFixed(1)}, ${(GH * S).toFixed(1)}), lod).rg; }
float grassFade(vec2 p, float freq){ vec2 d = p - cameraPosition.xz; float h = max(cameraPosition.y, 1.), px = (dot(d, d) + h * h) / (h * 900.); return 1. - smoothstep(0.25, 0.9, px * freq); }
float grassWild(vec2 p){ return smoothstep(0.56, 0.66, grain(p * 0.021 + 11.).r); }
float grassRim(vec2 p){ return smoothstep(0.08, 0.50, grassMap(p, 1.).r); } // 1 przy samej alejce
float grassBare(vec2 p){
  vec4 g = grain(p * 1.3 + 4.); float n = g.g * 0.62 + grain(p * 6.1).b * 0.38, w = max(grassMap(p + (g.ba - 0.5) * 0.55, 0.).g, // próbka przesunięta szumem: brzeg ziemi jest postrzępiony, a nie według siatki mapy
    0.62 * grassRim(p));
  return smoothstep(0.50, 0.74, w + (n - 0.5) * 0.75) * smoothstep(0.05, 0.3, w);
}
vec3 grassTone(vec2 p, float wild){
  float big = grain(p * 0.045).r, mid = grain(p * 0.45 + 3.).g, clover = smoothstep(0.56, 0.66, grain(p * 0.8 + 21.).r), dry = smoothstep(0.50, 0.74, big + (mid - 0.5) * 0.35), thin = grassMap(p, 1.5).g;
  vec3 c = vec3(0.89 + 0.22 * mid);
  c *= mix(vec3(1.06, 0.985, 0.92), vec3(1.56, 1.17, 0.96), dry * 0.52); // koniec lata: trawa mniej soczysta, więcej suchszych łat
  c *= mix(vec3(1.), vec3(0.66, 0.90, 0.98), clover * 0.36);
  c *= mix(vec3(1.), vec3(1.40, 1.10, 1.05), wild * 0.65);
  c *= 1. + (grain(p * 1.15 + 7.).b - 0.5) * 0.24 * grassFade(p, 1.15) + (grain(p * vec2(3.6, 2.9)).a - 0.5) * 0.36 * grassFade(p, 3.3); // kępy
  c = mix(c, c * vec3(1.08, 0.94, 0.92), smoothstep(0.1, 0.4, thin)); // w cieniu koron trawa rzadsza
  vec3 earth = vec3(${ratio}) * (0.72 + 0.36 * mid + 0.25 * grain(p * 9.).b * grassFade(p, 9.));
  return mix(c, earth, 0.92 * grassBare(p));
}`;

function stamp(rings, flag) {
  let lo = 1e9, hi = -1e9;
  for (const [, z] of rings[0]) { lo = Math.min(lo, z); hi = Math.max(hi, z); }
  const a = Math.max(0, Math.ceil((lo - Z0) / S - 0.5)), b = Math.min(H - 1, Math.floor((hi - Z0) / S - 0.5)), xs = [];
  for (let j = a; j <= b; j++) {
    const z = Z0 + (j + 0.5) * S; xs.length = 0;
    for (const r of rings) for (let i = 0, k = r.length - 1; i < r.length; k = i++) { const p = r[k], q = r[i]; if (p[1] > z !== q[1] > z) xs.push(p[0] + ((z - p[1]) / (q[1] - p[1])) * (q[0] - p[0])); }
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, Math.ceil((xs[i] - X0) / S - 0.5)), e = Math.min(W - 1, Math.floor((xs[i + 1] - X0) / S - 0.5)); x <= e; x++) {
      mask[j * W + x] |= flag; if (flag === COVER && x >= DX && x < DX + GW && j >= DZ && j < DZ + GH) ground[2 * ((j - DZ) * GW + x - DX)] = 255;
    }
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
  for (const [pts, w] of lines) stampLine(pts, w + 0.2);
  for (const r of beds) stamp(r, BED);
  version++;
}

// Siatka z danymi instancji (x, z, obrót, skala), którą wypełnia `fill` po przejściu paru metrów.
let dense = 1; const lawns = [];
let przykryte = null; // (x, z, zapas) → czy w tym miejscu leży drewniana płyta (rzeczy.js)
export function przykryj(f = przykryte) { przykryte = f; for (const m of lawns) m.redo(); }
const sluchacze = []; export const naZmianeTrawy = (f) => { sluchacze.push(f); f(dense); };
export function setGrass(k) { dense = k; for (const m of lawns) m.redo(); for (const f of sluchacze) f(k); } // gęstość kępek z opcji graficznych: 0 = bez kępek
export function followMesh(geometry, material, { cap, step, maxY, fill }) {
  const g = new THREE.InstancedBufferGeometry(); g.index = geometry.index;
  for (const k in geometry.attributes) g.setAttribute(k, geometry.attributes[k]);
  const data = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage), extra = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('iPos', data); g.setAttribute('iVar', extra); g.instanceCount = 0;
  const m = new THREE.Mesh(g, material); m.frustumCulled = false; m.receiveShadow = true;
  let px = 1e9, pz = 0, seen = -1, next = -1; m.redo = () => { seen = -1; };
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
// n skrzyżowanych kart o podstawie w y = 0; `lean` odchyla je w bok (ułamek wysokości), żeby niska kępa widziana z góry nie była krzyżykiem.
export function crossCards(tile, n, w, h, spherical = false, lean = 0) {
  const p = [], nor = [], uv = [], idx = [], [u0, v0, u1, v1] = tile === null ? [0, 0, 1, 1] : tileUV(tile); // null: karta z własnego arkusza (flowers.js)
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI, c = Math.cos(a), s = Math.sin(a), f = p.length / 3;
    for (const [i, j] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { { const o = lean * h * (j - 0.35) * (k % 2 ? -1 : 1); p.push((c * i * w) / 2 - s * o, j * h, (s * i * w) / 2 + c * o); } nor.push(...(spherical ? [c * i * 0.7, j ? 0.9 : 0.35, s * i * 0.7] : [0, 1, 0])); uv.push(i < 0 ? u0 : u1, j ? v1 : v0); }
    idx.push(f, f + 1, f + 2, f, f + 2, f + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
// Materiał kart ustawianych przez iPos; `size` skaluje w wierzchołku, `color` liczy barwę z tekstury `lf`.
export function plantMaterial(key, { size, tone = '', color, fade, sway, map }) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaTest: 0.5, alphaToCoverage: true });
  m.customProgramCacheKey = () => `plant-${key}`;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, GRASS_UNIFORMS, { uTime: worldUniforms.uTime, tFoliage: { value: map ?? foliageAtlas() } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 iPos, iVar; uniform float uTime; varying vec4 vI; varying vec2 vP, tUv; varying float vH, vWild; varying vec3 vTone; varying float vNear; ${NOISE} ${GRASS_TONE}`)
      .replace('#include <beginnormal_vertex>', 'float ca = cos(iPos.z), sa = sin(iPos.z); vec3 objectNormal = vec3(ca * normal.x - sa * normal.z, normal.y, sa * normal.x + ca * normal.z);')
      .replace('#include <begin_vertex>', `vI = iVar; vP = iPos.xy; tUv = uv; vH = uv.y; vWild = grassWild(vP); vH = step(0.001, position.y);
        vec3 transformed = position * iPos.w; ${size} ${tone}
        transformed *= 1. - smoothstep(${fade[0].toFixed(1)}, ${fade[1].toFixed(1)}, distance(iPos.xy, cameraPosition.xz));
        transformed = vec3(ca * transformed.x - sa * transformed.z, transformed.y, sa * transformed.x + ca * transformed.z);
        transformed.xz += iPos.xy + vec2(0.8, 0.5) * vH * ${sway.toFixed(3)} * (sin(uTime * 1.7 + iPos.x * 0.6 + iPos.y * 0.4) + 0.5 * sin(uTime * 3.9 + iPos.x * 2.1)); vNear = distance(transformed, cameraPosition);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D tFoliage; varying vec4 vI; varying vec2 vP, tUv; varying float vH, vWild; varying vec3 vTone; varying float vNear;`)
      .replace('#include <color_fragment>', `vec4 lf = texture2D(tFoliage, tUv); lf.a *= smoothstep(0.5, 1.3, vNear); if (lf.a < 0.02) discard; ${color} diffuseColor.a = lf.a;`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  return m;
}

// Kępki trawy: drobne tuż przy graczu, dalej rzadsze i szersze, żeby trawnik nie był płaskim dywanem. Zapas `edge` od krawędzi w metrach.
function lawnRing({ tile, r0, r1, step: gap, w, h, edge, fade, size, cap, move }) {
  const c = `vec3(${[base.r, base.g, base.b].map((v) => v.toFixed(4)).join(', ')})`;
  const material = plantMaterial(`trawa${r1}`, { size, fade, sway: 0.010, tone: 'vTone = grassTone(vP, vWild);',
    color: `diffuseColor.rgb = ${c} * vTone * (0.42 + 1.05 * lf.r) * mix(0.82, 1.20, vH) * mix(vec3(1.), vec3(1.75, 1.32, 1.05), step(0.83, lf.g) * (0.25 + 0.6 * vWild));` });
  const m = followMesh(crossCards(tile, 2, w, h), material, {
    cap: Math.ceil(cap * 1.6), step: move, maxY: r1 < 20 ? 9 : 16,
    fill(x, z, a, b, cap) {
      if (!dense) return 0; const step = gap / Math.sqrt(dense);
      let n = 0; const i0 = Math.floor((x - r1) / step), i1 = Math.floor((x + r1) / step), j0 = Math.floor((z - r1) / step), j1 = Math.floor((z + r1) / step);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1 && n < cap; i++) {
        const px = (i + cellHash(i, j, 1)) * step, pz = (j + cellHash(i, j, 2)) * step, d = (px - x) ** 2 + (pz - z) ** 2;
        if (d > r1 * r1 || d < r0 * r0 || !isLawn(px - edge, pz - edge) || !isLawn(px + edge, pz - edge) || !isLawn(px - edge, pz + edge) || !isLawn(px + edge, pz + edge) || przykryte?.(px, pz, edge + 0.12)) continue;
        const o = n++ * 4; a[o] = px; a[o + 1] = pz; a[o + 2] = cellHash(i, j, 3) * 6.283; a[o + 3] = 0.75 + 0.55 * cellHash(i, j, 4); b[o] = 0;
      }
      return n;
    },
  });
  lawns.push(m); return m;
}
export function buildTufts() {
  for (const t of TREADS) treadPath(t, 0.95, 0.80);
  const thin = 'float bare = grassBare(vP), rim = grassRim(vP) * grain(vP * 0.9).a; transformed *= 1. - 0.92 * bare;';
  const near = lawnRing({ tile: TILE.trawa, r0: 0, r1: 13, step: 0.30, w: 0.52, h: 0.15, edge: 0.14, fade: [7.5, 12.5], cap: 7200, move: 1.2, size: `${thin} transformed.y *= 0.55 + 1.2 * vWild + 0.7 * rim;` });
  const far = lawnRing({ tile: TILE.lan, r0: 5, r1: 42, step: 1.0, w: 1.15, h: 0.20, edge: 0.4, fade: [30, 41], cap: 5200, move: 4, size: `${thin} transformed.y *= (0.42 + 2.0 * vWild + 0.6 * rim) * smoothstep(6., 12., distance(iPos.xy, cameraPosition.xz));` });
  // Tekstura gruntu idzie na kartę dopiero, gdy przez pół sekundy nie przybył żaden kafel.
  const draw = near.onBeforeRender; let sent = -1, was = -1, still = 0;
  near.onBeforeRender = (r, s, camera) => { if (version !== was) { was = version; still = 0; } else if (sent !== version && ++still > 30) { sent = version; groundTexture.needsUpdate = true; } draw(r, s, camera); };
  return [near, far];
}
