import './misja.css';
import './misja-statysta.css';
// Ekran misji „Statysta”: obraz z kamery filmowej, pasek taśmy z polami czasu, okrzyki reżysera, klaps, lista trików do ujęcia i napisy na premierze. Nie zna three.js ani zasad; prowadzi go src/misje/statysta/statysta.js.
const OKNO = 13, GLOWA = 0.24; // ile sekund taśmy widać na pasku i gdzie stoi „teraz”
const el = (tag, klasa = '', tekst = '') => { const e = document.createElement(tag); if (klasa) e.className = klasa; if (tekst) e.textContent = tekst; return e; }, zmien = (e, t) => { if (e.textContent !== t) e.textContent = t; };
export class EkranStatysty {
  constructor(root) {
    const e = (this.el = el('div', 'misja statysta')); e.hidden = true;
    e.innerHTML = '<div class="kadr" hidden><i></i><i></i><i></i><i></i><span class="rec">REC</span><span class="nr"></span><span class="czas"></span></div><div class="ty" hidden><b>Ty</b><i></i></div><div class="tasma" hidden><p><b></b><span></span></p><div class="film"><div class="pola"></div><i class="teraz"></i></div></div><div class="okrzyk" aria-live="polite" hidden><b></b><span></span></div><div class="miny" hidden></div><div class="lista" hidden><b></b><ol></ol><i><i></i></i><small></small></div><div class="ziarno" hidden></div><div class="napis" hidden><small></small><b></b></div><div class="klaps" hidden><div class="listwa"></div><div class="tablica"><span>SCENA<b></b></span><span>UJĘCIE<b></b></span><em></em></div></div>';
    root.append(e); const $ = (s) => e.querySelector(s); Object.assign(this, { kadrEl: $('.kadr'), tyEl: $('.ty'), tasmaEl: $('.tasma'), pola: $('.pola'), okrzykEl: $('.okrzyk'), minyEl: $('.miny'), listaEl: $('.lista'), ziarno: $('.ziarno'), napisEl: $('.napis'), klapsEl: $('.klaps') }); this.minaKlik = null;
  }
  pokaz(on) { this.el.hidden = !on; this.el.parentElement?.classList.toggle('plan-filmowy', on); if (!on) { this.kadr(null); this.tasma(null); this.okrzyk(null); this.miny(null); this.lista(null); this.premiera(false); this.napis(null); this.klaps(null); this.ty(null); } }
  kadr(o) { this.kadrEl.hidden = !o; if (!o) return; const [, , , , , nr, cz] = this.kadrEl.children; zmien(nr, `Scena ${o.scena}, ujęcie ${o.ujecie}`); const s = Math.max(0, o.t); zmien(cz, `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}:${String(Math.floor((s % 1) * 24)).padStart(2, '0')}`); }
  // Gdzie jest statysta: x −1…1 w kadrze; poza kadrem strzałka przy brzegu.
  ty(x) { const on = x !== null && Math.abs(x) >= 1; this.tyEl.hidden = !on; if (on) this.tyEl.classList.toggle('lewo', x < 0); }
  // Taśma: t teraz, okna [{ t0, t1, co, jest }], kwestia { imie, tekst, slowo }.
  tasma(t, okna = [], kwestia = null) {
    this.tasmaEl.hidden = t === null; if (t === null) { this.okna = null; return; }
    if (this.okna !== okna) { this.okna = okna; this.pola.replaceChildren(...okna.map((o) => { const p = el('div'); p.append(el('span', '', o.co)); return p; })); }
    this.tasmaEl.style.setProperty('--t', (t / OKNO).toFixed(4)); okna.forEach((o, i) => { const p = this.pola.children[i], a = GLOWA + (o.t0 - t) / OKNO, b = GLOWA + (o.t1 - t) / OKNO; p.style.left = `${(a * 100).toFixed(2)}%`; p.style.width = `${((b - a) * 100).toFixed(2)}%`; p.classList.toggle('trwa', t >= o.t0 && t < o.t1); p.classList.toggle('jest', !!o.jest || t >= o.t1); p.hidden = b < -0.05 || a > 1.05; });
    const P = this.tasmaEl.firstChild; if (this.kw !== kwestia) { this.kw = kwestia; P.style.visibility = kwestia ? '' : 'hidden'; if (kwestia) { P.firstChild.textContent = `${kwestia.imie}: `; const s = P.lastChild, i = kwestia.slowo ? kwestia.tekst.indexOf(kwestia.slowo) : -1; if (i < 0) s.textContent = kwestia.tekst; else s.replaceChildren(kwestia.tekst.slice(0, i), el('mark', '', kwestia.slowo), kwestia.tekst.slice(i + kwestia.slowo.length)); } }
  }
  okrzyk(t, kto = 'Reżyser', rodzaj = '') { this.okrzykEl.hidden = !t; if (!t) return; this.okrzykEl.className = `okrzyk ${rodzaj}`; zmien(this.okrzykEl.firstChild, kto); if (this.okrzykEl.lastChild.textContent !== t) { this.okrzykEl.lastChild.textContent = t; this.okrzykEl.style.animation = 'none'; void this.okrzykEl.offsetWidth; this.okrzykEl.style.animation = ''; } }
  // Cztery miny: [{ id, nazwa, klawisz }] albo null; kliknięta trafia do minaKlik.
  miny(l, on = true) { this.minyEl.hidden = !l; if (!l) return; if (this.minyEl.children.length !== l.length) this.minyEl.replaceChildren(...l.map((m) => { const b = el('button'); b.type = 'button'; b.append(el('kbd'), el('span', '', m.nazwa)); b.addEventListener('click', (e) => { e.stopPropagation(); this.minaKlik = m.id; }); return b; })); l.forEach((m, i) => zmien(this.minyEl.children[i].firstChild, m.klawisz)); this.minyEl.classList.toggle('czeka', !on); }
  // Ujęcie na desce: tytuł, kroki, ile zrobionych, ile taśmy zostało 0–1, podpowiedź.
  lista(o) { this.listaEl.hidden = !o; if (!o) { this.kroki = null; return; } const [b, ol, p, s] = this.listaEl.children; zmien(b, o.tytul); if (this.kroki !== o.kroki) { this.kroki = o.kroki; ol.replaceChildren(...o.kroki.map((k) => el('li', '', k.nazwa))); } [...ol.children].forEach((li, i) => { li.classList.toggle('jest', i < o.ma); li.classList.toggle('teraz', i === o.ma); }); p.firstChild.style.transform = `scaleX(${Math.max(0, o.zostalo).toFixed(3)})`; p.classList.toggle('malo', o.zostalo < 0.25); zmien(s, o.podpowiedz ?? ''); }
  klaps(o) { this.klapsEl.hidden = !o; if (!o) return; const [a, b] = this.klapsEl.querySelectorAll('.tablica b'); a.textContent = o.scena; b.textContent = o.ujecie; this.klapsEl.querySelector('em').textContent = o.nazwa; this.klapsEl.classList.remove('gra'); void this.klapsEl.offsetWidth; this.klapsEl.classList.add('gra'); }
  premiera(on) { this.ziarno.hidden = !on; this.el.classList.toggle('premiera', on); }
  napis(maly, duzy = '', tytul = false) { this.napisEl.hidden = !maly && !duzy; this.napisEl.classList.toggle('tytul', tytul); zmien(this.napisEl.firstChild, maly ?? ''); zmien(this.napisEl.lastChild, duzy); }
}
