import * as THREE from 'three';
import * as trees from './trees.js';
import { crossCards, isLawn, plantMaterial } from './grass.js';
import { TILE } from './flowers-atlas.js';
import { NOISE } from './noise.js';
import { worldUniforms } from './shared.js';
import { Ground } from '../people/podloze.js';
import { CO, ILE, lekkie, podloze, POLE, Sciolka } from '../data/sciolka.js';

// Liście, piach, chwasty i drobne śmieci przy graczu oraz ich ruch: podmuchy, pęd aut i deski, liście spadające z drzew.
// Co i gdzie leży, liczy src/data/sciolka.js polami 8 m; tu są cztery siatki instancji i jedna mała na to, co właśnie leci.
// Leżący liść, który poderwie auto, znika z pola i ląduje gdzie indziej jako ten sam liść, więc nic się nie podwaja.
const REACH = [0, 27, 40], SHARE = [0, 0.5, 1]; // zasięg w metrach i część rzeczy na poziomach 0–2
const CAPS = { drobne: 9000, piach: 1400, chwasty: 420, kubki: 60, lot: 160 }, MOVE = 3, FLY = 10; // FLY + kąt w iVar.w: rzecz w locie
const HIGH = 24; // z tej wysokości drobiazgów już nie widać

let sheet; const atlas = () => { if (!sheet) { sheet = new THREE.TextureLoader().load(`${import.meta.env?.BASE_URL ?? '/'}tex/sciolka.webp`); sheet.colorSpace = THREE.SRGBColorSpace; sheet.anisotropy = 4; } return sheet; };
const uniforms = { uReach: { value: REACH[2] }, uShown: { value: 0 } }; // uShown: 0 → 1 po pierwszym ułożeniu
const HEAD = 'attribute vec4 iPos, iVar; uniform float uReach, uShown; mat2 yaw(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }';

