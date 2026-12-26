import * as THREE from 'three';
import { Traffic, signalState, carBodies } from './traffic.js';
import { buildBus, buildSolo, buildSoloModel, loadSolo, buildTram, loadTram, buildSwing, buildOld, buildBikes } from './models.js';
import { CarFleet, carLook } from '../world/cars.js';
import { Spaliny } from './spaliny.js';
import { pool, glaze, contactPool, flags } from '../world/vehicle.js';
import { Crowd } from '../people/crowd.js';
import { Idlers } from '../people/idlers.js';
import { planSteps } from '../people/scenes.js';
import { Crew, Riders, busCrew } from '../people/crew.js';
import { bodyLevel } from '../world/nadwozia.js';
import { readProps, signalLenses, PROP } from '../data/props.js';
import { worldUniforms } from '../world/shared.js';
import { onDeck } from '../landmarks/wiadukt.js';

const BIKE_PAINT = ['#dfe3e5', '#dfe3e5', '#1c1d1f', '#23466e', '#8d1f1c', '#c9cbc8', '#2e5a43'].map((c) => new THREE.Color(c)), SCOOTER_PAINT = ['#3f9d3a', '#d8c21a', '#1f8f8a', '#2b2d30'].map((c) => new THREE.Color(c)), FAR = 420, CLOSE = 42; // do CLOSE metrów pasażerowie autobusów i tramwajów są prawdziwymi postaciami
const OFF = [['#123d1c', '#2dff74'], ['#4a3a08', '#ffc02e'], ['#4a0f0c', '#ff3526']].map((l) => l.map((c) => new THREE.Color(c)));

