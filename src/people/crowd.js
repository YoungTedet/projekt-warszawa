import * as THREE from 'three';
import { worldUniforms } from '../world/shared.js';
import { CLIPS, rowOf, clipTexture, lookTexture, humanMaterial, humanMesh, MAX_PEOPLE } from './human.js';
import { person, writeLook } from './wardrobe.js';
import { Extras } from './extras.js';

// Tłum: wszyscy ludzie miasta w kilku siatkach instancjonowanych (płeć × dokładność). Szkielet i ubrania liczy shader (human.js).
const NEAR = 11, MID = 46, CAP = [70, 420, 640];
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), hash = (s, k) => { const v = Math.sin(s * 9127.1 + k * 78.233) * 43758.5453; return v - Math.floor(v); };

export class People {
  static of(scene) { return (scene.userData.people ??= new People(scene)); }
  constructor(scene) {
    this.scene = scene; this.look = lookTexture(); this.free = 0; this.actors = new Set(); this.hooks = []; this.cam = { x: 0, y: 1.7, z: 0, fx: 0, fz: -1, k: 1, ready: false }; this.time = 0;
    const near = humanMaterial(clipTexture(), this.look, clipTexture().image.height), far = humanMaterial(clipTexture(), this.look, clipTexture().image.height, true);
    this.sets = [0, 1, 2].map((lod) => [false, true].map((w) => { const m = humanMesh(w, lod, lod === 2 ? far : near, CAP[lod]); scene.add(m); return m; }));
    this.extras = new Extras(scene);
    this.sets[2][0].onBeforeRender = (r, s, c) => { const e = c.matrixWorld.elements, L = Math.hypot(e[8], e[10]) || 1; Object.assign(this.cam, { x: e[12], y: e[13], z: e[14], fx: -e[8] / L, fz: -e[10] / L, flat: L, k: Math.tan((c.fov * Math.PI) / 360) * c.aspect, ready: true }); };
  }
  add(a) { a.row = this.free++; if (a.row >= MAX_PEOPLE) throw new Error('Za dużo postaci'); this.actors.add(a); return a; }
  // Postać z cudzym wierszem wyglądu: pasażerowie dzielą wspólną garderobę i nie zajmują miejsca w teksturze.
  borrow(a) { this.actors.add(a); return a; }
  dress(a, P) { a.who = P; a.woman = P.woman; a.tall = P.tall; writeLook(this.look, a.row, P); }
  // Raz na klatkę: ruch własny (hooki), wybór dokładności i zapis buforów.
  update() {
    const t = worldUniforms.uTime.value, dt = Math.min(0.1, Math.max(0, t - this.time)); this.time = t; const C = this.cam; this.extras.begin();
    for (const h of this.hooks) h(dt, t, C);
    const n = [[0, 0], [0, 0], [0, 0]], wide = C.k * 1.15 + 0.1;
    for (const a of this.actors) {
      if (!a.live) continue; const dx = a.x - C.x, dz = a.z - C.z, d = Math.hypot(dx, dz, a.y - C.y + 1);
      if (d > 260) continue; if (C.ready && C.flat > 0.75 && d > 16) { const u = dx * C.fx + dz * C.fz, v = Math.abs(dz * C.fx - dx * C.fz); if (v > Math.max(0, u) * wide + 14) continue; } // poza kadrem (z zapasem na cień)
      const w = a.woman ? 1 : 0; let l = d < NEAR ? 0 : d < MID ? 1 : 2; while (n[l][w] >= CAP[l] && l < 2) l++; if (n[l][w] >= CAP[l]) continue;
      const i = n[l][w]++, m = this.sets[l][w], A = m.iA.array, B = m.iB.array; A[i * 4] = a.x; A[i * 4 + 1] = a.y; A[i * 4 + 2] = a.z; A[i * 4 + 3] = a.ang; B[i * 4] = a.rowA; B[i * 4 + 1] = a.rowB; B[i * 4 + 2] = a.mix; B[i * 4 + 3] = a.tall; m.iId.array[i] = a.row; m.iFx.array[i * 2] = (a.inside ?? 0) + (a.grip ?? 0); m.iFx.array[i * 2 + 1] = a.lean ?? 0;
    }
    this.count = n; this.sets.forEach((s, l) => s.forEach((m, w) => { m.geometry.instanceCount = n[l][w]; m.visible = n[l][w] > 0 || (l === 2 && w === 0); if (!n[l][w]) return; for (const b of [m.iA, m.iB, m.iId, m.iFx]) { b.clearUpdateRanges(); b.addUpdateRange(0, n[l][w] * b.itemSize); b.needsUpdate = true; } }));
    this.extras.end();
  }
}

