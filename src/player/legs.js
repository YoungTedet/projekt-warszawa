// Nogi i poza gracza pieszo: stopa w podporze stoi w jednym punkcie świata, a ciało nad nią przechodzi. Bez DOM i three.js, więc poślizg mierzy test.
import { J } from '../people/rig.js';
import { running, stepLength } from './stride.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), TAU = Math.PI * 2;
const LEG = J.hipY - J.ankleY - 0.004, ANKLE = J.ankleY, BALL = 0.125; // długość nogi, wysokość kostki, odległość kostki od śródstopia
// Jaką część cyklu (dwóch kroków) stopa stoi na ziemi: w chodzie ponad połowę, w biegu coraz mniej, stąd faza lotu.
export const duty = (v) => mix(0.62, clamp(0.44 - 0.026 * v, 0.27, 0.4), running(v));
const GAP = 0.085, FAR = 0.8; // pół rozstawu stóp, odległość, od której stopa odrywa się i dogania ciało

export class Legs {
  constructor(world) { this.world = world; this.clock = () => 0; this.feet = [-1, 1].map((k) => ({ k, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, mode: 'stand', t: 0, span: 1, from: null })); this.fresh = true; this.yaw = 0; this.air = 0; this.last = [0, 0]; this.go = 0; }
  reset() { this.fresh = true; }
  // Stopień schodów podziemi pod punktem: wysokość jego wierzchu i przesunięcie do środka. Dla fizyki bieg jest gładką pochylnią, a stopa ma stać na stopniu.
  tread(x, z, h) {
    for (const p of this.world.under?.at?.(x, z) ?? []) {
      const r = p.ramp; if (!r || !(r.n || r.carry) || Math.abs(p.floorAt(x, z) - h) > 0.02) continue;
      const dx = r.hi[0] - r.lo[0], dz = r.hi[1] - r.lo[1], L = Math.hypot(dx, dz), n = r.n || Math.ceil(L / 0.4), rise = (r.y1 - p.y) / n, run = L / n, q = ((x - r.lo[0]) * dx + (z - r.lo[1]) * dz) / L / run; if (q <= 0 || q >= n) return null;
      const move = r.n ? 0 : (((this.clock(p) * Math.sign(r.carry[0] * dx + r.carry[1] * dz) * 0.55) / run) % 1 + 1) % 1, i = Math.floor(q - move), mid = (i + move + 0.5 - q) * run; // stopnie ruchomych schodów wędrują razem z zegarem siatki
      return { y: p.y + rise * (r.n ? i + 1 : i + move + 0.5), x: (dx / L) * mid, z: (dz / L) * mid, ux: dx / L, uz: dz / L, run };
    }
    return null;
  }
  floor(x, z, y, step) { const h = this.world.floor(x, z, y, step), t = this.tread(x, z, h); return t ? t.y : h; }
  // Miejsce stopy: obok osi ciała, przesunięte o ahead w kierunku ruchu; ściana skraca wykrok.
  spot(f, m, dx, dz, ahead) {
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), W = this.world, gap = f.k * mix(GAP, 0.05, this.run);
    for (let q = 1; ; q -= 0.34) { const x = m.x + c * gap * Math.max(q, 0.6) + dx * ahead * q, z = m.z - s * gap * Math.max(q, 0.6) + dz * ahead * q; if (q < 0.1 || Math.abs(ahead) < 0.12 || !W.hits(x, z, m.y, 0.07, 1)) return this.settle(m, x, z); }
  }
  // Na schodach środek podeszwy trafia w środek stopnia, więc but nie wchodzi w następny.
  settle(m, x, z) {
    const t = this.tread(x, z, this.world.floor(x, z, m.y, 0.45)); if (!t) return [x, z];
    const sole = 0.06 * (-Math.sin(this.yaw) * t.ux - Math.cos(this.yaw) * t.uz), d = t.x * t.ux + t.z * t.uz - sole; return [x + t.ux * d, z + t.uz * d];
  }
  lift(f, mode, span) { if (f.mode === 'stand') f.pitch = f.roll ?? 0; /* pięta była już w górze i stamtąd rusza */ f.mode = mode; f.t = 0; f.span = span; f.short = false; f.aim = null; f.from = { x: f.x, y: f.y, z: f.z, yaw: f.yaw, pitch: f.pitch }; }
  // Prowadzi stopę od miejsca oderwania do celu; t 0–1, up = wysokość łuku.
  carry(f, x, y, z, yaw, t, up, toe) {
    const a = f.from, e = mix(t, ease(t), 0.7); f.x = mix(a.x, x, e); f.z = mix(a.z, z, e); f.aim ??= y; f.aim += (y - f.aim) * Math.min(1, 0.18 + t * t); const up2 = f.aim > a.y; f.y = mix(a.y, f.aim, up2 ? ease(clamp(t * 1.5)) : ease(clamp(t * 1.5 - 0.5))) + up * Math.sin(Math.PI * t ** 0.75) * ease(clamp(t * 2)); f.y = Math.max(f.y, this.floor(f.x, f.z, Math.max(a.y, y), 0.3)); /* na stopień stopa wchodzi wcześniej, niż schodzi */ f.yaw = a.yaw + wrap(yaw - a.yaw) * e;
    f.pitch = mix(a.pitch, 0, clamp(t * 2.2)) + toe * (1 - 0.6 * clamp(a.pitch)) * Math.sin(Math.PI * clamp(t * 1.5)) - 0.24 * this.go * Math.sin(Math.PI * clamp((t - 0.55) / 0.9));
  }
  update(m, st, dt) {
    const v = m.speed, W = this.world, near = (w) => 1 - Math.exp(-dt * w), R = (this.run = running(v)), want = m.yaw;
    if (this.fresh || Math.hypot(m.x - this.last[0], m.z - this.last[1]) > 3) { this.yaw = want; this.air = 0; this.go = 0; this.run = 0; for (const f of this.feet) { [f.x, f.z] = this.spot(f, m, 0, 0, 0); f.y = this.floor(f.x, f.z, m.y); f.yaw = want - f.k * 0.12; f.pitch = 0; f.mode = 'stand'; } this.fresh = false; this.drop = 0; this.last = [m.x, m.z]; return; }
    // Przesunięcie, którego nie zrobiły nogi (schody ruchome, odepchnięcie), zabiera stopy ze sobą.
    const sx = m.x - this.last[0] - m.vx * dt, sz = m.z - this.last[1] - m.vz * dt; this.last = [m.x, m.z]; if (Math.hypot(sx, sz) > 2e-4) for (const f of this.feet) { f.x += sx; f.z += sz; if (f.from) { f.from.x += sx; f.from.z += sz; } }
    this.go += (clamp(v / 1.2) - this.go) * near(10);
    // Tułów idzie za wzrokiem: w ruchu od razu, w miejscu dopiero po większym obrocie.
    const off = wrap(want - this.yaw); if (v > 0.4) this.turning = true; else if (Math.abs(off) > 0.5) this.turning = true; else if (Math.abs(off) < 0.04) this.turning = false;
    if (this.turning) this.yaw += off * near(v > 0.4 ? 14 : 7); if (Math.abs(wrap(want - this.yaw)) > 0.8) this.yaw = want - Math.sign(off) * 0.8;
    const dx = v > 0.05 ? m.vx / v : 0, dz = v > 0.05 ? m.vz / v : 0, D = duty(v), L = 2 * stepLength(v), reach = mix(0.5, 0.42, R) * D * L - 0.12 * this.go; this.dt = dt; // biodra są nieco za okiem
    this.air += ((m.ground ? 0 : 1) - this.air) * near(m.ground ? 16 : 9);
    for (const f of this.feet) {
      const u = (((st.s - (f.k > 0 ? 0 : 1)) / 2) % 1 + 1) % 1, c = Math.cos(this.yaw), s = Math.sin(this.yaw);
      if (!m.ground) { // w powietrzu: jedna noga lekko z przodu, kolana ugięte, palce w dół
        if (f.mode !== 'air') this.lift(f, 'air', 1); f.t += dt; const fwd = f.k > 0 ? 0.16 : -0.14, tx = m.x - s * fwd + c * f.k * 0.1, tz = m.z - c * fwd - s * f.k * 0.1, q = near(11), up = 0.07 + 0.05 * clamp(m.vy / 2);
        f.x += (tx - f.x) * q + m.vx * dt * (1 - q); f.z += (tz - f.z) * q + m.vz * dt * (1 - q); f.y = Math.max(f.y + (m.y + up - f.y) * near(18), this.floor(f.x, f.z, m.y, 0.05)); f.yaw += wrap(this.yaw - f.k * 0.1 - f.yaw) * q; f.pitch += (0.38 - f.pitch) * q; continue;
      }
      if (f.mode === 'air') this.lift(f, 'step', 0.13);
      if (f.mode === 'step') { // krótki krok w czasie: poprawka w miejscu albo postawienie stopy po locie
        f.t += dt / f.span; const [x, z] = this.spot(f, m, dx, dz, v > 0.3 ? Math.min(0.3, v * 0.08) : 0), y = this.floor(x, z, m.y); if (f.t < 1) this.carry(f, x, y, z, this.yaw - f.k * 0.12, f.t, f.span < 0.15 ? 0 : 0.055, 0.2); else { f.mode = 'stand'; f.x = x; f.y = y; f.z = z; f.pitch = 0; } continue;
      }
      if (f.mode === 'swing') {
        if (v < 0.35) { this.lift(f, 'step', 0.24); continue; } if (u < D && Math.hypot(f.x - m.x, f.z - m.z) > reach + 0.12) { this.lift(f, 'step', 0.14); continue; } // zwolnił w połowie wymachu: noga ma jeszcze drogę do ciała
        const t = clamp((u - D) / (1 - D)), k = f.t0 >= 0.999 ? 1 : clamp((t - f.t0) / (1 - f.t0)), [x, z] = this.spot(f, m, dx, dz, (u < D ? 0 : (1 - u) * L) + reach), y = this.floor(x, z, m.y, 0.45);
        if (u < D || k >= 1) { f.mode = 'stand'; f.x = u < D ? f.x : x; f.z = u < D ? f.z : z; f.y = this.floor(f.x, f.z, m.y, 0.45); f.pitch = 0; } else this.carry(f, x, y, z, this.yaw - f.k * 0.08, (f.t = k), mix(0.07, 0.3, R) * this.go, mix(0.35, 0.9, R));
        continue;
      }
      // podpora: punkt stoi, zmienia się najwyżej wysokość podłogi (schody ruchome, winda)
      f.y = this.floor(f.x, f.z, m.y, 0.45); const away = Math.hypot(f.x - m.x, f.z - m.z);
      if (v >= 0.35) { if (u >= D || away > FAR || f.short) { const t0 = u < D ? 0 : clamp((u - D) / (1 - D)); if (t0 > 0.55) this.lift(f, 'step', 0.16); else { this.lift(f, 'swing', 1); f.t0 = t0; } } }
      else { const [x, z] = this.spot(f, m, 0, 0, 0), other = this.feet[f.k > 0 ? 0 : 1]; if ((other.mode === 'stand' || other.t > 0.6) && (away > 0.6 || f.short) || (other.mode === 'stand' && (Math.hypot(x - f.x, z - f.z) > 0.12 || Math.abs(wrap(this.yaw - f.k * 0.12 - f.yaw)) > 0.45))) this.lift(f, 'step', away > 0.6 || f.short ? 0.2 : 0.3); }
    }
  }
  // Poza dla solve() w układzie postaci: początek w (m.x, m.y, m.z), +x zgodnie z this.yaw. back: o ile szyja jest za okiem.
  pose(m, st, back) {
    const R = this.run, go = this.go, s = Math.sin(this.yaw), c = Math.cos(this.yaw), u = st.s / 2, C = Math.cos(TAU * u), S = Math.sin(TAU * u), v = m.speed, lift = st.bob + st.dip, move = v > 0.3 ? wrap(Math.atan2(-m.vx, -m.vz) - this.yaw) : 0;
    const lean = go * mix(0.05, 0.17, R) * Math.cos(move) + clamp(st.lean * 0.02, -0.1, 0.1) - st.dip * 0.5, twist = go * mix(0.1, 0.2, R), hipSide = clamp(Math.abs(move) > 1.7 ? wrap(move + Math.PI) : move, -0.5, 0.5) * go;
    const top = m.y + st.eye + J.hipY - 0.02 + lift - 0.03 * R; let y = top; const F = {};
    const rel = (x, z) => { const dx = x - m.x, dz = z - m.z; return [-s * dx - c * dz, c * dx - s * dz]; };
    const hx = -back - Math.sin(lean) * 0.55, hz = S * 0.022 * go;
    for (const f of this.feet) { const [x, z] = rel(f.x, f.z), yaw = wrap(f.yaw - this.yaw); let p = f.pitch, ax = x, ay = f.y + ANKLE;
      if (f.mode === 'stand') { // pięta odrywa się, gdy noga nie sięga: kostka krąży wokół śródstopia
        for (let i = 0; i <= 12; i++) { p = i * 0.09; const cc = Math.cos(p), ss = Math.sin(p); ax = x + (BALL - BALL * cc + ANKLE * ss) * Math.cos(yaw); ay = f.y + BALL * ss + ANKLE * cc; if (Math.hypot(ax - hx, z - hz - f.k * J.hipZ, y - ay) <= LEG || x > hx) break; }
        f.roll = p;
      } else if (p > 0) { ax = x + (BALL - BALL * Math.cos(p) + ANKLE * Math.sin(p)) * Math.cos(yaw); ay = f.y + BALL * Math.sin(p) + ANKLE * Math.cos(p); }
      const flat = Math.hypot(ax - hx, z - hz - f.k * J.hipZ); const load = f.mode === 'stand' ? 1 : f.mode === 'swing' && x > hx ? ease(clamp((f.t - 0.5) * 2)) : 0; // biodra schodzą już przed dotknięciem ziemi
      if (load && flat < LEG) y = Math.min(y, mix(top, Math.max(top - 0.36, ay + Math.sqrt(LEG * LEG - flat * flat)), load));
      f.short = f.mode === 'stand' && flat > LEG - 0.03; /* noga nie sięga nawet z niskim biodrem: czas na krok */ F[f.k > 0 ? 'footR' : 'footL'] = { p: [ax, ay, z], pitch: p, yaw, pole: [1, 0.15, -Math.sin(yaw) + f.k * 0.05] }; }
    this.drop = Math.max(top - y, (this.drop ?? 0) - 1.1 * (this.dt ?? 0)); y = top - this.drop; // po oderwaniu stopy biodra wracają płynnie
    for (const q of [F.footL, F.footR]) q.p[1] -= m.y;
    const arm = (k) => { const w = -k * Math.cos(TAU * (u - 0.015)), late = -k * Math.cos(TAU * (u - 0.07)), A = this.air; return {
      swing: mix(0.03 + go * mix(0.3, 0.62, R) * w + 0.38 * R * go, 0.25, A), out: mix(0.1 + 0.16 * R * go, 0.42, A), elbow: mix(0.22 + go * (mix(0.2, -0.12, R) * late) + 1.25 * R * go, 0.8, A), twist: mix(0.2, 0.12, R * go), fwd: 0.02 * w * go + 0.05 * R * go, up: 0.03 * R * go, hand: [0.12 + 0.2 * R * go, 0.2] }; };
    return { hip: [hx, y - m.y, hz], pelvis: [twist * 0.6 * C + hipSide, lean * 0.35, -0.05 * go * S], spine: [-twist * 0.5 * C - hipSide * 0.5, lean * 0.35, 0.04 * go * S], chest: [-twist * 0.8 * C - hipSide * 0.5, lean * 0.3 + 0.01 * Math.sin(TAU * st.breath) * st.effort, 0.01 * go * S], headAbs: [clamp(wrap(m.yaw - this.yaw), -0.9, 0.9), 0.03, 0], ...F, armR: arm(1), armL: arm(-1) };
  }
}
