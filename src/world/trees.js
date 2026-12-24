import * as THREE from 'three';
import { NOISE } from './noise.js';
import { worldUniforms } from './shared.js';
import { foliageAtlas, tileUV, TILE } from './flowers-atlas.js';
import { unpack } from '../data/load.js';

// Drzewa: rozgałęziony pień i korona z kart liści (atlas rysowany w kodzie).
// Blisko gracza (NEAR m) rysuje je jeden zestaw instancji pełnych modeli, wypełniany w biegu.
// Dalej każdy kafel ma modele uproszczone; te same siatki niosą bryły, które widzi tylko mapa cieni.
const NEAR = 85;

// Generator modeli jest powtarzalny. Wysokość modelu = 1, wymiary w ułamkach wysokości.
let seed = 1;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + (b - a) * rand();
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// t0 początek korony, r promień, prof(t) obrys od dołu do góry, lobes liczba kęp, k ich wielkość, n kart w kępie, s bok karty.
const SPECIES = [
  { name: 'lipa', tile: TILE.lipa, h: [9, 14.5], t0: 0.25, r: 0.33, prof: (t) => Math.sin(Math.PI * Math.min(1, 0.16 + 0.88 * t) ** 0.72) ** 0.6, lobes: 17, k: 0.44, n: 27, s: 0.125, trunk: 0.017, tint: '#778f42', bark: '#54483c' },
  { name: 'klon', tile: TILE.klon, h: [9, 15], t0: 0.27, r: 0.29, prof: (t) => Math.sin(Math.PI * (0.10 + 0.86 * t)) ** 0.55, lobes: 17, k: 0.45, n: 26, s: 0.125, trunk: 0.016, tint: '#5b7f3c', bark: '#5d5348' },
  { name: 'platan', tile: TILE.platan, h: [12, 18], t0: 0.25, r: 0.40, prof: (t) => Math.sin(Math.PI * (0.13 + 0.80 * t)) ** 0.7, lobes: 19, k: 0.36, n: 25, s: 0.115, trunk: 0.022, tint: '#748c47', bark: '#a39a84' },
  { name: 'młode', tile: TILE.mlode, h: [6, 9.5], t0: 0.30, r: 0.19, prof: (t) => Math.sin(Math.PI * (0.12 + 0.80 * t)) ** 0.8, lobes: 15, k: 0.44, n: 13, s: 0.135, trunk: 0.0085, tint: '#86a350', bark: '#6d6256' },
  { name: 'świerk', tile: TILE.swierk, h: [9, 15], t0: 0.07, r: 0.21, prof: (t) => 1.02 - t, spruce: true, lobes: 24, k: 0, n: 17, s: 0.12, trunk: 0.015, tint: '#4c6b45', bark: '#4d4038' },
];

class Model {
  constructor() { this.p = []; this.n = []; this.c = []; this.uv = []; this.l = []; this.i = []; }
  // leaf: zacienienie, odcień, drżenie, rodzaj (0 kora, 1 liść, 2 bryła cienia)
  vert(p, n, col, u, v, leaf) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(col.r, col.g, col.b); this.uv.push(u, v); this.l.push(...leaf); return this.p.length / 3 - 1; }
  tube(pts, radii, sides, col, kind = 0) {
    const first = this.p.length / 3, up = V(0, 1, 0);
    pts.forEach((p, i) => {
      const d = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
      const a = Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V().crossVectors(up, d).normalize(), b = V().crossVectors(d, a).normalize(); a.crossVectors(b, d).normalize();
      for (let k = 0; k <= sides; k++) { const t = (k / sides) * 6.2832, n = a.clone().multiplyScalar(Math.cos(t)).addScaledVector(b, Math.sin(t)); this.vert(p.clone().addScaledVector(n, radii[i]), n, col, 0, 0, [0.35 + 0.65 * Math.min(1, 1.6 - 1.6 * p.y), 0.5, 0, kind]); }
    });
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < sides; k++) { const q = first + i * (sides + 1) + k, w = q + sides + 1; this.i.push(q, q + 1, w, q + 1, w + 1, w); }
  }
  card(p, plane, normal, size, roll, uv, col, ao, hue, shake = 1) {
    const a = V(0, 1, 0).cross(plane); if (a.lengthSq() < 1e-4) a.set(1, 0, 0); a.normalize();
    const b = V().crossVectors(plane, a).normalize(), c = Math.cos(roll), s = Math.sin(roll);
    const x = a.clone().multiplyScalar(c).addScaledVector(b, s).multiplyScalar(size / 2), y = b.multiplyScalar(c).addScaledVector(a, -s).multiplyScalar(size / 2), id = [];
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) id.push(this.vert(p.clone().addScaledVector(x, i).addScaledVector(y, j), normal, col, i < 0 ? uv[0] : uv[2], j < 0 ? uv[1] : uv[3], [ao, hue, shake, 1]));
    this.i.push(id[0], id[1], id[2], id[0], id[2], id[3]);
  }
  build() {
    const g = new THREE.BufferGeometry(), set = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    set('position', this.p, 3); set('normal', this.n, 3); set('aTint', this.c, 3); set('uv', this.uv, 2); set('aLeaf', this.l, 4); g.setIndex(this.i); g.computeBoundingSphere();
    return g;
  }
}

