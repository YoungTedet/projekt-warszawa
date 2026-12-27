// Ludzie w przejściach pod Rondem Dmowskiego i pod Marszałkowską: idą od wyjścia do wyjścia, stoją przed witrynami, z telefonem pod ścianą, w kolejce do bankomatu, rozdają ulotki i sprzedają kwiaty.
// Trasy i miejsca: przejscie-trasy.js. Postacie ze wspólnej puli, tak jak na stacjach (metro-people.js). Podłącza się przez underground.add().
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { People, stride, gaze } from '../people/crowd.js';
import { person } from '../people/wardrobe.js';
import { CLIPS, rowOf } from '../people/human.js';
import { stoiskoKwiatow } from '../people/patelnia-widok.js';
import { propMaterial } from '../world/parts.js';
import { PLACES, route, shifted } from './przejscie-trasy.js';
import { underground } from './plan.js';

const HIDE = 26, REST = ['idle', 'phone', 'hip', 'idle', 'wait'], wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

class Passage {
  constructor(scene, plan) {
    this.plan = plan; this.pool = People.of(scene); this.floor = underground().levels; this.k = plan.seed; this.awake = this.shown = false; this.me = { x: 0, y: 0, z: 0 }; const r = (this.r = () => { this.k = (this.k * 16807) % 2147483647; return this.k / 2147483647; }); for (let i = 0; i < 5; i++) r();
    const actor = (x) => this.pool.add({ live: false, x: 0, y: 0, z: 0, ang: 0, f: x, shift: x * 5, speed: 0, pace: 1.15 + 0.5 * r(), gait: 2, mix: 1, rowA: 1, rowB: 1, px: 0, pz: 0, turn: 0, nod: 0, twist: 0, eye: 0, until: 0, grip: 0 });
    this.list = Array.from({ length: plan.n }, (_, i) => {
      const a = actor(r()); a.rest = REST[i % REST.length]; const phone = a.rest === 'phone', who = person(r(), { without: ['tote'], with: phone ? ['phone'] : [] }); this.pool.dress(a, who); a.clip = phone && i % 2 ? 'walkPhone' : a.pace > 1.5 ? 'brisk' : who.woman ? 'walkW' : 'walkM';
      const p = { a, walk: a.clip, on: false, t: r() * 25, path: [], i: 0, y: 0, stuck: 0, side: 0, o: 0.35 + 0.65 * r(), end: null }; if (i < plan.n * 0.8) this.start(p, true); return p;
    });
    this.still = plan.stand.map((s, i) => { const a = actor(r()); this.pool.dress(a, person(0.13 + 0.061 * i + plan.seed * 0.0007, s.opt)); Object.assign(a, { x: s.x, z: s.z, px: s.x, pz: s.z, y: plan.y, ang: s.ang, rest: s.clip, clip: s.clip, dodge: null }); return { a, s, give: 0, next: 0 }; });
    this.pool.hooks.push((dt, t) => this.step(dt, t));
  }
  hidden(x, z, y) { const C = this.pool.cam, dx = x - C.x, dz = z - C.z; return Math.abs(y + 1.6 - C.y) > 3 || Math.hypot(dx, dz) > HIDE * 2 || dx * C.fx + dz * C.fz < -2; }
  // Nowa trasa: na starcie w losowym punkcie korytarza, potem od wyjścia, którego nie widać.
  start(p, spread = false) {
    const { plan, r } = this, E = plan.ends, A = p.end && !spread ? p.end : E[Math.floor(r() * E.length)]; let B = A; while (B === A) B = E[Math.floor(r() * E.length)];
    const names = route(plan, A.to, B.to, r), L = shifted(plan.N, names, p.o), a = p.a; let i = 1, at = L[0], y = A.y;
    if (spread) { /* bez schodów: `:0` to jeszcze posadzka */ const flat = L.map((_, k) => k).filter((k) => k && !/:[1-9]/.test(names[k] + names[k - 1])); i = flat[Math.floor(r() * flat.length)]; const k = r(); at = [L[i - 1][0] + (L[i][0] - L[i - 1][0]) * k, L[i - 1][1] + (L[i][1] - L[i - 1][1]) * k]; y = plan.y; }
    else if (!p.on && !this.hidden(...at, y)) { p.t = 2 + r() * 3; return; }
    if (spread || !p.on) { a.x = a.px = at[0]; a.z = a.pz = at[1]; a.y = p.y = y; a.speed = 0; a.gait = 0.6; a.ang = Math.atan2(L[i][1] - at[1], L[i][0] - at[0]); }
    p.path = L; p.i = i; p.end = B; p.on = true; p.stuck = 0;
  }
  step(dt, t) {
    if (!this.awake) { if (this.shown) for (const p of [...this.list, ...this.still]) p.a.live = false; this.shown = false; return; }
    this.awake = false; this.shown = true; dt = Math.min(dt, 0.1); const { list, still, me: M, plan, r } = this;
    const own = (this.own ??= new Set([...list, ...still].map((q) => q.a))), guests = (this.guests ??= []); guests.length = 0; for (const a of this.pool.actors) if (a.live && Math.abs(a.y - plan.y) < 0.6 && !own.has(a) && Math.abs(a.x - plan.c[0]) < plan.reach && Math.abs(a.z - plan.c[1]) < plan.reach) guests.push(a); // przechodnie z ulicy, którzy też tędy idą (walkers.js)
    for (const p of list) {
      const a = p.a; if (!p.on) { a.live = false; if ((p.t -= dt) <= 0) { p.end = null; this.start(p); } continue; } a.live = true;
      if (p.i >= p.path.length) { if (this.hidden(a.x, a.z, p.y)) { p.on = false; p.t = 1 + r() * 18; a.live = false; } else this.start(p); continue; } // kogo widać na ulicy, ten zawraca do innego wyjścia
      const g = p.path[p.i], dx = g[0] - a.x, dz = g[1] - a.z, d = Math.hypot(dx, dz) || 1e-6; if (d < 0.45) { p.i++; continue; }
      let ux = dx / d, uz = dz / d, v = a.pace, push = 0; if (Math.abs(p.y - plan.y) > 0.3) v *= 0.8; // na schodach wolniej
      const meet = (x, z, w, hard) => { const X = x - a.x, Z = z - a.z, f = X * ux + Z * uz, s = X * uz - Z * ux; if (f <= -0.2 || f > 1.9 || Math.abs(s) > w) return; push += (s >= 0 ? -1 : 1) * (1 - f / 2.2) * (1 - Math.abs(s) / w * 0.5); if (f > 0 && f < 0.8 && Math.abs(s) < 0.38) v = Math.min(v, hard ? 0 : Math.max(0.15, (f - 0.42) * 2.4)); };
      for (const q of list) if (q !== p && q.a.live && Math.abs(q.y - p.y) < 1) meet(q.a.x, q.a.z, 0.62, false); for (const q of still) if (Math.abs(p.y - plan.y) < 0.5) meet(q.a.x, q.a.z, 0.62, false); if (Math.abs(p.y - plan.y) < 0.6) for (const q of guests) meet(q.x, q.z, 0.62, false); if (Math.abs(M.y - p.y) < 1.2) meet(M.x, M.z, 0.75, true);
      if (v < 0.2) { p.stuck += dt; if (p.stuck > 3) v = a.pace * 0.6; if (p.stuck > 4.5) p.stuck = 0; } else if (p.stuck < 3) p.stuck = 0;
      p.side += (Math.max(-1, Math.min(1, push)) * 0.55 - p.side) * Math.min(1, dt * 4); let vx = ux + uz * p.side, vz = uz - ux * p.side; const l = Math.hypot(vx, vz), h = v * dt; vx = (vx / l) * h; vz = (vz / l) * h;
      if (!this.free(a.x + vx * 6, a.z + vz * 6, p.y)) { vx = ux * h; vz = uz * h; p.side = 0; } // omijanie nie wprowadza w ścianę
      const turn = wrap(Math.atan2(vz, vx) - a.ang); a.swing = turn; if (Math.abs(turn) > 1.2) { vx *= 0.25; vz *= 0.25; } a.x += vx; a.z += vz; a.ang += turn * Math.min(1, dt * 6);
      const y = this.floor.floor(a.x, a.z, p.y + 0.45); if (y > p.y - 1.2) p.y = y; a.y = p.y; a.clip = p.walk; stride(a, dt);
      if (t > a.until) { a.until = t + 1.5 + r() * 4; a.eye = r() < 0.5 ? 0 : (r() - 0.5) * 1.8; } gaze(a, p.walk === 'walkPhone' ? 0 : a.eye, p.walk === 'walkPhone' ? -0.2 : 0, dt);
    }
    for (const q of still) {
      const { a, s } = q; a.live = true; if (a.dodge && a.dodge.stage !== 'wait') continue; let clip = s.clip; a.x = a.px = s.x; a.z = a.pz = s.z; a.y = plan.y;
      if (s.role === 'ulotki') { if (t > q.next) { const c = list.find((p) => p.on && Math.hypot(p.a.x - s.x, p.a.z - s.z) < 2.2 && Math.abs(wrap(Math.atan2(p.a.z - s.z, p.a.x - s.x) - s.ang)) < 1.3); if (c) { q.give = t + CLIPS.ulotka.dur; q.next = t + 6 + r() * 6; q.look = c.a; } } if (t < q.give) clip = 'ulotka'; else q.look = null; } // wyciąga ulotkę do tego, kto mija
      const want = q.look ? s.ang + Math.max(-0.7, Math.min(0.7, wrap(Math.atan2(q.look.z - s.z, q.look.x - s.x) - s.ang))) : s.ang; a.ang += wrap(want - a.ang) * Math.min(1, dt * 4);
      const now = rowOf(clip, t / CLIPS[clip].dur + a.shift); if (a.clip !== clip) { q.from = a.rowA; q.mix = 1; a.clip = clip; } q.mix = Math.max(0, (q.mix ?? 0) - dt * 2.5); a.rowA = now; a.rowB = q.from ?? now; a.mix = q.mix;
      if (t > a.until) { a.until = t + 2 + r() * 5; a.eye = r() < 0.55 ? 0 : (r() - 0.5) * 1.3; } const busy = /phone|call/.test(clip); gaze(a, busy ? 0 : a.eye, busy ? -0.15 : 0, dt);
    }
  }
  free(x, z, y) { const g = this.floor.floor(x, z, y + 0.45); return Number.isFinite(g) && Math.abs(g - y) < 0.5; }
  update(me) { const { c, reach } = this.plan; if (Math.abs(me.x - c[0]) < reach && Math.abs(me.z - c[1]) < reach) { this.awake = true; this.me = me; } } // z daleka śpią
}

export function createPrzechodnie(scene) {
  const group = new THREE.Group(), all = PLACES.map((p) => new Passage(scene, p)); group.name = 'przejście: stoiska';
  for (const p of PLACES) for (const s of p.stalls) { const m = new THREE.Mesh(mergeGeometries(stoiskoKwiatow()).rotateY(-s.ang).translate(s.x, p.y, s.z), propMaterial); m.matrixAutoUpdate = false; group.add(m); }
  return { group, passages: all, update(dt, me) { for (const p of all) p.update(me); } };
}
