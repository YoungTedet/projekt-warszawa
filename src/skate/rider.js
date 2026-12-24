import * as THREE from 'three';
import { Solo } from '../people/human.js';
import { person, writeLook } from '../people/wardrobe.js';
import { rx, ry, rz, app } from '../people/rig.js';
import { FLIPS } from './tricks.js';
import { Fall } from './fall.js';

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

const lerp = (a, b, t) => a + (b - a) * t, TOP = DECK + 0.018; // wierzch blatu
const dot = (A, B) => B.map((c) => app(A, c)); // iloczyn macierzy zapisanych kolumnami

// Sprężyny: każda liczba pozy goni cel z własną częstością i tłumieniem, dzięki czemu przejścia są miękkie, a ręce lekko się spóźniają.
class Springs {
  constructor() { this.x = {}; this.v = {}; }
  go(key, goal, w, z, dt) {
    const x = (this.x[key] ??= [...goal]), v = (this.v[key] ??= goal.map(() => 0)), n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    for (let k = 0; k < n; k++) for (let i = 0; i < goal.length; i++) { v[i] += (w * w * (goal[i] - x[i]) - 2 * z * w * v[i]) * h; x[i] += v[i] * h; }
    return x;
  }
}

export class Rider {
  constructor(scene) {
    this.root = new THREE.Group(); this.tilt = new THREE.Group(); this.turn = new THREE.Group(); this.board = boardModel();
    this.fig = new Solo(person(0.42, { woman: false, age: 0.3, tall: 1, girth: 0.97, head: 1, fit: 'jeans', style: 'short', skin: '#dcab88', hair: '#3d2a1c', top: '#a8433a', cap: '#22262d', with: ['cap'], without: ['tote', 'backpack', 'cross', 'sun', 'glasses', 'phones', 'hat', 'short'] }), writeLook);
    this.turn.add(this.fig.mesh); this.tilt.add(this.turn); this.root.add(this.tilt, this.board); this.root.visible = false; scene.add(this.root);
    this.time = 0; this.sp = new Springs(); this.last = null; this.fall = new Fall(); this.snap = { roll: 0, yaw: 0, y: 0 }; this.back = null;
  }
  update(s, dt) {
    this.time += dt; const T = this.time, sg = s.switched ? -1 : 1;
    const airborne = s.state === 'air', grind = s.state === 'grind', bail = s.state === 'bail', slideGrind = grind && s.grind.kind === 'slide';
    this.root.position.set(s.x, s.y, s.z); const tip = s.tilt * (s.switched ? -1 : 1); this.root.position.y += Math.abs(s.tilt) * 0.27; this.root.rotation.set(s.pitch + (grind ? s.tilt : tip), s.dir, 0, 'YXZ');
    if (this.last && Math.hypot(this.last[0] - s.x, this.last[1] - s.z) > 3) { this.sp = new Springs(); this.back = null; } this.last = [s.x, s.z];
    if (bail) { if (!this.down) this.fall.start(s); this.down = true; this.updateFall(s, dt); return; }
    const facing = s.body + (s.switched ? Math.PI : 0), slide = s.slide || 0, wob = s.wob || 0, impact = s.impact || 0, man = s.man, wind = airborne ? 0 : s.wind * sg, lean = airborne ? 0 : s.lean * clamp(s.v / 3), toe = lean * sg;
    if (impact > 0.05 && (this.hit ?? 0) < impact - 0.02 && this.sp.v.hip) this.sp.v.hip[1] -= 1.1 + impact * 2.4; this.hit = impact; // uderzenie o ziemię wpycha biodra w dół
    // Amortyzacja: kolana uginają się przez ok. 0,1 s po dotknięciu ziemi i wolniej się prostują.
    const lt = s.landT / 0.12, absorb = s.state === 'roll' && lt < 6 ? (s.land0 || 0) * lt * Math.exp(1 - lt) : 0;

    // ---------- deska ----------
    const b = this.board; let roll = 0, yaw = 0, drop = 0;
    if (s.flip) { const F = FLIPS[s.flip.type]; if (F.axis === 'roll') { roll = s.flip.ang * F.dir; yaw = -s.flip.ang * F.spin * 0.5 * sg; } else yaw = -s.flip.ang * F.dir * sg; drop = 0.12 * Math.sin(clamp(s.flip.ang / F.period) * Math.PI); this.flipWas = { type: s.flip.type, ang: s.flip.ang }; this.snap.y = drop; }
    else if (this.flipWas) { const F = FLIPS[this.flipWas.type], e = this.flipWas.ang - Math.round(this.flipWas.ang / F.period) * F.period; if (airborne) { this.snap.roll = F.axis === 'roll' ? e * F.dir : 0; this.snap.yaw = F.axis === 'roll' ? -e * F.spin * 0.5 * sg : -e * F.dir * sg; } this.flipWas = null; }
    // Po złapaniu deska w kilka klatek domyka resztę obrotu pod stopami, zamiast przeskoczyć na miejsce.
    if (!s.flip) { const h = Math.exp(-dt * 26), q = this.snap; q.roll *= h; q.yaw *= h; q.y *= h; roll = q.roll; yaw = q.yaw; drop = q.y; }
    // Wybicie: ogon w ziemię, nos ostro w górę, potem przednia stopa poziomuje deskę.
    const pt = clamp(s.airT / 0.34), pop = airborne && s.popped && !s.ramped ? (pt < 0.22 ? ease(pt / 0.22) : 1 - ease((pt - 0.22) / 0.78)) * (s.nollie ? -0.62 : 0.62) : 0; // nollie: ogon w górę
    const pre = s.charging ? clamp(s.charge / 0.42) : 0, grabbed = s.grabbing ? 1 : 0, sink = grind ? (s.grind.rail || slideGrind ? -0.055 : -0.03) : 0, tuckBoard = airborne ? 0.05 * clamp(s.airT / 0.2) : 0;
    b.position.set(0, DECK - 0.035 + sink - drop + tuckBoard + Math.abs(pop) * 0.16, 0); b.rotation.order = 'YXZ';
    const br = roll + (airborne ? 0 : s.lean * -0.16 * clamp(s.v / 2)) - (grind ? s.bal * 0.1 : 0); 
    const ledge = slideGrind && !s.grind.rail ? 0.13 * s.grind.over * Math.min(1, s.grind.time * 10) : 0; // na murku kółka od strony przeszkody stoją na jej wierzchu, więc deska się przechyla
    b.rotation.set(pop * sg + ledge, facing + yaw, br);
    if (this.down) { this.down = false; const q = this.loose; this.back = q && { x: q.x, y: q.y, z: q.z, yaw: q.yaw - facing - Math.round((q.yaw - facing) / Math.PI) * Math.PI, roll: q.roll - Math.round(q.roll / (2 * Math.PI)) * 2 * Math.PI, turn: q.turn - facing, t: 0 }; }
    let turnOff = 0; if (this.back) { const q = this.back, k = Math.exp(-q.t * 13); q.t += dt; b.position.x += q.x * k; b.position.y += q.y * k + 0.12 * Math.sin(Math.min(1, q.t / 0.2) * Math.PI) * Math.min(1, Math.abs(q.roll)); b.position.z += q.z * k; b.rotation.y += q.yaw * k; b.rotation.z += q.roll * k; turnOff = Math.atan2(Math.sin(q.turn), Math.cos(q.turn)) * k; if (k < 0.01) this.back = null; }
    b.traverse((o) => { if (o.name === 'wheel') o.rotation.x -= (s.v / 0.029) * dt * 0.2; });

    // ---------- poza w układzie jeźdźca regular: +x klatka piersiowa, −z nos deski ----------
    const push = s.state === 'roll' && s.pushT > 0 && s.sincePush < 0.73 && !s.charging && !s.rev ? clamp(1 - s.pushT / 0.72) : null, breathe = Math.sin(T * 1.7) * 0.006;
    const falling = airborne && s.vy < -0.4 ? clamp((-s.vy - 0.4) / 2) : 0, early = airborne && s.popped ? 1 - clamp((s.airT - 0.05) / 0.09) : 0;
    const tuck = airborne && s.popped ? 0.24 * Math.sin(clamp(s.airT / 0.62) * Math.PI) : 0;
    let c = s.charging ? 0.30 + 0.62 * ease(pre) : airborne ? lerp(0.60, 0.24, falling) + tuck + (s.flip ? 0.06 : 0) : grind ? 0.46 : man ? 0.44 : s.rev ? 0.5 : Math.abs(slide) > 0.05 ? 0.2 + 0.42 * Math.abs(slide) : 0.12 + 0.12 * clamp(s.v / 7) + Math.abs(lean) * 0.13;
    c = Math.max(c, absorb > 0.02 ? Math.min(1, 0.2 + absorb * 1.35) : 0, wob * 0.4); if (early) c = lerp(c, -0.06, early); if (grabbed) c = 0.95;
    let hip = [-0.045 - c * 0.15, TOP + 0.905 - c * 0.44 + breathe, 0.03], pelvis = [0.18, 0.05 + c * 0.42, 0], spine = [0.18, 0.05 + c * 0.24, 0], chest = [0.2, 0.05 + c * 0.16, 0], look = [1.32, 0.12, 0];
    let F = { x: -0.055, y: 0, z: lerp(-0.2, -0.09, pre), yaw: 0.38, on: 1 }, K = { x: -0.055, y: 0, z: lerp(0.235, 0.315, pre), yaw: 0.02, on: 1 };
    let hF = [0.19, hip[1] + 0.09 - c * 0.04, -0.40 - c * 0.06], hB = [0.1, hip[1] + 0.08, 0.39 + c * 0.05], swing = Math.sin(T * 2.1) * 0.02; hF[1] += swing; hB[1] -= swing;
    // Skręt: palce (toe) – kolana i biodra nad krawędź, pięty – siad do tyłu; barki prowadzą skręt, zewnętrzna ręka idzie w górę.
    if (absorb > 0.02) { pelvis[1] += absorb * 0.3; spine[1] += absorb * 0.16; hF[1] -= absorb * 0.24; hB[1] -= absorb * 0.2; look[1] += absorb * 0.2; } // tułów składa się do przodu, ręce opadają z opóźnieniem
    hip[0] += toe > 0 ? toe * 0.05 : toe * 0.11; pelvis[1] += toe > 0 ? -toe * 0.12 : -toe * 0.22; chest[0] -= toe * 0.34; pelvis[0] -= toe * 0.14; hF[1] += Math.abs(toe) * 0.07; hB[1] += Math.abs(toe) * 0.12; hF[0] += toe * 0.12; hB[0] -= toe * 0.14; look[0] -= toe * 0.25;
    // Ładowanie: skręt barków przed obrotem, ręce w dół i do tyłu.
    if (s.charging) { chest[0] -= wind * 0.85; spine[0] -= wind * 0.35; pelvis[0] -= wind * 0.2; hF = [lerp(hF[0], 0.20, pre), lerp(hF[1], hip[1] - 0.02, pre), lerp(hF[2], -0.36, pre)]; hB = [lerp(hB[0], -0.02, pre), lerp(hB[1], hip[1] - 0.05, pre), lerp(hB[2], 0.40, pre)]; hF[0] -= wind * 0.3; hB[0] += wind * 0.3; hF[2] += wind * 0.12; hB[2] += wind * 0.12; }
    if (airborne) {
      const up = clamp(s.airT / 0.14), arms = lerp(0.24, 0.10, falling), rise = clamp((s.airT - 0.02) / 0.3); const wide = lerp(0.46, 0.58, rise) - 0.1 * falling; hF = [lerp(0.24, 0.16, rise) + 0.1 * falling, hip[1] + 0.16 + arms * up - 0.08 * falling, -wide]; hB = [lerp(0.12, 0.0, rise) + 0.08 * falling, hip[1] + 0.20 + arms * 0.9 * up - 0.02 * falling, wide];
      const sp = clamp(s.spin * sg / 6, -1, 1); chest[0] += sp * 0.42; look[0] += sp * 0.5; hF[0] -= sp * 0.22; hB[0] += sp * 0.22; hF[2] += Math.abs(sp) * 0.12; hB[2] -= Math.abs(sp) * 0.12; look[1] = 0.42; hip[2] = 0.03 - pop * 0.06;
      const drag = clamp(s.airT / 0.17); F.z = lerp(-0.09, -0.235, ease(drag)); K.z = lerp(0.315, 0.25, clamp(s.airT / 0.25)); if (s.popped && !s.ramped) F.roll = 0.55 * Math.sin(drag * Math.PI); // przednia stopa ciągnie deskę zewnętrzną krawędzią buta
      if (s.flip) { const a = s.flip.ang / FLIPS[s.flip.type].period, w = Math.sin(clamp(a) * Math.PI) ** 0.6, turned = FLIPS[s.flip.type], heel = turned.axis === 'roll' && turned.dir < 0, kick = turned.axis === 'yaw' ? 0 : Math.sin(clamp(a / 0.5) * Math.PI); F.on = 1 - Math.sin(clamp(a * 1.06) * Math.PI) ** 0.6; K.on = 1 - w;
        F.fx = heel ? 0.05 + 0.2 * kick : -0.08 - 0.21 * kick; F.fy = 0.165 + 0.03 * kick; F.fz = -0.25 - 0.13 * kick; F.pitch = 0.5 * kick * (1 - clamp(a)); F.roll = heel ? -0.35 * kick : 0.45 * kick; chest[0] += heel ? -0.1 * kick : 0.1 * kick; K.fx = -0.03 - 0.13 * Math.sign(turned.spin) * Math.sin(clamp(a / 0.6) * Math.PI); K.fy = 0.175; K.fz = 0.27; hip[1] += 0.07 * w; } // stopy czekają nad obracającą się deską
      if (s.ramped) { hip[0] += 0.05; }
    }
    if (man) { const q = man.nose ? -1 : 1, w = man.bal; hip[2] += 0.11 * q; chest[2] = -0.05 * q; const f = -w * q, e = 0.012 * Math.sin(T * 9); hip[2] += 0.07 * f; chest[2] += 0.16 * f; spine[2] = 0.1 * f; pelvis[1] += 0.06; hF = [0.24, hip[1] + 0.30 + 0.2 * f + e, -0.42 - 0.08 * f]; hB = [0.02, hip[1] + 0.26 - 0.2 * f - e, 0.5 - 0.06 * f]; K.z = man.nose ? 0.2 : 0.31; F.z = man.nose ? -0.3 : -0.16; look[1] = 0.2; }
    if (grind) { const w = s.bal * sg; hip[0] += -0.05 * w; chest[2] += 0; const e = 0.012 * Math.sin(T * 11); hF = [0.2 + 0.1 * w, hip[1] + 0.27 + 0.26 * w + e, -0.52]; hB = [-0.04 - 0.08 * w, hip[1] + 0.33 - 0.28 * w - e, 0.47]; pelvis[1] += 0.08; spine[1] += 0.06 * Math.abs(w); look[1] = 0.32; if (slideGrind) { hip[1] -= 0.09; pelvis[1] += 0.1; spine[1] += 0.08; hF[1] -= 0.2; hB[1] -= 0.14; hF[2] += 0.06; } }
    if (Math.abs(slide) > 0.02 || slideGrind) { // ciało odchyla się przeciw kierunkowi jazdy, barki patrzą na wprost
      const a = s.body * sg, tr = [Math.sin(a), -Math.cos(a)], k = slideGrind ? 0.05 : 0.15 * Math.abs(slide); hip[0] -= tr[0] * k; hip[2] -= tr[1] * k; chest[0] -= clamp(a, -1.2, 1.2) * 0.45; look[0] = clamp(Math.PI / 2 - a, -1.3, 1.9); if (!slideGrind) { const m = Math.abs(slide); hF = [lerp(hF[0], 0.34, m), hip[1] + 0.3, lerp(hF[2], -0.5, m)]; hB = [lerp(hB[0], -0.05, m), hip[1] + lerp(0.1, 0.34, m), lerp(hB[2], 0.55, m)]; }
    }
    if (s.rev) { const q = Math.sin(clamp(s.rev.t / 0.34) * Math.PI), d = s.rev.dir * sg; chest[0] += d * 0.45 * q; look[0] += d * 0.4 * q; hF = [0.26, hip[1] + 0.24, -0.5]; hB = [0.0, hip[1] + 0.3, 0.52]; F.z = lerp(F.z, -0.26, q); } // barki prowadzą, ciężar na przodzie
    if (wob > 0.02) { const w = wob * wob, q = Math.sin(T * 17); hF[1] += 0.3 * w * (0.6 + q); hB[1] += 0.3 * w * (0.6 - q); hF[0] += 0.15 * w * Math.cos(T * 15); hB[0] += 0.15 * w * Math.sin(T * 14); hip[0] += 0.05 * w * q; chest[2] += 0.12 * w * Math.sin(T * 13); }
    if (push !== null) { // odepchnięcie: tylna noga schodzi obok deski, ciągnie w tył i wraca
      // Stopa stoi na ziemi tak długo, jak trwa przejechanie 0,92 m, więc nie ślizga się po chodniku.
      const t = push, end = 0.2 + clamp(0.92 / Math.max(1.8, s.v) / 0.72, 0.19, 0.44), rel = clamp((t - end) / (1 - end)), w = ease(clamp(t / 0.16)) * (1 - ease(clamp((rel - 0.3) / 0.7))), z = t < 0.2 ? lerp(0.1, -0.2, ease(t / 0.2)) : t < end ? -0.2 + 0.92 * ((t - 0.2) / (end - 0.2)) : lerp(0.72 + 0.1 * Math.sin(clamp(rel * 2.5) * Math.PI), s.mongo ? -0.2 : 0.25, ease(rel)), lift = t < 0.2 ? 0.10 * (1 - ease(t / 0.2)) : 0.13 * Math.sin(rel * Math.PI), heel = clamp((t - end + 0.14) / 0.16) * (1 - clamp((rel - 0.25) / 0.6));
      Object.assign(s.mongo ? F : K, { on: 1 - w, fx: 0.17, fy: -TOP + lift + 0.085 * heel, fz: z, fyaw: 1.45, pitch: 0.95 * heel * w }); const stay = s.mongo ? K : F; stay.yaw = lerp(stay.yaw, 0.95, w); stay.z = lerp(stay.z, s.mongo ? 0.02 : -0.16, w); // druga noga: pcha przednia, tylna zostaje na środku deski
      pelvis[0] = lerp(pelvis[0], 0.95, w); spine[0] = lerp(spine[0], 0.12, w); chest[0] = lerp(chest[0], 0.1, w); pelvis[1] += 0.12 * w; spine[1] += 0.08 * w; hip = [lerp(hip[0], 0.02, w), hip[1] - (0.05 + 0.07 * Math.sin(clamp((t - 0.1) / 0.6) * Math.PI)) * w, lerp(hip[2], -0.10 + 0.05 * t, w)]; look = [lerp(look[0], 1.5, w), 0.06, 0];
      const a = Math.sin(clamp((t - 0.1) / 0.75) * Math.PI * 2) * w; hF = [lerp(hF[0], -0.12, w), hF[1] - 0.05 * w, lerp(hF[2], -0.16 + 0.34 * a, w)]; hB = [lerp(hB[0], 0.34, w), hB[1] - 0.05 * w, lerp(hB[2], -0.1 - 0.36 * a, w)];
    }
    if (grabbed) { // ręka chwyta krawędź deski, kolana pod klatką
      hip = [-0.17, TOP + 0.47, 0.04]; pelvis = [0.25, 0.62, 0]; spine = [0.15, 0.42, 0]; chest = [0.15, 0.3, 0]; const y = TOP - 0.0; look[1] = 0.45;
      const g = s.grabId ?? (s.lateF ? 'nose' : s.lateB ? 'tail' : s.body > 0.6 ? 'melon' : 'indy');
      if (g === 'nose') { hF = [0.02, y + 0.02, -0.4]; hB = [-0.2, hip[1] + 0.72, 0.55]; spine[0] = 0.5; hip[2] = -0.06; } else if (g === 'tail') { hB = [0.02, y + 0.02, 0.4]; hF = [0.1, hip[1] + 0.7, -0.6]; spine[0] = -0.3; chest[0] = -0.25; hip[2] = 0.12; } else if (g === 'melon') { hF = [-0.13, y, -0.02]; hB = [-0.25, hip[1] + 0.75, 0.5]; spine[0] = -0.1; } else if (g === 'mute') { hF = [0.13, y, -0.1]; hB = [-0.2, hip[1] + 0.75, 0.55]; spine[0] = 0.15; } else if (g === 'stale') { hB = [-0.14, y, 0.12]; hF = [0.1, hip[1] + 0.75, -0.55]; spine[0] = -0.3; } else if (g === 'double') { hF = [0.13, y, -0.16]; hB = [0.13, y, 0.16]; spine[0] = 0; } else { hB = [0.13, y, 0.05]; hF = [0.0, hip[1] + 0.75, -0.55]; spine[0] = -0.12; }
    }
    // Tułów zostaje bliżej pionu, gdy deska się pochyla (manual, rampa).
    const lay = s.pitch, over = -(this.root.rotation.x - lay) * 0.85 - lay * 0.3, up = (p) => { const y = p[1] - TOP; return [p[0], TOP + y * Math.cos(over), p[2] + y * Math.sin(over)]; };
    this.tilt.rotation.order = 'YXZ'; this.tilt.rotation.set(0, 0, -(airborne ? 0 : s.lean * clamp(s.v / 5) * 0.32) - (grind ? s.bal * 0.36 : 0)); this.tilt.position.set(0, 0, 0);
    this.turn.rotation.y = facing + turnOff;

    // Stopy: punkt na blacie przekształcony tak samo jak deska albo miejsce poza nią.
    const Rb = dot(rx(pop), rz(airborne ? 0 : -s.lean * 0.16 * clamp(s.v / 2) * sg)), foot = (f, side) => {
      const on = app(Rb, [f.x, 0.085 + 0.018 + f.z * -Math.sin(ledge * sg), f.z]), o = [on[0], on[1] + DECK + sink + tuckBoard + Math.abs(pop) * 0.16, on[2]], w = f.on, p = w < 1 ? [lerp(f.fx, o[0], w), lerp(TOP + (f.fy ?? 0) + 0.085, o[1], w), lerp(f.fz, o[2], w)] : o; return { p, yaw: lerp(f.fyaw ?? f.yaw, f.yaw, w), pitch: f.pitch ?? 0, tilt: (pop + ledge * sg) * w, roll: f.roll ?? 0, side };
    };
    const A = { F: foot(F), K: foot(K) }; hip = up(hip); hF = up(hF); hB = up(hB);

    // Lustro dla ustawienia switch, potem sprężyny już w układzie postaci.
    const m3 = (p) => [p[0], p[1], p[2] * sg], e3 = (e) => [e[0] * sg, e[1], e[2] * sg], S = this.sp, fast = grabbed ? 30 : 0;
    const left = sg > 0 ? 'F' : 'K', q = (k, v, w, z) => S.go(k, v, w, z, dt), tw = airborne && early ? 34 : 19, P = { hip: q('hip', m3(hip), Math.max(tw, fast), 0.72), pelvis: q('pel', e3(pelvis), 17, 0.85), spine: q('spi', e3(spine), 15, 0.8), chest: q('che', e3(chest), 14, 0.72), headAbs: q('hea', e3(look), 13, 0.95) };
    const hands = { F: m3(hF), K: m3(hB) }, legs = (n, k) => { const f = A[k], s1 = n === 'L' ? -1 : 1, p = q(`f${n}`, m3(f.p), 75, 1), a = q(`a${n}`, [f.yaw * sg, f.pitch, f.tilt * sg, f.roll * sg], 38, 1), lead = k === 'F' ? -1 : 1; return { p, R: dot(rx(a[2]), dot(ry(a[0]), dot(rz(-a[1]), rx(a[3])))), pole: push !== null && f.yaw > 0.5 ? [0.75, 0, -0.65 * sg] : [1, 0.15, (lead < 0 ? -0.34 : 0.2) * sg], s1 }; };
    P.footL = legs('L', left); P.footR = legs('R', left === 'F' ? 'K' : 'F');
    const arm = (n, k) => { const s1 = n === 'L' ? -1 : 1, to = q(`h${n}`, hands[k], grabbed ? 26 : 13.5, 0.62), hold = grabbed && (s.grabId === 'double' || (k === 'F') === (s.grabId ? /nose|melon|mute/.test(s.grabId) : !!(s.lateF || (!s.lateB && s.body > 0.6)))); return { to, pole: [-0.55, -0.75, s1 * 0.5], hand: hold ? [1.1, 0.3] : [0.12 + 0.12 * Math.sin(T * 3 + s1), 0.5] }; };
    P.armL = arm('L', left); P.armR = arm('R', left === 'F' ? 'K' : 'F');
    this.fig.pose(P);
  }