function grow(S, order) {
  seed = 1000 + order * 77;
  const near = new Model(), far = new Model(), dist = new Model(), tint = new THREE.Color(S.tint), bark = new THREE.Color(S.bark), uv = tileUV(S.tile), H = 1 - S.t0, lobes = [];
  const mid = V(0, S.t0 + H * 0.45, 0), rad = V(S.r, H * 0.55, S.r);
  const bend = V(rr(-0.03, 0.03), 0, rr(-0.03, 0.03)), axis = (y) => V(bend.x * Math.sin(y * 3), y, bend.z * Math.sin(y * 3));
  // Kępy: spiralnie po obrysie korony i kilka w osi, żeby środek nie był pusty.
  for (let i = 0; i < S.lobes; i++) {
    if (S.spruce) { const t = (i + 0.5) / S.lobes; lobes.push({ c: axis(S.t0 + H * t), R: S.r * (1.02 - t), t }); continue; }
    const inner = i % 5 === 4, t = Math.min(0.97, (i + rr(0.2, 0.8)) / S.lobes), a = i * 2.399 + rr(-0.35, 0.35), w = S.r * S.prof(t), d = inner ? 0.15 * w : w * rr(0.56, 0.74);
    lobes.push({ c: axis(S.t0 + H * t * 0.93).add(V(Math.cos(a) * d, 0.02, Math.sin(a) * d)), R: S.r * S.k * rr(0.82, 1.18) * (0.72 + 0.28 * S.prof(t)), t });
  }
  const put = (m, L, count, size, every) => {
    for (let i = 0; i < count; i++) {
      let dir, p, plane, n, ao;
      if (S.spruce) {
        const a = (i / count) * 6.283 + L.t * 40 + rr(-0.2, 0.2), q = L.R * rr(0.35, 0.95);
        dir = V(Math.cos(a), 0, Math.sin(a)); p = L.c.clone().addScaledVector(dir, q); p.y -= q * 0.32;
        plane = V(dir.x * 0.45 + rr(-0.2, 0.2), 0.9, dir.z * 0.45 + rr(-0.2, 0.2)).normalize(); n = V(dir.x, 0.55, dir.z).normalize(); ao = 0.25 + 0.75 * (q / Math.max(0.02, L.R)) ** 1.3;
      } else {
        const y = 1 - (2 * (i + 0.5)) / count, a = i * 2.399 + L.t * 9; dir = V(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y));
        const out = L.c.clone().sub(mid).divide(rad);
        if (dir.dot(out) < -0.42) dir.multiplyScalar(-1); // karty od strony pnia przechodzą na zewnątrz
        p = L.c.clone().addScaledVector(dir, L.R * rr(0.62, 1.04)); p.y -= L.R * 0.12;
        const lo = S.t0 + 0.03; if (p.y < lo) p.y = lo + (lo - p.y) * 0.35; // korona podkrzesana do skrajni nad chodnikiem
        const e = p.clone().sub(mid).divide(rad), depth = Math.min(1.05, e.length());
        plane = dir.clone().add(V(rr(-0.75, 0.75), rr(-0.75, 0.75), rr(-0.75, 0.75))).normalize();
        n = e.normalize().multiplyScalar(0.75).addScaledVector(dir, 0.6).add(V(rr(-0.16, 0.16), rr(-0.02, 0.24), rr(-0.16, 0.16))).normalize();
        ao = (0.22 + 0.78 * depth ** 1.7) * (0.80 + 0.20 * dir.y);
      }
      m.card(p, plane, n, size * rr(0.82, 1.18), rand() * 6.283, uv, tint, ao, rand(), S.spruce ? 0.7 : 1);
    }
  };
  for (const L of lobes) put(near, L, S.n, S.s);
  for (const L of lobes) put(far, L, 4, S.s * (S.spruce ? 1.75 : S.name === 'młode' ? 1.75 : 2.05));
  lobes.forEach((L, i) => { if (S.spruce ? i % 2 === 0 : true) put(dist, L, 2, S.s * (S.name === 'młode' ? 2.2 : 2.9)); });
  // Pień i konary.
  const top = S.spruce ? 0.97 : S.t0 + H * 0.62, R = S.trunk, ys = [0, 0.04, S.t0 * 0.7, S.t0 + H * 0.2, S.t0 + H * 0.4, top];
  near.tube(ys.map(axis), [R * 1.55, R * 1.08, R * 0.95, R * 0.72, R * 0.45, R * 0.12], 7, bark);
  if (!S.spruce) for (const L of lobes) {
    if (L.t > 0.86) continue;
    const y0 = Math.max(S.t0 * 0.82, L.c.y - Math.hypot(L.c.x, L.c.z) * rr(0.7, 1.1)), a = axis(Math.min(y0, top * 0.9)), b = a.clone().lerp(L.c, 0.55); b.y += (L.c.y - a.y) * -0.06;
    near.tube([a, b, L.c.clone().addScaledVector(L.c.clone().sub(a).normalize(), L.R * 0.35)], [R * 0.42, R * 0.26, R * 0.07], 4, bark);
  }
  for (const m of [far, dist]) m.tube([axis(0), axis(top * 0.8)], [R * 1.1, R * 0.4], 3, bark);
  // Bryły rzucające cień: mniejsze od korony, więc liście od strony słońca pozostają oświetlone.
  for (const m of [far, dist]) {
    m.tube([axis(0), axis(top * 0.9)], [R * 0.85, R * 0.3], 4, bark, 2);
    if (S.spruce) m.tube([axis(S.t0), axis(0.98)], [S.r * 0.78, 0.004], 7, bark, 2);
    else lobes.forEach((L, i) => {
      if (i % 3 !== 0 && i !== S.lobes - 1) return;
      const g = new THREE.IcosahedronGeometry(L.R * 1.45, 0), q = g.attributes.position; for (let j = 0; j < q.count; j++) { const v = V().fromBufferAttribute(q, j), n = v.clone().normalize(); m.vert(v.add(L.c.clone().lerp(mid, 0.22)), n, bark, 0, 0, [1, 0, 0, 2]); m.i.push(m.p.length / 3 - 1); }
    });
  }
  return [near, far, dist].map((m) => m.build());
}
const MODELS = SPECIES.map(grow);

