// Zasady S.K.A.T.E. bez three.js: kto ustawia, kto powtarza, litery i koniec. Strony to 'ja' (gracz) i 'on'.
//  Ustawiający ląduje → drugi musi powtórzyć. Nie powtórzy → litera, a ustawia dalej ten sam. Powtórzy → ustawia dalej ten sam. Ustawiający nie trafi → kolej przechodzi bez litery.
//  Każdy trik wolno ustawić raz w meczu. Przy ostatniej literze są dwie próby.
import { klucz } from './triki.js';

export const SLOWO = ['S', 'K', 'A', 'T', 'E'], inny = (k) => (k === 'ja' ? 'on' : 'ja');
export const RECE = ['kamien', 'papier', 'nozyce'];
// 1: a wygrywa, −1: b wygrywa, 0: remis
export const reka = (a, b) => [0, 1, -1][(RECE.indexOf(a) - RECE.indexOf(b) + 3) % 3];

export class Mecz {
  constructor(zaczyna, ile = SLOWO.length) { this.ile = ile; /* liter do przegranej: pełne S.K.A.T.E. albo szybkie S.K.A. */ this.ustawia = zaczyna; this.faza = 'ustawia'; this.trik = null; this.litery = { ja: 0, on: 0 }; this.uzyte = new Set(); this.proba = 1; this.koniec = null; this.runda = 1; this.historia = []; }
  get teraz() { return this.faza === 'ustawia' ? this.ustawia : inny(this.ustawia); } // kto jest na desce
  get prob() { return this.faza === 'powtarza' && this.litery[this.teraz] === this.ile - 1 ? 2 : 1; } // ile prób ma ten, kto powtarza
  byl(t) { return this.uzyte.has(klucz(t)); }
  // Wynik próby. Oddaje, co się stało: 'ustawiony' | 'powtorzony' | 'pudlo' (kolej przechodzi) | 'jeszcze' (druga próba na ostatniej literze) | 'litera' | 'koniec'.
  wynik(ok, trik = this.trik) {
    if (this.koniec) return 'koniec'; const kto = this.teraz; this.historia.push({ kto, faza: this.faza, trik, ok });
    if (this.faza === 'ustawia') { if (!ok) { this.ustawia = inny(this.ustawia); this.runda++; return 'pudlo'; } this.trik = trik; this.uzyte.add(klucz(trik)); this.faza = 'powtarza'; this.proba = 1; return 'ustawiony'; }
    if (!ok && this.proba < this.prob) { this.proba++; return 'jeszcze'; }
    this.faza = 'ustawia'; this.runda++; this.proba = 1; if (ok) return 'powtorzony';
    if (++this.litery[kto] >= this.ile) { this.koniec = inny(kto); return 'koniec'; } return 'litera';
  }
  poddaj(kto) { this.koniec = inny(kto); }
}
