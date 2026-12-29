// Muzyka do partii: jeden film z YouTube gra od siadania do stołu aż do wstania. Oficjalny, widoczny odtwarzacz jak w wyścigu (src/misje/muzyka.js), samego nagrania nie ma w grze.
// Gdy film się nie wczyta, partia idzie dalej bez muzyki. Safari włącza dźwięk dopiero po kliknięciu w film, więc jest jeden odtwarzacz na całą grę: wystarczy kliknąć raz.
import { Muzyka } from '../misje/muzyka.js';
export const FILM = 'YMEblRM4pGc', KLUCZ = 'warszawa3d.muzyka-partii', NAJNIZEJ = 500; // NAJNIZEJ: w niższym oknie gry film 200 × 200 zasłoniłby karty
const NA_KLIK = 2500; // ms bez startu filmu, po których gra prosi o kliknięcie

export class MuzykaPartii extends Muzyka {
  // okno: { film: element na odtwarzacz, pokaz(tryb | null), zmiana() }
  constructor({ sound, controls, okno }) { super({ sound, controls }, FILM, okno); this.okno = okno; let z = null; try { z = localStorage.getItem(KLUCZ); } catch { /* bez zapisu muzyka jest włączona */ } this.wlaczona = z !== 'nie'; }
  cicho() { super.cicho(); if (this.gra) this.blok = false; this.okno.zmiana(); }
  // 'gra' | 'klik' (przeglądarka czeka na kliknięcie w film) | 'wczytuje' | 'brak' | 'nie' (wyłączona przez gracza)
  get stan() { return !this.wlaczona ? 'nie' : this.zle ? 'brak' : this.gra ? 'gra' : this.blok ? 'klik' : 'wczytuje'; }
  // Odtwarzacz wczytuje się kilka sekund; kto w tym czasie wstał od stołu, nie usłyszy już filmu.
  pusc() {
    this.wolno = true; this.glosno(); clearTimeout(this.zegar);
    return this.yt.start().then(() => { if (!this.wolno) return; this.zegar = setTimeout(() => { if (this.wolno && !this.gra && !this.zle) { this.blok = true; this.okno.zmiana(); } }, NA_KLIK); const f = this.zaczete ? null : this.film; this.zaczete = true; return this.yt.graj(f); }).catch(() => this.zepsute('YouTube nie odpowiada.'));
  }
  zepsute(t) { super.zepsute(t); clearTimeout(this.zegar); this.ekran.pokaz(null); }
  wlacz() { this.chce = true; this.blok = false; this.zle = innerHeight < NAJNIZEJ ? 'Okno gry jest za niskie na film.' : null; this.graj(); this.okno.zmiana(); }
  stop() { clearTimeout(this.zegar); super.stop(); }
  // Siadanie do stołu: film od początku, Radio milknie. Radia z YouTube nie widać przy stole, więc milknie zawsze.
  siada() { const R = this.g.controls?.telefon?.radio; this.wroci = !!R?.gra && (this.wlaczona || R.zrodlo === 'youtube'); if (this.wroci) R.pauza(); this.zaczete = false; if (this.wlaczona) this.wlacz(); else this.okno.zmiana(); }
  wstaje() { this.zamknij(); if (this.wroci) this.g.controls.telefon.radio.graj(); this.wroci = false; }
  przelacz() { this.wlaczona = !this.wlaczona; try { localStorage.setItem(KLUCZ, this.wlaczona ? 'tak' : 'nie'); } catch { /* wybór trwa do odświeżenia */ } if (this.wlaczona) { const R = this.g.controls?.telefon?.radio; if (R?.gra) { R.pauza(); this.wroci = true; } this.wlacz(); } else this.zamknij(); }
}
