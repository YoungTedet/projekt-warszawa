import './misja.css';
import './misja-wyscig.css';
// Wskaźniki wyścigu na hulajnogach: licznik, turbo z progami poślizgu, chybotanie, buchy, miejsce i pasek trasy. Nie zna three.js ani zasad; prowadzi je src/misje/wyscig/wyscig.js.
export class EkranWyscigu {
  constructor(root) {
    const el = (this.el = document.createElement('div')); el.className = 'misja wyscig'; el.hidden = true;
    el.innerHTML = '<div class="mgla"></div><div class="miejsce"><b>1</b><span><em></em><small></small></span></div><div class="droga"><i class="ty"></i><i class="on"></i></div><div class="dymki"></div><div class="okrzyk" role="status"></div><div class="odlicz"></div><div class="skret"><svg viewBox="0 0 40 40"><path d="M9 34V20a9 9 0 0 1 9-9h9M21 4l8 7-8 7" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg></div><div class="licznik"><svg viewBox="0 0 200 200"><path class="tor" d="M41 159A83 83 0 1 1 159 159"/><path class="ile" d="M41 159A83 83 0 1 1 159 159"/></svg><b>0</b><small>km/h</small><div class="buchy"><i></i><i></i><i></i></div></div><div class="turbo"><span>Turbo</span><div><i></i></div></div><div class="chybot">Kierownica lata! Puść turbo</div>';
    root.append(el); const $ = (s) => el.querySelector(s); Object.assign(this, { mglaEl: $('.mgla'), msc: $('.miejsce b'), strata: $('.miejsce em'), czas: $('.miejsce small'), ty: $('.ty'), on: $('.on'), okr: $('.okrzyk'), odl: $('.odlicz'), dym: $('.dymki'), dymy: new Map(), skr: $('.skret'), ileEl: $('.licznik .ile'), v: $('.licznik b'), lic: $('.licznik'), bu: [...el.querySelectorAll('.buchy i')], tur: $('.turbo'), turI: $('.turbo i'), chy: $('.chybot') }); this.byly = {}; this.dl = 391;
  }
  pokaz(on) { this.el.hidden = !on; if (on) { this.okr.className = 'okrzyk'; this.odl.textContent = ''; this.mgla(0); this.byly = {}; } }
  zOczu(on) { this.el.classList.toggle('zoczu', on); } // z oczu prędkość i turbo widać na wyświetlaczu kierownicy, w rogu zostają buchy
  tekst(e, k, t) { if (this.byly[k] !== t) { this.byly[k] = t; e.textContent = t; } }
  // s: { kmh, turbo 0–1, pali, stopien 0–3, chybo 0–1, buchy, faza, pierwszy, strata m, czas s, ty 0–1, on 0–1, skret −1…1 }
  stan(s) {
    this.tekst(this.v, 'v', String(Math.round(s.kmh))); this.ileEl.style.strokeDashoffset = (this.dl * (1 - Math.min(1, s.kmh / 50))).toFixed(1); this.lic.classList.toggle('maks', s.kmh > 46.5); this.tekst(this.msc, 'm', s.pierwszy ? '1' : '2'); this.tekst(this.strata, 's', `${s.pierwszy ? 'przewaga' : 'strata'} ${Math.round(Math.abs(s.strata))} m`); this.tekst(this.czas, 'c', `${Math.floor(s.czas / 60)}:${(s.czas % 60).toFixed(1).padStart(4, '0')}`); this.el.classList.toggle('prowadzi', s.pierwszy);
    this.turI.style.transform = `scaleX(${s.turbo.toFixed(3)})`; this.tur.className = `turbo s${s.stopien}${s.pali ? ' pali' : ''}`; this.chy.classList.toggle('on', s.chybo > 0.5); this.lic.style.transform = s.chybo > 0.3 ? `rotate(${(Math.sin(s.czas * 50) * s.chybo * 5).toFixed(1)}deg)` : ''; this.bu.forEach((b, i) => b.classList.toggle('on', s.faza || i < s.buchy)); this.ty.style.left = `${(s.ty * 100).toFixed(1)}%`; this.on.style.left = `${(s.on * 100).toFixed(1)}%`;
    this.skr.style.opacity = Math.min(1, Math.abs(s.skret) * 1.4).toFixed(2); this.skr.style.transform = `translateX(-50%) scaleX(${s.skret < 0 ? -1 : 1})`;
  }
  okrzyk(t, r = '') { const e = this.okr; e.textContent = t; e.className = 'okrzyk'; void e.offsetWidth; e.className = `okrzyk on ${r}`; }
  odlicz(t) { const e = this.odl; if (e.textContent === t) return; e.textContent = t; e.className = 'odlicz'; void e.offsetWidth; e.className = `odlicz ${t ? 'on' : ''} ${t === 'JAZDA!' ? 'start' : ''}`; }
  // Napisy nad głowami: l = [{ id, x, y, tekst, rodzaj: 'imie' | 'krzyk', a, k skala }].
  dymki(l) { const D = this.dymy, sa = new Set(); for (const d of l) { let e = D.get(d.id); if (!e) { e = document.createElement('span'); e.className = d.rodzaj; e.textContent = d.tekst; this.dym.append(e); D.set(d.id, e); } sa.add(d.id); e.style.opacity = d.a.toFixed(2); e.style.transform = `translate(${d.x.toFixed(1)}px, ${d.y.toFixed(1)}px) translate(-50%, -100%) scale(${d.k.toFixed(2)})`; } for (const [k, e] of D) if (!sa.has(k)) { e.remove(); D.delete(k); } }
  mgla(k) { this.mglaEl.style.opacity = k.toFixed(2); }
}
