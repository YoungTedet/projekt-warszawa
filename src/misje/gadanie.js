// Gadanie w trakcie partii: co chwilę coś mówi Tentacion X, a Oskar może mu odpowiedzieć, nie przerywając gry. Bez przeglądarki i three.js, więc sprawdza to scripts/szachy-test.mjs. Teksty: gadka.js, ekran i usta: szachista.js.
// Odpowiedzi zmieniają nastrój: dwa podpuszczenia i gra od ręki (słabiej o NASTROJ_ELO), dwie zaczepki za dużo i się skupia (mocniej o tyle samo). Spokojna odpowiedź cofa o krok, a co kilka ruchów mija samo.
import { TEMATY, UWAGI, ZMIANA } from './gadka.js';

export const NASTROJ_ELO = 100, PROG = 2, CZEKA = 9, MIJA = 6, BLAD = 250; // o ile elo zmienia się w nastroju; ile razy trzeba go podpuścić albo wkurzyć; s na odpowiedź; po ilu ruchach emocje opadają o krok; ile setnych piona to błąd wart słowa
const WAZNE = { tracihetmana: 9, bladT: 8, bladO: 7, przegapil: 6, szach: 5, szachOskara: 5, cofa: 5, dlugo: 4, traci: 3, bije: 3, szybko: 2, zly: 2 }, ZAWSZE = new Set(['tracihetmana', 'bladT', 'cofa', 'dlugo']);

export const zostaloTematow = (uzyte) => Object.values(TEMATY).flat().filter((q) => !uzyte.has(q.id)).length;

