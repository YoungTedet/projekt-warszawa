import './misja.css';
import './misja-protest.css';
// Wskaźniki misji „Ostatnia małpka”: ile osób idzie, spójność, zapał, lista postulatów z tym, kto się z kim gryzie, dokąd teraz, hasło z rytmem bębna i głosy nad głowami przechodniów. Nie zna three.js ani zasad; prowadzi je src/misje/protest/protest.js.
const ILE = 9, osob = (n) => (n === 1 ? 'osoba' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? 'osoby' : 'osób');
export class EkranProtestu {
  constructor(root) {
    const el = (this.el = document.createElement('div')); el.className = 'misja protest'; el.hidden = true;
    el.innerHTML = '<div class="glosy" aria-hidden="true"></div><div class="lewy"><div class="tlum"><b>0</b><span><em></em><small></small></span><small class="nazwa spojT">Spójność</small><div class="miara spoj"><i></i><u></u></div><small class="nazwa opis">Zapał</small><div class="miara zapal"><i></i></div></div><ol class="post"></ol></div><div class="cel"><svg viewBox="0 0 24 24"><path d="M12 2l7 18-7-4-7 4z"/></svg><span></span><b></b></div><div class="trafil" role="status"></div><div class="hasla"><div class="rytm"><i class="dobrze"></i><i class="idealnie"></i><i class="znacznik"></i></div><div class="lista"><button type="button" class="krzycz"><kbd></kbd><span></span><i></i></button><button type="button" class="skok" hidden><kbd></kbd><span>KTO NIE SKACZE, TEN KEFIR!</span></button></div></div>';
    root.append(el); const $ = (s) => el.querySelector(s); Object.assign(this, { ileEl: $('.tlum b'), osobEl: $('.tlum em'), ztEl: $('.tlum span small'), spojEl: $('.spoj'), spojP: $('.spoj i'), spojD: $('.spoj u'), spojT: $('.spojT'), zapalEl: $('.zapal'), pasek: $('.zapal i'), opisEl: $('.opis'), post: $('.post'), celEl: $('.cel'), strzalka: $('.cel svg'), celT: $('.cel span'), celD: $('.cel b'), trafilEl: $('.trafil'), haslaEl: $('.hasla'), rytmEl: $('.rytm'), znacznik: $('.znacznik'), krzyczEl: $('.krzycz'), skokEl: $('.skok') }); this.klik = 0; this.klikSkok = false; this.wyb = 0; const G = $('.glosy');
    this.krzyczEl.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.klik = this.wyb + 1; }); this.skokEl.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.klikSkok = true; });
    this.wolne = Array.from({ length: ILE }, () => { const e = document.createElement('span'); e.style.opacity = '0'; G.append(e); return e; }); this.glosy = new Map(); this.byly = {};
  }
  pokaz(on) { this.el.hidden = !on; if (!on) this.cisza(); }
  tekst(e, k, t) { if (this.byly[k] !== t) { this.byly[k] = t; e.textContent = t; } }
  // spoj: spójność teraz, dokad: dokąd zmierza przy tych postulatach (kreska na pasku).
  stan(ile, cel, spoj, dokad, zapal, skok) {
    if (this.byly.ile !== ile) { const wiecej = ile > (this.byly.ile ?? 0); this.byly.ile = ile; this.ileEl.textContent = ile; this.osobEl.textContent = osob(ile); this.ileEl.classList.remove('plus', 'minus'); void this.ileEl.offsetWidth; this.ileEl.classList.add(wiecej ? 'plus' : 'minus'); } this.tekst(this.ztEl, 'zt', cel);
    this.spojP.style.transform = `scaleX(${(spoj / 100).toFixed(3)})`; this.spojD.style.left = `${dokad.toFixed(1)}%`; this.spojEl.classList.toggle('srednio', spoj < 70 && spoj >= 55); this.spojEl.classList.toggle('malo', spoj < 55); this.tekst(this.spojT, 'spojT', spoj < 55 ? 'Spójność: kłócą się i odchodzą' : spoj < 70 ? 'Spójność: zaczynają szemrać' : 'Spójność');
    this.pasek.style.transform = `scaleX(${(zapal / 100).toFixed(3)})`; this.zapalEl.classList.toggle('pelny', skok); this.tekst(this.opisEl, 'opis', skok ? 'Zapał: skaczemy!' : zapal < 25 ? 'Zapał gaśnie, krzyczcie coś' : 'Zapał');
  }
  // l: [{ h, n: ile osób, spor, slaby }], wyb: który wykrzykujemy, spory: [[nr, nr, waga]]. Gryzące się postulaty łączy klamra z boku. obcy: ilu idzie z samej ciekawości.
  postulaty(l, wyb, spory, obcy = 0) {
    this.wyb = wyb; const k = JSON.stringify([l.map((q) => q.h), spory, obcy > 0]); if (k !== this.byly.post) {
      this.byly.post = k; const H = 34; this.post.replaceChildren(...l.map((q, i) => { const e = document.createElement('li'), t = document.createElement('span'), n = document.createElement('b'); t.textContent = q.h; e.append(t, n); if (q.spor) e.classList.add('spor'); if (q.slaby) e.classList.add('slaby'); if (q.h === this.swiezy) { e.classList.add('nowy'); this.swiezy = null; } e.addEventListener('pointerdown', (z) => { z.stopPropagation(); this.klik = i + 1; }); return e; }), ...(obcy ? [0].map(() => { const e = document.createElement('li'), t = document.createElement('span'), n = document.createElement('b'); e.className = 'obcy'; t.textContent = 'Ciekawscy, zaraz sobie pójdą'; e.append(t, n); return e; }) : []), ...spory.map(([a, b, w], i) => { const e = document.createElement('i'); e.className = w > 1 ? 'mocno' : ''; e.style.top = `${Math.min(a, b) * H + H / 2 + 8}px`; e.style.height = `${Math.abs(a - b) * H}px`; e.style.width = `${8 + (i % 5) * 6}px`; e.style.right = `${-8 - (i % 5) * 6}px`; return e; }));
    }
    if (obcy) { const e = this.post.children[l.length].lastChild; if (e.textContent !== String(obcy)) e.textContent = obcy; } l.forEach((q, i) => { const e = this.post.children[i], t = String(q.n); if (e.lastChild.textContent !== t) e.lastChild.textContent = t; e.classList.toggle('tu', i === wyb && l.length > 1); });
  }
  nowy(h) { this.swiezy = h; }
  // kat: dokąd obrócić strzałkę (radiany, 0 = przed kamerą).
  cel(t, d = 0, kat = 0) { this.celEl.hidden = !t; if (!t) return; this.tekst(this.celT, 'cel', t); this.tekst(this.celD, 'celD', `${Math.max(0, Math.round(d))} m`); this.strzalka.style.transform = `rotate(${kat.toFixed(2)}rad)`; }
  // q: { k: klawisz, t: hasło, nuda: 0–1, skok: klawisz albo false }; rytm: { ok, dobrze } jako ułamki taktu.
  haslo(q, rytm) {
    this.haslaEl.hidden = !q; if (!q) return; const k = JSON.stringify([q.k, q.t, q.skok, rytm]); if (k !== this.byly.hasla) { this.byly.hasla = k; this.rytmEl.children[0].style.width = `${rytm.dobrze * 200}%`; this.rytmEl.children[1].style.width = `${rytm.ok * 200}%`; this.krzyczEl.children[0].textContent = q.k; this.krzyczEl.children[1].textContent = q.t; this.skokEl.hidden = !q.skok; if (q.skok) this.skokEl.children[0].textContent = q.skok; }
    this.krzyczEl.children[2].style.transform = `scaleX(${(1 - q.nuda).toFixed(2)})`;
  }
  // f: 0–1, 0 to uderzenie, w które trzeba trafić; w pasku wypada na środku.
  takt(f) { this.znacznik.style.transform = `translateX(${(((f + 0.5) % 1) * 100).toFixed(2)}cqw)`; this.rytmEl.classList.toggle('teraz', f < 0.08 || f > 0.97); }
  krzyk(q) { const b = this.krzyczEl; b.classList.remove('q0', 'q1', 'q2'); void b.offsetWidth; b.classList.add(q === 1 ? 'q2' : q ? 'q1' : 'q0'); }
  trafil(t, rodzaj = '') { const e = this.trafilEl; e.textContent = t; e.className = 'trafil'; void e.offsetWidth; e.className = `trafil on ${rodzaj}`; }
  // Głosy nad głowami: l = [{ id, t, rodzaj, x, y, a }] w pikselach; brak na liście = znika.
  mowia(l) {
    const S = new Set(l.map((q) => q.id)); for (const [id, e] of this.glosy) if (!S.has(id)) { e.style.opacity = '0'; this.glosy.delete(id); this.wolne.push(e); }
    for (const q of l) { let e = this.glosy.get(q.id); if (!e) { e = this.wolne.shift(); if (!e) continue; this.glosy.set(q.id, e); } if (e.byl !== q.t) { e.byl = q.t; e.textContent = q.t; } e.className = q.rodzaj ?? ''; e.style.opacity = q.a.toFixed(2); e.style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px) translate(-50%, -100%)`; }
  }
  cisza() { this.mowia([]); }
}
