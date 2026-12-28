// Próbny skater do testów ślizgu: start() szuka rozbiegu z równego, z którego skok pod danym kątem trafia w krawędź, a ride() jedzie, łapie i zeskakuje.
import { Skater, LEVELS } from '../src/skate/skater.js';

export const DT = 1 / 60, DEG = Math.PI / 180;
export function probny(W, E, kerbs) {
  const events = [], s = Object.assign(new Skater(W, E, (t, d) => events.push({ t, ...d })), { kerbs }); s.help = LEVELS.normalny;
  const flat = (x, z, y) => { const f = W.floor(x, z, y, 0.3); return Number.isFinite(f) && (f > -0.4 || W.under.at(x, z).some((p) => Math.abs(p.floorAt(x, z) - f) < 0.05)) && !W.stairs(x, z, f) && !(Math.hypot(...(W.slope(x, z, f) ?? [0, 0]).slice(0, 2)) > 0.1) && !W.hits(x, z, f, 0.3, 1.75, 0, 0.09) ? f : null; };

  // Skok z równego na stopień: k = strona (1 = niższa), ang = kąt do krawędzi, part = w którym miejscu krawędzi ma trafić.
  function start(e, k, sgn, ang, v, part) {
    const Y = e.y + ((e.y2 ?? e.y) - e.y) * (sgn > 0 ? part : 1 - part); // wysokość krawędzi w miejscu trafienia
    const L = Math.hypot(e.bx - e.ax, e.bz - e.az), ux = ((e.bx - e.ax) / L) * sgn, uz = ((e.bz - e.az) / L) * sgn, POP = 4.1; let vy = POP; let nx = uz, nz = -ux; const m = [e.ax + (e.bx - e.ax) * 0.5, e.az + (e.bz - e.az) * 0.5];
    if ((W.floor(m[0] + nx * 0.15, m[1] + nz * 0.15, Y, 0.05) < Y - 0.05 ? 1 : -1) !== k) { nx = -nx; nz = -nz; } const c = Math.cos(ang * DEG), q = Math.sin(ang * DEG), t0 = (sgn > 0 ? part : 1 - part) * L * 1, X = e.ax + ((e.bx - e.ax) / L) * t0, Z = e.az + ((e.bz - e.az) / L) * t0; let y = Y - (k > 0 ? 0.3 : 0), x, z;
    for (let i = 0; i < 4; i++) { vy = Math.max(POP, e.high ? Math.sqrt(2 * 9.4 * (Y - y + 0.05)) : 0); /* do murka do pasa gra dokłada wysokości */ const d = vy * vy - 2 * 9.4 * (Y - y); if (d < 0) return null; const T = (vy + Math.sqrt(d)) / 9.4; x = X - (ux * c - nx * q) * v * T; z = Z - (uz * c - nz * q) * v * T; const f = flat(x, z, y); if (f === null) return null; if (Math.abs(f - y) < 0.01) { if (f - Y > 0.9) return null; /* za głęboko, żeby ktoś tak skakał */ for (let t = 0; t < T - 0.02; t += 0.06) if (W.hits(x + (ux * c - nx * q) * v * t, z + (uz * c - nz * q) * v * t, y + vy * t - 4.7 * t * t, 0.32, 1.75, 0, 0.09)) return null; /* ściana, słup albo poręcz na drodze */ return { x, z, y: f, dir: Math.atan2(-(ux * c - nx * q), -(uz * c - nz * q)) }; } y = f; }
    return null;
  }
  const hold = () => { const b = s.bal + s.balV * 0.35; return b > 0.02 ? -1 : b < -0.02 ? 1 : 0; };
  function ride(p, v, out) {
    s.reset?.(); events.length = 0; s.place(p.x, p.z, p.dir, p.y); s.v = v; s.charging = true; s.charge = 0.42; s.prevCrouch = true; let grind = null, at = 0;
    for (let t = 0; t < 4; t += DT) {
      const g = s.state === 'grind'; if (g && !grind) { grind = s.grind.e; at = t; } const go = g && t - at > out; if (go) { s.charging = true; s.charge = 0.42; }
      s.update({ fwd: 0, back: 0, side: g ? hold() : 0, crouch: 0, gest: true, flick: t === 0 || go ? { k: 1, nollie: false } : null }, DT);
      if (events.some((q) => q.t === 'bail')) return { grind, bail: events.find((q) => q.t === 'bail').reason }; if (grind && s.state === 'roll') return { grind, bail: null }; if (!grind && s.state === 'roll' && t > 0.3) return { grind: null };
    }
    return { grind, bail: null };
  }
  return { s, events, start, ride };
}
