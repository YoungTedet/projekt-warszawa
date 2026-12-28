import './misja.css';
import './misja-kebab.css';
// Wskaźniki zmiany w budzie z kebabem: zegar i skuchy, napiwki, dymek z zamówieniem, cierpliwość klienta, podpis wskazanej rzeczy z miernikiem krojenia i rachunek po podaniu. Nie zna three.js ani zasad; prowadzi je src/misje/kebab/kebab.js.
const OBWOD = 2 * Math.PI * 34, el = (t, k = '', tekst = '') => { const e = document.createElement(t); e.className = k; e.textContent = tekst; return e; };
export class EkranKebab {
  constructor(root) {
    this.root = root; const e = (this.el = document.createElement('div')); e.className = 'misja kebab'; e.hidden = true;
    e.innerHTML = '<div class="zmiana"><b class="godzina"></b><span class="skuchy" role="img"></span><span class="napiwki"></span></div><div class="dymek" aria-live="polite" hidden><b></b><p></p></div><div class="glod" role="img" aria-label="Cierpliwość klienta" hidden><i></i></div><div class="tu" hidden><svg viewBox="0 0 84 84"><circle class="strefa" cx="42" cy="42" r="34" transform="rotate(-90 42 42)"/><circle class="postep" cx="42" cy="42" r="34" transform="rotate(-90 42 42)"/></svg><span></span></div><div class="oskar" aria-live="polite" hidden></div><div class="rachunek" role="status" hidden></div>';
    root.append(e); const $ = (s) => e.querySelector(s); Object.assign(this, { godzinaEl: $('.godzina'), skuchyEl: $('.skuchy'), napiwkiEl: $('.napiwki'), dymekEl: $('.dymek'), glodEl: $('.glod'), tuEl: $('.tu'), strefa: $('.strefa'), postep: $('.postep'), oskarEl: $('.oskar'), rachunekEl: $('.rachunek') }); this.slowa = []; this.t = 0;
  }
  pokaz(on) { this.el.hidden = !on; this.root.classList.toggle('za-lada', on); if (!on) { this.dymekEl.hidden = this.glodEl.hidden = this.tuEl.hidden = this.oskarEl.hidden = this.rachunekEl.hidden = true; this.slowa = []; } }
  stan(godzina, skuchy, ile, napiwki) { const k = `${godzina}|${skuchy}|${ile}|${napiwki}`; if (k === this.byl) return; this.byl = k; this.godzinaEl.textContent = godzina; this.skuchyEl.setAttribute('aria-label', `Zepsute kebaby: ${skuchy} z ${ile}`); this.skuchyEl.replaceChildren(...Array.from({ length: ile }, (_, i) => el('i', i < skuchy ? 'zla' : ''))); this.napiwkiEl.textContent = `Napiwki: ${napiwki} zł`; }
  // Zamówienie pada słowo po słowie i znika. mgla: 0–4, im później, tym bardziej słowa się rozmywają i szybciej gasną; zostaje: s po ostatnim słowie.
  mowi(imie, tekst, { mgla = 0, szept = false, tempo = 13, zostaje = 2 } = {}) {
    const [b, p] = this.dymekEl.children; b.textContent = imie; this.dymekEl.hidden = false; this.dymekEl.className = `dymek m${mgla}${szept ? ' szept' : ''}`; this.t = 0; let t = 0.1; p.replaceChildren(...(this.slowa = tekst.split(' ').map((s, i) => { const e = el('span', '', `${s} `), kiedy = t; t += (s.length + 1) / tempo + (/[.!?,]$/.test(s) ? 0.12 : 0); e.style.setProperty('--r', `${((i * 47) % 9) - 4}`); return { e, kiedy, gasnie: mgla >= 2 ? kiedy + 3.6 - mgla * 0.35 + zostaje * 0.5 : Infinity }; })).map((s) => s.e)); this.koniecMowy = t; this.do = Math.max(t + zostaje, 0.5); return t;
  }
  get mowiT() { return !this.dymekEl.hidden && this.t < this.koniecMowy; }
  // x, y: czubek głowy w pikselach. Dymek stoi nad nią, a gdy tam nie ma miejsca, obok, po lewej. Zwraca liczbę słów, które padły w tej klatce.
  dymek(dt, x, y) {
    this.glodEl.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${Math.max(16, y).toFixed(1)}px)`; if (this.dymekEl.hidden) return 0; const byl = this.t; this.t += dt; let n = 0; for (const s of this.slowa) { if (s.kiedy <= this.t && s.kiedy > byl) n++; s.e.classList.toggle('jest', s.kiedy <= this.t && this.t < s.gasnie); } if (this.t > this.do) { this.dymekEl.hidden = true; return 0; }
    const h = this.dymekEl.offsetHeight, w = this.dymekEl.offsetWidth, bok = y - h - 28 < 0; this.dymekEl.classList.toggle('bok', bok); const X = bok ? Math.max(24, x - 78 - w) : Math.max(24, x - w / 2), Y = bok ? Math.max(82, y + 10) : y - h - 20; this.dymekEl.style.transform = `translate(${X.toFixed(1)}px, ${Y.toFixed(1)}px)`; this.dymekEl.style.setProperty('--ogon', `${Math.min(w - 24, Math.max(24, x - X)).toFixed(1)}px`); return n;
  }
  cisza() { this.dymekEl.hidden = true; }
  glod(k) { this.glodEl.hidden = k === null; if (k === null) return; this.glodEl.firstChild.style.transform = `scaleX(${k.toFixed(3)})`; this.glodEl.classList.toggle('malo', k < 0.3); }
  // Podpis wskazanej rzeczy, a w trakcie krojenia także miernik: { k, zielone: [a, b] }.
  tu(p, tekst = '', pasek = null) { this.tuEl.hidden = !p; if (!p) return; this.tuEl.style.transform = `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px)`; const s = this.tuEl.lastChild; if (s.textContent !== tekst) s.textContent = tekst; this.tuEl.classList.toggle('kroi', !!pasek); if (!pasek) return; const [a, b] = pasek.zielone; this.strefa.style.strokeDasharray = `${(b - a) * OBWOD} ${OBWOD}`; this.strefa.style.strokeDashoffset = -a * OBWOD; this.postep.style.strokeDasharray = `${Math.min(1, pasek.k) * OBWOD} ${OBWOD * 2}`; this.tuEl.classList.toggle('dobrze', pasek.k >= a && pasek.k <= b); }
  oskar(t) { this.oskarEl.hidden = !t; if (t && this.oskarEl.textContent !== t) this.oskarEl.textContent = t; }
  // Po podaniu: co miało być, z zaznaczonymi pomyłkami. l = [[nazwa, 'ok' | 'brak' | 'nadto'], …]
  rachunek(tytul, l = [], napiwek = 0, jak = '') { this.rachunekEl.hidden = !tytul; if (!tytul) return; this.rachunekEl.className = `rachunek ${jak}`; const u = document.createElement('ul'); u.append(...l.map(([n, k]) => el('li', k, k === 'nadto' ? `${n}: niepotrzebnie` : k === 'brak' ? `${n}: zabrakło` : n))); this.rachunekEl.replaceChildren(el('b', '', tytul), u, ...(napiwek ? [el('em', '', `+${napiwek} zł napiwku`)] : [])); }
}
