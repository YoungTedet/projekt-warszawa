import './misja.css';
import { ilu } from '../misje/czat.js';
// Ekran misji: podpisy rozmowy, wybór odpowiedzi i wskaźniki partii szachów. Nie zna three.js ani zasad gry; prowadzi go src/misje/scena.js.
const GLIF = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' };
export class EkranMisji {
  constructor(root) {
    this.root = root; const el = (this.el = document.createElement('div')); el.className = 'misja'; el.hidden = true;
    el.innerHTML = '<div class="ciemno"></div><div class="pas gora"></div><div class="pas dol"></div><div class="stan" role="status" hidden><i></i><span></span></div><div class="nastroj" role="status" hidden></div><div class="zbite" hidden><div class="b"><b>Zbite przez Ciebie</b><span></span><em></em></div><div class="c"><b>Zbite przez Tentaciona X</b><span></span><em></em></div></div><div class="czat" aria-hidden="true" hidden><div><i></i><b>Na żywo</b><span></span></div><ol></ol></div><div class="mowa" aria-live="polite" hidden><b></b><span></span></div><div class="wybor" hidden></div><div class="odp" hidden></div><div class="dalej" hidden></div><div class="klawisze" hidden></div>';
    root.append(el); const $ = (s) => el.querySelector(s); Object.assign(this, { mrok: $('.ciemno'), mowaEl: $('.mowa'), wyborEl: $('.wybor'), dalejEl: $('.dalej'), stanEl: $('.stan'), zbiteEl: $('.zbite'), klawiszeEl: $('.klawisze'), odpEl: $('.odp'), nastrojEl: $('.nastroj'), czatEl: $('.czat') }); this.odpKlik = 0; this.nadOdpowiedzia = false; this.odpEl.addEventListener('pointerenter', () => { this.nadOdpowiedzia = true; }); this.odpEl.addEventListener('pointerleave', () => { this.nadOdpowiedzia = false; }); this.opcje = []; this.nr = 0; this.klik = -1;
  }
  otworz(on) { this.el.hidden = !on; this.root.classList.toggle('w-scenie', on); if (!on) { this.mowa(null); this.wybor(null); this.stan(null); this.zbite(null); this.klawisze(null); this.dalej(null); this.odpowiedzi(null); this.nastroj(null); this.czat(null); this.el.classList.remove('kino', 'gra'); this.ciemno(0); } }
  tryb(t) { this.el.classList.toggle('kino', t === 'kino'); this.el.classList.toggle('gra', t === 'gra'); }
  ciemno(k) { this.mrok.style.opacity = k.toFixed(3); }
  mowa(kto, imie = '', tekst = '') { this.mowaEl.hidden = !kto; if (!kto) return; this.mowaEl.className = `mowa ${kto}`; this.mowaEl.firstChild.textContent = imie; this.mowaEl.lastChild.textContent = tekst; }
  dalej(t) { this.dalejEl.hidden = !t; if (t && this.dalejEl.textContent !== t) this.dalejEl.textContent = t; }
  // lista napisów albo null; wybrany numer odczytuje scena z `nr`, kliknięty z `klik`. `po` ({ kto, imie, tekst }): kwestia, na którą się odpowiada; stoi wtedy nad listą, a odpowiedzi są jedna pod drugą.
  wybor(lista, po = null) {
    this.wyborEl.hidden = !lista; this.opcje = lista ?? []; this.klik = -1; this.wyborEl.replaceChildren(...this.opcje.map((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', (e) => { e.stopPropagation(); this.klik = i; }); b.addEventListener('pointerenter', () => this.wskaz(i)); return b; })); this.wskaz(0); this.wyborEl.classList.toggle('odpowiedzi', !!po); if (po) this.mowa(po.kto, po.imie, po.tekst); else if (!lista) this.mowa(null); this.mowaEl.style.bottom = lista && po ? `${this.root.clientHeight - this.wyborEl.offsetTop + 18}px` : '';
  }
  // Odpowiedzi w trakcie gry, z boku, żeby nie przerywać: l = [[klawisz, tekst], …] albo null; `czas`: ile sekund czekają (pasek). Kliknięty numer (od 1) jest w `odpKlik`.
  odpowiedzi(l, czas = 0) {
    this.odpEl.hidden = !l; this.odpKlik = 0; if (!l) { this.nadOdpowiedzia = false; this.odpEl.replaceChildren(); return; }
    const pasek = document.createElement('i'); pasek.style.animationDuration = `${czas}s`; this.odpEl.replaceChildren(...l.map(([k, t], i) => { const b = document.createElement('button'), q = document.createElement('kbd'), s = document.createElement('span'); b.type = 'button'; q.textContent = k; s.textContent = t; b.append(q, s); b.addEventListener('click', (e) => { e.stopPropagation(); this.odpKlik = i + 1; }); return b; }), pasek);
  }
  odpKlawisze(l) { [...this.odpEl.querySelectorAll('kbd')].forEach((q, i) => { if (q.textContent !== l[i]) q.textContent = l[i]; }); }
  // Nastrój przeciwnika: 'szybko' albo 'zly'.
  nastroj(t, rodzaj = '') { this.nastrojEl.hidden = !t; this.nastrojEl.className = `nastroj ${rodzaj}`; this.nastrojEl.textContent = t ?? ''; }
  // Czat ze streama (src/misje/czat.js) albo null. Nowe wiadomości wjeżdżają od dołu, stare znikają u góry.
  czat(c) {
    this.czatEl.hidden = !c; const [g, l] = this.czatEl.children; if (!c) { l.replaceChildren(); this.czatNr = -1; return; } g.lastChild.textContent = ilu(c.widzow);
    for (const q of c.l.slice(-9)) { if (q.nr <= (this.czatNr ?? -1)) continue; this.czatNr = q.nr; const e = document.createElement('li'), k = document.createElement('b'); k.textContent = q.kto; k.style.color = q.barwa; e.append(k, ` ${q.tekst}`); l.append(e); } while (l.children.length > 9) l.firstChild.remove();
  }
  wskaz(i) { const n = this.opcje.length; if (!n) return; this.nr = (i + n) % n; [...this.wyborEl.children].forEach((b, k) => b.classList.toggle('tu', k === this.nr)); }
  stan(t, rodzaj = '') { this.stanEl.hidden = !t; if (!t) return; this.stanEl.className = `stan ${rodzaj}`; if (this.stanEl.lastChild.textContent !== t) this.stanEl.lastChild.textContent = t; }
  // z = { w: [typy białych], b: [typy czarnych] }, saldo dodatnie = przewaga Oskara.
  zbite(z, saldo = 0) {
    this.zbiteEl.hidden = !z; if (!z) return; const [a, b] = this.zbiteEl.children, wpisz = (e, l, k) => { e.children[1].textContent = l.map((t) => `${GLIF[t]}\uFE0E`).join(''); e.children[2].textContent = k > 0 ? `+${k}` : ''; e.hidden = !l.length; }; wpisz(a, z.b, saldo); wpisz(b, z.w, -saldo);
  }
  klawisze(l) { this.klawiszeEl.hidden = !l; if (!l) return; const k = JSON.stringify(l); if (k === this.byly) return; this.byly = k; this.klawiszeEl.replaceChildren(...l.flatMap(([a, b]) => { const q = document.createElement('kbd'), s = document.createElement('span'); q.textContent = a; s.textContent = b; return [q, s]; })); }
}