// Płaska rzecz z atlasu: liść wygięty w łódkę, papier lekko pofalowany, niedopałek i kapsel płaskie. Z odległością ubywa po jednej, według kolejności w iVar.w.
function flatMaterial() {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaTest: 0.5, alphaToCoverage: true });
  m.customProgramCacheKey = () => 'sciolka';
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms, { tLitter: { value: atlas() } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${HEAD} varying vec2 lUv; varying vec3 lTint;`)
      .replace('#include <beginnormal_vertex>', `
        float kind = floor(iVar.x), slim = 1. - 0.9 * (iVar.x - kind), fly = step(5., iVar.w), rnd = fract(sin(dot(iPos.xy, vec2(12.99, 78.23))) * 43758.5);
        float bend = kind < 23.5 ? 0.35 + 1.25 * rnd : kind < 24.5 || abs(kind - 27.) < 0.5 || abs(kind - 30.) < 0.5 ? 0. : 0.35, tilt = (iVar.w - ${FLY}.) * fly, ct = cos(tilt), st = sin(tilt); mat2 turn = yaw(iPos.z);
        vec3 objectNormal = normalize(vec3(-2. * bend * position.x, 1., -0.9 * bend * position.z)); objectNormal.yz = vec2(ct * objectNormal.y - st * objectNormal.z, st * objectNormal.y + ct * objectNormal.z); objectNormal.xz = turn * objectNormal.xz;`)
      .replace('#include <begin_vertex>', `
        float far = distance(iPos.xy, cameraPosition.xz), lim = uReach * (0.55 + 0.45 * (1. - iVar.w * (1. - fly))) * (iPos.w < 0.06 ? 0.55 : 1.);
        vec3 transformed = vec3(position.x * slim, bend * (position.x * position.x + 0.45 * position.z * position.z), position.z) * iPos.w * uShown * (1. - smoothstep(lim * 0.82, lim, far));
        transformed.yz = vec2(ct * transformed.y - st * transformed.z, st * transformed.y + ct * transformed.z); transformed.xz = turn * transformed.xz + iPos.xy; transformed.y += iVar.y + 0.005;
        lUv = vec2((mod(kind, 8.) + 0.012 + 0.976 * uv.x) / 8., 1. - (floor(kind / 8.) + 0.988 - 0.976 * uv.y) / 4.);
        lTint = vec3(mod(iVar.z, 256.), mod(floor(iVar.z / 256.), 256.), floor(iVar.z / 65536.)) / 255.; lTint *= 2. * lTint;`);
    // Mipmapy rozrzedzają kształt, więc z daleka krycie rośnie; spód liścia jest bledszy.
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tLitter; varying vec2 lUv; varying vec3 lTint;')
      .replace('#include <color_fragment>', `vec4 lf = texture2D(tLitter, lUv); vec2 tx = lUv * vec2(1024., 512.); lf.a *= 1. + 0.35 * max(0., 0.5 * log2(max(dot(dFdx(tx), dFdx(tx)), dot(dFdy(tx), dFdy(tx)))));
        if (lf.a < 0.02) discard; diffuseColor.rgb = lf.rgb * lTint * (gl_FrontFacing ? 1. : 1.15); diffuseColor.a = min(1., lf.a);`);
  };
  return m;
}
// Piach: miękka smuga o postrzępionym brzegu; ziarno widać tylko z bliska.
function sandMaterial() {
  const m = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false });
  m.customProgramCacheKey = () => 'sciolka-piach';
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${HEAD} varying vec4 sP; varying vec2 sW;`)
      .replace('#include <begin_vertex>', `vec3 transformed = vec3(position.x * iPos.w, 0.003, position.z * iVar.x); transformed.xz = yaw(iPos.z) * transformed.xz + iPos.xy;
        sW = transformed.xz; sP = vec4(position.xz * 2., iVar.y * uShown, 1. - smoothstep(uReach * 0.62, uReach * 0.98, distance(iPos.xy, cameraPosition.xz)));`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 sP; varying vec2 sW; ${NOISE}`)
      .replace('#include <color_fragment>', `float px = max(length(dFdx(sW)), length(dFdy(sW))), fine = 1. - smoothstep(0.004, 0.02, px), big = nVal(sW * 2.3), mid = nVal(sW * 9.), grit = nHash(floor(sW * 190.));
        float body = (1. - sP.y * sP.y) * (1. - sP.x * sP.x * sP.x * sP.x), a = smoothstep(0.18, 0.85, body * (0.55 + 0.55 * big + 0.35 * mid)) * sP.z * sP.w;
        a *= mix(1., 0.62 + 0.76 * step(0.42, grit), fine); if (a < 0.01) discard;
        diffuseColor = vec4(mix(vec3(0.200, 0.172, 0.128), vec3(0.330, 0.285, 0.210), 0.45 * mid + 0.55 * mix(0.5, grit, fine)), min(0.75, a));`);
  };
  return m;
}
// Papierowy kubek leżący na boku, z wieczkiem albo bez.
function cup() {
  const g = new THREE.CylinderGeometry(0.041, 0.029, 0.105, 14, 3, true), c = [], p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); c.push(y > 0.05 ? 1 : 0, Math.abs(y) < 0.02 ? 1 : 0, 0); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.rotateZ(Math.PI / 2 + 0.115); g.translate(0, 0.036, 0); return g;
}
function cupMaterial() {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, vertexColors: true });
  m.customProgramCacheKey = () => 'sciolka-kubek';
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${HEAD} varying float cQ;`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normal; objectNormal.xz = yaw(iPos.z) * objectNormal.xz;')
      .replace('#include <begin_vertex>', 'vec3 transformed = position * iPos.w * uShown * (1. - smoothstep(uReach * 0.8, uReach, distance(iPos.xy, cameraPosition.xz))); transformed.xz = yaw(iPos.z) * transformed.xz + iPos.xy; transformed.y += iVar.y; cQ = iVar.x;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float cQ;')
      .replace('#include <color_fragment>', `vec3 paper = cQ < 0.45 ? vec3(0.36, 0.24, 0.14) : vec3(0.62, 0.60, 0.56), band = cQ < 0.45 ? vec3(0.55, 0.50, 0.42) : cQ < 0.75 ? vec3(0.10, 0.22, 0.17) : vec3(0.36, 0.09, 0.06);
        diffuseColor.rgb = mix(mix(paper, band, smoothstep(0.4, 0.6, vColor.g)), vec3(0.66, 0.65, 0.62), smoothstep(0.7, 0.9, vColor.r)) * (gl_FrontFacing ? 1. : 0.55);`);
  };
  return m;
}

