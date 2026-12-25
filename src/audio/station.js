import { current, where, doorsOf } from '../underground/dworzec-ruch.js';
import { Rails } from './tory.js';
import { toLocal, toWorld, Y } from '../underground/dworzec-plan.js';

// Pociągi na Dworcu Centralnym: dudnienie, szum szyn, hamulce, napęd, stuk wózków oraz drzwi i sygnał ze zdarzeń StationTraffic.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), KINDS = { 'drzwi otwarcie': 1, 'drzwi zamykanie': 1, 'sygnał drzwi': 1 };
export class Station {
  constructor(snd) { this.snd = snd; const { miasto } = snd.bus; snd.loop('dwLow', 'lowpass', 100, 0.8, miasto); snd.loop('dwRail', 'bandpass', 640, 0.8, miasto); snd.loop('dwBrake', 'bandpass', 2600, 12, miasto); snd.loop('dwDrive', 'bandpass', 240, 14, miasto); snd.loop('dwAir', 'lowpass', 280, 0.6, miasto); this.run = 0; this.rails = new Rails(snd.bank, miasto, { jazda: 'pociag:jazda', hamulec: 'pociag:hamulec' }); }
  hush() { if (this.on) for (const n of ['dwLow', 'dwRail', 'dwBrake', 'dwDrive', 'dwAir']) this.snd.set(n, 0, 0, 0.3); this.rails.frame({}); this.on = false; }
  // e: gracz, deep: 0 na ulicy, 1 głęboko pod ziemią; dt: czas od ostatniego wywołania
  frame(e, deep, dt) {
    const S = current.sim, snd = this.snd; if (!S) return; const [pu, pv] = toLocal(e.x, e.z), off = Math.hypot(Math.max(0, -300 - pu, pu - 220), Math.max(0, Math.abs(pv) - 60)), k = off > 40 ? 0 : deep * (1 - off / 40); if (!k) { S.events.length = 0; this.hush(); return; }
    this.on = true; let low = 0, rail = 0, brake = 0, drive = 0, fast = 0, best = null;
    for (const q of S.trains) if (q.on) {
      const [u, v] = where(q.tor, q.s), d = Math.hypot(Math.max(0, Math.abs(u - pu) - q.service.length / 2), v - pv, (e.y - Y.rail - 1.5) * 1.4), g = 1 / (1 + (d / 13) ** 1.4), s = clamp(q.v / 12); low += g * s ** 0.8; rail += g * s; if (q.phase === 'wjeżdża' && q.v > 0.3 && q.v < 5) brake += g * (1 - q.v / 5); if (q.phase === 'odjeżdża') drive += g * clamp(q.v / 2) * (1 - 0.5 * s); fast = Math.max(fast, g * q.v); if (q.v > 1 && (!best || g > best.g)) best = { g, q, u, v };
    }
    const R = this.rails, real = R.ready() ? 1 : 0, stop = R.ready('hamulec') ? 1 : 0; R.frame({ jazda: 0.9 * k * clamp(low) * real, hamulec: 0.45 * k * clamp(brake) }, rail / Math.max(0.05, low));
    snd.set('dwLow', 1.3 * (1 - real) * k * clamp(low), 75 + 60 * clamp(low), 0.15); snd.set('dwRail', 0.28 * (1 - real) * k * clamp(rail), 440 + 480 * clamp(rail), 0.15); snd.set('dwBrake', 0.08 * (1 - stop) * k * clamp(brake), 2200 + 600 * clamp(brake), 0.12); snd.set('dwDrive', 0.5 * k * clamp(drive), 170 + 50 * fast, 0.15); snd.set('dwAir', 0.08 * k, 280, 0.5);
    if (best) { this.run += best.q.v * dt; if (this.run > 13) { this.run %= 13; const [x, z] = toWorld(clamp(pu, best.u - best.q.service.length / 2, best.u + best.q.service.length / 2), best.v), o = snd.at(x, z, 70, Y.rail); if (o) for (const at of [0, 2.5 / best.q.v]) snd.bank.play('joint', { to: o.to, gain: 0.9 * clamp(best.q.v / 8), rate: 0.55, cut: 1100, delay: o.delay + at, far: true }); } }
    const door = snd.bank.has('drzwiPociagu') ? 'drzwiPociagu' : 'drzwi'; for (const ev of S.events.splice(0)) {
      const q = S.trains.find((t) => t.tor === ev.tor); let spots = [[ev.x, ev.z]]; if (KINDS[ev.kind] && q?.service) spots = doorsOf(q).map(([u, v]) => [Math.hypot(u - pu, v - pv), u, v]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(([, u, v]) => toWorld(u, v));
      spots.forEach(([x, z], i) => { const o = snd.at(x, z, 60, ev.y); if (!o) return; const play = (n, p) => snd.bank.play(n, { to: o.to, far: true, ...p, gain: p.gain * (i ? 0.6 : 1), delay: o.delay + i * 0.04 });
        if (ev.kind === 'drzwi otwarcie') play(door, { gain: 0.9, rate: 0.92 }); else if (ev.kind === 'drzwi zamykanie') play(door, { gain: 1, rate: 1 }); else if (ev.kind === 'sygnał drzwi') play('sygnalDrzwi', { gain: 0.5, rate: 1.12 }); else if (ev.kind === 'stop' || ev.kind === 'odjazd') play('syk', { gain: 0.9, rate: 0.8 }); });
    }
  }
}
