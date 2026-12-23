import * as THREE from 'three';
import { Skater, TUNE } from './skater.js';
import { Rider } from './rider.js';
import { FLIPS } from './tricks.js';
import { readProps, propEdges, readSlabs, slabEdges } from '../data/props.js';
import { createSkateHud } from '../ui/skatehud.js';

const PRESS = { KeyJ: 'kick', KeyK: 'heel', KeyL: 'shove', KeyE: 'grind', KeyI: 'grind' };
const KEY = 'warszawa3d.deska';
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Łączy fizykę deski z klawiszami, kamerą, wskaźnikami i dźwiękiem.
export class SkateSession {
  constructor({ scene, city, collision, controls, hudRoot, sound, onToggle }) {
    const edges = Object.values(city.tiles).flatMap((t) => [...readProps(t.props).flatMap(propEdges), ...readSlabs(t.slabs).flatMap(slabEdges)]);
    this.world = collision; this.controls = controls; this.sound = sound; this.active = false; this.pressed = {}; this.dist = 4; this.camY = 0;
    this.skater = new Skater(collision, edges, (t, d) => this.event(t, d)); this.rider = new Rider(scene);
    this.ui = createSkateHud(hudRoot, { onToggle });
    let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* brak dostępu do pamięci */ }
    this.best = saved.best || 0; this.skater.done = new Set(saved.done || []); this.ui.done(this.skater.done); this.ui.score(0, this.best, 1);
  }
  enter(x, z, yaw) { this.active = true; this.skater.place(x, z, yaw); this.rider.root.visible = true; this.ui.toggle(true); this.camY = 0; this.dist = 2; this.controls.pitch = -0.16; }
  leave() { this.active = false; this.rider.root.visible = false; this.ui.toggle(false); this.sound.skate(null); }
  key(code) { if (PRESS[code]) { this.pressed[PRESS[code]] = true; return true; } return code === 'Space'; }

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
    else if (type === 'grind') ui.call(d.name, '', 'small');
  }

  update(dt, camera) {
    const s = this.skater, C = this.controls, k = (...c) => (c.some((x) => C.keys.has(x)) ? 1 : 0);
    s.update({ fwd: k('KeyW', 'ArrowUp'), back: k('KeyS', 'ArrowDown'), side: k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), crouch: k('Space'), ...this.pressed }, dt);
    this.pressed = {};
    this.rider.update(s, dt); this.sound.skate(s);
    const f = s.flip && FLIPS[s.flip.type], span = 1.1;
    this.ui.meters({
      charge: s.charging ? Math.min(1, s.charge / span) : null, zone: [TUNE.chargeFull / span, (TUNE.chargeFull + TUNE.chargeHold) / span],
      flipT: f ? (() => { const t = (s.flip.ang / f.period) % 1; return t < 0.15 && s.flip.ang > f.period * 0.9 ? 1 : t; })() : null, flipZone: TUNE.catchOk / (Math.PI * 2), flipName: f ? `Złap: ${{ kick: 'J', heel: 'K', shove: 'L' }[s.flip.type]}` : '',
      balance: s.state === 'grind' ? s.bal : null,
    });
    // Kamera z tyłu: sama wraca za plecy, gdy mysz odpoczywa, i nie wchodzi w ściany.
    const calm = performance.now() - C.lastLook > 900;
    if (calm) { C.yaw += wrap(s.dir - C.yaw) * (1 - Math.exp(-dt * (0.6 + Math.min(3, s.v * 0.55)))); C.pitch += (-0.17 - C.pitch) * (1 - Math.exp(-dt * 1.6)); }
    this.camY += (s.y - this.camY) * (1 - Math.exp(-dt * (s.state === 'air' ? 5 : 9)));
    const pitch = Math.min(0.35, C.pitch), hx = s.x, hy = this.camY + 1.25, hz = s.z, cp = Math.cos(pitch), dx = Math.sin(C.yaw) * cp, dy = -Math.sin(pitch), dz = Math.cos(C.yaw) * cp;
    let free = 0.5; const want = 3.9 + Math.min(1.3, s.v * 0.13);
    while (free < want && !this.world.hits(hx + dx * (free + 0.3), hz + dz * (free + 0.3), Math.max(0, hy + dy * free - 0.2), 0.2, 0.4)) free += 0.2;
    this.dist += (Math.min(free, want) - this.dist) * (free < this.dist ? 1 : 1 - Math.exp(-dt * 4));
    camera.position.set(hx + dx * this.dist, Math.max(0.25, hy + dy * this.dist), hz + dz * this.dist); camera.rotation.set(pitch, C.yaw, 0);
    const fov = 66 + Math.min(12, s.v * 1.4); if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); }
  }
}
