// Co z miasta widać z hali Dworca Centralnego i z galerii pod nią: tylko to, co leży za szybami, za drzwiami albo za otworem schodów.
// Każde okno daje ostrosłup widzenia; siatka, której bryła w całości leży poza nimi, nie rysuje się. Rachunek jest z zapasem i nie zgaduje: ostrosłup
// obejmuje wszystkie położenia oka w promieniu SLACK, a przy samej szybie (bliżej niż SLACK) okno pokazuje wszystko, więc przy przejściu nic nie wyskakuje.
// Cienie zostają: siatki znikają tylko z obrazu, a do mapy cieni wracają (patrz `Windows.hook`).
import * as THREE from 'three';
import { toWorld, toLocal, soffit, U0, U1, V1, GLASS0, DOORS, KASY, PIT } from '../landmarks/dworzec-hala.js';

export const SLACK = 0.7;
const STEP = 0.3, TURN = Math.cos((4 * Math.PI) / 180), MARGIN = 9; // ruch i obrót, po których liczymy od nowa; zapas kadru w stopniach
const BODY = { u0: -56, u1: 59, v: 27.5, y: 17 }; // hala razem z lokalami i wiatrołapami: jej wnętrza nie sprawdzamy
const P = (u, v, y) => { const [x, z] = toWorld(u, v); return [x, y, z]; };
const PANES = [-1, 1].map((s) => [P(U0, s * V1, GLASS0), P(U1, s * V1, GLASS0), P(U1, s * V1, soffit(V1)), P(U0, s * V1, soffit(V1))]);
const GATES = DOORS.map(({ u, s, w }) => [P(u - w - 0.2, s * 23.6, -0.1), P(u + w + 0.2, s * 23.6, -0.1), P(u + w + 0.2, s * 23.6, GLASS0 + 0.1), P(u - w - 0.2, s * 23.6, GLASS0 + 0.1)]);
for (const [a, b] of [[-21.2, KASY.v0 + 0.2], [KASY.v1 - 0.2, 21.2]]) GATES.push([P(U1, a, -0.1), P(U1, b, -0.1), P(U1, b, GLASS0 + 0.1), P(U1, a, GLASS0 + 0.1)]); // wschodnie wyjścia po obu stronach kas
const HOLE = [P(PIT.u1 - 0.6, PIT.v - 8.2, 0), P(PIT.u0 + 0.9, PIT.v - 8.2, 0), P(PIT.u0 + 0.9, PIT.v + 8.2, 0), P(PIT.u1 - 0.6, PIT.v + 8.2, 0)];

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(...a);
// Płaszczyzny [nx, ny, nz, d] ostrosłupa za oknem; punkt jest w środku, gdy n·p + d ≥ 0. Pusta lista: oko przy samej szybie, widać wszystko.
export function cone(eye, win, slack = SLACK) {
  const mid = mul(win.reduce(add), 1 / win.length); let n = cross(sub(win[1], win[0]), sub(win[2], win[0])); n = mul(n, 1 / len(n)); if (dot(n, sub(win[0], eye)) < 0) n = mul(n, -1);
  if (dot(n, sub(win[0], eye)) <= slack) return []; const out = [[...n, -dot(n, win[0])]];
  win.forEach((a, i) => {
    const b = win[(i + 1) % win.length], d = mul(sub(b, a), 1 / len(sub(b, a))), flat = (v) => sub(v, mul(d, dot(v, d))), e = flat(sub(eye, a)), L = len(e); if (L <= slack) return;
    const to = mul(e, 1 / L), c = flat(sub(mid, a)); let p = sub(c, mul(to, dot(c, to))); p = mul(p, 1 / (len(p) || 1));
    const s = slack / L, m = add(mul(p, Math.sqrt(1 - s * s)), mul(to, -s)); out.push([...m, -dot(m, a)]); // styczna do kuli wokół oka
  });
  return out;
}
// Gdzie jest oko: 'hala', 'galeria' (pod halą, poza schodami) albo null. `below` = kamera stoi w galerii dworca.
export function room(x, y, z, below) {
  const [u, v] = toLocal(x, z); if (y > 0.2 && y < soffit(v) && u > U0 && u < U1 && Math.abs(v) < V1) return 'hala';
  return y <= 0.2 && below ? 'galeria' : null;
}
const ballIn = (planes, x, y, z, r) => planes.every((q) => q[0] * x + q[1] * y + q[2] * z + q[3] >= -r);
const boxIn = (planes, b) => planes.every((q) => q[0] * (q[0] > 0 ? b.max.x : b.min.x) + q[1] * (q[1] > 0 ? b.max.y : b.min.y) + q[2] * (q[2] > 0 ? b.max.z : b.min.z) + q[3] >= 0);

