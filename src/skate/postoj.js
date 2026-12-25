// Dłuższy postój: skater schodzi z deski, podnosi ją za nos i ogon i trzyma oburącz nad głową, kółkami do góry. Bez three.js.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const WAIT = 15, HOLD = 9, LONG = 3; // s: po ilu sekundach bezruchu, jak długo trzyma, ile trwa podnoszenie
export const DROP = 0.47, GO = 0.38; // s: opadanie deski puszczonej znad głowy; krok, przy którym przednia stopa stoi na blacie i można się odepchnąć
const OFF = 0.72, SIDE = -0.27; // zejście to odwrócone wejście z rider.js (step), od strony pięt

export class Postoj {
  constructor() { this.reset(); this.push = false; this.last = null; }
  reset() { this.idle = 0; this.t = 0; this.up = this.cut = false; this.c = undefined; this.from = null; }
  // Gracz coś wcisnął. true = skater jeszcze wraca na deskę i ruszenie musi chwilę poczekać, bo inaczej stopy sunęłyby po ziemi.
  wake(inp) { if (this.t <= 0) return false; if (inp.fwd || inp.back || inp.side || inp.crouch || inp.flick || inp.trick || inp.kick || inp.heel || inp.shove || inp.manual || inp.man) this.cut = true; this.push = !!inp.fwd && !inp.crouch && !inp.flick && !inp.trick; return true; }
  // still: nic się nie dzieje i gracz nic nie wciska. Zwraca null albo { step, reach, lift, k } (0…1).
  update(still, dt, air = false) {
    this.idle = still ? this.idle + dt : 0; this.up = still && this.idle > WAIT && this.idle < WAIT + LONG + HOLD; if (this.idle > 2 * WAIT + LONG + HOLD) this.idle = WAIT;
    if (!still && this.t > 0) this.cut = true;
    if (this.cut) { // gracz rusza: skater od razu rzuca deskę przed siebie i wchodzi na nią, zanim opuści ręce; najwyżej ok. 0,6 s
      this.idle = 0; this.up = false; const c = (this.c ??= { t: 0, u: clamp((this.t - 1.4) / 1.5), a: OFF * (1 - clamp(this.t / 0.9)), last: this.last }); c.t += air ? 9 : dt;
      const T = DROP * Math.sqrt(ease(c.u)), e = T > 0 ? ease(c.u) * (1 - clamp(c.t / T) ** 1.7) : 0, a = c.a + Math.max(0, c.t - Math.max(0, T - 0.22)), end = this.push && !this.full ? GO : OFF;
      if (a >= end) { this.reset(); this.from = air ? null : a; return null; }
      return { go: end === GO, step: a, bend: c.last.bend * (1 - ease(clamp(c.t / 0.25))), reach: c.last.reach * (1 - ease(clamp(c.t / 0.42))), lift: 0.5 - Math.sin(Math.asin(1 - 2 * e) / 3), k: c.last.k * (1 - ease(clamp(c.t / Math.max(0.25, T)))) };
    }
    this.t = clamp(this.t + (this.up ? dt : -dt * (air ? 20 : 0.7)), 0, LONG); if (this.t <= 0) return null;
    const t = this.t, b = this.up ? t : t - 0.12 /* przy odkładaniu ciało schyla się przed deską */, up = clamp((t - 1.4) / 1.5); return (this.last = { step: OFF * (1 - clamp(t / 0.9)), bend: ease(clamp((b - 0.6) / 0.6)) * (1 - ease(clamp((b - 1.5) / 0.75))), reach: ease(clamp((t - 0.75) / 0.6)), lift: up, k: ease(clamp((t - 0.7) / 0.5)) });
  }
}
// Tor deski w układzie postaci (x przód, z wzdłuż deski): od ziemi łukiem przed ciałem nad głowę, w drugiej połowie obrót kółkami do góry.
const TOP = 1.93; // m: osie deski nad ziemią; blat wypada tuż nad włosami (przy lekko ugiętych kolanach sięgają 1,79)
export const raise = (u, y0) => { const e = ease(u), arc = Math.sin(Math.PI * clamp(u)); return { at: [SIDE * e + 0.04 * e + 0.2 * arc, y0 + (TOP - y0) * e, 0], roll: Math.PI * ease(clamp((u - 0.25) / 0.6)), tip: 0.09 * e }; };
// Ciało nad głową: stopy na szerokość bioder, lekki skręt, wzrok w bok; bend = przykucnięcie po deskę.
export const body = (q, T) => { const s = 0.012 * Math.sin(T * 1.3), low = q.bend, e = ease(q.lift); return { hip: [SIDE + 0.02 - 0.1 * low + s * 0.5, 0.925 - 0.47 * low - 0.03 * e, 0.02 + s], pelvis: [0.05 * e, 0.7 * low, 0.02 * e], spine: [0.05 * e, 0.46 * low - 0.03 * e, 0], chest: [0.08 * e, 0.36 * low - 0.05 * e, -0.03 * e], look: [0.7 * e, 0.75 * low + -0.08 * e, 0.05 * e] }; };
// Nadgarstki przy końcach blatu, w układzie deski; UNDER: nad głową dłonie podpierają blat od spodu, o tyle niżej.
export const ENDS = [[0, 0.1, -0.36], [0, 0.1, 0.36]], UNDER = 0.06;
export { mix, SIDE };
