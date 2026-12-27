import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mat as tw, staly, ruchomy } from '../world/przedmioty.js';
import { BREEDS, COATS, dogMesh, coat, DogRig, ROW } from './dog-rig.js';

// Psy, smycze i wózki dziecięce: po jednej siatce instancji. Pies: kształt rasy i umaszczenie w teksturach (numer wierzchołka), kości z dog-rig.js; zachowanie w dogs.js.
const paint = (g, c, leg = 0, py = 0) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, col = Array.isArray(c) ? c : new THREE.Color(c).toArray(), a = new Float32Array(n * 3), b = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a.set(col, i * 3); b[i * 2] = leg; b[i * 2 + 1] = py; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('aLeg', new THREE.BufferAttribute(b, 2)); g.deleteAttribute('uv'); return g; };
const ball = (x, y, z, a, b, c, n = 12) => new THREE.SphereGeometry(1, n, Math.round(n * 0.7)).scale(a, b, c).translate(x, y, z);
const bar = (a, b, r0, r1 = r0, n = 8) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length(); return new THREE.CylinderGeometry(r1, r0, L, n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(L))).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); };

// Wózek spacerowy: gondola z budką, stelaż, koła i rączka w −x. Barwę instancji dostaje tylko płótno gondoli (staly() wyłącza ją dla reszty).
function strollerModel() {
  const M = staly(tw('guma', '#2b2d31')), S = staly(tw('ocynk', '#8d9195')), W = tw('plotno', 1, 1, 1), seat = new THREE.CapsuleGeometry(0.17, 0.42, 6, 16).rotateZ(Math.PI / 2).scale(1, 0.62, 1.05).translate(0.03, 0.66, 0), hood = new THREE.SphereGeometry(0.235, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(1, 1.05, 0.9).rotateZ(0.5).translate(-0.12, 0.74, 0), p = [paint(seat, W), paint(hood, W), paint(ball(-0.03, 0.78, 0, 0.075, 0.07, 0.07), staly(tw('zwykly', '#e2b494'))), paint(ball(0.12, 0.745, 0, 0.17, 0.05, 0.13), staly(tw('plotno', '#d8d2c4'))), paint(new THREE.BoxGeometry(0.42, 0.03, 0.3).translate(0, 0.27, 0), M)];
  for (const s of [-1, 1]) p.push(paint(bar([-0.44, 1.0, s * 0.2], [0.27, 0.16, s * 0.22], 0.012, 0.012, 6), S), paint(bar([0.16, 0.66, s * 0.2], [-0.3, 0.16, s * 0.24], 0.012, 0.012, 6), S), paint(new THREE.TorusGeometry(0.115, 0.022, 8, 18).translate(-0.3, 0.137, s * 0.26), M), paint(new THREE.TorusGeometry(0.08, 0.02, 8, 16).translate(0.3, 0.1, s * 0.22), M), paint(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 10).rotateX(Math.PI / 2).translate(-0.3, 0.137, s * 0.26), S));
  p.push(paint(bar([-0.44, 1.0, -0.2], [-0.44, 1.0, 0.2], 0.017, 0.017, 8), M)); return mergeGeometries(p);
}
const STRAP = ['#8c1f1f', '#1f3f7a', '#2a2a2c', '#2f6b46', '#c4622a', '#6a3f86', '#7a5a3a'].map((c) => new THREE.Color(c)), CLOTH = ['#3b4656', '#5a6b5c', '#8a8d92', '#6b3f44', '#2b2d31'].map((c) => new THREE.Color(c));