const uTreeLod = { value: new THREE.Vector4(0, 0, 0, -1) }; // środek i promień strefy pełnych modeli
const WIND = `
  vec3 o = instanceMatrix[3].xyz; float ph = dot(o.xz, vec2(0.11, 0.17)), sw = sin(uTime * 0.9 + ph) + 0.5 * sin(uTime * 2.1 + ph * 1.7);
  float tall = length(instanceMatrix[1].xyz), foot = transformed.y * tall; if (aLeaf.z > 0.9 && foot < 2.75) transformed.y = (2.75 - (2.75 - foot) * 0.12) / tall; // liście nie schodzą poniżej 2,5 m
  transformed.xz += vec2(0.75, 0.6) * sw * 0.0045 * position.y * position.y;
  transformed += vec3(0.7, 1., -0.6) * sin(uTime * (3.4 + aLeaf.y * 1.5) + position.x * 41. + position.z * 33. + ph * 9.) * 0.0022 * aLeaf.z;`;
function makeMaterial(far) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, shadowSide: THREE.BackSide, alphaTest: 0.5, alphaToCoverage: true });
  m.customProgramCacheKey = () => `tree-${far}`;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uTime: worldUniforms.uTime, uTreeLod, tFoliage: { value: foliageAtlas() } });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 aTint; attribute vec4 aLeaf; uniform float uTime; uniform vec4 uTreeLod; varying vec3 tTint; varying vec4 tLeaf; varying vec2 tUv; varying vec3 tPos;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${WIND}\ntTint = aTint; tLeaf = aLeaf; tUv = uv;`)
      .replace('#include <project_vertex>', `#include <project_vertex>\ntPos = (instanceMatrix * vec4(position, 1.)).xyz;
        ${far ? 'if (aLeaf.w > 1.5 || distance(o, uTreeLod.xyz) < uTreeLod.w) gl_Position = vec4(2., 2., 2., 1.);' : ''}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D tFoliage; varying vec3 tTint; varying vec4 tLeaf; varying vec2 tUv; varying vec3 tPos; ${NOISE}`)
      .replace('#include <color_fragment>', `
        bool leaf = tLeaf.w > 0.5; float ao = tLeaf.x;
        ${far ? 'vec4 lf = texture2D(tFoliage, tUv);' : `// Z bliska pole atlasu powtarza się 2 × 2 w karcie (każda ćwiartka odbita inaczej), więc liść ma 7–10 cm. Karty tuż przy oku znikają.
        vec2 au = tUv * vec2(4., 2.), cell = floor(au), sub = fract(au); vec4 lf;
        if (cell.y > 0.5) lf = texture2D(tFoliage, tUv); else {
          sub *= 2.; vec2 id = floor(sub); sub = fract(sub); float flip = nHash(id + floor(tLeaf.y * 97.)); if (flip > 0.5) sub.x = 1. - sub.x; if (fract(flip * 7.) > 0.5) sub = sub.yx;
          lf = textureGrad(tFoliage, (cell + clamp(sub, 0.012, 0.988)) / vec2(4., 2.), dFdx(tUv) * 2., dFdy(tUv) * 2.);
        }
        if (leaf) lf.a *= smoothstep(0.8, 2.0, distance(tPos, cameraPosition));`}
        if (leaf) {
          vec3 fn = cross(dFdx(vViewPosition), dFdy(vViewPosition)); // karta widziana z boku zanika, zamiast rysować smugę
          lf.a *= smoothstep(0.10, 0.34, abs(dot(normalize(fn), normalize(vViewPosition))));
          diffuseColor = vec4(tTint * vColor.rgb * (0.42 + 1.12 * lf.r), lf.a);
          diffuseColor.rgb *= mix(vec3(0.84, 0.96, 1.10), vec3(1.12, 1.03, 0.88), lf.g * 0.6 + tLeaf.y * 0.4); // liście chłodniejsze i żółtsze
        } else {
          float g = nVal(vec2(atan(tPos.x, tPos.z) * 40. + tPos.x * 9. + tPos.z * 9., tPos.y * 3.)), q = nVal(tPos.xy * 5. + tPos.z * 5.);
          diffuseColor.rgb = tTint * (0.68 + 0.36 * g + 0.30 * q);
        }`)
      // Normalne kuliste: bez odwracania na tylnej stronie karty, inaczej korona migocze jasnym i ciemnym.
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.indirectDiffuse *= ao;
        if (leaf) {
          float nl = dot(normal, directLight.direction), soft = saturate((nl + 0.5) / 1.5) - saturate(nl);
          float thru = pow(saturate(dot(-geometryViewDir, directLight.direction)), 5.) * 1.1 + 0.20 * saturate(0.6 - nl); // słońce prześwitujące przez liście
          reflectedLight.directDiffuse *= mix(1., ao, 0.45);
          reflectedLight.directDiffuse += directLight.color * BRDF_Lambert(diffuseColor.rgb) * (soft * 0.55 * ao + thru * ao * vec3(1.02, 1.12, 0.52));
        }`);
  };
  return m;
}
const nearMaterial = makeMaterial(false), farMaterial = makeMaterial(true);
// Do mapy cieni trafiają tylko bryły cienia, z dziurami między liśćmi: stąd plamy światła na chodniku.
const depthMaterial = new THREE.MeshDepthMaterial();
depthMaterial.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aLeaf; varying vec4 dPos;')
    .replace('vHighPrecisionZW = gl_Position.zw;', 'dPos = vec4((instanceMatrix * vec4(position, 1.)).xyz, normal.y > 0.99 ? 0. : aLeaf.x); if (aLeaf.w < 1.5) gl_Position = vec4(2., 2., 2., 1.); vHighPrecisionZW = gl_Position.zw;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 dPos; ${NOISE}`)
    .replace('void main() {', 'void main() {\nif (dPos.w > 0.999 && nVal3(dPos.xyz * 2.3) > 0.56) discard;');
};

