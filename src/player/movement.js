import { teren } from '../obszar.js';
import { stopien } from '../geo/stopnie-placu.js';
import { opadanie } from '../skate/zbocze.js';
// Ruch gracza bez DOM i bez three.js. Profil opisuje pojazd: rower to kolejny profil, nie nowy moduł.
// Pieszo prędkość ma masę: osobno rozpędzanie, hamowanie i siła boczna, więc w biegu zakręt jest szeroki, a zwrot zaczyna się od hamowania.
// Podłoga pieszego: bryły i szerokie stopnie placu Centralnego, które nie są bryłami.
const podloga = (W, x, z, y, up) => { const f = W.floor(x, z, y, up), h = y > -0.5 ? stopien(x, z) : 0; return h > 0 && h > f ? h : f; /* poza stopniami bez zmian, bo podziemia są poniżej zera */ };
export const PROFILES = {
  walk: {
    radius: 0.35, height: 1.8, eye: 1.7, speed: 1.9, fast: 6.5,
    side: [1.5, 4.2], back: [1.3, 2.4],      // największa prędkość bokiem i tyłem: [chód, bieg]
    start: 6.5, push: [4.4, 2.0],            // przyspieszenie do tempa chodu i dalej: [na początku biegu, tuż przed pełnym]
    brake: 6, turnBack: 8.5, grip: 8,        // hamowanie, hamowanie przy zwrocie, największe przyspieszenie boczne
    jump: 0.62, leap: 0.14, air: 2.2,        // wysokość skoku z miejsca (starcza na ławkę i murek 0,55 m), dodatek z pełnego biegu (barierek od 0,9 m w górę się nie przeskoczy), sterowanie w powietrzu
  },
};
export const FLY = { speed: 25, fast: 90, accel: 5, minY: 0 };
const GRAVITY = 9.81, SNAP = 0.32, COYOTE = 0.1, BUFFER = 0.14, HARD = 5; // HARD: od tej prędkości lądowanie wybija z rytmu
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class Mover {
  constructor(world, profile = PROFILES.walk) {
    this.world = world; this.profile = profile;
    this.x = 0; this.z = 0; this.y = 0; this.vx = 0; this.vz = 0; this.vy = 0; this.yaw = 0; this.flying = false; this.calm();
  }
  // Zeruje to, co zostaje po ruchu: grade = nachylenie drogi, step = uskok wzroku do wygładzenia, slip = zsunięcie z krawędzi, land = siła lądowania w tej klatce.
  calm() { this.grade = 0; this.step = 0; this.slipX = 0; this.slipZ = 0; this.land = 0; this.ground = true; this.jumped = false; this.off = 0; this.ask = 9; this.held = false; this.daze = 0; }
  // y > 0: lot, y < 0: poziom podziemi, na którym stanąć
  teleport(x, z, yaw = this.yaw, y = 0) {
    Object.assign(this, { x, z, y, yaw, vx: 0, vz: 0, vy: 0, flying: y > 0 }); this.calm();
    if (!this.flying) { Object.assign(this, this.world.findFree(x, z, undefined, undefined, y)); if (y < 0) this.y = this.world.floor(this.x, this.z, y, 0.6); }
  }
  get speed() { return Math.hypot(this.vx, this.vz); }
  // input: { fwd, side, up } w zakresie −1…1 oraz fast i jump (przytrzymany klawisz skoku)
  update(input, dt) { if (this.flying) this.fly(input, dt); else this.walk(input, dt); }

  walk(input, dt) {
    const P = this.profile, W = this.world, U = W.under; this.land = this.step = this.slipX = this.slipZ = 0; if (!(dt > 0)) return;
    this.daze = Math.max(0, this.daze - dt); this.ask = input.jump && !this.held ? 0 : this.ask + dt; this.held = !!input.jump;
    this.drive(input, dt);
    if (this.ask < BUFFER && this.daze <= 0.05 && (this.ground || (this.off < COYOTE && !this.jumped))) {
      const h = P.jump + P.leap * clamp((this.speed - P.speed) / (P.fast - P.speed), 0, 1); this.vy = Math.sqrt(2 * GRAVITY * h); this.ground = false; this.jumped = true; this.ask = 9; this.off = 0;
    }
    const belt = U?.carry(this.x, this.z, this.y), up = this.jumped ? 0.12 : undefined; // po wybiciu stopa nie „wchodzi” na stopień w powietrzu
    if (belt) W.move(this, belt[0] * dt, belt[1] * dt, this.y, P.radius, P.height); // schody ruchome
    const ox = this.x, oz = this.z, oy = this.y;
    W.move(this, this.vx * dt, this.vz * dt, this.y, P.radius, P.height, up);
    const ax = (this.x - ox) / dt, az = (this.z - oz) / dt; // uderzenie w ścianę wytraca prędkość
    if (Math.hypot(ax, az) < Math.hypot(this.vx, this.vz)) { this.vx = ax; this.vz = az; }
    if (this.ground) {
      let floor = podloga(W, this.x, this.z, this.y);
      if (this.y - floor > SNAP) { this.ground = false; this.off = 0; this.vy = 0; } // krawędź wyższa niż krok
      else {
        // Zejście ze stopnia tuż przy niskim murku: z góry się na niego wchodziło, z dołu jest ścianą, więc trzeba się od niego odsunąć. W za wąskiej szparze stopy zostają na swojej wysokości.
        if (floor < this.y - 1e-3 && W.hits(this.x, this.z, floor, P.radius, P.height, 0.03)) {
          const x = this.x, z = this.z, q = { x, z }; W.move(q, 0, 0, floor, P.radius, P.height); W.move(this, q.x - x, q.z - z, this.y, P.radius, P.height);
          floor = podloga(W, this.x, this.z, this.y); if (floor < this.y && W.hits(this.x, this.z, floor, P.radius, P.height, 0.03)) floor = this.y;
        }
        const d = floor - this.y, s = Math.hypot(this.x - ox, this.z - oz); this.y = floor; this.vy = 0;
        if (Math.abs(d) > 0.05 && Math.abs(d) > s * 1.1) this.step = d; // próg, a nie pochylnia: wzrok dochodzi do niego łagodnie
        if (s > 1e-3) this.grade += (clamp(d / s, -0.7, 0.7) - this.grade) * (1 - Math.exp(-dt * 7)); else this.grade *= Math.exp(-dt * 7);
      }
    }
    if (!teren.plasko && !this.flying) opadanie(this, !this.ground);
    if (!this.ground) {
      this.off += dt; this.vy = Math.max(-60, this.vy - GRAVITY * dt); let ny = this.y + this.vy * dt;
      if (this.vy > 0 && (ny + P.height + 0.05 > (U ? U.ceil(this.x, this.z, this.y) : Infinity) || W.hits(this.x, this.z, ny, P.radius, P.height, 0.02))) { ny = this.y; this.vy = 0; } // głowa pod stropem albo daszkiem
      if (this.vy <= 0 && W.hits(this.x, this.z, ny, P.radius, P.height, 0.03)) { // opada bokiem na krawędź ławki lub murka: zsuwa się obok, a gdy nie ma dokąd, opiera się na niej
        const x = this.x, z = this.z, q = { x, z }; W.move(q, 0, 0, ny, P.radius, P.height); W.move(this, q.x - x, q.z - z, this.y, P.radius, P.height); /* drugi ruch na obecnej wysokości pilnuje ścian */ this.slipX = this.x - x; this.slipZ = this.z - z; if (W.hits(this.x, this.z, ny, P.radius, P.height, 0.03)) { ny = this.y; this.vy = 0; if (this.y - podloga(W, this.x, this.z, this.y, up) < SNAP) { this.ground = true; this.jumped = false; this.off = 0; return; } /* wciśnięty w szparę między niskimi rzeczami: stoi, więc może się wybić */ }
      }
      const floor = podloga(W, this.x, this.z, this.y, up); this.y = ny; this.grade *= Math.exp(-dt * 7);
      if (this.y <= floor && this.vy <= 0) {
        const hit = -this.vy; this.y = floor; this.vy = 0; this.ground = true; this.jumped = false; this.land = hit; this.off = 0;
        if (hit > HARD) { const k = 1 - clamp((hit - HARD) / 11, 0, 0.8); this.vx *= k; this.vz *= k; this.daze = clamp((hit - HARD) * 0.09, 0, 0.8); }
      }
    }
    if (oy !== this.y && !Number.isFinite(this.y)) this.y = oy;
  }
  // Prędkość w poziomie: część wzdłuż ruchu rozpędza i hamuje, część w poprzek zakręca.
  drive({ fwd = 0, side = 0, fast = false }, dt) {
    const P = this.profile, len = Math.hypot(fwd, side), f = len ? fwd / len : 0, r = len ? side / len : 0, run = fast ? 1 : 0;
    const Vf = f >= 0 ? (run ? P.fast : P.speed) : P.back[run], cap = len ? 1 / Math.hypot(f / Vf, r / P.side[run]) : 0;
    const hill = this.grade > 0 ? 1 - 0.75 * this.grade : 1 + 0.25 * this.grade, want = Math.min(1, len) * cap * hill * (this.daze > 0 ? 0.3 : 1);
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), tx = (-s * f + c * r) * want, tz = (-c * f - s * r) * want, v = this.speed;
    if (!this.ground) { if (len) { const dx = tx - this.vx, dz = tz - this.vz, d = Math.hypot(dx, dz), k = d > 0 ? Math.min(1, ((v < P.speed ? P.start : P.air) * dt) / d) : 0; this.vx += dx * k; this.vz += dz * k; } return; } // skok z miejsca pod murkiem: ciało przechodzi nad krawędź, gdy tylko stopy są dość wysoko
    if (v < 0.25) { const dx = tx - this.vx, dz = tz - this.vz, d = Math.hypot(dx, dz), k = d > 0 ? Math.min(1, (P.start * dt) / d) : 0; this.vx += dx * k; this.vz += dz * k; return; }
    const ux = this.vx / v, uz = this.vz / v, along = tx * ux + tz * uz, px = tx - along * ux, pz = tz - along * uz, across = Math.hypot(px, pz);
    const t = clamp((v - P.speed) / (P.fast - P.speed), 0, 1), push = v < P.speed ? P.start : P.push[0] + (P.push[1] - P.push[0]) * t, ease = 1 - Math.exp(-14 * dt);
    const da = clamp((along - v) * ease, -(along < 0 ? P.turnBack : P.brake) * dt, push * dt), dp = across > 1e-6 ? Math.min(across * ease, P.grip * dt) / across : 0;
    this.vx += ux * da + px * dp; this.vz += uz * da + pz * dp;
  }
  fly(input, dt) {
    const P = this.profile, M = FLY, U = this.world.under;
    const len = Math.max(1, Math.hypot(input.fwd, input.side)), v = (input.fast ? M.fast : M.speed) / len;
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    const tx = (-s * input.fwd + c * input.side) * v, tz = (-c * input.fwd - s * input.side) * v;
    const k = 1 - Math.exp(-M.accel * dt);
    this.calm(); this.ground = false;
    this.vx += (tx - this.vx) * k; this.vz += (tz - this.vz) * k;
    const ox = this.x, oz = this.z;
    this.world.move(this, this.vx * dt, this.vz * dt, this.y, P.radius, P.height);
    if (dt > 0) {
      const ax = (this.x - ox) / dt, az = (this.z - oz) / dt;
      if (Math.hypot(ax, az) < Math.hypot(this.vx, this.vz)) { this.vx = ax; this.vz = az; }
    }
    this.vy += ((input.up || 0) * v * len - this.vy) * k;
    const ny = Math.min(this.y + this.vy * dt, (U && this.y < -0.5 ? U.ceil(this.x, this.z, this.y) : Infinity) - P.height - 0.05);
    if (!this.world.hits(this.x, this.z, ny, P.radius, P.height, 0.02)) this.y = Math.min(900, Math.max(this.world.floor(this.x, this.z, this.y), ny));
    else this.vy = 0;
  }
}
