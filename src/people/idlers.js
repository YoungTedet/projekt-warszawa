import { People, gaze } from './crowd.js';
import { przydziel, zachowanie, wroc } from './zachowania.js';
import { seatLift } from './siedziska.js';
import { act, NA_ZIEMI } from './rozmowa.js';
import { gestykuluj } from './gesty.js';
import { person } from './wardrobe.js';
import { CLIPS, rowOf } from './human.js';
import { planScenes } from './scenes.js';
import { buildProps } from './props.js';
import { Birds } from './birds.js';
import { Patelnia } from './patelnia-widok.js';
import { Karciarze } from './karciarze-widok.js';
import { Grajkowie } from './grajkowie-widok.js';
import { zajete } from '../data/scenki.js';
import { Scenki } from './scenki-widok.js';
import { Typy } from './typy-widok.js';
import { Skaterzy } from './skaterzy.js';
import { Widownia } from './kino-widok.js';
import { zajmuje } from './skaterzy-spis.js';
import { worldUniforms } from '../world/shared.js';
import { markGround } from '../world/grass.js';

const POOL = 190, RANGE = 150;

// Ludzie, którzy nie idą: goście ogródków, czekający, leżący na trawie, kolejki, widzowie. Stała pula postaci obsadza miejsca najbliższe graczowi.
export class Idlers {
  // plan: gotowy wynik planSteps albo lista przystanków, z których powstanie tutaj.
  constructor(scene, city, collision, plan) {
    if (!plan?.spots) plan = planScenes(city, collision, plan); const skaterzy = zajmuje(city); plan.spots = plan.spots.filter((s) => s.rola || s.dog || !(zajete(s.x, s.z, s.y) || skaterzy.some(([x, z, r]) => Math.hypot(s.x - x, s.z - z) < r))); przydziel(plan.spots); this.spots = plan.spots; this.seats = plan.seats; this.sounds = plan.sounds; this.pool = People.of(scene); this.pool.dogs = plan.spots; this.owners = plan.spots.filter((s) => s.dog); scene.add(...buildProps(plan.props));
    // Trawa nie przebija przez koce ani siedzących: te miejsca trafiają do mapy trawnika jako przykryte.
    const pad = (x, z, ang, a, b) => { const c = Math.cos(ang), s = Math.sin(ang); return [[[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c])]; };
    markGround({ grass: [], lines: [], beds: [], cover: [...plan.props.filter((p) => p.kind === 'blanket').map((p) => pad(p.x, p.z, p.ang, 1.3, 1.15)), ...plan.spots.filter((p) => /^(lotus|hug|lean|lie)/.test(p.clip)).map((p) => pad(p.x, p.z, p.ang, 0.55, 0.45))] });
    this.people = Array.from({ length: POOL }, () => this.pool.add({ live: false, x: 0, y: 0, z: 0, ang: 0, rowA: 1, rowB: 1, mix: 0, spot: null, turn: 0, nod: 0, twist: 0, eye: 0, eyeY: 0, until: 0, talk: null, play: null, dodge: null, open: 0, smile: 0, brow: 0 }));
    this.pool.hooks.push((dt, t, C) => this.animate(dt, t, C)); this.birds = new Birds(scene, plan.flocks, this.pool, city); this.patelnia = plan.lowSolids.length ? new Patelnia(scene, this, plan.lowSolids) : null; this.karciarze = plan.spots.some((s) => s.rola === 'karty') ? new Karciarze(scene, this) : null; this.city = city; this.grajkowie = this.patelnia ? new Grajkowie(scene, this, collision) : null; /* dodatkowy akordeonista w losowym miejscu */ this.scenki = this.patelnia ? new Scenki(scene, this) : null; this.typy = plan.typy?.length ? new Typy(scene, this, plan.typy) : null; this.skaterzy = new Skaterzy(scene, this, city); if (city.kino) this.kino = new Widownia(scene); // scena na patelni prowadzi osoby z `rola`
  }
  refresh(x, z) {
    const want = new Set(this.spots.map((s) => [Math.hypot(s.x - x, s.z - z) * (s.dog ? 0.5 : 1), s]).filter((q) => q[0] < RANGE).sort((a, b) => a[0] - b[0]).slice(0, POOL).map((q) => q[1])), free = []; for (const s of this.owners) s.shown = want.has(s); // pies pokazuje się tylko razem z panem
   
    for (const p of this.people) if (p.spot && (p.talk || p.dodge || want.has(p.spot))) want.delete(p.spot); else free.push(p);
    for (const p of free) {
      const s = want.values().next().value; p.spot = s ?? null; p.live = this.awake(s); if (!s) continue; want.delete(s);
      Object.assign(p, { inside: s.opt.inside ?? 0, x: s.x, y: s.y, z: s.z, ang: s.ang, clip: s.clip, shift: s.seed * 7, turn: 0, nod: 0, twist: 0, eye: 0, eyeY: 0, until: 0, play: null, grip: s.dog ? 8 : 0 }); this.pool.dress(p, (s.who ??= person(s.seed, s.opt)));
      if (/^sit/.test(s.clip)) p.y += seatLift(s.who);
    }
  }
  // Na czas misji znikają ludzie, których miejsce spełnia test (src/misje/kebab); null: wracają.
  zwolnij(test) { this.bez = test; for (const p of this.people) if (p.spot && !p.talk) p.live = this.awake(p.spot); }
  awake(s) { return !!s && !this.bez?.(s) && !(this.birds?.night && ((s.rola && s.rola !== 'karty') || /^(lotus|hug|lean|lie)/.test(s.clip))); } // nocą nikt nie leży na trawnikach
  // Rozglądanie się stojących i siedzących; rozmówcy trzymają wzrok na grupie, a kto patrzy w telefon, podnosi go rzadko.
  glance(p, dt, t, C) {
    const d = Math.hypot(p.x - C.x, p.z - C.z); if (d > 45 || /^(lie|photo|lean|guitar|barista)/.test(p.clip)) return; const busy = /hone$/.test(p.clip), group = /^(talk|listen|sitTalk|clap)$/.test(p.clip);
    if (t > p.until) { const u = Math.random(), v = Math.random() - 0.5; p.until = t + 1 + Math.random() * 3.5; p.at = !busy && d < 5 && u < 0.3; p.eye = busy ? (u < 0.2 ? v * 1.6 : 0) : group ? v * 0.7 : u < 0.6 ? v * 1.9 : 0; p.eyeY = busy ? (p.eye ? -0.3 : 0) : 0.12 * v; }
    let want = p.eye; if (p.at) { const b = Math.atan2(C.z - p.z, C.x - p.x) - p.ang, w = -Math.atan2(Math.sin(b), Math.cos(b)); if (Math.abs(w) < 1.3) want = w; else p.at = false; }
    gaze(p, want, p.eyeY, dt, 0.22);
  }
  animate(dt, t, C) { this.patelnia?.begin(dt, t, C); this.karciarze?.klatka(dt, t, C); this.grajkowie?.frame(dt, t, C); this.birds.night = worldUniforms.uNight.value > 0.5; if (this.dark !== this.birds.night) { this.dark = this.birds.night; for (const p of this.people) if (!p.talk) p.live = this.awake(p.spot); } for (const p of this.people) if (p.live) { if (p.dodge && p.dodge.stage !== 'wait') continue; if (p.spot.rola === 'karty') { this.karciarze.act(p, dt, t, C); continue; } if (p.spot.rola) { if (this.patelnia.on) this.patelnia.act(p, dt, t, C); continue; } if (p.talk || p.play) { if (!p.play && !wroc(p, dt, t, this.pool)) continue; const base = p.spot.clip; act(p, dt, t, null, { rest: base }); if (NA_ZIEMI.test(base)) { p.gait = 2; gestykuluj(p, dt, t, Math.hypot(p.x - C.x, p.z - C.z), { ruch: !!p.talk, mowi: !!p.talk?.says, slucha: !!p.talk && !p.talk.says }); } if (!p.talk && !p.play.daj && !p.gra && p.play.from === base && p.play.to === base) { p.play = null; p.clip = base; p.mix = 0; } continue; } if (!zachowanie(p, dt, t, this.pool)) p.rowA = rowOf(p.clip, t / (CLIPS[p.clip].dur * (0.9 + 0.2 * (p.shift % 1))) + p.shift); this.glance(p, dt, t, C); } this.patelnia?.end(dt, t); }
}
