import './misja.css';
import './misja-protest.css';
// Wskaźniki misji „Protest o nic”: ile osób idzie, zapał, dokąd teraz, trzy hasła z rytmem bębna i głosy nad głowami przechodniów. Nie zna three.js ani zasad; prowadzi je src/misje/protest/protest.js.
const ILE = 9, osob = (n) => (n === 1 ? 'osoba' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? 'osoby' : 'osób');
export class EkranProtestu {
  constructor(root) {
    const el = (this.el = document.createElement('div')); el.className = 'misja protest'; el.hidden = true;
    el.innerHTML = '<div class="glosy" aria-hidden="true"></div><div class="tlum"><b>0</b><span><em></em><small></small></span><div class="zapal"><i></i></div><small class="opis">Zapał</small></div><div class="cel"><svg viewBox="0 0 24 24"><path d="M12 2l7 18-7-4-7 4z"/></svg><span></span><b></b></div><div class="trafil" role="status"></div><div class="hasla"><div class="rytm"><i class="dobrze"></i><i class="idealnie"></i><i class="znacznik"></i></div><div class="lista"></div></div>';
    root.append(el); const $ = (s) => el.querySelector(s); Object.assign(this, { ileEl: $('.tlum b'), osobEl: $('.tlum em'), ztEl: $('.tlum span small'), zapalEl: $('.zapal'), pasek: $('.zapal i'), opisEl: $('.opis'), celEl: $('.cel'), strzalka: $('.cel svg'), celT: $('.cel span'), celD: $('.cel b'), trafilEl: $('.trafil'), haslaEl: $('.hasla'), rytmEl: $('.rytm'), znacznik: $('.znacznik'), lista: $('.lista') }); this.klik = 0; const G = $('.glosy');
    this.wolne = Array.from({ length: ILE }, () => { const e = document.createElement('span'); e.style.opacity = '0'; G.append(e); return e; }); this.glosy = new Map(); this.byly = {};
  }
  pokaz(on) { this.el.hidden = !on; if (!on) this.cisza(); }
  tekst(e, k, t) { if (this.byly[k] !== t) { this.byly[k] = t; e.textContent = t; } }
  stan(ile, cel, zapal, skok) {
    if (this.byly.ile !== ile) { const wiecej = ile > (this.byly.ile ?? 0); this.byly.ile = ile; this.ileEl.textContent = ile; this.osobEl.textContent = osob(ile); this.ileEl.classList.remove('plus', 'minus'); void this.ileEl.offsetWidth; this.ileEl.classList.add(wiecej ? 'plus' : 'minus'); } this.tekst(this.ztEl, 'zt', cel);
    this.pasek.style.transform = `scaleX(${(zapal / 100).toFixed(3)})`; this.zapalEl.classList.toggle('malo', zapal < 20); this.zapalEl.classList.toggle('pelny', skok); this.tekst(this.opisEl, 'opis', skok ? 'Zapał: skaczemy!' : zapal < 20 ? 'Zapał gaśnie, ludzie odchodzą' : 'Zapał');
  }
  // kat: dokąd obrócić strzałkę (radiany, 0 = przed kamerą).
  cel(t, d = 0, kat = 0) { this.celEl.hidden = !t; if (!t) return; this.tekst(this.celT, 'cel', t); this.tekst(this.celD, 'celD', `${Math.max(0, Math.round(d))} m`); this.strzalka.style.transform = `rotate(${kat.toFixed(2)}rad)`; }
  // l: [{ k: klawisz, t: hasło, nuda: 0–1 }]; rytm: { ok, dobrze } jako ułamki taktu.
  hasla(l, rytm) {
    this.haslaEl.hidden = !l; if (!l) return; const k = JSON.stringify([l.map((q) => [q.k, q.t]), rytm]); if (k !== this.byly.hasla) { this.byly.hasla = k; this.rytmEl.children[0].style.width = `${rytm.dobrze * 200}%`; this.rytmEl.children[1].style.width = `${rytm.ok * 200}%`; this.lista.replaceChildren(...l.map((q, i) => { const b = document.createElement('button'), kb = document.createElement('kbd'), s = document.createElement('span'), n = document.createElement('i'); b.type = 'button'; kb.textContent = q.k; s.textContent = q.t; b.append(kb, s, n); if (q.skok) b.className = 'skok'; b.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.klik = q.skok ? -1 : q.nr ?? i + 1; }); return b; })); }
    l.forEach((q, i) => { this.lista.children[i].lastChild.style.transform = `scaleX(${(1 - (q.nuda ?? 0)).toFixed(2)})`; });
  }
  // f: 0–1, 0 to uderzenie, w które trzeba trafić; w pasku wypada na środku.
  takt(f) { this.znacznik.style.transform = `translateX(${(((f + 0.5) % 1) * 100).toFixed(2)}cqw)`; this.rytmEl.classList.toggle('teraz', f < 0.08 || f > 0.97); }
  krzyk(nr, q) { const b = this.lista.children[nr]; if (b) { b.classList.remove('q0', 'q1', 'q2'); void b.offsetWidth; b.classList.add(q === 1 ? 'q2' : q ? 'q1' : 'q0'); } }
  trafil(t, rodzaj = '') { const e = this.trafilEl; e.textContent = t; e.className = 'trafil'; void e.offsetWidth; e.className = `trafil on ${rodzaj}`; }
  // Głosy nad głowami: l = [{ id, t, rodzaj, x, y, a }] w pikselach; brak na liście = znika.
  mowia(l) {
    const S = new Set(l.map((q) => q.id)); for (const [id, e] of this.glosy) if (!S.has(id)) { e.style.opacity = '0'; this.glosy.delete(id); this.wolne.push(e); }
    for (const q of l) { let e = this.glosy.get(q.id); if (!e) { e = this.wolne.shift(); if (!e) continue; this.glosy.set(q.id, e); } if (e.byl !== q.t) { e.byl = q.t; e.textContent = q.t; } e.className = q.rodzaj ?? ''; e.style.opacity = q.a.toFixed(2); e.style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px) translate(-50%, -100%)`; }
  }
  cisza() { this.mowia([]); }
}
