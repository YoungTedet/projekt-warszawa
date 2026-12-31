// Skater z zapisu: gracz widzi samego siebie z boku. Ma te same pola co filmowany skater na żywo (film/aktor.js), więc nadaje się wprost do filmowania z deski (film/filmowanie.js).
import { Aktor } from '../film/aktor.js';
import { Droga } from '../film/pilot.js';
import { Odtwarzacz } from './zapis.js';
const ZOSTAW = 1.2; // s jazdy na wyjście z ujęcia: tyle trwa ściemnienie po ostatnim triku

export class Duch extends Aktor {
  constructor(g) { super(g, g.skate.rider.fig.blizniak(), null); this.rider.style = g.skate.rider.style; this.s.slideLeft = () => this.s.zostalo; this.jedzie = false; this.t = 0; this.tempo = 1; }
  wczytaj(L) { this.L = L; this.o = new Odtwarzacz(L); this.szlak = new Droga(this.o.droga()); this.trasa = { droga: this.szlak.p, y: L.n[1] }; return this.trasa; }
  get droga() { return this.szlak; }
  get metr() { return this.m; }
  get koniec() { return this.t >= Math.max(this.o.czas - ZOSTAW, (this.L.triki.at(-1)?.do ?? 0) + 0.3); }
  get trwa() { return this.L.triki.find((q) => this.t >= q.od && this.t <= q.do + 0.15) ?? null; }
  get zaraz() { const q = this.L.triki.find((p) => p.od > this.t); return q ? { q, za: q.od - this.t } : null; }
  ustaw() { this.gleba = null; this.jedzie = false; this.m = 0; const F = this.g.walkers?.fright; if (F && !F.goscie.includes(this.gosc)) F.goscie.push(this.gosc); this.skocz(0); this.rider.root.visible = true; }
  jedz() { this.jedzie = true; }
  // Dowolna chwila zapisu. Sprężyny ciała ruszają od nowa, więc parę klatek dochodzą do pozy.
  skocz(t) { const s = this.s; this.t = Math.min(this.o.czas, Math.max(0, t)); this.o.ustaw(s, this.t); this.rider.mount(s, null); this.rider.step = null; for (let i = 0; i < 24; i++) this.rider.update(s, 1 / 60); this.m = this.szlak.metr(s.x, s.z); this.widac(0); }
  krok(dt) {
    const s = this.s, d = this.jedzie ? dt * this.tempo : 0, od = this.t; this.t = Math.min(this.o.czas, od + d); if (d) { for (const q of this.o.zdarzenia(od, this.t)) this.deska?.event(q.typ, q.d); this.o.ustaw(s, this.t); this.rider.update(s, d); this.m = this.szlak.metr(s.x, s.z, this.m); } this.widac(this.t > od ? s.v : 0);
  }
  widac(v) { const s = this.s; Object.assign(this.gosc, { x: s.x, y: s.y, z: s.z, ang: -s.dir - Math.PI / 2, v, live: true, straszy: v > 1.2 ? 'filmowany' : null }); if (v) this.dzwiek(); else this.deska?.frame(null); }
}
