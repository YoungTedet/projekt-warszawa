// Ruch pociągów na Dworcu Centralnym: rozkład, wjazd, postój, drzwi, odjazd. Bez three.js i bez DOM, działa w testach.
// Tory nieparzyste (południowe) prowadzą na wschód, parzyste na zachód (ruch prawostronny). Przewoźnicy, numery i godziny są zmyślone, kierunki prawdziwe.
import { TRACKS, PLATFORMS, U0, U1, Y, at, toWorld } from './dworzec-plan.js';

export const HEADWAY = 300, DWELL = 70, CRUISE = 12, BRAKE = 0.6, START = 0.5, STOP = -45, END = [-292, 212]; // s, m/s, m/s²; STOP = środek postoju; END = ściany tunelu, za którymi pociągu nie widać
export const BODY = { half: 1.41, floor: 1.1 }; // połowa szerokości pudła i podłoga nad szyną
// Składy: wagony od czoła [model, długość], drzwi od środka wagonu (m).
const row = (n, v) => Array.from({ length: n }, () => v);
export const FLEET = {
  strzala: { firm: 'PKaPe Interkicia', cat: 'EKS', cars: [['strzalaCzolo', 26.2], ...row(5, ['strzala', 26.2]), ['strzalaCzolo', 26.2]] },
  wagony: { firm: 'PKaPe Interkicia', cat: 'DAL', cars: [['lokomotywa', 18.6], ...row(7, ['wagon', 26.2])] },
  regio: { firm: 'Koleje Mazowszanki', cat: 'KM', cars: [['regioCzolo', 21], ['regio', 21], ['regio', 21], ['regioCzolo', 21]] },
};
for (const q of Object.values(FLEET)) q.length = q.cars.reduce((s, c) => s + c[1], 0);
const EAST = [['Lublin Główny', 'Dęblin · Puławy'], ['Białystok', 'Małkinia · Łapy'], ['Terespol', 'Mińsk Maz. · Siedlce'], ['Gdynia Główna', 'Malbork · Gdańsk Gł.'], ['Olsztyn Główny', 'Działdowo'], ['Suwałki', 'Białystok · Augustów']];
const WEST = [['Kraków Główny', 'Opoczno Płd.'], ['Wrocław Główny', 'Częstochowa · Opole'], ['Poznań Główny', 'Kutno · Konin'], ['Katowice', 'Zawiercie'], ['Łódź Fabryczna', 'Skierniewice'], ['Zakopane', 'Kraków Gł.']];
const REG = { 1: [['Mińsk Mazowiecki', 'Wschodnia · Sulejówek'], ['Dęblin', 'Otwock · Pilawa']], '-1': [['Skierniewice', 'Zachodnia · Żyrardów'], ['Radom Główny', 'Piaseczno · Warka']] };
const hash = (n) => { const v = Math.sin(n * 91.7 + 3.1) * 43758.5453; return v - Math.floor(v); };

// Tor jako długość łuku: s rośnie na wschód, 0 = STOP. where(s) → [u, v].
const PATHS = Object.fromEntries(Object.entries(TRACKS).map(([no, line]) => {
  const us = []; for (let u = -560; u <= 480; u += 2) us.push(u); const ss = [0]; for (let i = 1; i < us.length; i++) ss.push(ss[i - 1] + Math.hypot(2, at(line, us[i]) - at(line, us[i - 1]))); const z = ss[(STOP + 560) / 2 | 0] + (((STOP + 560) / 2) % 1) * 2;
  return [no, { line, where(s) { let a = 0, b = ss.length - 1; s += z; while (b - a > 1) { const c = (a + b) >> 1; if (ss[c] < s) a = c; else b = c; } const u = us[a] + (2 * (s - ss[a])) / (ss[b] - ss[a]); return [u, at(line, u)]; } }];
}));
export const where = (tor, s) => PATHS[tor].where(s);

