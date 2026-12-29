import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GOLAB } from './drobne-dane.js';
import { WRONA } from './wrona-dane.js';
import { worldUniforms } from '../world/shared.js';
import { Koty } from './koty.js';
import { Stada } from './stada.js';

// Gołębie na placach, które zrywają się przed graczem i siadają gdzie indziej, oraz jerzyki krążące nad otwartymi miejscami.
const BLISKO = 14, TAU = Math.PI * 2, rnd = Math.random, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
// aW = (skrzydło: strona ±1, rozpiętość 0…1; głowa: 2)
const tag = (g, c, w = 0, s = 0) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, col = new THREE.Color(c), a = new Float32Array(n * 3), b = new Float32Array(n * 2), p = g.attributes.position; for (let i = 0; i < n; i++) { col.toArray(a, i * 3); b[i * 2] = w; b[i * 2 + 1] = s === 'z' ? clamp((Math.abs(p.getZ(i)) - 0.035) / 0.29) : s; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('aW', new THREE.BufferAttribute(b, 2)); g.deleteAttribute('uv'); return g; };
const ball = (x, y, z, a, b, c, n = 10) => new THREE.SphereGeometry(1, n, Math.ceil(n * 0.7)).scale(a, b, c).translate(x, y, z);
const poly = (pts, tri) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tri.flatMap((i) => pts[i]), 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(tri.length * 2), 2)); return g; };

