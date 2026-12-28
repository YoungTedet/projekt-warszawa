// Ujęcia misji „Statysta”: co jest na taśmie, kiedy trzeba coś zrobić i za co reżyser przerywa. Czysta logika bez three.js; ruch i obraz są w statysta.js.
import { BRZEG, KARTONY, OKRUSZKI, ZA_AKTORAMI, ZNAK, widac } from './miejsce.js';
import { FILM, MINY } from './kwestie.js';
const { abs, hypot } = Math;
export const DUBLE = [{ id: 'spacer', nazwa: 'Przechodzień' }, { id: 'miny', nazwa: 'Przechodzień, który czuje' }, { id: 'skok', nazwa: 'Smutek na kołach', deska: true }, { id: 'golab', nazwa: 'Gołąb' }, { id: 'sekwencja', nazwa: 'Balet', deska: true }, { id: 'kartony', nazwa: 'Kartony', deska: true }];
export const SCENA = 12, UJECIE = 47, KROK = 1.55, BIEG = 3.4, PTAK = 1.25, DZIOBIE = 0.55; // numer sceny i pierwszego ujęcia na klapsie (czterdzieści sześć już się nie udało); m/s: chód, bieg i krok gołębia; s: jedno dziobnięcie
export const dlugosc = (t) => 0.75 + t.length / 15.5;

// Taśma: kwestie aktorów z czasem. t0–t1 kwestii, `haslo`: chwila, w której pada słowo-klucz.
export function tasma(l, od = 1.2) {
  let t = od, haslo = null; const k = l.map((q) => { t += q.przerwa ?? 0.25; const t0 = t, d = dlugosc(q.tekst); t += d; if (q.slowo) haslo = t0 + d * 0.92 * (q.tekst.indexOf(q.slowo) / q.tekst.length); return { ...q, t0, t1: t }; });
  return { l: k, haslo, koniec: t + 0.8, teraz: (s) => k.find((q) => s >= q.t0 && s < q.t1) ?? null };
}
// Ustawienia z rozmów → jak ciasne są okna i ile jest do zrobienia.
export const luz = (ust) => (ust.kim === 'zawodowiec' ? 0.85 : ust.kim === 'swiezak' ? 1.35 : 1.05) * (ust.spokojnie ? 1.12 : 1);
export function zaplata(ust, zaPierwszym = 0) { return Math.round((60 * (ust.kim === 'zawodowiec' ? 1.5 : 1) + (ust.miny === 'duch' ? 10 : 0) + (ust.skok === 'flip' ? 10 : 0) + (ust.golab === 'glodny' ? 10 : 0) + ({ srednia: 20, trudna: 40 }[ust.sekwencja] ?? 0) + (ust.kartony === 'zFlipem' ? 20 : 0) + (ust.kim === 'kasa' ? 10 * zaPierwszym : 0)) / 5) * 5; }

