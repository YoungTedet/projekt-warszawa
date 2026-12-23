import * as THREE from 'three';
import { Traffic, signalState, KINDS } from './traffic.js';
import { CAR_MODELS, TRAM_MODELS, vehicleMaterial } from './models.js';
import { Crowd } from '../people/crowd.js';
import { Idlers } from '../people/idlers.js';
import { readProps, PROP } from '../data/props.js';
import { worldUniforms } from '../world/shared.js';

const PAINT = ['#e4e5e6', '#e4e5e6', '#2b2d31', '#34373c', '#8d9195', '#b4b8bc', '#5d6268', '#9a2a2c', '#2f4f86', '#41608f', '#6d7a70', '#c9a24a'].map((c) => new THREE.Color(c)), WHITE = new THREE.Color('#fff');
const OFF = [['#123d1c', '#2dff74'], ['#4a3a08', '#ffc02e'], ['#4a0f0c', '#ff3526']].map((l) => l.map((c) => new THREE.Color(c)));

// Pokazuje stan z Traffic: pojazdy, plamy reflektorów, sygnalizatory i tłum.
export class TrafficView {
  constructor(scene, city, collision) {
    this.sim = new Traffic(city, { blocked: (x, z) => collision.hits(x, z, 0, 0.18, 1.7) });
    this.o = new THREE.Object3D(); this.group = new THREE.Group(); scene.add(this.group);
    const mat = vehicleMaterial(true), mesh = (g, n) => { const m = new THREE.InstancedMesh(g, mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; this.group.add(m); return m; };
    this.sets = [];
    for (const K of KINDS) CAR_MODELS[K.id].forEach((g, v, all) => { const list = this.sim.cars.filter((c) => c.kind === K && c.id % all.length === v); if (!list.length) return; const m = mesh(g, list.length); list.forEach((c, i) => m.setColorAt(i, K.id === 'bus' ? WHITE : PAINT[c.tint % PAINT.length])); this.sets.push({ list, m }); });
    const n = this.sim.trams.length; this.nose = mesh(TRAM_MODELS.nose, n * 2); this.mid = mesh(TRAM_MODELS.mid, n * 3);
    this.beam = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uLamps: worldUniforms.uLamps },
      vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 p; uniform float uLamps; void main(){ float d = length(p); gl_FragColor = vec4(vec3(1., 0.92, 0.75) * pow(max(0., 1. - d), 1.6) * smoothstep(-1., -0.2, p.x) * 0.4 * uLamps, 1.); }' }), this.sim.cars.length);
    this.beam.frustumCulled = false; this.beam.renderOrder = 5; this.group.add(this.beam);
    this.crowd = new Crowd(scene, this.sim.people); this.idlers = new Idlers(scene, city); this.near = [1e9, 1e9];
    // Soczewki sygnalizatorów: czerwona, żółta, zielona od góry.
    this.poles = Object.values(city.tiles).flatMap((t) => readProps(t.props)).filter((p) => p.type === PROP.SIGNAL);
    this.lens = new THREE.InstancedMesh(new THREE.CircleGeometry(0.095, 14).rotateY(-Math.PI / 2), new THREE.MeshBasicMaterial({ toneMapped: false }), this.poles.length * 3);
    this.poles.forEach((p, i) => [2.72, 3.0, 3.28].forEach((y, k) => { const o = this.o; o.position.set(p.x - Math.cos(p.a) * 0.112, y, p.z - Math.sin(p.a) * 0.112); o.rotation.set(0, -p.a, 0); o.scale.setScalar(1); o.updateMatrix(); this.lens.setMatrixAt(i * 3 + k, o.matrix); }));
    this.lens.computeBoundingSphere(); this.group.add(this.lens); this.state = '';
  }
  update(dt, player) {
    const S = this.sim, o = this.o; S.update(Math.min(dt, 0.1), player);
    let b = 0; this.beam.visible = worldUniforms.uLamps.value > 0;
    for (const { list, m } of this.sets) {
      list.forEach((c, i) => {
        const h = c.kind.length / 2, ca = Math.cos(c.ang), sa = Math.sin(c.ang); o.position.set(c.fx - ca * h, 0, c.fz - sa * h); o.rotation.set(0, -c.ang, 0); o.scale.setScalar(1); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
        if (this.beam.visible) { o.position.set(c.fx + ca * 6.2, 0, c.fz + sa * 6.2); o.scale.set(7.5, 1, 2.6); o.updateMatrix(); this.beam.setMatrixAt(b++, o.matrix); }
      });
      m.instanceMatrix.needsUpdate = true;
    }
    if (this.beam.visible) this.beam.instanceMatrix.needsUpdate = true;
    S.trams.forEach((t, i) => t.poses.forEach((q, k) => { o.position.set(q.x, 0, q.z); o.scale.setScalar(1); const end = k === 0 || k === 4; o.rotation.set(0, -q.ang + (k === 4 ? Math.PI : 0), 0); o.updateMatrix(); (end ? this.nose : this.mid).setMatrixAt(end ? i * 2 + (k ? 1 : 0) : i * 3 + k - 1, o.matrix); }));
    this.nose.instanceMatrix.needsUpdate = this.mid.instanceMatrix.needsUpdate = true;
    this.crowd.update();
    if (player && Math.hypot(player.x - this.near[0], player.z - this.near[1]) > 8) { this.near = [player.x, player.z]; this.idlers.refresh(player.x, player.z); }
    const st = [0, Math.PI / 2].map((a) => signalState((71 * Math.PI) / 180 + a, S.time)).join();
    if (st !== this.state) { this.state = st; this.poles.forEach((p, i) => { const s = signalState(p.a, S.time); for (let k = 0; k < 3; k++) this.lens.setColorAt(i * 3 + k, OFF[k][s === k ? 1 : 0]); }); this.lens.instanceColor.needsUpdate = true; }
  }
  // Głośność najbliższego ruchu, 0…1.
  loudness(x, z) { let s = 0; for (const c of this.sim.cars) { const d = Math.hypot(c.fx - x, c.fz - z); if (d < 60) s += (0.15 + c.v / 14) * (1 - d / 60) ** 2; } for (const t of this.sim.trams) { const d = Math.hypot(t.x - x, t.z - z); if (d < 80) s += (t.v / 10) * 1.6 * (1 - d / 80) ** 2; } return Math.min(1, s * 0.45); }
}