// Pełne modele wokół kamery. Zbiór wybieramy po przejściu paru metrów; liczba i strefa zmieniają się klatkę później,
// razem z buforem na karcie graficznej, dlatego podmiana modelu bliskiego na daleki jest niewidoczna.
const all = SPECIES.map(() => ({ m: [], c: [] }));
let nearMeshes = null, dirty = true, pending = null;
const last = new THREE.Vector3(1e9, 0, 0);
function refill(camera) {
  if (pending) { nearMeshes.forEach((m, k) => { m.count = pending[k]; }); uTreeLod.value.copy(pending.zone); pending = null; }
  const e = camera.matrixWorld.elements, x = e[12], y = e[13], z = e[14];
  if (!dirty && Math.hypot(x - last.x, y - last.y, z - last.z) < 6) return;
  dirty = false; last.set(x, y, z);
  pending = nearMeshes.map((mesh, k) => {
    const { m, c } = all[k], M = mesh.instanceMatrix, C = mesh.instanceColor, cap = M.count; let n = 0;
    for (let i = 0, t = 0; i < m.length && n < cap; i += 16, t += 3) {
      if (Math.hypot(m[i + 12] - x, y, m[i + 14] - z) >= NEAR) continue;
      for (let q = 0; q < 16; q++) M.array[n * 16 + q] = m[i + q];
      for (let q = 0; q < 3; q++) C.array[n * 3 + q] = c[t + q];
      n++;
    }
    M.clearUpdateRanges(); C.clearUpdateRanges(); M.addUpdateRange(0, n * 16); C.addUpdateRange(0, n * 3); M.needsUpdate = C.needsUpdate = true;
    return n;
  });
  pending.zone = new THREE.Vector4(x, y, z, NEAR);
}
function makeNear() {
  nearMeshes = SPECIES.map((S, k) => {
    const m = new THREE.InstancedMesh(MODELS[k][0], nearMaterial, 700);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(2100), 3);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    m.count = 0; m.frustumCulled = false; m.receiveShadow = true;
    return m;
  });
  nearMeshes[0].onBeforeRender = (r, s, camera) => refill(camera);
  return nearMeshes;
}

