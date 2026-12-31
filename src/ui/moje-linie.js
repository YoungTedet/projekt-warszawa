import './moje-linie.css';
// Ekran kręcenia własnej linii: kadr, oś przejazdu z trikami, stan kamery i podpowiedzi, a po nagraniu podgląd filmu z przyciskami. Nie zna three.js; prowadzi go src/misje/moje-linie/.
const el = (tag, klasa = '', tekst = '') => { const e = document.createElement(tag); if (klasa) e.className = klasa; if (tekst) e.textContent = tekst; return e; }, zegar = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
export class EkranKrecenia {
  constructor(root) {
    this.root = root; const e = (this.el = el('div', 'krec')); e.hidden = true; e.innerHTML = '<div class="kadr"></div><div class="gora"><span class="rec"></span><b></b><div class="stan"></div></div><div class="trik"></div><div class="os"><i></i></div><div class="klawisze"></div><div class="podglad" hidden><p></p><video playsinline loop></video><div class="guziki"></div></div>'; root.append(e);
    const $ = (s) => e.querySelector(s); Object.assign(this, { ramka: $('.kadr'), rec: $('.rec'), tytul: $('.gora b'), stanEl: $('.stan'), trikEl: $('.trik'), osEl: $('.os'), glowka: $('.os i'), klEl: $('.klawisze'), podgladEl: $('.podglad'), film: $('video'), opis: $('.podglad p'), guzikiEl: $('.guziki') }); this.klik = -1; this.nr = 0;
    this.guzikiEl.addEventListener('click', (q) => { const b = q.target.closest('button'); if (b) this.klik = [...this.guzikiEl.children].indexOf(b); });
  }
  // Największy prostokąt o tych proporcjach w oknie, w ułamkach okna.
  kadr(proporcje) { const W = innerWidth, H = innerHeight, h = Math.min(H, W / proporcje), w = h * proporcje; return { x: (1 - w / W) / 2, y: (1 - h / H) / 2, w: w / W, h: h / H }; }
  otworz(nazwa, L) {
    this.root.classList.add('kreci'); this.el.hidden = false; this.podgladEl.hidden = true; this.tytul.textContent = nazwa; this.byly = this.bylStan = ''; this.nagrywa(false); if (!L) return;
    for (const s of this.osEl.querySelectorAll('span')) s.remove(); for (const q of L.triki) { const s = el('span'); s.style.left = `${(q.od / L.czas) * 100}%`; s.style.width = `${((q.do - q.od) / L.czas) * 100}%`; this.osEl.prepend(s); }
  }
  zamknij() { this.root.classList.remove('kreci'); this.el.hidden = true; this.bezFilmu(); }
  nagrywa(on) { this.el.classList.toggle('nagrywa', on); }
  // Co klatkę. k: kadr, tasma: płótno z obrazem z kamery VX albo null, t: chwila przejazdu, stan: napisy w rogu, klawisze: [[przycisk, co robi], …].
  klatka({ k, tasma, t, czas, trik, stan, klawisze, nagrane }) {
    const S = this.ramka.style, u = (v) => `${v * 100}%`; S.left = u(k.x); S.top = u(k.y); S.width = u(k.w); S.height = u(k.h); if (this.tasma !== tasma) { this.tasma = tasma; this.ramka.replaceChildren(...(tasma ? [tasma] : [])); }
    this.glowka.style.left = u(Math.min(1, t / czas)); const r = nagrane === null ? 'Podgląd' : `● ${zegar(nagrane)}`; if (this.rec.textContent !== r) this.rec.textContent = r; if (this.trikEl.textContent !== trik) this.trikEl.textContent = trik;
    const a = stan.join('|'); if (a !== this.bylStan) { this.bylStan = a; this.stanEl.replaceChildren(...stan.map((q) => el('span', '', q))); } const b = klawisze.flat().join('|'); if (b !== this.byly) { this.byly = b; this.klEl.replaceChildren(...klawisze.map(([p, co]) => { const s = el('span'); s.append(el('kbd', '', p), co); return s; })); }
  }
  // Gotowy film. klip: { url } albo null, gdy przeglądarka nic nie zapisała.
  podglad(klip, tekst, guziki) {
    this.root.classList.add('kreci'); this.el.hidden = false; this.podgladEl.hidden = false; this.opis.textContent = tekst; this.film.hidden = !klip; this.klik = -1; this.guzikiEl.replaceChildren(...guziki.map((t) => el('button', '', t))); this.wskaz(0); if (!klip) return;
    const v = this.film; v.src = klip.url; v.muted = false; v.play().catch(() => { v.muted = true; v.play().catch(() => {}); }); // bez kliknięcia przeglądarka może nie pozwolić na dźwięk
  }
  wskaz(n) { const l = this.guzikiEl.children; this.nr = Math.min(l.length - 1, Math.max(0, n)); [...l].forEach((b, i) => b.classList.toggle('on', i === this.nr)); }
  bezFilmu() { this.podgladEl.hidden = true; this.film.pause(); this.film.removeAttribute('src'); this.film.load(); }
}
