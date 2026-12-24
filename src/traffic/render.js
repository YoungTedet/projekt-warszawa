import * as THREE from 'three';
import { Traffic, signalState, carBodies } from './traffic.js';
import { buildBus, buildTram, buildBikes, buildRiders } from './models.js';
import { CarFleet, PAINTS } from '../world/cars.js';
import { pool, contactPool } from '../world/vehicle.js';
import { Crowd } from '../people/crowd.js';
import { Idlers } from '../people/idlers.js';
import { readProps, signalLenses, PROP } from '../data/props.js';
import { worldUniforms } from '../world/shared.js';

const BIKE_PAINT = ['#1c1d1f', '#23466e', '#8d1f1c', '#c9cbc8', '#2e5a43'].map((c) => new THREE.Color(c)), SCOOTER_PAINT = ['#3f9d3a', '#d8c21a', '#1f8f8a', '#2b2d30'].map((c) => new THREE.Color(c)), FAR = 420;
const OFF = [['#123d1c', '#2dff74'], ['#4a3a08', '#ffc02e'], ['#4a0f0c', '#ff3526']].map((l) => l.map((c) => new THREE.Color(c)));

// Pokazuje stan z Traffic: pojazdy, plamy reflektorów, sygnalizatory i tłum.
export class TrafficView {
  constructor(scene, city, collision) {
    this.sim = new Traffic(city, { blocked: (x, z) => collision.hits(x, z, 0, 0.18, 1.7) });
    this.o = new THREE.Object3D(); this.group = new THREE.Group(); scene.add(this.group);
    // Auta korzystają z tego samego stada co zaparkowane; autobusy, tramwaje i rowery mają własne pule.
    const S = this.sim; this.buses = S.cars.filter((c) => c.kind.id === 'bus'); this.fleet = new CarFleet(this.group);
    this.fleet.add(S.cars.filter((c) => c.kind.id !== 'bus').map((c) => ({ sim: c, type: c.kind.id, color: c.kind.id === 'taxi' ? PAINTS[[0, 0, 25, 60, 45][c.id % 5]] : PAINTS[(c.tint * 13) % PAINTS.length], seed: (c.tint * 5) % 1024, x: 1e6, z: 0, a: 0, lit: 1 })));
    this.later = [() => { this.busParts = buildBus().map((b) => this.pool(b.geometry, b.material, this.buses.length)); }, () => { const T = buildTram(), n = S.trams.length; this.nose = this.pool(T.nose.geometry, T.nose.material, n * 2); this.mid = this.pool(T.mid.geometry, T.mid.material, n * 3); this.panto = this.pool(T.panto, T.mid.material, n); },
      () => { const B = buildBikes(), R = buildRiders(), n = S.bikes.length; if (!n) return; this.cycle = this.pool(B.bike, B.material, n, { colors: true }); this.scoot = this.pool(B.scooter, B.material, n, { colors: true });
        const g = R.geometry, d = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); d.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iPose', d); const m = new THREE.InstancedMesh(g, R.material, n); m.customDepthMaterial = R.depth; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.riders = m; this.group.add(m); }];
    this.under = contactPool(this.buses.length * 2 + S.trams.length * 5 + S.bikes.length); this.group.add(this.under);
    this.beam = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uLamps: worldUniforms.uLamps },
      vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 p; uniform float uLamps; void main(){ // dwa stożki świateł mijania; tylna część plamy (x < −0,72) to czerwona poświata za autem
        float u = p.x + 0.45, s = 0.; for (int i = -1; i < 2; i += 2) { float v = p.y - float(i) * 0.26; s += exp(-v * v / (0.02 + 0.10 * max(u, 0.))) * smoothstep(0.0, 0.18, u) * smoothstep(1.45, 0.25, u); }
        vec3 c = vec3(1., 0.95, 0.84) * s * 0.42 + vec3(1., 0.06, 0.03) * exp(-pow((p.x + 0.86) / 0.07, 2.) - p.y * p.y * 7.) * 0.30; gl_FragColor = vec4(c * uLamps * smoothstep(1., 0.8, abs(p.y)), 1.); }` }), this.sim.cars.length);
    this.beam.frustumCulled = false; this.beam.renderOrder = 5; this.group.add(this.beam);
    this.crowd = new Crowd(scene, this.sim.people); this.idlers = new Idlers(scene, city, collision); this.near = [1e9, 1e9];
    // Soczewki sygnalizatorów: czerwona, żółta, zielona od góry.
    this.lights = Object.values(city.tiles).flatMap((t) => readProps(t.props)).filter((p) => p.type === PROP.SIGNAL || p.type === PROP.PEDSIG).flatMap((p) => signalLenses(p).map((l) => ({ ...l, p, walk: p.type === PROP.PEDSIG })));
    this.lens = new THREE.InstancedMesh(new THREE.CircleGeometry(0.095, 14).rotateY(-Math.PI / 2), new THREE.MeshBasicMaterial({ toneMapped: false }), this.lights.length);
    this.lights.forEach(({ p, v, y, r }, i) => { const o = this.o, c = Math.cos(p.a), q = Math.sin(p.a); o.position.set(p.x - c * 0.112 - q * v, y, p.z - q * 0.112 + c * v); o.rotation.set(0, -p.a, 0); o.scale.setScalar(r / 0.095); o.updateMatrix(); this.lens.setMatrixAt(i, o.matrix); });
    this.lens.computeBoundingSphere(); this.group.add(this.lens); this.state = '';
  }
  pool(g, m, n, o) { const p = pool(g, m, n, o); p.matrixAutoUpdate = false; this.group.add(p); return p; }
  update(dt, player) {
    const S = this.sim, o = this.o; S.update(Math.min(dt, 0.1), player); this.later.shift()?.(); // modele powstają po jednym na klatkę
    const px = player?.x ?? 0, py = player?.y ?? 0, pz = player?.z ?? 0; let b = 0; this.beam.visible = worldUniforms.uLamps.value > 0; this.under.count = 0;
    for (const f of this.fleet.cars) { const c = f.sim, h = c.kind.length / 2; f.x = c.fx - Math.cos(c.ang) * h; f.z = c.fz - Math.sin(c.ang) * h; f.a = c.ang; f.roll = c.roll; f.steer = c.steer; f.lit = 1 + c.brake; }
    this.fleet.refresh(px, py, pz);
    if (this.beam.visible) { for (const c of S.cars) { if (Math.hypot(c.fx - px, c.fz - pz) > FAR) continue; const L = c.kind.length, ca = Math.cos(c.ang), sa = Math.sin(c.ang), half = (L + 9) / 1.27, m = (half * 0.45 - 0.2); o.position.set(c.fx + ca * m, 0, c.fz + sa * m); o.rotation.set(0, -c.ang, 0); o.scale.set(half, 1, 2.6); o.updateMatrix(); this.beam.setMatrixAt(b++, o.matrix); } this.beam.count = b; this.beam.instanceMatrix.needsUpdate = true; }
    if (this.busParts) { this.busParts.forEach((m) => { m.count = 0; }); this.buses.forEach((c, i) => carBodies(c).forEach((q, k) => { this.busParts[k].put(q.x, q.z, q.ang, c.roll * 0.667, k ? 0 : c.steer, 8 + i * 2 % 8 + (i % 2) + i * 16, 1 + c.brake); this.under.put(q.x, q.z, q.ang, q.L, q.W); })); this.busParts.forEach((m) => m.flush()); }
    if (this.nose) {
      this.nose.count = this.mid.count = this.panto.count = 0;
      S.trams.forEach((t, i) => t.poses.forEach((q, k) => { const end = k === 0 || k === 4; (end ? this.nose : this.mid).put(q.x, q.z, q.ang + (k === 4 ? Math.PI : 0), t.s / 0.3, 0, (i % 8) + 16 * i + 256 * (end ? 0 : k), k === 4 ? 0.4 : 1); if (k === 2) this.panto.put(q.x, q.z, q.ang, 0, 0, 0, 0); this.under.put(q.x, q.z, q.ang, 6.2, 2.4); }));
      this.nose.flush(); this.mid.flush(); this.panto.flush();
    }
    if (this.riders) {
      this.cycle.count = this.scoot.count = 0; const pose = this.riders.geometry.attributes.iPose, e = this.riders.instanceMatrix; let n = 0;
      for (const r of S.bikes) {
        if (Math.hypot(r.x - px, r.z - pz) > FAR) continue; const ca = Math.cos(r.ang), sa = Math.sin(r.ang), L = r.scooter ? SCOOTER_PAINT : BIKE_PAINT;
        (r.scooter ? this.scoot : this.cycle).put(r.x, r.z, r.ang, r.roll, r.scooter ? r.steer : r.crank, r.id, 1, L[Math.floor(r.seed * 97) % L.length]); this.under.put(r.x, r.z, r.ang, 1.3, 0.35);
        e.array.set([ca, 0, sa, 0, 0, 1, 0, 0, -sa, 0, ca, 0, r.x, 0, r.z, 1], n * 16); pose.setXY(n++, r.scooter ? -1 : r.v < 0.25 ? -2 : r.crank / 6.2831853, r.seed);
      }
      this.riders.count = n; this.riders.visible = n > 0; e.needsUpdate = pose.needsUpdate = true; this.cycle.flush(); this.scoot.flush();
    }
    this.under.flush();
    this.crowd.update();
    if (player && Math.hypot(player.x - this.near[0], player.z - this.near[1]) > 8) { this.near = [player.x, player.z]; this.idlers.refresh(player.x, player.z); }
    const st = [0, Math.PI / 2].map((a) => signalState((71 * Math.PI) / 180 + a, S.time)).join();
    if (st !== this.state) { this.state = st; this.lights.forEach(({ p, s, walk }, i) => { const q = signalState(p.a, S.time), on = walk ? (s === 0) === (q === 0) : s === q; this.lens.setColorAt(i, OFF[s][on ? 1 : 0]); }); this.lens.instanceColor.needsUpdate = true; }
  }
  // Głośność najbliższego ruchu, 0…1.
  loudness(x, z) { let s = 0; for (const c of this.sim.cars) { const d = Math.hypot(c.fx - x, c.fz - z); if (d < 60) s += (0.15 + c.v / 14) * (1 - d / 60) ** 2; } for (const t of this.sim.trams) { const d = Math.hypot(t.x - x, t.z - z); if (d < 80) s += (t.v / 10) * 1.6 * (1 - d / 80) ** 2; } return Math.min(1, s * 0.45); }
}