// Krok zgodny z przebytą drogą: faza rośnie o przesunięcie podzielone przez długość kroku tej osoby.
export function stride(a, dt) {
  const c = CLIPS[a.clip], dx = a.x - a.px, dz = a.z - a.pz, d = Math.hypot(dx, dz); a.px = a.x; a.pz = a.z;
  if (d < 2 && dt > 0) { const f = dx * Math.cos(a.ang) + dz * Math.sin(a.ang); a.f += Math.max(0, f) / (c.stride * a.tall); a.speed += (f / dt - a.speed) * Math.min(1, dt * 9); }
  const still = 1 - THREE.MathUtils.smoothstep(a.speed, 0.12, 0.55); a.mix += (still - a.mix) * Math.min(1, dt * 5);
  a.rowA = rowOf(a.clip, a.f); a.rowB = rowOf(a.rest, worldUniforms.uTime.value / CLIPS[a.rest].dur + a.shift);
}
const walker = (x) => ({ live: false, x: 0, y: 0, z: 0, ang: 0, f: x, shift: x, speed: 1, mix: 0, rowA: 1, rowB: 1, px: 0, pz: 0, rest: 'idle' });

export class Crowd {
  constructor(scene, people) {
    this.pool = People.of(scene); this.walkers = people.map((p) => {
      const s = p.seed, a = this.pool.add(walker(hash(s, 1))), slow = p.pace < 1.19, fast = p.pace > 1.47, k = hash(s, 2), kind = hash(s, 3); a.p = p;
      const role = kind < 0.27 ? 'pair' : kind < 0.32 && !fast ? 'kid' : kind < 0.38 && !fast ? 'stroller' : kind < 0.47 ? 'dog' : null;
      const opt = { age: slow && k < 0.5 && role !== 'kid' && role !== 'stroller' ? 0.75 + hash(s, 4) * 0.25 : 0.24 + hash(s, 5) * (role ? 0.25 : 0.46) }, old = opt.age > 0.72, w = (opt.woman = hash(s, 6) < 0.52);
      let clip = old && slow ? 'old' : fast ? 'brisk' : w ? 'walkW' : 'walkM';
      if (role === 'stroller') clip = 'push'; else if (role === 'dog') clip = 'leash'; else if (!old) { const q = hash(s, 7); if (slow) clip = q < 0.45 ? 'walkPhone' : q < 0.75 ? 'stroll' : 'walkCup'; else if (!fast) clip = q < 0.12 ? 'walkPhone' : q < 0.19 ? 'walkCall' : q < 0.27 ? 'walkCup' : q < 0.4 && !w ? 'walkPocket' : q < 0.4 ? 'walkBag' : clip; else if (q < 0.1) clip = 'walkCall'; }
      if (role === 'pair' && !old) { a.hold = k > 0.62 && !fast; clip = a.hold ? 'hands' : fast ? 'brisk' : slow ? 'stroll' : w ? 'walkW' : 'walkM'; }
      if (role === 'kid') clip = 'hands';
      opt.with = clip === 'walkPhone' || clip === 'walkCall' ? ['phone'] : clip === 'walkCup' ? [hash(s, 8) < 0.45 ? 'ice' : 'cup'] : clip === 'walkBag' ? ['tote'] : []; opt.without = ['hands', 'push', 'leash', 'walkPocket'].includes(clip) ? ['tote'] : clip === 'walkBag' ? ['backpack', 'cross'] : [];
      a.clip = clip; a.rest = clip === 'walkPhone' ? 'phone' : clip === 'walkCall' ? 'call' : 'idle'; this.pool.dress(a, person(hash(s, 9), opt)); a.role = role;
      if (role === 'pair' || role === 'kid') {
        const m = (a.mate = this.pool.add(walker(hash(s, 11) * 0.3 + a.f))), left = a.hold || role === 'kid'; m.right = left; m.clip = role === 'kid' ? 'kid' : a.hold ? 'handsL' : old && slow ? 'old' : fast ? 'brisk' : slow ? 'stroll' : hash(s, 12) < 0.5 ? 'walkW' : 'walkM';
        this.pool.dress(m, person(hash(s, 13), role === 'kid' ? { age: 0.1, without: ['tote'] } : { age: Math.max(0.24, Math.min(1, opt.age + (hash(s, 14) - 0.5) * 0.08)), woman: hash(s, 15) < 0.8 ? !w : w, without: left ? ['tote', 'cross'] : [] }));
      }
      return a;
    });
    this.pool.hooks.push((dt, t, C) => this.step(dt, C));
  }
  step(dt, C) {
    const X = this.pool.extras;
    for (const a of this.walkers) {
      const p = a.p; a.live = p.live && p.x < 9e5; if (a.mate && !a.live) a.mate.live = false; if (!a.live) continue;
      a.x = p.x; a.y = p.y || 0; a.z = p.z; a.ang = p.ang; if (Math.hypot(a.x - a.px, a.z - a.pz) > 2) { a.px = a.x; a.pz = a.z; a.speed = p.v; a.fresh = true; } else a.fresh = false; stride(a, dt);
      const d = Math.hypot(a.x - C.x, a.z - C.z); if (!a.role || d > 170) { if (a.mate) a.mate.live = false; continue; }
      const c = Math.cos(a.ang), s = Math.sin(a.ang);
      if (a.mate) { // towarzysz idzie obok, po stronie osi chodnika, a na wąskim z tyłu
        const m = a.mate, roomy = (p.edge?.w ?? 3) > 2.1 || p.edge?.crossing, side = m.right ? 1 : (p.off ?? 0) > 0 ? -1 : 1, gap = a.role === 'kid' ? 0.42 : a.hold ? 0.52 : 0.66, u = m.right || roomy ? 0.02 : -0.95, v = m.right || roomy ? side * gap : side * 0.2;
        if (a.fresh || !m.live) { m.u = u; m.v = v; m.ang = a.ang; } const k = Math.min(1, dt * 1.6); m.u += (u - m.u) * k; m.v += (v - m.v) * k; m.ang += wrap(a.ang - m.ang) * Math.min(1, dt * 6);
        m.x = a.x + m.u * c - m.v * s; m.z = a.z + m.u * s + m.v * c; m.y = a.y; if (a.fresh || !m.live) { m.px = m.x; m.pz = m.z; m.speed = a.speed; } m.live = true; stride(m, dt);
      } else if (d < 90) {
        if (a.role === 'stroller') { const r = 0.80 * a.tall; X.stroller(a.x + c * r, a.y, a.z + s * r, a.ang, p.seed); }
        else { const g = (a.dog ??= { f: 0 }), q = p.seed * 50 + this.pool.time * 0.25, u = 1.15 + 0.35 * Math.sin(q), v = 0.42 + 0.22 * Math.sin(q * 1.7); g.f += Math.max(0, a.speed) * dt; const x = a.x + u * c - v * s, z = a.z + u * s + v * c, T = a.tall; X.dog(x, a.y, z, a.ang + 0.18 * Math.cos(q), g.f, p.seed, [a.x + (0.30 * c - 0.27 * s) * T, a.y + 0.97 * T, a.z + (0.30 * s + 0.27 * c) * T], a.speed); }
      }
    }
  }
  update() { this.pool.update(); }
}
