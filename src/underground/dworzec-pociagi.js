// Pociągi na Dworcu Centralnym: zespół ekspresowy, skład z lokomotywą i zespół regionalny. Sylwetki i barwy w ogólnych zarysach ze zdjęć, znaki zmyślone. Ruch: dworzec-ruch.js.
import * as THREE from 'three';
import { Car, person, material, seeded, PARTS } from './metro-trains.js';
import { FLEET, WAY, BODY, SIDE, END, cars } from './dworzec-ruch.js';
import { Y, toWorld, toLocal } from './dworzec-plan.js';
import { HALL } from '../landmarks/dworzec-hala.js';

const HALF = BODY.half, FLOOR = BODY.floor, DW = 0.55;
// body: pasy ściany od dołu [górna krawędź, barwa]; drzwi: WAY w dworzec-ruch.js; nose: wysunięcie czoła; cut: pochylenie szyby czołowej.
const LOOK = {
  strzala: { body: [[1.5, 0x22458f], [1.62, 0xd9dde0], [2.0, 0xe4e6e7], [3.0, 0x151a24], [3.7, 0xe4e6e7]], door: 0xd4d8db, roof: 0xb9bdc0, mask: 0xe4e6e7, stripe: 0x22458f, seat: 0x30466e, len: 26.2, nose: 3.4 },
  wagon: { body: [[1.3, 0x3c4148], [1.75, 0xd5d8d9], [2.05, 0xd5d8d9], [3.0, 0x1d3f86], [3.2, 0xd5d8d9], [3.75, 0xc3c7c9]], door: 0xd9a21a, roof: 0x7e8387, mask: 0xd5d8d9, stripe: 0xc9402f, seat: 0x3a4d74, len: 26.2 },
  regio: { body: [[1.45, 0x2f7d3f], [1.7, 0xf0c22e], [2.05, 0xeff0ea], [3.0, 0x1a1e20], [3.65, 0xeff0ea]], door: 0xf0c22e, roof: 0xa4a7a4, mask: 0xf0c22e, stripe: 0x2f7d3f, seat: 0x3e6a4a, len: 21, nose: 1.5 },
};
const ROOF = 3.95, WIN = [2.12, 2.92];

