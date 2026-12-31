import { noski } from '../geo/stopnie-placu.js';
import { headOn } from './carry.js';
import * as THREE from 'three';
import { mat, okryj, ruchomy } from '../world/przedmioty.js';
import { Pusta } from '../people/pusta.js';
import { rx, ry, rz, app, add, cross, euler, solve, BONE, J } from '../people/rig.js';
import { FLIPS } from './tricks.js';
import { Fall } from './fall.js';
import { poza } from '../people/upadek.js';
import { Postoj, raise, body as above, ENDS, UNDER } from './postoj.js';
import { flightOf, footwork } from './flight.js';
import { airArms, cruise as rampPose, grindPose, manualPose, noise, GRAB } from './pose.js';
import { cruise, Push, STYLES, styled } from './ruch.js';
import { limitTorso, freeArm } from './joints.js';
import { TUNE } from './skater.js';
import { Wskok } from './wskok.js';
import { CHWYT_TEL } from '../player/telefon-reka.js';

const DECK = 0.115, V = (x, y, z) => new THREE.Vector3(x, y, z), ease = (t) => t * t * (3 - 2 * t), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// Deska: barwa siedzi w `color` materiału (czyta ją people/skaterzy.js), a rodzaj powierzchni w wierzchołkach. JASNO wyrównuje przyciemnienie dołu przedmiotów w przedmioty.js.
const JASNO = 1.25, skora = (rodzaj, color, params = {}) => Object.assign(ruchomy('deska', { color, ...params }), { userData: { rodzaj } });
export function boardModel() {
  const g = new THREE.Group(), grip = skora('guma', '#23262b'), wood = skora('olejne', '#d6452f'), steel = skora('stal', '#a7adb3'), pu = skora('plastik', '#eadfbd'), ply = skora('sklejka', '#d2ad74', { side: THREE.DoubleSide });
  // Blat: zaokrąglony obrys z podniesionym nosem i ogonem.
  const deck = (y, m) => {
    const s = new THREE.PlaneGeometry(0.205, 0.81, 6, 24).rotateX(-Math.PI / 2), p = s.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i), e = Math.max(0, Math.abs(z) - 0.3) / 0.105, k = Math.max(0, Math.abs(z) - 0.215);
      p.setX(i, p.getX(i) * Math.sqrt(Math.max(0.02, 1 - e * e))); p.setY(i, y + k * 0.36 + Math.abs(p.getX(i)) ** 2 * 0.6);
    }
    s.computeVertexNormals(); const o = new THREE.Mesh(s, m); o.castShadow = true; return o;
  };
  const top = deck(0.012, grip), bottom = deck(0, wood); g.add(top, bottom); bottom.material.side = THREE.DoubleSide;
  { // bok blatu: pasek sklejki między wierzchem a spodem
    const a = top.geometry.attributes.position, b = bottom.geometry.attributes.position, rim = [], v = [], ix = []; for (let i = 0; i < 7; i++) rim.push(i); for (let j = 1; j < 25; j++) rim.push(j * 7 + 6); for (let i = 5; i >= 0; i--) rim.push(24 * 7 + i); for (let j = 23; j > 0; j--) rim.push(j * 7);
    rim.forEach((k, i) => { v.push(a.getX(k), a.getY(k), a.getZ(k), b.getX(k), b.getY(k), b.getZ(k)); const q = i * 2, w = ((i + 1) % rim.length) * 2; ix.push(q, q + 1, w, w, q + 1, w + 1); }); const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); s.setIndex(ix); s.computeVertexNormals(); g.add(new THREE.Mesh(s, ply));
  }
  for (const z of [-0.205, 0.205]) { // wózek: podstawa stoi, oś z kółkami skręca przy przechyle blatu
    const truck = new THREE.Group(); truck.position.z = z; truck.name = z < 0 ? 'truckF' : 'truckK'; g.add(truck);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.035, 0.08), steel); base.position.set(0, -0.02, z);
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 8).rotateZ(Math.PI / 2), steel); axle.position.set(0, -0.05, 0); g.add(base); truck.add(axle);
    for (const x of [-0.088, 0.088]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.034, 14).rotateZ(Math.PI / 2), pu); w.position.set(x, -0.052, 0); w.name = 'wheel'; w.castShadow = true; truck.add(w); }
  }
  g.traverse((o) => { if (o.isMesh && !o.geometry.attributes.color) okryj(o.geometry, ...mat(o.material.userData.rodzaj, JASNO)); });
  return g;
}

// Kierunek kolana odchylany w bok i w górę, aż kolano znajdzie się nad ziemią.
const kneeUp = (h, f, pole, side) => {
  const d = [f[0] - h[0], f[1] - h[1], f[2] - h[2]], l = Math.min(0.834, Math.hypot(...d)) || 1, u = d.map((v) => v / Math.hypot(...d)), x = (0.0125 + l * l) / (2 * l), r = Math.sqrt(Math.max(0, 0.1806 - x * x));
  for (let i = 0; i < 60; i++) { const k = pole[0] * u[0] + pole[1] * u[1] + pole[2] * u[2], q = pole.map((v, j) => v - u[j] * k), n = Math.hypot(...q) || 1; if (h[1] + u[1] * x + (q[1] / n) * r > 0.07) break; pole = [pole[0], pole[1] + 0.032, pole[2] + 0.026 * side]; }
  return pole;
};
const HAND = [20, 14, 0.8]; /* dłonie: częstość wygładzenia celu, częstość i tłumienie sprężyny */ const HARD = []; for (const z of [-1, 1]) HARD.push([-0.088, -0.081, 0.205 * z], [0.088, -0.081, 0.205 * z], [0, 0.065, 0.4 * z], [-0.07, 0.062, 0.37 * z], [0.07, 0.062, 0.37 * z]); // punkty blatu i kółek, które mogą dotknąć ziemi
const lerp = (a, b, t) => a + (b - a) * t, mixv = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), blend = (A, B, t) => { if (!(t > 0)) return A; const o = {}; for (const k in A) o[k] = Array.isArray(A[k]) ? mixv(A[k], B[k], t) : lerp(A[k], B[k] ?? 0, t); return o; }, TOP = DECK + 0.018; // wierzch blatu
const HEAD = new THREE.Vector3(), UP = new THREE.Vector3(), AT = new THREE.Vector3(), QA = new THREE.Quaternion(), m4 = (M, R) => M.set(R[0][0], R[1][0], R[2][0], 0, R[0][1], R[1][1], R[2][1], 0, R[0][2], R[1][2], R[2][2], 0, 0, 0, 0, 1);
const QI = new THREE.Quaternion(), HALF = new THREE.Matrix4().makeRotationY(Math.PI), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const dot = (A, B) => B.map((c) => app(A, c)); // iloczyn macierzy zapisanych kolumnami

// Sprężyny: każda liczba pozy goni cel z własną częstością i tłumieniem, dzięki czemu przejścia są miękkie, a ręce lekko się spóźniają.
class Springs {
  constructor() { this.x = {}; this.v = {}; this.g = {}; this.n = 0; }
  go(key, goal, w, z, dt) {
    const x = (this.x[key] ??= [...goal]), v = (this.v[key] ??= goal.map(() => 0)), n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    for (let k = 0; k < n; k++) for (let i = 0; i < goal.length; i++) { v[i] += (w * w * (goal[i] - x[i]) - 2 * z * w * v[i]) * h; x[i] += v[i] * h; }
    return x;
  }
  // Ruch z nagrania bez opóźnienia (inertialization): poza jest dokładnie celem, a skok celu lub wejście z innego stanu zostaje jako różnica, która sama wygasa.
  // Wygaszanie według D. Holdena, github.com/orangeduck/Motion-Matching (spring.h, MIT). half: czas połowicznego zaniku (s).
  follow(key, goal, half, dt) {
    const x = (this.x[key] ??= [...goal]), v = (this.v[key] ??= goal.map(() => 0)); if (dt <= 0) return x;
    const old = this.g[key], m = old && old.n === this.n - 1 ? old : { g: [...goal], v: goal.map(() => 0), j: goal.map(() => true), n: 0 }, y = 1.386 / half, e = Math.exp(-y * dt), most = 90 * dt;
    for (let i = 0; i < goal.length; i++) {
      let o = x[i] - m.g[i], w = v[i] - m.v[i], d = goal[i] - m.g[i], gv = d / dt; const off = d - m.v[i] * dt;
      const cut = !m.j[i] && Math.abs(off) > 0.012 + most * dt; if (cut) { o -= off; gv = m.v[i]; } else { const a = gv - m.v[i]; w -= m.j[i] ? a : a - Math.max(-most, Math.min(most, a)); } m.j[i] = cut; // skok pozy albo nagła zmiana prędkości przechodzi do różnicy; po skoku prędkość celu trzeba zmierzyć od nowa, bo ze starą każda następna klatka też wygląda na skok i ręka odlatuje
      const j = w + o * y; o = e * (o + j * dt); w = e * (w - j * y * dt); x[i] = goal[i] + o; v[i] = gv + w; m.g[i] = goal[i]; m.v[i] = gv;
    }
    m.n = this.n; this.g[key] = m; return x;
  }
}


