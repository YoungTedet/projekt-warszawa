// Ruch gracza bez DOM i bez three.js. Profil opisuje pojazd: rower to kolejny profil, nie nowy moduł.
export const PROFILES = {
  walk: { radius: 0.35, height: 1.8, eye: 1.7, speed: 1.9, fast: 6.5, accel: 12, turnLimited: false },
};
export const FLY = { speed: 25, fast: 90, accel: 5, minY: 0 };
const GRAVITY = 18;

export class Mover {
  constructor(world, profile = PROFILES.walk) {
    this.world = world; this.profile = profile;
    this.x = 0; this.z = 0; this.y = 0; this.vx = 0; this.vz = 0; this.vy = 0; this.yaw = 0; this.flying = false;
  }
  // y > 0: lot, y < 0: poziom podziemi, na którym stanąć
  teleport(x, z, yaw = this.yaw, y = 0) {
    Object.assign(this, { x, z, y, yaw, vx: 0, vz: 0, vy: 0, flying: y > 0 });
    if (!this.flying) { Object.assign(this, this.world.findFree(x, z, undefined, undefined, y)); if (y < 0) this.y = this.world.floor(this.x, this.z, y, 0.6); }
  }
  // input: { fwd, side, up } w zakresie −1…1 oraz fast
  update(input, dt) {
    const P = this.profile, M = this.flying ? FLY : P;
    const len = Math.max(1, Math.hypot(input.fwd, input.side)), v = (input.fast ? M.fast : M.speed) / len;
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    const tx = (-s * input.fwd + c * input.side) * v, tz = (-c * input.fwd - s * input.side) * v;
    const k = 1 - Math.exp(-M.accel * dt);
    this.vx += (tx - this.vx) * k; this.vz += (tz - this.vz) * k;
    const U = this.world.under, belt = !this.flying && U?.carry(this.x, this.z, this.y);
    if (belt) this.world.move(this, belt[0] * dt, belt[1] * dt, this.y, P.radius, P.height); // schody ruchome
    const ox = this.x, oz = this.z;
    this.world.move(this, this.vx * dt, this.vz * dt, this.y, P.radius, P.height);
    if (dt > 0) { // uderzenie w ścianę wytraca prędkość
      const ax = (this.x - ox) / dt, az = (this.z - oz) / dt;
      if (Math.hypot(ax, az) < Math.hypot(this.vx, this.vz)) { this.vx = ax; this.vz = az; }
    }
    if (this.flying) {
      this.vy += ((input.up || 0) * v * len - this.vy) * k;
      const ny = Math.min(this.y + this.vy * dt, (U && this.y < -0.5 ? U.ceil(this.x, this.z, this.y) : Infinity) - P.height - 0.05);
      if (!this.world.hits(this.x, this.z, ny, P.radius, P.height, 0.02)) this.y = Math.min(900, Math.max(this.world.floor(this.x, this.z, this.y), ny));
      else this.vy = 0;
    } else {
      const floor = this.world.floor(this.x, this.z, this.y);
      this.vy -= GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y <= floor) { this.y = floor; this.vy = 0; }
    }
  }
}
