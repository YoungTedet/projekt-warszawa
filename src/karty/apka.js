import './karta.css';
import './apka.css';
import { KARTY, KLASY, TALIE } from './dane.js';
import { karta, mala, tyl, ikona, pora, GLIF, ZNAK_R, RZ, IDY } from './rysuj.js';
import { Kolekcja, PACZKI, ZASADY, NAZWY, ocena, powiazane, koszt } from './kolekcja.js';
import { Sciana } from './sciana.js';
import { portfel as wspolny, zl } from '../gracz/portfel.js';
import { B, nameOf } from '../player/gamepad.js';
// Aplikacja „Twoja Talia”: cały ekran zajmuje wygięta ściana kart (sciana.js), a wszystko inne dzieje się przed nią. Otwiera ją widżet w telefonie (src/ui/telefon.js); dopóki `on`, main.js nie liczy ani nie rysuje miasta, a pad i klawisze należą do niej.
// Ekrany (`widok`): start (pierwsza talia), karty (kolekcja), filtr, karta (wyciągnięta ze ściany), talie, przeglad (karty wybranej talii), sklad i menu (składanie), paczki, otwarcie.
// Każdy ekran to wpis w EKRANY: wejdz(), rysuj(), ruch(x, y) i przyciski A, B, X, Y, LB, RB. Wskazówki na dole są zarazem przyciskami dla myszy.
const WIELE = { B: 'Budynki', M: 'Miejsca', T: 'Typy', R: 'W ruchu', S: 'Szama', Z: 'Stwory' }, RZ_MN = ['Zwykłe', 'Rzadkie', 'Epickie', 'Legendarne'], UKLAD = ['Album', 'Koszt', 'Siła', 'Rzadkość'], ZAKLADKI = [['karty', 'Karty'], ['talie', 'Talie'], ['paczki', 'Paczki']], NA_SCIANIE = new Set(['karty', 'przeglad', 'sklad']);
const odmien = (n, a, b, c) => `${n} ${n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c}`, ile = (n) => odmien(n, 'karta', 'karty', 'kart'), esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), czekaj = (ms) => new Promise((r) => setTimeout(r, ms));
const KLUCZE = { KeyX: 'X', KeyF: 'Y', KeyQ: 'LB', KeyE: 'RB', Enter: 'A', NumpadEnter: 'A', Space: 'A', Escape: 'B', Backspace: 'B' }, KLAW = { A: 'Enter', B: 'Esc', X: 'X', Y: 'F', LB: 'Q', RB: 'E' }, KIER = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
const IK = {
  plus: ikona('M10.500 4h3v6.500H20v3h-6.500V20h-3v-6.500H4v-3h6.500z'), minus: ikona('M4 10.500h16v3H4z'), gwiazda: ikona('M12 2l3 6.600 7.200.800-5.400 4.800 1.500 7.100L12 17.700l-6.300 3.600 1.500-7.100L1.800 9.400 9 8.600z'), ptak: ikona('M4 12.500l2.200-2.200 3.900 3.900 7.700-7.700L20 8.700 10.100 18.600z'),
  klodka: ikona('M7 10V7.500a5 5 0 0 1 10 0V10h1.500v11h-13V10zm2.500 0h5V7.500a2.500 2.500 0 0 0-5 0z'), wroc: ikona('M15 4l2 2-6 6 6 6-2 2-8-8z'), obrot: ikona('M12 5V1.500L17.500 6 12 10.500V7a5 5 0 1 0 5 5h2a7 7 0 1 1-7-7z'),
};
const najlepsze = (k, n = 3) => [...k].sort((a, b) => KARTY[b].r - KARTY[a].r || KARTY[b].c - KARTY[a].c).slice(0, n), wachlarz = (l) => `<div class="wt-wachlarz">${l.map((id) => `<div>${mala(id)}</div>`).join('')}</div>`;
const paka = (r) => { const P = PACZKI[r], g = P.klasy ? [...P.klasy].map((k) => ikona(GLIF[k])).join('') : r === 'zlota' ? IK.gwiazda : ikona(GLIF.B), f = `<div class="al-folia"><b class="al-logo">Warszawomony</b><i class="al-kolo${P.klasy ? ' al-dwa' : ''}"><u>${g}</u></i><strong>${P.n}</strong><small>${odmien(P.ile, 'nowa karta', 'nowe karty', 'nowych kart')}</small></div>`; return `<div class="al-torba"><div class="al-pol al-g">${f}</div><div class="al-pol al-d">${f}</div></div>`; };
const skladKlas = (k) => { const o = ocena(k).klasy; return `<i class="al-klasy">${Object.keys(WIELE).filter((t) => o[t]).map((t) => `<u class="w-k${t}" style="flex:${o[t]}"></u>`).join('')}</i>`; };

