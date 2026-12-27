// Radio w telefonie: łączy program stacji z dwoma źródłami piosenek (YouTube albo własne pliki) i z nagraniami prowadzących.
import { STACJE } from './piosenki.js';
import { Program, pamiec } from './program.js';
import { rozloz } from './pliki.js';
const KLUCZ = 'warszawa3d.radio', NIEDOSTEPNY = new Set([2, 5, 100, 101, 150, 153]), PROBY = 4; // po tylu filmach z błędem pod rząd radio staje
const KLIK = 'Kliknij film, żeby zaczął grać. Wystarczy raz.', KLIK_ZARAZ = 'Kliknij film raz. Zagra zaraz po zapowiedzi.';
const zapis = { load() { try { return JSON.parse(localStorage.getItem(KLUCZ)) ?? {}; } catch { return {}; } }, save(d) { try { localStorage.setItem(KLUCZ, JSON.stringify(d)); } catch { /* tryb prywatny */ } } };

export class Radio {
  // mowy: { 'oldonce-01': adres }; odtworz(): fabryka odtwarzacza <audio> podłączonego do szyny radia; film(on): fabryka YouTube; zmiana(): odśwież telefon.
  constructor({ mowy = {}, odtworz, film, zmiana = () => {}, ustawienia = zapis, slyszane = pamiec(), los = Math.random, klik = false }) {
    Object.assign(this, { mowy, zmiana, ustawienia, slyszane, los, klik }); // klik: film trzeba najpierw raz kliknąć (Safari)
    const d = ustawienia.load(); this.nr = Math.max(0, STACJE.findIndex((s) => s.id === d.stacja)); this.zrodlo = d.zrodlo === 'pliki' ? 'pliki' : 'youtube';
    this.gra = false; this.teraz = null; this.stan = ''; this.kolejka = []; this.pliki = null; this.martwe = new Set(); this.bledy = 0; this.bieg = 0; this.programy = {};
    this.mowa = odtworz({ koniec: () => this.krok(), blad: () => this.krok() }); this.plyta = odtworz({ koniec: () => this.krok(), blad: () => { this.stan = 'Tego pliku przeglądarka nie potrafi odtworzyć.'; this.krok(); } });
    this.yt = film({ koniec: () => this.krok(), blad: (kod) => this.zlyFilm(kod), gra: () => { this.bledy = 0; this.stan = ''; this.klik = false; if (this.teraz?.mowa) { this.yt.stop(); return this.zmiana(); } if (!this.gra && this.teraz?.p) this.gra = true; this.zmiana(); }, stoi: () => { if (this.gra && this.teraz?.p && this.zrodlo === 'youtube') { this.gra = false; this.zmiana(); } }, blokada: () => { this.stan = KLIK; this.zmiana(); } });
  }
  get stacja() { return STACJE[this.nr]; }
  get film() { return this.zrodlo === 'youtube' && !!this.teraz; } // czy w telefonie stoi film
  get lista() { return this.zrodlo === 'pliki' ? this.pliki?.get(this.stacja.id) ?? [] : this.stacja.piosenki; }
  get czas() { const q = this.teraz; return (!q ? null : q.mowa ? this.mowa.czas : this.zrodlo === 'pliki' ? this.plyta.czas : this.yt.czas) ?? [0, 0]; } // [sekunda, długość]
  dostepna(p) { return this.zrodlo === 'pliki' ? !!p.plik : !this.martwe.has(p.y); }
  get program() { const k = `${this.zrodlo}.${this.stacja.id}`; return (this.programy[k] ??= new Program(this.stacja, { gra: (p) => this.dostepna(p), lista: () => this.lista, slyszane: this.slyszane, los: this.los })); }
  zapisz() { this.ustawienia.save({ stacja: this.stacja.id, zrodlo: this.zrodlo }); }
  cisza() { this.bieg++; this.mowa.stop(); this.plyta.stop(); this.yt.stop(); }
  ustawStacje(i) { const gralo = this.gra; this.cisza(); this.nr = (i + STACJE.length) % STACJE.length; this.kolejka = []; this.teraz = null; this.gra = false; this.stan = ''; this.zapisz(); if (gralo) this.graj(); else this.zmiana(); }
  ustawZrodlo(z) { if (z === this.zrodlo) return; const gralo = this.gra; this.cisza(); this.zrodlo = z; this.kolejka = []; this.teraz = null; this.gra = false; this.stan = ''; this.zapisz(); if (gralo && this.lista.length) this.graj(); else this.zmiana(); }
  // lista z folder.wybierz(); zwraca, ile piosenek z listy stacji się znalazło.
  dodajPliki(lista) { this.pliki = rozloz(lista, this.stacja.id); for (const s of STACJE) delete this.programy[`pliki.${s.id}`]; this.stan = this.lista.length ? '' : 'W tym folderze nie ma plików dla tej stacji.'; this.zmiana(); return this.lista.length; }
  graj(p = null) {
    if (!p && this.teraz && !this.gra) { this.gra = true; this.stan = ''; if (this.teraz.mowa) this.mowa.graj(); else if (this.zrodlo === 'pliki') this.plyta.graj(); else this.naFilmie(() => this.yt.graj()); return this.zmiana(); }
    this.cisza(); this.kolejka = this.program.dalej(p); this.gra = this.kolejka.length > 0; if (!this.gra) { this.teraz = null; this.stan = this.zrodlo === 'pliki' ? 'Najpierw wybierz folder z piosenkami.' : 'Żaden film z tej stacji się nie odtwarza.'; return this.zmiana(); } this.krok();
  }
  pauza() { this.gra = false; this.mowa.pauza(); this.plyta.pauza(); this.yt.stop(); this.zmiana(); }
  przelacz() { this.gra ? this.pauza() : this.graj(); }
  nastepna() { this.cisza(); this.teraz = null; this.gra = true; this.kolejka = this.program.dalej(); this.krok(); }
  // Następny kawałek z kolejki; pusta kolejka = nowa porcja programu.
  krok() {
    if (!this.gra) return; this.cisza(); if (!this.kolejka.length) this.kolejka = this.program.dalej(); const q = (this.teraz = this.kolejka.shift() ?? null); if (!q) { this.gra = false; return this.zmiana(); }
    const dalej = this.kolejka.find((x) => x.p)?.p;
    if (q.mowa) { if (this.zrodlo === 'youtube' && dalej) { this.naFilmie(() => this.yt.pokaz(dalej.y)); if (this.klik && this.mowy[q.mowa]) this.stan = KLIK_ZARAZ; } if (this.mowy[q.mowa]) this.mowa.graj(this.mowy[q.mowa]); else return this.krok(); } else if (this.zrodlo === 'pliki') this.plyta.graj(q.p.plik); else this.naFilmie(() => this.yt.graj(q.p.y));
    this.zmiana();
  }
  // Polecenie dla YouTube: błąd połączenia kończy granie i mówi dlaczego.
  naFilmie(fn) { const b = this.bieg; Promise.resolve().then(() => b === this.bieg && fn()).then(() => { if (!this.gra) this.yt.stop(); }, (e) => { if (b !== this.bieg) return; this.gra = false; this.mowa.pauza(); this.stan = `${e.message} Sprawdź internet albo przełącz na własne pliki.`; this.zmiana(); }); }
  zlyFilm(kod) { const p = this.teraz?.p ?? this.kolejka.find((x) => x.p)?.p; if (p && NIEDOSTEPNY.has(kod)) this.martwe.add(p.y); if (++this.bledy >= PROBY) { this.pauza(); this.teraz = null; this.bledy = 0; this.martwe.clear(); this.stan = `YouTube odrzuca filmy (błąd ${kod}). Spróbuj później albo przełącz na własne pliki.`; return this.zmiana(); } this.kolejka = []; this.krok(); }
}