const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const YOUNG = { x: 215, z: -65, r: 150 }; // nowe nasadzenia placu Centralnego i okolic muzeum
function pickSpecies(x, z) {
  const g = hash(Math.floor(x / 46), Math.floor(z / 46)), one = rand();
  if (Math.hypot(x - YOUNG.x, z - YOUNG.z) < YOUNG.r && one < 0.78) return 3;
  if (one < 0.2) return Math.min(4, Math.floor(rand() * 4.12)); // domieszka innych gatunków
  return g < 0.42 ? 0 : g < 0.70 ? 1 : g < 0.86 ? 2 : g < 0.97 ? 3 : 4;
}
// Odległość do najbliższej ściany, żeby korona nie wchodziła w budynek.
function clearance(x, z, walls) {
  let best = 1e9;
  for (const [a, b, c, d] of walls) {
    const ux = c - a, uz = d - b, t = Math.max(0, Math.min(1, ((x - a) * ux + (z - b) * uz) / (ux * ux + uz * uz || 1)));
    best = Math.min(best, Math.hypot(a + ux * t - x, b + uz * t - z));
  }
  return best;
}

export function buildTrees(tile, key) {
  const n = tile.trees.length / 2;
  if (!n) return null;
  seed = [...key].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 2147483646, 7) + 1;
  const walls = [], group = new THREE.Group(), buckets = SPECIES.map(() => []);
  for (const b of tile.buildings) if (b.y0 < 900) { const r = unpack(b.r[0]); r.forEach((a, i) => walls.push([...a, ...r[(i + 1) % r.length]])); }
  const o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const x = tile.trees[2 * i] / 100, z = tile.trees[2 * i + 1] / 100, k = pickSpecies(x, z), S = SPECIES[k];
    const old = 0.35 * hash(Math.floor(x / 70), Math.floor(z / 70) + 9) + 0.65 * rand(), room = clearance(x, z, walls);
    let h = S.h[0] + (S.h[1] - S.h[0]) * old, w = h * rr(0.88, 1.16);
    if (w * S.r * 1.15 > room + 0.4) { w = Math.max(3.5, (room + 0.4) / (S.r * 1.15)); h = Math.min(h, w * 1.7); }
    o.position.set(x, 0, z); o.rotation.y = rand() * 6.283; o.scale.set(w, h, w * rr(0.92, 1.08)); o.updateMatrix();
    const red = k === 1 && rand() < 0.05, l = rr(0.84, 1.14); // pojedyncze klony purpurowe
    if (red) c.setRGB(0.95 * l, 0.30 * l, 0.62 * l); else c.setRGB(rr(0.84, 1.16) * l, l, rr(0.78, 1.1) * l);
    buckets[k].push([o.matrix.clone(), c.clone()]); all[k].m.push(...o.matrix.elements); all[k].c.push(c.r, c.g, c.b);
  }
  buckets.forEach((list, k) => {
    if (!list.length) return;
    const [, far, dist] = MODELS[k], m = new THREE.InstancedMesh(far, farMaterial, list.length);
    list.forEach(([mat, col], i) => { m.setMatrixAt(i, mat); m.setColorAt(i, col); });
    m.customDepthMaterial = depthMaterial; m.castShadow = m.receiveShadow = true; m.computeBoundingSphere();
    m.userData.lod = { at: 230, near: far, far: dist };
    group.add(m);
  });
  dirty = true;
  if (!nearMeshes) group.add(...makeNear());
  return group;
}
