import * as THREE from 'three';
import { Skater, TUNE } from './skater.js';
import { Rider } from './rider.js';
import { FLIPS } from './tricks.js';
import { cityEdges } from './edges.js';
import { createSkateHud } from '../ui/skatehud.js';

const PRESS = { KeyJ: 'kick', KeyK: 'heel', KeyL: 'shove', KeyU: 'varial', KeyO: 'tre', KeyE: 'grind', KeyI: 'grind', KeyQ: 'manual' };
const KEY = 'warszawa3d.deska';
// Pad w układzie standardowym: A wybicie, X kickflip, B heelflip, Y ślizg, LB shove-it, RB manual, krzyżak: varial, 360 flip, grab; RT i LT to jazda i hamowanie.
const PAD = { 2: 'kick', 1: 'heel', 4: 'shove', 14: 'varial', 12: 'tre', 3: 'grind', 5: 'manual' };
const calmMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Łączy fizykę deski z klawiszami, kamerą, wskaźnikami i dźwiękiem.
export class SkateSession {
  constructor({ scene, city, collision, controls, hudRoot, sound, onToggle }) {
    const edges = cityEdges(city, collision);
    this.world = collision; this.controls = controls; this.sound = sound; this.active = false; this.pressed = {}; this.padWas = []; this.face = 0; this.hold = 0; this.lookX = 0; this.dist = 4; this.camY = 0;
    this.skater = new Skater(collision, edges, (t, d) => this.event(t, d)); this.rider = new Rider(scene);
    this.ui = createSkateHud(hudRoot, { onToggle });
    let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* brak dostępu do pamięci */ }
    this.best = saved.best || 0; this.skater.done = new Set(saved.done || []); this.ui.done(this.skater.done); this.ui.score(0, this.best, 1);
  }
  enter(x, z, yaw) {
    this.mark = [x, z, yaw]; this.face = yaw; this.active = true; this.skater.place(x, z, yaw); this.rider.root.visible = true; this.ui.toggle(true); this.camY = 0; this.dist = 2; this.controls.pitch = -0.16; }
  leave() { this.active = false; this.rider.root.visible = false; this.ui.toggle(false); this.sound.skate(null); }
  // R wraca do znacznika, T stawia go tu, gdzie stoisz.
  key(code) {
    if (code === 'KeyR') { this.skater.place(...this.mark); this.controls.yaw = this.mark[2]; this.ui.call('Powrót na start', '', 'small'); return true; }
    if (code === 'KeyT') { const s = this.skater; if (s.state === 'roll') { this.mark = [s.x, s.z, s.dir, s.y]; this.ui.call('Nowy punkt startu', 'R wraca tutaj', 'small'); } return true; }
    if (PRESS[code]) { this.pressed[PRESS[code]] = true; return true; } return code === 'Space' || code === 'KeyG';
  }

  event(type, d) {
    this.sound.event(type, d);
    const s = this.skater, ui = this.ui;
    if (type === 'land' && d.points) {
      ui.call(d.names.join(' + '), `${d.points} pkt${d.combo > 1 ? `, seria ×${d.combo}` : ''}${d.clean ? ', czysto' : d.sketchy ? ', krzywo' : ''}`, d.clean ? 'clean' : '');
      if (s.score > this.best) this.best = s.score;
      ui.score(s.score, this.best, s.combo); ui.done(s.done);
      try { localStorage.setItem(KEY, JSON.stringify({ best: this.best, done: [...s.done] })); } catch { /* jw. */ }
    } else if (type === 'bail') { ui.call(d.reason, d.lost.length ? `Stracone: ${d.lost.join(' + ')}` : '', 'bail'); ui.score(s.score, this.best, 1); }
    else if (type === 'catch') ui.call(d.perfect ? 'Złapana idealnie' : 'Złapana', '', 'small');
    else if (type === 'missCatch') ui.call(d.early ? 'Za wcześnie' : 'Za późno', '', 'small bail');
    else if (type === 'badAngle') ui.call('Ustaw deskę wzdłuż albo w poprzek', '', 'small');
    else if (type === 'grind' || type === 'manual') ui.call(d.name, '', 'small');
  }

  readPad(dt) {
    const p = navigator.getGamepads?.().find((g) => g?.connected && g.mapping === 'standard');
    if (!p) return null;
    const on = (i) => p.buttons[i]?.value > 0.35, dead = (v) => (Math.abs(v) < 0.18 ? 0 : v), was = this.padWas;
    for (const [i, name] of Object.entries(PAD)) if (on(i) && !was[i]) this.pressed[name] = true;
    if (on(9) && !was[9]) this.key('KeyR'); if (on(8) && !was[8]) this.key('KeyT');
    if (on(0) && !was[0]) this.pressed.skip = true;
    this.padWas = p.buttons.map((b) => b.value > 0.35);
    const lx = dead(p.axes[2] ?? 0), ly = dead(p.axes[3] ?? 0);
    if (lx || ly) { this.controls.yaw -= lx * dt * 2.6; this.controls.pitch = Math.max(-1.2, Math.min(0.35, this.controls.pitch - ly * dt * 1.8)); this.controls.lastLook = performance.now(); }
    const y = dead(p.axes[1]);
    return { side: dead(p.axes[0]), fwd: on(7) || y < -0.5 ? 1 : 0, back: on(6) || y > 0.5 ? 1 : 0, crouch: on(0) ? 1 : 0, grab: on(13) ? 1 : 0, grindHold: on(3) };
  }

  update(dt, camera) {
    const s = this.skater, C = this.controls, k = (...c) => (c.some((x) => C.keys.has(x)) ? 1 : 0);
    const P = this.readPad(dt), w = k('KeyW', 'ArrowUp');
    if (w && !this.wasW) this.pressed.skip = true; this.wasW = w;
    s.update({ fwd: w || P?.fwd || 0, back: k('KeyS', 'ArrowDown') || P?.back || 0, side: k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') || P?.side || 0, crouch: k('Space') || P?.crouch || 0, grab: k('KeyG') || P?.grab || 0, grindHold: k('KeyE', 'KeyI') || P?.grindHold, ...this.pressed }, dt);
    this.pressed = {};
    this.rider.update(s, dt); this.sound.skate(s);
    const f = s.flip && FLIPS[s.flip.type], span = 1.1;
    this.ui.meters({
      charge: s.charging ? Math.min(1, s.charge / span) : null, zone: [TUNE.chargeFull / span, (TUNE.chargeFull + TUNE.chargeHold) / span],
      flipT: f ? (() => { const t = (s.flip.ang / f.period) % 1; return t < 0.15 && s.flip.ang > f.period * 0.9 ? 1 : t; })() : null, flipZone: TUNE.catchOk / (Math.PI * 2), flipName: f ? `Złap: ${{ kick: 'J', heel: 'K', shove: 'L', varial: 'U', tre: 'O' }[s.flip.type]}` : '',
      balance: s.state === 'grind' ? s.bal : s.man ? s.man.bal : null, balanceKeys: s.man ? 'S W' : 'A D',
    });
    // Kamera z tyłu, nisko i lekko z boku, żeby było widać deskę. Sama wraca za plecy, gdy mysz odpoczywa.
    // Nagłe odwrócenie kierunku (zjazd tyłem, lot z quartera) śledzi z opóźnieniem, a nie szarpnięciem.
    if (Math.abs(wrap(s.dir - this.face)) > 2) { this.hold += dt; if (this.hold > (s.state === 'air' ? 9 : 0.35)) { this.face = s.dir; this.hold = 0; } } else { this.hold = 0; this.face = s.dir; }
    const calm = performance.now() - C.lastLook > 900, ramp = Math.max(-0.3, Math.min(0.3, s.pitch)) * 0.4;
    if (calm) { C.yaw += wrap(this.face - s.lean * 0.1 - C.yaw) * (1 - Math.exp(-dt * (0.8 + Math.min(3.4, s.v * 0.6)))); C.pitch += (-0.19 + ramp - C.pitch) * (1 - Math.exp(-dt * 1.8)); }
    this.camY += (s.y - this.camY) * (1 - Math.exp(-dt * (s.state === 'air' ? 4.5 : 9)));
    const side = s.state === 'grind' ? 0.62 : 0.34; this.lookX += (side - this.lookX) * (1 - Math.exp(-dt * 3));
    const shake = calmMotion ? 0 : s.impact * 0.1, pitch = Math.min(0.35, C.pitch), hx = s.x + Math.cos(C.yaw) * this.lookX, hy = this.camY + 1.12 - shake, hz = s.z - Math.sin(C.yaw) * this.lookX, cp = Math.cos(pitch), dx = Math.sin(C.yaw) * cp, dy = -Math.sin(pitch), dz = Math.cos(C.yaw) * cp;
    let free = 0.5; const want = 3.3 + Math.min(1.5, s.v * 0.17) + Math.min(0.7, Math.max(0, s.y - this.camY) * 0.7);
    while (free < want && !this.world.hits(hx + dx * (free + 0.3), hz + dz * (free + 0.3), Math.max(0, hy + dy * free - 0.2), 0.2, 0.4)) free += 0.2;
    this.dist += (Math.min(free, want) - this.dist) * (free < this.dist ? 1 : 1 - Math.exp(-dt * 4));
    camera.position.set(hx + dx * this.dist, Math.max(0.25, hy + dy * this.dist, this.world.floor(hx + dx * this.dist, hz + dz * this.dist, s.y + 0.5) + 0.3), hz + dz * this.dist); camera.rotation.set(pitch, C.yaw, calmMotion ? 0 : -s.lean * Math.min(1, s.v / 6) * 0.022);
    const fov = 64 + Math.min(14, s.v * 1.7); if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); }
  }
}