export class Talia {
  constructor(telefon, { root = null, dzwiek = () => {}, magazyn = globalThis.localStorage, portfel = wspolny, cisza = () => {} } = {}) {
    Object.assign(this, { T: telefon, root, dzwiek, portfel, cisza, K: new Kolekcja(magazyn), on: false, widok: null, filtr: { klasa: '', rz: -1, stan: 0, uklad: 0 }, id: null, tal: null, nrT: 0, nrP: 0, nrS: 0, wiersz: 0, nr: 0, klasaS: '', tylko: false, pisze: false, pewne: false, zajete: false, przez: 'pad', rodzaj: 'xbox', powt: 0, p: null, mysz: null, guz: [] });
  }
  get ruszaj() { return this.T.ruszaj; }
  // ---------- widżet w telefonie ----------
  widget() {
    const K = this.K, n = K.mam.size, N = IDY.length, l = K.pusta ? ['zul', 'palac', 'oskar'] : najlepsze(K.talia(K.glowna)?.k.length ? K.talia(K.glowna).k : [...K.mam]), p = K.ilePaczek();
    return `<span class="wt-wt"><strong>Twoja Talia</strong><small>${K.pusta ? 'Wybierz pierwszą talię' : `${n} z ${N} kart`}</small><em style="--p:${(n / N).toFixed(3)}"></em></span>${wachlarz(l)}${p && !K.pusta ? `<b class="wt-licznik">${p}</b>` : ''}`;
  }
  // ---------- otwieranie ----------
  zbuduj() {
    const el = (this.el = document.createElement('div')); el.className = 'album'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Twoja Talia');
    el.innerHTML = `<div class="al-okno"></div><div class="al-winieta"></div><div class="al-mrok"></div><div class="al-scena"></div><section class="al-dol"></section><section class="al-bok"></section>
      <header><button class="al-szklo al-okr" data-k="B" aria-label="Wróć">${IK.wroc}</button><div class="al-tytul"><b></b><span></span><i><em></em></i></div><nav class="al-szklo al-zakl"><kbd></kbd><div><em></em>${ZAKLADKI.map(([k, n]) => `<button data-z="${k}">${n}</button>`).join('')}</div><kbd></kbd></nav><p class="al-szklo al-kasa"></p></header><footer class="al-podp"></footer>`;
    (this.root ?? document.body).append(el); const $ = (s) => el.querySelector(s); Object.assign(this, { okno: $('.al-okno'), scena: $('.al-scena'), dol: $('.al-dol'), bok: $('.al-bok'), podp: $('.al-podp'), tytul: $('.al-tytul'), zakl: $('.al-zakl'), kasa: $('.al-kasa') });
    this.S = new Sciana(this.okno, IDY, { ruszaj: this.ruszaj, html: (id) => this.kafelek(id), klasa: (id) => this.klasaKafelka(id), jasnosc: (id, d, w) => this.jasnosc(id, d, w) });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b || this.zajete) return; b.blur(); this.urzadzenie('mysz'); if (b.dataset.z) return this.zakladka(b.dataset.z); if (b.dataset.k) return this.przycisk(b.dataset.k); const j = this.guz.indexOf(b); if (j >= 0) this.nr = j; this.akcje?.[b.dataset.g]?.(b); this.rysuj();
    });
    let start = null, droga = 0, ost = null; const O = this.okno;
    O.addEventListener('pointerdown', (e) => { if (this.zajete) return; this.urzadzenie('mysz'); start = e.target.closest('.al-k')?.dataset.id ?? ''; droga = 0; ost = [e.clientX, e.clientY]; O.setPointerCapture?.(e.pointerId); });
    O.addEventListener('pointermove', (e) => { if (start === null) return; const dx = e.clientX - ost[0], dy = e.clientY - ost[1]; droga += Math.hypot(dx, dy); ost = [e.clientX, e.clientY]; if (droga > 6 && NA_SCIANIE.has(this.widok)) { O.classList.add('ciagnie'); this.naKarte(this.S.ciagnij(dx * 1.15, dy * 1.15), false); } });
    const puszcza = (e) => { if (start === null) return; const id = start; start = null; O.classList.remove('ciagnie'); if (droga > 6) this.S.pusc(); else if (e.type === 'pointerup') this.klik(id); }; O.addEventListener('pointerup', puszcza); O.addEventListener('pointercancel', puszcza);
    el.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; this.mysz = [e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5]; this.S.patrz = [this.mysz[0] * 1.2, this.mysz[1] * 1.2]; });
    el.addEventListener('wheel', (e) => { e.preventDefault(); if (this.zajete || !NA_SCIANIE.has(this.widok)) return; this.urzadzenie('mysz'); if (e.ctrlKey) return this.S.zoom(Math.exp(-e.deltaY * 0.01)); const k = e.deltaMode ? 30 : 1; this.naKarte(this.S.ciagnij(-e.deltaX * k, -e.deltaY * k), false); clearTimeout(this.kolkoT); this.kolkoT = setTimeout(() => this.S.pusc(), 160); }, { passive: false });
    let gest = 1; el.addEventListener('gesturestart', (e) => { e.preventDefault(); gest = 1; }); el.addEventListener('gesturechange', (e) => { e.preventDefault(); this.S.zoom(e.scale / gest); gest = e.scale; }); // szczypanie gładzika w Safari
    addEventListener('resize', () => { if (this.on) { this.S.rozmiar(); this.kadruj(); } });
  }
  // Wołane chwilę po wyjęciu telefonu: ściana i obrazki są gotowe, zanim ktoś ją otworzy.
  async przygotuj() { if (this.el) return; this.zbuduj(); this.el.hidden = true; for (const i of this.okno.querySelectorAll('img')) { if (this.on) return; await i.decode().catch(() => {}); } }
  // `skad`: prostokąt widżetu w telefonie, z którego wyrasta cały ekran.
  otworz(skad = null) {
    if (this.on) return; if (!this.el) this.zbuduj(); this.on = true; this.zajete = false; this.zamyka?.cancel(); this.root?.classList.add('w-albumie'); this.podpisMapy(false); this.el.hidden = false; this.cisza(true); this.przez = this.T.przez ?? 'pad'; this.rodzaj = this.T.rodzaj ?? 'xbox'; this.el.classList.toggle('z-filmem', this.T.el?.dataset.stan === 'nizej');
    this.S.ruszaj = this.ruszaj; this.S.rozmiar(); this.widok = null; this.przejdz(this.K.pusta ? 'start' : 'karty'); Object.assign(this.S.poz, { ...this.S.cel, s: this.S.cel.s * 1.9 }); this.S.klatka(0.001); this.S.fala(null, { wejscie: true }); this.dzwiek('karta');
    if (skad && this.ruszaj) this.el.animate([{ clipPath: `inset(${skad.top}px ${innerWidth - skad.right}px ${innerHeight - skad.bottom}px ${skad.left}px round 26px)`, opacity: 0.4 }, { opacity: 1, offset: 0.25 }, { clipPath: 'inset(0px 0px 0px 0px round 0px)', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.3, .9, .25, 1)' });
  }
  podpisMapy(on) { const o = document.getElementById('osm'); if (o) o.style.visibility = on ? '' : 'hidden'; } // mapy tu nie widać, więc jej podpis znika razem z nią
  zamknij(telefon = true) {
    if (!this.on) return; this.on = this.pisze = this.zajete = false; this.root?.classList.remove('w-albumie'); this.podpisMapy(true); this.cisza(false); const koniec = () => { if (!this.on) { this.el.hidden = true; this.scena.innerHTML = this.bok.innerHTML = ''; } }; this.dzwiek('odloz');
    if (this.ruszaj) { this.zamyka = this.el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.06)' }], { duration: 260, easing: 'ease-in', fill: 'forwards' }); this.zamyka.onfinish = () => { koniec(); this.zamyka.cancel(); }; } else koniec(); if (telefon) { this.T.ekran = 'pulpit'; this.T.otworz(); }
  }
  // ---------- kafelki ----------
  // Karty, które na ścianie są kolorowe: posiadane, a przy wyborze pierwszej talii te z oglądanej talii.
  jest(id) { return this.widok === 'start' ? this.wzor.k.includes(id) : this.K.mam.has(id); }
  kafelek(id) { return `${mala(id, { koszt: true })}<em class="al-nowa">Nowa</em><em class="al-ptak">${IK.ptak}</em>`; }
  klasaKafelka(id) { const mam = this.jest(id), t = this.widok === 'sklad' || this.pod === 'sklad' ? this.talia : null; return `${mam ? 'al-mam' : 'al-brak'}${this.K.nowe.has(id) && mam ? ' al-jest-nowa' : ''}${t?.k.includes(id) ? ' al-w' : ''}`; }
  jasnosc(id, d, wB) {
    const v = this.widok, mam = this.jest(id); if (!wB) return mam ? 0.16 : 0.42; if (v === 'talie' || v === 'start') return 1; if (d === 0) return 1; const bl = Number.isFinite(d) ? Math.exp(-(d - 1) / 1.5) : 0;
    if (v === 'sklad' || this.pod === 'sklad') return this.talia?.k.includes(id) ? 0.92 : 0.36 + 0.14 * bl; return mam ? 0.5 + 0.28 * bl : 0.86;
  }
  uloz(l) { const u = this.filtr.uklad; return u ? [...l].sort((a, b) => (u === 1 ? KARTY[a].c - KARTY[b].c || KARTY[a].s - KARTY[b].s : u === 2 ? KARTY[b].s - KARTY[a].s : KARTY[b].r - KARTY[a].r || KARTY[b].c - KARTY[a].c)) : l; }
  lista() { const F = this.filtr; return this.uloz(IDY.filter((id) => (!F.klasa || KARTY[id].t === F.klasa) && (F.rz < 0 || KARTY[id].r === F.rz) && (!F.stan || this.K.mam.has(id) === (F.stan === 1)))); }
  get talia() { return this.K.talia(this.tal); }
  get wzor() { return Object.values(TALIE)[this.nrS]; }
  // Układa ścianę na nowo i zostawia wybór na tej samej karcie, jeśli dalej tam jest.
  scianaNa(l, opcje = {}) { const S = this.S, id = S.wybrany, taki = l.length === S.blok.length && l.every((x, i) => x === S.blok[i]); if (!taki || opcje.rzedow) S.uklad(l, opcje); if (opcje.bezWyboru) { S.wybierz(null); S.naSrodek(); } else if (l.length) S.wybierz(l.includes(this.id) ? this.id : l.includes(id) ? id : S.najblizsza(0, 0)); else { S.wybierz(null); S.naSrodek(); } S.odswiez(); this.id = S.wybrany ?? this.id; }
  // Cały blok w wolnej części ekranu: `gora` i `dol` to miejsce zajęte przez napisy.
  kadruj() {
    const S = this.S, E = EKRANY[this.widok]?.kadr, H = innerHeight; if (!E) { S.cofnij(0, 0, this.widok === 'sklad' ? -H * 0.1 : NA_SCIANIE.has(this.widok) ? -H * 0.03 : 0); return; } const [gora, dol] = E, [a, b, c, d] = S.ramka, s = Math.min((innerWidth * 0.9) / ((c - a + 1) * S.px * 0.86), (H * (1 - gora - dol)) / ((d - b + 1) * S.py * 0.84)); S.cel.s = Math.min(1.25, Math.max(0.55, s)); S.cofnij(0, 0, (H * (gora - dol)) / 2); S.naSrodek();
  }
  // ---------- przejścia ----------
  przejdz(widok, { zostaw = false } = {}) {
    const byl = this.widok; if (byl === 'karta' && widok !== 'karta') this.odlozKarte(); this.widok = widok; this.el.dataset.widok = widok; this.nr = 0; this.pewne = false; if (!zostaw && byl !== 'karta') this.scena.innerHTML = ''; this.bok.className = 'al-bok'; this.bok.innerHTML = ''; this.guz = []; this.akcje = {};
    EKRANY[widok].wejdz?.call(this, byl); if (!this.pod || widok !== 'karta') this.kadruj(); this.rysuj(true);
  }
  zakladka(k) { if (this.widok === k || !ZAKLADKI.some(([z]) => z === this.widok)) return; this.dzwiek('klik'); this.przejdz(k); }
  obok(d) { const i = ZAKLADKI.findIndex(([k]) => k === this.widok); if (i >= 0) this.zakladka(ZAKLADKI[(i + d + ZAKLADKI.length) % ZAKLADKI.length][0]); }
  // Zmiana karty pośrodku ściany.
  naKarte(id, kamera = true) { if (!id || !this.S.wybierz(id, { kamera })) return; this.id = id; this.dzwiek('krok'); if (kamera) return this.rysuj(); clearTimeout(this.opisP); const t = performance.now(); if (t - (this.opisT ?? 0) > 180) { this.opisT = t; this.rysuj(); } else this.opisP = setTimeout(() => this.rysuj(), 180); } // przy szybkiej jeździe opis zmienia się najwyżej kilka razy na sekundę
  klik(id) { if (!id) return; if (!NA_SCIANIE.has(this.widok)) { if ((this.widok === 'talie' || this.widok === 'start') && this.S.blok.includes(id)) { this.id = id; this.obejrzyj(id); } else if (this.widok === 'karta' || this.widok === 'filtr') this.przycisk('B'); return; } if (!this.S.blok.includes(id)) return; this.S.wybierz(id); this.id = id; if (this.widok === 'sklad') this.przeloz(id); else this.obejrzyj(id); this.rysuj(); }
  // ---------- jedna karta na wierzchu ----------
  obejrzyj(id) { if (!id) return; if (this.widok !== 'karta') this.pod = this.widok; this.dzwiek('karta'); const r = this.S.kafel(id).getBoundingClientRect(); this.id = id; this.przejdz('karta'); this.wstawKarte(r); }
  duza(id) { return `<div class="al-duza w-r${KARTY[id].r}${this.K.mam.has(id) || this.pod === 'start' ? '' : ' al-szara'}"><div class="al-obrot">${karta(id)}<div class="al-spod">${tyl()}</div></div></div>`; }
  wstawKarte(skad = null, bok = 0) {
    const id = this.id; this.K.obejrzana(id); this.scena.innerHTML = this.duza(id); const k = this.scena.firstElementChild; this.S.ukryte.clear(); this.S.ukryj(id); this.poz = [0.5, 0.4]; if (!this.ruszaj) return;
    if (skad) { const q = k.getBoundingClientRect(); k.animate([{ transform: `translate(${skad.left + skad.width / 2 - q.left - q.width / 2}px, ${skad.top + skad.height / 2 - q.top - q.height / 2}px) scale(${skad.width / q.width})` }, { transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.2, 1.1, .3, 1)' }); } else if (bok) k.animate([{ transform: `perspective(1400px) translateX(${bok * 160}px) rotateY(${bok * 50}deg) scale(.86)`, opacity: 0 }, { transform: 'perspective(1400px) translateX(0) rotateY(0deg) scale(1)', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2, .9, .3, 1)' });
  }
  // Karta wraca na swoje miejsce w ścianie.
  odlozKarte() { const id = this.id, k = this.scena.firstElementChild, wroc = () => { this.S.ukryte.delete(id); this.S.swiec(); }; if (!k || !this.ruszaj) { this.scena.innerHTML = ''; return wroc(); } const q = k.getBoundingClientRect(), z = this.S.kafel(id).getBoundingClientRect(); this.scena.innerHTML = ''; this.okno.after(k); k.classList.add('al-wraca'); k.animate([{ transform: 'none' }, { transform: `translate(${z.left + z.width / 2 - q.left - q.width / 2}px, ${z.top + z.height / 2 - q.top - q.height / 2}px) scale(${z.width / q.width})` }], { duration: 300, easing: 'cubic-bezier(.4, 0, .3, 1)' }); setTimeout(() => { k.remove(); wroc(); }, 285); }
  innaKarta(d) { const l = this.S.blok, i = l.indexOf(this.id), id = l[(i + d + l.length) % l.length]; if (!id || id === this.id) return; this.pokaz(id, d); }
  pokaz(id, d = 1) { this.dzwiek('karta'); this.id = id; this.S.wybierz(id); this.wstawKarte(null, d); this.nr = 0; this.rysuj(true); }
  odwroc() { const o = this.scena.querySelector('.al-obrot'); if (o) { this.dzwiek('karta'); o.classList.toggle('al-tylem'); } }
  // ---------- składanie ----------
  sklad(t) { if (!t) return this.dymek('Masz już dwadzieścia talii'); this.tal = t.id; this.klasaS = ''; this.tylko = false; this.dzwiek('klik'); this.przejdz('sklad'); }
  przeloz(id) {
    const t = this.talia; if (!t || !id) return; const byla = ocena(t.k), w = this.K.przelacz(t, id) === 'dodana', o = ocena(t.k); if (w) this.lec(id); this.dzwiek(w ? 'wez' : 'odloz'); this.S.swiec(); this.rysuj();
    if (o.dobra && !byla.dobra) { this.dzwiek('gotowa'); this.konfetti(26, this.dol.querySelector('.al-taca')); this.dymek('Talia gotowa do gry'); } else if (o.zaDrogo && !byla.zaDrogo) this.dymek(`Za drogo o ${o.zaDrogo}. Wyjmij coś albo wymień na tańsze.`);
  }
  // Kopia karty leci na tacę z talią.
  lec(id) { const cel = this.dol.querySelector('.al-taca'), a = this.S.kafel(id)?.getBoundingClientRect(); if (!cel || !a || !this.ruszaj) return; const c = cel.getBoundingClientRect(), d = document.createElement('div'), dx = c.left + 60 - a.left - a.width / 2, dy = c.top + c.height / 2 - a.top - a.height / 2; d.className = 'al-lot'; d.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px`; d.innerHTML = mala(id, { koszt: true }); this.el.append(d); d.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * 0.4}px, ${dy * 0.35 - 40}px) scale(.8) rotate(-9deg)`, opacity: 1, offset: 0.45 }, { transform: `translate(${dx}px, ${dy}px) scale(.2) rotate(-24deg)`, opacity: 0.3 }], { duration: 480, easing: 'cubic-bezier(.4, 0, .5, 1)' }); setTimeout(() => d.remove(), 470); }
  wlozKarte() { const t = (this.pod === 'sklad' && this.talia) || this.K.talia(this.K.glowna); if (!t) return; this.dzwiek(this.K.przelacz(t, this.id) === 'dodana' ? 'wez' : 'odloz'); this.S.swiec(); }
  zapiszNazwe() { if (this.talia) this.K.nazwij(this.talia, this.tekst); this.pisze = false; this.dzwiek('klik'); this.rysuj(); }
  // ---------- paczki ----------
  zaplac(n, za) { if (this.portfel.wydaj(n, za)) { this.dzwiek('gotowa'); return true; } this.dzwiek('odloz'); this.dymek(`Brakuje Ci ${zl(n - this.portfel.stan)}. Zarobisz na partiach pod Pałacem, misjach i wyzwaniach na desce.`); return false; }
  paczka() {
    const r = Object.keys(PACZKI)[this.nrP], P = PACZKI[r], K = this.K; if (!K.maSens(r)) return this.dymek(K.pula(r).length ? 'Masz już wszystkie epickie i legendarne z paczek' : 'Masz już wszystkie karty z tej paczki'); if (K.ilePaczek(r)) return this.otworzPaczke(r);
    if (!this.zaplac(P.cena, `Paczka: ${P.n}`)) return; K.dodajPaczki(1, r); const e = this.scena.children[this.nrP]; if (e && this.ruszaj) e.firstElementChild.animate([{ transform: 'none' }, { transform: 'translateY(-34px) scale(1.06) rotate(-3deg)' }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.3, 1.5, .5, 1)' }); this.rysuj();
  }
  async otworzPaczke(r) {
    const l = this.K.otworz(r); if (!l.length) return; this.zajete = true; this.p = { rodzaj: r, karty: l, odkryte: new Set() }; for (const id of l) this.S.ukryte.add(id); this.S.odswiez(); this.el.dataset.widok = 'otwarcie'; this.widok = 'otwarcie'; this.dol.innerHTML = this.podp.innerHTML = this.bok.innerHTML = ''; const e = this.scena.children[this.nrP], s = e.querySelector('.al-torba'), kon = (a, ms) => Promise.race([a.finished.catch(() => {}), czekaj(ms + 250)]);
    for (const x of [...this.scena.children]) if (x !== e) x.classList.add('al-znika'); this.dzwiek('szelest');
    if (this.ruszaj) { await kon(s.animate([0, -4, 5, -6, 7, -5, 0].map((a, i) => ({ transform: `rotate(${a}deg) scale(${1 + i * 0.02})` })), { duration: 620, easing: 'ease-in-out', fill: 'forwards' }), 620); this.dzwiek('rozdarcie'); e.classList.add('al-blysk'); this.S.fala(); s.querySelector('.al-g').animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(70px, -320px) rotate(28deg)', opacity: 0 }], { duration: 560, easing: 'cubic-bezier(.2, .7, .3, 1)', fill: 'forwards' }); await kon(s.querySelector('.al-d').animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(20px) scale(1.04)', opacity: 1, offset: 0.35 }, { transform: 'translateY(420px) scale(.9)', opacity: 0 }], { duration: 620, easing: 'ease-in', fill: 'forwards' }), 620); }
    if (!this.on) return; this.scena.innerHTML = `<div class="al-reka" style="--n:${l.length}">${l.map((id, i) => `<button class="al-los w-r${KARTY[id].r}" data-g="o${i}" aria-label="Zakryta karta"><div class="al-flip"><div class="al-awers">${karta(id)}</div><div class="al-spod">${tyl()}</div></div><small>${RZ[KARTY[id].r]}</small></button>`).join('')}</div>`;
    for (const i of this.scena.querySelectorAll('img')) i.decode().catch(() => {}); // obrazki gotowe przed odkryciem
    this.guz = [...this.scena.querySelectorAll('.al-los')]; this.akcje = Object.fromEntries(l.map((id, i) => [`o${i}`, () => this.odkryj(i)])); if (this.ruszaj) this.guz.forEach((b, i) => b.animate([{ transform: `translate(${(l.length / 2 - i - 0.5) * 60}%, 60px) scale(.3) rotate(${(i - l.length / 2) * 14}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 620, delay: i * 70, easing: 'cubic-bezier(.2, 1.25, .35, 1)', fill: 'backwards' }));
    this.nr = 0; this.zajete = false; this.rysuj(true);
  }
  odkryj(i) { const p = this.p, id = p.karty[i]; if (p.odkryte.has(i)) return false; p.odkryte.add(i); const r = KARTY[id].r, b = this.guz[i]; b.classList.add('on'); b.setAttribute('aria-label', KARTY[id].n); this.dzwiek(['karta', 'rzadka', 'epicka', 'legendarna'][r]); if (r > 1) { this.konfetti(r > 2 ? 60 : 24, b); this.S.fala(); this.T.controls?.pad?.rumble?.(r > 2 ? 0.7 : 0.3, 0.4, r > 2 ? 380 : 180); } return true; }
  async odkryjReszte() { const p = this.p; for (let i = 0; i < p.karty.length; i++) if (this.p === p && this.on && this.odkryj(i)) { this.nr = i; this.rysuj(); await czekaj(this.ruszaj ? 240 : 0); } }
  // Nowe karty lecą na swoje miejsca w ścianie i tam się zapalają.
  async naSciane() {
    const p = this.p, S = this.S; if (!p || this.zajete) return; this.zajete = true; const kto = [...this.guz]; this.filtr = { klasa: '', rz: -1, stan: 0, uklad: 0 }; this.id = p.karty.at(-1); this.widok = 'karty'; this.el.dataset.widok = 'lot'; this.podp.innerHTML = ''; S.uklad(this.lista()); S.wybierz(null); S.naSrodek(); S.cofnij(0, 0, 0); S.cel.s = Math.min(0.92, (innerWidth * 0.92) / ((S.ramka[2] - S.ramka[0] + 1) * S.px * 0.86)); S.odswiez(); this.dzwiek('szelest'); await czekaj(this.ruszaj ? 900 : 0);
    for (let i = 0; i < kto.length && this.on; i++) {
      const b = kto[i], id = p.karty[i]; if (this.ruszaj) { const q = b.querySelector('.al-flip').getBoundingClientRect(), z = S.kafel(id).getBoundingClientRect(); b.classList.add('al-leci'); const dx = z.left + z.width / 2 - q.left - q.width / 2, dy = z.top + z.height / 2 - q.top - q.height / 2, k = z.width / q.width; b.animate([{ transform: 'none' }, { transform: `translate(${dx * 0.35}px, ${dy * 0.35 - 90}px) scale(${1 - (1 - k) * 0.25}) rotate(${dx > 0 ? 7 : -7}deg)`, offset: 0.4, easing: 'cubic-bezier(.5, 0, .7, .6)' }, { transform: `translate(${dx}px, ${dy}px) scale(${k})` }], { duration: 560, easing: 'cubic-bezier(.3, 0, .4, 1)', fill: 'forwards' }); this.dzwiek('karta'); await czekaj(545); } b.style.visibility = 'hidden'; S.ukryte.delete(id); S.swiec(); S.fala(id); this.dzwiek('wez');
    }
    S.ukryte.clear(); await czekaj(this.ruszaj ? 380 : 0); this.zajete = false; this.p = null; if (!this.on) return; this.id = p.karty.at(-1); S.cel.s = 1; this.przejdz('karty'); this.dymek(`${odmien(p.karty.length, 'nowa karta', 'nowe karty', 'nowych kart')} na ścianie. Masz ${this.K.mam.size} z ${IDY.length}.`);
  }
  // ---------- rysowanie ----------
  rysuj(nowy = false) {
    if (!this.on || !this.el || this.zajete) return; const E = EKRANY[this.widok], K = this.K, n = K.mam.size; E.rysuj?.call(this, nowy);
    const zakl = ZAKLADKI.findIndex(([k]) => k === this.widok), t = E.tytul?.call(this) ?? ['Twoja Talia', `${n} z ${IDY.length} kart`, n / IDY.length]; this.tytul.children[0].textContent = t[0]; this.tytul.children[1].textContent = t[1] ?? ''; this.tytul.children[2].hidden = t[2] === undefined; if (t[2] !== undefined) this.tytul.style.setProperty('--p', t[2].toFixed(4));
    this.zakl.classList.toggle('on', zakl >= 0); if (zakl >= 0) this.zakl.style.setProperty('--k', zakl); this.zakl.querySelectorAll('button').forEach((b, i) => { b.classList.toggle('on', i === zakl); const l = b.dataset.z === 'paczki' ? K.ilePaczek() : 0; b.dataset.ile = l || ''; }); this.zakl.firstElementChild.textContent = this.nazwa('LB'); this.zakl.lastElementChild.textContent = this.nazwa('RB'); this.kasa.textContent = zl(this.portfel.stan);
    this.guz.forEach((b, i) => b.classList.toggle('wsk', i === this.nr && this.przez !== 'mysz')); const P = (E.podp?.call(this) ?? []).filter(Boolean).map(([k, s]) => `<button class="al-szklo" data-k="${k}"${/^(L|R)T$/.test(k) ? ' disabled' : ''}>${this.przez === 'mysz' ? '' : `<kbd>${this.nazwa(k)}</kbd>`}${s}</button>`).join(''); if (this.byloP !== P) this.podp.innerHTML = this.byloP = P; this.el.dataset.przez = this.przez;
  }
  nazwa(k) { return k === 'góra' ? '↑' : this.przez === 'pad' ? nameOf(this.rodzaj, B[k]) : KLAW[k] ?? k; }
  urzadzenie(p) { if (this.przez !== p) { this.przez = p; this.byloP = null; this.rysuj(); } }
  wpisz(el, html) { if (el.dataset.bylo !== html) { el.innerHTML = html; el.dataset.bylo = html; return true; } return false; }
  // Pasek z opisem karty pośrodku.
  kapsula(id) {
    const k = KARTY[id], mam = this.K.mam.has(id); return `<div class="al-szklo al-kaps w-k${k.t} w-r${k.r}"><i>${ikona(GLIF[k.t])}</i><div><b>${k.n}</b><small>${RZ[k.r]}, ${KLASY[k.t]}${mam ? '' : `. ${k.zMisji ? `Nagroda za misję „${k.zMisji}”` : 'Jeszcze jej nie masz, szukaj w paczkach'}`}</small><p>${k.o}</p></div><dl><div><dt>siła</dt><dd>${k.s}</dd></div><div><dt>koszt</dt><dd>${k.c}</dd></div></dl></div>`;
  }
  punkty(t) { const o = ocena(t.k); return `${o.koszt} z ${ZASADY.budzet} punktów${o.zaDrogo ? `, za drogo o ${o.zaDrogo}` : ''}`; }
  // Karuzela na dole: talie albo wzory. Wybrana jest pośrodku i trochę większa.
  karuzela(html, i) { this.wpisz(this.dol, `<div class="al-karuzela">${html}</div>`); const k = this.dol.firstElementChild; this.guz = [...k.children]; this.nr = i; const b = this.guz[i]; if (b) { this.guz.forEach((x, j) => x.classList.toggle('tu', j === i)); k.style.transform = `translateX(${(innerWidth / 2 - b.offsetLeft - b.offsetWidth / 2).toFixed(0)}px)`; } }
  konfetti(n, przy = null) {
    if (!this.ruszaj) return; const q = przy?.getBoundingClientRect(), d = document.createElement('div'); d.className = 'al-konfetti'; d.style.cssText = `left:${q ? q.left + q.width / 2 : innerWidth / 2}px;top:${q ? q.top + q.height / 2 : innerHeight * 0.42}px`; this.el.append(d);
    for (let i = 0; i < n; i++) { const k = document.createElement('i'), a = Math.random() * Math.PI * 2, r = 120 + Math.random() * 260; k.style.background = ['#ffd21f', '#e5232d', '#fff', '#57b089', '#8e86de', '#3fb0c4'][i % 6]; d.append(k); k.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r - 80}px) rotate(${Math.random() * 500}deg)`, opacity: 1, offset: 0.45, easing: 'ease-in' }, { transform: `translate(${Math.cos(a) * r * 1.25}px, ${Math.sin(a) * r + 260}px) rotate(${Math.random() * 900}deg)`, opacity: 0 }], { duration: 1100 + Math.random() * 700, easing: 'cubic-bezier(.1, .7, .4, 1)', fill: 'forwards' }); } setTimeout(() => d.remove(), 1900);
  }
  dymek(s) { this.el?.querySelector('.al-dymek')?.remove(); const d = document.createElement('p'); d.className = 'al-szklo al-dymek'; d.textContent = s; this.el.append(d); clearTimeout(this.dymT); this.dymT = setTimeout(() => d.remove(), 3200); }
  // ---------- wejście ----------
  przycisk(k) { if (this.zajete || !this.on) return; const E = EKRANY[this.widok]; if (k === 'B' && this.pisze) { this.pisze = false; return this.rysuj(); } const f = E[k] ?? (k === 'LB' ? () => this.obok(-1) : k === 'RB' ? () => this.obok(1) : null); f?.call(this); this.rysuj(); }
  ruch(x, y) { if (this.zajete || !this.on) return; const E = EKRANY[this.widok]; if (E.ruch) E.ruch.call(this, x, y); else if (NA_SCIANIE.has(this.widok)) this.naKarte(this.S.krok(x, y)); else this.sasiad(x, y); this.rysuj(); }
  // Sąsiedni przycisk na ekranie w danym kierunku, według położenia.
  sasiad(x, y) { const G = this.guz, a = G[this.nr]?.getBoundingClientRect(); if (!a) return false; let naj = -1, ile_ = Infinity; G.forEach((b, j) => { if (j === this.nr) return; const q = b.getBoundingClientRect(), d = x ? (x > 0 ? q.left - a.right : a.left - q.right) : y > 0 ? q.top - a.bottom : a.top - q.bottom; if (d < -4 || (x && Math.min(a.bottom, q.bottom) - Math.max(a.top, q.top) < 6)) return; const w = x ? d : Math.round(d / 12) * 1000 + Math.abs(q.left + q.width / 2 - a.left - a.width / 2); if (w < ile_) { ile_ = w; naj = j; } }); if (naj < 0) return false; this.nr = naj; this.pewne = false; this.dzwiek('krok'); return true; }
  wybierzGuz() { const b = this.guz[this.nr]; if (!b) return; this.dzwiek('klik'); this.akcje[b.dataset.g]?.(b); }
  pad(p, now) {
    this.rodzaj = p.kind; if (p.any && this.przez !== 'pad') this.urzadzenie('pad'); const dt = Math.min(0.05, (now - (this.padT ?? now)) / 1000); this.padT = now; this.galka = [p.rx, p.ry]; if (p.any) this.mysz = null; if (!this.mysz) this.S.patrz = [p.rx, -p.ry]; if (this.zajete) return;
    for (const k of ['A', 'B', 'X', 'Y', 'LB', 'RB']) if (p.hit(B[k])) return this.przycisk(k); if (p.hit(B.MENU) || p.hit(B.VIEW)) return this.zamknij(false);
    const sciana = NA_SCIANIE.has(this.widok); if (sciana) { const z = p.value(B.RT) - p.value(B.LT); if (Math.abs(z) > 0.05) this.S.zoom(Math.exp(z * 1.5 * dt)); if (p.lx || p.ly) { const k = Math.hypot(p.lx, p.ly) * 10 * dt / this.S.poz.s; this.jedzie = true; this.naKarte(this.S.plyn(p.lx * k, -p.ly * k * 0.62), false); return; } if (this.jedzie) { this.jedzie = false; this.S.pusc(); } }
    const x = p.on(B.LEFT) || (!sciana && p.lx < -0.55) ? -1 : p.on(B.RIGHT) || (!sciana && p.lx > 0.55) ? 1 : 0, y = p.on(B.UP) || (!sciana && p.ly > 0.55) ? -1 : p.on(B.DOWN) || (!sciana && p.ly < -0.55) ? 1 : 0, kier = x ? x : y * 2; if (!kier) { this.kier = 0; return; } const nowy = kier !== this.kier; if (nowy || now > this.powt) { this.kier = kier; this.powt = now + (nowy ? 330 : 105); this.ruch(x, x ? 0 : y); }
  }
  // Klawisz; true, gdy nie ma trafić do gry. Podczas wpisywania nazwy litery (także z Altem) idą do nazwy.
  klawisz(e) {
    if (!this.on) return false; if (this.pisze) { if (e.metaKey || (e.ctrlKey && !e.getModifierState?.('AltGraph'))) return false; if (e.key === 'Enter') this.zapiszNazwe(); else if (e.key === 'Escape') this.pisze = false; else if (e.key === 'Backspace') this.tekst = this.tekst.slice(0, -1); else if (e.key.length === 1 && this.tekst.length < 24) this.tekst += e.key; this.rysuj(); return !/^F\d/.test(e.key); }
    if (/^F\d/.test(e.key) || e.code === 'KeyM') return false; const r = KIER[e.code], k = KLUCZE[e.code]; if (r || k || e.code === 'KeyP') this.urzadzenie('klawiatura'); if (r) this.ruch(...r); else if (e.code === 'KeyP') { if (!e.repeat) this.zamknij(false); } else if (k) { if (!e.repeat) this.przycisk(k); } else if (/^(Equal|NumpadAdd|Minus|NumpadSubtract)$/.test(e.code) && NA_SCIANIE.has(this.widok)) this.S.zoom(/Equal|Add/.test(e.code) ? 1.18 : 1 / 1.18); return true;
  }
  // Wołana co klatkę zamiast klatki miasta.
  klatka(dt) {
    if (!this.on) return; this.S.klatka(dt); if (this.widok !== 'karta' || !this.ruszaj) return; const s = this.scena.querySelector('.al-obrot'), k = s?.firstElementChild; if (!k) return; const t = (this.t = (this.t ?? 0) + dt), g = this.galka, m = this.mysz ? [this.mysz[0] * 1.3 + 0.5, this.mysz[1] * 1.3 + 0.5] : g && (g[0] || g[1]) ? [0.5 + g[0] * 0.6, 0.5 - g[1] * 0.6] : [0.5 + 0.3 * Math.sin(t * 0.9), 0.42 + 0.24 * Math.cos(t * 0.7)], P = this.poz, w = Math.min(1, dt * 7); P[0] += (m[0] - P[0]) * w; P[1] += (m[1] - P[1]) * w;
    s.style.setProperty('--ry', `${((P[0] - 0.5) * 26).toFixed(2)}deg`); s.style.setProperty('--rx', `${((0.5 - P[1]) * 18).toFixed(2)}deg`); if (KARTY[this.id].r && (this.nrF = (this.nrF ?? 0) + 1) % 2 === 0) { k.style.setProperty('--mx', `${(P[0] * 100).toFixed(1)}%`); k.style.setProperty('--my', `${(P[1] * 100).toFixed(1)}%`); }
  }
}

