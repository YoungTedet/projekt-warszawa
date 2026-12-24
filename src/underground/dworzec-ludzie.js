// Podróżni na dworcu na obrazie: postacie ze wspólnej puli src/people/crowd.js prowadzone przez dworzec-podrozni.js.
import { People, stride, gaze } from '../people/crowd.js';
import { person } from '../people/wardrobe.js';
import { CLIPS, rowOf } from '../people/human.js';
import { seatLift } from '../people/siedziska.js';
import { HALL } from '../landmarks/dworzec-hala.js';
import { toWorld, toLocal, Y } from './dworzec-plan.js';
import { Travellers, SITTERS, BENCH_SEATS } from './dworzec-podrozni.js';

const BASE = Math.atan2(HALL.s, HALL.c), WALK = { trolley: ['trolley', 'tow'], phone: ['walkPhone', 'phone'], tote: ['walkBag', 'bag'] }, REST = ['idle', 'wait', 'hip', 'idle'];
const blank = (x) => ({ live: false, x: 0, y: 0, z: 0, ang: 0, f: x, shift: x * 5, speed: 0, pace: 1.3, gait: 2, mix: 1, rowA: 1, rowB: 1, px: 0, pz: 0, turn: 0, nod: 0, twist: 0, eye: 0, until: 0, grip: 0 });

// Odskok przed deską (people/odskok-widok.js): stojący i siedzący mają `dodge: null`, idący undefined. Dopóki trwa, postaci nie ruszamy.
export const leaping = (a) => !!a.dodge && a.dodge.stage !== 'wait';

export class Folk {
  constructor(scene, sim) {
    this.pool = People.of(scene); this.go = new Travellers(sim); this.awake = false; this.shown = false; const r = () => this.go.r();
    this.actors = this.go.list.map((p) => { const a = this.pool.add(blank(r())), with_ = p.bag ? [p.bag] : [], who = person(r(), { with: with_, without: p.bag === 'trolley' ? ['tote', 'cross'] : p.bag === 'tote' ? ['backpack', 'cross'] : p.bag === 'backpack' ? ['tote', 'cross'] : [] }); this.pool.dress(a, who); a.pace = p.pace; [a.clip, a.rest] = WALK[p.bag] ?? [p.pace > 1.48 ? 'brisk' : who.woman ? 'walkW' : 'walkM', REST[p.id % 4]]; a.own = [a.clip, a.rest]; if (p.bag === 'trolley') { a.grip = 8; a.role = 'trolley'; } return a; });
    this.sitting = Array.from({ length: SITTERS }, (_, i) => { const a = this.pool.add(blank(r())), clip = i % 3 === 1 ? 'sitPhone' : 'sit'; this.pool.dress(a, person(r(), { clip, with: i % 3 === 1 ? ['phone'] : [], without: ['tote', 'backpack', 'cross'] })); a.clip = clip; return a; });
    this.pool.hooks.push((dt, t) => this.step(Math.min(dt, 0.1), t));
  }
  step(dt, t) {
    if (!this.awake) { if (this.shown) for (const a of [...this.actors, ...this.sitting]) a.live = false; this.shown = false; return; }
    this.awake = false; this.shown = true; const { go, pool, me } = this, C = pool.cam, [cu, cv] = toLocal(C.x, C.z), [mu, mv] = toLocal(me.x, me.z), cam = { u: cu, v: cv, y: C.y, fu: C.fx * HALL.c + C.fz * HALL.s, fv: C.fz * HALL.c - C.fx * HALL.s };
    go.list.forEach((p, i) => { p.hold = p.live && leaping(this.actors[i]); }); go.update(dt, { u: mu, v: mv, y: me.y }, cam); const up = me.y > -1, deep = me.y < Y.gallery - 2.5;
    go.list.forEach((p, i) => {
      const a = this.actors[i]; a.live = p.live && !(up && p.y < -6) && !(deep && p.y > -2.6); if (!a.live) a.dodge = undefined; if (!p.live || p.hold && a.live) return; [a.clip, a.rest] = a.own; [a.x, a.z] = toWorld(p.u, p.v); a.y = p.y; a.ang = BASE + p.dir; if (p.jump || p.ride) { a.px = a.x; a.pz = a.z; if (p.jump) { a.speed = 0; a.gait = 2; } p.jump = false; }
      a.swing = p.still || p.ride ? 0 : p.turn; stride(a, dt); if (t > a.until) { a.until = t + 1.5 + go.r() * 4; a.eye = go.r() < 0.5 ? 0 : (go.r() - 0.5) * 1.8; } const phone = p.bag === 'phone' && p.still; gaze(a, phone ? 0 : a.eye, phone ? -0.2 : 0, dt);
      if (a.live && p.still && (p.mode === 'wait' || p.mode === 'queue') && a.gait >= 2 && Math.abs(a.speed) < 0.05) { a.dodge ??= null; a.clip = a.rest; } else a.dodge = undefined; // odskok bierze ruch, do którego wraca, z a.clip
    });
    // Ławki: po przejściu na inny peron siadają tam, gdzie gracz jeszcze nie patrzy.
    const seats = BENCH_SEATS[go.near]; this.sitting.forEach((a, i) => { if (leaping(a)) { a.live = !up; return; } if (a.no !== go.near) { const [u, v, dir] = seats[(i * 5 + go.near) % seats.length]; if (go.hidden(u, v, Y.platform) && (a.no === undefined || go.hidden(...toLocal(a.x, a.z), Y.platform))) { a.no = go.near; [a.x, a.z] = toWorld(u, v); a.ang = BASE + dir; a.y = Y.platform + seatLift(a.who); } } a.live = a.no !== undefined && !up; a.dodge ??= null; a.rowA = a.rowB = rowOf(a.clip, t / CLIPS[a.clip].dur + a.shift); a.mix = 0; });
  }
  update(me) { this.awake = true; this.me = me; }
}
