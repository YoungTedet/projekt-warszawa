// Zastępcza partia o tym samym API co src/karty/partia.js, dopóki tamten plik nie dojdzie: pozwala usiąść do stołu i zobaczyć ruchy. Nie rusza pieniędzy.
import { TALIE } from './dane.js';
export class Atrapa {
  constructor(root) { this.root = root; this.on = false; this.naRuch = null; }
  otworz({ rywal, stawka, koniec }) {
    this.on = true; this.koniec = koniec; this.stawka = stawka; this.nast = 1.5; this.t = 0; this.kto = 'rywal'; this.talia = Array.isArray(rywal.talia) ? rywal.talia : TALIE[rywal.talia].k;
    const e = (this.el = document.createElement('div')); e.className = 'atrapa'; e.innerHTML = '<b>Partia próbna</b>'; for (const [t, w] of [['Wygraj', 'wygrana'], ['Przegraj', 'przegrana'], ['Poddaj się', 'poddana']]) { const b = document.createElement('button'); b.textContent = t; b.onclick = () => this.zamknij(w); e.append(b); } this.root.append(e);
  }
  zamknij(wynik) { if (!this.on) return; this.on = false; this.el.remove(); this.koniec?.({ wynik, stawka: this.stawka, nagroda: wynik === 'wygrana' ? this.stawka : 0 }); }
  klatka(now) { const dt = Math.min(0.1, (now - (this.byl ?? now)) / 1000); this.byl = now; if (!this.on || (this.t += dt) < this.nast) return; this.nast = this.t + 2.6; this.naRuch?.({ kto: this.kto, karta: this.talia[Math.floor(Math.random() * this.talia.length)], zakryta: Math.random() < 0.3, pas: false }); this.kto = this.kto === 'gracz' ? 'rywal' : 'gracz'; }
}