// far = wersja dla wagonu dalej niż FAR metrów od gracza: te same burty, drzwi i dach, bez wnętrza i podwozia, a szyby są zwykłą ścianą w barwie oświetlonego wnętrza.
const FAR = 48, INSIDE = 0x5c5f5e;
function build(name, cab, seed, far = false) {
  const q = LOOK[name], k = new Car(), g = new Car(), r = seeded(seed), X = q.len / 2 - 0.35, x1 = cab ? X - q.nose : X, doors = WAY[cab ? `${name}Czolo` : name], gap = [], top = q.body.at(-1)[0];
  let a = -X; for (const d of doors) { gap.push([a, d - DW]); a = d + DW; } gap.push([a, x1]);
  for (const f of [-1, 1]) {
    const z = f * HALF;
    for (const [p, e] of gap) {
      if (e - p < 0.05) continue; const n = Math.max(0, Math.floor((e - p - 0.5) / 1.95)), w = (e - p) / Math.max(1, n), wins = n ? Array.from({ length: n }, (_, i) => [p + w * i + 0.28, p + w * (i + 1) - 0.28]) : []; let y = 0.85;
      for (const [h, c] of q.body) { if (n && h > WIN[0] && y < WIN[1]) { k.side(p, e, y, Math.min(h, WIN[0]), z, f, c); k.side(p, e, Math.max(y, WIN[1]), h, z, f, c); let b = p; for (const [s, t] of [...wins, [e, e]]) { k.side(b, s, Math.max(y, WIN[0]), Math.min(h, WIN[1]), z, f, c); b = t; } } else k.side(p, e, y, h, z, f, c); y = h; }
      for (const [s, t] of wins) if (far) k.side(s, t, WIN[0], WIN[1], z - f * 0.02, f, INSIDE, [0.35, 0, 0]); else g.side(s, t, WIN[0], WIN[1], z - f * 0.02, f, 0x7f8c92); if (far) continue;
      k.side(p, e, FLOOR, WIN[0], z - f * 0.1, -f, 0xc4c3bc); k.side(p, e, WIN[1], 3.3, z - f * 0.1, -f, 0xd8d6cc);
      if (n > 1) { k.box(p + 0.3, e - 0.3, 3.12, 3.24, Math.min(f * 1.28, f * 0.95), Math.max(f * 1.28, f * 0.95), 0x9a9c9c); for (let i = 0; i < n; i++) { const c = p + w * (i + 0.5); for (const o of [0.42, 0.95]) { k.box(c - 0.1, c + 0.02, FLOOR + 0.4, FLOOR + 1.15, Math.min(f * (o - 0.22), f * (o + 0.24)), Math.max(f * (o - 0.22), f * (o + 0.24)), PARTS.seat(q.seat)); k.box(c - 0.02, c + 0.46, FLOOR + 0.34, FLOOR + 0.46, Math.min(f * (o - 0.22), f * (o + 0.24)), Math.max(f * (o - 0.22), f * (o + 0.24)), PARTS.seat(q.seat)); if (r() < 0.3) person(k, c + 0.24, f * o, f, false, r); } } }
    }
    for (const d of doors) { k.side(d - DW, d + DW, 0.85, FLOOR, z, f, 0x35383b); k.side(d - DW, d + DW, 3.1, top, z, f, q.body.at(-1)[1]); k.box(d - 0.4, d + 0.4, 3.13, 3.17, Math.min(z, z + f * 0.03), Math.max(z, z + f * 0.03), 0xe8a33a, [0.8, 0, 0]);
      for (const o of [-1, 1]) { const p = o < 0 ? d - DW : d + 0.01, e = o < 0 ? d - 0.01 : d + DW, s = [0, o, f], zz = z + f * 0.012, w = [p + 0.1, e - 0.1]; k.side(p, e, FLOOR, 1.9, zz, f, q.door, s); k.side(p, w[0], 1.9, 2.9, zz, f, q.door, s); k.side(w[1], e, 1.9, 2.9, zz, f, q.door, s); k.side(p, e, 2.9, 3.1, zz, f, q.door, s); if (far) k.side(w[0], w[1], 1.9, 2.9, zz - f * 0.01, f, INSIDE, s); else { g.side(w[0], w[1], 1.9, 2.9, zz - f * 0.01, f, 0x7f8c92, s); k.side(p, e, FLOOR, 1.9, zz - f * 0.05, -f, 0xb9b8b0, s); } }
      k.box(d - DW, d + DW, 0.62, 0.7, Math.min(z, z + f * 0.17), Math.max(z, z + f * 0.17), 0x4b4e50); // stopień
    }
  }
  const arc = [[HALF, top], [1.32, top + 0.12], [1.0, ROOF - 0.04], [0.5, ROOF + 0.02], [0, ROOF + 0.03]]; for (const f of [-1, 1]) for (let i = 1; i < arc.length; i++) { const [z0, y0] = arc[i - 1], [z1, y1] = arc[i], l = Math.hypot(z1 - z0, y1 - y0); k.quad([[-X, y0, z0 * f], [x1, y0, z0 * f], [x1, y1, z1 * f], [-X, y1, z1 * f]], [0, (z0 - z1) / l, (f * (y1 - y0)) / l], q.roof); }
  for (const p of [-X * 0.55, X * 0.3]) k.box(p - 1.6, p + 1.6, ROOF - 0.05, ROOF + 0.2, -0.75, 0.75, 0x74787a);
  k.flat(-X, x1, -HALF, HALF, 0.85, -1, 0x1b1c1e); k.box(-X * 0.42, X * 0.42, 0.35, 0.85, -1.2, 1.2, 0x26282b); if (!far) for (const p of [-X * 0.72, X * 0.72]) bogie(k, p);
  k.flat(-X, x1, -1.3, 1.3, FLOOR, 1, PARTS.floorRail); k.flat(-X, x1, -1.3, 1.3, 3.32, -1, 0xd8d6cc, [0.3, 0, 0]); k.flat(-X + 0.3, x1 - 0.3, -0.14, 0.14, 3.3, -1, 0xfff6e4, [2, 0, 0]);
  shut(k, -X, -1, q, top); if (!cab) shut(k, X, 1, q, top); else nose(k, g, name, q, x1, X, top); return [k.geometry(), g.geometry()];
}
function bogie(k, p) { k.box(p - 1.7, p + 1.7, 0.35, 0.72, -1.08, 1.08, PARTS.bogie); for (const d of [-1.25, 1.25]) for (const z of [-0.78, 0.78]) k.box(p + d - 0.45, p + d + 0.45, 0.02, 0.92, z - 0.07, z + 0.07, PARTS.wheel); }
function shut(k, x, f, q, top) { k.end(x, -HALF, HALF, 0.85, top, f, q.body.at(-1)[1]); k.end(x, -1.1, 1.1, top, ROOF, f, q.roof); k.box(Math.min(x, x + f * 0.34), Math.max(x, x + f * 0.34), 1.0, 3.4, -0.75, 0.75, PARTS.bellows); }
// Czoło z przekrojów: [udział wysunięcia, dół, szyba, dach, połowa szerokości].
function nose(k, g, name, q, x0, x1, top) {
  const D = x1 - x0, fast = name === 'strzala', S = fast ? [[0, 0.55, 2.0, 3.05, ROOF, HALF], [0.35, 0.5, 2.0, 2.98, 3.62, 1.36], [0.66, 0.45, 1.85, 2.5, 2.85, 1.18], [0.9, 0.42, 1.4, 1.75, 1.9, 0.86], [1, 0.45, 1.05, 1.3, 1.42, 0.52]] : [[0, 0.55, 1.95, 3.1, ROOF, HALF], [0.5, 0.5, 1.95, 3.1, 3.85, 1.34], [0.82, 0.48, 1.9, 2.75, 3.35, 1.22], [1, 0.46, 1.7, 1.95, 2.1, 1.02]];
  const paint = (i, j) => (j === 0 ? (fast ? 0xe4e6e7 : q.mask) : j === 1 ? 0x12161c : q.mask);
  for (let i = 1; i < S.length; i++) { const A = S[i - 1], B = S[i], xa = x0 + D * A[0], xb = x0 + D * B[0]; for (const f of [-1, 1]) for (let j = 0; j < 3; j++) { const pinch = j === 2 ? [1, 0.55] : [1, 1], n = [A[5] - B[5], 0.02 + j * 0.1, xb - xa], l = Math.hypot(...n); k.quad([[xa, A[1 + j], f * A[5] * pinch[0]], [xb, B[1 + j], f * B[5] * pinch[0]], [xb, B[2 + j], f * B[5] * pinch[1]], [xa, A[2 + j], f * A[5] * pinch[1]]], [n[0] / l, n[1] / l, (f * n[2]) / l], paint(i, j)); }
    { const n = [A[4] - B[4], xb - xa], l = Math.hypot(...n); k.quad([[xa, A[4], -A[5] * 0.55], [xa, A[4], A[5] * 0.55], [xb, B[4], B[5] * 0.55], [xb, B[4], -B[5] * 0.55]], [n[0] / l, n[1] / l, 0], i === 1 ? q.roof : (fast ? i <= 3 : i <= 3) ? 0x12161c : q.mask); k.quad([[xa, A[1], -A[5]], [xa, A[1], A[5]], [xb, B[1], B[5]], [xb, B[1], -B[5]]], [0, -1, 0], 0x1b1c1e); } }
  const E = S.at(-1); for (let j = 0; j < 3; j++) k.end(x1, -E[5], E[5], E[1 + j], E[2 + j], 1, paint(0, j)); for (const f of [-1, 1]) { const w = fast ? 0.32 : 0.7; k.box(x1 - 0.02, x1 + 0.02, 1.08, 1.2, Math.min(f * (w - 0.1), f * (w + 0.12)), Math.max(f * (w - 0.1), f * (w + 0.12)), 0xffffff, [-1, 0, 0]); }
  k.box(x1 - 0.1, x1 + 0.25, 0.62, 0.86, -0.18, 0.18, 0x1a1a1c); k.end(x0 - 0.06, -1.3, 1.3, FLOOR, 3.3, -1, 0xbab8ae); if (fast) for (const f of [-1, 1]) k.side(x0, x0 + D * 0.3, 1.1, 1.5, f * (HALF + 0.004), f, q.stripe);
}
// Lokomotywa: kanciaste pudło z dwiema kabinami, żaluzje w burcie, pantograf.
function loco(seed) {
  const k = new Car(), g = new Car(), X = 18.6 / 2 - 0.35, body = 0x1d3f86, low = 0xd5d8d9, red = 0xc9402f; void seed;
  for (const f of [-1, 1]) { const z = f * HALF; k.side(-X + 1, X - 1, 0.85, 1.45, z, f, low); k.side(-X + 1, X - 1, 1.45, 1.6, z, f, red); k.side(-X + 1, X - 1, 1.6, 3.6, z, f, body); for (let i = -2; i <= 2; i++) k.side(i * 2.3 - 0.85, i * 2.3 + 0.85, 2.55, 3.3, z + f * 0.01, f, 0x3a4048); for (const e of [-1, 1]) { g.side(Math.min(e * (X - 1.3), e * (X - 2.3)), Math.max(e * (X - 1.3), e * (X - 2.3)), 2.2, 3.0, z + f * 0.01, f, 0x20262b); k.side(e * (X - 2.95) - 0.32, e * (X - 2.95) + 0.32, 1.2, 3.1, z + f * 0.012, f, 0x2c5ab0); } }
  for (const e of [-1, 1]) for (const [y0, y1, d0, d1, c] of [[0.55, 1.45, 0, 0, low], [1.45, 1.6, 0, 0, red], [1.6, 2.15, 0, 0.05, body], [2.15, 3.1, 0.05, 0.45, 0x14181d], [3.1, 3.6, 0.45, 0.75, body]]) { const x = (d) => e * (X - d); k.quad([[x(d0), y0, -1.15], [x(d0), y0, 1.15], [x(d1), y1, 1.15], [x(d1), y1, -1.15]], [e * 0.95, d1 > d0 ? 0.3 : 0, 0], c); for (const f of [-1, 1]) k.quad([[x(d0), y0, f * 1.15], [x(1), y0, f * HALF], [x(1), y1, f * HALF], [x(d1), y1, f * 1.15]], [e * 0.25, 0, f * 0.97], c === 0x14181d ? body : c); }
  for (const e of [-1, 1]) { for (const f of [-1, 1]) k.box(e * X - 0.02, e * X + 0.02, 1.2, 1.36, Math.min(f * 0.68, f * 0.92), Math.max(f * 0.68, f * 0.92), 0xffffff, e > 0 ? [-1, 0, 0] : [0, 0, 0]); k.box(Math.min(e * X, e * (X + 0.3)), Math.max(e * X, e * (X + 0.3)), 0.8, 1.0, -0.95, 0.95, 0x222427); }
  k.flat(-X + 0.7, X - 0.7, -HALF, HALF, 3.6, 1, 0x5e6366); k.box(-5, 5, 3.6, 3.9, -0.9, 0.9, 0x6c7174); k.flat(-X, X, -HALF, HALF, 0.55, -1, 0x1b1c1e); k.box(-2.4, 2.4, 0.3, 0.85, -1.2, 1.2, 0x26282b); for (const p of [-X * 0.62, X * 0.62]) bogie(k, p);
  const bar = (xa, ya, xb, yb) => { for (const z of [-0.5, 0.5]) k.quad([[xa, ya, z - 0.03], [xb, yb, z - 0.03], [xb, yb, z + 0.03], [xa, ya, z + 0.03]], [0, 1, 0], 0x2a2c2e); }; bar(4.2, 3.95, 6.3, 4.45); bar(6.3, 4.45, 4.8, 5.0); k.box(4.65, 4.95, 5.0, 5.04, -0.8, 0.8, 0x2a2c2e);
  return [k.geometry(), g.geometry()];
}

