import './misja.css';
import './misja-muzyka.css';
// Sugerowana piosenka do misji: karta z filmem przed startem, a w trakcie małe okno w prawym górnym rogu. Film z YouTube musi być widoczny i mieć co najmniej 200 × 200 px (docs/radio.md), więc nic go nie zasłania i nie da się go schować bez zatrzymania.
export class EkranMuzyki {
  constructor(root) { const el = (this.el = document.createElement('div')); el.className = 'misja muzyka'; el.hidden = true; el.innerHTML = '<div class="karta"><b>Sugerowana piosenka do tej misji</b><div class="yt"></div><p role="status"></p></div>'; root.append(el); this.film = el.querySelector('.yt'); this.p = el.querySelector('p'); }
  // tryb: 'karta' | 'okno' | null
  pokaz(tryb) { this.el.hidden = !tryb; this.el.classList.toggle('okno', tryb === 'okno'); }
  napis(t) { if (this.p.textContent !== t) this.p.textContent = t; }
}
