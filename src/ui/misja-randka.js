import './misja-randka.css';
// Ekran randki: SMS-y z Gracjanem, paski Rizz i Przypał, podpowiedzi z cytatem i karta z wynikiem. Nie zna zasad ani three.js; prowadzi go src/misje/randka/randka.js.
const el = (tag, kl = '', t = '') => { const e = document.createElement(tag); if (kl) e.className = kl; if (t) e.textContent = t; return e; };
export class EkranRandki {
  constructor(ekran) {
    this.ekran = ekran; const r = ekran.el; this.sms = el('div', 'sms'); this.sms.hidden = true; const g = el('div', 'sms-gora'); this.imie = el('b'); g.append(el('i', '', 'G'), this.imie); this.lista = el('div', 'sms-lista'); this.odp = el('div', 'sms-odp'); this.sms.append(g, this.lista, this.odp); this.klik = -1;
    this.paski = el('div', 'paski'); this.paski.hidden = true; this.p = {}; for (const [k, n, prog] of [['r', 'Rizz', 80], ['p', 'Przypał', 50]]) { const w = el('div', `pasek ${k}`), l = el('b', '', '0'), z = el('em'), t = el('i'), s = el('u'); s.style.left = `${prog}%`; const tor = el('span'); tor.append(t, s); w.append(el('small', '', n), l, z, tor); this.paski.append(w); this.p[k] = { w, l, z, t, v: null }; }
    this.wynik = el('div', 'wynik'); this.wynik.hidden = true; r.append(this.paski, this.sms, this.wynik);
    this.ban = el('div', 'sms-baner'); this.ban.hidden = true; const tresc = el('div'), dol = el('footer'); tresc.append(el('b', '', 'Gracjan'), el('p')); dol.append(el('kbd'), el('span')); this.ban.append(el('i', '', 'G'), tresc, dol); r.parentElement.append(this.ban); // poza ekranem misji, bo tamten jest widoczny tylko w scenie
  }
  // SMS w trakcie zwykłej gry: { tekst, guzik, co } albo null.
  baner(q) { const B = this.ban, h = q ? `${q.tekst}|${q.guzik}|${q.co}` : ''; if (h === this.bylBaner) return; this.bylBaner = h; B.hidden = !q; if (!q) return; const [, t, d] = B.children; t.lastChild.textContent = q.tekst; d.firstChild.hidden = !q.guzik; d.firstChild.textContent = q.guzik; d.lastChild.textContent = q.co; }
  // ---------- SMS-y ----------
  smsy(imie) { this.sms.hidden = !imie; this.lista.replaceChildren(); this.odpowiedzSms(null); if (imie) this.imie.textContent = imie; }
  pisze(on) { this.kropki?.remove(); this.kropki = null; if (on) { this.kropki = el('p', 'g kropki'); this.kropki.append(el('i'), el('i'), el('i')); this.lista.append(this.kropki); this.lista.scrollTop = 1e5; } }
  dymek(kto, t) { this.pisze(false); this.lista.append(el('p', kto === 'S' ? 's' : kto === 'G' ? 'g' : 'opis', t)); this.lista.scrollTop = 1e5; }
  // l: napisy albo null; wskazany numer w `nr`, kliknięty w `klik`.
  odpowiedzSms(l) { this.klik = -1; this.nr = 0; this.odp.hidden = !l; this.odp.replaceChildren(...(l ?? []).map((t, i) => { const b = el('button', '', t); b.type = 'button'; b.addEventListener('click', (e) => { e.stopPropagation(); this.klik = i; }); b.addEventListener('pointerenter', () => this.wskaz(i)); return b; })); if (l) this.wskaz(0); this.lista.scrollTop = 1e5; }
  wskaz(i) { const l = [...this.odp.children]; if (!l.length) return; this.nr = (i + l.length) % l.length; l.forEach((b, k) => b.classList.toggle('tu', k === this.nr)); }
  // ---------- paski ----------
  stan(s) { this.paski.hidden = !s; if (!s) { for (const q of Object.values(this.p)) q.v = null; return; } for (const k of ['r', 'p']) { const q = this.p[k], v = Math.round(s[k]); if (q.v === v) continue; const d = q.v === null ? 0 : v - q.v; q.v = v; q.l.textContent = v; q.t.style.transform = `scaleX(${v / 100})`; if (d) { q.z.textContent = d > 0 ? `+${d}` : `−${-d}`; q.w.classList.remove('skok'); void q.w.offsetWidth; q.w.classList.add('skok'); q.w.classList.toggle('zle', k === 'r' ? d < 0 : d > 0); } } }
  // ---------- podpowiedzi ----------
  // l: [{ klawisz, tytul, cytat, ile }] albo null.
  podpowiedzi(l, czas) { this.ekran.odpowiedzi(l && l.map((q) => [q.klawisz, q.tytul]), czas); if (!l) return; [...this.ekran.odpEl.querySelectorAll('button span')].forEach((s, i) => { const q = l[i]; s.replaceChildren(el('b', '', q.tytul)); if (q.ile) s.append(el('em', q.dosc ? 'tak' : '', `Rizz ${q.ile}`)); if (q.cytat) s.append(el('small', '', q.cytat)); }); this.ekran.odpEl.classList.toggle('szybko', czas < 7); }
  // ---------- wynik ----------
  koniec(q) { this.wynik.hidden = !q; if (!q) return; const l = el('div', 'liczby'); l.append(el('span', 'r', `Rizz ${q.r}`), el('span', 'p', `Przypał ${q.p}`)); this.wynik.className = `wynik ${q.wyn}`; this.wynik.replaceChildren(el('small', '', { wygrana: 'Wygrana', prawie: 'Prawie', przegrana: 'Przegrana' }[q.wyn]), el('h3', '', q.tytul), l, ...q.nagrody.map((t) => el('p', '', t)), el('footer', '', q.odkryte)); }
  zamknij() { this.smsy(null); this.stan(null); this.koniec(null); }
}
