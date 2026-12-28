import './misja.css';
import './misja-auto.css';
// Wskaźniki misji z zepsutym autem: zegar, karteczka z opisem części, licznik pudeł, kółko i miernik dokręcania przy wskazanej rzeczy. Nie zna three.js ani zasad; prowadzi je src/misje/auto/auto.js.
const OBWOD = 2 * Math.PI * 34, mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export class EkranAuta {
  constructor(root) {
    const el = (this.el = document.createElement('div')); el.className = 'misja auto'; el.hidden = true;
    el.innerHTML = '<div class="zegarek" role="timer" hidden><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16"/><circle cx="20" cy="20" r="16" pathLength="100"/></svg><span><b></b><small></small></span></div><div class="kartka" hidden><b>Króciec do Łaty</b><ul></ul></div><div class="licznik" hidden></div><i class="celownik" hidden></i><div class="tu-co" hidden></div><div class="kolko" hidden><svg viewBox="0 0 84 84"><circle class="strefa" cx="42" cy="42" r="34" transform="rotate(-90 42 42)"/><circle class="obrys" cx="42" cy="42" r="26"/><circle class="postep" cx="42" cy="42" r="34" transform="rotate(-90 42 42)"/></svg></div><div class="polecenie" aria-live="polite" hidden><b></b><span></span></div>';
    root.append(el); const $ = (s) => el.querySelector(s); Object.assign(this, { zegarEl: $('.zegarek'), luk: $('.zegarek circle + circle'), kartkaEl: $('.kartka'), licznikEl: $('.licznik'), celownikEl: $('.celownik'), coEl: $('.tu-co'), kolkoEl: $('.kolko'), strefa: $('.strefa'), postep: $('.postep'), polecenieEl: $('.polecenie') });
  }
  pokaz(on) { this.el.hidden = !on; }
  // Zostało `s` z `calosc` sekund; opis: co teraz zrobić.
  zegar(s, calosc = 1, opis = '') { this.zegarEl.hidden = s === null; if (s === null) return; const t = mmss(Math.ceil(s)), [b, m] = this.zegarEl.lastChild.children; if (b.textContent !== t) { b.textContent = t; this.luk.style.strokeDasharray = `${(100 * s) / calosc} 100`; this.zegarEl.classList.toggle('malo', s <= 60); } if (m.textContent !== opis) m.textContent = opis; }
  kara() { const e = this.zegarEl; e.classList.remove('kara'); void e.offsetWidth; e.classList.add('kara'); }
  kartka(l) { this.kartkaEl.hidden = !l; if (l) this.kartkaEl.lastChild.replaceChildren(...l.map((t) => { const e = document.createElement('li'); e.textContent = t; return e; })); }
  licznik(t) { this.licznikEl.hidden = !t; if (t) this.licznikEl.textContent = t; }
  celownik(on, co = null) { this.celownikEl.hidden = !on; this.coEl.hidden = !on || !co; if (co && this.coEl.textContent !== co) this.coEl.textContent = co; }
  // Kółko wokół rzeczy: x, y w pikselach; pasek: { k, zielone: [a, b] } w trakcie kręcenia.
  kolko(p, pasek = null, zle = false) {
    this.kolkoEl.hidden = !p; if (!p) return; this.kolkoEl.style.transform = `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px)`; this.kolkoEl.classList.toggle('zle', zle); const z = pasek?.zielone; this.strefa.style.display = z ? '' : 'none'; if (z) { this.strefa.style.strokeDasharray = `${(z[1] - z[0]) * OBWOD} ${OBWOD}`; this.strefa.style.strokeDashoffset = -z[0] * OBWOD; } this.postep.style.strokeDasharray = `${(pasek?.k ?? 0) * OBWOD} ${OBWOD * 2}`; this.postep.style.opacity = pasek ? 1 : 0;
  }
  polecenie(t, kto = 'Rysiek', uwaga = false) { this.polecenieEl.hidden = !t; if (!t) return; this.polecenieEl.classList.toggle('uwaga', uwaga); this.polecenieEl.firstChild.textContent = kto; if (this.polecenieEl.lastChild.textContent !== t) this.polecenieEl.lastChild.textContent = t; }
}
