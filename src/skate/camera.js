// Kamera za deską. Bez three.js, więc tester sprawdza, że nie wchodzi w ściany ani pnie i nie szarpie.
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), near = (dt, w) => 1 - Math.exp(-dt * w), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const CAM = { height: 1.02, pitch: -0.13, dist: 2.75, perSpeed: 0.17, side: 0.32, clear: 0.62, turn: 3.4, accel: 16, radius: 0.18, fov: 62 };

// Pnie drzew w siatce 8 m; drzewa nie mają kolizji, więc kamera omija je sama.
export function trunks(tiles) { const g = new Map(); for (const t of Object.values(tiles)) for (let i = 0; i + 1 < t.trees.length; i += 2) { const x = t.trees[i] / 100, z = t.trees[i + 1] / 100, k = Math.floor(x / 8) * 4099 + Math.floor(z / 8); if (!g.has(k)) g.set(k, []); g.get(k).push(x, z); } return g; }

export class SkateCam {
  constructor(world, trees = new Map()) { this.world = world; this.trees = trees; this.yaw = 0; this.bok = 0; /* najmniejsze przesunięcie w bok (m): jazda za skaterem, którego gracz nie może zasłaniać */ this.reset({ x: 0, y: 0, z: 0, dir: 0 }); }
  reset(s) { this.face = this.yaw = s.dir; this.rate = 0; this.y = s.y; this.dist = 2.2; this.side = CAM.side; this.want = 1; this.hold = 0; this.pitch = CAM.pitch; this.push = [0, 0]; this.fov = CAM.fov; this.look = 0; this.up = 0; this.see = 1; this.lift = 0; this.sink = 0; this.duck = 0; this.esc = 0; }
  // user = { yaw, pitch, calm }: rozglądanie myszą w sterowaniu prostym; calm = mysz odpoczywa
  update(s, dt, user = null) {
    const W = this.world, C = CAM; if (dt <= 0) dt = 1e-3;
    // Kierunek: po nagłym odwróceniu (zjazd tyłem, lot z quartera) kamera chwilę czeka, a potem obchodzi rampę płynnym łukiem.
    if (Math.abs(wrap(s.dir - this.face)) > 1.9) { this.hold += dt; if (this.hold > (s.state === 'air' ? 9 : 0.3)) { this.face = s.dir; this.hold = 0; } } else { this.hold = 0; if (s.state !== 'bail') this.face = s.dir; }
    if (!user || user.calm) {
      const e = wrap(this.face - s.lean * 0.1 - this.yaw), goal = clamp(e * (1.5 + Math.min(3.4, s.v * 0.62)), -C.turn, C.turn); this.rate += clamp(goal - this.rate, -C.accel * dt, C.accel * dt); this.yaw += this.rate * dt;
      const ramp = clamp(s.pitch, -0.35, 0.35) * 0.22; this.pitch += (C.pitch + ramp - this.pitch) * near(dt, 2.2);
    } else { this.yaw = user.yaw; this.pitch = user.pitch; this.rate = 0; }
    const drop = s.state === 'air' && s.vy < 0; this.y += (s.y - this.y) * near(dt, s.state === 'air' ? (drop ? 4 - s.vy * 2.2 : 4) : 9); this.y = clamp(this.y, s.y - 1.1, s.y + 0.55); // w opadaniu kamera nadąża, żeby jeździec nie uciekł pod kadr
    // Jeździec schodzi z osi ekranu na drugą stronę niż przeszkoda, żeby jej nie zasłaniał.
    if ((this.look -= dt) <= 0) { this.look = 0.12; const o = s.state === 'roll' ? s.ahead() : null; this.gap = o ? C.clear : C.side; if (o && Math.abs(o.side) > 0.3) this.want = Math.sign(o.side); else if (s.state === 'grind') this.gap = 0.5; }
    const pitch = Math.min(0.35, this.pitch), rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw); let hy = this.y + C.height + this.bok * 0.3, sd = this.want * Math.max(this.gap, this.bok);
    while (Math.abs(sd) > 0.05 && [0.5, 1].some((q) => W.hits(s.x + rx * sd * 1.3 * q, s.z + rz * sd * 1.3 * q, hy - 0.25, C.radius, 0.5))) sd *= 0.6; this.side += (sd - this.side) * near(dt, 3.2);
    if (W.hits(s.x + rx * this.side, s.z + rz * this.side, hy - 0.2, C.radius, 0.4)) this.side = sd;
    const hx = s.x + rx * this.side, hz = s.z + rz * this.side, cp = Math.cos(pitch), dx = Math.sin(this.yaw) * cp, dy = -Math.sin(pitch), dz = Math.cos(this.yaw) * cp, want = C.dist + Math.min(1.5, s.v * C.perSpeed) + Math.min(0.8, Math.max(0, s.y - this.y) * 0.7);
    let free = 0; const bad = (d, h = hy) => W.hits(hx + dx * d, hz + dz * d, Math.max(s.y < -0.3 ? -99 : 0, h + dy * d - 0.2), C.radius, 0.4), room = (h) => { let q = 0.3; while (q < want && !bad(q + 0.2, h)) q += 0.15; return Math.min(q, want); };
    free = room(hy); let duck = 0; if (free < want - 0.2 && s.y < -0.3) for (const h of [s.y + 1, s.y + 0.75]) if (h < hy) { const q = room(h); if (q > free + 0.2) { free = q; duck = hy - h; } } // nadproże: niżej jest więcej miejsca
    this.duck += (duck - this.duck) * near(dt, duck > this.duck ? 18 : 3); hy -= this.duck;
    this.dist += (free - this.dist) * (free < this.dist ? near(dt, 22) : near(dt, 3)); if (this.dist > free && bad(this.dist)) this.dist = free;
    this.up += ((this.dist < 1.5 ? (1.5 - this.dist) * 0.55 : 0) - this.up) * near(dt, 5); // przyparta do ściany patrzy z góry, zamiast zaglądać w plecy
    let x = hx + dx * this.dist, z = hz + dz * this.dist, px = 0, pz = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = this.trees.get((Math.floor(x / 8) + i) * 4099 + Math.floor(z / 8) + j); if (l) for (let q = 0; q < l.length; q += 2) { const ex = x - l[q], ez = z - l[q + 1], d = Math.hypot(ex, ez); if (d < 1.1) { const along = ex * rx + ez * rz, k = (1.1 - d) * (Math.sign(along) || 1); px += rx * k; pz += rz * k; } } }
    this.push[0] += (px - this.push[0]) * near(dt, 9); this.push[1] += (pz - this.push[1]) * near(dt, 9); const nx = x + this.push[0], nz = z + this.push[1]; let y = hy + dy * this.dist + this.up; if (!W.hits(nx, nz, y - 0.2, C.radius, 0.4)) { x = nx; z = nz; }
    // Jeźdźca musi być widać: murek, balustrada albo ściana między nim a kamerą przyciąga ją bliżej i wyżej, a w ciasnym zejściu obraca w stronę wolnego miejsca.
    const free2 = (a, y1 = y) => { // jaka część drogi do kamery (obróconej o kąt a) jest wolna; próbki gęściej niż dwa promienie, żeby nie przeskoczyć cienkiej ściany
      const ex = (x - s.x) * Math.cos(a) + (z - s.z) * Math.sin(a), ez = (z - s.z) * Math.cos(a) - (x - s.x) * Math.sin(a), Y = s.y + 1.1, n = Math.min(40, Math.ceil(Math.hypot(ex, ez) / 0.15)) || 1;
      for (let k = 1; k <= n; k++) if (W.hits(s.x + (ex * k) / n, s.z + (ez * k) / n, Y + ((y1 - Y) * k) / n - 0.06, 0.08, 0.12, 0, 0)) return (k - 1) / n; return 1;
    };
    let see = free2(0), sink = 0, esc = 0; if (see < 1 && s.y < -0.3) { const l = Math.max(s.y + 0.8, W.floor(x, z, Math.max(s.y + 0.5, y)) + 0.35), q = l < y ? free2(0, l) : 0; if (q > see + 0.05) { see = q; sink = y - l; } } // pod nadprożem kamera schodzi niżej, zamiast wpadać na plecy
    this.sink += (sink - this.sink) * near(dt, sink > this.sink ? 14 : 3); y -= this.sink;
    if (see < 1 && (!user || user.calm)) { const l = free2(0.6), r = free2(-0.6); if (Math.max(l, r) > see + 0.1) esc = l > r ? 1.6 : -1.6; }
    this.esc += (esc - this.esc) * near(dt, 4); this.yaw += (clamp(this.rate + this.esc, -C.turn, C.turn) - this.rate) * dt; // wygładzone, żeby kamera nie drgała na granicy zasłonięcia
    this.see += (Math.max(0.12, see) - this.see) * near(dt, see < this.see ? 14 : 3); x = s.x + (x - s.x) * this.see; z = s.z + (z - s.z) * this.see;
    this.lift += ((1 - this.see) * 0.9 - this.lift) * near(dt, 6); y += this.lift;
    // Ostatnia straż: gdyby punkt i tak wypadł w bryle, kamera podjeżdża po promieniu do głowy jeźdźca.
    for (let k = 1; k <= 8 && W.hits(x, z, y - 0.12, 0.12, 0.24); k++) { const q = k / 8; x += (s.x - x) * q; z += (s.z - z) * q; y += (s.y + 1.75 - y) * q; }
    // Na schodach pod ziemię kamera schodzi za deską i zostaje pod stropem, a nad stopniami, które ma za sobą.
    const top = s.y < -0.3 && W.under ? Math.min(W.under.ceil(s.x, s.z, s.y), W.under.ceil(x, z, y - 0.6)) - 0.25 : Infinity;
    y = Math.max(Math.min(0.25, s.y + 0.85), Math.min(y, top), W.floor(x, z, Math.max(s.y + 0.5, y)) + 0.3); this.fov += (C.fov + Math.min(24, s.v * 1.85) - this.fov) * near(dt, 4);
    return { x, y, z, yaw: this.yaw, pitch: pitch - Math.atan2(this.up, Math.max(1, this.dist)) * 0.8, fov: this.fov };
  }
}