const unit3 = (v) => { const n = Math.hypot(...v) || 1; return v.map((q) => q / n); };
const STRAIGHT = 0.745, SOFT = 0.032, SAG = 1; // m, m, m/s: miękki wyprost nogi przy wybiciu i tempo, w jakim puszcza
const WSZYSTKIE = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]; // kości, których siatka może dotknąć ziemi
const CROSS = 0.34; // s: przeniesienie nogi nad deską
// Tylna stopa w pierwszej chwili wchodzenia na deskę: gdy gracz wskakuje z wciśniętym W, odepchnięcie rusza, zanim powstanie poza wchodzenia.
const START = { on: 0, fx: -0.29, fy: -TOP, fz: 0.12, fyaw: 0.05, pitch: 0 };
export class Rider {
  constructor(scene) {
    this.root = new THREE.Group(); this.tilt = new THREE.Group(); this.turn = new THREE.Group(); this.board = boardModel();
    this.fig = new Pusta(); /* właściwą postać zakłada wear() */ this.pts = this.fig.touchPoints; this.turn.add(this.fig.mesh); this.tilt.add(this.turn); this.root.add(this.tilt, this.board); this.root.visible = false; scene.add(this.root);
    this.time = 0; this.sp = new Springs(); this.bend = [{}, {}]; this.last = null; this.fall = new Fall(); this.snap = { roll: 0, yaw: 0, y: 0 }; this.back = null; this.sink = 0; this.spin = 0; this.pushing = new Push(); this.step = null; this.idle = new Postoj(); this.show = null; this.lag = [0, 0]; this.onKerb = 0; this.feet = {}; this.face = 0; this.trucks = ['truckF', 'truckK'].map((n) => this.board.getObjectByName(n)); this.wheels = this.trucks.flatMap((q) => q.children.filter((o) => o.name === 'wheel')); this.rel = new THREE.Matrix4(); this.rq = new THREE.Quaternion(); this.tm = new THREE.Matrix4();
  }
  // Postać z miasto.js (`gracz`): fig = { mesh, data, pose(), touchPoints, update?(dt) } na tym samym szkielecie. Skrajne punkty siatki mówią, co przy glebie dotyka ziemi.
  // `bez` = ta sama siatka bez głowy, do widoku z oczu; cała postać rzuca wtedy tylko cień (warstwa 1).
  wear(fig, bez = null) { if (bez) { bez.mesh.castShadow = false; bez.mesh.visible = false; this.turn.add(bez.mesh); this.bez = bez; } const old = this.fig.mesh; fig.data.set(this.fig.data); fig.mesh.visible = old.visible; fig.mesh.layers.mask = old.layers.mask; this.turn.remove(old); this.turn.add(fig.mesh); this.fig = fig; this.pts = fig.touchPoints; }
  update(s, dt) { this.hold = null; { const nie = s.grabbing || this.show || s.state === 'bail'; this.wolna = clamp((this.wolna ?? 1) + (nie ? -dt / 0.12 : dt / 0.3)); } /* na chwyt deski i przy glebie ręka puszcza telefon */ this.move(s, dt); const h = (s.grabbing && s.state === 'air') || this.show?.reach > 0.95 ? this.hold : null, g = (this.fig.grip ??= [0, 0]); g[0] = h?.L ? 1 : 0; g[1] = h?.R || this.wskok?.grip ? 1 : 0; /* palce zaciskają się na desce, a luźniej na telefonie */ if (this.telefon) { const k = s.state === 'bail' || s.state === 'off' ? 0 : this.wolna; this.telefon.przypnij(this.bez?.mesh.visible ? this.bez : this.fig, k); if (this.telefon.widac && k > 0.5) g[1] = CHWYT_TEL; } if (s.state !== 'off') this.fig.update?.(dt); }
  // Oczy postaci w świecie i kierunek klatki piersiowej w poziomie: [x, y, z, kx, kz].
  oczy(out = []) { this.root.updateMatrixWorld(true); const d = this.fig.data, k = BONE.head * 12, t = this.fig.a?.tall ?? 1, v = HEAD.set(...[0, 4, 8].map((r) => (d[k + r] * 0.09 + d[k + r + 1] * 1.64 + d[k + r + 3]) * t)).applyMatrix4(this.fig.mesh.matrixWorld); out[0] = v.x; out[1] = v.y; out[2] = v.z; { const c = BONE.chest * 12, e = this.fig.mesh.matrixWorld.elements, x = e[0] * d[c] + e[4] * d[c + 4] + e[8] * d[c + 8], z = e[2] * d[c] + e[6] * d[c + 4] + e[10] * d[c + 8], l = Math.hypot(x, z) || 1; out[3] = x / l; out[4] = z / l; } return out; }
  // Widok z oczu: siatka bez głowy dostaje kości postaci, a głowa zapada się w szyję.
  zOczu(on) {
    const f = this.fig, b = this.bez, tak = !!on && !!b && f.mesh.visible; f.mesh.layers.set(tak ? 1 : 0); if (!b) return; b.mesh.visible = tak; if (!tak) return;
    const d = b.data, k = BONE.head * 12, c = BONE.chest * 12; d.set(f.data); for (let r = 0; r < 3; r++) { d[k + r * 4] = d[k + r * 4 + 1] = d[k + r * 4 + 2] = 0; d[k + r * 4 + 3] = f.data[c + r * 4 + 1] * (J.neckY - 0.03) + f.data[c + r * 4 + 3]; } b.write(); const g = (b.grip ??= [0, 0]); g[0] = f.grip?.[0] ?? 0; g[1] = f.grip?.[1] ?? 0; b.update?.(0.016);
  }
  move(s, dt) {
    if (s.state === 'bail' || s.state === 'off') this.wskok = null; if (this.wskok) { const e = this.wskok.step(s, dt); if (e.land) s.emit('rzucona'); if (e.on) { s.emit('wskok'); } if (this.wskok.t >= this.wskok.end) this.wskok = null; }
    if (s.state === 'off') { this.park(s.loose, null, dt); return; }
    this.time += dt; const T = this.time, sg = s.switched ? -1 : 1;
    const airborne = s.state === 'air', grind = s.state === 'grind', bail = s.state === 'bail', slideGrind = grind && s.grind.kind === 'slide';
    this.root.position.set(s.x, s.y + (s.y > -0.05 && s.y < 0.3 ? noski(s.x, s.z) * (1 - Math.max(0, s.y) / 0.3) : 0), s.z); this.root.position.y += Math.abs(s.tilt) * 0.27; this.root.rotation.set(s.pitch + s.tilt, s.dir, 0, 'YXZ');
    if (s.drga > 0.02 && s.state === 'roll') { const q = s.drga, r = () => Math.random() * 2 - 1; this.root.position.y += q * 0.004 * (1 + r()); this.root.rotation.x += r() * q * 0.013; this.root.rotation.z += r() * q * 0.016; if (this.sp.v.hip) { this.sp.v.hip[1] += r() * q * 0.5; for (const n of ['hL', 'hR']) if (this.sp.v[n]) this.sp.v[n][1] += r() * q * 0.9; } } // wypustki dla niewidomych: deska drży, a z nią kolana i ręce
    if (this.last && Math.hypot(this.last[0] - s.x, this.last[1] - s.z) > 3) { this.sp = new Springs(); this.back = this.step = this.show = null; this.idle.reset(); } this.last = [s.x, s.z];
    if (bail) { this.show = null; this.idle.reset(); if (!this.down) { this.thud = false; this.press = 0; this.knee = null; this.bent = null; this.fall.start(s); this.face = this.turn.rotation.y; for (const n of ['L', 'R']) if (this.feet[n]) for (const [k, v] of [['f', this.feet[n].p], ['a', this.feet[n].a]]) { this.sp.x[k + n] = [...v]; this.sp.v[k + n] = v.map(() => 0); } const o = this.board; this.off = { p: o.position.toArray(), r: [o.rotation.x, 0, 0], y: o.rotation.y, z: o.rotation.z, t: 0, first: true }; } this.down = true; this.updateFall(s, dt); return; }
    const facing = s.body + (s.switched ? Math.PI : 0), slide = s.slide || 0, wob = s.wob || 0, impact = s.impact || 0, man = s.man, wind = airborne ? 0 : s.wind * sg, lean = airborne ? 0 : s.lean * clamp(s.v / 3), toe = lean * sg;
    if (impact > 0.05 && (this.hit ?? 0) < impact - 0.02 && this.sp.v.hip) this.jolt(impact * (this.onKerb > 0 ? 0.6 : 7)); this.hit = impact; if (grind && this.slideWas !== s.grind && this.sp.v.hip) this.jolt(s.grind.vin ?? 0); this.slideWas = grind ? s.grind : null;
    if (this.sp.v.hip && s.state === 'roll') { if (this.manWas && !man) this.jolt(1.5); if (this.revWas && !s.rev) { this.jolt(1.3); if (this.sp.v.che) this.sp.v.che[0] += this.revWas * 2.6; } } this.manWas = !!man; this.revWas = s.rev ? s.rev.dir : 0; this.float(s, dt); // koniec manuala i revertu: ciężar wraca na cztery kółka, a barki lecą jeszcze za obrotem
    // ciało spada dalej, gdy deska już stoi: na ziemi i na krawędzi
    // Amortyzacja: kolana uginają się przez ok. 0,1 s po dotknięciu ziemi i wolniej się prostują.
    const deep = s.deep || 0, heavy = clamp(((s.land0 || 0) - 0.6) / 0.4), t1 = 0.12 - 0.035 * heavy, lt = s.landT < t1 ? s.landT / t1 : 1 + (s.landT - t1) / (0.12 * (1 + 1.1 * deep)), // im szybciej ciało spada, tym wcześniej kolana są zgięte; z wysoka ugięcie jest głębsze i dłużej puszcza
      absorb = s.state === 'roll' && lt < 6 ? (s.land0 || 0) * (1 + 0.15 * (s.deep || 0)) * lt * Math.exp(1 - lt) : 0;

    // ---------- deska ----------
    const b = this.board; let roll = 0, yaw = 0, drop = 0;
    if (s.flip) { const F = FLIPS[s.flip.type]; if (F.axis === 'roll') { roll = s.flip.ang * F.dir; yaw = -s.flip.ang * F.spin * 0.5 * sg; } else yaw = -s.flip.ang * F.dir * sg; this.flipWas = { type: s.flip.type, ang: s.flip.ang }; }
    else if (this.flipWas) { const F = FLIPS[this.flipWas.type], e = this.flipWas.ang - Math.round(this.flipWas.ang / F.period) * F.period; if (airborne) { this.snap.roll = F.axis === 'roll' ? e * F.dir : 0; this.snap.yaw = F.axis === 'roll' ? -e * F.spin * 0.5 * sg : -e * F.dir * sg; } this.flipWas = null; }
    // Po złapaniu deska w kilka klatek domyka resztę obrotu pod stopami, zamiast przeskoczyć na miejsce.
    if (!s.flip) { const h = Math.exp(-dt * 26), q = this.snap; q.roll *= h; q.yaw *= h; q.y *= h; roll = q.roll; yaw = q.yaw; drop = q.y; }
    // Lot: kąt deski, wysokość bioder i praca stóp idą według faz z nagrań (flight.js).
    const floor = airborne ? s.world.floor(s.x, s.z, s.y, 0.02) : 0, air = airborne ? flightOf(s, TUNE.gravity, floor) : null, pop = air?.pitch ?? 0, lift = air?.lift ?? 0; if (air && s.flip) drop = air.drop;
    const pre = s.charging ? clamp(s.charge / 0.42) : 0, grabbed = s.grabbing ? 1 : 0, low = grind ? (s.grind.rail || slideGrind ? -0.055 : -0.03) : 0; this.sink += (low - this.sink) * Math.min(1, dt * 22);
    if (grabbed) this.gripId = GRAB[s.grabId] ? s.grabId : s.lateF ? 'nose' : s.lateB ? 'tail' : s.body > 0.6 ? 'melon' : 'indy'; this.grip = airborne ? (this.grip ?? 0) + (grabbed - (this.grip ?? 0)) * Math.min(1, dt * (grabbed ? 12 : 15)) : 0; const GR = this.grip > 0.01 ? GRAB[this.gripId] : null, tug = GR ? this.grip * (1 - ease(air.near)) : 0; // grip: jak mocno dłoń trzyma deskę
    // osie osiadają na krawędzi w kilka klatek
    const rough = grind ? (s.grind.rail ? 0.0007 : s.grind.e.kerb ? 0.0022 : 0.0014) * clamp(s.v / 5) : 0, buzz = rough * Math.sin(T * 173), sink = this.sink + buzz; // drgania od tarcia o krawędź
    b.position.set(0, DECK - 0.035 + sink - drop + lift, 0); b.rotation.order = 'YXZ';
    const tight = !!(grind && s.grind.e.wall && s.grind.kind === 'slide'), wall = grind && !tight ? (s.grind.e.wall ?? 0) * s.grind.sgn : 0, bal = !wall ? s.bal : wall > 0 ? Math.min(s.bal, 0) : Math.max(s.bal, 0); // przy ścianie ciało ucieka tylko w wolną stronę
    const br = roll + (airborne ? 0 : s.lean * -0.21 * clamp(s.v / 2)) - (grind ? bal * 0.1 : 0) + rough * 6 * Math.sin(T * 149);
    this.dist = (this.dist ?? 0) + s.v * dt; this.G = grind ? grindPose(T, { id: s.grind.id, bal: bal * sg, balV: wall ? 0 : s.balV * sg, time: s.grind.time, vin: s.grind.vin, v: s.v, left: s.slideLeft(), rail: s.grind.rail, kerb: s.grind.e.kerb, dist: this.dist, wall: wall * sg, tight }) : null; this.M = man ? manualPose(T, man.bal, man.balV, man.nose ? -1 : 1, man.t, s.v) : null;
    const swell = clamp(((s.pitch - (this.pitchWas ?? s.pitch)) / Math.max(dt, 1e-3)) * s.v, -16, 22); this.pitchWas = s.pitch; this.load = (this.load ?? 0) + ((s.state === 'roll' && !(this.onKerb > 0) ? swell : 0) - (this.load ?? 0)) * Math.min(1, dt * 14); // łuk rampy: siła odśrodkowa wciska w deskę, załamanie nachylenia odciąża
    const ledge = slideGrind && !s.grind.rail && !s.grind.across ? 0.13 * s.grind.over * Math.min(1, s.grind.time * 10) : 0; // na murku kółka od strony przeszkody stoją na jej wierzchu, więc deska się przechyla
    const live0 = grind ? Math.min(1, s.grind.time * 4) : man ? Math.min(1, man.t * 4) : 0, GB = this.G ?? this.M; b.rotation.set(pop * sg + ledge + (GB ? GB.rock * live0 * sg : 0), facing + yaw + (GB?.swing ? GB.swing * live0 * sg : 0), br + (GB ? GB.tip * live0 * sg : 0)); // w ślizgu deska kołysze się na krawędzi, a kostki idą za nią
    this.show = this.idle.update(s.state === 'roll' && Math.abs(s.v) < 0.05 && !s.charging && !man && !s.rev && Math.abs(s.lean) < 0.05 && Math.abs(s.pitch) < 0.05, dt, airborne || grind);
    if (this.show?.lift > 0) { const R = raise(this.show.lift, b.position.y), c = Math.cos(facing), d = Math.sin(facing); b.position.set(c * R.at[0] + d * R.at[2], R.at[1], -d * R.at[0] + c * R.at[2]); b.rotation.x += R.tip; b.rotation.z += R.roll; } // postoj.js: deska podniesiona nad głowę
    { // zjazd z końca krawędzi w 50-50: przednia oś schodzi pierwsza, więc nos idzie w górę, a deska stoi jeszcze na tylnej osi; w powietrzu wraca do poziomu
      const go = grind && s.grind.id === '5050' && !s.grind.e.kerb && !s.charging ? 0.3 * ease(clamp((0.2 - s.slideLeft()) / 0.18)) : 0; this.lip = (this.lip ?? 0) + (go - (this.lip ?? 0)) * Math.min(1, dt * (go ? 20 : 8)); if (!grind && !(airborne && s.left)) this.lip *= Math.exp(-dt * 20);
      const q = this.lip * (air ? 1 - ease(air.near) : 1); if (q > 1e-3) { b.rotation.x += q * sg; b.position.y += 0.19 * Math.sin(q); }
    }
    if (GR) { b.rotation.x += GR.deck[0] * tug * sg; b.rotation.y += GR.deck[1] * tug * sg; b.rotation.z += GR.deck[2] * tug; }
    if (this.down) { this.down = false; delete this.sp.x.hed; delete this.sp.v.hed; for (const n of ['L', 'R']) { const f = this.sp.x[`f${n}`]; if (f) { this.sp.x[`g${n}`] = [...f, 0, 0]; this.sp.v[`g${n}`] = [0, 0, 0, 0, 0]; this.sp.x[`n${n}`] = [0]; this.sp.v[`n${n}`] = [0]; } } const q = this.loose; this.back = q && { x: q.x, y: q.y, z: q.z, yaw: q.yaw - facing - Math.round((q.yaw - facing) / Math.PI) * Math.PI, roll: q.roll - Math.round(q.roll / (2 * Math.PI)) * 2 * Math.PI, turn: q.turn - facing, t: 0 }; }
    let turnOff = 0; if (this.back) { const q = this.back, k = Math.exp(-q.t * 13); if (!this.wskok || this.wskok.t > this.wskok.TF - 0.3) q.t += dt; /* leżącą deskę ustawia dopiero nadchodząca stopa */ b.position.x += q.x * k; b.position.y += q.y * k + 0.12 * Math.sin(Math.min(1, q.t / 0.2) * Math.PI) * Math.min(1, Math.abs(q.roll)); b.position.z += q.z * k; b.rotation.y += q.yaw * k; b.rotation.z += q.roll * k; turnOff = Math.atan2(Math.sin(q.turn), Math.cos(q.turn)) * k; if (k < 0.01) this.back = null; }
    if (airborne) { // kółka i końce blatu nigdy pod ziemią: brakujące centymetry podnoszą całą deskę
      this.root.updateMatrix(); b.updateMatrix(); const M = this.rel.multiplyMatrices(this.root.matrix, b.matrix).elements; let low = 0; for (const [x, y, z] of HARD) low = Math.min(low, M[1] * x + M[5] * y + M[9] * z + M[13] - (s.ramped ? s.world.floor(M[0] * x + M[4] * y + M[8] * z + M[12], M[2] * x + M[6] * y + M[10] * z + M[14], s.y, 0.02) : floor)); // nad rampą każdy punkt ma własne podłoże: deska wisi wzdłuż łuku, poniżej krawędzi b.position.y -= low;
    }
    // Kółka: na ziemi toczą się z prędkością jazdy, w locie i na krawędzi tylko zwalniają. Wózki skręcają zgodnie z przechyłem.
    this.wheel(airborne || grind ? null : s.v, dt); const steer = airborne ? 0 : s.lean * 0.2 * clamp(s.v / 2); this.trucks[0].rotation.y = -steer; this.trucks[1].rotation.y = steer;

    // ---------- poza w układzie jeźdźca regular: +x klatka piersiowa, −z nos deski ----------
    const mode = STYLES[this.style] ?? STYLES.uliczny; this.pushing.drive = mode.drive * (this.power ?? 1); const push = this.pushing.step(s, dt, s.state === 'roll' && !s.charging && !s.rev && !man && !this.show && Math.abs(slide) < 0.05), breathe = Math.sin(T * 1.7) * 0.006;
    const falling = airborne && s.vy < -0.4 ? clamp((-s.vy - 0.4) / 2) : 0;
    const C = blend(cruise(T, s.v, toe, this.dist), rampPose(T, s.v, toe, this.dist), clamp(this.tran ?? 0)), G = this.G, A = G ?? C, live = s.charging ? 1 - pre : 1;
    // Rampa: przysiad tuż przed łukiem (pump), wyprost razem z nim, a po zjeździe miękkie nogi zamiast głębokiego skłonu (tran wygasa po rampie).
    const roll0 = s.state === 'roll', dive = roll0 && s.v > 1.5 && Math.abs(s.pitch) < 0.3 ? this.ahead(s) : 0; this.pump = (this.pump ?? 0) + (dive - (this.pump ?? 0)) * Math.min(1, dt * (dive ? 9 : 6));
    const onRamp = clamp(Math.abs(s.pitch) / 0.5), climb = roll0 ? ease(clamp(s.pitch / 0.8)) : 0; this.tran = Math.max(onRamp, (this.tran ?? 0) - dt * 1.6);
    let c = s.charging ? lerp(C.c, 0.96, ease(pre)) : airborne ? (0.905 - air.legs) / 0.44 : grind ? G.c : man ? this.M.c : s.rev ? lerp(0.3, 0.85, ease(clamp(s.rev.t / 0.34))) : Math.abs(slide) > 0.05 ? 0.27 + 0.42 * Math.abs(slide) : C.c;
    if (!airborne && !grind) { c += this.load > 0 ? Math.min(0.34, this.load * 0.022) : this.load * 0.012; if (s.pitch > 0.35 && s.v < 3.2) c -= 0.16 * clamp((3.2 - s.v) / 2) * clamp((s.pitch - 0.35) * 3); } // rampa: na łuku nisko, pod krawędzią wyprost
    if (roll0 && !s.charging) c += 0.44 * this.pump - 0.16 * climb * clamp(1 - this.load / 12);
    c = Math.max(c, absorb > 0.02 ? Math.min(1.08 + 0.2 * deep, 0.3 + absorb * (1.45 - 0.62 * absorb) + 0.12 * heavy * absorb + 0.1 * deep * absorb) * (1 - 0.28 * this.tran) : 0, wob * 0.45); if (grabbed) c = 0.95;
    const upr = airborne && !s.ramped && !grabbed ? 0.62 : 1 - 0.3 * clamp(absorb * 4) * (1 - (s.deep || 0)); // w locie i po zwykłym lądowaniu pracują nogi, a tułów zostaje bliżej pionu; dopiero lądowanie z wysoka składa go głęboko
    let hip = [-0.045 - c * 0.15 * lerp(0.6, 1, upr) + (G ? G.hipX : airborne || man ? 0 : C.hipX * live), TOP + 0.905 - c * 0.44 + breathe, airborne ? 0.02 : lerp(0.03, A.hipZ, live)], pelvis = [0.18, 0.05 + c * 0.42 * upr, 0], spine = [0.18, 0.05 + c * 0.24 * upr, 0], chest = [0.2, 0.05 + c * 0.16 * upr, 0], look = airborne ? [1.32, 0.12, 0] : [...A.look];
    if (!airborne) for (const [to, k] of [[pelvis, 'pelvis'], [spine, 'spine'], [chest, 'chest']]) { to[0] = lerp(to[0], A[k][0], live); to[1] += A[k][1]; to[2] += A[k][2] * live; }
    let F = { x: -0.055, y: 0, z: lerp(G?.fz ?? -0.2 + (airborne ? 0 : C.slipF), -0.09, pre), roll: G ? G.rollF : airborne ? 0 : C.rollF, yaw: airborne ? 0.42 : A.yawF, on: 1, up: G?.upF ?? 0 }, K = { x: -0.055, y: 0, z: lerp(G?.kz ?? 0.235 + (airborne ? 0 : C.slipK), 0.315, pre), roll: G ? G.rollK : airborne ? 0 : C.rollK, yaw: airborne ? 0.04 : A.yawK, on: 1, up: G?.upK ?? 0 };
    let hF = [A.hF[0], hip[1] + A.hF[1], A.hF[2]], hB = [A.hB[0], hip[1] + A.hB[1], A.hB[2]];
    // Skręt: palce (toe) – kolana i biodra nad krawędź, pięty – siad do tyłu; barki prowadzą skręt, zewnętrzna ręka idzie w górę.
    if (absorb > 0.02) { const fold = 0.45 + 0.55 * (s.deep || 0); pelvis[1] += absorb * 0.42 * fold; spine[1] += absorb * 0.24 * fold; hF[1] -= absorb * lerp(0.08, 0.34, s.deep || 0); hB[1] += absorb * lerp(0.16, -0.1, s.deep || 0); hF[0] += absorb * 0.14; hF[2] -= absorb * 0.1; hB[2] += absorb * 0.2; chest[2] -= absorb * 0.16; look[1] += absorb * 0.3; hip[2] += absorb * 0.04; } // tułów składa się do przodu, ręce opadają z opóźnieniem
    hip[0] += toe > 0 ? toe * 0.05 : toe * 0.11; pelvis[1] += toe > 0 ? -toe * 0.12 : -toe * 0.22; chest[0] -= toe * 0.34; pelvis[0] -= toe * 0.14; hF[1] += Math.abs(toe) * 0.07; hB[1] += Math.abs(toe) * 0.12; hF[0] += toe * 0.12; hB[0] -= toe * 0.14; look[0] -= toe * 0.25;
    const swing = clamp((toe - (this.toeWas ?? toe)) / Math.max(dt, 1e-3) / 5, -1, 1); this.toeWas = toe; this.sway = (this.sway ?? 0) + (swing - (this.sway ?? 0)) * Math.min(1, dt * 10); if (roll0 && !s.charging) { const q = this.sway; hip[1] += 0.045 * Math.abs(q); chest[0] -= 0.3 * q; look[0] -= 0.24 * q; hF[0] += 0.1 * q; hB[0] -= 0.12 * q; hB[1] += 0.06 * Math.abs(q); } // początek skrętu: głowa i barki przed deską, ciało na chwilę odciąża kółka
    // Ładowanie: skręt barków przed obrotem, ręce w dół i do tyłu.
    if (s.charging) { chest[0] -= wind * 0.85; spine[0] -= wind * 0.35; pelvis[0] -= wind * 0.2; hF = [lerp(hF[0], 0.20, pre), lerp(hF[1], hip[1] - 0.06, pre), lerp(hF[2], -0.32, pre)]; hB = [lerp(hB[0], -0.12, pre), lerp(hB[1], hip[1] - 0.02, pre), lerp(hB[2], 0.42, pre)]; chest[2] += 0.1 * pre; hF[0] -= wind * 0.3; hB[0] += wind * 0.3; hF[2] += wind * 0.12; hB[2] += wind * 0.12; }
    if (airborne) {
      // Ręce i barki pracują według trika (pose.js). Wzrok: deska, potem miejsce lądowania.
      if (s.flip) this.trick = s.flip.type; const sp = clamp(s.spin * sg / 5, -1, 1), a = airArms(this.trick, s.popped ? air.f : clamp(0.35 + air.f * 0.65), s.popped ? Math.max(0.35, air.high) : 0.55, sp, s.nollie, T), see = s.popped ? 1 - ease(clamp((air.f - 0.5) / 0.3)) : 0, tuck = Math.sin(clamp((air.f - 0.08) / 0.84) * Math.PI) * air.high;
      hF = [a.hF[0], hip[1] + a.hF[1], a.hF[2]]; hB = [a.hB[0], hip[1] + a.hB[1], a.hB[2]]; chest[0] += a.yaw; chest[2] += a.roll; spine[2] += a.roll * 0.6; pelvis[1] += a.lean * 0.5 + tuck * 0.04; spine[1] += a.lean * 0.6 + tuck * 0.08; pelvis[0] += a.yaw * 0.25;
      look[0] += a.look - 0.34 * see; look[1] = 0.38 + 0.36 * see; hip[2] = 0.03 - clamp(pop, -0.6, 0.6) * 0.09;
      const drag = clamp((air.f - 0.02) / 0.15), nl = s.nollie; if (s.popped && !s.ramped) { // przednia stopa ciągnie blat bokiem buta do nosa, tylna na chwilę odrywa się od ogona; w nollie role są odwrócone
        const slide = ease(drag), off = 0.05 * Math.sin(clamp((air.f - 0.03) / 0.22) * Math.PI) * air.high, roll = 0.6 * Math.sin(drag * Math.PI); if (nl) { F.z = -0.315; K.z = lerp(0.12, 0.27, slide); K.roll = roll; F.up = off; } else { F.z = lerp(-0.09, -0.26, slide); K.z = lerp(0.315, 0.27, clamp(air.f / 0.35)); F.roll = roll; K.up = off; }
      }
      if (s.flip) { const w = footwork(s.flip.type, air.a); Object.assign(F, w.F); Object.assign(K, w.K); }
      if (s.ramped) { // nad rampą tylna ręka zatacza łuk: w górę przy wyjściu, w bok na szczycie, w dół i za plecy przed powrotem; przednia odpowiada mniejszym ruchem
        const u = air.f, top = Math.sin(clamp(u) * Math.PI), back = ease(clamp((u - 0.3) / 0.6)); hip[0] += 0.05;
        hB[0] -= 0.16 * back; hB[1] += -0.3 * ease(clamp(u / 0.35)) - 0.2 * back + 0.05 * noise(T * 2.2, 6); hB[2] += 0.16 * top + 0.03 * noise(T * 1.9, 2); hF[1] += 0.22 * top + 0.04 * noise(T * 2, 4); hF[2] -= 0.08 * top; pelvis[1] -= 0.14 * back; spine[1] -= 0.12 * back; chest[1] -= 0.08 * back;
      }
      if (s.left && !s.popped) { const d = s.exitSlide ? clamp((s.exitGoal - s.body) * sg, -1.4, 1.4) : 0, w = 1 - ease(clamp((air.f - 0.35) / 0.5)); chest[0] += d * 0.42 * w; spine[0] += d * 0.16 * w; look[0] += d * 0.4 * w; hF[1] += 0.12 * w; hB[1] += 0.16 * w; } // zeskok: barki i wzrok obracają się przed deską, ręce w górze
    }
    if (!airborne) this.trick = null;
    { const q = this.lag, u = clamp(-q[1] * 0.16, -0.1, 0.16), dip = clamp(q[0] * -4); hF[1] += u; hB[1] += u * 1.2; pelvis[1] += 0.3 * dip; spine[1] += 0.18 * dip; } // krawężnik: nogi prostują się za opadającą deską, a potem uginają pod ciężarem
    if (man) { const M = this.M; hip[0] += M.hipX; hip[2] = M.hipZ; pelvis = [...M.pelvis]; spine = [...M.spine]; chest = [...M.chest]; look = [...M.look]; hF = [M.hF[0], hip[1] + M.hF[1], M.hF[2]]; hB = [M.hB[0], hip[1] + M.hB[1], M.hB[2]]; F.z = M.fz; K.z = M.kz; F.yaw = M.yawF; K.yaw = M.yawK; }
    if (Math.abs(slide) > 0.02 || slideGrind) { // ciało odchyla się przeciw kierunkowi jazdy, barki patrzą na wprost
      const a = s.body * sg, tr = [Math.sin(a), -Math.cos(a)], k = slideGrind ? 0.05 : 0.15 * Math.abs(slide); hip[0] -= tr[0] * k; hip[2] -= tr[1] * k; chest[0] -= clamp(a, -1.2, 1.2) * 0.45; look[0] = clamp(Math.PI / 2 - a, -1.3, slideGrind ? 2.45 : 1.9);
      if (slideGrind) { // plecami do jazdy: tułów skręca się w pasie i wzrok idzie przez przednie ramię; klatką do jazdy: siad za deską, tułów prosto
        const m = Math.min(1, s.grind.time * 6), back = clamp(-a / 1.5) * m, front = clamp(a / 1.5) * m; hip[0] += 0.07 * back; spine[0] += 0.34 * back; chest[0] += 0.14 * back; pelvis[1] -= 0.2 * back + 0.2 * front; spine[1] -= 0.14 * back + 0.16 * front; look[1] -= 0.12 * front; hF[0] += 0.12 * front; hF[0] = lerp(hF[0], hF[0] * 0.5 - 0.56, back); hF[1] += 0.04 * back; hF[2] = lerp(hF[2], -0.24, back); hB[0] = lerp(hB[0], 0.5 + hB[0] * 0.5, back); hB[2] = lerp(hB[2], 0.12, back);
      }
      if (!slideGrind) { const m = Math.abs(slide); hF = [lerp(hF[0], 0.34, m), hip[1] + 0.3, lerp(hF[2], -0.5, m)]; hB = [lerp(hB[0], -0.05, m), hip[1] + lerp(0.1, 0.34, m), lerp(hB[2], 0.55, m)]; }
    }
    if (s.rev) { const q = Math.sin(clamp(s.rev.t / 0.34) * Math.PI), d = s.rev.dir * sg; chest[0] += d * 0.45 * q; look[0] += d * 0.4 * q; const in0 = ease(clamp(s.rev.t / 0.32)); hF = mixv(hF, [0.26, hip[1] + 0.24, -0.5], in0); hB = mixv(hB, [0.0, hip[1] + 0.3, 0.52], in0); F.z = lerp(F.z, -0.26, q); } // barki prowadzą, ciężar na przodzie
    if (wob > 0.02) { const w = wob * wob, q = Math.sin(T * 17); hF[1] += 0.3 * w * (0.6 + q); hB[1] += 0.3 * w * (0.6 - q); hF[0] += 0.15 * w * Math.cos(T * 15); hB[0] += 0.15 * w * Math.sin(T * 14); hip[0] += 0.05 * w * q; chest[2] += 0.12 * w * Math.sin(T * 13); }
    const show = this.show; if (show) this.step = null; else if (this.idle.from) { this.step = { t: this.idle.from }; this.idle.from = null; } this.idle.full = s.mongo; // z pozy z deską nad głową: krok trwa dalej
    if ((!push && !this.step && !show) || push?.lead >= 1 && !(this.from?.u < 1)) this.from = null; if (this.step && push && !this.from && !s.mongo) this.from = { ...(this.stepK ?? START), u: 0 }; // odepchnięcie w trakcie wchodzenia: tylna stopa idzie łukiem nad deską prosto z ziemi
    if (this.step && (this.step.t > 0.72 || push || airborne || grind || s.charging || s.v > 2)) this.step = null;
    if (this.step || show) { // wejście na deskę: postać staje przed nią od strony pięt, wchodzi przednią stopą, przenosi ciężar i dostawia tylną
      const a = show ? show.step : (this.step.t += dt), hop = (u) => Math.sin(Math.PI * clamp(u)), w = 1 - ease(clamp((a - 0.14) / (show?.go ? 0.34 : 0.46))), side = -0.27;
      Object.assign(F, { on: ease(clamp((a - 0.12) / 0.2)), fx: side, fy: -TOP + 0.17 * hop((a - 0.02) / 0.36), fz: -0.13, fyaw: 0.2, pitch: 0.25 * hop(a / 0.2) }); Object.assign(K, { on: ease(clamp((a - 0.44) / 0.2)), fx: side - 0.02, fy: -TOP + 0.16 * hop((a - 0.36) / 0.3), fz: 0.12, fyaw: 0.05, pitch: 0.45 * hop((a - 0.26) / 0.3) }); this.stepK = { ...K }; if (show?.go && a > 0.1) this.from ??= { ...K, u: 0 }; if (this.from && !push) Object.assign(K, this.cross(dt, [0.17, -TOP + 0.02, 0.06, 0.9, 0], 0));
      hip = mixv(hip, [side + 0.05, 0.885, -0.02], w); hip[1] += 0.02 * hop((a - 0.2) / 0.4); pelvis[1] += 0.16 * hop(a / 0.5); look[1] += 0.45 * (1 - ease(clamp(show?.go ? (a - 0.06) / 0.27 : (a - 0.3) / 0.35))); look[0] *= 1 - 0.7 * w; hF = mixv(hF, [side + 0.12, hip[1] + 0.02, -0.34], w); hB = mixv(hB, [side + 0.1, hip[1] + 0.02, 0.34], w); // patrzy pod nogi, potem przed siebie
    }
    if (show?.k > 0) { const B = above(show, T), k = show.k; hip = mixv(hip, B.hip, k); pelvis = mixv(pelvis, B.pelvis, k); spine = mixv(spine, B.spine, k); chest = mixv(chest, B.chest, k); look = mixv(look, B.look, k); }
    if (push) { // odepchnięcie: poza z nagrania (ruch.js), a tylna stopa idzie po ziemi z prędkością jazdy
      const { body: q, W: w, foot, deck } = push, stay = s.mongo ? K : F, move = s.mongo ? F : K, z0 = s.mongo ? 0.06 : -0.16, amp = lerp(1.1, 0.92, clamp(s.v / 8)), y = TOP + 0.085 + 0.72 + (q[1] - 0.72) * amp;
      stay.yaw = lerp(stay.yaw, push.yaw, w); stay.z = lerp(stay.z, z0, w); stay.x = lerp(stay.x, -0.03, w); stay.roll = lerp(stay.roll ?? 0, 0.06 * (q[2] - 0.15) / 0.15, w);
      const at = [0.17 + foot[0] - 0.18, -TOP + foot[1], z0 + foot[2]], way = this.from ? this.cross(dt, mixv([0.17, -TOP + 0.02, 0.06, 0.9, 0], [...at, foot[3], foot[4]], clamp(push.lead) ** 2), deck) : { on: deck, fx: at[0], fy: at[1], fz: at[2], fyaw: foot[3], pitch: foot[4] }, on = way.on;
      Object.assign(move, way, { down: push.down });
      const Hp = [q[0] * 0.6, y + 0.02 - 0.012 * push.load, z0 + q[2]]; { const ax = at[0], ay = at[1] + TOP + 0.085, d = Math.hypot(ax - Hp[0], at[2] - Hp[2]), m = (1 - on) * Math.max(0, Hp[1] - ay - Math.sqrt(Math.max(0.05, 0.84 ** 2 - d * d))); this.reach = Math.max(m, (this.reach ?? 0) - dt * 0.35); Hp[1] -= Math.min(0.15, this.reach); } // noga sięga ziemi: brakujące centymetry daje niższe biodro, a nie rozciągnięta noga
      hip = mixv(hip, Hp, w); pelvis = mixv(pelvis, [q[3], q[4] * amp, q[5]], w); spine = mixv(spine, [q[6], q[7], q[8]], w); chest = mixv(chest, [q[9], q[10], q[11]], w); look = mixv(look, [lerp(q[12], 1.45, 0.12), 0.06 + q[13] * 0.9, q[14] * 0.9], w);
      hF = mixv(hF, [q[15], hip[1] + q[16], z0 + q[17]], w); hB = mixv(hB, [q[18], hip[1] + q[19], z0 + q[20]], w);
    }
    if (roll0 && !s.charging && !s.rev && !man && !this.step && !show) { const w = push?.W ?? 0, S = mode, m = 1 + ((push?.m ?? 1) - 1) * S.vary; this.power = (this.power ?? 1) + (m - (this.power ?? 1)) * Math.min(1, dt * 8); if (push) { const e = push.ext, g = w * this.pushing.drive; pelvis[1] += e[1] * 0.5 * g; spine[1] += e[1] * 0.3 * g; chest[1] += e[1] * 0.2 * g; look[1] += e[1] * 0.3 * g; hip[1] -= e[2] * g; for (const h of [hF, hB]) { h[1] -= (e[2] + e[1] * 0.14) * g + e[5] * w; h[2] -= (e[3] - e[5] * 0.4) * g; } } styled({ hip, pelvis, spine, chest, hF, hB }, S, T, this.power, Math.max(w, 0.6) * (1 - clamp((this.tran ?? 0) * 3)) * clamp(1 - Math.abs(slide) * 4)); } // styl jazdy
    { // hamowanie: tylna stopa schodzi obok deski i szura podeszwą, ciężar zostaje na ugiętej przedniej nodze, tułów lekko w tył
      const go = s.braking && roll0 && s.v > 0.5 && !push && !this.step && !show && !man && !s.rev && s.landT > 0.35 && Math.abs(s.lean) < 0.3 && Math.abs(s.pitch) < 0.08 && !(this.onKerb > 0); this.brk = roll0 && !s.charging && !push ? clamp((this.brk ?? 0) + (go ? dt / 0.34 : -dt / 0.3)) : 0;
      if (this.brk > 0) { const u = this.brk, w = ease(u), hard = clamp(s.v / 5), n = 0.012 * noise(T * 5, 2) * hard;
        Object.assign(K, { on: 1 - ease(clamp((u - 0.1) / 0.65)), fx: 0.19, fy: -TOP + 0.09 * Math.sin(Math.PI * clamp((u - 0.05) / 0.95)), fz: 0.07 + n, fyaw: 0.75, pitch: -0.05 }); F.z = lerp(F.z, -0.15, w); F.yaw = lerp(F.yaw, 0.55, w);
        hip = mixv(hip, [0.0, TOP + 0.71 + n * 0.5, -0.09], w); pelvis = mixv(pelvis, [0.55, 0.02 - 0.05 * hard, 0.05], w); spine = mixv(spine, [0.2, 0.1, 0.05 * hard], w); chest = mixv(chest, [0.16, 0.12, 0.05 * hard], w); look = mixv(look, [1.42, 0.14, 0], w); hF = mixv(hF, [0.3, hip[1] + 0.1, -0.36], w); hB = mixv(hB, [0.02, hip[1] + 0.1 + n, 0.36], w); }
    }
    this.out = clamp((this.out ?? 0) + (push || this.from || this.brk > 0.1 ? dt : -dt) / 0.18); this.plant = push?.down ?? false; // kolano nogi odpychającej skręca na zewnątrz płynnie, nie w jednej klatce
 this.board1 = [F.on, K.on]; this.yawF = (s.mongo && push ? K : F).yaw; // do testów
    if (grabbed && GR) { // kolana pod klatkę, ciało składa się do trzymanej krawędzi; dokładne miejsce dłoni niżej, przy ramionach
      const u = ease(clamp(s.grabT / 0.16)), h0 = [hF, hB]; hip = mixv(hip, [GR.hip[0], TOP + GR.hip[1] + 0.012 * noise(T * 2, 3), GR.hip[2]], u); pelvis = mixv(pelvis, GR.pelvis, u); spine = mixv(spine, GR.spine, u); chest = mixv(chest, GR.chest, u); look = mixv(look, GR.look, u); hF = [GR.free[0], hip[1] + GR.free[1] + 0.05 * noise(T * 2.3, 1), GR.free[2]]; hB = mixv(h0[1], hF, u); hF = mixv(h0[0], hF, u); { const o = 0.3 * Math.sin(Math.PI * u); hF[2] -= o; hB[2] += o; } // wolna ręka idzie bokiem, obok ciała
    }
    // Tułów zostaje bliżej pionu, gdy deska się pochyla (manual, rampa).
    const lay = s.pitch, stand = lay * (lay < 0 ? 0.8 : 0.66) * (1 - 0.6 * this.grip), lx = stand * Math.sin(facing), lz = -stand * Math.cos(facing) * sg; // lx, lz: dokąd wraca ciało (ku palcom, ku ogonowi); zależy od obrotu ciała względem rampy
    const over = -(this.root.rotation.x - lay) * 0.85 + lz, up = (p) => { const y = p[1] - TOP; return [p[0] + y * Math.sin(lx), TOP + y * Math.cos(over) * Math.cos(lx), p[2] + y * Math.sin(over)]; };
    this.tilt.rotation.order = 'YXZ'; this.tilt.rotation.set(0, 0, -(airborne ? 0 : s.lean * clamp(s.v / 5) * 0.32) - (grind ? bal * 0.36 + this.G.sway * sg : 0)); this.tilt.position.set(0, 0, 0);
    this.turn.rotation.y = facing + turnOff;

    if (roll0) this.high = (this.tran ?? 0) > 0.3; if (grabbed || Math.abs(s.spin || 0) > 0.5) this.high = false; if (airborne && this.high && !grabbed) { const w = ease(clamp(air.f / 0.35)) * (1 - ease(clamp((air.f - 0.6) / 0.4))); hF[2] -= 0.14 * w; hF[1] += 0.08 * w; hB[2] += 0.2 * w; hB[1] += 0.14 * w; } // lot z rampy: ręce rozkładają się dla równowagi i wracają przed lądowaniem
    hip = up(hip); hF = up(hF); hB = up(hB); hF[1] += 0.16 * climb - 0.1 * this.pump; hB[1] += 0.24 * climb - 0.08 * this.pump; pelvis[1] += lx * 0.7; pelvis[2] += lz * 0.7; { const c = Math.cos(look[0]), q = Math.sin(look[0]); look[1] += 0.9 * (lx * c - lz * q); look[2] += 0.8 * (lz * c + lx * q); } if (roll0 && !s.charging) { const up = 1 - 0.35 * this.tran; pelvis[1] *= up; spine[1] *= up; } // na rampie tułów i głowa też wracają ku pionowi, nie tylko biodra

    // Zwykła jazda i skręt: dłonie zostają między biodrem a dolnym żebrem. Nagranie i zakręt potrafią unieść rękę do barku, a to wygląda jak machanie.
    this.calm = (this.calm ?? 0) + ((roll0 && !show && !s.charging && !s.rev && !man && wob < 0.05 && s.landT > 0.4 ? 1 : 0) - (this.calm ?? 0)) * Math.min(1, dt * 7); if (s.state === 'bail') this.calm = 0; if (this.calm > 0.01) { const w = this.calm * (1 - clamp((this.tran ?? 0) * 3)); for (const h of [hF, hB]) { const top = hip[1] + 0.13 + 0.05 * Math.min(1, Math.abs(slide) * 2), y = top - 0.05 * Math.log(1 + Math.exp(clamp((top - h[1]) / 0.05, -20, 20))), over = h[1] - y; h[1] = lerp(h[1], y, w); h[2] -= Math.sign(h[2] - hip[2]) * Math.min(0.12, over * 0.4) * w; } }

    // Lustro dla ustawienia switch, potem sprężyny już w układzie postaci.
    const m3 = (p) => [p[0], p[1], p[2] * sg], e3 = (e) => [e[0] * sg, e[1], e[2] * sg], S = this.sp, fast = grabbed ? 28 : absorb > 0.02 && s.landT < 0.25 ? 19 + 13 * heavy : 0;
    S.n++; const left = sg > 0 ? 'F' : 'K', flow = roll0 && !s.charging && !s.rev && !man && !grabbed && !this.step && !show && Math.abs(slide) < 0.05 && wob < 0.02 && (this.tran ?? 0) < 0.05 && (!!push || s.landT > 0.7), soft = { hip: 0.07, pel: 0.09, spi: 0.1, che: 0.1, hea: 0.13, gL: 0.05, gR: 0.05 }, q = (k, v, w, z) => (flow && soft[k] ? S.follow(k, v, soft[k], dt) : S.go(k, v, w, z, dt)), tw = airborne ? 28 : 19, P = { hip: q('hip', m3(hip), Math.max(tw, fast), 0.72), pelvis: q('pel', e3(pelvis), 17, 0.85), spine: q('spi', e3(spine), 15, 0.8), chest: q('che', e3(chest), 14, 0.72), headAbs: q('hea', e3(look), 13, 0.95) };
    // Stopy: miejsce na blacie jest liczone w układzie deski i jedzie z nią sztywno, więc stopa nie ślizga się ani nie przenika; w powietrzu ma własny tor.
    b.updateMatrix(); this.tilt.updateMatrix(); this.turn.updateMatrix(); const rel = this.rel.multiplyMatrices(this.tilt.matrix, this.turn.matrix).invert().multiply(b.matrix); if (Math.round(yaw / Math.PI) % 2) rel.multiply(HALF); // blat jest symetryczny, więc po obrocie o 180° nos i ogon zamieniają się rolami
    const RQ = this.rq.setFromRotationMatrix(rel);
    const rigid = (k, x) => { const o = S.x[k] ?? x; S.v[k] = x.map((v, i) => (dt > 0 ? (v - o[i]) / dt : 0)); S.g[k] = { g: [...x], v: [...S.v[k]], j: x.map(() => false), n: S.n }; return (S.x[k] = [...x]); }; // stopa na ziemi: dokładnie tam, gdzie każe droga, bez opóźnienia sprężyny
    const hands = { F: m3(hF), K: m3(hB) }, legs = (n, k) => {
      const f = k === 'F' ? F : K, s1 = n === 'L' ? -1 : 1, L = q(`l${n}`, [f.x, f.up ?? 0, f.z * sg, f.yaw * sg, f.roll ?? 0], airborne ? 60 : 42, 1), far = this.feet[n] && !push && f.on === 1 ? clamp((Math.hypot(...this.feet[n].p.map((v, i) => v - (i === 1 ? TOP + 0.085 : [f.x, 0, f.z * sg][i]))) - 0.12) / 0.2) : 0, on = q(`n${n}`, [f.on], lerp(70, 26, S.x[`n${n}`]?.[0] < 0.97 ? far : 0), 1)[0] /* przerwane odepchnięcie: noga wraca na deskę ok. 0,15 s, a nie w jednej klatce */, w = clamp(on), G = (f.down ? rigid : push && f.fx !== undefined ? (k, v) => S.follow(k, v, 0.025, dt) : q)(`g${n}`, [f.fx ?? f.x, TOP + (f.fy ?? 0.02) + 0.085, (f.fz ?? f.z) * sg, (f.fyaw ?? f.yaw) * sg, f.pitch ?? 0], push ? 75 : lerp(60, 24, far), 1), bow = Math.max(0, Math.abs(L[2]) - 0.215), e = rel.elements;
      const X = L[0], Y = 0.097 + bow * 0.36 + L[1], Z = L[2], on3 = [e[0] * X + e[4] * Y + e[8] * Z + e[12], e[1] * X + e[5] * Y + e[9] * Z + e[13], e[2] * X + e[6] * Y + e[10] * Z + e[14]], p = on3.map((v, i) => lerp(G[i], v, w));
      const Q = QI.clone().slerp(RQ, w), m = this.tm.makeRotationFromQuaternion(Q).elements, Rb = [[m[0], m[1], m[2]], [m[4], m[5], m[6]], [m[8], m[9], m[10]]], lead = k === 'F' ? -1 : 1, yaw = lerp(G[3], L[3], w), nose = -Math.sign(Z) * Math.min(0.34, bow * 5) * w;
      this.feet[n] = { p, a: [yaw, 0, 0, 0] }; return { p, R: dot(Rb, dot(rx(nose), dot(ry(yaw), dot(rz(-G[4] * (1 - w)), rx(L[4] * sg))))), pole: mixv([1, 0.15, (lead < 0 ? -0.34 : 0.2) * sg], [0.75, 0, -0.65 * sg], (1 - ease(w)) * ease(this.out)), s1 };
    };
    const lagY = 0.13 * Math.tanh(this.lag[0] / 0.13); P.hip = [P.hip[0], P.hip[1] + lagY + Math.min(1, this.onKerb * 6) * P.hip[2] * sg * Math.sin(this.root.rotation.x), P.hip[2]]; // już za sprężynami, żeby biodra nie szarpnęły razem z deską
    P.footL = legs('L', left); P.footR = legs('R', left === 'F' ? 'K' : 'F');
    // Kolano nogi stojącej na desce nigdy się nie blokuje: prosta noga ciągnęłaby stopę po blacie i wyglądała sztywno. Liczone za sprężynami, z prawdziwych miejsc stóp.
    this.loose = (this.loose ?? 0) + ((roll0 && !s.charging && !s.rev && !man && !this.step && !show ? 1 : 0) - (this.loose ?? 0)) * Math.min(1, dt * 10); if (this.loose > 0.01) { let low = 0; for (const [n, z] of [['L', -0.088], ['R', 0.088]]) { const p = P[`foot${n}`].p, h = add(P.hip, app(euler(P.pelvis), [0, 0, z])), far = Math.hypot(p[0] - h[0], p[2] - h[2]), over = h[1] - p[1] - Math.sqrt(Math.max(0.05, 0.812 ** 2 - far * far)); low = Math.max(low, clamp(S.x[`n${n}`][0] * 4 - 3) * 0.01 * Math.log(1 + Math.exp(clamp(over / 0.01, -20, 20)))); } P.hip[1] -= low * this.loose; }
    this.pop = clamp((this.pop ?? 0) + (airborne && air.rise ? 1 : -1) * dt * 20); if (this.pop > 0.01) { let low = 0; for (const [n, z] of [['L', -0.088], ['R', 0.088]]) { const p = P[`foot${n}`].p, h = add(P.hip, app(euler(P.pelvis), [0, 0, z])), over = Math.hypot(...p.map((v, i) => v - h[i])) - STRAIGHT; low = Math.max(low, SOFT * Math.log(1 + Math.exp(clamp(over / SOFT, -20, 20)))); } P.hip[1] -= (this.sag = Math.max(low, (this.sag ?? 0) - dt * SAG)) * this.pop; } else this.sag = 0; // wybicie: tylna noga prostuje się prawie do końca, ale nie blokuje w kolanie
    // Trzymająca dłoń jedzie z deską tak samo sztywno jak stopy: nadgarstek nad krawędzią, palce zawinięte pod blat, kciuk na blacie.
    const e = rel.elements, dir = (x, y, z) => [e[0] * x + e[4] * y + e[8] * z, e[1] * x + e[5] * y + e[9] * z, e[2] * x + e[6] * y + e[10] * z];
    this.hold = null; if (!grabbed && !GR) this.reachH = null; const arm = (n, k) => {
      const s1 = n === 'L' ? -1 : 1; if (show?.reach > 0) { // obie dłonie na końcach blatu; łokcie na boki
        const E = ENDS[(s1 < 0) === (dir(0, 0, 1)[2] > 0) ? 0 : 1], c = dir(E[0], E[1] + UNDER * ease(clamp((show.lift - 0.5) / 0.5)), E[2]).map((v, i) => v + e[12 + i]), w = show.reach, g = hands[k], to0 = q(`h${n}`, q(`i${n}`, g, HAND[0], 1), HAND[1], HAND[2]), to = to0.map((v, i) => lerp(v, c[i], w)); S.x[`h${n}`] = S.x[`i${n}`] = [...to]; this.hold = { ...this.hold, [n]: c };
        return { to, pole: mixv([-0.55, -0.75, s1 * 0.5], [-0.1, -0.35, s1], show.lift), hand: [0.2, 0.3] };
      }
      const G = GR?.at.find((q) => (q[0] === 'F') === (k === 'F')), w = G ? ease(clamp(this.grip * 1.25)) : 0; let goal = hands[k], M = null;
      if (G) {
        const [, x, y, z, ix, iz] = G, d = dir(0.5 * ix, -0.86, 0.5 * iz * sg), f = dir(0.86 * ix, 0.5, 0.86 * iz * sg), c = dir(x, y + 0.01, z * sg).map((v, i) => v + e[12 + i] - d[i] * 0.102 - f[i] * 0.012); if (grabbed) goal = c; this.hold = { ...this.hold, [n]: c };
        const Y = d.map((v) => -v), Z = f.map((v) => -v * s1); if (grabbed && this.reachH?.[n]?.t > 0.22) M = [cross(Y, Z), Y, Z]; /* dopóki dłoń sięga albo wraca, omija ciało jak zwykle */ let to; if (grabbed) { // tor ręki przy sięganiu: wielomian najmniejszego szarpnięcia (Flash i Hogan 1985)
          const H = (this.reachH ??= {})[n] ??= { t: 0, o: (S.x[`h${n}`] ?? c).map((v, i) => v - c[i]), v: S.v[`h${n}`] ?? [0, 0, 0] }, T1 = 0.3, u = clamp((H.t += dt) / T1), a = 1 - u * u * u * (10 - 15 * u + 6 * u * u), b = T1 * u * (1 - u * u * (6 - 8 * u + 3 * u * u)), was = S.x[`h${n}`] ?? c;
          const arc = Math.sin(Math.PI * u) * Math.min(1, Math.hypot(...H.o) / 0.4); to = c.map((v, i) => v + H.o[i] * a + H.v[i] * b + arc * [0.1, 0, 0.13 * s1][i]); /* łukiem obok ciała, nie przez nie */ S.x[`h${n}`] = [...to]; S.x[`i${n}`] = [...to]; S.v[`i${n}`] = [0, 0, 0]; /* po puszczeniu dłoń rusza stąd, a nie z miejsca sprzed chwytu */ S.v[`h${n}`] = to.map((v, i) => (dt > 0 ? clamp((v - was[i]) / dt, -6, 6) : 0));
        } else { if (this.reachH) delete this.reachH[n]; to = [...q(`h${n}`, q(`i${n}`, goal, HAND[0], 1), HAND[1], 0.7)]; } return { to, pole: [-0.4, -0.3, s1 * 0.8], ...(M ? { handM: M } : { hand: [0.2, 0.3] }) };
      }
      const to = q(`h${n}`, q(`i${n}`, goal, HAND[0], 1), HAND[1], HAND[2]); return { to: [to[0], to[1] + lagY, to[2]], pole: [-0.55, -0.75, s1 * 0.5], hand: airborne || grind ? [0.12 + 0.12 * Math.sin(T * 3 + s1), 0.5] : [(this.wrist ??= [0.26, 0.26])[s1 < 0 ? 0 : 1] += (0.26 + 0.05 * noise(T * 0.9, 9 + s1) + clamp((S.v[`h${n}`][2] * -0.12 * sg + S.v[`h${n}`][1] * -0.16), -0.3, 0.38) - this.wrist[s1 < 0 ? 0 : 1]) * Math.min(1, dt * 9), 0.32 + 0.1 * noise(T * 0.5, 4 + s1)] }; // luźny nadgarstek: dłoń zostaje za ruchem ręki
    };
    // Przy skulaniu do chwytu barki przesuwają się o kilkanaście centymetrów w 0,1 s: wolna ręka jedzie razem z nimi, zamiast zostać na drodze klatki.
    { const c = limitTorso(P).jC, was = this.chestAt; this.chestAt = c; this.ride = grabbed || (this.tran ?? 0) > 0.05 || airborne ? 1 : (this.ride ?? 0) * Math.exp(-dt * 6); if (this.ride > 0.02 && was && dt) for (const n of ['L', 'R']) if (!this.reachH?.[n]) for (const k of [`h${n}`, `i${n}`]) if (S.x[k]) S.x[k] = S.x[k].map((v, i) => v + clamp(c[i] - was[i], -0.12, 0.12) * 0.85 * this.ride); }
    P.armL = arm('L', left); P.armR = arm('R', left === 'F' ? 'K' : 'F');
    const B = limitTorso(P); B.coat = this.fig.coat; B.armL = freeArm(P.armL, -1, B, this.bend[0], dt); B.armR = freeArm(P.armR, 1, B, this.bend[1], dt); { const Q = this.telefon?.t > 0 ? this.telefon.poza(B, this.wolna) : B; this.fig.pose(this.wskok ? this.wskok.pose(Q, s, s.dir + this.turn.rotation.y) : Q); } if (this.wskok) this.thrown(s); // skręt rozłożony na biodra, pas i szyję, łokcie poza tułowiem
  }

