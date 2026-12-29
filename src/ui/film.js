import './film.css';
import { TRIK_OK } from '../misje/film/ocena.js';
import { naFilm, naGre } from '../misje/film/nagranie.js';
// Ekran filmowania: wizjer kamery „Sonia VX-1000” na środku okna, z obrazem z taśmy, licznikiem i podpowiedziami, a potem kino, w którym leci nagrany film. Nie zna three.js; prowadzi go src/misje/film/filmowanie.js i misja.
const POWOD = { daleko: 'Za daleko, podjedź', blisko: 'Za blisko, odpuść trochę', kadr: 'Ucieka z kadru', trzesie: 'Trzęsie się, spokojniej', zaslona: 'Coś go zasłania' };
const WYS = 0.78, SZER = 0.84, DWA = (n) => String(Math.floor(n)).padStart(2, '0'), licznikTasmy = (t) => `0:${DWA(t / 60)}:${DWA(t % 60)}:${DWA((t % 1) * 25)}`, el = (tag, klasa = '', tekst = '') => { const e = document.createElement(tag); if (klasa) e.className = klasa; if (tekst) e.textContent = tekst; return e; };
export const kolor = (q) => (q > 0.6 ? '#30d158' : q > 0.3 ? '#ffd60a' : '#ff453a');
export class EkranFilmu {
  constructor(root) {
    this.root = root; const e = (this.el = el('div', 'film')); e.hidden = true;
    e.innerHTML = '<div class="tel"><div class="korpus"><b>SONIA</b><span>VX-1000</span><em>3CCD&ensp;Mini DV</em><i></i></div><div class="tasma"></div><i class="rog a"></i><i class="rog b"></i><i class="rog c"></i><i class="rog d"></i><div class="osd stan-tasmy"><span class="tryb">STBY</span></div><div class="osd kod">0:00:00:00</div><div class="osd bateria"><i></i>62min</div><div class="osd sp">SP</div><div class="osd zoom"><s>W</s><u></u><s>T</s></div><div class="co"><b></b><i></i></div><div class="powod"></div><div class="nagrany"></div><div class="jakosc"><i></i></div><div class="licz"></div></div><div class="tytul"><b></b><span></span></div><div class="uwaga" role="status"></div><div class="klawisze"></div><div class="ciemno"></div>';
    this.kinoEl = el('div', 'film-kino'); this.kinoEl.hidden = true; this.kinoEl.innerHTML = '<div class="obraz"><video playsinline></video><div class="napis"></div><div class="plansza"></div></div><div class="os"><canvas width="900" height="16"></canvas><i></i><div class="znaki"></div></div><div class="karta"></div>';
    root.append(e, this.kinoEl); const $ = (s) => e.querySelector(s), k = (s) => this.kinoEl.querySelector(s); Object.assign(this, { tel: $('.tel'), recT: $('.kod'), trybEl: $('.tryb'), zoomEl: $('.zoom'), co: $('.co'), powod: $('.powod'), nagrany: $('.nagrany'), pasek: $('.jakosc i'), licz: $('.licz'), tyt: $('.tytul'), uwagaEl: $('.uwaga'), klEl: $('.klawisze'), mrok: $('.ciemno'), film: k('video'), obraz: k('.obraz'), napisK: k('.napis'), plansza: k('.plansza'), os: k('.os'), pas: k('.os canvas'), glowka: k('.os > i'), znaki: k('.znaki'), karta: k('.karta') });
  }
  wlozTasme(plotno) { this.tel.querySelector('.tasma').append(plotno); }
  // Gdzie w oknie jest obraz w wizjerze, w ułamkach okna; z tego samego prostokąta korzystają kamera gry i taśma.
  kadr() { const W = innerWidth, H = innerHeight, h = Math.min(WYS * H, (SZER * W * 3) / 4), w = (h * 4) / 3; return { x: (1 - w / W) / 2, y: (1 - h / H) / 2, w: w / W, h: h / H }; }
  otworz({ nazwa, opis }) { this.el.hidden = false; this.el.className = 'film'; this.root.classList.add('filmuje'); this.tyt.firstChild.textContent = nazwa; this.tyt.lastChild.textContent = opis; this.tyt.classList.remove('nie'); this.uwaga(null); this.nagrany.textContent = ''; this.recT.textContent = licznikTasmy(0); this.nagrywa(false); this.byly = ''; this.ciemno(1); this.pokazKamere(true); }
  // ciemno: zostawia czarny ekran, dopóki następna scena sama się nie rozjaśni.
  zamknij(ciemno = false) { this.root.classList.remove('filmuje'); if (ciemno) { this.el.className = 'film sam-mrok'; this.ciemno(1); } else { this.el.hidden = true; this.ciemno(0); } }
  pokaz(on) { this.el.classList.toggle('schowany', !on); }
  pokazKamere(on) { this.el.classList.toggle('bez', !on); }
  ciemno(k) { this.mrok.style.opacity = k.toFixed(3); }
  odliczaj(n) { const t = n ? String(n) : ''; if (this.licz.textContent === t) return; this.licz.textContent = t; this.licz.classList.remove('on'); void this.licz.offsetWidth; if (t) this.licz.classList.add('on'); }
  nagrywa(on) { this.el.classList.toggle('nagrywa', on); this.trybEl.textContent = on ? 'REC' : 'STBY'; this.tyt.classList.toggle('nie', on); }
  uwaga(t) { this.uwagaEl.textContent = t ?? ''; this.uwagaEl.hidden = !t; }
  // Co klatkę: q 0–1 ocena chwili, powod: co poprawić, zaraz: { nazwa, k } zapowiedź triku albo { nazwa, teraz }.
  stan({ q, powod, t, zoom, zaraz, daleko, k }) {
    const r = this.kadr(), S = this.tel.style; S.left = `${r.x * 100}%`; S.top = `${r.y * 100}%`; S.width = `${r.w * 100}%`; S.height = `${r.h * 100}%`; this.tel.style.setProperty('--q', kolor(q)); this.pasek.style.transform = `scaleX(${q.toFixed(3)})`; this.recT.textContent = licznikTasmy(t); this.zoomEl.style.setProperty('--z', ((Math.log(zoom / 0.8) / Math.log(2.6 / 0.8)) * 100).toFixed(1) + '%');
    const w = !powod ? '' : powod === 'kadr' && k ? (k.x > 0.25 ? 'Ucieka w prawo ▸' : k.x < -0.25 ? '◂ Ucieka w lewo' : k.y > 0.2 ? 'Kamera wyżej' : 'Kamera niżej') : daleko ? 'Goń go!' : POWOD[powod]; if (w !== this.bylP && (this.pT = (this.pT ?? 0) + 1) > (w ? 12 : 24)) { this.bylP = w; this.pT = 0; this.powod.textContent = w; this.powod.hidden = !w; } else if (w === this.bylP) this.pT = 0;
    this.co.hidden = !zaraz; if (zaraz) { this.co.firstChild.textContent = zaraz.teraz ? zaraz.nazwa : `Zaraz: ${zaraz.nazwa}`; this.co.classList.toggle('teraz', !!zaraz.teraz); this.co.lastChild.style.transform = `scaleX(${zaraz.teraz ? 1 : zaraz.k.toFixed(3)})`; }
  }
  trik(w) { const e = this.nagrany; e.textContent = w.gleba ? (w.q > TRIK_OK ? 'Gleba nagrana' : 'Gleba poza kadrem') : `${w.nazwa}: ${w.petarda ? 'petarda!' : w.ok ? 'mam to' : 'nie widać'}`; e.classList.toggle('petarda', !!w.petarda); e.classList.toggle('zle', !w.ok); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
  klawisze(l) { const k = JSON.stringify(l); if (k === this.byly) return; this.byly = k; this.klEl.replaceChildren(...l.flatMap(([a, b]) => [el('kbd', '', a), el('span', '', b)])); }

  // ---------- kino ----------
  kino(on, szeroko = false) { this.kinoEl.hidden = !on; this.kinoEl.classList.toggle('duze', szeroko); if (!on) { this.film.pause(); this.film.removeAttribute('src'); this.karta.replaceChildren(); this.planszaTekst(null); this.napisK.textContent = ''; } }
  planszaTekst(t, maly = '') { this.plansza.hidden = !t; if (t) this.plansza.replaceChildren(el('b', '', t), el('span', '', maly)); }
  // Puszcza jedno ujęcie: { klip, slad, triki, czas }. Bez nagrania przesuwa się sama oś z ocenami.
  async pusc(u) {
    this.u = u; this.tK = 0; this.planszaTekst(null); const c = this.pas.getContext('2d'), n = Math.max(1, u.slad.length), W = this.pas.width; c.clearRect(0, 0, W, 16); u.slad.forEach((q, i) => { c.fillStyle = kolor(q); c.fillRect((i / n) * W, 0, W / n + 1, 16); }); this.znaki.replaceChildren(...u.triki.map((q) => { const e = el('span', q.ok ? '' : 'zle', q.nazwa); e.style.left = `${(((q.od + q.do) / 2 / u.czas) * 100).toFixed(1)}%`; return e; }));
    const v = this.film; v.hidden = !u.klip; if (!u.klip) { this.planszaTekst('Podgląd bez obrazu', 'Ta przeglądarka nie zapisuje filmu z gry, ale oceny się liczą'); return; } v.src = u.klip.url; v.muted = false; v.currentTime = 0; const trwa = () => this.u === u && !this.kinoEl.hidden && !v.hidden && v.src === u.klip?.url;
    // Przewinięcie też przerywa play() błędem, a nagranie jest wtedy całe i potrzebne na premierze, więc bez obrazu zostaje tylko plik, którego nie da się odtworzyć.
    try { await v.play(); } catch { if (!trwa()) return; v.muted = true; await v.play().catch((e) => { if (trwa() && e.name === 'NotSupportedError') u.klip = null; }); } // bez kliknięcia przeglądarka może nie pozwolić na dźwięk
  }
  // Co klatkę w trakcie oglądania; true, gdy ujęcie się skończyło.
  graj(dt) { const u = this.u, v = this.film; this.tK += dt; const zywy = u.klip && !v.hidden && v.readyState > 1, t = zywy ? naGre(u.klip, v.currentTime) : this.tK; this.glowka.style.left = `${(Math.min(1, t / u.czas) * 100).toFixed(2)}%`; const q = u.triki.find((p) => t > p.od - 0.2 && t < p.do + 0.7); const tekst = q ? q.nazwa : ''; if (this.napisK.textContent !== tekst) this.napisK.textContent = tekst; return zywy ? v.ended || t > u.czas + 2 : this.tK > u.czas; }
  // Stół montażowy: każde ujęcie ma własny odtwarzacz, wczytany z góry, żeby cięcia były od razu. null sprząta.
  naStol(l) { for (const v of this.stol?.values() ?? []) { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); } this.stol = null; this.c = null; this.obraz.classList.toggle('montaz', !!l); this.obraz.classList.remove('powtorka'); if (!l) return; this.film.pause(); this.film.hidden = true; this.stol = new Map(); for (const u of l) if (u.klip) { const v = document.createElement('video'); v.playsInline = true; v.preload = 'auto'; v.src = u.klip.url; v.hidden = true; this.film.after(v); this.stol.set(u, v); } }
  // Jedno cięcie z montaz.js: { u, od, do, tempo, powtorka }.
  ciecie(c) {
    this.c = c; this.tK = 0; this.obraz.classList.toggle('powtorka', !!c.powtorka); this.planszaTekst(null); const v = this.stol?.get(c.u); for (const o of this.stol?.values() ?? []) if (o !== v) { o.pause(); o.hidden = true; } if (!v) { this.planszaTekst('Podgląd bez obrazu', c.u.nazwa); return; }
    v.hidden = false; v.currentTime = naFilm(c.u.klip, c.od); v.playbackRate = c.tempo; v.muted = c.tempo < 1; v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
  }
  // Co klatkę; true, gdy cięcie się skończyło. Zegar pilnuje, żeby film szedł dalej także wtedy, gdy odtwarzacz stanie.
  grajCiecie(dt) { const c = this.c, v = this.stol?.get(c.u); this.tK += dt; const plan = c.od + this.tK * c.tempo, t = v && !v.seeking && v.readyState > 1 ? naGre(c.u.klip, v.currentTime) : plan, q = c.u.triki.find((p) => t > p.od - 0.2 && t < p.do + 0.7), tekst = c.powtorka ? `${c.powtorka}, jeszcze raz` : q ? q.nazwa : ''; if (this.napisK.textContent !== tekst) this.napisK.textContent = tekst; return (t >= c.do && !v?.seeking && this.tK > 0.2) || !!v?.ended || plan > c.do + 1.5 * c.tempo; }
  // Karta wyniku jednego ujęcia.
  wynik(w, nazwa) { this.karta.replaceChildren(el('h3', '', nazwa), this.kolko(w.ocena), el('p', '', w.triki.length ? `Triki na filmie: ${w.nagrane} z ${w.triki.length}` : ''), ...(w.petardy ? [el('p', 'petardy', `Petardy: ${w.petardy}`)] : []), ...(w.wada && w.ocena < 88 ? [el('p', 'wada', { daleko: 'Najsłabszy punkt: za daleko od skatera', blisko: 'Najsłabszy punkt: za blisko skatera', kadr: 'Najsłabszy punkt: skater ucieka ze środka kadru', trzesie: 'Najsłabszy punkt: obraz się trzęsie', zaslona: 'Najsłabszy punkt: coś zasłania skatera' }[w.wada])] : [])); }
  kolko(n) { const d = el('div', 'ocena', String(n)); d.style.setProperty('--n', `${n}%`); d.style.setProperty('--q', kolor(n / 100)); return d; }
  // Strona filmu: tytuł, licznik wyświetleń, komentarze [[kto, tekst], …].
  strona(tytul) { this.licznik = el('strong', '', '0'); this.koment = el('div', 'komentarze'); const p = el('p', 'wysw'); p.append(this.licznik, ' wyświetleń'); this.kasaEl = el('p', 'kasa'); this.karta.replaceChildren(el('h3', '', tytul), p, this.koment, this.kasaEl); }
  ile(n) { this.licznik.textContent = Math.round(n).toLocaleString('pl-PL'); }
  komentarz(kto, t) { const e = el('div'); e.append(el('b', '', kto), el('span', '', t)); this.koment.append(e); }
  kasa(t) { this.kasaEl.textContent = t; }
}
