import * as THREE from 'three';
import { Figure } from '../people/figure.js';
import { FLIPS } from './tricks.js';

const DECK = 0.115, V = (x, y, z) => new THREE.Vector3(x, y, z), ease = (t) => t * t * (3 - 2 * t), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

function boardModel() {
  const g = new THREE.Group(), grip = new THREE.MeshLambertMaterial({ color: '#23262b' }), wood = new THREE.MeshLambertMaterial({ color: '#d6452f' }), steel = new THREE.MeshPhongMaterial({ color: '#a7adb3', shininess: 60 }), pu = new THREE.MeshLambertMaterial({ color: '#efe9d6' });
  // Blat: zaokrąglony obrys z podniesionym nosem i ogonem.
  const deck = (y, m) => {
    const s = new THREE.PlaneGeometry(0.205, 0.81, 6, 24).rotateX(-Math.PI / 2), p = s.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i), e = Math.max(0, Math.abs(z) - 0.3) / 0.105, k = Math.max(0, Math.abs(z) - 0.215);
      p.setX(i, p.getX(i) * Math.sqrt(Math.max(0.02, 1 - e * e))); p.setY(i, y + k * 0.36 + Math.abs(p.getX(i)) ** 2 * 0.6);
    }
    s.computeVertexNormals(); const o = new THREE.Mesh(s, m); o.castShadow = true; return o;
  };
  const top = deck(0.012, grip), bottom = deck(0, wood); bottom.material.side = THREE.DoubleSide; g.add(top, bottom);
  for (const z of [-0.205, 0.205]) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.035, 0.08), steel); base.position.set(0, -0.02, z);
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 8).rotateZ(Math.PI / 2), steel); axle.position.set(0, -0.05, z); g.add(base, axle);
    for (const x of [-0.088, 0.088]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.034, 14).rotateZ(Math.PI / 2), pu); w.position.set(x, -0.052, z); w.name = 'wheel'; w.castShadow = true; g.add(w); }
  }
  return g;
}