const MAX = 40;
const floats = (data, w, h) => { const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
// Jedna siatka na wszystkie rasy: wiersze `shape` to położenia i normalne ras, wiersze `furs` to kolory umaszczeń.
function dogParts() {
  const M = BREEDS.map(dogMesh), n = M[0].pos.length / 3, shape = new Float32Array(n * 4 * M.length * 2), furs = new Float32Array(n * 4 * COATS.length), g = new THREE.BufferGeometry();
  M.forEach((m, b) => { for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { shape[(b * 2 * n + i) * 4 + k] = m.pos[i * 3 + k]; shape[((b * 2 + 1) * n + i) * 4 + k] = m.nor[i * 3 + k]; } });
  COATS.forEach(([b, k], r) => { for (let i = 0; i < n; i++) furs.set(coat(BREEDS[b], k, M[b], i), (r * n + i) * 4); });
  g.setAttribute('position', new THREE.Float32BufferAttribute(M[0].pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(M[0].nor, 3)); g.setAttribute('aBone', new THREE.Float32BufferAttribute(M[0].bone, 3)); g.setIndex(M[0].idx); return { g, shape: floats(shape, n, M.length * 2), furs: floats(furs, n, COATS.length) };
}
const DOG_VERT = `attribute vec3 aBone; attribute vec4 iDog; uniform sampler2D uShape, uFurs, uBones; varying vec4 vFur; varying vec3 vCoat;
  mat4 dogBone(float b) { int x = int(b + 0.5) * 3, y = int(iDog.x + 0.5); vec4 p = texelFetch(uBones, ivec2(x, y), 0), q = texelFetch(uBones, ivec2(x + 1, y), 0), r = texelFetch(uBones, ivec2(x + 2, y), 0); return mat4(p.x, q.x, r.x, 0., p.y, q.y, r.y, 0., p.z, q.z, r.z, 0., p.w, q.w, r.w, 1.); }`;
const DOG_FUR = `float dogHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float dogNoise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(dogHash(i), dogHash(i + vec3(1, 0, 0)), f.x), mix(dogHash(i + vec3(0, 1, 0)), dogHash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(dogHash(i + vec3(0, 0, 1)), dogHash(i + vec3(1, 0, 1)), f.x), mix(dogHash(i + vec3(0, 1, 1)), dogHash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`;

export class Extras {
  constructor(scene) {
    this.scene = scene; const mesh = (g, n, m, d) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (d) o.customDepthMaterial = d; o.setColorAt(0, CLOTH[0]); o.count = 0; scene.add(o); return o; };
    this.carts = mesh(strollerModel(), 40, ruchomy('rzeczy'), null);
    // Psy.
    const { g, shape, furs } = dogParts(); this.bones = new Float32Array(MAX * ROW * 4); this.boneMap = floats(this.bones, ROW, MAX); this.info = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iDog', this.info);
    const mat = new THREE.MeshLambertMaterial(), deep = new THREE.MeshDepthMaterial({ depthPacking: THREE.BasicDepthPacking }); mat.customProgramCacheKey = () => 'psy'; deep.customProgramCacheKey = () => 'psy-cien';
    const patch = (sh, near) => { Object.assign(sh.uniforms, { uShape: { value: shape }, uFurs: { value: furs }, uBones: { value: this.boneMap } }); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${DOG_VERT}`).replace(near ? '#include <beginnormal_vertex>' : '#include <begin_vertex>', `int dogB = int(iDog.y + 0.5) * 2; vec3 dogP = texelFetch(uShape, ivec2(gl_VertexID, dogB), 0).xyz; mat4 dogM = dogBone(aBone.x) * (1. - aBone.z) + dogBone(aBone.y) * aBone.z;
      ${near ? 'vec3 objectNormal = mat3(dogM) * texelFetch(uShape, ivec2(gl_VertexID, dogB + 1), 0).xyz; vFur = texelFetch(uFurs, ivec2(gl_VertexID, int(iDog.z + 0.5)), 0); vCoat = dogP;' : 'vec3 transformed = (dogM * vec4(dogP, 1.)).xyz;'}`); if (near) sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = (dogM * vec4(dogP, 1.)).xyz;'); };
    deep.onBeforeCompile = (sh) => patch(sh, false);
    mat.onBeforeCompile = (sh) => { patch(sh, true); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vFur; varying vec3 vCoat; ${DOG_FUR}`).replace('#include <color_fragment>', `{ float w = length(fwidth(vCoat)), near = 1. - smoothstep(0.002, 0.007, w), hair = dogNoise(vCoat * vec3(70., 190., 190.)) * 0.6 + dogNoise(vCoat * vec3(150., 420., 420.)) * 0.4, lock = dogNoise(vCoat * vec3(22., 46., 46.)); vec3 c = vFur.rgb;
        if (vFur.a > 1.5) c = vColor.rgb; else if (vFur.a > 0.5) c *= mix(1., 0.55 + 0.9 * hair, near * 0.8) * (0.82 + 0.36 * lock); diffuseColor.rgb = c; }`); };
    this.dogs = mesh(g, MAX, mat, deep);
    // Smycz: rura wzdłuż łuku od dłoni przez środek (z bezwładnością, liczony w `rope`) do obroży.
    const L = new THREE.CylinderGeometry(1, 1, 1, 5, 14, true), at = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage); L.setAttribute(n, a); return a; }; this.from = at('iFrom'); this.mid = at('iMid'); this.to = at('iTo');
    const rope = new THREE.MeshLambertMaterial(), ropeDeep = new THREE.MeshDepthMaterial({ depthPacking: THREE.BasicDepthPacking }); rope.customProgramCacheKey = () => 'smycz'; ropeDeep.customProgramCacheKey = () => 'smycz-cien';
    const bend = `float rt = position.y + 0.5; vec3 rp = mix(mix(iFrom.xyz, iMid.xyz, rt), mix(iMid.xyz, iTo.xyz, rt), rt), rd = normalize(mix(iMid.xyz - iFrom.xyz, iTo.xyz - iMid.xyz, rt) + vec3(1e-5, 0., 0.)), rs = normalize(cross(rd, abs(rd.y) > 0.95 ? vec3(1., 0., 0.) : vec3(0., 1., 0.))), ru = cross(rs, rd); rp.y = max(rp.y, iFrom.w); vec3 rn = rs * position.x + ru * position.z;`;
    rope.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iFrom, iMid, iTo;').replace('#include <beginnormal_vertex>', `${bend} vec3 objectNormal = rn;`).replace('#include <begin_vertex>', 'vec3 transformed = rp + rn * iMid.w;'); };
    ropeDeep.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iFrom, iMid, iTo;').replace('#include <begin_vertex>', `${bend} vec3 transformed = rp + rn * iMid.w;`); };
    this.lines = mesh(L, MAX, rope, ropeDeep); this.o = new THREE.Object3D(); this.one = new THREE.Matrix4(); for (let i = 0; i < MAX; i++) this.lines.setMatrixAt(i, this.one);
  }
  begin() { this.dogs.count = this.carts.count = this.lines.count = 0; }
  put(m, x, y, z, ang, k, color) { const i = m.count++, o = this.o; o.position.set(x, y, z); o.rotation.set(0, -ang, 0); o.scale.setScalar(k); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, color); return i; }
  stroller(x, y, z, ang, s) { if (this.carts.count < 40) this.put(this.carts, x, y, z, ang, 1, CLOTH[Math.floor(s * 997) % CLOTH.length]); }
  // Pies z dogs.js; `hand` = dłoń pana, `floor(x, z)` = wysokość podłoża pod łapami, `far` = daleko: bez wyszukiwania podłoża.
  dog(d, hand, floor, dt, far) {
    if (this.dogs.count >= MAX) return; const i = this.put(this.dogs, d.x, d.y, d.z, d.ang, 1, STRAP[Math.floor(d.seed * 611) % STRAP.length]), rig = (d.rig ??= new DogRig(d.breed, d.seed)), y = d.y;
    rig.step(dt, { x: d.x, y, z: d.z, ang: d.ang, v: d.v, turn: d.turn, act: d.act, look: d.gaze, joy: d.joy, hau: d.hau }, far ? () => y : floor, this.bones, i * ROW * 4); this.info.setXYZW(i, i, d.breed, d.coat, d.seed); this.rope(d, rig.collar, hand, dt, y);
  }
  rope(d, c, hand, dt, y) {
    const n = this.lines.count++, tx = d.loose ? hand[0] : c[0], ty = d.loose ? hand[1] - 0.06 : c[1], tz = d.loose ? hand[2] + 0.03 : c[2], D = Math.hypot(tx - hand[0], ty - hand[1], tz - hand[2]), L = d.loose ? 0.95 : Math.max(D, Math.min(d.long, D * 1.04 + 0.42)) /* nadmiar pan zbiera w dłoni */, sag = Math.min(1.1, Math.sqrt(Math.max(0, (3 * D * (L - D)) / 8 + (L - D) ** 2 * 0.2)));
    // Środek smyczy goni swoje miejsce jak ciężarek na sprężynie: przy szarpnięciu faluje, a napięta smycz go wygasza.
    const m = [(hand[0] + tx) / 2, Math.max(y + 0.02, (hand[1] + ty) / 2 - sag), (hand[2] + tz) / 2], q = (d.mid ??= { p: [...m], v: [0, 0, 0] }), k = 70 + 500 * (D / L) ** 8, damp = 9 + 25 * (D / L) ** 8, h = Math.min(dt, 0.05) / 3; if (Math.hypot(q.p[0] - m[0], q.p[2] - m[2]) > 1.5) { q.p = [...m]; q.v = [0, 0, 0]; }
    for (let s = 0; s < 3; s++) for (let j = 0; j < 3; j++) { q.v[j] += ((m[j] - q.p[j]) * k - q.v[j] * damp) * h; q.p[j] += q.v[j] * h; }
    const p = q.p; this.from.setXYZW(n, hand[0], hand[1], hand[2], y + 0.012); this.mid.setXYZW(n, 2 * p[0] - (hand[0] + tx) / 2, 2 * p[1] - (hand[1] + ty) / 2, 2 * p[2] - (hand[2] + tz) / 2, 0.0065); this.to.setXYZW(n, tx, ty, tz, 0); this.lines.setColorAt(n, STRAP[Math.floor(d.seed * 611) % STRAP.length]);
  }
  end() { for (const m of [this.dogs, this.carts, this.lines]) { m.visible = m.count > 0; if (!m.count) continue; m.instanceMatrix.needsUpdate = m !== this.lines; m.instanceColor.needsUpdate = true; } if (this.dogs.count) { this.boneMap.needsUpdate = this.info.needsUpdate = this.from.needsUpdate = this.mid.needsUpdate = this.to.needsUpdate = true; } }
}