  // Deska rzucona pod nogi (wskok.js): w locie ma własny tor, a po zetknięciu z ziemią przednie kółka dobijają chwilę później.
  thrown(s) {
    const q = this.wskok.board(s), b = this.board; if (q) { const V = (v) => [v[2], v[1], -v[0]], f = V(q.fwd), u = V(q.up); b.position.set(...V(q.mid)); b.quaternion.setFromRotationMatrix(this.tm.set(u[2] * f[1] - u[1] * f[2], u[0], -f[0], 0, u[0] * f[2] - u[2] * f[0], u[1], -f[1], 0, u[1] * f[0] - u[0] * f[1], u[2], -f[2], 0, 0, 0, 0, 1)); return; }
    const a = this.wskok.hop(); if (a) { b.rotation.x += s.switched ? -a : a; b.position.y += 0.205 * Math.sin(a); }
  }

  // Dotknięcie podłoża z prędkością vy: biodra zachowują większość prędkości opadania, tułów składa się za nimi, ręce dociąga w dół bezwładność.
  jolt(vy) { const V = this.sp.v, k = Math.min(3.7, 0.5 + vy * 0.72); V.hip[1] -= k; if (V.pel) V.pel[1] += k * 0.42; if (V.spi) V.spi[1] += k * 0.3; for (const n of ['hL', 'hR']) if (V[n]) V[n][1] -= k * 0.35; }