export class Rider {
  constructor(scene) {
    this.root = new THREE.Group(); this.tilt = new THREE.Group(); this.board = boardModel(); this.fig = new Figure();
    this.tilt.add(this.fig.root); this.root.add(this.tilt, this.board); this.root.visible = false; scene.add(this.root);
    this.crouch = 0; this.time = 0; this.air = 0; this.sway = 0;
  }
  update(s, dt) {
    this.time += dt; const k = (r) => 1 - Math.exp(-dt * r);
    const airborne = s.state === 'air', grind = s.state === 'grind', bail = s.state === 'bail';
    this.root.position.set(s.x, s.y, s.z); const tip = s.tilt * (s.switched ? -1 : 1); this.root.position.y += Math.abs(s.tilt) * 0.27; this.root.rotation.set(s.pitch + (s.state === 'grind' ? s.tilt : tip), s.dir, 0, 'YXZ');
    // Przysiad: ładowanie, chwila po lądowaniu, zebranie nóg w locie.
    const want = s.charging ? 0.35 + 0.6 * clamp(s.charge / 0.42) : airborne ? (s.airT < 0.1 ? 0.1 : 0.55) : grind ? 0.5 : s.landT < 0.28 ? 0.75 : s.pushT > 0 ? 0.3 : 0.2;
    this.crouch += (want - this.crouch) * k(airborne && s.airT < 0.1 ? 30 : 13); this.air += ((airborne ? 1 : 0) - this.air) * k(14);
    this.sway += ((grind ? s.bal : 0) - this.sway) * k(18);
    const c = this.crouch, facing = s.body + (s.switched ? Math.PI : 0), wind = s.state === 'air' ? 0 : s.wind;

    // Deska: poza flipem trzyma się stóp.
    const b = this.board; let roll = 0, yaw = 0, drop = 0;
    if (s.flip) { const F = FLIPS[s.flip.type]; if (F.axis === 'roll') { roll = -s.flip.ang * F.dir; yaw = s.flip.ang * (F.spin ?? 0); } else yaw = s.flip.ang * F.dir; drop = 0.13 * Math.sin(Math.min(1, s.flip.ang / F.period) * Math.PI); }
    const pop = airborne && s.popped ? Math.sin(clamp(s.airT / 0.3) * Math.PI) * 0.55 : 0, fifty = grind ? DECK - 0.075 : 0;
    b.position.set(0, DECK - 0.035 + (grind ? -0.055 : 0) - drop, 0); b.rotation.order = 'YXZ';
    b.rotation.set(pop, facing + yaw, roll + (airborne ? 0 : s.lean * -0.16 * clamp(s.v / 2)) - this.sway * 0.12);
    b.traverse((o) => { if (o.name === 'wheel') o.rotation.x -= (s.v / 0.029) * dt * 0.2; });

    const f = this.fig; f.root.rotation.y = facing - wind * 0.55;
    const baseY = DECK + (grind ? -0.055 : 0), tuck = this.air * 0.05 + (s.flip ? 0.17 : 0);
    const footF = V(-0.01, baseY + tuck + pop * 0.13, -0.2), footB = V(-0.01, baseY + tuck - pop * 0.06, 0.235);
    const hip = V(-0.05 - c * 0.16, DECK + 0.86 - c * 0.4 + this.air * 0.03 + tuck * 0.5, 0.02), chest = V(0.03 + c * 0.2, hip.y + 0.46 - c * 0.08, -0.02);
    let look = 1.25, kneeB;
    // Odepchnięcie: tylna stopa schodzi na ziemię, zamach i powrót na deskę.
    if (s.state === 'roll' && s.pushT > 0.1) {
      const t = 1 - (s.pushT - 0.1) / 0.62, w = ease(clamp(t / 0.2)) * (1 - ease(clamp((t - 0.72) / 0.28)));
      const z = t < 0.25 ? -0.2 : -0.2 + 0.95 * ease(clamp((t - 0.25) / 0.4)), y = 0.02 + (t > 0.62 ? 0.18 * Math.sin(clamp((t - 0.62) / 0.38) * Math.PI) : 0);
      footB.lerp(V(0.2, y, z), w); hip.z -= 0.09 * w; hip.y -= 0.09 * w; chest.z -= 0.2 * w; chest.x += 0.1 * w; look = 1.25; kneeB = V(0.7, 0, -0.7);
    }
    const spread = this.air * 0.34 + (grind ? 0.42 : 0) + 0.12, swing = Math.sin(this.time * 9) * (s.pushT > 0 ? 0.12 : 0.015);
    const handF = V(chest.x + 0.12 + swing, chest.y - 0.42 + spread + this.sway * 0.35, chest.z - 0.36 - spread * 0.35), handB = V(chest.x + 0.02 - swing, chest.y - 0.42 + spread - this.sway * 0.35, chest.z + 0.34 + spread * 0.4);
    if (s.charging) { handF.z += 0.16 * c; handB.x -= 0.18 * c; handB.y -= 0.1 * c; }
    if (s.switched) look = -1.25;

    // Gleba: postać leci do przodu, ślizga się i wstaje; deska odjeżdża.
    this.tilt.rotation.set(0, 0, 0); this.tilt.position.set(0, 0, 0);
    if (bail) {
      const down = ease(clamp(s.bailT / 0.38)), up = ease(clamp((s.bailT - 1.25) / 0.42)), d = down * (1 - up);
      this.tilt.rotation.x = -1.42 * d; this.tilt.position.y = 0.16 * d; this.tilt.position.z = -0.25 * d;
      handF.lerp(V(0.35, chest.y + 0.45, -0.25), d); handB.lerp(V(0.3, chest.y + 0.4, 0.3), d); footF.x -= 0.25 * d; footB.z += 0.12 * d;
      const t = s.bailT; b.position.set(0.55 * ease(clamp(t * 1.6)), DECK - 0.035 + Math.max(0, 0.5 * Math.sin(clamp(t / 0.5) * Math.PI)), -0.9 * ease(clamp(t))); b.rotation.set(0, facing + t * 2.2 * (1 - clamp(t - 0.6)), clamp(t / 0.5) * Math.PI);
      b.position.lerp(V(0, DECK - 0.035, 0), up); if (up > 0) b.rotation.z = Math.PI * (1 - up);
    } else {
      this.tilt.rotation.order = 'YXZ'; const lean = airborne ? 0 : s.lean * clamp(s.v / 5) * 0.32 + this.sway * 0.42; this.tilt.rotation.z = -lean;
    }
    f.pose({ hip, chest, look, footF, footB, handF, handB, kneeB });
  }
}