export class Gadanie {
  // slychac(co): każde zdarzenie, także to, którego sam nie skomentuje (reaguje na nie czat).
  // mow(q) pokazuje kwestię i zwraca, ile trwa; cicho(kto) koniec słów; pokaz(l | null) odpowiedzi do wyboru; zmiana(nastroj)
  constructor({ mow, cicho = () => {}, pokaz = () => {}, zmiana = () => {}, slychac = () => {}, los = Math.random, uzyte = [], skala = 0, piwo = false }) { Object.assign(this, { mow, cicho, pokaz, zmiana, slychac, los, skala, piwo }); this.uzyte = new Set(uzyte); this.nastroj = 'spokoj'; this.ruchow = 0; this.sytuacja = { ocena: 0, figur: 32 }; this.zdarzenie = null; this.odp = -1; this.czeka = false; this.poprzednio = null; this.zycie = this.zyj(); this.zycie.next(0); }
  get elo() { return this.nastroj === 'szybko' ? -NASTROJ_ELO : this.nastroj === 'zly' ? NASTROJ_ELO : 0; }
  // odp: numer wybranej odpowiedzi od 1 albo 0
  krok(dt, odp = 0) { this.odp = odp - 1; this.zycie.next(dt); }
  // Coś się stało na planszy. Ważniejsze wypiera mniej ważne; nie każde bicie jest warte słowa.
  zdarz(co, szansa = 0.75) { this.slychac(co); if (!ZAWSZE.has(co) && this.los() > szansa) return; if (!this.zdarzenie || WAZNE[co] >= WAZNE[this.zdarzenie.co]) this.zdarzenie = { co, t: 0 }; }
  // Ocena pozycji przed jego ruchem i po nim (mysli() w szachy.js, w setnych piona z jego strony). Błąd Oskara komentuje tylko wtedy, gdy sam go zauważył, a swój dopiero wtedy, gdy Oskar go wykorzystał albo przegapił, więc niczego nie podpowiada.
  ocen({ ocena, po }) {
    const b = this.poprzednio; if (b && Math.abs(b.po) < 1500 && Math.abs(ocena) < 2500) { const strata = ocena - b.po; if (b.blad) this.zdarz(strata < 120 ? 'bladT' : 'przegapil'); else if (strata >= BLAD && ocena - po < 120) this.zdarz('bladO', 1); }
    this.poprzednio = { po, blad: ocena - po >= BLAD }; this.sytuacja.ocena = po;
  }
  // Po każdym jego ruchu: emocje powoli opadają.
  poRuchu(sytuacja) { Object.assign(this.sytuacja, sytuacja); this.ruchow++; if (this.skala && this.ruchow % MIJA === 0) this.zmien(-Math.sign(this.skala), true); else if (this.nastroj !== 'spokoj') this.zdarz(this.nastroj, 0.3); }
  // Zwraca nowy nastrój, gdy się zmienił.
  zmien(o, glosno = false) {
    this.skala = Math.max(-PROG, Math.min(PROG, this.skala + o)); const byl = this.nastroj, jest = this.skala >= PROG ? 'szybko' : this.skala <= -PROG ? 'zly' : (byl === 'szybko' && this.skala > 0) || (byl === 'zly' && this.skala < 0) ? byl : 'spokoj'; if (jest === byl) return null;
    this.nastroj = jest; this.zmiana(jest); if (glosno) this.powie = this.jedna(ZMIANA[jest]); return jest;
  }
  skutek(s) { return this.zmien(s === 'podpusc' ? 1 : s === 'wkurz' ? -1 : -Math.sign(this.skala)); }
  jedna(l) { return l[Math.floor(this.los() * l.length)]; }
  // Kwestia z danej grupy, której jeszcze nie było; gdy były już wszystkie krótkie uwagi, zaczynają się od nowa, a rozmowy wracają dopiero w następnej partii.
  zGrupy(co) {
    const nowe = (l) => (l ?? []).filter((q) => !this.uzyte.has(q.id)), a = nowe(TEMATY[co]), b = nowe(UWAGI[co]), q = a.length && (!b.length || this.los() < 0.72) ? this.jedna(a) : b.length ? this.jedna(b) : null; if (q) { this.uzyte.add(q.id); return q; }
    if (!UWAGI[co]) return null; for (const w of UWAGI[co]) this.uzyte.delete(w.id); const inne = UWAGI[co].filter((w) => w !== this.ostatnia); return inne.length ? this.jedna(inne) : null;
  }
  temat() { const { ocena, figur } = this.sytuacja, l = [], p = this.los(); if (this.ruchow < 3) l.push('start'); if (figur <= 12) l.push('koncowka'); if (this.piwo && p < 0.5) l.push('piwo'); if (ocena > 180 && p < 0.75) l.push('wygrywa'); if (ocena < -180 && p < 0.75) l.push('przegrywa'); return [...l, 'spokoj', ...(this.piwo ? ['piwo'] : [])].reduce((q, co) => q ?? this.zGrupy(co), null); }
  *zyj() {
    let przerwa = 2.2, dt = yield; for (;;) {
      const z = this.zdarzenie; let q = null; if (this.powie) { q = this.powie; this.powie = null; } else if (z) { if ((z.t += dt) > 7) this.zdarzenie = null; else if (przerwa < 3.5 || ZAWSZE.has(z.co)) { this.zdarzenie = null; q = this.zGrupy(z.co); } } else if (przerwa <= 0) q = this.temat();
      if (q) { yield* this.wymiana(q); przerwa = 4.5 + this.los() * 5; } else if (przerwa <= 0) przerwa = 4; dt = yield; przerwa -= dt;
    }
  }
  *powiedz(q) { this.ostatnia = q; const czas = this.mow(q); for (let t = 0; t < czas; ) t += yield; this.cicho(q.kto); }
  *wymiana(q) {
    if (!q.odp) return yield* this.powiedz(q); this.ostatnia = q; const czas = this.mow(q), l = q.odp.map((o) => [this.los(), o]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); let o = null, cicho = false; this.czeka = true; this.pokaz(l);
    for (let t = 0; t < czas + CZEKA && !o; ) { t += yield; if (t > 0.4) o = l[this.odp] ?? null; if (t > czas && !cicho) { cicho = true; this.cicho('T', true); } } this.pokaz(null); this.czeka = false; if (!cicho) this.cicho('T', true);
    if (!o) { this.cicho('T'); if (this.los() < 0.3) { const m = this.zGrupy('milczy'); if (m) yield* this.powiedz(m); } return; }
    yield* this.powiedz(o); const n = this.skutek(o.skutek); yield* this.powiedz(n ? this.jedna(ZMIANA[n]) : o.dalej);
  }
}