  // Bezwładność ciała na krawężniku: lag = [o ile ciało jest wyżej niż wynika z deski (m), prędkość]. Rampy mają własną pracę nóg, więc liczy się tylko płaska ulica.
  float(s, dt) {
    const y = s.y, d = y - (this.yWas ?? y), on = s.state === 'roll' && this.rollWas && s.kerbs && y > -0.05 && y < 0.2, q = this.lag; this.yWas = y; this.rollWas = s.state === 'roll'; if (!on) { q[0] = q[1] = this.onKerb = 0; return; }
    if (d && Math.abs(d) < 0.15 && !s.world.slope(s.x, s.z, y)) { q[0] -= d; this.onKerb = 0.35; } this.onKerb = Math.max(0, this.onKerb - dt); const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) { q[1] += (-100 * q[0] - 4 * q[1]) * h; q[0] += q[1] * h; }
  }

  // Jak blisko jest rampa pod górę na torze jazdy: 0…1 na 0,35 s przed łukiem. Krawężniki i schody się nie liczą.
  ahead(s) {
    const [fx, fz] = s.fwd(), sg = s.v < 0 ? -1 : 1, d = clamp(Math.abs(s.v) * 0.35, 0.5, 2.2), x = s.x + fx * d * sg, z = s.z + fz * d * sg, y = s.world.floor(x, z, s.y + 0.3), g = Number.isFinite(y) ? s.world.slope(x, z, y) : null;
    return g ? clamp((g[0] * fx + g[1] * fz) * sg / 0.25) : 0;
  }
  // Deska bez jeźdźca, gdy gracz chodzi pieszo. Na skosie kładzie się wzdłuż niego.
  park(B, slope, dt) {
    const b = this.board, over = Math.cos(B.roll), h = (over > 0 ? 0.081 * over : -0.05 * over) + 0.095 * Math.abs(Math.sin(B.roll)), g = slope ?? [0, 0], k = 1 - Math.exp(-dt * 12); this.fig.mesh.visible = false; this.root.visible = true; this.last = null;
    const n = (this.lie ??= [0, 0]); n[0] += (g[0] - n[0]) * k; n[1] += (g[1] - n[1]) * k; const l = Math.hypot(n[0], 1, n[1]);
    this.root.position.set(B.x, B.y, B.z); this.root.quaternion.setFromUnitVectors(UP.set(0, 1, 0), AT.set(-n[0] / l, 1 / l, -n[1] / l)); b.position.set(0, h, 0); b.rotation.order = 'YXZ'; b.rotation.set(0, B.dir + B.yaw, B.roll); this.wheel(null, dt);
  }
  // Zejście z deską do ręki: ostatnia poza i położenie deski względem miejsca jazdy (carry.js).
  handOver(C, s) {
    this.root.updateMatrixWorld(true); const m = this.fig.mesh.matrixWorld.elements, d = this.fig.data.slice(), o = [m[12] - s.x, m[13] - s.y, m[14] - s.z], yaw = Math.atan2(-m[2], m[0]), c = Math.cos(yaw), q = Math.sin(yaw), l = [o[0] * c - o[2] * q, o[1], o[0] * q + o[2] * c]; for (let k = 0; k < 16; k++) for (let r = 0; r < 3; r++) d[k * 12 + r * 4 + 3] += l[r];
    const b = this.board.matrixWorld.elements; C.start(d, yaw, { p: [b[12] - s.x, b[13] - s.y, b[14] - s.z], yaw: Math.atan2(b[10], -b[8]) }, s.dir + Math.PI / 2, this.show && (this.show.reach > 0.5 || this.show.lift > 0.08) ? { fwd: [-b[8], -b[9], -b[10]], up: [b[4], b[5], b[6]] } : null);
  }
  // Deska niesiona: q z Carry.board() w układzie postaci stojącej w `me` i obróconej o `yaw`.
  carried(me, yaw, q, dt) {
    this.fig.mesh.visible = false; this.root.visible = true; this.last = null; this.root.position.set(me.x, me.y, me.z); this.root.quaternion.setFromAxisAngle(UP.set(0, 1, 0), yaw); const f = q.fwd, u = q.up, b = this.board; b.position.set(...q.mid); b.quaternion.setFromRotationMatrix(this.tm.set(u[2] * f[1] - u[1] * f[2], u[0], -f[0], 0, u[0] * f[2] - u[2] * f[0], u[1], -f[1], 0, u[1] * f[0] - u[0] * f[1], u[2], -f[2], 0, 0, 0, 0, 1)); this.wheel(null, dt);
  }
  // Z powrotem na deskę: B = deska, na którą gracz wszedł (dosuwa się i odwraca pod stopami), null = przywołana.
  mount(s, B, wskok = null) { // wskok: opis gracza, który dopiero wchodzi na deskę (wskok.js)
    this.down = false; this.sp = new Springs(); this.off = null; this.lie = null; this.last = null; this.flipWas = null; this.bend = [{}, {}]; this.fig.mesh.visible = true; this.step = { t: 0 }; this.stepK = this.from = null; this.reach = 0; this.show = null; this.idle.reset(); this.pushing.stop(); this.back = null; this.wskok = wskok && new Wskok({ ...wskok, s, lezy: !!B }); if (wskok) this.step = null; if (!B) return;
    const c = Math.cos(s.dir), d = Math.sin(s.dir), dx = B.x - s.x, dz = B.z - s.z, facing = s.body + (s.switched ? Math.PI : 0), yaw = B.dir + B.yaw - s.dir - facing; this.back = { x: dx * c - dz * d, y: B.y - s.y, z: dx * d + dz * c, yaw: yaw - Math.round(yaw / Math.PI) * Math.PI, roll: B.roll - Math.round(B.roll / (2 * Math.PI)) * 2 * Math.PI, turn: 0, t: 0 };
  }
  wheel(v, dt) { if (v !== null) this.spin = v / 0.029; else this.spin *= Math.exp(-dt * 0.9); for (const w of this.wheels) w.rotation.x -= Math.min(this.spin, 60) * dt; } // powyżej 60 rad/s koło na ekranie i tak migocze

  // Kierunek zgięcia kolana przy glebie obraca się płynnie, zamiast przeskakiwać na drugą stronę nogi.
  bow(n, h, f, g, dt) {
    const w = f.map((v, i) => v - h[i]), l = Math.hypot(...w) || 1, d = w.map((v) => v / l), flat = (q) => { const c = q[0] * d[0] + q[1] * d[1] + q[2] * d[2], o = q.map((v, i) => v - d[i] * c), m = Math.hypot(...o); return m > 1e-3 ? o.map((v) => v / m) : null; }, K = (this.knee ??= {}), to = flat(g), was = K[n] && flat(K[n]); if (!to || !was) return (K[n] = to ?? was ?? g);
    const x = cross(d, was), dt3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; let a = Math.atan2(dt3(to, x), dt3(to, was)); if (Math.abs(a) > 1.8 && Math.abs(x[1]) > 0.1) a = Math.sign(x[1]) * (Math.sign(a) === Math.sign(x[1]) ? Math.abs(a) : 2 * Math.PI - Math.abs(a)); // na drugą stronę górą, nie przez ziemię
    const s = clamp(a * (1 - Math.exp(-dt * 18)), -13 * dt, 13 * dt); return (K[n] = was.map((v, i) => v * Math.cos(s) + x[i] * Math.sin(s)));
  }
  // Tylna stopa przy ruszaniu: łukiem nad deską z miejsca, w którym stała za nią, tam, gdzie pierwszy raz odepchnie się od ziemi.
  cross(dt, [x, y, z, yaw, pitch], deck) {
    const o = this.from, u = (o.u = Math.min(1, o.u + dt / CROSS)), e = ease(u), g = 1 - o.on, up = 0.15 * Math.sin(Math.PI * u) ** 1.2, k = 1 - g * (1 - e);
    return { on: deck * o.on, fx: lerp(o.fx, x, k), fy: lerp(o.fy, y, k) + up * g, fz: lerp(o.fz, z, k), fyaw: lerp(o.fyaw, yaw, k), pitch: lerp(0, pitch, k) + 0.3 * up * g / 0.15 };
  }
  // Wysokość ziemi (krawężnika) nad poziomem jazdy pod punktem w układzie postaci.
  podloze(s) { const ct = Math.cos(s.dir + this.turn.rotation.y), st = Math.sin(s.dir + this.turn.rotation.y); return (x, z) => clamp(s.ground(s.x + x * ct + z * st, s.z - x * st + z * ct, s.y, 0.16) - s.y, 0, 0.16); }
  // Wysokość najniższego punktu siatki przy podanych kościach nad podłożem; ujemna = ubranie jest w ziemi.
  nadZiemia(s, bones, gnd = this.podloze(s)) {
    const D = this.fig.data; let m = 9, X = 0, Z = 0; for (const k of bones) { const o = k * 12; for (const [x, y, z, k2, w] of this.pts[k]) { const u = k2 * 12, on = (r) => (1 - w) * (D[o + r] * x + D[o + r + 1] * y + D[o + r + 2] * z + D[o + r + 3]) + (w ? w * (D[u + r] * x + D[u + r + 1] * y + D[u + r + 2] * z + D[u + r + 3]) : 0), h = on(4); if (h < m) { m = h; X = on(0); Z = on(8); } } } return m - gnd(X, Z);
  }
  // Styk z podłożem przy glebie: tułów nie schodzi pod ziemię, a gdy ma na niej leżeć (P.roll), naprawdę jej dotyka; dłonie kładą się płasko, stopy stają na ziemi lub krawężniku.
  settle(s, dt, pose, P) {
    const D = this.fig.data, gnd = this.podloze(s), low = (bones) => this.nadZiemia(s, bones, gnd);
    // Gleba zaczyna się od kolan zgiętych w tę samą stronę co klatkę wcześniej, potem przechodzą do swojej pozy.
    this.bent ??= [10, 11].map((k, i) => { const z = i ? 0.088 : -0.088, at = (b, y) => [0, 4, 8].map((o) => D[b * 12 + o + 1] * y + D[b * 12 + o + 2] * z + D[b * 12 + o + 3]), h = at(k, 0.92), n = at(k + 2, 0.495), f = at(k + 4, 0.085), l = f.map((v, j) => v - h[j]), g = l.reduce((a, v, j) => a + v * (n[j] - h[j]), 0) / (l.reduce((a, v) => a + v * v, 0) || 1), d = n.map((v, j) => v - h[j] - l[j] * g), m = Math.hypot(...d); return m > 0.02 ? d.map((v) => v / m) : null; });
    { const u = ease(clamp(s.bailT / 0.22)); if (u < 1) [pose.footL, pose.footR].forEach((f, i) => { if (this.bent[i] && f.pole) f.pole = mixv(this.bent[i], unit3(f.pole), u); }); }
    pose = limitTorso(pose); solve(pose, D); const t = low([0, 1, 2, 3, 10, 11]), air = clamp(P.rest ?? P.roll ?? 0), goal = t < 0 ? -t : -t * air; this.press = goal > (this.press ?? 0) && t < 0 ? goal : (this.press ?? 0) + (goal - (this.press ?? 0)) * Math.min(1, dt * 26);
    // Uderzenie tułowia: krótkie odbicie, szarpnięcie głowy i rąk. Siła z prędkości opadania.
    if (t < 0.015 && !this.thud && P.body && s.fall.kind !== 'zbieg') { this.thud = true; const V = this.sp.v, k = clamp(0.5 + s.fall.v0 / 9 + Math.max(0, -(s.fall.vy ?? 0)) / 8, 0.5, 1.5); V.hip[1] += 0.7 * k; if (V.hed) V.hed[1] += (P.o[1] > 0 ? 3.4 : -3.8) * k; if (V.che) V.che[1] += (P.o[1] > 0 ? 1.4 : -1.2) * k; for (const [n, q] of [['hL', 1], ['hR', 0.7]]) if (V[n]) V[n][1] += 1.5 * k * q; for (const [n, q] of [['fL', 1.3], ['fR', 0.8]]) if (V[n]) V[n][1] += q * k; }
    if (Math.abs(this.press) > 0.002) { pose.hip[1] += this.press; for (const f of [pose.footL, pose.footR]) f.p[1] += this.press * air; for (const a of [pose.armL, pose.armR]) a.to = [a.to[0], a.to[1] + this.press * air, a.to[2]]; solve(pose, D); }
    { const up = this.press && Math.abs(this.press) > 0.002 ? this.press : 0, B = { ...pose, jC: add(pose.jC, [0, up, 0]), jS: add(pose.jS, [0, up, 0]), coat: this.fig.coat }; pose.armL = freeArm({ ...pose.armL, keep: true, fast: this.fall.kind === 'bark' ? 6.2 : 4.9 }, -1, B, this.bend[0], dt); pose.armR = freeArm({ ...pose.armR, keep: true, fast: this.fall.kind === 'bark' ? 6.2 : 4.9 }, 1, B, this.bend[1], dt); solve(pose, D); } // ręce obok tułowia także przy upadku
    for (const [foot, ks] of [[pose.footL, [14]], [pose.footR, [15]]]) { const m = low(ks); if (m < 0) foot.p = [foot.p[0], foot.p[1] - m, foot.p[2]]; }
    solve(pose, D); { const m = low([10, 11]); if (m < 0) { pose.hip[1] -= m; solve(pose, D); } } // podniesiona stopa mogła opuścić kolano pod ziemię
    for (const [arm, w, sd, el] of [[pose.armL, 8, -1, 6], [pose.armR, 9, 1, 7]]) {
      const o = w * 12, y = arm.to[1] - gnd(arm.to[0], arm.to[2]), k = ease(clamp((0.17 - y) / 0.1)) * (P.low > 0.05 ? 1 : 0); // dłoń blisko ziemi: płasko, palce tam, dokąd celuje przedramię
      if (k > 0.01) { const f = el * 12, dx = -D[f + 1], dz = -D[f + 9], l = Math.hypot(dx, dz) || 1, X = l > 0.15 ? [dx / l, 0, dz / l] : [0.8, 0, 0.6 * sd], Y = [-X[0], 0, -X[2]], Z = [0, sd, 0], Q = QA.setFromRotationMatrix(m4(this.tm, [[Y[1] * Z[2] - Y[2] * Z[1], Y[2] * Z[0] - Y[0] * Z[2], Y[0] * Z[1] - Y[1] * Z[0]], Y, Z])), now = QI.clone().setFromRotationMatrix(m4(this.tm, [[D[o], D[o + 4], D[o + 8]], [D[o + 1], D[o + 5], D[o + 9]], [D[o + 2], D[o + 6], D[o + 10]]])), M = this.tm.makeRotationFromQuaternion(now.slerp(Q, k)).elements; arm.handM = [[M[0], M[1], M[2]], [M[4], M[5], M[6]], [M[8], M[9], M[10]]]; }
    }
    for (let i = 0; i < 4; i++) { solve(pose, D); let more = false; for (const [arm, w, el] of [[pose.armL, 8, 6], [pose.armR, 9, 7]]) { const m = Math.min(low([w]), low([el])); if (m < -0.004) { more = true; const x = arm.to[0] - pose.jC[0], z = arm.to[2] - pose.jC[2], l = Math.hypot(x, z) || 1; arm.to = [arm.to[0] - (x / l) * m * 0.35, arm.to[1] - m, arm.to[2] - (z / l) * m * 0.35]; } } if (!more) break; } // po podniesieniu nadgarstka ręka układa się na nowo, więc sprawdzamy ponownie
    this.fig.pose(pose); { const m = low(WSZYSTKIE); if (m < -0.02) { for (let k = 0; k < 16; k++) D[k * 12 + 7] -= m + 0.02; this.fig.write?.(); } } // rękaw albo bark kurtki głębiej niż 2 cm: całe ciało wyżej
  }

  // Poza widoczna na ekranie jako początek bezwładnego upadku: 16 macierzy względem miejsca jazdy.
  cialo(s) { this.root.updateMatrixWorld(true); return { ...poza(this.fig.data, this.fig.mesh.matrixWorld.elements, s), ubranie: this.fig.ubranie }; }
  // Gleba: postać obraca się w stronę jazdy i gra klatki z fall.js, deska leci osobno (s.loose), a na końcu obie znów się spotykają.
  updateFall(s, dt) {
    const t = s.bailT, B = s.loose, rag = s.fall.rag, P = rag ? null : this.fall.pose(s, dt), S = this.sp, b = this.board, q = (k, v, w, z) => S.go(k, v, w, z, dt);
    const c = Math.cos(s.dir), d = Math.sin(s.dir), dx = B.x - s.x, dz = B.z - s.z, lx = dx * c - dz * d, lz = dx * d + dz * c, roll = B.roll, F = s.fall, sx = (F.spot?.x ?? s.x) - s.x, sz = (F.spot?.z ?? s.z) - s.z;
    // Ciało obraca się w stronę jazdy, a po wstaniu tam, dokąd idzie albo dokąd patrzy kamera (F.look), żeby przejście do widoku pieszo nie przekręcało postaci.
    const aim = t > F.walk && Math.hypot(sx, sz) > 0.3 ? Math.atan2(-(sx * d + sz * c), sx * c - sz * d) : Math.PI / 2 + (t > F.walk && F.look !== undefined ? F.look - s.dir : 0), cap = (t > F.walk ? 6.5 : 20) * dt, step = rag ? wrap(-rag.root.ang - s.dir - this.face) : clamp(wrap(aim - this.face) * (1 - Math.exp(-dt * 10)), -cap, cap); this.face += step; this.fall.spin = t > s.fall.walk ? Math.abs(step) / Math.max(dt, 1e-3) : 0; const turn = this.face; // obrót na nogach krokami, nie w miejscu
    b.rotation.order = 'YXZ'; const over = Math.cos(roll), ly = Math.max(0, B.y - s.y) + (over > 0 ? 0.081 * over : -0.05 * over) + 0.095 * Math.abs(Math.sin(roll)), ry0 = B.yaw; // na kółkach, na boku albo na blacie: zawsze dotyka ziemi
    b.position.set(lx, ly, lz); b.rotation.set(0, ry0, roll); const O = this.off; if (O) { // przejście z jazdy do upadku bez skoku
      if (O.first) { O.first = false; O.p = O.p.map((v, i) => v - [lx, ly, lz][i]); O.y = Math.round((O.y - ry0) / Math.PI) * -Math.PI + O.y - ry0; O.z = wrap(O.z - roll); } const k = Math.exp(-O.t * 14); O.t += dt; b.position.x += O.p[0] * k; b.position.y += O.p[1] * k; b.position.z += O.p[2] * k; b.rotation.x = O.r[0] * k; b.rotation.y += O.y * k; b.rotation.z += O.z * k; }
    this.wheel(null, dt);
    this.loose = { x: b.position.x, y: b.position.y - DECK + 0.035, z: b.position.z, yaw: b.rotation.y, roll, turn };
    this.root.rotation.x = 0; this.tilt.rotation.set(0, 0, 0); this.turn.rotation.y = turn;
    if (rag) { // bezwładne ciało: kości wprost z upadek.js, podniesione o tyle, o ile siatka ubrania weszłaby w ziemię
      const D = this.fig.data, at = { x: s.x, y: s.y, z: s.z, ang: -(s.dir + turn) }; rag.kosci(D, 0, at); const m = this.nadZiemia(s, WSZYSTKIE) + 0.02, up = this.unies = m < 0 ? Math.max(-m, (this.unies ?? 0) - dt * 0.25) : Math.max(0, (this.unies ?? 0) - dt * 0.25);
      if (up) for (let k = 0; k < 16; k++) D[k * 12 + 7] += up; this.fig.write(); return;
    } this.unies = 0;
    if (P.body) { // cały korpus obraca się swobodnie (bark, bok, siad): głowa względem klatki, kolana i łokcie zgodnie z miednicą
      const st = S.x, go = P.o, w = this.fall.kind === 'bark' ? 46 : 24; if (!st.hed) { st.hed = st.hea ? headOn(this.fig.data) : [0, 0, 0]; /* głowa rusza dokładnie stamtąd, gdzie była */ S.v.hed = [0, 0, 0]; }
      if (st.pel && Math.abs(go[1] - st.pel[1]) > Math.PI) st.pel[1] += Math.round((go[1] - st.pel[1]) / (2 * Math.PI)) * 2 * Math.PI; // pełny obrót przez bark liczymy od nowa
      const hip = q('hip', P.hip, 26, 0.85), pel = q('pel', go, w, 0.9), R = euler(pel), up = R[1][1], flat = ease(clamp((up - 0.2) / 0.45)), QF = QI.clone().setFromRotationMatrix(m4(this.tm, R)), foot = (n, i) => {
        const p = q(`f${n}`, P.feet[i], t < 0.12 ? 30 : w + 10, 1), a = q(`a${n}`, [i ? -0.14 : 0.14, P.pitch?.[i] ?? 0, 0, 0], 26, 1), m = this.tm.makeRotationFromQuaternion(QF.clone().slerp(QA.setFromRotationMatrix(m4(this.tm, dot(ry(a[0]), rz(-a[1])))), flat)).elements;
        p[1] = Math.max(p[1], 0.075); const sd = i ? 1 : -1; return { p: [...p], R: [[m[0], m[1], m[2]], [m[4], m[5], m[6]], [m[8], m[9], m[10]]], pole: ((h) => kneeUp(h, p, this.bow(n, h, p, kneeUp(h, p, app(R, [1, 0, 0.24 * sd]), sd), dt),  0))(add(hip, app(R, [0, 0, 0.088 * sd]))) };
      }, arm = (n, i) => ({ to: q(`h${n}`, P.hands[i], w, 0.85), pole: add(app(R, [-0.4, -0.5, i ? 0.8 : -0.8]), [0, 1.8 * P.low, 0]), hand: [0.15 + 0.85 * P.low, 0.4 * (1 - P.low)] });
      const spi = q('spi', P.sp, 22, 0.85), che = q('che', P.ch, 20, 0.8), hed = q('hed', P.hd, 16, 0.9); st.hea = [pel[0] + spi[0] + che[0] + hed[0], pel[1] + spi[1] + che[1] + hed[1], 0]; S.v.hea = [0, 0, 0];
      const pose = { hip: [...hip], pelvis: pel, spine: spi, chest: che, head: hed, footL: foot('L', 0), footR: foot('R', 1), armL: arm('L', 0), armR: arm('R', 1) };
      this.settle(s, dt, pose, P); return;
    }
    const [p0, p1, p2, p3] = P.tilt, foot = (i) => { const f = P.feet[i]; return { p: [f[0], f[1], f[2]], a: [i ? -0.14 : 0.14, f[3], 0, 0] }; }, fL = foot(0), fR = foot(1), fast = t < 0.12 ? 26 : 40;
    const hip = q('hip', P.hip, 20, 0.85), pel = q('pel', [P.yaw, p0, P.roll], 19, 0.9), pole = [Math.cos(pel[1]), -Math.sin(pel[1]), 0];
    const leg = (n, f) => { const p = q(`f${n}`, f.p, fast, 1), a = q(`a${n}`, f.a, 26, 1); return { p, R: dot(ry(a[0]), rz(-a[1])), pole }; }, arm = (n, i) => { const s1 = i ? 1 : -1; return { to: q(`h${n}`, P.hands[i], 20, 0.8), pole: [-0.5, lerp(-0.7, 0.35, P.low), s1 * lerp(0.45, 0.9, P.low)], hand: [0.15 + 0.9 * P.low, 0.5 * (1 - P.low)] }; };
    this.settle(s, dt, { hip, pelvis: pel, spine: q('spi', [0, p1, 0], 17, 0.85), chest: q('che', [0, p2, 0], 16, 0.8), headAbs: q('hea', [0, p3, 0], 14, 0.95), footL: leg('L', fL), footR: leg('R', fR), armL: arm('L', 0), armR: arm('R', 1) }, P);
  }
}
