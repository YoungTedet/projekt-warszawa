import './misja.css';
import './misja-skejt.css';
// Tablica gry w S.K.A.T.E.: litery obu graczy, co się dzieje, klawisze i poziom po meczu. Nie zna zasad ani three.js; prowadzi ją src/misje/skejt/skejt.js.
const SLOWO = ['S', 'K', 'A', 'T', 'E'];
export class EkranSkejta {
  constructor(root) {
    this.root = root; const el = (this.el = document.createElement('div')); el.className = 'misja skejt'; el.hidden = true;
    el.innerHTML = '<div class="tablica"><div class="gracz"><b></b><span></span></div><div class="gracz"><b></b><span></span></div></div><div class="ruch" role="status"><b></b><small></small></div><ol class="kroki" hidden></ol><div class="dol"></div><div class="poziom" hidden><b></b><u><i></i></u><small></small></div><ol class="lista" hidden></ol>';
    root.append(el); const $ = (s) => el.querySelector(s); this.gr = [...el.querySelectorAll('.gracz')]; Object.assign(this, { tab: $('.tablica'), st: $('.ruch'), dol: $('.dol'), poz: $('.poziom'), lista: $('.lista'), krokiEl: $('.kroki') }); this.klucz = '';
  }
  pokaz(on) { this.el.hidden = !on; this.root.classList.toggle('gra-skejt', on); if (!on) { this.patrzy(false); this.klawisze(null); this.klucz = ''; } }
  patrzy(on) { this.root.classList.toggle('patrzy', on); } // jedzie rywal: wskaźniki gracza znikają
  // g: [{ imie, litery, on }] lewy to gracz; ile: 5 albo 3
  tablica(g, ile = 5) { this.tab.hidden = !g; if (!g) return; this.poz.hidden = true; g.forEach((q, n) => { const e = this.gr[n]; e.querySelector('b').textContent = q.imie; e.classList.toggle('on', q.on); const s = e.querySelector('span'); if (s.childElementCount !== ile) s.replaceChildren(...SLOWO.slice(0, ile).map((l) => { const i = document.createElement('i'); i.textContent = l; return i; })); [...s.children].forEach((i, k) => { const ma = k < q.litery; i.classList.toggle('nowa', ma && !i.classList.contains('ma')); i.classList.toggle('ma', ma); }); e.setAttribute('aria-label', `${q.imie}: ${q.litery ? SLOWO.slice(0, q.litery).join(' ') : 'bez liter'}`); }); }
  stan(t, pod = '', rodzaj = '') { const k = `${t}|${pod}|${rodzaj}`; if (k === this.klucz) return; const [b, s] = this.st.children, nowy = b.textContent !== (t ?? ''); this.klucz = k; b.textContent = t ?? ''; s.textContent = pod; this.st.className = `ruch ${rodzaj}`; if (nowy) { void this.st.offsetWidth; this.st.classList.add('nowy'); } }
  // Kroki linii: [{ t, s: 'ma' | 'on' | '' }], null chowa.
  kroki(l) { const k = JSON.stringify(l); if (k === this.krokiK) return; this.krokiK = k; this.krokiEl.hidden = !l; this.krokiEl.replaceChildren(...(l ?? []).map((q) => { const e = document.createElement('li'); e.textContent = q.t; e.className = q.s; return e; })); }
  klawisze(l) { const k = JSON.stringify(l); if (k === this.kl) return; this.kl = k; this.dol.replaceChildren(...(l ?? []).map(([a, b]) => { const s = document.createElement('span'), c = document.createElement('b'); c.textContent = a; s.append(c, b); return s; })); }
  // Poziom po meczu: pasek jedzie od starego do nowego miejsca.
  poziom(p) { this.poz.hidden = !p; if (!p) return; this.el.hidden = false; this.tab.hidden = true; this.stan(null); const [b, u, s] = this.poz.children, i = u.firstChild; b.textContent = p.tytul; s.textContent = p.opis; i.style.transition = 'none'; i.style.transform = `scaleX(${p.od})`; void i.offsetWidth; i.style.transition = ''; i.style.transform = `scaleX(${p.k})`; }
  // Tabela skaterów: pięć miejsc wokół Oskara i zawsze pierwsze. byl: miejsce sprzed meczu, żeby pokazać awans.
  ranking(t, byl = null) {
    this.lista.hidden = !t; if (!t) return; this.el.hidden = false; this.tab.hidden = true; this.stan(null); const ja = t.findIndex((s) => s.ja), od = Math.max(0, Math.min(t.length - 5, ja - 2)), l = t.slice(od, od + 5); if (od) l.unshift(t[0]);
    this.lista.replaceChildren(...l.map((s) => { const e = document.createElement('li'); e.classList.toggle('ja', !!s.ja); for (const [k, v] of [['i', s.nr], ['b', s.imie], ['small', s.ja && byl && byl !== s.nr ? (s.nr < byl ? `awans z miejsca ${byl}` : `spadek z miejsca ${byl}`) : s.gdzie], ['u', s.elo]]) { const x = document.createElement(k); x.textContent = v; e.append(x); } return e; }));
  }
}
