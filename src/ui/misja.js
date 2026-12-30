import './misja.css';
import { kropla } from './hud.js';
import { ilu } from '../misje/czat.js';
// Ekran misji: podpisy rozmowy, wybór odpowiedzi i wskaźniki partii szachów. Nie zna three.js ani zasad gry; prowadzi go src/misje/scena.js.
const GLIF = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' };
const SPOKOJ = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'), SPREZYNA = 'cubic-bezier(.2, 1.3, .35, 1)';
export class EkranMisji {
  constructor(root) {
    this.root = root; const el = (this.el = document.createElement('div')); el.className = 'misja'; el.hidden = true;
    el.innerHTML = '<div class="ciemno"></div><div class="pas gora"></div><div class="pas dol"></div><div class="stan" role="status" hidden><i></i><span></span></div><div class="nastroj" role="status" hidden></div><div class="wolno" aria-hidden="true"></div><div class="okazja" role="status" hidden><kbd></kbd><div><b></b><span></span></div><i><s></s></i></div><div class="zbite" hidden><div class="b"><b>Zbite przez Ciebie</b><span></span><em></em></div><div class="c"><b>Zbite przez Tentaciona X</b><span></span><em></em></div></div><div class="czat" aria-hidden="true" hidden><div><i></i><b>Na żywo</b><span></span></div><ol></ol></div><div class="mowa" aria-live="polite" hidden><i aria-hidden="true"></i><b></b><u aria-hidden="true"><s></s><s></s><s></s></u><span></span></div><div class="wybor" hidden></div><div class="odp" hidden></div><div class="dalej" hidden></div><div class="klawisze" hidden></div>';
    root.append(el); const $ = (s) => el.querySelector(s); Object.assign(this, { mrok: $('.ciemno'), mowaEl: $('.mowa'), wyborEl: $('.wybor'), dalejEl: $('.dalej'), stanEl: $('.stan'), zbiteEl: $('.zbite'), klawiszeEl: $('.klawisze'), odpEl: $('.odp'), nastrojEl: $('.nastroj'), czatEl: $('.czat'), okazjaEl: $('.okazja') }); this.odpKlik = 0; this.nadOdpowiedzia = false; this.odpEl.addEventListener('pointerenter', () => { this.nadOdpowiedzia = true; }); this.odpEl.addEventListener('pointerleave', () => { this.nadOdpowiedzia = false; }); this.opcje = []; this.nr = 0; this.klik = -1; this.swiatlo = document.createElement('em'); this.swiatlo.append(document.createElement('kbd')); addEventListener('resize', () => { if (this.opcje.length) this.wskaz(this.nr); });
  }
  otworz(on) { this.el.hidden = !on; this.root.classList.toggle('w-scenie', on); if (!on) { this.mowa(null); this.zgas(); this.wybor(null); this.stan(null); this.zbite(null); this.klawisze(null); this.dalej(null); this.odpowiedzi(null); this.nastroj(null); this.czat(null); this.okazja(null); this.wolno(false); this.el.classList.remove('kino', 'gra'); this.ciemno(0); } }
  tryb(t) { this.el.classList.toggle('kino', t === 'kino'); this.el.classList.toggle('gra', t === 'gra'); }
  ciemno(k) { this.mrok.style.opacity = k.toFixed(3); }
  // Karta rozmowy: zostaje na ekranie między kwestiami i tylko płynnie zmienia treść i wysokość, więc nie miga. Znika chwilę po ostatniej kwestii.
  mowa(kto, imie = '', tekst = '') {
    const M = this.mowaEl, [ikona, nazwa, , tresc] = M.children, klucz = `${kto}|${imie}|${tekst}`; clearTimeout(this.gasnie); if (!kto) { if (!M.hidden) { M.classList.add('znika'); this.gasnie = setTimeout(() => this.zgas(), 200); } return; }
    if (!M.hidden && klucz === this.powiedziane) { M.classList.remove('znika'); return; } const nowa = M.hidden, inny = this.mowi !== kto, h = nowa ? 0 : M.offsetHeight; this.powiedziane = klucz; this.mowi = kto; M.hidden = false; M.className = `mowa ${kto}`; ikona.textContent = imie.slice(0, 1); nazwa.textContent = imie;
    tresc.replaceChildren(...tekst.split(' ').flatMap((s, i) => { const q = document.createElement('q'); q.textContent = s; q.style.animationDelay = `${Math.min(i * 22, 520)}ms`; return i ? [' ', q] : [q]; }));
    if (SPOKOJ?.matches || !M.animate) return; if (nowa && performance.now() - kropla.t < 1500 && kropla.r?.width) { // karta wypływa z podpowiedzi, przy której gracz stał
      const a = kropla.r, k = M.getBoundingClientRect(); kropla.t = -1e9; M.animate([{ translate: `${a.left + a.width / 2 - k.left - k.width / 2}px ${a.top - k.top}px`, width: `${a.width}px`, height: `${a.height}px`, overflow: 'hidden' }, { translate: '0 0', width: `${k.width}px`, height: `${k.height}px`, overflow: 'hidden' }], { duration: 620, easing: 'cubic-bezier(.3, 1.2, .4, 1)' }); for (const e of M.children) e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 240, fill: 'backwards' });
    } else if (nowa) M.animate([{ opacity: 0, translate: '0 22px', scale: '.95' }, { opacity: 1, translate: '0 0', scale: '1' }], { duration: 440, easing: SPREZYNA }); else { const k = M.offsetHeight; if (Math.abs(k - h) > 1) M.animate([{ height: `${h}px` }, { height: `${k}px` }], { duration: 300, easing: 'cubic-bezier(.3, 0, .1, 1)' }); if (inny) ikona.animate([{ scale: '.5', opacity: 0 }, { scale: '1', opacity: 1 }], { duration: 380, easing: SPREZYNA }); }
  }
  zgas() { clearTimeout(this.gasnie); this.mowaEl.hidden = true; this.mowaEl.classList.remove('znika'); this.powiedziane = this.mowi = null; }
  // „A: dalej” rozkłada się na klawisz i napis.
  dalej(t) { this.dalejEl.hidden = !t; if (!t || t === this.bylo) return; this.bylo = t; const [k, s] = t.split(': '), q = document.createElement('kbd'); q.textContent = k; this.dalejEl.replaceChildren(q, s ?? ''); }
  // lista napisów albo null; wybrany numer odczytuje scena z `nr`, kliknięty z `klik`. `po` ({ kto, imie, tekst }): kwestia, na którą się odpowiada; stoi wtedy nad listą, a odpowiedzi są jedna pod drugą.
  wybor(lista, po = null) {
    this.wyborEl.hidden = !lista; this.opcje = lista ?? []; this.klik = -1; this.wyborEl.classList.toggle('odpowiedzi', !!po); this.wyborEl.classList.remove('jedzie'); this.wyborEl.replaceChildren(...(lista ? [this.swiatlo] : []), ...this.opcje.map((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.style.animationDelay = `${60 + i * 45}ms`; b.addEventListener('click', (e) => { e.stopPropagation(); this.klik = i; }); b.addEventListener('pointerenter', () => this.wskaz(i)); return b; })); this.wskaz(0); if (po) this.mowa(po.kto, po.imie, po.tekst); else if (lista) this.zgas(); else this.mowa(null); this.mowaEl.classList.toggle('czeka', !!po); this.mowaEl.style.bottom = lista && po ? `${this.root.clientHeight - this.wyborEl.offsetTop + 10}px` : '';
  }
  // Odpowiedzi w trakcie gry, z boku, żeby nie przerywać: l = [[klawisz, tekst], …] albo null; `czas`: ile sekund czekają (pasek). Kliknięty numer (od 1) jest w `odpKlik`.
  odpowiedzi(l, czas = 0) {
    this.odpEl.hidden = !l; this.odpKlik = 0; if (!l) { this.nadOdpowiedzia = false; this.odpEl.replaceChildren(); return; }
    const pasek = document.createElement('i'); pasek.style.animationDuration = `${czas}s`; this.odpEl.replaceChildren(...l.map(([k, t], i) => { const b = document.createElement('button'), q = document.createElement('kbd'), s = document.createElement('span'); b.type = 'button'; q.textContent = k; s.textContent = t; b.append(q, s); b.addEventListener('click', (e) => { e.stopPropagation(); this.odpKlik = i + 1; }); return b; }), pasek);
  }
  odpKlawisze(l) { [...this.odpEl.querySelectorAll('kbd')].forEach((q, i) => { if (q.textContent !== l[i]) q.textContent = l[i]; }); }
  // Duża karta u góry: co gracz może teraz zrobić. { tytul, opis, klawisz, czas: ile zostało 0–1, mala: sam tytuł z klawiszem } albo null.
  okazja(o) {
    const e = this.okazjaEl, [k, t, pas] = e.children; if (!o) { if (!e.hidden) e.hidden = true; this.okazjaBylo = null; return; }
    const id = `${o.tytul}|${o.opis}|${o.klawisz}|${!!o.mala}`; if (id !== this.okazjaBylo) { this.okazjaBylo = id; e.hidden = false; e.className = `okazja${o.mala ? ' mala' : ''}${o.czas === undefined ? '' : ' trwa'}`; k.hidden = !o.klawisz; k.textContent = o.klawisz ?? ''; t.children[0].textContent = o.tytul; t.children[1].textContent = o.opis; }
    pas.hidden = o.czas === undefined; if (!pas.hidden) pas.firstChild.style.transform = `scaleX(${Math.max(0, o.czas).toFixed(3)})`;
  }
  wolno(on) { this.el.classList.toggle('zwolnione', on); } // zimna obwódka obrazu, gdy czas zwalnia
  // Nastrój przeciwnika: 'szybko' albo 'zly'.
  nastroj(t, rodzaj = '') { this.nastrojEl.hidden = !t; this.nastrojEl.className = `nastroj ${rodzaj}`; this.nastrojEl.textContent = t ?? ''; }
  // Czat ze streama (src/misje/czat.js) albo null. Nowe wiadomości wjeżdżają od dołu, stare znikają u góry.
  czat(c) {
    this.czatEl.hidden = !c; const [g, l] = this.czatEl.children; if (!c) { l.replaceChildren(); this.czatNr = -1; return; } g.lastChild.textContent = ilu(c.widzow);
    for (const q of c.l.slice(-9)) { if (q.nr <= (this.czatNr ?? -1)) continue; this.czatNr = q.nr; const e = document.createElement('li'), k = document.createElement('b'); k.textContent = q.kto; k.style.color = q.barwa; e.append(k, ` ${q.tekst}`); l.append(e); } while (l.children.length > 9) l.firstChild.remove();
  }
  wskaz(i) { const n = this.opcje.length; if (!n) return; this.nr = (i + n) % n; const L = [...this.wyborEl.querySelectorAll('button')], b = L[this.nr], S = this.swiatlo.style; L.forEach((q, k) => q.classList.toggle('tu', k === this.nr)); S.width = `${b.offsetWidth}px`; S.height = `${b.offsetHeight}px`; S.transform = `translate(${b.offsetLeft}px, ${b.offsetTop}px)`; this.wyborEl.classList.toggle('jedzie', this.stoi === b.parentNode && this.byl === L[0]); this.stoi = b.parentNode; this.byl = L[0]; }
  // Klawisz zatwierdzający na podświetlonej odpowiedzi; pusty, gdy gracz używa myszy.
  guzik(t) { const k = this.swiatlo.firstChild; if (k.textContent !== t) { k.textContent = t; k.hidden = !t; } }
  stan(t, rodzaj = '') { this.stanEl.hidden = !t; if (!t) return; this.stanEl.className = `stan ${rodzaj}`; if (this.stanEl.lastChild.textContent !== t) this.stanEl.lastChild.textContent = t; }
  // z = { w: [typy białych], b: [typy czarnych] }, saldo dodatnie = przewaga Oskara.
  zbite(z, saldo = 0) {
    this.zbiteEl.hidden = !z; if (!z) return; const [a, b] = this.zbiteEl.children, wpisz = (e, l, k) => { e.children[1].textContent = l.map((t) => `${GLIF[t]}\uFE0E`).join(''); e.children[2].textContent = k > 0 ? `+${k}` : ''; e.hidden = !l.length; }; wpisz(a, z.b, saldo); wpisz(b, z.w, -saldo);
  }
  klawisze(l) { this.klawiszeEl.hidden = !l; if (!l) return; const k = JSON.stringify(l); if (k === this.byly) return; this.byly = k; this.klawiszeEl.replaceChildren(...l.flatMap(([a, b]) => { const q = document.createElement('kbd'), s = document.createElement('span'); q.textContent = a; s.textContent = b; return [q, s]; })); }
}
