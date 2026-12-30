// Kamerzysta na desce: jedzie za filmowanym i celuje kamerą trzymaną nisko za górny uchwyt, jak w filmach na desce. Zamienia proste polecenia na wejście fizyki deski (src/skate/skater.js) i liczy, dokąd patrzy kamera. Bez three.js i bez DOM, więc jeździ nim też bot w teście.
// Polecenia `we`: skret −1…1, gaz −1…1 (puszczony: trzyma tempo skatera), cx/cy celowanie −1…1, mx/my celowanie myszą (rad), zoom −1…1, skok, srodek.
import { Droga } from './pilot.js';
import { OKO, STYLE, TAN } from './ocena.js';
const { sin, cos, max, min, abs, atan2, exp, hypot, sign } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), wrap = (a) => atan2(sin(a), cos(a));
export const RAMIE = 0.5, WYSOKO = 1.05, ZOOM = [0.8, 2.6]; // m: jak daleko od ciała i jak wysoko nad deską jest kamera; zakres zbliżenia
const krzywa = (v) => v * (0.35 + 0.65 * abs(v));

export class Operator {
  // droga: linia filmowanego (Droga albo lista punktów), bok: po której stronie jedzie kamerzysta, pomoc: mnożnik podpowiadania ręce i kierownicy.
  constructor(droga, { styl = 'blisko', bok = 1.6, pomoc = 1 } = {}) { this.droga = droga instanceof Droga ? droga : new Droga(droga); this.styl = STYLE[styl]; this.bok = bok; this.pomoc = pomoc; this.zoom = this.styl.zoom ?? 1; this.t = 0; this.yaw = this.pitch = 0; this.y = null; this.wstrzas = 0; this.szum = [0, 0]; this.m = 0; this.dal = 0; }
  // Kamera od razu na filmowanym.
  wyceluj(s, cel) { for (let n = 0; n < 3; n++) this.naCel(s, cel); }
  naCel(s, cel) { const k = this.kam(s), dx = cel.x - k.p[0], dz = cel.z - k.p[2]; this.yaw = atan2(-dx, -dz); this.pitch = atan2(cel.y + (this.styl.srodek ?? 0.95) - k.p[1], hypot(dx, dz)); this.byl = null; }
  // Wejście deski w tej klatce. cel: { x, y, z, v }, metr: gdzie na swojej drodze jest filmowany.
  jazda(dt, we, s, cel, metr, stoi = false) {
    const D = this.droga; this.m = D.metr(s.x, s.z, this.m); this.dal = metr - this.m; const NIC = { gest: true, fwd: 0, back: 0, side: 0, crouch: 0 }; if (stoi) return { ...NIC, back: s.v > 0.1 ? 1 : 0 };
    const gaz = we.gaz ?? 0, tempo = gaz > 0.25 ? cel.v + 1 + 2.4 * gaz : clamp(cel.v + clamp((this.dal - this.styl.dystans) * 0.4, -1.2, 0.15), 0, 8), hamuje = gaz < -0.3;
    // Bez gałki deska sama trzyma się linii obok skatera, ale luźno: ominięcie ludzi i ciasne zakręty są po stronie gracza.
    const [ax, az] = D.punkt(this.m + 3.2 + s.v * 0.3), [bx, bz] = D.punkt(this.m + 4.2 + s.v * 0.3), px = ax - (bz - az) * this.bok, pz = az + (bx - ax) * this.bok, sam = clamp(-wrap(atan2(-(px - s.x), -(pz - s.z)) - s.dir) * 1.5 * this.pomoc, -0.8, 0.8), side = abs(we.skret ?? 0) > 0.12 ? we.skret : sam;
    return { ...NIC, side: clamp(side, -1, 1), fwd: !hamuje && s.v < tempo - 0.35 ? 1 : 0, goal: max(1.5, tempo), back: hamuje || s.v > tempo + 0.9 ? 1 : 0, ...(we.skok && s.state === 'roll' ? { flick: { k: 0.7 } } : {}) };
  }
  // Celowanie: gałka, mysz i lekka pomoc, która ciągnie do skatera, gdy jest blisko kadru. Ręka trochę pływa, mocniej na nierównym i po lądowaniu.
  celuj(dt, we, s, cel, stoi = false) {
    this.t += dt; this.zoom = clamp(this.zoom * exp((we.zoom ?? 0) * dt * 1.1), ...ZOOM); const k = this.kam(s, dt), dx = cel.x - k.p[0], dz = cel.z - k.p[2], chce = [atan2(-dx, -dz), atan2(cel.y + (this.styl.srodek ?? 0.95) - k.p[1], hypot(dx, dz))], cx = we.cx ?? 0, cy = we.cy ?? 0, reka = min(1, hypot(cx, cy)) > 0.1 || !!(we.mx || we.my), tan = 1 / this.zoom;
    const e = [wrap(chce[0] - this.yaw), chce[1] - this.pitch], blisko = clamp(1.7 - hypot(...e) / (0.4 * tan)); if (we.srodek) this.szukaj = 0.35; this.szukaj = max(0, (this.szukaj ?? 0) - dt);
    const w = this.byl && dt > 0 ? [clamp(wrap(chce[0] - this.byl[0]) / dt, -3, 3), clamp((chce[1] - this.byl[1]) / dt, -2, 2)] : [0, 0]; this.byl = chce; const idzie = 0.3 * blisko * min(1.6, this.pomoc), ciagnie = this.szukaj ? 9 : stoi ? 4 : (reka ? 0.95 : 0.1) * blisko * this.pomoc;
    const T0 = this.t, plywa = [0.16 * sin(T0 * 0.63 + 0.6) + 0.1 * sin(T0 * 1.37), 0.07 * sin(T0 * 0.71 + 1.9) + 0.06 * sin(T0 * 1.13)]; // rad/s: ramię powoli ucieka na boki, więc trzeba je poprawiać
    this.yaw += (plywa[0] - krzywa(cx) * 2.1 * tan ** 0.6 + w[0] * idzie) * dt + e[0] * (1 - exp(-dt * ciagnie)) + (we.mx ?? 0) * tan; this.pitch = clamp(this.pitch + (plywa[1] + krzywa(cy) * 1.3 * tan ** 0.6 + w[1] * idzie * 0.6) * dt + e[1] * (1 - exp(-dt * ciagnie)) + (we.my ?? 0) * tan, -1.2, 0.9); this.yaw = wrap(this.yaw);
    this.wstrzas = max(this.wstrzas * exp(-dt * 5), s.impact ?? 0, (s.drga ?? 0) * 0.5); const a = 0.012 + 0.0045 * min(8, s.v) + 0.05 * this.wstrzas, T = this.t; this.szum = [a * (0.6 * sin(T * 2.3) + 0.4 * sin(T * 5.1 + 1)), a * (0.6 * sin(T * 2.9 + 2) + 0.5 * sin(T * 6.7))];
  }
  // Kamera w świecie: { p, yaw, pitch, tan, K }; przy zbliżeniu rybie oko znika. Wysokość jest wygładzona, żeby krawężnik nie szarpał obrazem.
  kam(s, dt = 0) { const K = OKO * clamp(1 - (this.zoom - 1) / 1.2); const h = s.y + WYSOKO; this.y = this.y === null || abs(h - this.y) > 1 ? h : this.y + (h - this.y) * (1 - exp(-dt * 14)); return { p: [s.x - sin(this.yaw) * RAMIE, this.y, s.z - cos(this.yaw) * RAMIE], yaw: this.yaw + this.szum[0], pitch: this.pitch + this.szum[1], tan: (TAN / this.zoom) * (1 + K), K }; }
}
