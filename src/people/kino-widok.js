// Widownia kina letniego „Odlot” (landmarks/kino-odlot.js): nocą ludzie na leżakach i w kolejce do baru, o złotej godzinie dopiero się schodzą, za dnia nikogo.
// Widz ma 19 póz (`lezak` w clips.js) i powoli przechodzi z jednej w drugą: poprawia się, pije, pokazuje na ekran, szepcze do sąsiada, a przy zabawnym ujęciu część widowni się śmieje.
import { People, gaze, stride } from './crowd.js';
import { CLIPS, rowOf, MAX_PEOPLE } from './human.js';
import { person } from './wardrobe.js';
import { seatLift } from './siedziska.js';
import { KINO, WIDZOWIE, STOJACY, WEJSCIA, dojscie, patrzy } from '../landmarks/kino-odlot.js';
import { worldUniforms } from '../world/shared.js';

const ZASIEG = 150, STILL = ['tote', 'backpack', 'cross'], FILM = 42, SMIECH = [31.4, 34.5]; // sekundy filmu (decor/kino-film.js), w których widownia się śmieje
const ZAPAS = 170; // miejsca w puli dla osób, które powstają dopiero przy graczu: pasażerów pojazdów (110), skaterów, rodzin
const PARY = [0, 2, 4, 6, 11], gladko = (t) => t * t * (3 - 2 * t);
const poza = (i) => CLIPS.lezak.row + 0.5 + i;

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), DZIEN = 0, ZLOTA = 1, NOC = 2, NARAZ = 12, SIADA = 1.5;