// Gołąb: pobrany model (kenchoo, CC BY, docs/modele.md) w dwóch wersjach, 900 i 260 trójkątów, z teksturą. Model ma skrzydła złożone, więc rozłożone w locie są nasze, barwione wierzchołkami.
const BIALY = [0.99, 0.99], bajty = (T, s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
// Wrona: ten sam układ i shader co gołąb, barwa z wierzchołków zamiast tekstury; w stadzie stoi powiększona (WRONA_SKALA).
const WRONA_SKALA = 1.45;
function pigeon(k) {
  const D = GOLAB[k] ?? WRONA, crow = D === WRONA, P = bajty(Int16Array, D.p), N = bajty(Int8Array, D.n), n = P.length / 3, U = crow ? null : bajty(Uint16Array, D.u), K = crow ? bajty(Uint8Array, D.c) : null, w = new Float32Array(n * 2), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(P, (v) => v / 5e4), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(N, (v) => v / 127), 3)); g.setAttribute('uv', new THREE.BufferAttribute(U ? Float32Array.from(U, (v) => v / 65535) : Float32Array.from({ length: n * 2 }, () => BIALY[0]), 2)); g.setAttribute('color', new THREE.BufferAttribute(K ? Float32Array.from(K, (v) => (v / 255) ** 2) : new Float32Array(n * 3).fill(1), 3));
  for (let i = 0; i < n; i++) { w[i * 2] = 2; const x = P[i * 3] / 5e4, y = P[i * 3 + 1] / 5e4; w[i * 2 + 1] = clamp((y - 0.135) / 0.075) * clamp((x + 0.01) / 0.05); } // głowa rusza się cała, szyja się naciąga
  g.setAttribute('aW', new THREE.BufferAttribute(w, 2)); g.setIndex(new THREE.BufferAttribute(bajty(Uint16Array, D.i), 1)); const p = [g.toNonIndexed()];
  for (const s of [-1, 1]) { const W = [[0.06, 0.155, s * 0.035], [-0.065, 0.155, s * 0.035], [0.065, 0.155, s * 0.17], [-0.075, 0.155, s * 0.17], [0.025, 0.155, s * 0.33], [-0.05, 0.155, s * 0.3]], T = [0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4], f = tag(poly(W, [...T, ...[...T].reverse()]), crow ? '#24242a' : '#8f867c', s, 'z'), c = f.attributes.position.count, C = f.attributes.color; for (let i = 0; i < c; i++) if (crow || f.attributes.position.getX(i) < -0.04 || Math.abs(f.attributes.position.getZ(i)) > 0.29) C.setXYZ(i, 0.045, 0.04, 0.038); f.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: c }, () => BIALY).flat(), 2)); p.push(f); }
  return mergeGeometries(p);
}
function swift() { // sierp skrzydeł i widlasty ogon, przód w +x
  const c = '#1f1b19', W = [[0.045, 0, 0], [-0.02, 0, 0], [0.05, 0, 0.09], [-0.005, 0, 0.09], [-0.03, 0, 0.21]], p = [tag(ball(0, 0, 0, 0.085, 0.02, 0.022, 8), c), tag(poly([[-0.07, 0, -0.01], [-0.07, 0, 0.01], [-0.14, 0, -0.03], [-0.14, 0, 0.03], [-0.1, 0, 0]], [0, 4, 2, 1, 3, 4, 0, 2, 4, 1, 4, 3]), c)];
  for (const s of [-1, 1]) { const T = [0, 1, 2, 1, 3, 2, 2, 3, 4]; p.push(tag(poly(W.map(([x, y, z]) => [x, y, z * s]), [...T, ...[...T].reverse()]), c, s, 'z')); } return mergeGeometries(p);
}
function material(key) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true }); if (key === 'golab') { const b = import.meta.env?.BASE_URL ?? '/'; m.map = new THREE.TextureLoader().load(`${b}modele/golab.webp`); m.map.flipY = false; m.map.colorSpace = THREE.SRGBColorSpace; m.map.anisotropy = 4; } m.customProgramCacheKey = () => `ptak-${key}`; // iF: zamach (kąt), rozłożenie, ruch głowy
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.BasicDepthPacking }); d.customProgramCacheKey = () => `ptak-cien-${key}`;
  m.onBeforeCompile = d.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aW; attribute vec3 iF;').replace('#include <begin_vertex>', `#include <begin_vertex>
    if (abs(abs(aW.x) - 1.) < 0.1) { float z0 = transformed.z, a = iF.x * (0.75 + 0.5 * aW.y); transformed.z = sign(z0) * min(abs(z0), 0.035) + (z0 - sign(z0) * min(abs(z0), 0.035)) * cos(a) * iF.y; transformed.y += max(0., abs(z0) - 0.035) * sin(a) * iF.y; transformed.x = mix(-0.03, transformed.x - 0.03 * aW.y * (1. - cos(a)), iF.y); if (iF.y < 0.05) transformed.y = 0.13; }
    if (aW.x > 1.5) { transformed.x += aW.y * (iF.z * 0.022 + max(0., iF.z - 1.) * 0.05); transformed.y -= aW.y * max(0., iF.z - 1.) * 0.15; }`); };
  return [m, d];
}

export class Birds {
  constructor(scene, homes, pool, city = null) {
    this.homes = homes; this.flap = null; const mesh = (g, n, key) => { const f = (g.f = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('iF', f); const [m, d] = material(key), o = new THREE.InstancedMesh(g, m, n); o.customDepthMaterial = d; o.frustumCulled = false; o.castShadow = key === 'golab'; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.count = 0; scene.add(o); return o; };
    const N = 9; this.flocks = homes.map(([x, z]) => ({ x, z, busy: 0, birds: Array.from({ length: 5 + Math.floor(rnd() * N) }, () => { const a = rnd() * TAU, r = Math.sqrt(rnd()) * 1.5; return { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, y: 0, ang: rnd() * TAU, t: rnd() * 3, mode: 0, walk: 0, crow: false, tone: 0.7 + rnd() * 0.5 }; }) }));
    this.flocks.forEach((f, i) => { if (i % 3 === 0) f.birds.slice(0, 2).forEach((b) => { b.crow = true; b.tone = 0.9 + rnd() * 0.25; }); }); new Koty(scene, pool);
    { const n = this.flocks.reduce((n, f) => n + f.birds.length, 0) || 1; this.pigeons = [0, 1, 2].map((k) => mesh(pigeon(k), k === 2 ? Math.ceil(this.flocks.length / 3) * 2 || 1 : n, 'golab')); this.pigeons[1].material = this.pigeons[2].material = this.pigeons[0].material; } /* gołębie bliżej niż BLISKO m i dalej, wrony */ this.swifts = mesh(swift(), 42, 'jerzyk'); this.o = new THREE.Object3D(); this.col = new THREE.Color(); this.last = null;
    this.sky = [[205, 60], [60, -225], [320, 190], [-110, 230], [-330, 60], [400, -60]]; this.sw = Array.from({ length: 42 }, (_, i) => ({ g: i % 3, r: 16 + rnd() * 38, h: 24 + rnd() * 24, w: (rnd() < 0.5 ? -1 : 1) * (0.24 + rnd() * 0.2), p: (i % 7) * 0.24 + rnd() * 0.3, q: rnd() * TAU, k: 0.3 + rnd() * 0.5 }));
    this.stada = city ? new Stada(scene, city, this.pigeons[1].geometry, this.pigeons[2].geometry, this.pigeons[0].material) : null; // przeloty nad miastem
    pool.hooks.push((dt, t, C) => { this.update(dt, t, C); const n = worldUniforms.uNight.value; this.stada?.update(dt, C, n > 0.5, n > 0.05); });
  }
  scare(f, C) {
    let best = this.homes.filter((h) => Math.hypot(h[0] - f.x, h[1] - f.z) > 22 && Math.hypot(h[0] - C.x, h[1] - C.z) > 25).sort((a, b) => Math.hypot(a[0] - f.x, a[1] - f.z) - Math.hypot(b[0] - f.x, b[1] - f.z)).slice(0, 3); const to = best.length ? best[Math.floor(rnd() * best.length)] : [f.x, f.z];
    const D = Math.hypot(to[0] - f.x, to[1] - f.z), away = Math.atan2(f.z - C.z, f.x - C.x); f.x = to[0]; f.z = to[1]; this.flap = { x: f.birds[0].x, z: f.birds[0].z, n: f.birds.length, id: (this.flap?.id ?? 0) + 1 };
    for (const b of f.birds) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * 1.6, e = away + (rnd() - 0.5) * 0.9, R = 7 + rnd() * 6; Object.assign(b, { mode: 1, t: -rnd() * 0.45, T: 2.6 + D / 8.5 + rnd() * 1.6, a: [b.x, 0, b.z], b: [b.x + Math.cos(e) * R, 7 + rnd() * 3, b.z + Math.sin(e) * R], c: [to[0] + (b.x - to[0]) * 0.25 + Math.sin(e) * 10, 11 + rnd() * 6, to[1] + (b.z - to[1]) * 0.25 - Math.cos(e) * 10], d: [to[0] + Math.cos(a) * r, 0, to[1] + Math.sin(a) * r] }); }
  }
  update(dt, t, C) {
    const o = this.o, ile = [0, 0, 0]; const v = this.last && dt > 0 ? Math.hypot(C.x - this.last[0], C.z - this.last[1]) / dt : 0; this.last = [C.x, C.z];
    for (const f of this.flocks) {
      const D = Math.hypot(f.x - C.x, f.z - C.z); if (D > 150 && !f.birds.some((b) => b.mode)) continue;
      if (!this.night && C.y < 5 && !f.birds[0].mode && v < 60 && f.birds.some((b) => Math.hypot(b.x - C.x, b.z - C.z) < 2.9 + Math.min(4, v * 0.55))) this.scare(f, C);
      for (const b of f.birds) {
        let flap = 0, open = 0, head = 0, pitch = 0; b.t += dt;
        if (b.mode) { // lot po krzywej Béziera: ostre wybicie, przelot, lądowanie z hamowaniem
          const u = clamp(b.t / b.T), s = u < 0.12 ? u * u * 3.6 : 0.0518 + (u - 0.12) * 1.0775, q = clamp(s), w = [(1 - q) ** 3, 3 * q * (1 - q) ** 2, 3 * q * q * (1 - q), q ** 3], g = (k) => w[0] * b.a[k] + w[1] * b.b[k] + w[2] * b.c[k] + w[3] * b.d[k], x = g(0), y = g(1), z = g(2), dx = x - b.x, dz = z - b.z;
          if (b.t > 0 && Math.hypot(dx, dz) > 1e-4) b.ang = Math.atan2(dz, dx); pitch = b.t > 0 ? clamp(Math.atan2(y - b.y, Math.hypot(dx, dz) + 1e-4), -0.5, 0.9) * 0.6 + (u > 0.9 ? 0.6 : 0) : 0; b.x = x; b.y = y; b.z = z;
          if (b.t > 0) { const glide = u > 0.45 && Math.sin(b.t * 1.9 + b.tone * 9) > 0.35 && u < 0.88 ? 1 : 0; b.g = (b.g ?? 0) + (glide - (b.g ?? 0)) * Math.min(1, dt * 8); flap = (0.25 + Math.sin(b.t * TAU * 7.5 + b.tone * 20) * 1.05) * (1 - b.g) + 0.32 * b.g; open = 1; }
          if (u >= 1) { b.mode = 0; b.t = 0; b.y = 0; b.walk = 0; }
        } else {
          if (b.t > 0 && b.t > (b.next ?? 0)) { b.t = 0; b.next = 0.8 + rnd() * 2.6; b.walk = rnd() < 0.55 ? 1 : 0; b.aim = Math.hypot(b.x - f.x, b.z - f.z) > 1.7 ? Math.atan2(f.z - b.z, f.x - b.x) + (rnd() - 0.5) : b.ang + (rnd() - 0.5) * 2.4; b.ph = rnd() * 9; }
          if (b.walk) { b.ang += Math.atan2(Math.sin(b.aim - b.ang), Math.cos(b.aim - b.ang)) * Math.min(1, dt * 5); b.x += Math.cos(b.ang) * 0.3 * dt; b.z += Math.sin(b.ang) * 0.3 * dt; head = 0.5 + 0.5 * Math.sin(b.t * 17); } else head = clamp(Math.sin(b.t * 6 + (b.ph ?? 0)) * 1.8 - 0.3, 0, 1) * 1.05 + (Math.sin(b.t * 6 + (b.ph ?? 0)) > 0.6 ? 0.9 : 0);
        }
        o.position.set(b.x, b.y, b.z); o.rotation.set(0, -b.ang, pitch, 'YXZ'); o.scale.setScalar((b.crow ? WRONA_SKALA : 1.12) * (this.rosnie > 1 ? 1 + (this.rosnie - 1) * Math.min(1, Math.max(0, (Math.hypot(b.x - C.x, b.z - C.z) - 6) / 9)) : 1)); o.updateMatrix(); const z = b.crow ? 2 : Math.hypot(b.x - C.x, b.y - C.y, b.z - C.z) < BLISKO ? 0 : 1, m = this.pigeons[z], i = ile[z]++; m.setMatrixAt(i, o.matrix); m.setColorAt(i, this.col.setScalar(b.tone)); m.geometry.f.setXYZ(i, flap, open, head);
      }
    }
    this.pigeons.forEach((m, k) => { m.count = ile[k]; m.visible = ile[k] > 0 && !this.night; m.instanceMatrix.needsUpdate = m.geometry.f.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
    // Jerzyki: trzy stada nad najbliższymi otwartymi miejscami.
    const S = this.swifts, G = S.geometry.f, near = this.sky.map((p) => [Math.hypot(p[0] - C.x, p[1] - C.z), p]).sort((a, b) => a[0] - b[0]);
    this.sw.forEach((b, k) => { const c = near[b.g][1], at = (q) => { const a = b.p + q * b.w, r = b.r * (1 + 0.45 * Math.sin(q * b.k + b.q)); return [c[0] + Math.cos(a) * r + 22 * Math.sin(q * 0.11 + b.g * 2), b.h + 6 * Math.sin(q * b.k * 1.3 + b.q), c[1] + Math.sin(a) * r * 0.8 + 18 * Math.cos(q * 0.09 + b.g)]; }, [x, y, z] = at(t), [X, Y, Z] = at(t + 0.1), burst = Math.sin(t * 0.9 + b.q * 3) > 0.1;
      o.position.set(x, y, z); o.rotation.set(-Math.sign(b.w) * -0.7 * (1 + 0.4 * Math.sin(t * b.k + b.q)), -Math.atan2(Z - z, X - x), Math.atan2(Y - y, Math.hypot(X - x, Z - z)), 'YXZ'); o.scale.setScalar(1.15); o.updateMatrix(); S.setMatrixAt(k, o.matrix); G.setXYZ(k, burst ? 0.12 + 0.6 * Math.sin(t * TAU * 8 + b.q) : 0.12, 1, 0); });
    S.count = this.sw.length; S.visible = !this.night; S.instanceMatrix.needsUpdate = G.needsUpdate = true; this.swiftAt = near[0];
  }
}