function set(name, geometry, material, cap) {
  const g = new THREE.InstancedBufferGeometry(); g.index = geometry.index; for (const k in geometry.attributes) g.setAttribute(k, geometry.attributes[k]);
  const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage), b = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iPos', a); g.setAttribute('iVar', b); g.instanceCount = 0;
  const m = new THREE.Mesh(g, material); m.name = `ściółka ${name}`; m.frustumCulled = m.matrixAutoUpdate = false; m.receiveShadow = true;
  return { m, g, a, b, A: a.array, B: b.array, cap, n: 0, send(n) { this.n = g.instanceCount = n; for (const t of [a, b]) { t.clearUpdateRanges(); if (n) { t.addUpdateRange(0, n * 4); t.needsUpdate = true; } } } };
}

const TAU = Math.PI * 2, key = (i, j) => i * 100003 + j, rand = Math.random; // ruch jest losowy, powtarzalne jest tylko rozmieszczenie
export class Litter {
  constructor(scene, city) { this.scene = scene; this.city = city; this.cells = new Map(); this.queue = []; this.fly = []; this.eye = null; this.last = 0; this.tick = 0; this.gust = 4; this.drop = 3; this.wind = [0.6, 0.3]; this.set(2); }
  // Poziom z opcji graficznych: 0 nic, 1 rzadziej i bliżej, 2 wszystko. Działa od następnej klatki.
  set(v) {
    this.level = Math.max(0, Math.min(2, Math.round(Number(v) || 0))); uniforms.uReach.value = REACH[this.level] || 1; this.stale = true;
    if (this.group) { this.group.visible = this.level > 0; if (!this.level) { this.land(); this.cells.clear(); this.queue = []; this.at = null; } }
  }
  // Kolizje i mapa jezdni powstają z ruchem ulicznym (`userData.ruch` = TrafficView); wtedy siatki wchodzą do sceny, jeszcze przed World.warm().
  enter(ruch) {
    this.plan = new Sciolka(this.city, { ...podloze(ruch.collision, Ground.of(this.city)), trawa: isLawn, drzewo: (x, z) => trees.treeAt?.(x, z, 1.5) ?? null }); this.job = this.plan.index(); this.collision = ruch.collision;
    const flat = flatMaterial(), leaf = new THREE.PlaneGeometry(1, 1, 2, 2).rotateX(-Math.PI / 2), quad = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const weed = plantMaterial('chwasty', { size: 'transformed.y *= 0.7 + 0.7 * fract(vI.y * 7.3); transformed.y += iVar.z;', fade: [19, 27], sway: 0.012, color: 'diffuseColor.rgb = mix(vec3(0.115, 0.165, 0.055), vec3(0.27, 0.25, 0.11), vI.y * vI.y) * (0.45 + 1.0 * lf.r) * mix(0.6, 1.15, vH);' });
    this.drobne = set('drobne', leaf, flat, CAPS.drobne); this.piach = set('piach', quad, sandMaterial(), CAPS.piach); this.chwasty = set('chwasty', crossCards(TILE.trawa, 2, 0.30, 0.17, false, 0.25), weed, CAPS.chwasty); this.kubki = set('kubki', cup(), cupMaterial(), CAPS.kubki); this.lot = set('w locie', leaf, flat, CAPS.lot);
    this.group = new THREE.Group(); this.group.name = 'ściółka'; this.group.matrixAutoUpdate = false; this.group.visible = this.level > 0; this.group.add(...[this.drobne, this.piach, this.chwasty, this.kubki, this.lot].map((s) => s.m));
    this.drobne.m.onBeforeRender = (r, s, camera) => { const e = camera.matrixWorld.elements; (this.eye ??= { x: 0, y: 0, z: 0 }); this.eye.x = e[12]; this.eye.y = e[13]; this.eye.z = e[14]; };
    this.scene.add(this.group);
  }
  // Raz na klatkę, przed rysowaniem (World.draw).
  step() {
    const ruch = this.scene.userData.ruch; if (!this.group) { if (ruch?.collision) this.enter(ruch); return; } if (!this.level) return;
    const now = performance.now(), dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    if (this.job) { while (performance.now() - now < 2) if (this.job.next().done) { this.job = null; break; } return; }
    const E = this.eye; if (!E) return; if (E.y > HIGH || E.y < -1.5) { if (this.at) { this.land(); for (const s of [this.drobne, this.piach, this.chwasty, this.kubki]) s.send(0); this.at = null; this.stale = true; } return; }
    const ci = Math.floor(E.x / POLE), cj = Math.floor(E.z / POLE);
    if (!this.at || this.at[0] !== ci || this.at[1] !== cj || this.stale) this.want(ci, cj);
    let fresh = false; while (this.queue.length && performance.now() - now < 1.2) { const [i, j] = this.queue.shift(), c = this.plan.make(i, j); c.d = Float32Array.from(c.d); c.slot = new Int32Array(c.d.length / ILE).fill(-1); c.i = i; c.j = j; this.cells.set(key(i, j), c); fresh = true; }
    if (fresh) this.dirty = true;
    if (this.stale || (this.dirty && !this.queue.length) || Math.hypot(E.x - this.px, E.z - this.pz) > MOVE) this.fill(E.x, E.z);
    if (this.n0 !== undefined && !this.queue.length) uniforms.uShown.value = Math.min(1, uniforms.uShown.value + dt * 1.5);
    this.move(dt, ruch, E);
  }
  want(ci, cj) {
    this.at = [ci, cj]; const R = REACH[this.level] + MOVE, n = Math.ceil(R / POLE), list = [];
    for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) { const d = Math.hypot(Math.max(0, Math.abs(i - ci) - 1), Math.max(0, Math.abs(j - cj) - 1)) * POLE; if (d <= R && !this.cells.has(key(i, j))) list.push([i, j, d]); }
    this.queue = list.sort((a, b) => a[2] - b[2]); if (this.cells.size > 420) for (const [k, c] of this.cells) if (Math.hypot(c.i - ci, c.j - cj) * POLE > 80) { c.slot.fill(-1); this.cells.delete(k); }
  }
  fill(x, z) {
    this.px = x; this.pz = z; this.stale = this.dirty = false; this.n0 = 1; const share = SHARE[this.level], R = REACH[this.level] + MOVE, { drobne: D, piach: P, chwasty: W, kubki: K } = this; let n = 0, p = 0, w = 0, k = 0;
    for (const c of this.cells.values()) {
      const near = Math.hypot(Math.max(0, Math.abs((c.i + 0.5) * POLE - x) - POLE), Math.max(0, Math.abs((c.j + 0.5) * POLE - z) - POLE)) <= R; c.slot.fill(-1); if (!near) continue; const d = c.d;
      for (let i = 0, q = 0; i < d.length && n < D.cap; i += ILE, q++) {
        if (d[i + 3] <= 0 || d[i + 7] > share) continue; const lim = R * (0.55 + 0.45 * (1 - d[i + 7])) * (d[i + 3] < 0.06 ? 0.55 : 1) + MOVE, dx = d[i] - x, dz = d[i + 1] - z; if (dx * dx + dz * dz > lim * lim) continue;
        this.write(D, n, d, i); c.slot[q] = n++;
      }
      for (let i = 0; i < c.piach.length && p < P.cap; i += 6) { const o = p++ * 4, s = c.piach; P.A[o] = s[i]; P.A[o + 1] = s[i + 1]; P.A[o + 2] = s[i + 2]; P.A[o + 3] = s[i + 3]; P.B[o] = s[i + 4]; P.B[o + 1] = s[i + 5]; }
      for (let i = 0; i < c.chwasty.length && w < W.cap; i += 5) { const s = c.chwasty, q = (s[i + 2] * 7.7) % 1; if (q > share) continue; const o = w++ * 4; W.A[o] = s[i]; W.A[o + 1] = s[i + 1]; W.A[o + 2] = s[i + 2]; W.A[o + 3] = s[i + 3]; W.B[o] = 0; W.B[o + 1] = q; W.B[o + 2] = s[i + 4]; }
      for (let i = 0; i < c.kubki.length && k < K.cap; i += 4) { const o = k++ * 4, s = c.kubki; K.A[o] = s[i]; K.A[o + 1] = s[i + 1]; K.A[o + 2] = s[i + 2]; K.A[o + 3] = 1; K.B[o] = s[i + 3]; K.B[o + 1] = this.plan.height(s[i], s[i + 1]); }
    }
    D.send(n); P.send(p); W.send(w); K.send(k);
  }
  write(D, n, d, i) { const o = n * 4; D.A[o] = d[i]; D.A[o + 1] = d[i + 1]; D.A[o + 2] = d[i + 2]; D.A[o + 3] = Math.max(0, d[i + 3]); D.B[o] = d[i + 4]; D.B[o + 1] = d[i + 5]; D.B[o + 2] = d[i + 6]; D.B[o + 3] = Math.min(1, d[i + 7]); }
  patch(c, q) { const n = c.slot[q]; if (n < 0) return; this.write(this.drobne, n, c.d, q * ILE); for (const t of [this.drobne.a, this.drobne.b]) { t.addUpdateRange(n * 4, 4); t.needsUpdate = true; } }

  // ---------- ruch ----------
  lift(c, q, vx, vy, vz) {
    const d = c.d, i = q * ILE; if (this.fly.length >= CAPS.lot - 12 || d[i + 3] <= 0) return;
    this.fly.push({ c, q, x: d[i], y: d[i + 5], z: d[i + 1], a: d[i + 2], s: d[i + 3], k: d[i + 4], tint: d[i + 6], vx, vy, vz, tilt: 0, t: rand() * TAU, spin: (rand() - 0.5) * 7, down: 0, rest: 0 }); d[i + 3] *= -1; this.patch(c, q);
  }
  // Lekkie rzeczy w prostokącie za pojazdem: (x, z) środek, (ux, uz) kierunek jazdy, pół długości i szerokości.
  sweep(x, z, ux, uz, half, wide, act) {
    const R = Math.max(half, wide); for (let i = Math.floor((x - R) / POLE); i <= Math.floor((x + R) / POLE); i++) for (let j = Math.floor((z - R) / POLE); j <= Math.floor((z + R) / POLE); j++) {
      const c = this.cells.get(key(i, j)); if (!c) continue; const d = c.d; for (let k = 0, q = 0; k < d.length; k += ILE, q++) { if (c.slot[q] < 0 || !lekkie(Math.floor(d[k + 4]))) continue; const dx = d[k] - x, dz = d[k + 1] - z, u = dx * ux + dz * uz, v = dz * ux - dx * uz; if (Math.abs(u) < half && Math.abs(v) < wide) act(c, q, v); }
    }
  }
  move(dt, ruch, E) {
    const T = worldUniforms.uTime.value, turn = 0.6 + 0.8 * Math.sin(T * 0.031), blow = 0.55 + 0.35 * Math.sin(T * 0.37) + 0.25 * Math.sin(T * 0.91), W = this.wind; W[0] = Math.cos(turn) * blow; W[1] = Math.sin(turn) * blow;
    const me = ruch?.me; this.tick += dt;
    if (this.tick > 0.1) {
      const span = this.tick; this.tick = 0;
      for (const v of ruch?.sim?.cars ?? []) { // tylne koła i zawirowanie za autem
        if (v.away || !(v.v > 3) || v.y) continue; const c = Math.cos(v.ang), s = Math.sin(v.ang), L = v.kind.length, x = v.fx - c * (L + 0.6), z = v.fz - s * (L + 0.6); if (Math.abs(x - E.x) > 26 || Math.abs(z - E.z) > 26) continue;
        const f = Math.min(1, v.v / 12); this.sweep(x, z, c, s, 0.7 + v.v * span * 0.5, v.kind.width ? v.kind.width / 2 + 0.75 : 1.7, (cell, q, side) => { if (rand() < 0.5 * f) { const o = Math.sign(side || 1) * (0.4 + rand() * 1.1) * f, a = v.v * (0.12 + 0.28 * rand()); this.lift(cell, q, c * a - s * o, (0.7 + 1.9 * rand()) * f, s * a + c * o); } });
      }
      if (me && me.y < 1 && me.y > -0.5) {
        const dx = me.x - (this.mx ?? me.x), dz = me.z - (this.mz ?? me.z), way = Math.hypot(dx, dz), v = way / span; if (v > 0.9 && v < 16) { const c = dx / way, s = dz / way, f = Math.min(1, v / 7), b = me.board; this.sweep(me.x - c * 0.35, me.z - s * 0.35, c, s, 0.2 + way * 0.5, b ? 0.42 : 0.24, (cell, q, side) => { if (rand() < (b ? 0.65 : 0.3)) { const o = Math.sign(side || 1) * (0.3 + 0.6 * rand()) * f; this.lift(cell, q, c * v * 0.3 - s * o, 0.35 + (b ? 1.3 : 0.7) * rand() * f, s * v * 0.3 + c * o); } }); }
        this.mx = me.x; this.mz = me.z;
      }
    }
    if ((this.gust -= dt) < 0) { // podmuch: kilka sąsiednich liści w jedną stronę
      this.gust = 3.5 + 6 * rand(); const a = rand() * TAU, d = 2 + 13 * rand(), g = 1.4 + 1.8 * rand(); let left = 3 + Math.floor(rand() * 6) * this.level;
      this.sweep(E.x + Math.cos(a) * d, E.z + Math.sin(a) * d, 1, 0, 2.6, 2.6, (c, q) => { if (left > 0 && rand() < 0.55) { left--; this.lift(c, q, Math.cos(turn) * g * (0.6 + 0.6 * rand()), 0.6 + 1.5 * rand(), Math.sin(turn) * g * (0.6 + 0.6 * rand())); } });
    }
    if ((this.drop -= dt) < 0) { // liść z korony
      this.drop = (2 + 5 * rand()) * (3 - this.level); const t = this.plan.nearTree(E.x + (rand() - 0.5) * 30, E.z + (rand() - 0.5) * 30);
      if (t && this.fly.length < CAPS.lot - 40) { const o = trees.treeAt?.(t[0], t[1], 1.5), r = (o?.crown ?? 2.6) * Math.sqrt(rand()) * 0.9, a = rand() * TAU, x = t[0] + Math.cos(a) * r, z = t[1] + Math.sin(a) * r, [s, k, tint] = this.plan.leaf(rand, x, z); if (o?.name !== 'iglak') this.fly.push({ c: null, q: 0, x, y: (o?.h ?? 8) * (0.35 + 0.3 * rand()), z, a, s, k, tint, vx: 0, vy: -0.6, vz: 0, tilt: 0, t: rand() * TAU, spin: (rand() - 0.5) * 4, down: 0, rest: 14 + 10 * rand() }); }
    }
    const F = this.fly, L = this.lot; let n = 0; if (!F.length) { if (L.n) L.send(0); return; }
    for (let i = F.length - 1; i >= 0; i--) {
      const p = F[i]; p.t += dt;
      if (p.down) { // osiada na ziemi, potem wraca do swojego pola
        p.down -= dt; p.tilt *= Math.max(0, 1 - 9 * dt); if (p.down > 0) continue; if (p.c) { this.rest(p); F.splice(i, 1); continue; } p.tilt = 0; p.rest -= dt; p.down = 1e-6; if (p.rest < 1) p.s *= Math.max(0, 1 - 4 * dt); if (p.rest <= 0) F.splice(i, 1); continue;
      }
      const g = Math.min(1, dt * 1.7); p.vx += (W[0] * 1.3 - p.vx) * g; p.vz += (W[1] * 1.3 - p.vz) * g; p.vy += (-0.95 - p.vy) * Math.min(1, dt * 2.3);
      const x = p.x + (p.vx + 0.45 * Math.cos(p.t * 3.7)) * dt, z = p.z + (p.vz + 0.45 * Math.sin(p.t * 2.9)) * dt; if (p.y < 3 && this.collision.hits(x, z, Math.max(0, p.y), 0.05, 0.1, 0, 0.02)) { p.vx *= -0.2; p.vz *= -0.2; } else { p.x = x; p.z = z; }
      p.y += p.vy * dt; p.a += p.spin * dt; p.tilt = 1.15 * Math.sin(p.t * 5.3) * Math.min(1, p.y * 3 + 0.2); const h = p.y < 0.4 ? this.plan.height(p.x, p.z) : 0; if (p.y <= h + 0.01 && p.vy < 0) { p.y = h; p.down = 0.35; }
    }
    for (const p of F) { const o = n++ * 4; L.A[o] = p.x; L.A[o + 1] = p.z; L.A[o + 2] = p.a; L.A[o + 3] = p.s; L.B[o] = p.k; L.B[o + 1] = p.y + Math.abs(Math.sin(p.tilt)) * p.s * 0.5; L.B[o + 2] = p.tint; L.B[o + 3] = FLY + p.tilt; }
    L.send(n);
  }
  rest(p) { const d = p.c.d, i = p.q * ILE; d[i] = p.x; d[i + 1] = p.z; d[i + 2] = p.a; d[i + 3] = p.s; d[i + 5] = p.y; this.patch(p.c, p.q); }
  // Wszystko, co leci, ląduje od razu (wyłączenie, lot, zejście pod ziemię).
  land() { for (const p of this.fly) if (p.c) { p.y = this.plan.height(p.x, p.z); this.rest(p); } this.fly = []; this.lot?.send(0); }
}