export class Widownia {
  constructor(scene) { this.pool = People.of(scene); this.osoby = []; this.miejsca = new Map(); this.kolejka = null; this.pora = -1; this.odkad = 0; this.on = false; this.pool.hooks.push((dt, t, C) => this.klatka(dt, t, C)); }
  // Kto ma powstać, od najwcześniejszych. Część miejsc w puli zostaje dla reszty miasta, więc przy pełnej puli widownia jest mniejsza.
  spis() {
    const wolne = MAX_PEOPLE - this.pool.free - ZAPAS, blisko = (q) => q.l.s * 100 + q.l.r, S = wolne > STOJACY.length ? STOJACY : [], L = [...WIDZOWIE].sort((a, b) => a.kiedy - b.kiedy || blisko(a) - blisko(b)).slice(0, Math.max(0, wolne - S.length));
    return [...S.map((s) => ({ s, kiedy: -1 })), ...L.map((w) => ({ w, kiedy: w.kiedy }))];
  }
  stworz({ s, w }) {
    const nowa = (o) => this.pool.add({ live: false, y: 0, rowA: 1, rowB: 1, mix: 0, turn: 0, nod: 0, twist: 0, eye: 0, eyeY: 0, until: 0, talk: null, play: null, dodge: null, open: 0, smile: 0, brow: 0, inside: 0, ...o });
    if (s) { const p = nowa({ x: s.x, z: s.z, ang: s.ang, clip: s.clip, shift: s.seed * 7, inside: s.opt?.inside ?? 0 }); this.pool.dress(p, person(s.seed, { ...s.opt, clip: s.clip, with: s.clip === 'phone' ? ['phone'] : [], without: [] })); this.osoby.push(p); return p; }
    const kubek = (w.nr * 7) % 10 < 3, [x, z] = KINO.w(w.l.u, w.l.v), p = nowa({ x, z, ang: patrzy(w.l), clip: 'lezak', shift: w.seed * 7, l: w.l, kiedy: w.kiedy, kubek, para: kubek ? 8 : PARY[Math.floor(w.seed * 97) % PARY.length], teraz: 0, t0: 0, dl: 1, f: 0, speed: 0, pace: 1.1 + 0.25 * w.seed, gait: 2, px: x, pz: z, v: 0 });
    this.pool.dress(p, person(w.seed, { clip: 'sit', with: kubek ? ['cup'] : [], without: STILL })); p.siedzi = [x, z, seatLift(p.who) * 0.8]; p.chod = p.woman ? 'walkW' : 'walkM'; this.osoby.push(p);
    // Sąsiedzi na leżakach obok siebie, którzy od czasu do czasu szepczą.
    const k = (d) => [w.l.s, w.l.r, w.l.k, w.l.i + d].join(), M = this.miejsca; M.set(k(0), p); p.obok = M.get(k(1)) ?? null; if (M.has(k(-1))) M.get(k(-1)).obok = p; return p;
  }
  // Stan osoby w chwili, gdy gracz zbliża się do kina albo zmienia się pora: siedzi, dopiero przyjdzie albo jej nie ma.
  ustaw(p, t) {
    const minelo = t - this.odkad; p.trasa = null; p.siada = 0; p.live = this.on && (this.pora === NOC || (this.pora === ZLOTA && (p.l ? p.kiedy <= minelo : true))); p.idzie = p.live || !p.l ? 0 : this.on && p.kiedy < Infinity ? this.odkad + p.kiedy : Infinity; if (p.l) this.posadz(p, t);
  }
  posadz(p, t) { [p.x, p.z, p.y] = p.siedzi; p.ang = patrzy(p.l); p.clip = 'lezak'; p.siada = 0; p.trasa = null; p.teraz = p.para; p.rowA = p.rowB = poza(p.para); p.mix = 0; p.t0 = t; p.dl = 1; p.ox = p.oz = 0; }
  widac(x, z) { const C = this.pool.cam, dx = x - C.x, dz = z - C.z, d = Math.hypot(dx, dz); return d < 4 || (d < 90 && (dx * C.fx + dz * C.fz) / d > Math.cos(Math.atan(C.k) + 0.12)); }
  // Widz rusza z wejścia, na które gracz akurat nie patrzy. Gdy patrzy na wszystkie, czeka.
  rusz(p, t) {
    const W = WEJSCIA.map((w, i) => i).filter((i) => !this.widac(...KINO.w(...WEJSCIA[i][0]))); if (!W.length) { p.idzie = t + 3; return; }
    const bok = ((p.shift * 13) % 1 - 0.5) * 0.4; p.trasa = dojscie(p.l, W[Math.floor(((p.shift * 31) % 1) * W.length)]).map(([u, v], i, P) => KINO.w(u, v + (i < P.length - 2 && p.l.s !== 2 ? bok : 0))); p.i = 1; [p.x, p.z] = p.trasa[0]; const [x, z] = p.trasa[1];
    Object.assign(p, { live: true, idzie: 0, y: 0, ang: Math.atan2(z - p.z, x - p.x), clip: p.chod, rest: 'idle', px: p.x, pz: p.z, v: p.pace, speed: p.pace, was: p.pace, gait: 0, f: p.shift % 1, mix: 1, stoi: 0 });
  }
  idz(p, dt, t) {
    const ost = p.i === p.trasa.length - 1, [x, z] = p.trasa[p.i], dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), far = !ost || d > 0.05; if (!ost && d < 0.45) { p.i++; return this.idz(p, dt, t); }
    const goal = far && !(ost && d < 0.25) ? Math.atan2(dz, dx) : patrzy(p.l), off = wrap(goal - p.ang); p.ang += clamp(off, -dt * 3.2, dt * 3.2); p.v += clamp((far ? Math.min(p.pace * (Math.abs(off) > 0.7 ? 0.45 : 1), ost ? 0.25 + d * 1.5 : 9) : 0) - p.v, -dt * 3.5, dt * 1.8);
    if (far) { const m = Math.min(d, p.v * dt), prosto = ost || d < 1.2 || Math.abs(off) > 1.2, a = prosto ? Math.atan2(dz, dx) : p.ang; p.x += Math.cos(a) * m; p.z += Math.sin(a) * m; }
    p.clip = p.chod; stride(p, dt); gaze(p, 0, 0, dt); if (far) return; p.stoi += dt; if (Math.abs(off) > 0.12 || p.stoi < 0.5) return;
    p.siada = t; p.skad = [p.x, p.z]; p.trasa = null; p.clip = 'lezak'; p.ox = p.oz = 0; p.stal = rowOf('idle', p.shift); p.teraz = p.para;
  }
  siadaj(p, t) {
    const k = Math.min(1, (t - p.siada) / SIADA), e = gladko(k), h = gladko(clamp((k - 0.15) / 0.85, 0, 1)); p.rowA = p.stal; p.rowB = poza(p.para); p.mix = e; const [x, z, y] = p.siedzi; p.x = p.skad[0] + (x - p.skad[0]) * e; p.z = p.skad[1] + (z - p.skad[1]) * e; p.y = y * h; if (k >= 1) this.posadz(p, t);
  }
  zmien(p, i, t, dl) { p.rowA = p.rowB; p.rowB = poza(i); p.mix = 0; p.t0 = t; p.dl = dl; p.teraz = i; }
  klatka(dt, t, C) {
    const [u, v] = KINO.l(C.x, C.z), n = worldUniforms.uNight.value, pora = n > 0.5 ? NOC : n > 0.05 ? ZLOTA : DZIEN, on = pora !== DZIEN && Math.hypot(u - 172, v) < ZASIEG;
    if (pora !== this.pora || on !== this.on) { if (pora !== this.pora) { this.pora = pora; this.odkad = t; } this.on = on; if (on) this.kolejka ??= this.spis(); for (const p of this.osoby) this.ustaw(p, t); } if (!on) return;
    for (let i = 0; i < NARAZ && this.kolejka.length && (pora === NOC || this.kolejka[0].kiedy < Infinity); i++) this.ustaw(this.stworz(this.kolejka.shift()), t); // po kilkanaście osób na klatkę, żeby nie zacinało
    const film = t % FILM, smiech = pora === NOC && film > SMIECH[0] && film < SMIECH[1];
    for (const p of this.osoby) {
      if (!p.l) { p.rowA = rowOf(p.clip, t / CLIPS[p.clip].dur + p.shift); if (p.clip === 'talk') p.mix = 0; continue; }
      if (!p.live) { if (p.idzie && t > p.idzie) this.rusz(p, t); continue; } if (p.trasa) { this.idz(p, dt, t); continue; } if (p.siada) { this.siadaj(p, t); continue; }
      p.mix = gladko(Math.min(1, (t - p.t0) / p.dl)); p.smile += ((smiech && p.shift % 1 < 0.7 ? 0.9 : 0) - p.smile) * Math.min(1, dt * 3);
      if (Math.hypot(p.x - C.x, p.z - C.z) < 40) { if (t > p.until) { p.until = t + 2 + Math.random() * 6; p.eye = (Math.random() - 0.5) * (Math.random() < 0.15 ? 1.1 : 0.2); p.eyeY = (Math.random() - 0.5) * 0.12; } gaze(p, p.teraz > 12 && p.teraz < 17 ? 0 : p.eye, p.eyeY, dt, 0.1); }
      if (t < p.t0 + p.dl) continue;
      if (smiech && !p.smial && p.shift % 1 < 0.4) { p.smial = true; this.zmien(p, 17, t, 0.5); p.czeka = t + 1.6 + (p.shift % 1); continue; } if (!smiech) p.smial = false; if (t < (p.czeka ?? 0)) continue;
      const q = p.obok?.live && !p.obok.trasa && !p.obok.siada ? p.obok : null, r = Math.random();
      if (q && r < 0.05 && t > q.t0 + q.dl && t > (q.czeka ?? 0)) { this.zmien(p, 13, t, 0.9); this.zmien(q, 15, t, 1.1); p.czeka = q.czeka = t + 3 + Math.random() * 4; } // szept
      else if (r < 0.07) { this.zmien(p, 18, t, 0.7); p.czeka = t + 1.8; } else if (p.kubek && r < 0.3) { this.zmien(p, p.teraz === 10 ? 9 : 10, t, 0.9); p.czeka = t + 1.4; }
      else { if (!p.kubek && r > 0.82) p.para = PARY[Math.floor(Math.random() * PARY.length)]; const i = p.teraz === p.para ? p.para + 1 : p.para; this.zmien(p, i, t, p.teraz >= p.para && p.teraz <= p.para + 1 ? 2.4 + Math.random() * 2.5 : 1.2); p.czeka = t + p.dl + Math.random() * 5; }
    }
  }
}