// Pokazuje stan z Traffic: pojazdy, plamy reflektorów, sygnalizatory i tłum.
export class TrafficView {
  constructor(...a) { if (a.length) for (const _ of this.build(...a)); }
  // To samo z oddechem między krokami: `rest` oddaje wątek grze. Zbudowane naraz zatrzymywało obraz na ponad sekundę.
  static async make(rest, ...a) { const v = new TrafficView(); let t = performance.now(); for (const _ of v.build(...a)) if (performance.now() - t > 6) { await rest(); t = performance.now(); } return v; }
  *build(scene, city, collision) {
    const blocked = (x, z, y = 0) => collision.hits(x, z, y, 0.18, 1.7), wall = (x, z, r, y = 0) => collision.hits(x, z, y + 0.4, r, 1), graphs = yield* Traffic.graphs(city, blocked, wall);
    this.sim = new Traffic(city, { blocked, wall, graphs }); this.sim.walkers.fright.swiat = collision; /* potrąceni leżą na tej samej ziemi co skater */ this.sim.seen = (x, z) => this.visible(x, z, collision); this.hidden = (x, z) => { const C = this.crowd.pool.cam; return C.y < 14 && collision.hidden(C.x, C.z, x, z, C.y + 1.5); };
    this.o = new THREE.Object3D(); this.group = new THREE.Group(); this.group.name = 'ruch'; this.fumes = new Spaliny(this.group); yield;
    const ahead = () => { if (this.sim.prepare()) setTimeout(ahead, 10); }; setTimeout(ahead, 300); // chodniki całego miasta, po trochu w tle
    // Auta korzystają z tego samego stada co zaparkowane; autobusy, tramwaje i rowery mają własne pule.
    const S = this.sim; this.buses = S.cars.filter((c) => c.kind.big); this.crew = new Crew(scene); this.fleet = new CarFleet(this.group, this.crew);
    this.fleet.add(S.cars.filter((c) => !c.kind.big).map((c) => ({ sim: c, ...carLook(c.kind.id, c.tint * 13, (c.id * 37 + 11) % 1024), taxi: c.taxi, x: 1e6, z: 0, a: 0, lit: 1 })));
    yield; // Każdy człon autobusu i tramwaju ma dwie pule: bliską (odsłonięte wnętrze, osobna szyba) i zwykłą. `seed` niesie numer tablicy i wiersz załogi.
    const set = (M, n) => { const o = { far: this.pool(M.far ?? M.geometry, M.material, n), near: this.pool(M.geometry, M.material.near, n) }; o.glass = glaze(o.near, M.material.glass); this.group.add(o.glass); o.reset = () => { o.far.count = o.near.count = 0; }; o.flush = () => { o.far.flush(); o.near.flush(); o.glass.sync(); }; return o; };
    // Numer wybiera wiersz załogi, tablicę rejestracyjną (co 32) i numer boczny (co 31), więc człony jednego pojazdu różnią się o wielokrotność.
    this.busSeed = (i, k) => i + 32 * k; this.tramSeed = (i, k) => i + 31 * k; const list = (kind, seed, cab) => this.crew.list(kind, seed, () => busCrew(seed, cab, 1)), num = (type) => S.trams.filter((t) => t.type === type).length;
    this.busParts = {}; this.tramParts = {}; this.crews = new Map();
    const buses = (id, B) => { const L = this.buses.filter((c) => c.kind.id === id); this.buses.forEach((c, i) => { if (c.kind.id === id) this.crews.set(c, B.map((b, k) => list('bus', this.busSeed(i, k), b.cab))); }); this.busParts[id] = B.map((b) => set(b, L.length)); };
    // `parts`: modele kolejnych członów; powtarzające się dzielą jedną pulę.
    const trams = (type, parts) => { const N = num(type), of = new Map(); for (const p of parts) if (!of.has(p)) of.set(p, set(p, Math.max(1, N * parts.filter((q) => q === p).length))); S.trams.forEach((t, i) => { if (t.type === type) this.crews.set(t, parts.map(({ cab }, k) => list('tram', this.tramSeed(i, k), k ? { ...cab, driver: null } : cab))); }); this.tramParts[type] = parts.map((p) => of.get(p)); };
    this.later = [() => buses('bus', buildBus()), () => buses('solo', [buildSolo()]),
      () => { const { nose, mid, panto } = buildSwing(); trams('swing', [nose, mid, mid, mid, nose]); this.panto = this.pool(panto, mid.material, S.trams.length * 2); },
      () => { const W = buildOld(); trams('old', [W, W]); }, () => { const get = () => loadTram().then((D) => this.later.push(() => { const [a, b, c] = buildTram(D); trams('rotem', [a, b, c, b, a]); })).catch((e) => console.warn('model tramwaju', e)); get(); },
      () => { const B = buildBikes(), n = S.bikes.length; if (!n) return; this.cycle = this.pool(B.bike, B.material, n, { colors: true }); this.scoot = this.pool(B.scooter, B.material, n, { colors: true }); this.riders = new Riders(scene, S.bikes); }];
    // Dokładny krótki autobus: pobiera się dopiero, gdy pozwala na to ustawienie „Zasięg szczegółów”; do tego czasu i na niskim jeździ prosty.
    this.soloModel = () => { this.soloModel = null; loadSolo().then((D) => this.later.push(() => { this.busParts.dokladny = [set(buildSoloModel(D), this.buses.filter((c) => c.kind.id === 'solo').length)]; })).catch((e) => console.warn('model autobusu', e)); };
    this.under = contactPool(this.buses.length * 2 + S.trams.length * 5 + S.bikes.length); this.group.add(this.under);
    this.beam = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uLamps: worldUniforms.uLamps },
      vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 p; uniform float uLamps; void main(){ // dwa stożki świateł mijania; tylna część plamy (x < −0,72) to czerwona poświata za autem
        float u = p.x + 0.45, s = 0.; for (int i = -1; i < 2; i += 2) { float v = p.y - float(i) * 0.26; s += exp(-v * v / (0.02 + 0.10 * max(u, 0.))) * smoothstep(0.0, 0.18, u) * smoothstep(1.45, 0.25, u); }
        vec3 c = vec3(1., 0.95, 0.84) * s * 0.42 + vec3(1., 0.06, 0.03) * exp(-pow((p.x + 0.86) / 0.07, 2.) - p.y * p.y * 7.) * 0.30; gl_FragColor = vec4(c * uLamps * smoothstep(1., 0.8, abs(p.y)), 1.); }` }), this.sim.cars.length);
    this.beam.frustumCulled = false; this.beam.renderOrder = 5; this.group.add(this.beam);
    const plan = yield* planSteps(city, collision, this.sim.walkers.board.stops); yield; scene.add(this.group); // odtąd do pierwszego update() bez przerwy
    this.crowd = new Crowd(scene, this.sim.people); this.idlers = new Idlers(scene, city, collision, plan); this.idlers.sim = this.sim; this.sim.walkers.seats = this.idlers.seats; for (const s of this.idlers.spots) if (!/^(lie|sit)/.test(s.clip)) this.sim.walkers.post(s.x, s.z, 0.55); // idący omijają stojących
    this.near = [1e9, 1e9];
    // Soczewki sygnalizatorów: czerwona, żółta, zielona od góry.
    this.lights = Object.values(city.tiles).flatMap((t) => readProps(t.props)).filter((p) => p.type === PROP.SIGNAL || p.type === PROP.PEDSIG).flatMap((p) => signalLenses(p).map((l) => ({ ...l, p, walk: p.type === PROP.PEDSIG })));
    this.lens = new THREE.InstancedMesh(new THREE.CircleGeometry(0.095, 14).rotateY(-Math.PI / 2), new THREE.MeshBasicMaterial({ toneMapped: false }), this.lights.length);
    this.lights.forEach(({ p, v, y, r }, i) => { const o = this.o, c = Math.cos(p.a), q = Math.sin(p.a); o.position.set(p.x - c * 0.112 - q * v, y, p.z - q * 0.112 + c * v); o.rotation.set(0, -p.a, 0); o.scale.setScalar(r / 0.095); o.updateMatrix(); this.lens.setMatrixAt(i, o.matrix); });
    this.lens.computeBoundingSphere(); this.group.add(this.lens); this.state = '';
  }
  pool(g, m, n, o) { const p = pool(g, m, n, o); p.matrixAutoUpdate = false; this.group.add(p); return p; }
  update(dt, player) {
    const S = this.sim, o = this.o; S.update(Math.min(dt, 0.1), player); this.fumes.update(Math.min(dt, 0.1), S.sport); this.crowd.sport = S.sport; this.later.shift()?.(); // modele powstają po jednym na klatkę
    const px = player?.x ?? 0, py = player?.y ?? 0, pz = player?.z ?? 0; let b = 0; this.beam.visible = worldUniforms.uLamps.value > 0; this.under.count = 0;
    for (const f of this.fleet.cars) { const c = f.sim, h = c.kind.length / 2; f.x = c.fx - Math.cos(c.ang) * h; f.z = c.fz - Math.sin(c.ang) * h; f.a = c.ang; f.roll = c.roll; f.steer = c.steer; f.lit = 1 + c.brake; f.turn = c.turn; f.pitch = c.pitch; f.sway = c.sway; f.y = c.y; f.tilt = c.tilt; f.fade = c.fade; }
    this.crew.begin(); this.fleet.refresh(px, py, pz);
    if (this.beam.visible) { for (const c of S.cars) { if (c.y || c.fade > 0.4 || Math.hypot(c.fx - px, c.fz - pz) > FAR) continue; const L = c.kind.length, ca = Math.cos(c.ang), sa = Math.sin(c.ang), half = (L + 9) / 1.27, m = (half * 0.45 - 0.2); o.position.set(c.fx + ca * m, 0, c.fz + sa * m); o.rotation.set(0, -c.ang, 0); o.scale.set(half, 1, 2.6); o.updateMatrix(); this.beam.setMatrixAt(b++, o.matrix); } this.beam.count = b; this.beam.instanceMatrix.needsUpdate = true; }
    // Człon autobusu lub tramwaju trafia do puli bliskiej albo dalekiej; bliski dostaje pasażerów. `up` = wiadukt.
    const place = (set, q, roll, steer, seed, lit, fade, crew, up, pitch = 0, sway = 0) => { const d = Math.hypot(q.x - px, q.z - pz, py); if (fade >= 1 || d > 900) return; const close = d < CLOSE, P = set[close ? 'near' : 'far']; P.put(q.x, q.z, q.ang, roll, steer, seed + fade * 0.98, lit, null, 0, 1, pitch, sway); if (up) P.raise(up.y, up.tilt); if (close) this.crew.seat(crew, q.x, q.z, q.ang, steer, 2, up?.y, up?.tilt); };
    const fine = bodyLevel() > 0; if (fine) this.soloModel?.();
    for (const id in this.busParts) for (const m of this.busParts[id]) m.reset();
    this.buses.forEach((c, i) => { const parts = (c.kind.id === 'solo' && fine && this.busParts.dokladny) || this.busParts[c.kind.id]; if (!parts || c.away) return; const lit = flags(1 + c.brake, c); carBodies(c).forEach((q, k) => { this.crew.show('bus', this.busSeed(i, k), this.crews.get(c)[k], c.pax[k]); const up = c.y ? onDeck(q.x, q.z, q.ang) : null; place(parts[k], q, c.roll * 0.667, k ? 0 : c.steer, this.busSeed(i, k), lit, c.fade, this.crews.get(c)[k], up, k ? 0 : c.pitch, c.sway); if (c.fade < 0.5 && !up) this.under.put(q.x, q.z, q.ang, q.L, q.W); }); });
    for (const id in this.busParts) for (const m of this.busParts[id]) m.flush();
    if (this.panto) {
      for (const k in this.tramParts) for (const m of this.tramParts[k]) m.reset(); this.panto.count = 0;
      // Ostatni człon tramwaju niskopodłogowego to odwrócone czoło, dlatego jego drzwi od strony peronu (t.side) są po lewej (skręt −1), a świecą tylko lampy tylne.
      S.trams.forEach((t, i) => { const parts = this.tramParts[t.type], n = t.poses.length, old = !!t.set.axles, stop = t.acc < -0.3 || t.wait > 0 ? 1 : 0; if (parts) t.poses.forEach((q, k) => { const last = k === n - 1, flip = last && !old, p = flip ? { x: q.x, z: q.z, ang: q.ang + Math.PI } : q; this.crew.show('tram', this.tramSeed(i, k), this.crews.get(t)[k], t.pax[k]);
        place(parts[k], p, (flip ? -1 : 1) * t.s / 0.33, !old && flip === t.side > 0 ? -1 : 0, this.tramSeed(i, k), flags(last ? 3 + stop : 1 + stop, t), q.fade, this.crews.get(t)[k]); if (q.fade > 0.5) return; if (old || k === 2) this.panto.put(q.x + (old ? Math.cos(q.ang) * 1.6 : 0), q.z + (old ? Math.sin(q.ang) * 1.6 : 0), q.ang, 0, 0, 0, 0); this.under.put(q.x, q.z, q.ang, q.L - 0.1, 2.4); }); });
      for (const k in this.tramParts) for (const m of this.tramParts[k]) m.flush(); this.panto.flush();
    }
    this.crew.end();
    if (this.riders) {
      this.riders.update(dt); this.cycle.count = this.scoot.count = 0;
      for (const r of S.bikes) {
        if (Math.hypot(r.x - px, r.z - pz) > FAR) continue; const L = r.scooter ? SCOOTER_PAINT : BIKE_PAINT;
        if (r.brokul) { this.under.put(r.x, r.z, r.ang, 1.3, 0.35); continue; } // ma własny model (scenki-krazy.js), zostaje tylko cień pod kołami
        if (r.wlasny) { this.under.put(r.x, r.z, r.ang, 1.3, 0.35); continue; } // Rysiek ma rower z paczki (jedenastka)
        (r.scooter ? this.scoot : this.cycle).put(r.x, r.z, r.ang, r.roll / r.size, r.scooter ? r.steer : r.crank, r.id, 1, L[Math.floor(r.seed * 97) % L.length], r.lean, r.size); this.under.put(r.x, r.z, r.ang, 1.3, 0.35);
      }
      this.cycle.flush(); this.scoot.flush();
    }
    this.under.flush();
    this.crowd.update();
    if (player && Math.hypot(player.x - this.near[0], player.z - this.near[1]) > 8) { this.near = [player.x, player.z]; this.idlers.refresh(player.x, player.z); }
    const st = [0, Math.PI / 2].map((a) => signalState((71 * Math.PI) / 180 + a, S.time)).join();
    if (st !== this.state) { this.state = st; this.lights.forEach(({ p, s, walk }, i) => { const q = signalState(p.a, S.time), on = walk ? (s === 0) === (q === 0) : s === q; this.lens.setColorAt(i, OFF[s][on ? 1 : 0]); }); this.lens.instanceColor.needsUpdate = true; }
  }
  // Czy gracz może zobaczyć ten punkt ulicy: stożek widzenia kamery z zapasem i zasłaniające budynki. Od tego zależy, gdzie coś może się pojawić lub zniknąć.
  visible(x, z, collision) {
    const C = this.crowd.pool.cam, dx = x - C.x, dz = z - C.z, d = Math.hypot(dx, dz); if (d < 45) return true; if (d > 1400) return false;
    if (C.ready && C.flat > 0.6) { const u = dx * C.fx + dz * C.fz, v = Math.abs(dz * C.fx - dx * C.fz); if (v > Math.max(0, u) * (C.k * 1.25 + 0.15) + 25) return false; }
    return C.y > 14 || !collision.hidden(C.x, C.z, x, z, C.y + 1.5);
  }
  // Głośność najbliższego ruchu, 0…1.
  loudness(x, z) { let s = 0; for (const c of this.sim.cars) { const d = Math.hypot(c.fx - x, c.fz - z); if (d < 60) s += (0.15 + c.v / 14) * (1 - d / 60) ** 2; } for (const t of this.sim.trams) { const d = Math.hypot(t.x - x, t.z - z); if (d < 80) s += (t.v / 10) * 1.6 * (1 - d / 80) ** 2; } return Math.min(1, s * 0.45); }
}
