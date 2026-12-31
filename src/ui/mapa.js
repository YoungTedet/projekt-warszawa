import './mapa.css';
import { B, nameOf } from '../player/gamepad.js';
import { KADR, KRAJE, MIEJSCA, ZAMKOWE, DO_ZAMKU } from '../../config/mapa.js';
import { AREA } from '../../config/area.js';
import { ZAMEK } from '../../config/zamek.js';
import { bboxToLocal, createProjection } from '../geo/projection.js';
import { zamek, teren } from '../obszar.js';
import { podpisy } from './mapa-podpisy.js';
import { TRUD } from '../skate/spots.js';
import { BARWY_ZADAN, ZNAK_DESKI, ZNAK_KAMERY, ZNAK_KART, ZNAK_MISJI, ZNAK_SKEJT, ZNAK_SZUKAJ } from './minimap.js';
import { FOV, Oko, caleMiasto, droga, gladko, kat, katKadru, miedzy, odleglosc, pochylenie, skala, tor } from './mapa-lot.js';
// Mapy w telefonie. Kamera odjeżdża od gracza w górę i krąży nad prawdziwym miastem 3D: można je przesuwać, obracać i przybliżać, a pinezki, nazwy ulic i granica leżą na płótnie nad obrazem gry.
// Stany: „odlot” (kamera w górę), „mapa” (wybór miejsca), „ladowanie” (lot do celu i w dół), „mgla” (start spod ziemi: obraz na chwilę znika).
// Drugi kawałek mapy: „wylot” (lot nad niego), „wyjazd” (w to samo ujęcie wchodzi zdjęcie z góry i zmienia się strona), „czeka” (zdjęcie dalej się przybliża, gra się wczytuje), „odslona” (zdjęcie przechodzi w żywy obraz), potem „ladowanie”.
// Gra cały czas rysuje się normalnie, tylko kamerę ustawia `kamera()`. Bez three.js: matematyka jest w mapa-lot.js, a przeniesienie gracza robi `przenies` z main.js.
// Zadania mają trzy znaki: q = bez deski, f = nagrywanie, b = wyzwanie na desce. Zakładka „Misje” zbiera wszystkie, a „Na deskę” spoty (d) i wyzwania.
const ZADANIA = { q: 'qfbs', d: 'dbs' }, pasuje = (k, typ) => !k || (ZADANIA[k] ?? k).includes(typ), zadanie = (m) => 'qfbs'.includes(m.typ) /* znaki zadań są większe od miejsc */, naDesce = (typ) => typ === 'd' || typ === 'b' || typ === 's', TYPY = [['', 'Wszystko'], ['m', 'Budynki'], ['p', 'Place i parki'], ['k', 'Komunikacja'], ['d', 'Na deskę'], ['g', 'Karty'], ['q', 'Misje']], ZNAK = { g: ZNAK_KART, q: ZNAK_MISJI, m: 'M-4.5 5V-3L0-6.5 4.5-3V5ZM-1.3 5V1.2H1.3V5', p: 'M0-6.5C3.6-6.5 5-4 4.3-2 6-.5 5 2.5 2 2.5H.8V6H-.8V2.5H-2C-5 2.5-6-.5-4.3-2-5-4-3.6-6.5 0-6.5Z', k: 'M-4-6H4Q5-6 5-5V2.5Q5 3.5 4 3.5L5 6H3.2L2.4 3.5H-2.4L-3.2 6H-5L-4 3.5Q-5 3.5-5 2.5V-5Q-5-6-4-6ZM-3.5-4V-.5H3.5V-4ZM-3 1.2V2.3H-1.5V1.2ZM1.5 1.2V2.3H3V1.2Z', d: 'M-7 5.500V3.800C-1.500 3.800 2.600 .200 3.200-5.500H6.500V5.500Z', f: ZNAK_KAMERY, b: ZNAK_DESKI, s: ZNAK_SKEJT };
const BARWA = { g: '#ffd21f', q: BARWY_ZADAN['?'], f: BARWY_ZADAN.film, b: BARWY_ZADAN.deska, s: BARWY_ZADAN.skejt, m: '#cf7a3a', p: '#4f9a4b', k: '#2f6fd6', d: '#d43f6b' }, RYSUNEK = { g: '#1a1410' }, ODLOT = 3, LADOWANIE = 2.5, ODSLONA = 0.9, PI = Math.PI, NAPIS = '#fff', HALO = '#17120ed9', GRANICA = '#ff7a4d', PISMO = '-apple-system, Inter, "Segoe UI", sans-serif';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), metry = (d) => (d < 950 ? `${Math.max(10, Math.round(d / 10) * 10)} m` : `${(d / 1000).toFixed(1).replace('.', ',')} km`), zakres = (v, a, b) => Math.min(b, Math.max(a, v));

// Oba kawałki mapy na jednej liście, drugi przesunięty o prawdziwą odległość. TU i TAM: który kawałek jest wczytany, a który widać w dalekim tle.
const Z = zamek ? -1 : 1, TU = zamek ? ZAMKOWE : MIEJSCA, SWOJ = zamek ? 'zamek' : 'centrum', DRUGI = zamek ? 'centrum' : 'zamek', DX = Z * DO_ZAMKU[0], DZ = Z * DO_ZAMKU[1], TAM = (zamek ? MIEJSCA : ZAMKOWE).map((m) => ({ ...m, id: `${DRUGI}:${m.id}`, cel: m.id, obszar: DRUGI, at: [m.at[0] + DX, m.at[1] + DZ] }));
const G2 = (() => { const a = zamek ? AREA : ZAMEK, b = bboxToLocal(a.bbox, createProjection(a.origin)); return { minX: b.minX + DX, maxX: b.maxX + DX, minZ: b.minZ + DZ, maxZ: b.maxZ + DZ }; })(), w = (B, x, z, m = 0) => x >= B.minX + m && x <= B.maxX - m && z >= B.minZ + m && z <= B.maxZ - m;