// Każde ujęcie: krok(dt, stan) oddaje null, { co: 'stop', powod } albo { co: 'dobrze' }; `okna` to pola na pasku taśmy: { t0, t1, co }.
class Pieszo {
  constructor(l, ust, los) { this.t = 0; this.film = tasma(l); this.luz = luz(ust); this.los = los; this.wszedl = false; this.wejscie = this.film.haslo === null ? null : { t0: this.film.haslo - 0.15, t1: this.film.haslo + 1.7 * this.luz, co: 'wejdź w kadr' }; }
  get koniec() { return this.film.koniec; }
  wchodzi(u) { const O = this.wejscie; if (this.wszedl) return null; if (u <= BRZEG) { if (this.t < O.t0) return 'zaWczesnie'; this.wszedl = true; } else if (this.t > O.t1) return 'zaPozno'; return null; }
  krok(dt, s) { this.t += dt; const p = this.sadz(dt, s); return p === true ? { co: 'dobrze' } : p ? { co: 'stop', powod: p } : null; }
}
export class Spacer extends Pieszo {
  constructor(ust = {}, los = Math.random) { super(FILM.spacer, ust, los); const z = this.film.l.find((q) => q.znak), m = (this.luz - 1) * 0.8; this.znak = { t0: z.t0 - 0.35 - m, t1: z.t1 + 0.25 + m, co: 'miń krzyżyk' }; this.wyjscie = { t0: this.znak.t1 + 0.4, t1: this.film.koniec, co: 'zniknij za Brunonem' }; this.okna = [this.wejscie, this.znak, this.wyjscie]; this.stal = 0; this.pedzi = 0; }
  sadz(dt, { u, v }) {
    const e = this.wchodzi(u); if (e) return e; if (!this.wszedl) return null; if (u < ZA_AKTORAMI) return this.minal ? true : 'minal'; const s = abs(v);
    if ((this.pedzi = s > 2.1 ? this.pedzi + dt : 0) > 0.25) return 'bieg'; if ((this.stal = s < 0.15 ? this.stal + dt : 0) > 1.4 * this.luz) return 'stoi';
    if (!this.minal && u <= ZNAK) { if (this.t < this.znak.t0) return 'minal'; this.minal = true; } if (!this.minal && this.t > this.znak.t1) return 'niedoszedl'; return this.t > this.koniec ? 'nieWyszedl' : null;
  }
}
export const GUZIKI = ['radosc', 'strach', 'rozpacz', 'zdziwienie']; // A, B, X, Y
export class Miny extends Pieszo {
  constructor(ust = {}, los = Math.random) {
    super([...FILM.miny, ...FILM.minyDalej], ust, los); const n = ust.miny === 'duch' ? 4 : 3, kol = [...GUZIKI]; for (let i = kol.length - 1; i > 0; i--) { const j = Math.floor(los() * (i + 1)); [kol[i], kol[j]] = [kol[j], kol[i]]; }
    let t = this.film.haslo + 6.1; const czas = 3 * this.luz; this.miny = kol.slice(0, n).map((id) => { const l = MINY[id].l, q = { id, tekst: l[Math.floor(los() * l.length)], t0: t, t1: t + czas, co: 'mina', jest: false }; t += czas + 1.15; return q; }); this.film.koniec = t + 0.2; this.okna = [this.wejscie, ...this.miny];
  }
  get teraz() { return this.miny.find((q) => this.t >= q.t0 && this.t < q.t1 && !q.jest) ?? null; }
  sadz(dt, { u, v, mina }) {
    const e = this.wchodzi(u); if (e) return e; if (!this.wszedl) return null; const q = this.teraz, stoi = abs(u - ZNAK) < 0.75 && abs(v) < 0.3;
    if (q && this.t > q.t0 + 0.5 && !stoi) return 'nieNaZnaku'; if (mina && q) { if (mina !== q.id) return 'zlaMina'; q.jest = true; this.ostatnia = this.t; } if (this.miny.some((m) => !m.jest && this.t >= m.t1)) return 'bezMiny'; return this.miny.every((m) => m.jest) && this.t > this.ostatnia + 1.5 ? true : null;
  }
}
export class Golab extends Pieszo {
  constructor(ust = {}, los = Math.random) { super(FILM.golab, ust, los); this.okruszki = (ust.golab === 'godny' ? OKRUSZKI.filter((_, i) => i % 2 === 0) : OKRUSZKI).map((u) => ({ u, jest: true })); this.okna = this.film.l.filter((q) => q.patrzy).map((q) => ({ t0: q.t0, t1: q.t1, co: 'zamrzyj' })); this.dziob = 0; }
  get patrzy() { return this.okna.some((o) => this.t >= o.t0 && this.t < o.t1); }
  get uwaga() { return this.okna.some((o) => this.t >= o.t0 - 1.1 && this.t < o.t0); } // Liliana zaczyna się odwracać
  get zostalo() { return this.okruszki.filter((o) => o.jest).length; }
  przy(u) { return this.okruszki.find((o) => o.jest && abs(o.u - (u - 0.42)) < 0.42) ?? null; } // dziób jest kawałek przed gołębiem
  sadz(dt, { u, v, dziobie }) {
    const w = this.okna.find((o) => this.t >= o.t0 && this.t < o.t1); if (dziobie && this.dziob <= 0) { this.dziob = DZIOBIE; this.cel = this.przy(u); } const wDziobie = this.dziob > 0; if (wDziobie && (this.dziob -= dt) <= DZIOBIE / 2 && this.cel) { this.cel.jest = false; this.cel = null; }
    if (w && this.t > w.t0 + 0.22 * this.luz && (abs(v) > 0.12 || wDziobie)) return 'zdradzil'; if (!this.zostalo && this.dziob <= 0) return true; return this.t > this.koniec ? 'glodny' : null;
  }
}

