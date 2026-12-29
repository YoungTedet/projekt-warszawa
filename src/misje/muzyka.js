// Sugerowana piosenka do misji. Gra ją oficjalny, widoczny odtwarzacz YouTube (ten sam co w radiu); samego nagrania nie ma ani w grze, ani w repozytorium. Gdy film się nie wczyta albo nie wolno go osadzać, misja rusza bez muzyki.
// Użycie w scenariuszu: yield* this.muzyka.zapytaj(this); potem graj(), stop(), zamknij(). Obraz: ../ui/misja-muzyka.js.
import { YouTube, wymagaKliku } from '../radio/youtube.js';
import { EkranMuzyki } from '../ui/misja-muzyka.js';

const CZEKA = 9; // s: tyle czeka na start filmu, zanim zaproponuje jazdę bez muzyki
export class Muzyka {
  constructor(g, film, ekran = new EkranMuzyki(g.hud.root)) { this.g = g; this.film = film; this.ekran = ekran; this.chce = false; this.gra = false; this.zle = null; this.blok = false; this.yt = new YouTube(this.ekran.film, { koniec: () => this.chce && this.pusc(), blad: () => this.zepsute('Tego filmu nie da się tu odtworzyć.'), gra: () => { this.gra = true; this.blok = false; this.cicho(); this.oddajKlawisze(); if (!this.wolno) this.yt.stop(); }, stoi: () => { this.gra = false; this.cicho(); }, blokada: () => { this.blok = true; this.cicho(); } }); }
  zepsute(t) { this.zle = t; this.gra = false; this.cicho(); }
  cicho() { const m = this.g.sound?.mixer; if (m) m.gra = this.gra; } // miasto cichnie jak przy radiu
  oddajKlawisze() { setTimeout(() => { document.activeElement?.blur?.(); window.focus(); }, 0); } // po kliknięciu w film klawisze trafiałyby do niego
  glosno() { this.yt.volume = this.g.sound?.mixer?.radio ?? 0.6; }
  pusc() { this.wolno = true; this.glosno(); return this.yt.graj(this.zaczete ? null : this.film).then(() => { this.zaczete = true; }, () => this.zepsute('YouTube nie odpowiada.')); }
  // Karta przed misją. Scena daje wybór przyciskami (pad, klawisze, mysz), a kliknięcie w sam film też znaczy „tak”.
  *zapytaj(scena) {
    const E = this.ekran, radio = this.g.controls?.telefon?.radio; this.chce = false; this.zle = null; this.blok = false; this.zaczete = false; this.wolno = true; E.pokaz('karta'); E.napis('Łączę się z YouTube…'); let tytul = '';
    this.yt.pokaz(this.film).then(() => { const t = () => { tytul = this.yt.p?.getVideoData?.()?.title ?? ''; }; t(); setTimeout(t, 1200); this.gotowe = true; }, () => this.zepsute('YouTube nie odpowiada.')); this.gotowe = false;
    const w = this.wybieraj(scena, ['Włącz i jedź', 'Bez muzyki'], () => E.napis(this.zle ? `${this.zle} Możesz jechać bez muzyki.` : this.gotowe ? tytul || 'Film z YouTube' : 'Łączę się z YouTube…')), k = yield* w; if (k === 1) return this.zamknij();
    if (radio?.gra) radio.pauza(); this.chce = true;
    if (!this.gra) { if (!this.zle) { this.pusc(); let t = 0; while (!this.gra && !this.zle && !this.blok && t < (wymagaKliku() ? 1.6 : CZEKA)) { E.napis('Włączam…'); t += yield; } if (!this.gra && !this.zle) yield* this.wybieraj(scena, ['Jedź bez muzyki'], () => E.napis(this.zle ?? 'Przeglądarka prosi o kliknięcie w film, wtedy zagra.')); } }
    if (!this.gra) { const zle = this.zle; this.zamknij(); if (zle) this.g.skate?.ui?.toast(`${zle} Jedziesz bez muzyki.`); return; } E.pokaz('okno');
  }
  // Wybór, który kończy się też wtedy, gdy film sam zacznie grać (0).
  *wybieraj(scena, l, opis) { const w = scena.wybor(l, 0); w.next(); for (;;) { opis(); const r = w.next(yield); if (r.done) return r.value; if (this.gra) { scena.ekran.wybor(null); return 0; } } }
  graj() { if (!this.chce || this.zle) return; this.ekran.pokaz('okno'); this.pusc(); }
  stop() { this.wolno = false; this.yt.stop(); this.gra = false; this.cicho(); this.ekran.pokaz(null); }
  zamknij() { this.chce = false; this.stop(); }
}