export class Windows {
  constructor(scene) { this.scene = scene; this.on = false; this.list = []; this.known = new WeakMap(); this.wait = []; this.hidden = []; this.masks = []; this.stamp = 0; this.at = null; this.cam = new THREE.PerspectiveCamera(); this.f = new THREE.Frustum(); this.m = new THREE.Matrix4(); this.look = new THREE.Vector3(); }
  // Siatki chowamy po wejściu w render(), a oddajemy tuż przed cieniami, które three liczy już po zebraniu listy obrazu. Dopiero po World.gather(): wcześniej World.admit() sam chowa siatki maską warstw.
  hook() {
    const { scene } = this, before = scene.onBeforeRender; this.ready = true;
    scene.onBeforeRender = (r, ...a) => {
      before.call(scene, r, ...a); if (!this.armed) return; this.armed = false;
      if (!this.sm) { const sm = (this.sm = r.shadowMap), draw = sm.render; sm.render = (...q) => { this.give(); return draw.apply(sm, q); }; }
      for (const o of this.hidden) { this.masks.push(o.layers.mask); o.layers.mask = 0; }
    };
  }
  give() { for (let i = 0; i < this.masks.length; i++) this.hidden[i].layers.mask = this.masks[i]; this.masks.length = 0; }
  // Pudełka siatek miasta liczymy raz, po trochu; siatka bez pudełka po prostu się rysuje.
  learn(ms = 1.5) {
    const kids = this.scene.children; if (!this.wait.length && (this.kids !== kids.length || this.tick++ > 300)) {
      this.kids = kids.length; this.tick = 0; const list = []; for (const c of kids) if (!c.userData.place && !c.isLight) c.traverse((o) => { if (o.isMesh && o.frustumCulled && !o.isSkinnedMesh && o.layers.mask & 1) (this.known.has(o) ? list : this.wait).push(o); }); this.list = list; this.stamp++;
    }
    const t = performance.now(); while (this.wait.length && performance.now() - t < ms) {
      const o = this.wait.pop(), g = o.geometry, b = new THREE.Box3(), a = g.attributes.position; if (!a) continue; o.updateWorldMatrix(true, false);
      if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); o.boundingSphere.getBoundingBox(b); }
      else if (g.isInstancedBufferGeometry || (!a.array?.length && !g.boundingBox)) { if (!g.boundingSphere) continue; g.boundingSphere.getBoundingBox(b); }
      else { if (!g.boundingBox) g.computeBoundingBox(); b.copy(g.boundingBox); }
      if (b.isEmpty() || !Number.isFinite(b.max.x + b.min.x + b.max.y)) continue; b.applyMatrix4(o.matrixWorld).expandByScalar(0.5); this.known.set(o, b); this.list.push(o); if (!this.wait.length) this.stamp++;
    }
  }
  // Raz na klatkę, po ustawieniu kamery. Zwraca true, gdy widok przez okna się zmienił.
  update(camera, below) {
    if (!this.ready) this.hook(); this.learn(); const { x, y, z } = camera.position, where = room(x, y, z, below); if (!where) { const was = this.on; this.on = this.armed = false; this.hidden = []; this.at = null; return was; }
    camera.getWorldDirection(this.look); const a = this.at;
    if (a && a.where === where && a.n === this.stamp && a.fov === camera.fov && a.aspect === camera.aspect && Math.hypot(x - a.x, y - a.y, z - a.z) < STEP && this.look.dot(a.look) > TURN) { this.armed = true; return false; }
    this.at = { where, x, y, z, n: this.stamp, fov: camera.fov, aspect: camera.aspect, look: this.look.clone() }; this.on = true;
    // Okno poza kadrem (z zapasem) odpada od razu.
    const C = this.cam, k = (MARGIN * Math.PI) / 180, h = (camera.fov * Math.PI) / 360, w = Math.atan(Math.tan(h) * camera.aspect), H = Math.min(1.45, h + k), W = Math.min(1.45, w + k); C.fov = (H * 360) / Math.PI; C.aspect = Math.tan(W) / Math.tan(H); C.near = 0.05; C.far = 9000; C.updateProjectionMatrix();
    C.position.copy(camera.position); C.quaternion.copy(camera.quaternion); C.updateMatrixWorld(); this.f.setFromProjectionMatrix(this.m.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse));
    const inFrame = (win) => this.f.planes.every((p) => win.some((q) => p.normal.x * q[0] + p.normal.y * q[1] + p.normal.z * q[2] + p.constant > -SLACK)), eye = [x, y, z], open = (l) => l.map((win) => [win, cone(eye, win)]).filter(([win, c]) => !c.length || inFrame(win)).map((q) => q[1]);
    this.hole = where === 'galeria' ? open([HOLE])[0] ?? null : []; this.panes = this.hole ? open([...PANES, ...GATES]) : [];
    this.hidden = this.list.filter((o) => !this.box(this.known.get(o))); this.armed = true; return true;
  }
  box(b) {
    if (!this.hole || !boxIn(this.hole, b)) return false; if (this.panes.some((p) => boxIn(p, b))) return true;
    const x = (b.min.x + b.max.x) / 2, z = (b.min.z + b.max.z) / 2, r = Math.hypot(b.max.x - x, b.max.z - z); return this.inside(x, b.min.y, z, r);
  }
  inside(x, y, z, r) { const [u, v] = toLocal(x, z); return y < BODY.y && u > BODY.u0 - r && u < BODY.u1 + r && Math.abs(v) < BODY.v + r; }
  // Kula (środek, promień): dla pul drzew, aut i ludzi. Pod ziemią zawsze true.
  ball(x, y, z, r) { return !this.on || y + r < -0.5 || (!!this.hole && ballIn(this.hole, x, y, z, r) && (this.inside(x, y - r, z, r) || this.panes.some((p) => ballIn(p, x, y, z, r)))); }
}
