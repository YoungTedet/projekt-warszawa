import { People } from './crowd.js';
import { person } from './wardrobe.js';
import { CLIPS, rowOf } from './human.js';
import { planScenes } from './scenes.js';
import { buildProps } from './props.js';
import { Birds } from './birds.js';
import { worldUniforms } from '../world/shared.js';

const POOL = 190, RANGE = 150;

// Ludzie, którzy nie idą: goście ogródków, czekający, leżący na trawie, kolejki, widzowie. Stała pula postaci obsadza miejsca najbliższe graczowi.
export class Idlers {
  constructor(scene, city, collision) {
    const plan = planScenes(city, collision); this.spots = plan.spots; this.sounds = plan.sounds; this.pool = People.of(scene); scene.add(...buildProps(plan.props));
    this.people = Array.from({ length: POOL }, () => this.pool.add({ live: false, x: 0, y: 0, z: 0, ang: 0, rowA: 1, rowB: 1, mix: 0, spot: null }));
    this.pool.hooks.push(() => this.animate()); this.birds = new Birds(scene, plan.flocks, this.pool);
  }
  refresh(x, z) {
    const want = new Set(this.spots.map((s) => [Math.hypot(s.x - x, s.z - z), s]).filter((q) => q[0] < RANGE).sort((a, b) => a[0] - b[0]).slice(0, POOL).map((q) => q[1])), free = [];
    for (const p of this.people) if (p.spot && want.has(p.spot)) want.delete(p.spot); else free.push(p);
    for (const p of free) {
      const s = want.values().next().value; p.spot = s ?? null; p.live = !!s; if (!s) continue; want.delete(s);
      Object.assign(p, { x: s.x, y: s.y, z: s.z, ang: s.ang, clip: s.clip, shift: s.seed * 7 }); this.pool.dress(p, (s.who ??= person(s.seed, s.opt)));
      const seat = /^sit/.test(s.clip) ? 0.45 : 0; if (seat) p.y += seat * (1 - p.tall); // niska osoba siada na tej samej wysokości, wysoka też
    }
  }
  animate() { const t = worldUniforms.uTime.value; for (const p of this.people) if (p.live) p.rowA = rowOf(p.clip, t / (CLIPS[p.clip].dur * (0.9 + 0.2 * (p.shift % 1))) + p.shift); }
}