// ---------- ekrany ----------
const EKRANY = {
  start: {
    kadr: [0.11, 0.36], wejdz() { this.S.odswiez(); this.scianaNa(this.wzor.k, { rzedow: 3, bezWyboru: true }); }, tytul: () => ['Wybierz pierwszą talię', `Do niej ${odmien(ZASADY.paczekNaStart, 'paczka', 'paczki', 'paczek')} z nowymi kartami`],
    rysuj() { this.akcje = { t: (b) => { const i = Number(b.dataset.nr); if (i === this.nrS) EKRANY.start.A.call(this); else EKRANY.start.ruch.call(this, i - this.nrS); } }; this.karuzela(Object.values(TALIE).map((t, i) => `<button class="al-szklo al-talia al-wzor" data-g="t" data-nr="${i}"><b>${t.n}</b><small>${t.o}</small>${skladKlas(t.k)}<span>${ile(t.k.length)}</span></button>`).join(''), this.nrS); },
    ruch(x) { const n = Object.keys(TALIE).length, i = Math.max(0, Math.min(n - 1, this.nrS + x)); if (!x || i === this.nrS) return; this.nrS = i; this.dzwiek('krok'); this.scianaNa(this.wzor.k, { rzedow: 3, bezWyboru: true }); this.kadruj(); },
    A() { const id = Object.keys(TALIE)[this.nrS]; if (!this.K.start(id)) return; this.dzwiek('legendarna'); this.konfetti(60); this.id = najlepsze(TALIE[id].k, 1)[0]; this.przejdz('karty'); this.S.fala(this.id); this.dymek(`Masz ${ile(this.K.mam.size)} i ${odmien(this.K.ilePaczek(), 'paczkę', 'paczki', 'paczek')} do otwarcia`); }, B() { this.zamknij(); }, podp: () => [['A', 'Biorę tę talię'], ['B', 'Wróć']],
  },
  karty: {
    wejdz(byl) { this.pod = null; if (byl !== 'karta' && byl !== 'filtr') this.S.cel.s = 1; this.scianaNa(this.lista()); },
    rysuj(nowy) { const id = this.S.wybrany; if (this.wpisz(this.dol, id ? this.kapsula(id) : '<p class="al-szklo al-pusto">Żadna karta tu nie pasuje. Zmień filtry.</p>') && nowy && this.ruszaj) this.dol.firstElementChild?.animate([{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2, .9, .3, 1)' }); },
    A() { this.obejrzyj(this.S.wybrany); }, B() { this.zamknij(); }, Y() { this.dzwiek('klik'); this.przejdz('filtr'); }, podp() { const F = this.filtr, n = [F.klasa && WIELE[F.klasa], F.rz >= 0 && RZ_MN[F.rz], F.stan && ['', 'mam', 'brakuje'][F.stan]].filter(Boolean); return [this.S.wybrany && ['A', 'Wyciągnij kartę'], ['Y', n.length ? `Filtry: ${n.join(', ')}` : 'Filtry'], ['B', 'Telefon']]; },
  },
  filtr: {
    kadr: [0.12, 0.43], wejdz() { this.nrW = 0; }, tytul() { const n = this.S.blok.length; return ['Filtry', ile(n), n / IDY.length]; },
    rzedy() { const F = this.filtr, K = this.K, m = (f) => { const l = IDY.filter(f); return `${l.filter((id) => K.mam.has(id)).length}/${l.length}`; }; return [['Klasa', ['', ...Object.keys(WIELE)], 'klasa', (k) => (k ? `${ikona(GLIF[k])}${WIELE[k]}<u>${m((id) => KARTY[id].t === k)}</u>` : 'Wszystkie')], ['Rzadkość', [-1, 0, 1, 2, 3], 'rz', (r) => (r < 0 ? 'Wszystkie' : `<i class="al-rz${r}">${ZNAK_R[r]}</i>${RZ_MN[r]}<u>${m((id) => KARTY[id].r === r)}</u>`)], ['Karty', [0, 1, 2], 'stan', (s) => ['Wszystkie', 'Mam', 'Brakuje'][s]], ['Kolejność', [0, 1, 2, 3], 'uklad', (u) => UKLAD[u]]]; },
    rysuj() { const F = this.filtr, R = EKRANY.filtr.rzedy.call(this); this.akcje = {}; this.wpisz(this.dol, `<div class="al-szklo al-filtry">${R.map(([n, l, pole, op], i) => `<div class="al-rzad${i === this.nrW && this.przez !== 'mysz' ? ' tu' : ''}"><small>${n}</small><span>${l.map((v, j) => { this.akcje[`${pole}${j}`] = () => { this.nrW = i; EKRANY.filtr.ustaw.call(this, pole, v); }; return `<button data-g="${pole}${j}" class="${F[pole] === v ? 'on' : ''}">${op(v)}</button>`; }).join('')}</span></div>`).join('')}</div>`); this.guz = []; },
    ustaw(pole, v) { if (this.filtr[pole] === v) return; this.filtr[pole] = v; this.dzwiek('klik'); this.scianaNa(this.lista(), { bezWyboru: true }); this.kadruj(); },
    ruch(x, y) { const R = EKRANY.filtr.rzedy.call(this); if (y) { const w = Math.max(0, Math.min(R.length - 1, this.nrW + y)); if (w !== this.nrW) { this.nrW = w; this.dzwiek('krok'); } return; } const [, l, pole] = R[this.nrW], i = l.indexOf(this.filtr[pole]) + x; if (i >= 0 && i < l.length) EKRANY.filtr.ustaw.call(this, pole, l[i]); },
    A() { this.przejdz('karty'); }, B() { this.przejdz('karty'); }, Y() { this.przejdz('karty'); }, X() { this.filtr = { klasa: '', rz: -1, stan: 0, uklad: 0 }; this.dzwiek('odloz'); this.scianaNa(this.lista(), { bezWyboru: true }); this.kadruj(); }, podp: () => [['A', 'Gotowe'], ['X', 'Wyczyść']],
  },
  karta: {
    wejdz() { this.dol.dataset.bylo = this.dol.innerHTML = ''; this.S.cofnij(1, -innerWidth * 0.06, 0); if (this.S.blok.includes(this.id)) this.S.wybierz(this.id); },
    tytul() { const l = this.S.blok; return [KARTY[this.id].n, `${l.indexOf(this.id) + 1} z ${l.length}`]; },
    rysuj(nowy) {
      const id = this.id, k = KARTY[id], K = this.K, mam = K.mam.has(id), t = (this.pod === 'sklad' && this.talia) || K.talia(K.glowna), w = t?.k.includes(id), p = powiazane(id), wT = K.talie.filter((x) => x.k.includes(id)); this.akcje = { wloz: () => this.wlozKarte(), paczki: () => { this.pod = null; this.przejdz('paczki'); } }; for (const x of p) this.akcje[`p${x}`] = () => this.pokaz(x);
      const h = `<div class="al-szklo al-panel w-k${k.t} w-r${k.r}"><h2>${k.n}</h2><p class="al-metki"><span class="al-rz${k.r}">${ZNAK_R[k.r]}${RZ[k.r]}</span><span>${ikona(GLIF[k.t])}${KLASY[k.t]}</span></p><dl><div><dt>siła</dt><dd>${k.s}</dd></div><div><dt>koszt</dt><dd>${k.c}</dd></div><div><dt>premia +2</dt><dd class="al-pory">${k.p.map(pora).join('')}</dd></div></dl><p class="al-opis">${k.o}</p>${this.pod === 'start' ? '' : mam ? (t ? `<button class="al-akcja${w ? ' al-wyjmij' : ''}" data-g="wloz">${w ? IK.minus : IK.plus}<span>${w ? 'Wyjmij z talii' : 'Dodaj do talii'} „${esc(t.nazwa)}”<small>${this.punkty(t)}</small></span></button>` : '') : k.zMisji ? `<p class="al-info">${IK.klodka}Dostaniesz ją za misję „${k.zMisji}”.</p>` : `<button class="al-akcja" data-g="paczki"><span>Szukaj w paczkach<small>Są w: ${Object.keys(PACZKI).filter((r) => K.pula(r).includes(id)).map((r) => PACZKI[r].n).join(', ')}</small></span></button>`}${wT.length ? `<p class="al-wtaliach">Jest w: ${wT.map((x) => esc(x.nazwa)).join(', ')}</p>` : ''}${p.length ? `<h3>Działa razem z</h3><div class="al-pow">${p.slice(0, 8).map((x) => `<button class="al-mini${K.mam.has(x) ? '' : ' al-brak'}" data-g="p${x}" aria-label="${KARTY[x].n}">${mala(x)}</button>`).join('')}</div>` : ''}</div>`;
      const zmiana = this.wpisz(this.bok, h); if (zmiana || !this.guz.length) this.guz = [...this.bok.querySelectorAll('[data-g]')]; this.nr = Math.max(0, Math.min(this.guz.length - 1, this.nr)); if (nowy && this.ruszaj) this.bok.firstElementChild.animate([{ opacity: 0, transform: 'translateX(40px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2, .9, .3, 1)' });
    },
    ruch(x, y) { if (y) return this.sasiad(0, y); if (this.guz[this.nr]?.classList.contains('al-mini') && this.sasiad(x, 0)) return; this.innaKarta(x); },
    A() { this.wybierzGuz(); }, B() { this.dzwiek('odloz'); this.przejdz(this.pod ?? 'karty'); }, Y() { this.odwroc(); }, LB() { this.innaKarta(-1); }, RB() { this.innaKarta(1); }, podp() { return [this.guz.length && ['A', 'Wybierz'], ['Y', 'Odwróć'], ['LB', 'Poprzednia'], ['RB', 'Następna'], ['B', 'Odłóż']]; },
  },
  talie: {
    kadr: [0.11, 0.36], wejdz(byl) { this.pod = null; const L = EKRANY.talie.lista.call(this), i = byl === 'sklad' || byl === 'menu' ? L.findIndex((q) => q.t?.id === this.tal) : byl === 'karta' || byl === 'przeglad' ? this.nrT : L.findIndex((q) => q.t?.id === this.K.glowna); this.nrT = Math.max(0, Math.min(L.length - 1, i)); EKRANY.talie.pokaz.call(this); },
    lista() { const K = this.K; return [...K.talie.map((t) => ({ t, k: t.k })), ...(K.talie.length < ZASADY.maxTalii ? [{ nowa: true, k: [] }] : []), ...Object.entries(TALIE).filter(([, w]) => !K.talie.some((t) => t.nazwa === w.n)).map(([id, w]) => ({ wzor: id, w, k: w.k }))]; },
    pokaz() { const q = EKRANY.talie.lista.call(this)[this.nrT]; this.scianaNa(this.uloz(q.k), { rzedow: 3, bezWyboru: true }); this.kadruj(); },
    rysuj() {
      const K = this.K, L = EKRANY.talie.lista.call(this); this.nrT = Math.min(this.nrT, L.length - 1); this.akcje = { t: (b) => { const i = Number(b.dataset.nr); if (i === this.nrT) EKRANY.talie.A.call(this); else EKRANY.talie.ruch.call(this, i - this.nrT, 0); } };
      this.karuzela(L.map((q, i) => { if (q.nowa) return `<button class="al-szklo al-talia al-dodaj" data-g="t" data-nr="${i}">${IK.plus}<b>Nowa talia</b></button>`; if (q.w) { const n = q.k.filter((x) => K.mam.has(x)).length; return `<button class="al-szklo al-talia al-wzor" data-g="t" data-nr="${i}"><em>Wzór</em><b>${q.w.n}</b><small>${q.w.o}</small>${skladKlas(q.k)}<span>${n === q.k.length ? 'Masz komplet' : `${n} z ${q.k.length} kart`}</span></button>`; } const o = ocena(q.k), g = q.t.id === K.glowna; return `<button class="al-szklo al-talia${g ? ' al-glowna' : ''}" data-g="t" data-nr="${i}">${g ? `<em>${IK.gwiazda}Grasz tą</em>` : ''}<b>${esc(q.t.nazwa)}</b><small>${ile(o.ile)}, ${this.punkty(q.t)}</small>${skladKlas(q.k)}<span class="${o.dobra ? 'al-ok' : 'al-zle'}">${o.zaDrogo ? `Za drogo o ${o.zaDrogo}` : o.brakuje ? `Dołóż jeszcze ${o.brakuje} pkt` : 'Gotowa do gry'}</span></button>`; }).join(''), this.nrT);
    },
    ruch(x, y) { if (y < 0 && this.S.blok.length) { this.dzwiek('klik'); return this.przejdz('przeglad'); } const n = EKRANY.talie.lista.call(this).length, i = Math.max(0, Math.min(n - 1, this.nrT + x)); if (!x || i === this.nrT) return; this.nrT = i; this.dzwiek('krok'); EKRANY.talie.pokaz.call(this); },
    A() { const q = EKRANY.talie.lista.call(this)[this.nrT], K = this.K; if (q.t) return this.sklad(q.t); if (q.nowa) return this.sklad(K.nowaTalia()); const brak = q.k.filter((x) => !K.mam.has(x)).length; if (brak) return this.dymek(`Do tej talii brakuje Ci jeszcze ${odmien(brak, 'karty', 'kart', 'kart')}`); const t = K.nowaTalia(q.w.n, q.k); if (!t) return this.dymek('Masz już dwadzieścia talii'); this.dzwiek('gotowa'); this.konfetti(24); this.nrT = K.talie.length - 1; EKRANY.talie.pokaz.call(this); this.dymek(`Talia „${t.nazwa}” jest Twoja`); },
    X() { const q = EKRANY.talie.lista.call(this)[this.nrT]; if (!q.t) return; this.K.ustawGlowna(q.t.id); this.dzwiek('gotowa'); }, B() { this.zamknij(); },
    podp() { const q = EKRANY.talie.lista.call(this)[this.nrT]; return [['A', q.t ? 'Składaj' : q.nowa ? 'Złóż nową' : 'Dodaj do moich'], q.t && q.t.id !== this.K.glowna && ['X', 'Graj tą talią'], q.k.length && ['góra', 'Obejrzyj karty'], ['B', 'Telefon']]; }, 'góra'() { EKRANY.talie.ruch.call(this, 0, -1); },
  },
  przeglad: {
    wejdz() { this.pod = null; this.S.cel.s = 1; this.dol.dataset.bylo = ''; this.scianaNa(this.S.blok); }, tytul() { const q = EKRANY.talie.lista.call(this)[this.nrT]; return [q.t?.nazwa ?? q.w?.n ?? 'Talia', ile(q.k.length)]; }, rysuj() { if (this.S.wybrany) this.wpisz(this.dol, this.kapsula(this.S.wybrany)); },
    A() { this.obejrzyj(this.S.wybrany); }, B() { this.dzwiek('odloz'); this.przejdz('talie'); }, podp: () => [['A', 'Wyciągnij kartę'], ['B', 'Wróć do talii']],
  },
  sklad: {
    wejdz(byl) { this.pod = null; if (byl !== 'karta' && byl !== 'menu') this.S.cel.s = 1; if (!this.talia) return this.przejdz('talie'); EKRANY.sklad.uklad.call(this); }, tytul() { return [this.talia.nazwa, 'Składanie talii']; },
    uklad() { const t = this.talia; this.scianaNa(this.uloz(IDY.filter((id) => this.K.mam.has(id) && (!this.klasaS || KARTY[id].t === this.klasaS) && (!this.tylko || t.k.includes(id))))); },
    rysuj() {
      const t = this.talia, o = ocena(t.k), id = this.S.wybrany; this.akcje = { info: () => this.obejrzyj(this.S.wybrany) }; ['', ...Object.keys(WIELE)].forEach((k) => { this.akcje[`k${k}`] = () => { this.klasaS = k; this.dzwiek('klik'); EKRANY.sklad.uklad.call(this); }; });
      if (!this.dol.querySelector('.al-taca')) this.dol.innerHTML = `<nav class="al-szklo al-chipy"></nav><div class="al-opisek"></div><div class="al-szklo al-taca"><b></b><div class="al-miara"><em></em><i style="left:${(ZASADY.najmniej / ZASADY.budzet) * 100}%"></i></div><p><span></span><span></span><span class="al-pory"></span></p></div>`; this.dol.dataset.bylo = ''; const [c, s, T] = this.dol.children;
      this.wpisz(c, ['', ...Object.keys(WIELE)].map((k) => `<button data-g="k${k}" class="${this.klasaS === k ? 'on' : ''}">${k ? ikona(GLIF[k]) : ''}${k ? WIELE[k] : 'Wszystkie'}</button>`).join('')); this.wpisz(s, id ? `<button data-g="info"><b>${KARTY[id].n}</b>${KARTY[id].o}</button>` : '<b>Nic tu nie ma</b>'); T.children[0].innerHTML = `${o.koszt}<small> z ${ZASADY.budzet} punktów</small>`; T.children[1].style.setProperty('--p', Math.min(1, o.koszt / ZASADY.budzet).toFixed(3)); T.dataset.stan = o.zaDrogo ? 'zle' : o.dobra ? 'ok' : ''; const [a, b, p] = T.children[2].children; a.textContent = ile(o.ile); b.textContent = o.zaDrogo ? `Za drogo o ${o.zaDrogo}` : o.brakuje ? `Dołóż jeszcze ${o.brakuje} pkt` : `Gotowa, około ${o.naPartie} kart na partię`; this.wpisz(p, [0, 1, 2].map((i) => `${pora(i)}${o.pory[i]}`).join(''));
    },
    A() { if (this.S.wybrany) this.przeloz(this.S.wybrany); }, B() { this.dzwiek('odloz'); this.przejdz('talie'); }, X() { this.obejrzyj(this.S.wybrany); }, Y() { this.dzwiek('klik'); this.przejdz('menu'); }, LB() { EKRANY.sklad.klasa.call(this, -1); }, RB() { EKRANY.sklad.klasa.call(this, 1); },
    klasa(d) { const l = ['', ...Object.keys(WIELE)]; this.klasaS = l[(l.indexOf(this.klasaS) + d + l.length) % l.length]; this.dzwiek('klik'); EKRANY.sklad.uklad.call(this); }, podp() { const id = this.S.wybrany; return [id && ['A', this.talia.k.includes(id) ? 'Wyjmij' : 'Dodaj'], id && ['X', 'Obejrzyj'], ['LB', 'Klasa'], ['RB', 'Klasa'], ['Y', 'Opcje'], ['B', 'Gotowe']].filter((q) => q && !(this.przez === 'mysz' && /B$/.test(q[0]) && q[0].length > 1)); },
  },
  menu: {
    wejdz() { this.bok.classList.add('al-menu'); }, tytul() { return [this.talia.nazwa, 'Opcje talii']; },
    rysuj() {
      const K = this.K, t = this.talia, g = t.id === K.glowna; this.akcje = {
        nazwa: () => { if (this.przez === 'pad') return EKRANY.menu.nazwa.call(this, 1); if (this.pisze) return this.zapiszNazwe(); this.pisze = true; this.tekst = t.nazwa; }, uzup: () => { const l = K.uzupelnij(t); this.dzwiek(l.length ? 'wez' : 'odloz'); this.S.swiec(); this.dymek(l.length ? `Dołożone: ${ile(l.length)}` : 'Nic więcej się nie zmieści'); }, glowna: () => { K.ustawGlowna(t.id); this.dzwiek('gotowa'); },
        tylko: () => { this.tylko = !this.tylko; EKRANY.sklad.uklad.call(this); }, usun: () => { if (!this.pewne) { this.pewne = true; return; } const n = t.nazwa; this.dzwiek('odloz'); K.usunTalie(t.id); this.przejdz('talie'); this.dymek(`Talia „${n}” usunięta`); } };
      this.wpisz(this.bok, `<div class="al-szklo al-lista"><button data-g="nazwa"><small>Nazwa</small><b class="${this.pisze ? 'al-pisze' : ''}">${esc(this.pisze ? this.tekst : t.nazwa)}</b></button><button data-g="uzup">Uzupełnij za mnie<small>Dokłada pasujące karty, póki starcza punktów</small></button><button data-g="glowna">${g ? 'Grasz tą talią' : 'Graj tą talią'}</button><button data-g="tylko">${this.tylko ? 'Pokaż wszystkie karty' : 'Pokaż tylko karty z talii'}</button><button data-g="usun" class="al-zly">${this.pewne ? 'Na pewno usunąć?' : 'Usuń talię'}</button></div>`); this.guz = [...this.bok.querySelectorAll('[data-g]')];
    },
    nazwa(d) { const t = this.talia, i = NAZWY.indexOf(t.nazwa); this.K.nazwij(t, NAZWY[(i + d + NAZWY.length) % NAZWY.length]); this.dzwiek('klik'); }, ruch(x, y) { if (y) this.sasiad(0, y); else if (!this.nr) EKRANY.menu.nazwa.call(this, x); }, A() { this.wybierzGuz(); }, B() { this.dzwiek('odloz'); this.przejdz('sklad'); }, Y() { this.przejdz('sklad'); }, podp() { return [['A', this.nr === 0 && this.przez === 'pad' ? 'Inna nazwa' : 'Wybierz'], ['B', 'Wróć']]; },
  },
  paczki: {
    wejdz() { const K = this.K, R = Object.keys(PACZKI), i = R.findIndex((r) => K.ilePaczek(r) && K.maSens(r)); if (i >= 0) this.nrP = i; this.pod = null; this.S.wybierz(null); this.S.odswiez(); this.S.cofnij(1, 0, 0); this.S.cel.s = 1; this.scena.innerHTML = R.map((r, j) => `<button class="al-paczka al-p-${r}" data-g="${r}" data-nr="${j}" aria-label="Paczka: ${PACZKI[r].n}">${paka(r)}<em></em></button>`).join(''); if (this.ruszaj) [...this.scena.children].forEach((b, j) => b.firstElementChild.animate([{ transform: 'translateY(80vh) rotate(8deg)' }, { transform: 'none' }], { duration: 720, delay: j * 60, easing: 'cubic-bezier(.2, 1.1, .35, 1)', fill: 'backwards' })); },
    rysuj() {
      const K = this.K, R = Object.keys(PACZKI), r = R[this.nrP], P = PACZKI[r], n = K.ilePaczek(r), sens = K.maSens(r), pula = K.pula(r); this.guz = [...this.scena.children]; this.nr = this.nrP; this.akcje = Object.fromEntries(R.map((x, j) => [x, () => { if (j === this.nrP) this.paczka(); else EKRANY.paczki.ruch.call(this, j - this.nrP); }]));
      this.guz.forEach((b, j) => { const d = j - this.nrP, q = K.ilePaczek(R[j]); b.style.setProperty('--d', d); b.style.setProperty('--a', Math.abs(d)); b.style.zIndex = 9 - Math.abs(d); b.classList.toggle('tu', !d); b.classList.toggle('al-koniec', !K.maSens(R[j])); b.lastElementChild.textContent = q || ''; });
      const h = this.portfel.historia.slice(0, 4); this.wpisz(this.dol, `<div class="al-szklo al-kaps al-okaz"><div><b>${P.n}</b><small>${P.o}</small><p>${!sens ? (pula.length ? 'Masz już wszystkie epickie i legendarne z paczek.' : 'Masz już wszystkie karty z tej paczki.') : `${odmien(Math.min(P.ile, pula.length), 'nowa karta', 'nowe karty', 'nowych kart')}, nigdy powtórka. ${P.od > 1 ? 'Co najmniej jedna epicka albo legendarna.' : pula.some((id) => KARTY[id].r) ? 'Co najmniej jedna rzadka albo lepsza.' : ''} Zostało tu ${ile(pula.length)} do zebrania.`}</p></div><strong class="${n || this.portfel.stac(P.cena) ? '' : 'al-zle'}">${n ? `Masz ${n}` : zl(P.cena)}</strong></div>`);
      this.wpisz(this.bok, h.length ? `<ul class="al-szklo al-rachunek">${h.map((x) => `<li><span>${esc(x.za)}</span><b class="${x.ile > 0 ? 'al-ok' : ''}">${x.ile > 0 ? '+' : '−'}${zl(x.ile)}</b></li>`).join('')}</ul>` : '');
    },
    ruch(x) { const i = Math.max(0, Math.min(Object.keys(PACZKI).length - 1, this.nrP + x)); if (!x || i === this.nrP) return; this.nrP = i; this.dzwiek('krok'); }, A() { this.paczka(); }, B() { this.zamknij(); }, podp() { const r = Object.keys(PACZKI)[this.nrP], n = this.K.ilePaczek(r); return [this.K.maSens(r) && ['A', n ? 'Otwórz' : `Kup za ${zl(PACZKI[r].cena)}`], ['B', 'Telefon']]; },
  },
  otwarcie: {
    tytul() { return [PACZKI[this.p.rodzaj].n, this.p.odkryte.size === this.p.karty.length ? 'Nowe karty' : 'Odkryj karty']; }, ruch(x) { if (x) this.sasiad(x, 0); }, A() { const p = this.p; if (p.odkryte.size === p.karty.length) return void this.naSciane(); if (!this.odkryj(this.nr)) { this.nr = p.karty.findIndex((_, i) => !p.odkryte.has(i)); this.odkryj(this.nr); } }, Y() { if (this.p.odkryte.size < this.p.karty.length) this.odkryjReszte(); }, B() { if (this.p.odkryte.size === this.p.karty.length) this.naSciane(); else this.odkryjReszte(); },
    podp() { return this.p.odkryte.size === this.p.karty.length ? [['A', 'Na ścianę']] : [['A', 'Odkryj'], ['Y', 'Odkryj wszystkie']]; },
  },
};