export class Mapa {
  // gra(): { x, y, z, yaw, deska }; ulica(x, z): nazwa; przenies(cel): stawia gracza i zwraca jego { x, y, z, yaw }; wolne(x, y, z): czy w tym miejscu nie ma budynku; szum(sek, w górę).
  constructor(root, { city, gra, ulica = () => '', przenies, wolne = () => true, noc = () => false, pora = () => 'golden', spoty = [], dodatki = [], szum = () => {}, zamknieta = () => {}, rodzaj = () => null, wyjedz = () => {}, tlo = null, misja = () => null }) {
    Object.assign(this, { root, city, gra, ulica, przenies, noc, pora, szum, zamknieta, rodzaj, wyjedz, tlo, misja, nadGruntem: wolne }); this.on = false; this.stan = null; this.t = 0; const Q = (this.B = city.bounds); this.zasieg = { minX: Math.min(Q.minX, G2.minX), maxX: Math.max(Q.maxX, G2.maxX), minZ: Math.min(Q.minZ, G2.minZ), maxZ: Math.max(Q.maxZ, G2.maxZ) }; this.kraj = SWOJ; this.przelot = null; this.trzyma = new Set(); this.typ = ''; this.oko = new Oko(); this.widok = { x: 0, y: 0, z: 0, d: 1000, el: 1, az: 0, bok: 0, s: 1 }; this.do = { x: 0, z: 0, s: 1, az: 0, po: 0 }; this.ped = [0, 0]; this.pad = false; this.zegar = 0; this.wzn = 0;
    this.miejsca = [...[...TU, ...TAM].map((m) => ({ ...m, x: m.at[0], z: m.at[1] })), ...spoty.map((q) => ({ id: `d:${q.id}`, name: q.name, typ: q.skate ? 'd' : 'b', waga: q.skate ? 2 : 3, x: q.start[0], z: q.start[1], opis: q.skate ? q.text : `${TRUD[q.trud].dla} wyzwanie: ${q.text}`, spot: q.skate ? null : q, skate: q.skate })), ...dodatki]; this.napisy = podpisy(city);
    const el = (this.el = document.createElement('div')); el.className = 'mapa'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Mapa');
    el.innerHTML = `<canvas></canvas><i class="celownik"></i>
      <aside><header><h2>Mapy</h2><button class="zamknij" aria-label="Wróć do gry"><svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></header><p class="pytanie">Dokąd chcesz się przenieść?</p><nav>${TYPY.map(([k, n]) => `<button data-typ="${k}">${n}</button>`).join('')}</nav><ul></ul></aside>
      <section class="karta" hidden><i></i><div><b></b><span></span></div><button class="jedz">Przenieś się</button></section>
      <div class="guziki"><button data-polnoc aria-label="Północ u góry"><svg viewBox="0 0 24 24"><path d="M12 2l4.4 10H7.6z" fill="#e0432b"/><path d="M12 22L7.6 12h8.8z" fill="currentColor" opacity=".45"/></svg></button><button data-z="1.5" aria-label="Przybliż">+</button><button data-z=".667" aria-label="Oddal">−</button><button data-ja aria-label="Pokaż, gdzie jestem"><svg viewBox="0 0 16 16"><path d="M14 2L2 7l5 2 2 5z" fill="currentColor"/></svg></button></div><div class="kraje" role="tablist">${Object.entries(KRAJE).map(([k, n]) => `<button data-kraj="${k}" role="tab">${n}</button>`).join('')}</div><p class="podpowiedz"></p>`;
    this.mgielka = document.createElement('div'); this.mgielka.className = 'mapa-mgla'; root.append(el, this.mgielka); const $ = (s) => el.querySelector(s); this.plotno = $('canvas'); this.lista = $('ul'); this.karta = $('.karta'); this.krzyzyk = $('.celownik'); this.podp = $('.podpowiedz'); this.kompas = $('[data-polnoc] svg');
    const w = this.plotno; let start = null, ruch = 0, ost = null, obrot = false;
    w.addEventListener('contextmenu', (e) => e.preventDefault());
    w.addEventListener('pointerdown', (e) => { if (this.stan !== 'mapa') return; w.setPointerCapture?.(e.pointerId); start = [e.clientX, e.clientY]; ost = [e.clientX, e.clientY, performance.now()]; ruch = 0; obrot = e.button === 2 || e.ctrlKey || e.shiftKey || e.altKey; this.ped = [0, 0]; this.mysz(); });
    w.addEventListener('pointermove', (e) => {
      this.kursor = [e.clientX, e.clientY]; if (!start || this.stan !== 'mapa') return; const n = performance.now(), dt = Math.max(1, n - ost[2]) / 1000, dx = e.clientX - ost[0], dy = e.clientY - ost[1]; ruch += Math.hypot(dx, dy);
      if (ruch > 5) { w.classList.add('ciagnie'); if (obrot) this.obroc(-dx * 0.0055, dy * 0.0045, true); else { const a = this.naZiemi(ost[0], ost[1]), b = this.naZiemi(e.clientX, e.clientY), m = 90 / this.widok.s, x = zakres(a[0] - b[0], -m, m), z = zakres(a[1] - b[1], -m, m); this.przesun(x, z, true); this.ped = [miedzy(this.ped[0], x / dt, 0.4), miedzy(this.ped[1], z / dt, 0.4)]; } }
      ost = [e.clientX, e.clientY, n];
    });
    const puszcza = (e) => { w.classList.remove('ciagnie'); if (start && ruch <= 5 && !obrot && e.type === 'pointerup') { this.ped = [0, 0]; this.wskaz(e.clientX, e.clientY); } else if (ost && performance.now() - ost[2] > 80) this.ped = [0, 0]; start = null; }; w.addEventListener('pointerup', puszcza); w.addEventListener('pointercancel', puszcza);
    w.addEventListener('dblclick', (e) => { if (this.stan === 'mapa') this.zoom(2, ...this.naZiemi(e.clientX, e.clientY)); }); el.addEventListener('wheel', (e) => { if (this.stan !== 'mapa' || e.target.closest('aside')) return; e.preventDefault(); this.mysz(); this.zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.012 : 0.0022)), ...this.naZiemi(e.clientX, e.clientY), true); }, { passive: false });
    // Safari zgłasza gesty gładzika osobno: szczypanie przybliża, obrót palców obraca miasto.
    let gest = null; el.addEventListener('gesturestart', (e) => { e.preventDefault(); gest = [1, 0]; }); el.addEventListener('gesturechange', (e) => { e.preventDefault(); if (!gest || this.stan !== 'mapa') return; this.mysz(); this.zoom(e.scale / gest[0], ...this.naZiemi(e.clientX, e.clientY), true); this.obroc(((e.rotation - gest[1]) * PI) / 180, 0, true); gest = [e.scale, e.rotation]; }); el.addEventListener('gestureend', (e) => { e.preventDefault(); gest = null; });
    el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; b.blur(); this.mysz(); if (b.classList.contains('zamknij')) this.zamknij(); else if (b.classList.contains('jedz')) this.jedz(); else if (b.dataset.kraj) this.przelec(b.dataset.kraj); else if (b.dataset.typ !== undefined) this.filtr(b.dataset.typ); else if (b.dataset.z) this.zoom(Number(b.dataset.z)); else if (b.dataset.ja !== undefined) this.pokazMnie(); else if (b.dataset.polnoc !== undefined) this.polnoc(); else if (b.dataset.id) this.wybierz(this.miejsca.find((m) => m.id === b.dataset.id), true); });
    addEventListener('keyup', (e) => this.trzyma.delete(e.code)); addEventListener('blur', () => this.trzyma.clear()); addEventListener('resize', () => this.on && this.rozmiar());
  }
  // Wysokości dachów pod pinezkami, po trochu, żeby otwarcie telefonu nie zacięło gry.
  przygotuj() { return (this.praca ??= (async () => { for (const m of this.miejsca) { this.czubek(m); await new Promise((r) => setTimeout(r, 4)); } })()); }
  czubek(m) { return this.grunt(m.x, m.z) + (m.h ??= m.typ === 'm' && !m.obszar ? this.dach(m.x, m.z) : 0); }
  dach(x, z) { let y = 330; while (y > 0 && this.nadGruntem(x, y, z)) y -= 3; return Math.max(0, y); }
  // Symulacja jest płaska, a wzgórza okolic Zamku dodaje dopiero karta, względem `poziomu` (world/teren-gl.js). Podczas map poziom podaje ta klasa, żeby pinezki i kamera trafiały w obraz.
  // teren() = wysokość gruntu nad poziomem morza (poza granicą jak na jej brzegu), grunt() = na ekranie, wolne() = czy w punkcie obrazu nie ma budynku.
  teren(x, z) { return teren.y(zakres(x, this.B.minX, this.B.maxX), zakres(z, this.B.minZ, this.B.maxZ)); }
  grunt(x, z) { return this.teren(x, z) - this.poziom; }
  wolne(x, y, z) { return this.nadGruntem(x, y - this.grunt(x, z), z); }
  rozmiar() { const d = (this.d = Math.min(2, devicePixelRatio || 1)); this.W = innerWidth; this.H = innerHeight; this.oko.ekran(this.W, this.H); this.plotno.width = Math.round(this.W * d); this.plotno.height = Math.round(this.H * d); this.lewy = this.W > 1080 ? 362 : 312; this.el.style.setProperty('--srodek', `${this.lewy / 2}px`); const { minX, maxX, minZ, maxZ } = this.B; this.cale = caleMiasto(this.W, this.H, this.B, [this.lewy + 34, 74, 92, 40]); this.cale2 = caleMiasto(this.W, this.H, G2, [this.lewy + 34, 74, 92, 90]); this.obaS = caleMiasto(this.W, this.H, this.zasieg, [this.lewy + 34, 60, 80, 60]).s; this.POZIOM = this.teren((minX + maxX) / 2, (minZ + maxZ) / 2); this.poziom ??= this.POZIOM; }
  // Środek wolnej części ekranu: lista zasłania lewy brzeg.
  get sx() { return this.W / 2 + this.widok.bok; }
  get najdalej() { return Math.min(this.cale.s, this.obaS) * 0.92; }
  get wMgle() { return this.stan === 'mgla'; }
  tester() { const o = (this.proba ??= new Oko()); o.ekran(this.W, this.H); return o; }
  // Miejsce, wokół którego gra dociąga szczegóły i cienie.
  get srodek() { return this.widok; }
  get wysoko() { return this.wMgle ? 0 : gladko(60, 600, this.widok.d); }
  mgla(on, tekst = '', odRazu = false) { const m = this.mgielka; m.classList.toggle('nagle', odRazu); m.dataset.noc = this.noc() ? '1' : ''; if (on) m.textContent = tekst; m.classList.toggle('on', on); }
  // ---------- otwieranie, podróż, zamykanie ----------
  poczatek(stan) { Object.assign(this, { on: true, stan, t: 0, pierwsza: null, fov0: FOV, wybrane: null, punkt: null, ped: [0, 0], pad: !!this.rodzaj(), wzn: 0, przelot: null, ja: this.gra() }); if (stan !== 'czeka') this.tlo?.(true); this.naKraj(SWOJ, true); this.trzyma.clear(); this.el.hidden = false; this.root.classList.add('mapuje'); this.rozmiar(); this.el.dataset.noc = this.noc() ? '1' : ''; this.el.classList.remove('gotowa'); this.el.style.setProperty('--a', 0); this.filtr(''); this.opisz(); this.kartuj(); }
  otworz() {
    if (this.on) return; document.exitPointerLock?.(); this.przygotuj(); this.poczatek('odlot'); this.od = { ...this.cale, poziom: this.POZIOM }; this.szczyt = this.od.d; this.wytycz(this.ja); this.szum(ODLOT, true);
    if (!this.lot) { this.stan = 'mgla'; this.mgla(true); }
  }
  // Przylot z drugiego kawałka mapy. `ekran`: zdjęcie z index.html (`__przelot`), które stoi od pierwszej chwili wczytywania strony. Gdy `gotowe()` zwróci true, przechodzi w obraz gry z tego samego ujęcia, a kamera zjeżdża do gracza.
  przylot(gotowe, nazwa = '', ekran = null) { if (this.on) return; this.poczatek('czeka'); const g = this.ja, K = KADR[SWOJ]; Object.assign(this, { gotowe, zegar: 0, szczyt: K.d, od: { ...K, y: 0, az: 0, bok: 0, poziom: this.teren(K.x, K.z) } }); this.wytycz(g); this.ekran = ekran; if (!ekran) this.mgla(true, nazwa, true); }
  get zaslona() { return this.stan === 'czeka' && !!this.ekran; }
  // Zdjęcie drugiego kawałka wczytuje się już przy wyborze miejsca; `mini` to jego miniatura, tło na czas, gdy nowa strona dekoduje duży plik.
  zapowiedz() { const pora = this.pora(); if (this.zdjecie?.pora === pora) return; const z = new Image(), q = (this.zdjecie = { pora, z, mini: null }); z.onload = () => { try { const c = document.createElement('canvas'); c.width = 64; c.height = 32; c.getContext('2d').drawImage(z, 0, 0, 64, 32); q.mini = c.toDataURL('image/jpeg', 0.7); } catch { /* bez miniatury widać przez chwilę samo tło */ } }; z.src = `/przelot/${DRUGI}-${pora}.webp`; }
  jedz() {
    const c = this.wybrane ?? this.punkt; if (this.stan !== 'mapa' || !c || c.poza) return; this.od = { ...this.widok }; this.t = 0; this.ped = [0, 0]; this.pierwsza = null; this.el.classList.remove('gotowa');
    if (c.obszar) { const K = KADR[DRUGI]; this.zapowiedz(); this.stan = 'wylot'; this.dalej = c; this.czas = 1.6 + Math.min(1.2, Math.hypot(K.x + DX - this.od.x, K.z + DZ - this.od.z) / 1600); this.szum(this.czas, false); return; }
    this.ladujDo(this.przenies(c));
  }
  ladujDo(g) { this.od.poziom = this.poziom; const L = Math.hypot(g.x - this.od.x, g.z - this.od.z); this.szczyt = Math.max(Math.min(this.od.d, 420), zakres(L * 0.6, 0, 900)); this.wytycz(g); this.stan = 'ladowanie'; this.t = 0; this.czas = LADOWANIE + Math.min(1, L / 900) * 0.8; this.szum(this.czas, false); }
  // Tor kamery między widokiem `od` a graczem `g`. Przy samym graczu poziom odniesienia to grunt pod nim.
  wytycz(g) { const P = (g.poziom = this.teren(g.x, g.z)); this.cel = g; this.lot = tor(g, this.od, (x, y, z) => this.nadGruntem(x, y + P - this.teren(x, z), z), this.tester(), this.szczyt); }
  zamknij() { if (this.stan === 'odlot') { this.stan = 'ladowanie'; this.t = 1 - this.t; this.czas = LADOWANIE; this.el.classList.remove('gotowa'); } else if (this.stan === 'mapa') { this.od = { ...this.widok }; this.pierwsza = null; this.ped = [0, 0]; this.el.classList.remove('gotowa'); this.ladujDo(this.gra()); } else if (this.stan === 'czeka') this.zegar = 1e3; }
  koniec(plynnie = true) { this.on = false; this.ekran?.zdejmij(); this.ekran = null; this.tlo?.(false); this.poziom = null; this.stan = null; this.el.hidden = true; this.root.classList.remove('mapuje'); this.mgla(false); this.zamknieta(plynnie); }
  // ---------- klatka ----------
  klatka(dt) {
    if (!this.on) return; dt = Math.min(dt, 0.05); this.zegar += dt; const v = this.widok; let a = 0; this.fov = FOV;
    if (this.stan === 'mgla') { if ((this.t += dt) > 0.42) { this.stan = 'mapa'; this.wMape(); this.mgla(false); } else return; }
    if (this.stan === 'odlot') {
      this.t = Math.min(1, this.t + dt / ODLOT); const u = 1 - this.t; this.lec(u, this.lot); a = 1 - gladko(0.02, 0.26, u); if (u < 0.2) this.el.classList.add('gotowa'); if (u <= 0) this.wMape();
    } else if (this.stan === 'mapa') { this.steruj(dt); a = 1; }
    else if (this.stan === 'wylot') {
      // Lot nad drugi kawałek mapy: kończy się dokładnie w ujęciu, z którego zrobiono jego zdjęcie.
      this.t = Math.min(1, this.t + dt / this.czas); const e = gladko(0, 1, this.t), O = this.od, K = KADR[DRUGI], c = this.dalej; Object.assign(v, O, { x: miedzy(O.x, K.x + DX, e), y: O.y * (1 - e), z: miedzy(O.z, K.z + DZ, e), d: Math.exp(miedzy(Math.log(O.d), Math.log(K.d), e)), el: miedzy(O.el, K.el, e), az: kat(O.az, 0, e), bok: O.bok * (1 - e) }); this.fov = miedzy(FOV, katKadru(this.W, this.H), e); a = 1 - gladko(0, 0.3, this.t);
      if (this.t >= 1 && (this.zdjecie.z.complete || (this.stoi = (this.stoi ?? 0) + dt) > 3)) { this.stan = 'wyjazd'; const lot = { kraj: DRUGI, okolica: KRAJE[DRUGI], nazwa: c.name, pora: this.zdjecie.pora, mini: this.zdjecie.mini, od: Date.now() }; this.ekran = window.__przelot(lot, 650); setTimeout(() => this.wyjedz(c, this.ja.deska, c.cel ? null : [c.x - DX, c.z - DZ], lot), 720); }
    } else if (this.stan === 'wyjazd') this.fov = katKadru(this.W, this.H, this.ekran.skala());
    else if (this.stan === 'czeka' || this.stan === 'odslona') {
      Object.assign(v, this.od); this.poziom = this.od.poziom; if (this.ekran) this.fov = katKadru(this.W, this.H, this.ekran.skala());
      if (this.stan === 'czeka') { if (this.zegar > 60 || (this.zegar > 0.6 && this.gotowe())) { this.stan = 'odslona'; this.t = 0; this.ekran?.zdejmij(ODSLONA * 1000); this.mgla(false); } }
      else if ((this.t += dt) >= (this.ekran ? ODSLONA : 0)) { this.ekran = null; this.fov0 = this.fov; this.stan = 'ladowanie'; this.t = 0; this.czas = LADOWANIE + 0.6 + Math.min(1, Math.hypot(this.cel.x - v.x, this.cel.z - v.z) / 900) * 0.8; this.szum(this.czas, false); }
    }
    else if (this.stan === 'ladowanie') {
      this.t += dt / this.czas; const u = Math.min(1, this.t); this.lec(u, this.lot ?? { nisko: 1.2, stromo: 1.4 }); a = 1 - gladko(0, 0.16, u); if (!this.lot && u > 0.6) this.mgla(true); if (u >= 1 || (!this.lot && u > 0.78)) return this.koniec(!!this.lot);
    }
    v.s = skala(this.H, v.d, this.fov); this.oko.ustaw(v, this.fov); if (a !== this.krycie) this.el.style.setProperty('--a', (this.krycie = a)); if (a > 0) this.nakladka();
  }
  lec(u, lot) { droga(u, this.od, this.cel, lot, this.szczyt, this.widok); this.poziom = this.widok.poziom; this.pole(u); }
  pole(u) { this.fov = miedzy(this.fov0, this.gracza ?? 70, gladko(0.45, 0.95, u)); }
  wMape() { this.stan = 'mapa'; const o = this.od; Object.assign(this.widok, o); this.poziom = this.POZIOM; Object.assign(this.do, { x: o.x, z: o.z, s: skala(this.H, o.d), az: o.az, po: 0 }); this.wzn = 0; this.el.classList.add('gotowa'); }
  // Ustawia kamerę gry. Na początku odlotu miesza ją z tym, co gracz widział.
  kamera(camera) {
    if (this.stan === 'mgla') return; if (!this.pierwsza) { this.pierwsza = { p: camera.position.clone(), q: camera.quaternion.clone(), fov: camera.fov }; if (this.stan === 'odlot') this.gracza = camera.fov; }
    const o = this.oko, f = this.pierwsza, e = this.stan === 'odlot' ? 1 - gladko(0, 0.26, this.t) : 0; camera.position.set(o.x, o.y, o.z); camera.rotation.set(-o.el, o.az, 0); if (e > 0) { camera.position.lerp(f.p, e); camera.quaternion.slerp(f.q, e); }
    if (Math.abs(camera.fov - this.fov) > 0.02) { camera.fov = this.fov; camera.updateProjectionMatrix(); }
  }
  steruj(dt) {
    const T = this.trzyma, w = (...c) => (c.some((q) => T.has(q)) ? 1 : 0), P = this.galka ?? [0, 0, 0, 0, 0], x = w('ArrowRight', 'KeyD') - w('ArrowLeft', 'KeyA') || P[0], y = w('ArrowDown', 'KeyS') - w('ArrowUp', 'KeyW') || P[1], z = w('Equal', 'NumpadAdd', 'KeyE') - w('Minus', 'NumpadSubtract', 'KeyQ') || P[2], ob = w('KeyC') - w('KeyZ') || P[3], po = w('KeyR') - w('KeyF') || P[4], D = this.do, v = this.widok; if (this.przelot) { if (x || y || z || ob || po) this.przelot = null; else this.leci(dt); }
    { const tu = Math.hypot(v.x - this.cale.x, v.z - this.cale.z), tam = Math.hypot(v.x - this.cale2.x, v.z - this.cale2.z); if (!this.przelot && Math.abs(tu - tam) > 120) this.naKraj(tu < tam ? SWOJ : DRUGI); }
    if (x || y) { const k = (780 * dt) / v.s, c = Math.cos(v.az), s = Math.sin(v.az); this.przesun((x * c + y * s) * k, (y * c - x * s) * k); this.pad = true; this.cicho = 0; } if (ob || po) this.obroc(ob * 1.5 * dt, po * 0.8 * dt); if (z) this.zoom(Math.exp(z * 1.7 * dt)); if (Math.hypot(...this.ped) * v.s > 8) { this.przesun(this.ped[0] * dt, this.ped[1] * dt, true); const h = Math.exp(-dt * 4.5); this.ped = [this.ped[0] * h, this.ped[1] * h]; }
    // Po puszczeniu gałki mapa dosuwa się do najbliższego miejsca pod celownikiem.
    if (this.pad && !this.przelot) { if (!x && !y && (this.cicho = (this.cicho ?? 0) + dt) > 0.12 && !this.dosuniete) { const m = this.pod(46); if (m) { D.x = m.x; D.z = m.z; } this.dosuniete = true; } if (x || y) this.dosuniete = false; const m = this.pod(24); if (m) this.wybierz(m); else if (!this.punkt || Math.hypot(this.punkt.x - D.x, this.punkt.z - D.z) > 1 || this.wybrane) this.postaw(D.x, D.z); }
    const r = 1 - Math.exp(-dt * ((this.wolno = Math.max(0, (this.wolno ?? 0) - dt)) > 0 ? 4 : 13)); v.x += (D.x - v.x) * r; v.z += (D.z - v.z) * r; v.y += (this.grunt(v.x, v.z) - v.y) * r; v.s = skala(this.H, v.d); v.s *= (D.s / v.s) ** r; v.d = odleglosc(this.H, v.s); v.az += (D.az - v.az) * r; v.bok += (this.cale.bok - v.bok) * r;
    this.po = (this.po ?? 0) + (D.po - (this.po ?? 0)) * r; v.el = zakres(pochylenie(v.s, this.cale.s) + this.po + this.podnies(dt), 0.42, 1.54); this.kompas.style.transform = `rotate(${v.az}rad)`;
  }
  // ---------- dwa kawałki mapy ----------
  // Który kawałek ogląda kamera: zakładka na dole i kolejność listy idą za nią.
  naKraj(k, odRazu = false) { if (this.kraj === k && !odRazu) return; this.kraj = k; this.el.querySelectorAll('.kraje button').forEach((b) => { const on = b.dataset.kraj === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); if (!odRazu) this.filtr(this.typ); }
  przelec(k = this.kraj === SWOJ ? DRUGI : SWOJ) {
    if (this.stan !== 'mapa') return; const c = k === SWOJ ? this.cale : this.cale2, v = this.widok, L = Math.hypot(c.x - v.x, c.z - v.z); this.wybrane = this.punkt = null; this.ped = [0, 0]; this.naKraj(k); this.kartuj(); this.dosuniete = true; this.do.po = 0; this.do.az = Math.round(this.do.az / (2 * PI)) * 2 * PI;
    this.przelot = { od: { ...v }, c, t: 0, czas: 1.1 + Math.min(1.5, L / 1300), gora: gladko(200, 1600, L) * 0.42 }; this.szum(this.przelot.czas, true);
  }
  // Klatka przelotu: kamera wznosi się, leci łukiem i schodzi nad drugim kawałkiem.
  leci(dt) { const P = this.przelot, D = this.do, v = this.widok, u = (P.t = Math.min(1, P.t + dt / P.czas)), e = gladko(0, 1, u), s0 = skala(this.H, P.od.d); v.x = D.x = miedzy(P.od.x, P.c.x, e); v.z = D.z = miedzy(P.od.z, P.c.z, e); D.s = Math.exp(miedzy(Math.log(s0), Math.log(P.c.s), e) - P.gora * Math.sin(PI * u)); v.d = odleglosc(this.H, D.s); if (u >= 1) this.przelot = null; }
  // Blisko ziemi wieżowiec mógłby stanąć między kamerą a miastem: wtedy patrzymy bardziej z góry. Zwraca dodatkowe uniesienie.
  podnies(dt) {
    const v = this.widok, el0 = zakres(pochylenie(v.s, this.cale.s) + this.po, 0.42, 1.54), o = this.tester(); let chce = 0;
    if (v.s > 0.9) for (let e = el0; e < 1.54; e += 0.07) { o.ustaw({ ...v, el: e }); let ok = true; for (let t = 0.34; t < 1.02 && ok; t += 0.06) { const x = v.x + (o.x - v.x) * t, y = v.y + (o.y - v.y) * t, z = v.z + (o.z - v.z) * t; ok = this.wolne(x, y, z); } for (const [a, b] of [[6, 0], [-6, 0], [0, 6], [0, -6]]) ok &&= this.wolne(o.x + a, o.y, o.z + b); if (ok) { chce = e - el0; break; } chce = 1.54 - el0; }
    return (this.wzn += (chce - this.wzn) * (1 - Math.exp(-dt * 5)));
  }
  przesun(dx, dz, odRazu = false) { if (dx || dz) this.przelot = null; const D = this.do, B = this.zasieg, x = zakres(D.x + dx, B.minX, B.maxX), z = zakres(D.z + dz, B.minZ, B.maxZ); if (odRazu) { this.widok.x += x - D.x; this.widok.z += z - D.z; } D.x = x; D.z = z; }
  zoom(k, x, z, odRazu = false) { this.przelot = null; const D = this.do, s = zakres(D.s * k, this.najdalej, 8), v = this.widok; if (x !== undefined) { const f = 1 - D.s / s, m = 500 / v.s; D.x += zakres((x - D.x) * f, -m, m); D.z += zakres((z - D.z) * f, -m, m); } D.s = s; this.przesun(0, 0); if (odRazu) this.wolno = 0; }
  obroc(a, b, odRazu = false) { const D = this.do; D.az += a; D.po = zakres(D.po + b, -0.5, 0.6); if (odRazu) this.wolno = 0; }
  polnoc() { const D = this.do; D.az = Math.round(D.az / (2 * PI)) * 2 * PI; D.po = 0; this.wolno = 0.7; }
  pokazMnie() { const g = this.gra(); Object.assign(this.do, { x: g.x, z: g.z, s: Math.max(this.do.s, 1.6) }); this.wolno = 0.7; this.ped = [0, 0]; }
  mysz() { if (this.pad) { this.pad = false; this.opisz(); } }
  naZiemi(px, py) { return this.oko.ziemia(px, py, this.widok.y); }
  // Co widać pod pikselem: dach, ściana albo ziemia. Idzie po promieniu od góry, więc trafia w to, co jest z przodu.
  traf(px, py) { const o = this.oko, p = o.promien(px, py); if (p[1] > -0.02) return [...this.naZiemi(px, py), this.widok.y]; for (let y = Math.min(o.y, this.widok.y + 330); y > this.widok.y - 40; y -= 2) { const t = (y - o.y) / p[1], x = o.x + p[0] * t, z = o.z + p[2] * t; if (y <= this.grunt(x, z)) return [x, z, this.grunt(x, z)]; if (!this.wolne(x, y, z)) return [x, z, y]; } return [...this.naZiemi(px, py), this.widok.y]; }
  naEkran(x, z, y = this.grunt(x, z)) { return this.oko.rzut(x, y, z); }
  blisko(px, py, r) { let best = null, d = r; for (const m of this.widoczne) { if (!m.wid) continue; const q = Math.hypot(m.sx - px, m.sy - py); if (q < d) { d = q; best = m; } } return best; }
  // Miejsce, którego punkt na ziemi leży pod celownikiem pada.
  pod(r) { let best = null, d = r; for (const m of this.widoczne) { const [x, y] = this.naEkran(m.x, m.z), q = Math.hypot(x - this.sx, y - this.H / 2); if (q < d) { d = q; best = m; } } return best; }
  wskaz(px, py) { const m = this.blisko(px, py, 22) ?? this.podNapisem(px, py); if (m?.kraj) this.przelec(m.kraj); else if (m) this.wybierz(m); else this.postaw(...this.traf(px, py)); }
  podNapisem(px, py) { return this.pudla?.find((q) => px > q[0] && px < q[2] && py > q[1] && py < q[3])?.[4] ?? null; }
  wybierz(m, jedz = false) { if (jedz) { this.przelot = null; const B = this.zasieg; Object.assign(this.do, { x: zakres(m.x, B.minX, B.maxX), z: zakres(m.z, B.minZ, B.maxZ), s: this.zmiesc(m, Math.max(this.do.s, 1.7)) }); if (Math.hypot(m.x - this.widok.x, m.z - this.widok.z) > 1100) this.przelot = { od: { ...this.widok }, c: { x: m.x, z: m.z, s: this.do.s }, t: 0, czas: 2, gora: 0.7 }; this.wolno = 0.8; this.ped = [0, 0]; } if (this.wybrane === m) return; this.wybrane = m; this.punkt = null; this.stuk = this.zegar; this.kartuj(); }
  // Wysoki budynek oglądamy z takiej odległości, żeby jego pinezka mieściła się na ekranie.
  zmiesc(m, s) { const o = this.tester(), D = this.do, h = this.czubek(m); for (; s > this.cale.s; s *= 0.94) { o.ustaw({ x: m.x, y: this.grunt(m.x, m.z), z: m.z, d: odleglosc(this.H, s), el: zakres(pochylenie(s, this.cale.s) + D.po, 0.42, 1.54), az: D.az, bok: 0 }); const [, y, w] = o.rzut(m.x, h, m.z); if (w > 20 && y > 130) break; } return s; }
  postaw(x, z, y = this.grunt(x, z)) { const tam = w(G2, x, z, 6), poza = !tam && !w(this.B, x, z, 2); this.wybrane = null; this.punkt = { x, z, y, poza, ...(tam ? { obszar: DRUGI } : {}), name: poza ? 'Tu nie da się wejść' : tam ? KRAJE[DRUGI] : this.ulica(x, z) || 'Punkt na mapie', opis: poza ? 'Wybierz miejsce wewnątrz granicy' : 'Dowolny punkt' }; if (!this.pad) this.stuk = this.zegar; this.kartuj(); }
  filtr(k) { this.typ = k; this.widoczne = this.miejsca.filter((m) => pasuje(k, m.typ) && !m.znika?.()); const tu = (m) => (m.obszar ?? SWOJ) === this.kraj; this.widoczne = [...this.widoczne.filter(tu), ...this.widoczne.filter((m) => !tu(m))]; this.el.querySelectorAll('nav button').forEach((b) => b.classList.toggle('on', b.dataset.typ === k)); const g = this.gra(); this.lista.innerHTML = this.widoczne.map((m, i) => `${!tu(m) && (!i || tu(this.widoczne[i - 1])) ? `<li class="kraj">${KRAJE[m.obszar ?? SWOJ]}</li>` : ''}<li><button data-id="${esc(m.id)}"><i style="--b:${BARWA[m.typ]}"><svg viewBox="-8 -8 16 16"><path d="${ZNAK[m.typ]}" fill="${RYSUNEK[m.typ] ?? '#fff'}" fill-rule="evenodd"/></svg></i><span><b>${esc(m.name)}</b><small>${esc(m.opis)}</small></span><em>${metry(Math.hypot(m.x - g.x, m.z - g.z))}</em></button></li>`).join(''); this.lista.scrollTop = 0; if (this.wybrane && !this.widoczne.includes(this.wybrane)) { this.wybrane = null; } this.kartuj(); }
  kartuj() {
    const c = this.wybrane ?? this.punkt, K = this.karta; K.hidden = !c; if (c?.obszar) this.zapowiedz(); this.lista.querySelectorAll('button').forEach((b) => { const on = b.dataset.id === this.wybrane?.id; if (on && !b.classList.contains('on')) b.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); b.classList.toggle('on', on); }); if (!c) return; const g = this.gra(), d = metry(Math.hypot(c.x - g.x, c.z - g.z)), html = `<svg viewBox="-8 -8 16 16"><path d="${ZNAK[c.typ] ?? 'M0-6A4.5 4.5 0 0 1 4.5-1.5C4.5 2 0 6.5 0 6.5S-4.5 2-4.5-1.5A4.5 4.5 0 0 1 0-6ZM0-3.2A1.7 1.7 0 1 0 0 .2 1.7 1.7 0 0 0 0-3.2Z'}" fill="${RYSUNEK[c.typ] ?? '#fff'}" fill-rule="evenodd"/></svg>`;
    const i = K.querySelector('i'); i.style.setProperty('--b', BARWA[c.typ] ?? '#c8432b'); if (i.innerHTML !== html) i.innerHTML = html; K.querySelector('b').textContent = c.name; K.querySelector('span').textContent = c.poza ? c.opis : `${c.opis}, ${d}`; const b = K.querySelector('.jedz'); b.disabled = !!c.poza; b.textContent = naDesce(c.typ) ? 'Jedź tam' : 'Przenieś się';
  }
  opisz() { const r = this.rodzaj(); this.krzyzyk.hidden = !this.pad; this.podp.textContent = r && this.pad ? `Lewa gałka: przesuwanie, prawa: obrót, spusty: zbliżenie, krzyżak: następne miejsce, ${nameOf(r, B.Y)}: Centrum / Stare Miasto, ${nameOf(r, B.A)}: przenieś się, ${nameOf(r, B.B)}: wróć` : 'Przeciągnij: przesuwanie, prawy przycisk myszy: obrót, kółko: zbliżenie, klik: wybór miejsca, M: Centrum / Stare Miasto, Enter: przenieś się, Esc: wróć'; }
  // ---------- wejście ----------
  klawisz(e) { const c = e.code; if (/^F\d/.test(c)) return false; if (c === 'Escape' || c === 'Backspace' || c === 'KeyP') { if (!e.repeat) this.zamknij(); } else if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') { if (!e.repeat) this.jedz(); } else if (c === 'Tab') this.nastepne(e.shiftKey ? -1 : 1); else if (c === 'KeyM') { if (!e.repeat) this.przelec(); } else { this.trzyma.add(c); if (/^(Arrow|Key[WASD])/.test(c) && !this.pad) { this.pad = true; this.opisz(); } } return true; }
  zPada(p) { const m = (v) => (Math.abs(v) < 0.12 ? 0 : v * Math.abs(v)); this.galka = [m(p.lx), -m(p.ly), p.value(B.RT) - p.value(B.LT), m(p.rx), m(p.ry)]; if (p.hit(B.R3)) this.polnoc(); if (p.hit(B.Y)) this.przelec(); if (p.any && !this.pad) { this.pad = true; this.opisz(); } if (p.hit(B.RIGHT) || p.hit(B.DOWN)) this.nastepne(1); if (p.hit(B.LEFT) || p.hit(B.UP)) this.nastepne(-1); if (p.hit(B.LB) || p.hit(B.RB)) { const i = TYPY.findIndex(([k]) => k === this.typ); this.filtr(TYPY[(i + (p.hit(B.RB) ? 1 : -1) + TYPY.length) % TYPY.length][0]); } if (p.hit(B.A)) this.jedz(); else if (p.hit(B.B)) this.zamknij(); }
  nastepne(d) { if (this.stan !== 'mapa') return; const L = this.widoczne, i = L.indexOf(this.wybrane); this.wybierz(L[(i + d + L.length) % L.length] ?? L[0], true); this.dosuniete = true; }
  // ---------- rysowanie nad obrazem gry ----------
  nakladka() {
    const { d, W, H, widok: v, B: Q, oko } = this, g = this.plotno.getContext('2d'), t = this.zegar, gotowa = this.stan === 'mapa'; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); g.lineJoin = g.lineCap = 'round'; g.textBaseline = 'middle';
    this.granica(g, t, this.B, zamek ? 24 : 1); this.granica(g, t, G2, zamek ? 8 : 1);
    const M = this.misja(); if (M?.cel) this.droga(g, M, t);
    const zaj = [], wolne = (x0, y0, x1, y1) => { for (const q of zaj) if (x0 < q[2] && x1 > q[0] && y0 < q[3] && y1 > q[1]) return false; zaj.push([x0, y0, x1, y1]); return true; };
    const tytuly = this.tytuly(g, zaj); // miejsce na duże nazwy jest zajęte, zanim staną podpisy
    // Pinezka stoi na nóżce o stałej długości: w budynku wyrasta z dachu, gdzie indziej z ziemi.
    for (const m of this.widoczne) { const [x, y, q] = this.naEkran(m.x, m.z, this.czubek(m)); m.nx = x; m.ny = y; m.sx = x; m.sy = y - (m === this.wybrane ? (zadanie(m) ? 44 : 34) : zadanie(m) ? 33 : naDesce(m.typ) ? 16 : 24); m.wid = q > 4 && x > -20 && y > -20 && x < W + 20 && y < H + 60; const b = zadanie(m) ? 20 : 13; if (m.wid) zaj.push([m.sx - b, m.sy - b, m.sx + b, m.sy + b]); }
    // podpisy miejsc: najpierw ważniejsze
    const pudla = (this.pudla = [...tytuly.map((q) => q.pudlo)]), L = [...this.widoczne].sort((a, b) => (b === this.wybrane) - (a === this.wybrane) || b.waga - a.waga), prog = v.s > 2.4 ? 0 : v.s > 1.5 ? 2.5 : v.s > 0.95 ? 3.5 : 5.5; g.textAlign = 'left';
    for (const m of L) { m.pod = false; if (!m.wid || (m !== this.wybrane && m.waga < prog && !this.typ)) continue; g.font = `600 ${m.waga > 6 ? 13.5 : 12.5}px ${PISMO}`; const w = (m.w ??= g.measureText(m.name).width); const od = (m === this.wybrane ? 22 : 17) + (zadanie(m) ? 8 : 0); for (const [x0, y0] of [[m.sx + od, m.sy - 9], [m.sx - od - w, m.sy - 9], [m.sx - w / 2, m.sy - (zadanie(m) ? 40 : 32)]]) if (x0 + w < W - 8 && x0 > 8 && wolne(x0 - 2, y0, x0 + w + 2, y0 + 18)) { m.pod = [x0, y0 + 9]; pudla.push([x0 - 4, y0 - 2, x0 + w + 4, y0 + 20, m]); break; } }
    this.ulice(g, wolne);
    const j = gotowa ? (this.ja = this.gra()) : this.ja, cel = this.wybrane ?? this.punkt; if (cel && !cel.poza && gotowa) this.luk(g, j, cel, t); this.gracz(g, j, t);
    const hov = this.kursor && !this.pad && gotowa ? this.blisko(...this.kursor, 18) ?? this.podNapisem(...this.kursor) : null; this.plotno.style.cursor = hov ? 'pointer' : ''; g.textAlign = 'left';
    for (const m of L.reverse()) {
      if (!m.wid) continue; const wyb = m === this.wybrane, chce = wyb ? 1.45 : m === hov ? 1.18 : m.waga < 3 && !this.typ && v.s < 1.5 ? 0.68 : 1; /* spotów jest dużo, więc na całej mapie są mniejsze od miejsc */ m.r = miedzy(m.r ?? 0.4, chce, 0.22); const kz = m.r * (zadanie(m) ? miedzy(1.35, 1.65, gladko(0.7, 1.6, v.s)) : 1), r = 11 * kz;
      g.strokeStyle = '#0006'; g.lineWidth = 4; g.beginPath(); g.moveTo(m.nx, m.ny); g.lineTo(m.sx, m.sy); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(m.nx, m.ny, 2.4, 0, 7); g.fill();
      g.save(); g.translate(m.sx, m.sy); g.shadowColor = '#0009'; g.shadowBlur = 7; g.shadowOffsetY = 2; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = '#fff'; g.fill(); g.shadowColor = '#0000'; g.beginPath(); g.arc(0, 0, r - 1.8, 0, 7); g.fillStyle = BARWA[m.typ]; g.fill(); g.scale(kz * 0.92, kz * 0.92); g.fillStyle = RYSUNEK[m.typ] ?? '#fff'; g.fill((this.znaki ??= {})[m.typ] ??= new Path2D(ZNAK[m.typ]), 'evenodd'); g.restore();
      if (m.pod) { g.font = `600 ${m.waga > 6 ? 13.5 : 12.5}px ${PISMO}`; g.lineWidth = 4; g.strokeStyle = HALO; g.strokeText(m.name, ...m.pod); g.fillStyle = NAPIS; g.fillText(m.name, ...m.pod); }
    }
    for (const q of tytuly) q.rysuj(); if (M?.cel) this.meta(g, M.cel);
    if (this.punkt && gotowa && !this.pad) { const [x, y0, w] = oko.rzut(this.punkt.x, this.punkt.y, this.punkt.z), q = Math.min(1, (t - (this.stuk ?? 0)) / 0.35), y = y0 - (1 - q) * (1 - q) * 40; if (w > 4) { g.save(); g.fillStyle = '#0006'; g.beginPath(); g.ellipse(x, y0, 7 * q, 3 * q, 0, 0, 7); g.fill(); g.translate(x, y); g.scale(2.3, 2.3); g.shadowColor = '#0008'; g.shadowBlur = 8; g.fillStyle = this.punkt.poza ? '#8a8f99' : '#e0432b'; g.beginPath(); g.arc(0, -10, 5.4, PI * 0.86, PI * 0.14); g.lineTo(0, 0); g.closePath(); g.fill(); g.shadowColor = '#0000'; g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -10, 2, 0, 7); g.fill(); g.restore(); } }
  }
  // Granica mapy: świetlna kurtyna nad ziemią i linia u jej stóp. Odcinki przycinamy do przestrzeni przed kamerą.
  granica(g, t, { minX, minZ, maxX, maxZ }, n) {
    const o = this.oko, R = [[minX, minZ], [maxX, minZ], [maxX, maxZ], [minX, maxZ]], h = 34; g.font = `700 11px ${PISMO}`; g.textAlign = 'center';
    for (let i = 0; i < 4; i++) {
      const [ax, az] = R[i], [bx, bz] = R[(i + 1) % 4], wa = o.rzut(ax, 0, az)[2], wb = o.rzut(bx, 0, bz)[2]; if (wa < 20 && wb < 20) continue; const ka = wa < 20 ? (20 - wa) / (wb - wa) : 0, kb = wb < 20 ? (20 - wa) / (wb - wa) : 1, dol = [], gora = [];
      for (let k = 0; k <= n; k++) { const e = miedzy(ka, kb, k / n), x = miedzy(ax, bx, e), z = miedzy(az, bz, e), y = this.grunt(x, z); dol.push(o.rzut(x, y, z)); gora.push(o.rzut(x, y + h, z)); }
      const m = n >> 1, [d0, g0] = [dol[m], gora[m]], G = g.createLinearGradient(d0[0], d0[1], g0[0], g0[1]); G.addColorStop(0, `rgba(255, 122, 77, ${miedzy(0.42, 0.2, gladko(0.8, 3, this.widok.s))})`); G.addColorStop(1, '#ff7a4d00'); g.fillStyle = G; g.beginPath(); dol.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); gora.reverse().forEach((p) => g.lineTo(p[0], p[1])); g.closePath(); g.fill();
      g.beginPath(); dol.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.strokeStyle = '#ff7a4d44'; g.lineWidth = 8; g.stroke(); g.strokeStyle = GRANICA; g.lineWidth = 2.2; g.setLineDash([12, 7]); g.lineDashOffset = -t * 6; g.stroke(); g.setLineDash([]);
      const a = dol[0], b = dol[n], sr = i ? 0.5 : 0.24, sx = miedzy(a[0], b[0], sr), sy = miedzy(a[1], b[1], sr); let kt = Math.atan2(b[1] - a[1], b[0] - a[0]); if (Math.abs(kt) > PI / 2) kt += PI; g.save(); g.translate(sx, sy); g.rotate(kt); g.letterSpacing = '2px'; const qx = miedzy(ax, bx, sr) + (i === 1 ? 30 : i === 3 ? -30 : 0), qz = miedzy(az, bz, sr) + (i === 2 ? 30 : i === 0 ? -30 : 0), dl = (Math.cos(kt) * (o.rzut(qx, this.grunt(qx, qz), qz)[1] - sy) > 0 ? 1 : -1) * 13; g.lineWidth = 3.5; g.strokeStyle = HALO; g.strokeText('GRANICA MAPY', 0, dl); g.fillStyle = '#ffb396'; g.fillText('GRANICA MAPY', 0, dl); g.letterSpacing = '0px'; g.restore();
    }
  }
  // Duże nazwy obu kawałków, gdy widać je z daleka. Kawałek poza ekranem ma znacznik na jego skraju: strzałka, nazwa i odległość, do kliknięcia.
  tytuly(g, zaj) {
    const o = this.oko, { W, H, widok: v } = this, L = this.lewy + 30, out = [];
    const oba = [[SWOJ, this.B], [DRUGI, G2]].map(([k, B]) => { const [x, y, q] = o.rzut((B.minX + B.maxX) / 2, 0, (B.minZ + B.maxZ) / 2); return { k, B, w: q > 10 && x > L && x < W && y > 40 && y < H }; });
    for (const { k, B, w } of oba) {
      const n = KRAJE[k], c = k === SWOJ ? this.cale : this.cale2;
      if (oba[0].w && oba[1].w) {
        const z = B.minZ - 40, x0 = (B.minX + B.maxX) / 2, [x, y] = o.rzut(x0, this.grunt(x0, z), z); g.font = `800 27px ${PISMO}`; const w2 = g.measureText(n).width / 2, yy = Math.max(84, y - 22), p = [x - w2 - 8, yy - 18, x + w2 + 8, yy + 18]; zaj.push(p);
        out.push({ pudlo: [...p, { kraj: k }], rysuj: () => { g.font = `800 27px ${PISMO}`; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = HALO; g.strokeText(n, x, yy); g.fillStyle = '#ffd9c8'; g.fillText(n, x, yy); g.textAlign = 'left'; } });
      } else if (!w && k !== this.kraj && this.stan === 'mapa') {
        const dx = c.x - v.x, dz = c.z - v.z, ca = Math.cos(v.az), sa = Math.sin(v.az), a = Math.atan2(dx * sa + dz * ca, dx * ca - dz * sa), tx = `${n}, ${metry(Math.hypot(dx, dz))}`; g.font = `700 15px ${PISMO}`; const sz = g.measureText(tx).width + 52, x0 = L + sz / 2, x1 = W - 90 - sz / 2, y0 = 78, y1 = H - 192, cx = this.sx, cy = H / 2, ux = Math.cos(a), uy = Math.sin(a), e = Math.min(ux > 0 ? (x1 - cx) / ux : ux < 0 ? (x0 - cx) / ux : 1e9, uy > 0 ? (y1 - cy) / uy : uy < 0 ? (y0 - cy) / uy : 1e9), x = cx + ux * e - sz / 2, y = cy + uy * e, p = [x, y - 19, x + sz, y + 19]; zaj.push(p);
        out.push({ pudlo: [...p, { kraj: k }], rysuj: () => { g.save(); g.shadowColor = '#0008'; g.shadowBlur = 10; g.shadowOffsetY = 3; g.fillStyle = '#d24a24'; g.beginPath(); g.roundRect(x, y - 19, sz, 38, 19); g.fill(); g.restore(); g.font = `700 15px ${PISMO}`; g.textAlign = 'left'; g.fillStyle = '#fff'; g.fillText(tx, x + 38, y + 1); g.save(); g.translate(x + 21, y); g.rotate(a); g.beginPath(); g.moveTo(8, 0); g.lineTo(-5, -6); g.lineTo(-2, 0); g.lineTo(-5, 6); g.closePath(); g.fill(); g.restore(); } });
      }
    }
    return out;
  }
  // Nazwy ulic leżą wzdłuż jezdni. Nazwa znika, gdy jezdnię zasłania budynek; co klatkę sprawdzamy tylko kilka.
  ulice(g, wolne) {
    const { W, H, widok: v, oko: o } = this, N = this.napisy; g.textAlign = 'center';
    for (let i = 0; i < 9 && N.length; i++) { const u = N[(this.nr = ((this.nr ?? 0) + 1) % N.length)], y0 = this.grunt(u.x, u.z) + 1; let zasl = 0; for (let y = 4; y < 150 && y < o.y - y0; y += y < 40 ? 6 : 18) { const t = y / (o.y - y0); if (!this.wolne(u.x + (o.x - u.x) * t, y0 + y, u.z + (o.z - u.z) * t)) { zasl = 1; break; } } u.zasl = zasl; }
    for (const u of N) {
      u.al = miedzy(u.al ?? 0, u.zasl ? 0 : 1, 0.12); if (u.al < 0.04 || (u.w < 7 && v.s < 1.5) || (u.w < 12 && v.s < 0.8)) continue; const y0 = this.grunt(u.x, u.z), [x, y, q] = o.rzut(u.x, y0, u.z); if (q < 8 || x < -60 || y < -60 || x > W + 60 || y > H + 60) continue;
      const [x2, y2] = o.rzut(u.x + Math.cos(u.a) * 6, y0, u.z + Math.sin(u.a) * 6); let a = Math.atan2(y2 - y, x2 - x); if (a > PI / 2) a -= PI; else if (a <= -PI / 2) a += PI; const r = zakres(9.5 + (o.f / q) * 1.4, 9, 15); g.font = `600 ${r.toFixed(1)}px ${PISMO}`; const w = (u.m ??= g.measureText(u.n).width / r) * r, dx = (Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * r) / 2 + 3, dy = (Math.abs(Math.sin(a)) * w + Math.abs(Math.cos(a)) * r) / 2 + 3; if (!wolne(x - dx, y - dy, x + dx, y + dy)) continue;
      g.save(); g.globalAlpha = u.al; g.translate(x, y); g.rotate(a); g.lineWidth = 3.4; g.strokeStyle = HALO; g.strokeText(u.n, 0, 0.5); g.fillStyle = '#f3ece2'; g.fillText(u.n, 0, 0.5); g.restore();
    }
  }
  // Łuk w powietrzu od gracza do celu i jego cień na ziemi.
  luk(g, j, c, t) {
    const o = this.oko, D = Math.hypot(c.x - j.x, c.z - j.z); if (D * this.widok.s < 30) return; const y0 = Math.max(j.y, 0) + this.grunt(j.x, j.z), y1 = c.y ?? this.czubek(c), h = Math.min(260, D * 0.3), linia = (w) => { g.beginPath(); let pisze = false; for (let i = 0; i <= 28; i++) { const e = i / 28, p = o.rzut(miedzy(j.x, c.x, e), miedzy(y0, y1, e) * w + 4 * e * (1 - e) * h * w, miedzy(j.z, c.z, e)); if (p[2] < 4) { pisze = false; continue; } pisze ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); pisze = true; } };
    linia(0); g.lineWidth = 5; g.strokeStyle = '#0000003d'; g.stroke(); linia(1); g.lineWidth = 7; g.strokeStyle = '#fffc'; g.stroke(); g.lineWidth = 3.6; g.strokeStyle = '#2f7bf6'; g.setLineDash([1, 9]); g.lineDashOffset = -t * 26; g.stroke(); g.setLineDash([]);
  }
  // Misja w toku: droga chodnikami leży na ziemi, a okolica celu to koło. Kawałki za kamerą pomijamy.
  naZiemie(g, l) { const o = this.oko; let pisze = false; g.beginPath(); for (const [x, z] of l) { const [a, b, q] = o.rzut(x, this.grunt(x, z), z); if (q < 4) { pisze = false; continue; } pisze ? g.lineTo(a, b) : g.moveTo(a, b); pisze = true; } }
  droga(g, { cel, droga }, t) {
    if (cel.r) { const kolo = (r) => this.naZiemie(g, Array.from({ length: 49 }, (_, i) => [cel.x + Math.cos((i / 24) * PI) * r, cel.z + Math.sin((i / 24) * PI) * r])), p = (t * 0.45) % 1; kolo(cel.r); g.fillStyle = '#ffb8004d'; g.fill(); g.lineWidth = 2.6; g.strokeStyle = '#ffb800'; g.setLineDash([9, 6]); g.stroke(); g.setLineDash([]); kolo(cel.r * (1 + p * 0.5)); g.globalAlpha = 1 - p; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1; }
    if (droga?.length > 1) { this.naZiemie(g, droga); g.lineWidth = 9; g.strokeStyle = '#fff'; g.stroke(); g.lineWidth = 5.6; g.strokeStyle = '#0a84ff'; g.stroke(); g.lineWidth = 2; g.strokeStyle = '#ffffffb0'; g.setLineDash([2, 12]); g.lineDashOffset = -t * 22; g.stroke(); g.setLineDash([]); }
  }
  meta(g, cel) {
    const [x, y, q] = this.oko.rzut(cel.x, this.grunt(cel.x, cel.z), cel.z); if (q < 4) return; const sy = y - (cel.r ? 0 : 24); g.save(); if (!cel.r) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x, sy); g.stroke(); } g.translate(x, sy); g.shadowColor = '#0009'; g.shadowBlur = 7; g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 14, 0, 7); g.fill(); g.shadowColor = '#0000'; g.fillStyle = '#ff9f0a'; g.beginPath(); g.arc(0, 0, 11.8, 0, 7); g.fill(); g.fillStyle = '#fff';
    if (cel.r) { g.scale(1.15, 1.15); g.fill((this.lupa ??= new Path2D(ZNAK_SZUKAJ)), 'evenodd'); } else { g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * PI) / 5 - PI / 2, r = i % 2 ? 3 : 7; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); } g.restore();
    if (cel.nazwa) { g.font = `700 13.5px ${PISMO}`; g.textAlign = 'center'; g.lineWidth = 4.5; g.strokeStyle = HALO; g.strokeText(cel.nazwa, x, sy - 26); g.fillStyle = '#ffdc8a'; g.fillText(cel.nazwa, x, sy - 26); g.textAlign = 'left'; }
  }
  // Gracz: stożek widoku i puls leżą na ziemi, kropka zawsze jest okrągła.
  gracz(g, j, t) {
    const o = this.oko, y = Math.max(j.y, 0) + this.grunt(j.x, j.z), [x, sy, q] = o.rzut(j.x, y, j.z); if (q < 4) return; const [ax, ay] = o.rzut(j.x + 1, y, j.z), [bx, by] = o.rzut(j.x, y, j.z + 1), k = q / o.f, p = (t * 0.6) % 1;
    g.save(); g.transform((ax - x) * k, (ay - sy) * k, (bx - x) * k, (by - sy) * k, x, sy); g.globalAlpha = 1 - p; g.fillStyle = '#2f7bf677'; g.beginPath(); g.arc(0, 0, 12 + p * 32, 0, 7); g.fill(); g.globalAlpha = 1; g.rotate(-j.yaw); const G = g.createRadialGradient(0, 0, 6, 0, 0, 60); G.addColorStop(0, '#4d90ffd0'); G.addColorStop(1, '#2f7bf600'); g.fillStyle = G; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 60, -PI / 2 - 0.55, -PI / 2 + 0.55); g.closePath(); g.fill(); g.restore();
    g.save(); g.translate(x, sy); g.shadowColor = '#000a'; g.shadowBlur = 6; g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 9.5, 0, 7); g.fill(); g.shadowColor = '#0000'; g.fillStyle = '#2f7bf6'; g.beginPath(); g.arc(0, 0, 6.6, 0, 7); g.fill(); g.restore();
  }
}
