import './misja.css';
// Ekran misji: podpisy rozmowy, wybór odpowiedzi i wskaźniki partii szachów. Nie zna three.js ani zasad gry; prowadzi go src/misje/scena.js.
const GLIF = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' };
export class EkranMisji {
  constructor(root) {
    this.root = root; const el = (this.el = document.createElement('div')); el.className = 'misja'; el.hidden = true;
    el.innerHTML = '<div class="ciemno"></div><div class="pas gora"></div><div class="pas dol"></div><div class="stan" role="status" hidden><i></i><span></span></div><div class="zbite" hidden><div class="b"><b>Zbite przez Ciebie</b><span></span><em></em></div><div class="c"><b>Zbite przez Tentaciona X</b><span></span><em></em></div></div><div class="mowa" aria-live="polite" hidden><b></b><span></span></div><div class="wybor" hidden></div><div class="dalej" hidden></div><div class="klawisze" hidden></div>';
    root.append(el); const $ = (s) => el.querySelector(s); Object.assign(this, { mrok: $('.ciemno'), mowaEl: $('.mowa'), wyborEl: $('.wybor'), dalejEl: $('.dalej'), stanEl: $('.stan'), zbiteEl: $('.zbite'), klawiszeEl: $('.klawisze') }); this.opcje = []; this.nr = 0; this.klik = -1;
  }
  otworz(on) { this.el.hidden = !on; this.root.classList.toggle('w-scenie', on); if (!on) { this.mowa(null); this.wybor(null); this.stan(null); this.zbite(null); this.klawisze(null); this.dalej(null); this.el.classList.remove('kino', 'gra'); this.ciemno(0); } }
  tryb(t) { this.el.classList.toggle('kino', t === 'kino'); this.el.classList.toggle('gra', t === 'gra'); }
  ciemno(k) { this.mrok.style.opacity = k.toFixed(3); }
  mowa(kto, imie = '', tekst = '') { this.mowaEl.hidden = !kto; if (!kto) return; this.mowaEl.className = `mowa ${kto}`; this.mowaEl.firstChild.textContent = imie; this.mowaEl.lastChild.textContent = tekst; }
  dalej(t) { this.dalejEl.hidden = !t; if (t && this.dalejEl.textContent !== t) this.dalejEl.textContent = t; }
  // lista napisów albo null; wybrany numer odczytuje scena z `nr`, kliknięty z `klik`. `po` ({ kto, imie, tekst }): kwestia, na którą się odpowiada; stoi wtedy nad listą, a odpowiedzi są jedna pod drugą.
  wybor(lista, po = null) {
    this.wyborEl.hidden = !lista; this.opcje = lista ?? []; this.klik = -1; this.wyborEl.replaceChildren(...this.opcje.map((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', (e) => { e.stopPropagation(); this.klik = i; }); b.addEventListener('pointerenter', () => this.wskaz(i)); return b; })); this.wskaz(0); this.wyborEl.classList.toggle('odpowiedzi', !!po); if (po) this.mowa(po.kto, po.imie, po.tekst); else if (!lista) this.mowa(null); this.mowaEl.style.bottom = lista && po ? `${this.root.clientHeight - this.wyborEl.offsetTop + 18}px` : '';
  }
  wskaz(i) { const n = this.opcje.length; if (!n) return; this.nr = (i + n) % n; [...this.wyborEl.children].forEach((b, k) => b.classList.toggle('tu', k === this.nr)); }
  stan(t, rodzaj = '') { this.stanEl.hidden = !t; if (!t) return; this.stanEl.className = `stan ${rodzaj}`; if (this.stanEl.lastChild.textContent !== t) this.stanEl.lastChild.textContent = t; }
  // z = { w: [typy białych], b: [typy czarnych] }, saldo dodatnie = przewaga Oskara.
  zbite(z, saldo = 0) {
    this.zbiteEl.hidden = !z; if (!z) return; const [a, b] = this.zbiteEl.children, wpisz = (e, l, k) => { e.children[1].textContent = l.map((t) => `${GLIF[t]}\uFE0E`).join(''); e.children[2].textContent = k > 0 ? `+${k}` : ''; e.hidden = !l.length; }; wpisz(a, z.b, saldo); wpisz(b, z.w, -saldo);
  }
  klawisze(l) { this.klawiszeEl.hidden = !l; if (!l) return; const k = JSON.stringify(l); if (k === this.byly) return; this.byly = k; this.klawiszeEl.replaceChildren(...l.flatMap(([a, b]) => { const q = document.createElement('kbd'), s = document.createElement('span'); q.textContent = a; s.textContent = b; return [q, s]; })); }
}