  // Gleba: postać obraca się w stronę jazdy i gra klatki z fall.js, deska leci osobno (s.loose), a na końcu obie znów się spotykają.
  updateFall(s, dt) {
    const t = s.bailT, T = s.fall.time, B = s.loose, P = this.fall.pose(s, dt), S = this.sp, on = P.on, b = this.board, q = (k, v, w, z) => S.go(k, v, w, z, dt), L = (a, c) => a.map((v, i) => lerp(v, c[i], on));
    const turn = lerp(lerp(s.fall.yaw, Math.PI / 2 + Math.round((s.fall.yaw - Math.PI / 2) / (2 * Math.PI)) * 2 * Math.PI, ease(clamp(t / 0.3))), Math.round(s.fall.yaw / (2 * Math.PI)) * 2 * Math.PI, on);
    const c = Math.cos(s.dir), d = Math.sin(s.dir), dx = B.x - s.x, dz = B.z - s.z, fix = ease(clamp((t - T + 0.3) / 0.26)), lx = dx * c - dz * d, lz = dx * d + dz * c, goal = (v, p) => Math.round(v / p) * p, roll = lerp(B.roll, goal(B.roll, 2 * Math.PI), fix), hop = 0.16 * Math.sin(fix * Math.PI) * clamp(Math.abs(B.roll - goal(B.roll, 2 * Math.PI)));
    b.rotation.order = 'YXZ'; b.position.set(lx * (1 - on), Math.max(0, B.y - s.y) + DECK - 0.035 + 0.035 * Math.abs(Math.sin(roll)) + hop, lz * (1 - on)); b.rotation.set(0, lerp(B.yaw, goal(B.yaw, Math.PI), fix), roll);
    this.loose = { x: b.position.x, y: b.position.y - DECK + 0.035, z: b.position.z, yaw: b.rotation.y, roll, turn };
    this.root.rotation.x = 0; this.tilt.rotation.set(0, 0, 0); this.turn.rotation.y = turn;
    const [p0, p1, p2, p3] = P.tilt, foot = (i, z, yaw) => { const f = P.feet[i]; return { p: L([f[0], f[1], f[2]], [-0.055, DECK + 0.103, z]), a: [lerp(i ? -0.14 : 0.14, yaw, on), f[3] * (1 - on), 0, 0] }; }, fL = foot(0, -0.2, 0.38), fR = foot(1, 0.235, 0.02), fast = t < 0.12 ? 26 : 40;
    const hip = q('hip', L([P.hip[0], P.hip[1], P.hip[2]], [-0.06, TOP + 0.8, 0.03]), 20, 0.85), pel = q('pel', [P.yaw * (1 - on) + 0.18 * on, p0 * (1 - on) + 0.12 * on, P.roll * (1 - on)], 19, 0.9), pole = [Math.cos(pel[1]), -Math.sin(pel[1]), 0];
    const leg = (n, f) => { const p = q(`f${n}`, f.p, fast, 1), a = q(`a${n}`, f.a, 26, 1); return { p, R: dot(ry(a[0]), rz(-a[1])), pole }; }, arm = (n, i) => { const s1 = i ? 1 : -1; return { to: q(`h${n}`, P.hands[i], 20, 0.8), pole: [-0.5, lerp(-0.7, 0.35, P.low), s1 * lerp(0.45, 0.9, P.low)], hand: [0.15 + 0.9 * P.low, 0.5 * (1 - P.low)] }; };
    this.fig.pose({ hip, pelvis: pel, spine: q('spi', [0, p1, 0], 17, 0.85), chest: q('che', [0, p2, 0], 16, 0.8), headAbs: q('hea', [1.2 * on, p3, 0], 14, 0.95), footL: leg('L', fL), footR: leg('R', fR), armL: arm('L', 0), armR: arm('R', 1) });
  }
}
