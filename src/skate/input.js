// Pad, mysz i klawisze → wejście fizyki deski. Bez DOM. Gałki, mysz i strzałki przechodzą przez to samo rozpoznawanie gestów.
import { Feet, SoftStick, GEST } from './gestures.js';
import { B } from '../player/gamepad.js';

const SIMPLE_KEYS = { KeyJ: 'kick', KeyK: 'heel', KeyL: 'shove', KeyU: 'varial', KeyO: 'tre', KeyE: 'grind', KeyI: 'grind', KeyQ: 'manual', KeyC: 'revert' };
const CRUISE = 5.6, GOAL = 6.9; // GOAL: odepchnięcie w spokojnej jeździe nie rozpędza ponad tę prędkość
// samo W trzyma spokojną jazdę ok. 6 m/s; sprint to W z Shiftem, a w gestach także przytrzymana spacja

export class SkateInput {
  constructor() { this.feet = new Feet(); this.stick = new SoftStick(); this.scheme = 'gesty'; this.sens = 1; this.device = 'klawiatura'; this.reset(); }
  reset() { this.t = 0; this.press = {}; this.feet.reset(); this.stick = new SoftStick(); this.backLock = false; this.wasW = false; this.x = this.y = 0; }
  get gest() { return this.device === 'pad' || this.scheme === 'gesty'; }
  // Naciśnięcie klawisza; true, gdy należy do deski.
  key(code) {
    this.device = 'klawiatura'; if (this.scheme === 'proste') { if (SIMPLE_KEYS[code]) { this.press[SIMPLE_KEYS[code]] = true; return true; } return code === 'Space' || code === 'KeyG'; }
    if (code === 'KeyC') this.press.revert = true; if (code === 'Space') this.press.skip = true; return /^(Space|Key[CXQE]|Shift|Arrow)/.test(code);
  }
  // keys: Set kodów, mouse: [dx, dy] od ostatniej klatki, pad: wynik Pad.poll() albo null
  frame(dt, { keys, mouse, pad, s }) {
    if (pad?.any && this.device !== 'pad') { this.device = 'pad'; this.feet.reset(); } else if (this.device === 'pad' && (!pad || Math.hypot(...mouse) > 6)) this.device = 'klawiatura';
    const k = (...c) => (c.some((x) => keys.has(x)) ? 1 : 0), press = this.press; this.press = {}; this.t += dt;
    if (!this.gest) {
      const w = k('KeyW', 'ArrowUp'); if (w && !this.wasW) press.skip = true; this.wasW = w; this.x = this.y = 0;
      return { fwd: w && (s.v < CRUISE || k('ShiftLeft', 'ShiftRight')) ? 1 : 0, goal: k('ShiftLeft', 'ShiftRight') ? 0 : GOAL, back: k('KeyS', 'ArrowDown'), side: k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), crouch: k('Space'), grab: k('KeyG'), grindHold: k('KeyE', 'KeyI'), ...press };
    }
    const air = s.state === 'air', /* nad quarterem kamera i stopy zostają tak jak przy najeździe, choć tor już wraca */ m = (air && s.quar ? s.quarSw : s.switched) ? -1 : 1, i = { gest: true, fwd: 0, back: 0, side: 0, over: 0, pump: 0, rock: 0 }; let x, y, gl, gr;
    if (this.device === 'pad') {
      x = pad.rx; y = pad.ry; gl = pad.on(B.LT); gr = pad.on(B.RT); i.side = pad.lx; const low = pad.ly < -0.45 && Math.abs(pad.lx) > 0.35;
      i.fwd = pad.on(B.A) || pad.on(B.X) ? 1 : 0; i.mongo = pad.on(B.X) && !pad.on(B.A); i.back = pad.on(B.B) || low ? 1 : 0; i.over = pad.ly > 0.5 ? 1 : 0; if (pad.hit(B.A)) press.skip = true; if (s.man) i.rock = 0;
    } else {
      const ax = k('ArrowRight') - k('ArrowLeft'), ay = k('ArrowUp') - k('ArrowDown'); if (ax || ay) { /* strzałki */ } else this.stick.mouse(mouse[0], mouse[1], this.sens / 150);
      this.stick.step(dt, { x: ax, y: ay, soft: k('ShiftLeft', 'ShiftRight') }, this.feet.crouch || this.feet.mode); x = this.stick.x; y = this.stick.y; gl = !!k('KeyQ'); gr = !!k('KeyE');
      const w = k('KeyW'); i.side = k('KeyD') - k('KeyA'); i.back = k('KeyS'); i.over = w; i.mongo = !!k('KeyX') && !k('Space'); i.fwd = k('Space', 'KeyX') || (w && (s.v < CRUISE || k('ShiftLeft', 'ShiftRight'))) ? 1 : 0; i.goal = k('Space', 'KeyX', 'ShiftLeft', 'ShiftRight') ? 0 : GOAL; if (s.man) i.rock = w - k('KeyS');
    }
    this.x = x; this.y = y; const grab = air && (gl || gr); i.grab = grab ? 1 : 0; i.pump = !air && (gl || gr || i.over) ? 1 : 0;
    if (grab) { const front = gl === (m > 0), toe = x * m; i.grabId = gl && gr ? 'double' : front ? (y > 0.5 ? 'nose' : toe > 0.5 ? 'mute' : 'melon') : y < -0.5 ? 'tail' : toe < -0.5 ? 'stale' : 'indy'; }
    // Gałka w dół i na bok tuż po lądowaniu to revert, a w czasie jazdy powerslide.
    const pull = i.back && Math.abs(i.side) > 0.35; if (!pull) this.backLock = this.pulled = false; else if (!this.pulled) { this.pulled = true; if (s.state === 'roll' && s.landT < 0.5 && s.tail) { press.revert = true; this.backLock = true; } } if (this.backLock) i.back = 0;
    this.feet.sample(this.t, x, y, { mirror: m, flip: !!s.flip, busy: grab, settle: this.device !== 'pad' && this.stick.keys ? GEST.keys : undefined });
    for (const e of this.feet.take()) { if (e.type === 'pop') i.flick = { k: e.k, nollie: e.nollie }; else if (e.type === 'trick') i.trick = { id: e.id, q: e.q }; else if (e.type === 'catch' && s.help.catch === 'self') i.catch = true; }
    i.turn = Math.abs(x) > 0.75 && Math.abs(y) < 0.35 ? Math.sign(x) : 0; // w ślizgu: deska wzdłuż albo w poprzek
    i.crouch = this.feet.state === 'load' || this.feet.state === 'fly' ? 1 : 0; i.soft = this.feet.mode; i.want = this.feet.want; i.fresh = this.feet.fresh; i.wantT = this.feet.wayT; i.tip = this.feet.tip; if (s.state === 'bail' && i.crouch && !this.wasC) press.skip = true; this.wasC = i.crouch;
    return { ...i, ...press };
  }
}