// ---------- ujęcia na desce ----------
const FLIP = ['kick', 'heel', 'shove', 'fshove', 'varial', 'vheel', 'hard', 'inward', 'tre', 'laser', 'shove360', 'fshove360', 'hard360', 'inward360'], SLIZG = ['5050', '50', 'nosegrind', 'boardslide', 'lipslide', 'noseslide', 'tailslide'];
export const KROKI = {
  slizg: { nazwa: 'Ślizg po ławie', jak: '5050', id: SLIZG }, flip: { nazwa: 'Flip, na przykład kickflip', jak: 'kick', id: FLIP }, trik: { nazwa: 'Ollie albo flip', jak: 'ollie', id: ['ollie', 'nollie', 'spin360', 'fs180', 'bs180', ...FLIP] }, ollie: { nazwa: 'Ollie w kadrze', jak: 'ollie', id: ['ollie', 'nollie', 'spin360', 'fs180', 'bs180', ...FLIP] },
  manual: { nazwa: 'Manual', jak: 'manual', id: ['manual', 'nosemanual'] }, obrot: { nazwa: 'Obrót o 180', jak: 'fs180', id: ['fs180', 'bs180', 'spin360', 'spin540'] }, skokK: { nazwa: 'Wyskok przed kartonami', jak: 'ollie', na: 'pop' }, flipK: { nazwa: 'Flip przed kartonami', jak: 'kick', na: 'flip' }, kartony: { nazwa: 'Prosto w kartony', na: 'kartony' },
};
export const zadania = (id, ust) => ({ skok: [ust.skok === 'flip' ? 'flip' : 'ollie'], sekwencja: { latwa: ['slizg', 'trik'], srednia: ['flip', 'manual'], trudna: ['slizg', 'flip', 'obrot'] }[ust.sekwencja ?? 'latwa'], kartony: [ust.kartony === 'zFlipem' ? 'flipK' : 'skokK', 'kartony'] })[id].map((k) => ({ k, ...KROKI[k] }));
export const przyKartonach = (u, v, m = 1.5) => abs(u - KARTONY.u) < KARTONY.a + m && abs(v - KARTONY.v) < KARTONY.b + m;
export class Jazda {
  constructor(id, ust = {}) { this.id = id; this.t = 0; this.kroki = zadania(id, ust); this.koniec = 34 * Math.max(1, luz(ust)); this.film = tasma([...FILM.jazda, ...FILM.jazda.slice(0, 4)]); this.baza = []; this.linia = []; this.ma = 0; this.okna = []; }
  // Ile kroków po kolei jest zrobionych, gdy triki idą w tej kolejności.
  licz() { let n = 0; for (const id of [...this.baza, ...this.linia]) if (this.kroki[n]?.id?.includes(id)) n++; if (n > this.ma) this.ma = n; return this.ma; }
  // Zdarzenia z fizyki deski (skater.js, emit) z miejscem w osiach ławy. Linia trików przychodzi w `land` cała od początku, `commit` ją zamyka.
  zdarzenie(typ, d, u, v) {
    if (this.gotowe) return null; const kadr = widac(u, v); if (typ === 'commit') { this.baza.push(...this.linia); this.linia = []; }
    if (typ === 'land' && d.ids) { if (!kadr) return { co: 'pozaKadrem' }; const bylo = this.ma; this.linia = [...d.ids]; if (this.licz() > bylo) { if (this.ma >= this.kroki.length) this.gotowe = true; return this.gotowe ? { co: 'dobrze' } : { co: 'krok', nr: this.ma }; } }
    if (this.id === 'kartony') { const K = this.kroki[0].na; if (this.ma === 0 && kadr && u < 3 && (typ === K || (K === 'pop' && typ === 'flip'))) { this.ma = 1; return { co: 'krok', nr: 1 }; } if (typ === 'bail' && przyKartonach(u, v)) { if (!this.ma) return { co: 'stop', powod: 'bezSkoku', kartony: true }; this.ma = 2; this.gotowe = true; return { co: 'dobrze', kartony: true }; } }
    return typ === 'bail' ? { co: 'stop', powod: 'gleba' } : null;
  }
  krok(dt, { u, v }) { this.t += dt; if (this.gotowe) return null; return this.t > this.koniec ? { co: 'stop', powod: 'czas' } : u < -25 || hypot(u, v) > 34 ? { co: 'stop', powod: 'minalPlan' } : null; }
}
export const nowe = (id, ust, los) => (id === 'spacer' ? new Spacer(ust, los) : id === 'miny' ? new Miny(ust, los) : id === 'golab' ? new Golab(ust, los) : new Jazda(id, ust));