// Droga od schowania za ścianą do postoju i z postoju za ścianę.
const reach = (dir, L) => { const w = STOP - END[0] + L / 2 + 14, e = END[1] - STOP + L / 2 + 14; return dir > 0 ? [w, e] : [e, w]; };
export function motion(tau, dir, L) {
  const [IN, OUT] = reach(dir, L), tb = CRUISE / BRAKE, db = (CRUISE * tb) / 2, arrive = tb + (IN - db) / CRUISE, ta = CRUISE / START, da = (CRUISE * ta) / 2, leave = ta + (OUT - da) / CRUISE;
  const r = { x: 0, v: 0, door: 0, arrive, end: arrive + DWELL + leave, phase: 'nie ma' }; if (tau < 0 || tau > r.end) return r;
  if (tau < arrive) { const q = arrive - tau; r.phase = 'wjeżdża'; if (q > tb) { r.x = -(db + (q - tb) * CRUISE); r.v = CRUISE; } else { r.x = -0.5 * BRAKE * q * q; r.v = BRAKE * q; } return r; }
  const d = tau - arrive; if (d < DWELL) { r.phase = 'stoi'; r.door = Math.max(0, Math.min(1, (d - 2) / 2, (DWELL - 5 - d) / 2)); r.closing = d > DWELL - 11 && d < DWELL - 5; return r; }
  const q = d - DWELL; r.phase = 'odjeżdża'; if (q < ta) { r.x = 0.5 * START * q * q; r.v = START * q; } else { r.x = da + (q - ta) * CRUISE; r.v = CRUISE; } return r;
}
// Rozkład: przesunięcia tak dobrane, że na dwóch krawędziach jednego peronu pociągi nie stoją zawsze razem.
const SHIFT = { 1: 215, 2: 60, 3: 40, 4: 180, 5: 140, 6: 255, 7: 285, 8: 100 };
export function service(tor, n) { // n-ty pociąg na torze
  const dir = tor % 2 ? 1 : -1, h = hash(tor * 37 + n), kind = tor === 7 || tor === 8 ? (h < 0.6 ? 'regio' : 'wagony') : h < 0.42 ? 'strzala' : 'wagony', f = FLEET[kind], l = kind === 'regio' ? REG[dir] : dir > 0 ? EAST : WEST, [to, via] = l[(((n * 5 + tor) % l.length) + l.length) % l.length];
  return { tor, n, dir, kind, firm: f.firm, to, via, name: `${f.cat} ${1000 + Math.floor(hash(tor * 11 + n * 3) * 8900)}`, length: f.length };
}
// Strona peronu: +1 = peron leży na południe od toru.
export const SIDE = Object.fromEntries(PLATFORMS.flatMap((p) => [[p.n, 1], [p.s, -1]]));
export const PLATFORM = Object.fromEntries(PLATFORMS.flatMap((p) => [[p.n, p.no], [p.s, p.no]]));
export { U0, U1 };

export const current = { sim: null }; // dla dźwięku

export class StationTraffic {
  constructor(clock = 0) { this.clock = clock; this.events = []; this.trains = Array.from({ length: 8 }, (_, i) => ({ tor: i + 1, on: false, n: 0, service: null, dir: i % 2 ? -1 : 1, s: 0, v: 0, door: 0, phase: 'nie ma', closing: false })); current.sim = this; this.settle(true); }
  settle(quiet) {
    for (const q of this.trains) {
      const t = this.clock + SHIFT[q.tor], n = Math.floor(t / HEADWAY); if (!q.service || q.n !== n) { q.n = n; q.service = service(q.tor, n); }
      const m = motion(t - n * HEADWAY, q.dir, q.service.length), was = q.phase, door = q.door, closing = q.closing; q.tau = t - n * HEADWAY; q.arrive = m.arrive; q.on = m.phase !== 'nie ma'; q.phase = m.phase; q.s = q.dir * m.x; q.v = m.v; q.door = m.door; q.closing = !!m.closing; if (quiet) continue;
      const say = (kind) => { const s = kind === 'wjazd' || kind === 'odjazd' ? q.s + q.dir * q.service.length / 2 : q.s, [u, v] = where(q.tor, s), [x, z] = toWorld(u, v); this.events.push({ kind, tor: q.tor, x, y: Y.rail + 1.5, z }); };
      if (was !== q.phase) say({ 'wjeżdża': 'wjazd', stoi: 'stop', 'odjeżdża': 'odjazd', 'nie ma': 'koniec' }[q.phase]); if (!door && q.door > 0) say('drzwi otwarcie'); if (door === 1 && q.door < 1) say('drzwi zamykanie'); if (q.closing && !closing) say('sygnał drzwi');
    }
  }
  update(dt) { this.clock += dt; if (this.events.length > 60) this.events.length = 0; this.settle(); }
  // Dwa najbliższe odjazdy z toru: do tablic. min = pełne minuty do odjazdu.
  board(tor) {
    const q = this.trains[tor - 1], gone = q.phase === 'odjeżdża' || (q.phase === 'nie ma' && q.tau > q.arrive), a = service(tor, q.n + (gone ? 1 : 0)), b = service(tor, a.n + 1), left = (k) => { const m = motion(0, k.dir, k.length); return k.n * HEADWAY - SHIFT[tor] + m.arrive + DWELL - this.clock; };
    const min = Math.max(0, Math.round(left(a) / 60)); return [{ ...a, min, state: gone || q.phase === 'nie ma' ? `za ${Math.max(1, min)} min` : q.phase === 'wjeżdża' ? 'pociąg wjeżdża na tor' : q.closing || q.door < 1 && q.tau > q.arrive + DWELL / 2 ? 'proszę odsunąć się od drzwi' : 'pociąg stoi, zapraszamy' }, { ...b, min: Math.max(1, Math.round(left(b) / 60)) }];
  }
}
// Pudła wagonów składu: środek i kierunek w osiach dworca, z dwóch wózków na torze. f: zwrot czoła modelu.
export function cars(q, out = []) {
  out.length = 0; const F = FLEET[q.service.kind], L = F.length; let d = L / 2;
  F.cars.forEach(([model, len], i) => { const c = q.s + q.dir * (d - len / 2), k = len * 0.36; d -= len; const [u0, v0] = where(q.tor, c - k), [u1, v1] = where(q.tor, c + k), D = Math.hypot(u1 - u0, v1 - v0), f = q.dir * (i === F.cars.length - 1 && model.endsWith('Czolo') ? -1 : 1); out.push({ model, len, u: (u0 + u1) / 2, v: (v0 + v1) / 2, du: ((u1 - u0) / D) * f, dv: ((v1 - v0) / D) * f, f, head: i === 0, tail: i === F.cars.length - 1 }); });
  return out;
}