// [bliski, daleki] model każdego wagonu; lokomotywa nie ma wnętrza, więc wystarcza jej jeden.
const both = (...a) => [build(...a), build(...a, true)];
const MODELS = { strzala: () => both('strzala', false, 41), strzalaCzolo: () => both('strzala', true, 97), wagon: () => both('wagon', false, 131), lokomotywa: () => [loco(7)], regio: () => both('regio', false, 171), regioCzolo: () => both('regio', true, 211) };

export class Consists {
  constructor(group) {
    this.sets = {}; const solid = material(false), glass = material(true); const most = {}; for (const f of Object.values(FLEET)) for (const [n] of f.cars) most[n] = (most[n] ?? 0) + 1;
    for (const name in MODELS) MODELS[name]().forEach((geos, far) => { this.sets[far ? `${name} daleki` : name] = geos.map((geo, i) => { if (!geo.index.count) return null; const n = most[name] * 8, run = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); run.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aRun', run); const o = new THREE.InstancedMesh(geo, i ? glass : solid, n); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.frustumCulled = false; o.count = 0; o.visible = false; o.renderOrder = i ? 3 : 0; o.name = `dworzec ${name}${far ? ' daleki' : ''}`; o.matrixAutoUpdate = false; group.add(o); return o; }).filter(Boolean); });
    this.m = new THREE.Matrix4(); this.list = []; this.far = FAR;
  }
  update(sim, me) {
    const used = {}; for (const n in this.sets) used[n] = 0; const [mu, mv] = toLocal(me.x, me.z);
    for (const q of sim.trains) if (q.on) for (const c of cars(q, this.list)) {
      if (c.u + c.len / 2 < END[0] || c.u - c.len / 2 > END[1]) continue; // za ścianą tunelu
      const away = Math.hypot(Math.max(0, Math.abs(c.u - mu) - c.len / 2), c.v - mv) > this.far, name = away && this.sets[`${c.model} daleki`] ? `${c.model} daleki` : c.model;
      const [x, z] = toWorld(c.u, c.v), dx = c.du * HALL.c - c.dv * HALL.s, dz = c.du * HALL.s + c.dv * HALL.c, set = this.sets[name], j = used[name]++, plus = SIDE[q.tor] * c.f > 0; this.m.set(dx, 0, -dz, x, 0, 1, 0, Y.rail, dz, 0, dx, z, 0, 0, 0, 1);
      for (const o of set) { o.setMatrixAt(j, this.m); o.geometry.attributes.aRun.setXYZ(j, plus ? 0 : q.door, plus ? q.door : 0, c.head ? 1 : -1); }
    }
    for (const n in this.sets) for (const o of this.sets[n]) { o.visible = used[n] > 0; if (!o.visible) continue; o.count = used[n]; o.instanceMatrix.needsUpdate = true; o.geometry.attributes.aRun.needsUpdate = true; }
  }
}
