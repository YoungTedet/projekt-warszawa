import { Spot } from './street.js';
import { pace, SURF } from './board.js';

// Deski innych skaterów (src/people/skaterzy.js): te same nagrania co u gracza, ciszej i tylko z bliska.
// Zdarzenia wynikają ze stanu klatki przejazdu: + 1 w powietrzu lub na krawędzi, + 2 upadek, + 4 noga na ziemi (LOT, GLEBA, PCHA w skaterzy-spis.js).
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), LOT = 1, GLEBA = 2, PCHA = 4;
export const ZASIEG = 26, CISZEJ = 0.6; // m; głośność względem deski gracza
export class Ekipa {
  constructor(snd) { this.snd = snd; this.byl = new Map(); this.glosy = [0, 1].map(() => ({ s: null, kola: new Spot(snd, 'toczenie:plyty', snd.bus.miasto), slizg: new Spot(snd, 'osie:kamien', snd.bus.miasto) })); }
  graj(nazwa, s, gain, o = {}) { return this.snd.street.at(nazwa, s.D.x, s.D.z, { reach: ZASIEG, ref: 4, y: s.D.y, gain: gain * CISZEJ, ...o }); }
  // Raz na klatkę gry; ekipa = Skaterzy albo null, low = ile słychać z poziomu ulicy.
  frame(ekipa, places, dt, low) {
    const L = this.snd.me, blisko = []; if (ekipa && low > 0.3) for (const m of ekipa.miejsca) if (m.live) for (const s of m.jazda) { if (!s.K || !s.D) continue; const d = Math.hypot(s.D.x - L.x, s.D.z - L.z, s.D.y - L.y); if (d < ZASIEG) blisko.push([d, s]); }
    for (const s of this.byl.keys()) if (!blisko.some((q) => q[1] === s)) this.byl.delete(s);
    for (const [, s] of blisko) this.zdarzenia(s, dt, places);
    // Dwa głosy dla najbliższych jadących; kto już ma głos, zatrzymuje go do końca zasięgu.
    const jedzie = (s) => (s.stan === 'jazda' || s.stan === 'wsiada') && !(s.K.stan & GLEBA) && s.a.v > 0.3; blisko.sort((a, b) => a[0] - b[0]);
    for (const g of this.glosy) { if (g.s && !blisko.some((q) => q[1] === g.s && jedzie(g.s))) g.s = null; g.s ??= blisko.find(([, s]) => jedzie(s) && !this.glosy.some((q) => q.s === s))?.[1] ?? null; }
    for (const { s, kola, slizg } of this.glosy) {
      const w = s && this.byl.get(s); if (!w) { kola.set(undefined, undefined, 0); slizg.set(undefined, undefined, 0); continue; }
      const d = blisko.find((q) => q[1] === s)[0], v = s.a.v, cicho = (CISZEJ * (1 - d / ZASIEG)) / (1 + (d / 4) ** 1.35), S = SURF[w.pod] ?? SURF.plyty, lot = s.K.stan & LOT; kola.name = `toczenie:${S.as ?? (SURF[w.pod] ? w.pod : 'plyty')}`;
      kola.set(s.D.x, s.D.z, lot ? 0 : S.roll * pace(v) * cicho, Math.min(S.cut, 700 + S.cut * (1 - Math.exp(-v / 6.5))) / (1 + d / 20), Math.max(0.4, v)); slizg.set(s.D.x, s.D.z, w.slizg ? 0.56 * clamp(0.25 + v / 6) * cicho : 0, 2500 + 1100 * v, 2.2 + 0.55 * v);
    }
  }
  zdarzenia(s, dt, places) {
    const y = s.D.y, stan = s.K.stan, was = this.byl.get(s); if (!was || dt <= 0 || (was.stan !== stan && s.stan === 'postoj') || was.id !== s.id && s.id !== 't_gleba') { this.byl.set(s, { id: s.id, stan, y, szczyt: y, plasko: 0, t: 9, slizg: false, pod: places?.at(s.D.x, s.D.z) ?? 'plyty', szuka: 0 }); return; }
    const w = was, vy = (y - w.y) / dt; w.y = y; w.id = s.id; if ((w.szuka -= dt) < 0) { w.szuka = 0.2; w.pod = places?.at(s.D.x, s.D.z) ?? 'plyty'; } const S = SURF[w.pod] ?? SURF.plyty;
    if (stan & LOT) {
      if (!(w.stan & LOT)) { w.t = 0; w.szczyt = y; w.wybil = false; w.plasko = 0; } w.t += dt; w.szczyt = Math.max(w.szczyt, y);
      if (!w.wybil && w.t < 0.12 && vy > 0.7) { w.wybil = true; this.graj('pop', s, 0.6, { rate: S.rate, cut: 9000 }); }
      // Deska leci chwilę na stałej wysokości tylko wtedy, gdy opiera się na krawędzi; szczyt skoku trwa krócej niż 0,1 s.
      w.plasko = Math.abs(vy) < 0.3 ? w.plasko + dt : 0; if (!w.slizg && w.plasko > 0.1 && s.a.v > 0.5) { w.slizg = true; w.szczyt = y; this.graj('stone', s, 0.42); } if (w.slizg && Math.abs(vy) > 0.6) { w.slizg = false; w.szczyt = y; }
    } else {
      if (w.stan & LOT) { w.slizg = false; if (!(stan & GLEBA)) { const k = clamp(Math.sqrt(2 * 9.4 * Math.max(0.03, w.szczyt - y)) / 9); this.graj('land', s, 0.24 + 0.72 * k, { rate: S.rate * (1.08 - 0.2 * k), cut: Math.min(S.cut, 3200 + 12000 * k) }); this.graj('thud', s, (0.12 + 0.95 * k ** 1.3) * S.body, { cut: 1200 }); } }
      if (stan & PCHA && !(w.stan & PCHA)) this.graj('push', s, 0.34, { cut: w.pod === 'trawa' ? 1500 : 7000 });
    }
    if (stan & GLEBA && !(w.stan & GLEBA)) { this.graj('bail', s, 0.7); this.graj('clatter', s, 0.35, { delay: 0.05 }); } w.stan = stan;
  }
}
