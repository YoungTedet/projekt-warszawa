// Widownia kina letniego „Odlot” (landmarks/kino-odlot.js): nocą ludzie na leżakach i w kolejce do baru, za dnia nikogo.
// Widz ma 19 póz (`lezak` w clips.js) i powoli przechodzi z jednej w drugą: poprawia się, pije, pokazuje na ekran, szepcze do sąsiada, a przy zabawnym ujęciu część widowni się śmieje.
import { People, gaze } from './crowd.js';
import { CLIPS, rowOf, MAX_PEOPLE } from './human.js';
import { person } from './wardrobe.js';
import { seatLift } from './siedziska.js';
import { KINO, WIDZOWIE, STOJACY, patrzy } from '../landmarks/kino-odlot.js';
import { worldUniforms } from '../world/shared.js';

const ZASIEG = 150, STILL = ['tote', 'backpack', 'cross'], FILM = 42, SMIECH = [31.4, 34.5]; // sekundy filmu (decor/kino-film.js), w których widownia się śmieje
const ZAPAS = 170; // miejsca w puli dla osób, które powstają dopiero przy graczu: pasażerów pojazdów (110), skaterów, rodzin
const PARY = [0, 2, 4, 6, 11], gladko = (t) => t * t * (3 - 2 * t);
const poza = (i) => CLIPS.lezak.row + 0.5 + i;

export class Widownia {
  constructor(scene) { this.pool = People.of(scene); this.osoby = null; this.noc = false; this.pool.hooks.push((dt, t, C) => this.klatka(dt, t, C)); }
  // Postacie powstają dopiero przy pierwszym seansie, do którego gracz się zbliży; część miejsc w puli zostaje dla reszty miasta.
  obsadz() {
    const wolne = MAX_PEOPLE - this.pool.free - ZAPAS, blisko = (q) => q.l.s * 100 + q.l.r, L = [...WIDZOWIE].sort((a, b) => blisko(a) - blisko(b)).slice(0, Math.max(0, wolne - STOJACY.length)), S = wolne > STOJACY.length ? STOJACY : [];
    const nowa = (o) => this.pool.add({ live: false, y: 0, rowA: 1, rowB: 1, mix: 0, turn: 0, nod: 0, twist: 0, eye: 0, eyeY: 0, until: 0, talk: null, play: null, dodge: null, open: 0, smile: 0, brow: 0, inside: 0, ...o });
    this.osoby = [
      ...L.map((w) => { const kubek = (w.nr * 7) % 10 < 3, [x, z] = KINO.w(w.l.u, w.l.v), p = nowa({ x, z, ang: patrzy(w.l), clip: 'lezak', shift: w.seed * 7, l: w.l, kubek, para: kubek ? 8 : PARY[Math.floor(w.seed * 97) % PARY.length], teraz: 0, t0: 0, dl: 1 }); this.pool.dress(p, person(w.seed, { clip: 'sit', with: kubek ? ['cup'] : [], without: STILL })); p.y = seatLift(p.who) * 0.8; p.teraz = p.para; p.rowA = p.rowB = poza(p.para); return p; }),
      ...S.map((s) => { const p = nowa({ x: s.x, z: s.z, ang: s.ang, clip: s.clip, shift: s.seed * 7, inside: s.opt?.inside ?? 0 }); this.pool.dress(p, person(s.seed, { ...s.opt, clip: s.clip, with: s.clip === 'phone' ? ['phone'] : [], without: [] })); return p; }),
    ];
    // Sąsiedzi na leżakach obok siebie, którzy od czasu do czasu szepczą.
    const M = new Map(this.osoby.filter((p) => p.l).map((p) => [[p.l.s, p.l.r, p.l.k, p.l.i].join(), p])); for (const p of this.osoby) if (p.l) p.obok = M.get([p.l.s, p.l.r, p.l.k, p.l.i + 1].join()) ?? null;
  }
  zmien(p, i, t, dl) { p.rowA = p.rowB; p.rowB = poza(i); p.mix = 0; p.t0 = t; p.dl = dl; p.teraz = i; }
  klatka(dt, t, C) {
    const [u, v] = KINO.l(C.x, C.z), noc = worldUniforms.uNight.value > 0.5 && Math.hypot(u - 172, v) < ZASIEG; if (noc !== this.noc) { this.noc = noc; if (noc && !this.osoby) this.obsadz(); for (const p of this.osoby ?? []) p.live = noc; } if (!noc) return;
    const film = t % FILM, smiech = film > SMIECH[0] && film < SMIECH[1];
    for (const p of this.osoby) {
      if (!p.l) { p.rowA = rowOf(p.clip, t / CLIPS[p.clip].dur + p.shift); if (p.clip === 'talk') p.mix = 0; continue; }
      p.mix = gladko(Math.min(1, (t - p.t0) / p.dl)); p.smile += ((smiech && p.shift % 1 < 0.7 ? 0.9 : 0) - p.smile) * Math.min(1, dt * 3);
      if (Math.hypot(p.x - C.x, p.z - C.z) < 40) { if (t > p.until) { p.until = t + 2 + Math.random() * 6; p.eye = (Math.random() - 0.5) * (Math.random() < 0.15 ? 1.1 : 0.2); p.eyeY = (Math.random() - 0.5) * 0.12; } gaze(p, p.teraz > 12 && p.teraz < 17 ? 0 : p.eye, p.eyeY, dt, 0.1); }
      if (t < p.t0 + p.dl) continue;
      if (smiech && !p.smial && p.shift % 1 < 0.4) { p.smial = true; this.zmien(p, 17, t, 0.5); p.czeka = t + 1.6 + (p.shift % 1); continue; } if (!smiech) p.smial = false; if (t < (p.czeka ?? 0)) continue;
      const q = p.obok, r = Math.random();
      if (q && r < 0.05 && t > q.t0 + q.dl && t > (q.czeka ?? 0)) { this.zmien(p, 13, t, 0.9); this.zmien(q, 15, t, 1.1); p.czeka = q.czeka = t + 3 + Math.random() * 4; } // szept
      else if (r < 0.07) { this.zmien(p, 18, t, 0.7); p.czeka = t + 1.8; } else if (p.kubek && r < 0.3) { this.zmien(p, p.teraz === 10 ? 9 : 10, t, 0.9); p.czeka = t + 1.4; }
      else { if (!p.kubek && r > 0.82) p.para = PARY[Math.floor(Math.random() * PARY.length)]; const i = p.teraz === p.para ? p.para + 1 : p.para; this.zmien(p, i, t, p.teraz >= p.para && p.teraz <= p.para + 1 ? 2.4 + Math.random() * 2.5 : 1.2); p.czeka = t + p.dl + Math.random() * 5; }
    }
  }
}
