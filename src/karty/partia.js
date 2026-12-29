import './karta.css';
import './partia.css';
import { KARTY, KLASY, TALIE } from './dane.js';
import { karta, mala, pora, tyl, RZ } from './rysuj.js';
import { PORA, tlo } from './piksele.js';
import { WYGLADY, ustawWyglad, wyglad, zapiszWyglad } from './wyglad.js';
import { ocena } from './kolekcja.js';
import { G, PORY, USTAW, kopia, ruchRywala } from './zasady.js';
import { portfel as wspolny, zl } from '../gracz/portfel.js';
import { B, nameOf } from '../player/gamepad.js';
// Partia Warszawomony w grze: nakładka na dole ekranu, nad nią widać rywala i widzów. Ma dwa wyglądy (wyglad.js), pikselowy i nowoczesny, na tym samym HTML-u. Fazy: przed (talia i stawka), karty (talia rywala), gra, po (wynik i nagroda).
// Użycie: controls.partia.otworz({ rywal: { imie, talia, poziom }, stawka, koniec }). `stawka` to liczba albo lista do wyboru. `koniec` dostaje { wynik: 'wygrana' | 'przegrana' | 'poddana' | null, stawka, nagroda: { zl, karta }, partie }, null = nikt nie zagrał.
// Dla sceny: `on`, naRuch({ kto, karta, zakryta, pas }), naWynik({ wynik }), naPore(runda 0–2), klatka(now) raz na klatkę (czyta pada).
const FILM_NAD = 204; // px nad ekranem partii na film 200 × 200
const STAWKI = [0, 10, 20, 50, 100], ODWIDZOW = 5, ZAPIS = 'warszawa3d.partia'; // ODWIDZOW: nagroda za wygraną bez stawki
const PO = ['w dzień', 'o złotej godzinie', 'w nocy'], POZIOM = ['', 'łatwy', 'średni', 'trudny'], TYL = tyl(), WAGI = [8, 5, 3, 1.5], esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const kart = (n) => `${n} ${n === 1 ? 'karta' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? 'karty' : 'kart'}`;

export class Partia {
  constructor(root, { controls, kolekcja, dzwiek: graj = () => {}, portfel = wspolny, muzyka = null, magazyn = globalThis.localStorage, tempo = 1 } = {}) {
    Object.assign(this, { controls, kolekcja, wyglad: wyglad(), dzwiek: (n) => graj(`${this.wyglad === 'nowy' ? 'n' : 'p'}-${n}`), portfel, magazyn, tempo }); this.on = false; this.nr = 0; this.karty = new Map(); this.przez = 'klawiatura'; this.rodzaj = 'xbox'; this.naRuch = this.naWynik = this.naPore = null; this.powt = 0; this.ruszaj = !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const el = (this.el = document.createElement('section')); el.className = 'pk'; el.hidden = true; el.setAttribute('aria-label', 'Warszawomony');
    const stan = '<div class="pk-stan px-ram"><small></small><i class="pk-pasek"><u></u></i><span class="pk-talon"></span><b></b><em></em></div>', guz = (k, n) => `<button class="pk-${k}"><span>${n}</span><kbd></kbd></button>`;
    el.innerHTML = `<div class="pk-film" hidden><div class="pk-yt"></div><p class="px-ram" role="status" hidden>Kliknij film, wtedy zagra.</p></div><div class="pk-glowa"><div class="pk-rundy">${PORY.map((n, i) => `<button class="px-ram" data-t="${i}">${PORA[i]}${pora(i)}<span>${n}</span><b></b></button>`).join('')}</div><div class="pk-prawo"><p class="pk-pula px-ram" hidden></p><button class="pk-wyglad px-ram"><span>Wygląd</span><kbd></kbd></button><button class="pk-muzyka px-ram" hidden><span></span><kbd></kbd></button></div></div>
<div class="pk-mata"><canvas class="pk-tlo"></canvas><div class="pk-stol"><div class="pk-rzad pk-on">${stan}<div class="pk-lista"></div></div><div class="pk-rzad pk-ja">${stan}<div class="pk-lista"></div></div><div class="pk-reka"></div></div><div class="pk-podglad"></div>
<div class="pk-mowi px-ram"><p class="pk-msg" aria-live="polite"></p><p class="pk-opis"></p><i class="pk-dalej" hidden></i></div><div class="pk-menu px-ram">${guz('zagraj', 'Zagraj')}${guz('pas', 'Pas')}${guz('stoly', 'Rundy')}${guz('wstan', 'Wstań')}</div><div class="pk-panel" hidden></div><p class="pk-baner" hidden></p></div><div class="pk-mrok" hidden><i></i><i></i></div>`;
    root.append(el); const $ = (s) => el.querySelector(s); this.d = { rundy: [...el.querySelectorAll('.pk-rundy button')], pula: $('.pk-pula'), tlo: $('.pk-tlo'), rz: [$('.pk-ja'), $('.pk-on')], msg: $('.pk-msg'), opis: $('.pk-opis'), dalej: $('.pk-dalej'), reka: $('.pk-reka'), podglad: $('.pk-podglad'), menu: $('.pk-menu'), pas: $('.pk-pas'), wyglad: $('.pk-wyglad'), muzyka: $('.pk-muzyka'), film: $('.pk-film'), graj: $('.pk-zagraj'), mowi: $('.pk-mowi'), stol: $('.pk-stol'), panel: $('.pk-panel'), baner: $('.pk-baner'), mrok: $('.pk-mrok') }; this.d.talon = this.d.rz[1].querySelector('.pk-talon');
    this.muzyka = muzyka?.({ film: $('.pk-yt'), pokaz: (t) => { const u = !t; if (u !== this.d.film.hidden) { this.d.film.hidden = u; if (this.on) { this.piksel(); this.ulozReke(); } } }, zmiana: () => this.oMuzyce() }); this.d.muzyka.hidden = !this.muzyka;
    el.addEventListener('click', (e) => this.klik(e)); el.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const b = e.target.closest('[data-id]'); if (b && this.faza === 'gra') this.wskaz(+b.dataset.id, 'mysz'); const p = e.target.closest('[data-p]'); if (p) this.naPozycje(+p.dataset.p); });
    addEventListener('resize', () => { if (this.on) { this.piksel(); this.ulozReke(); } }); this.oddaj();
  }
  piksel() { this.p = ustawWyglad(this.el, this.wyglad, this.d.film.hidden ? 0 : FILM_NAD); this.d.wyglad.title = `Wygląd: ${WYGLADY[this.wyglad]}`; this.bylo = null; this.maluj(); }
  przelacz() { this.wyglad = this.wyglad === 'nowy' ? 'piksele' : 'nowy'; zapiszWyglad(this.wyglad); this.dzwiek('klik'); this.piksel(); this.ulozReke(); if (this.ruszaj) this.el.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 220 }); }
  oMuzyce() { const s = this.muzyka?.stan; if (!s) return; const { muzyka: b, film: f } = this.d; b.firstChild.textContent = s === 'nie' ? 'Bez muzyki' : s === 'brak' ? 'Brak muzyki' : 'Muzyka'; b.dataset.stan = s; b.setAttribute('aria-pressed', s !== 'nie'); b.title = this.muzyka.zle ?? ''; f.lastChild.hidden = s !== 'klik'; }
  krokow(n) { return this.wyglad === 'nowy' ? 'cubic-bezier(.22, 1, .36, 1)' : `steps(${n})`; } // ruch skokami jak na starej konsoli albo płynny
  maluj() { if (this.wyglad === 'nowy') return; const r = +this.el.dataset.pora || 0, { tlo: c } = this.d, w = Math.ceil(this.el.clientWidth / this.p), h = Math.ceil(c.parentElement.clientHeight / this.p), k = `${r} ${w} ${h}`; if (k === this.bylo || !w || !h) return; this.bylo = k; tlo(c, w, h, r); }
  // Tekst pojawia się litera po literze, a A albo Enter pokazuje go od razu. Reszta zdania już zajmuje miejsce, więc wiersze nie skaczą.
  pisz(t) {
    const m = this.d.msg; if (this.pisane === t) return; this.pisane = t; clearInterval(this.pisak); m.innerHTML = '<span></span><span class="pk-cien"></span>'; const [a, b] = m.children; let n = this.ruszaj && this.tempo ? 0 : t.length; const dalej = () => { n = Math.min(t.length, n + 2); a.textContent = t.slice(0, n); b.textContent = t.slice(n); if (n % 6 === 2 && n < t.length) this.dzwiek('litera'); if (n >= t.length) clearInterval(this.pisak); }; dalej(); if (n < t.length) this.pisak = setInterval(dalej, 26 * this.tempo);
  }
  // Przejście jak przed walką: czarne pasy zasuwają ekran, w środku zmienia się treść.
  async mrok(f) { const m = this.d.mrok; if (!this.ruszaj || !this.tempo) return f(); m.hidden = false; const [a, b] = m.children, T = 380 * this.tempo, z = (e, od, dokad) => e.animate([{ transform: `translateX(${od}%)` }, { transform: `translateX(${dokad}%)` }], { duration: T, easing: this.krokow(9), fill: 'both' }); z(a, -100, 0); z(b, 100, 0); this.dzwiek('mrok'); await new Promise((r) => setTimeout(r, T + 60)); f(); z(a, 0, 100); z(b, 0, -100); setTimeout(() => { m.hidden = true; }, T); }
  banerek(t) { const b = this.d.baner; if (!this.ruszaj || !this.tempo) return; b.textContent = t; b.hidden = false; clearTimeout(this.banT); b.animate([{ transform: 'translateX(-100%)' }, { transform: 'none', offset: 0.22 }, { transform: 'none', offset: 0.78 }, { transform: 'translateX(100%)' }], { duration: 1500 * this.tempo, easing: this.wyglad === 'nowy' ? 'ease-in-out' : 'steps(30)' }); this.banT = setTimeout(() => { b.hidden = true; }, 1480 * this.tempo); }
  // Partia przerwana zamknięciem strony: stawka wraca do portfela.
  oddaj() { let d = 0; try { d = +this.magazyn?.getItem(ZAPIS) || 0; this.magazyn?.removeItem(ZAPIS); } catch { /* bez zapisu nie ma czego oddawać */ } if (d > 0) this.portfel.dodaj(d, 'Zwrot stawki za przerwaną partię'); }
  zapisz(d) { try { if (d) this.magazyn?.setItem(ZAPIS, String(d)); else this.magazyn?.removeItem(ZAPIS); } catch { /* jw. */ } }

  // ---------- przed partią ----------
  otworz({ rywal = {}, stawka = STAWKI, koniec = null } = {}) {
    if (this.on) return false; this.rywal = { imie: 'Rywal', talia: 'zbawix', poziom: 1, ...rywal }; this.koniecF = koniec; this.partie = []; this.stawki = Array.isArray(stawka) ? stawka : [stawka]; this.nrStawki = Math.max(0, this.stawki.findLastIndex((x, i) => i < 2 && this.portfel.stac(x)));
    this.on = true; this.controls.telefon?.schowaj?.(); this.controls.keys?.clear?.(); globalThis.document?.exitPointerLock?.(); this.el.hidden = false; this.el.parentElement.classList.add('przy-stole'); if (this.ruszaj) this.el.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 420, easing: this.krokow(10) });
    this.przed(); this.podpowiedzi(); this.piksel(); this.muzyka?.siada(); return true;
  }
  talie() {
    const K = this.kolekcja(), moje = K.talie.filter((t) => ocena(t.k).dobra).map((t) => ({ n: t.nazwa, k: t.k, id: t.id })); if (moje.length) { const g = moje.findIndex((t) => t.id === K.glowna); if (g > 0) moje.unshift(...moje.splice(g, 1)); return moje; }
    return Object.entries(TALIE).map(([id, t]) => ({ n: t.n, k: t.k, start: K.pusta ? id : null, pozyczona: !K.pusta, o: t.o }));
  }
  przed() { this.faza = 'przed'; this.mojeTalie = this.talie(); this.nrTalii = Math.min(this.nrTalii ?? 0, this.mojeTalie.length - 1); this.poz = 3; this.pora(0); this.panel(); this.powiedz(`${this.rywal.imie} przyjmuje wyzwanie!`); }
  powiedz(m) { this.msg = m; this.pisz(m); }
  get stawka() { return this.stawki[this.nrStawki]; }
  get mojaTalia() { return this.mojeTalie[this.nrTalii]; }
  taliaRywala() { return TALIE[this.rywal.talia]?.k ?? this.rywal.talia; }
  pozycje() {
    if (this.faza === 'para') return this.dwie.map((c, i) => ({ id: c.k, zrob: () => this.wezPare?.(i) }));
    if (this.faza === 'karty') return this.taliaRywala().map((id) => ({ id, zrob: () => this.przedPowrot() }));
    if (this.faza === 'po') { const w = this.wynik, r = this.portfel.stac(this.stawka); return [{ html: `<b>${w.wynik === 'wygrana' ? 'Jeszcze raz' : 'Rewanż'}</b>${this.stawka ? `<em>o ${zl(this.stawka)}</em>` : ''}`, nie: !r, zrob: () => this.przed2() }, { html: '<b>Zmień talię</b><em>albo stawkę</em>', zrob: () => this.przed() }, { html: '<b>Wstań od stołu</b>', zrob: () => this.zamknij() }]; }
    const t = this.mojaTalia, s = this.stawka, stac = this.portfel.stac(s), obrot = (n, d, ile) => (n + d + ile) % ile;
    return [{ html: `<small>Talia</small><b>${esc(t.n)}</b>`, strzalki: this.mojeTalie.length > 1, zmien: (d) => { this.nrTalii = obrot(this.nrTalii, d, this.mojeTalie.length); this.dzwiek('karta'); } },
      { html: `<small>Stawka</small><b>${s ? zl(s) : 'za darmo'}</b>`, strzalki: this.stawki.length > 1, zmien: (d) => { this.nrStawki = obrot(this.nrStawki, d, this.stawki.length); this.dzwiek('klik'); } },
      { html: '<b>Karty rywala</b>', zrob: () => this.kartyRywala() }, { html: '<b>Gramy!</b>', nie: !stac, zrob: () => this.przed2() }, { html: '<b>Nie teraz</b>', zrob: () => this.zamknij() }];
  }
  // Podpowiedź do zaznaczonej pozycji, w dolnym okienku.
  dopowiedz() {
    if (this.faza !== 'przed') return ''; const t = this.mojaTalia, s = this.stawka; return [t.start ? `Pierwsza talia zostanie Twoja. ${t.o}` : t.pozyczona ? 'Ta talia jest pożyczona, bo Twoja nie ma jeszcze 90 punktów.' : `Twoja talia, ${kart(t.k.length)}. Na partię wylosujesz z niej część za ${USTAW.rozdanie} punktów.`,
      !this.portfel.stac(s) ? `Masz tylko ${zl(this.portfel.stan)}.` : s ? `Masz ${zl(this.portfel.stan)}. Wygrana to ${zl(2 * s)} i karta z talii rywala.` : `Gra bez pieniędzy. Za wygraną widzowie zrzucą się na ${zl(ODWIDZOW)}.`, 'Zobacz całą talię rywala. Które karty z niej wylosuje, tego nie wie nikt.', 'Na zmianę karta albo pas. Kto ma więcej siły, bierze rundę, a dwie z trzech rund to wygrana.', 'Wstajesz od stołu, nic nie tracisz.'][this.poz];
  }
  kartyRywala() { this.faza = 'karty'; this.poz = 0; this.dzwiek('karta'); this.panel(); this.powiedz(`Talia rywala: ${TALIE[this.rywal.talia]?.n ?? 'własna'}, ${kart(this.taliaRywala().length)}.`); }
  przedPowrot() { this.faza = 'przed'; this.poz = 2; this.dzwiek('klik'); this.panel(); this.powiedz(`${this.rywal.imie} czeka na Twój ruch.`); }
  panel() {
    if (this.faza === 'gra') return; const P = (this.lista = this.pozycje()), F = this.faza, D = this.d; this.poz = Math.max(0, Math.min(P.length - 1, this.poz)); const d = D.panel; d.hidden = false; D.stol.hidden = D.menu.hidden = true; D.dalej.hidden = true; d.className = `pk-panel pk-${F}`;
    const guz = (p, i) => `<button data-p="${i}" class="${i === this.poz ? 'on' : ''}" ${p.nie ? 'aria-disabled="true"' : ''}><span>${p.html}</span>${p.strzalki ? '<i data-d="-1">◀</i><i data-d="1">▶</i>' : ''}</button>`, rzad = (l) => `<div class="pk-szereg">${l.map((id) => `<div>${mala(id)}</div>`).join('')}</div>`; D.podglad.innerHTML = ''; this.pokazana = undefined;
    if (F === 'karty' || F === 'para') d.innerHTML = `<div class="pk-siatka">${P.map((p, i) => `<button data-p="${i}" class="pk-k${i === this.poz ? ' on' : ''}" aria-label="${KARTY[p.id].n}"><div class="pk-obr">${F === 'para' ? karta(p.id) : mala(p.id)}</div></button>`).join('')}</div>`;
    else if (F === 'przed') {
      const naj = [...this.mojaTalia.k].sort((a, b) => KARTY[b].r - KARTY[a].r || KARTY[b].c - KARTY[a].c).slice(0, 6);
      d.innerHTML = `<div class="pk-wizytowka px-ram"><h2>${esc(this.rywal.imie)}</h2><p>${esc(this.rywal.opis ?? '')}</p><p class="pk-poz">Poziom: ${POZIOM[this.rywal.poziom] ?? 'średni'}</p><hr><p>Karta zagrana w swojej porze ma +${USTAW.premia}.</p><p>Trzecia karta w każdej rundzie leży zakryta do końca partii.</p></div><div class="pk-wybory px-ram">${P.map(guz).join('')}</div>${rzad(naj)}`;
    } else {
      const w = this.wynik, n = w.nagroda, wyg = w.wynik === 'wygrana'; d.innerHTML = `<div class="pk-wizytowka px-ram"><h2>${wyg ? 'Wygrana!' : w.wynik === 'poddana' ? 'Poddana' : 'Przegrana'}</h2>${w.wynik === 'poddana' ? '' : `<p class="pk-wyn">${this.s.pkt[0]} : ${this.s.pkt[1]}</p>`}<hr><p>${n.zl ? `+${zl(n.zl)}` : w.stawka ? `−${zl(w.stawka)}` : 'Bez pieniędzy'}</p><p class="pk-poz">Portfel: ${zl(this.portfel.stan)}</p></div><div class="pk-wybory px-ram">${P.map(guz).join('')}</div>${n.karta ? '' : rzad(this.mocne())}`; if (n.karta) { D.podglad.innerHTML = karta(n.karta); if (this.ruszaj) D.podglad.animate([{ transform: 'translateY(40%) scale(.2)' }, { transform: 'none' }], { duration: 480, easing: this.krokow(8) }); }
    }
    this.poPozycji(); this.glowa();
  }
  naPozycje(i) { if (i === this.poz) return; this.poz = i; this.dzwiek('krok'); this.poPozycji(); } // bez rysowania od nowa: podmieniony przycisk nie dostałby kliknięcia
  poPozycji() { this.d.panel.querySelectorAll('[data-p]').forEach((q) => q.classList.toggle('on', +q.dataset.p === this.poz)); if (this.faza === 'karty' || this.faza === 'para') this.opiszKarte(this.lista[this.poz].id); else this.d.opis.textContent = this.faza === 'przed' ? this.dopowiedz() : this.podsumowanie; }
  mocne() { const s = this.s, g = s.koniec ? s.wynik : 1; return s.stoly.flatMap((t, r) => t.rz[g].filter((c) => !c.zak && !c.byl).map((c) => [G.sila(s, r, c, g), c.k])).sort((a, b) => b[0] - a[0]).slice(0, 6).map((x) => x[1]); } // najmocniejsze karty zwycięzcy
  przed2() { // z panelu do gry: pierwsza talia trafia do kolekcji, stawka na stół
    const t = this.mojeTalie[this.nrTalii]; if (!this.portfel.wydaj(this.stawka, `Stawka: ${this.rywal.imie}`)) return; this.zapisz(this.stawka); if (t.start) { this.kolekcja().start(t.start); this.mojeTalie = this.talie(); this.nrTalii = 0; }
    this.dzwiek('gotowa'); const nr = ++this.nr; this.faza = 'wejscie'; this.mrok(() => { if (nr === this.nr) this.zacznij(t.k); });
  }

  // ---------- gra ----------
  zacznij(moja) {
    const nr = ++this.nr; this.wyczysc(); this.s = G.nowa(moja, this.rywal.talia); this.s.reka[0].sort((a, b) => KARTY[a.k].p[0] - KARTY[b.k].p[0] || KARTY[b.k].s - KARTY[a.k].s); Object.assign(this, { faza: 'gra', zajete: false, pod: null, msg: '', pewne: null, wybor: this.s.reka[0][0]?.id ?? null }); this.d.panel.hidden = true; this.d.stol.hidden = this.d.menu.hidden = false; this.bylaRunda = null; this.rysuj(); if (this.s.tura === 1) this.rywalGra(nr); else this.mowTure();
  }
  wyczysc() { for (const e of this.karty.values()) e.remove(); this.karty.clear(); }
  czekaj(ms) { return new Promise((r) => { const t = setTimeout(r, ms * this.tempo); this.pomin = () => { clearTimeout(t); r(); }; }); }
  async wykonaj(g, id) { // jeden ruch: silnik liczy go od razu, a ekran pokazuje krok po kroku
    const nr = this.nr, q = kopia(this.s), kroki = [], c = id == null ? null : q.reka[g].find((x) => x.id === id), zakryta = c && G.nastZakryta(q, g); this.zajete = true; this.pod = this.pewne = null;
    const krok = (m) => kroki.push([kopia(q), m]); if (id == null) G.pasuj(q, g, krok); else G.zagraj(q, g, id, krok, !g); this.naRuch?.({ kto: g ? 'rywal' : 'gracz', karta: c?.k ?? null, zakryta: !!zakryta, pas: id == null });
    for (;;) { for (const [s, m] of kroki.splice(0)) { if (nr !== this.nr) return false; const ile = (x) => x.stoly.reduce((a, t) => a + t.rz[0].length + t.rz[1].length, 0), przed = this.s; this.s = s; this.msg = this.popraw(m); this.dzwiek(s.final ? (/Odkrywamy/.test(m) ? 'szelest' : /ukrywał|zakryta/.test(m) ? 'karta' : 'krok') : ile(s) > ile(przed) ? 'karta' : 'krok'); this.rysuj(); await this.czekaj(s.final ? 1250 : /^(Druga|Trzecia) runda/.test(m) ? 1500 : 850); }
      if (nr !== this.nr) return false; if (!q.para) break; this.s = kopia(q); const i = await this.para(q.para.dwie); if (nr !== this.nr) return false; G.wybierz(q, i, krok); }
    if (nr !== this.nr) return false; this.s = q; this.zajete = false; this.msg = ''; if (!this.moja(this.wybor)) this.wybor = q.reka[0][Math.min(this.nrWReku ?? 0, q.reka[0].length - 1)]?.id ?? null; if (q.koniec) { await this.czekaj(300); if (nr === this.nr) this.rozlicz(q.wynik ? 'przegrana' : 'wygrana'); return false; } return true;
  }
  // Tinderówa: dwie karty na środku, w prawo ta dla gracza, w lewo ta dla rywala. Pasowanie i wstawanie czekają na wybór.
  para(dwie) {
    return new Promise((r) => { this.faza = 'para'; this.dwie = dwie; this.poz = 0; this.dzwiek('karta'); this.panel(); this.powiedz('W prawo, w lewo. Którą bierzesz? Druga trafia do ręki rywala.');
      this.wezPare = async (i) => { if (this.faza !== 'para' || !this.wezPare) return; this.wezPare = null; this.dzwiek('gotowa'); if (this.ruszaj && this.tempo) { const T = 460 * this.tempo; [...this.d.panel.querySelectorAll('[data-p]')].forEach((e, j) => { const z = j === i ? 1 : -1; e.dataset.los = z; e.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${z * 90}%, 6%) rotate(${z * 16}deg)`, opacity: 0 }], { duration: T, easing: this.krokow(9), fill: 'forwards' }); }); await new Promise((q) => setTimeout(q, T)); } if (this.faza !== 'para') return; this.faza = 'gra'; this.d.panel.hidden = true; this.d.stol.hidden = this.d.menu.hidden = false; this.pokazana = undefined; r(i); }; });
  }
  popraw(m) { return m.replace(/^Rywal: /, `${this.rywal.imie}: `).replace(/^Rywal (kładzie|pasuje|ukrywał)/, `${this.rywal.imie} $1`); }
  moja(id) { return this.s.reka[0].find((c) => c.id === id); }
  get mojRuch() { return this.faza === 'gra' && !this.zajete && !this.s.koniec && this.s.tura === 0; }
  async zagraj(id = this.wybor) { if (!this.mojRuch || !this.moja(id)) return; if (this.pod != null) { this.pod = null; this.rysuj(); return; } const nr = this.nr; this.nrWReku = this.s.reka[0].findIndex((c) => c.id === id); if (await this.wykonaj(0, id)) { this.rysuj(); await this.rywalGra(nr); } }
  async pasuj() {
    if (!this.mojRuch) return; const s = this.s, prowadze = G.suma(s, s.r, 0) > G.suma(s, s.r, 1); if (!(s.pas[1] && prowadze) && this.pewne !== 'pas') { this.pewne = 'pas'; this.msg = s.r === 2 ? 'Na pewno pasujesz? To ostatnia runda, karty z ręki przepadną. Naciśnij jeszcze raz.' : 'Na pewno pasujesz? Oddajesz resztę tej rundy rywalowi. Naciśnij jeszcze raz.'; this.rysuj(); return; }
    const nr = this.nr; if (await this.wykonaj(0, null)) { this.rysuj(); await this.rywalGra(nr); }
  }
  async rywalGra(nr) {
    while (nr === this.nr && !this.s.koniec && this.s.tura === 1) { this.zajete = true; this.msg = `${this.rywal.imie} myśli.`; this.rysuj(); const [id] = await Promise.all([this.pomysl(), this.czekaj(700)]); if (nr !== this.nr) return; if (!(await this.wykonaj(1, id))) return; }
    if (nr === this.nr) this.mowTure();
  }
  // Bot liczy w tle, a gdy przeglądarka na to nie pozwala, na miejscu, najwyżej na poziomie 2.
  pomysl() {
    const { poziom } = this.rywal, tu = () => ruchRywala(this.s, Math.min(poziom, 2)); if (this.bezBota) return Promise.resolve(tu());
    return new Promise((r) => { const nr = (this.nrBota = (this.nrBota ?? 0) + 1), padl = () => { this.bezBota = true; this.bot?.terminate(); this.bot = null; r(tu()); }; try { this.bot ??= new Worker(new URL('./bot.js', import.meta.url), { type: 'module' }); } catch { return padl(); } const t = setTimeout(padl, 6000); this.bot.onmessage = ({ data }) => { if (data.nr !== nr) return; clearTimeout(t); r(data.id); }; this.bot.onerror = () => { clearTimeout(t); padl(); }; this.bot.postMessage({ nr, s: this.s, poziom }); });
  }
  mowTure() { const s = this.s; this.msg = s.pas[1] ? `${this.rywal.imie} pasuje. Przebij albo spasuj i oszczędź karty.` : G.nastZakryta(s, 0) ? 'To Twoja trzecia karta, więc będzie zakryta. Zadziała dopiero na koniec partii. Co ukrywasz?' : 'Twój ruch.'; this.rysuj(); }
  rozlicz(wynik) {
    const s = this.stawka, nagroda = { zl: 0, karta: null }; this.zapisz(0); if (wynik === 'wygrana') { nagroda.zl = s ? 2 * s : ODWIDZOW; if (s) nagroda.karta = this.kartaRywala(); this.portfel.dodaj(nagroda.zl, `Wygrana: ${this.rywal.imie}`); if (nagroda.karta) this.kolekcja().dodaj(nagroda.karta); }
    this.wynik = { wynik, stawka: s, nagroda }; this.partie.push(this.wynik); this.faza = 'po'; this.poz = 0; this.zajete = false; this.dzwiek(wynik === 'wygrana' ? 'wygrana' : 'przegrana'); this.naWynik?.(this.wynik);
    const { tym, pkt } = this.s, wyg = wynik === 'wygrana'; this.podsumowanie = [wyg && nagroda.karta ? `Karta z talii rywala jest Twoja: ${KARTY[nagroda.karta].n}.` : '', wynik !== 'poddana' && tym && +(tym[1] > tym[0]) !== this.s.wynik ? `Zakryte karty odwróciły wynik. Przed ich odkryciem było ${tym[0]} : ${tym[1]}.` : ''].filter(Boolean).join(' ') || (wyg ? 'Widzowie biją brawo.' : 'Następnym razem pójdzie lepiej.'); this.panel(); this.powiedz(wyg ? `${this.rywal.imie} przegrywa ${pkt[1]} : ${pkt[0]}! Dostajesz ${zl(nagroda.zl)}.` : wynik === 'poddana' ? `Wstajesz w połowie partii.${s ? ` ${zl(s)} zostaje na stole.` : ''}` : `${this.rywal.imie} wygrywa ${pkt[1]} : ${pkt[0]}.${s ? ` ${zl(s)} zostaje na stole.` : ''}`);
  }
  kartaRywala() { const K = this.kolekcja(), l = (TALIE[this.rywal.talia]?.k ?? this.rywal.talia).filter((id) => !K.mam.has(id)); let x = Math.random() * l.reduce((a, id) => a + WAGI[KARTY[id].r], 0); return l.find((id) => (x -= WAGI[KARTY[id].r]) < 0) ?? l[0] ?? null; }
  poddaj() { if (this.pewne !== 'wstan') { this.pewne = 'wstan'; this.msg = `Na pewno wstajesz od stołu? ${this.stawka ? `Stawka ${zl(this.stawka)} przepadnie. ` : ''}Naciśnij jeszcze raz.`; return this.rysuj(); } this.nr++; this.pomin?.(); this.rozlicz('poddana'); }
  zamknij() {
    if (!this.on) return; this.nr++; this.on = false; this.pora(null); this.muzyka?.wstaje(); this.el.parentElement.classList.remove('przy-stole'); this.controls.keys?.clear?.(); const ost = this.partie.at(-1) ?? { wynik: null, stawka: 0, nagroda: { zl: 0, karta: null } }, f = this.koniecF, schowaj = () => { if (!this.on) { this.el.hidden = true; this.wyczysc(); this.bot?.terminate(); this.bot = null; } };
    if (this.ruszaj) { const a = this.el.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(50%)', opacity: 0 }], { duration: 260, easing: 'ease-in' }); a.onfinish = schowaj; setTimeout(schowaj, 400); } else schowaj(); f?.({ ...ost, partie: this.partie });
  }

  // ---------- rysowanie ----------
  get runda() { return this.pod ?? this.s?.widok ?? 0; }
  pora(r) { if (r === this.bylaPora) return; this.bylaPora = r; if (r != null) this.el.dataset.pora = r; this.naPore?.(r); }
  glowa() {
    const s = this.faza === 'przed' || this.faza === 'karty' ? null : this.s, r = s ? this.runda : -1; this.d.rundy.forEach((b, i) => { const t = s?.stoly[i], zk = (g) => (t.rz[g].some((c) => c.zak) ? '?' : ''); b.setAttribute('aria-current', i === r); b.disabled = !t; b.dataset.wyn = t?.wyn ?? ''; b.lastChild.textContent = t ? `${G.suma(s, i, 0)}${zk(0)}:${G.suma(s, i, 1)}${zk(1)}` : ''; });
    const p = this.d.pula; p.hidden = !(this.faza === 'gra' && this.stawka); if (!p.hidden) p.textContent = `W puli ${zl(2 * this.stawka)}`;
  }
  el1(c, g) { // jeden element na kartę przez całą partię, więc karta z ręki naprawdę przelatuje na stół
    let e = this.karty.get(c.id); if (!e) { e = document.createElement('button'); e.className = 'pk-k'; e.dataset.id = c.id; e.innerHTML = '<div class="pk-obr"></div>'; this.karty.set(c.id, e); e.nowa = g; } return e;
  }
  wpisz(e, klasa, html, znak) { e.className = klasa; if (e.html === html) return; const byl = e.znak; e.html = html; e.znak = znak; e.firstChild.innerHTML = html; if (!this.ruszaj || byl === undefined) return; const o = e.firstChild; if ((byl === 'zak') !== (znak === 'zak')) o.animate([{ transform: 'perspective(600px) rotateY(90deg)' }, { transform: 'none' }], { duration: 360, easing: this.krokow(5) }); else if (byl !== znak) o.animate([{ filter: 'none' }, { filter: 'brightness(2.4) saturate(.2)' }, { filter: 'none' }, { filter: 'brightness(2.4) saturate(.2)' }, { filter: 'none' }], { duration: 480, easing: 'steps(1)' }); }
  rysuj() {
    if (this.faza !== 'gra') return; const s = this.s, r = this.runda, t = s.stoly[r], D = this.d, przed = new Map(), ruszaj = this.ruszaj; if (ruszaj) for (const [id, e] of this.karty) if (e.isConnected) przed.set(id, e.getBoundingClientRect()); this.pora(s.r); this.el.dataset.pora = r; this.maluj(); this.glowa(); if (this.bylaRunda !== s.r && !s.final) { this.bylaRunda = s.r; this.banerek(PORY[s.r]); }
    const naStole = new Set(); for (const g of [0, 1]) {
      const lista = D.rz[g].querySelector('.pk-lista'), l = t.rz[g].map((c) => { naStole.add(c.id); const e = this.el1(c, g), v = G.sila(s, r, c, g), kryta = g && c.zak && !c.wid; e.disabled = false; this.wpisz(e, `pk-k${c.zak && !kryta ? ' pk-moja' : ''}${this.wybor === c.id ? ' on' : ''}`, kryta ? TYL : mala(c.k, { sila: v }), kryta ? 'zak' : v); e.setAttribute('aria-label', kryta ? 'Zakryta karta rywala' : `${KARTY[c.k].n}, siła ${v}`); return e; });
      if (!g && r === s.r && !s.pas[0] && !s.final && G.nastZakryta(s, 0)) l.push((this.slot ??= Object.assign(document.createElement('span'), { className: 'pk-slot', textContent: 'zakryta' }))); this.ustaw(lista, l);
      const z = t.rz[g].find((c) => c.zak), [n, pas, talon, b, m] = D.rz[g].firstChild.children, ile = G.suma(s, r, g), suma = String(ile), ob = G.suma(s, r, 1 - g), naj = Math.max(24, ile, ob), h = `${s.reka[g].length}`; n.textContent = g ? this.rywal.imie : 'Ty'; m.textContent = [z ? (g && !z.wid ? '+?' : `+${G.sila(s, r, z, g)}`) : '', r === s.r && s.pas[g] && !s.final ? 'pas' : ''].filter(Boolean).join(' '); pas.firstChild.style.width = `${(100 * ile) / naj}%`; pas.dataset.jak = ile > ob ? 'dobrze' : ile * 1.5 >= ob ? 'srednio' : 'zle';
      if (talon.dataset.n !== h) { talon.dataset.n = h; talon.style.setProperty('--n', h); talon.title = `Karty w ręce: ${h}`; } if (b.textContent !== suma) { b.textContent = suma; if (ruszaj) b.animate([{ transform: 'translateY(-25%)' }, { transform: 'none' }, { transform: 'translateY(-12%)' }, { transform: 'none' }], { duration: 320, easing: 'steps(1)' }); }
      D.rz[g].classList.toggle('pk-gora', t.wyn != null ? t.wyn === g : false);
    }
    const moj = this.mojRuch && this.pod == null; this.ustaw(D.reka, s.reka[0].map((c) => { naStole.add(c.id); const e = this.el1(c, 0), v = G.sila(s, s.r, c, 0); this.wpisz(e, `pk-k pk-wreku${this.wybor === c.id ? ' on' : ''}${moj ? '' : ' pk-nie'}`, mala(c.k, { sila: v }), v); e.setAttribute('aria-label', `${KARTY[c.k].n}, siła ${v}`); return e; })); for (const [id, e] of this.karty) if (!naStole.has(id)) e.remove();
    this.pisz(this.pod != null && this.pod !== s.r ? `Tak wyglądał stół ${PO[this.pod]}.` : this.msg); D.pas.disabled = D.graj.disabled = !moj; D.dalej.hidden = !(this.zajete && !/myśli/.test(this.msg)); this.ulozReke(); this.opisz(); this.podpowiedzi(); if (ruszaj) this.lec(przed);
  }
  ustaw(kto, l) { l.forEach((e, i) => { if (kto.children[i] !== e) kto.insertBefore(e, kto.children[i] ?? null); }); while (kto.children.length > l.length) kto.lastChild.remove(); }
  // Karty zachodzą na siebie, gdy jest ich dużo. Lewa leży na wierzchu, więc zawsze widać siłę w prawym górnym rogu. Odstępy to całe piksele rysunku.
  ulozReke() {
    if (this.faza !== 'gra') return; const D = this.d, p = this.p; for (const kto of [D.reka, ...D.rz.map((x) => x.querySelector('.pk-lista'))]) { const l = [...kto.children], w = l[0]?.offsetWidth; if (!w) continue; const krok = Math.floor(Math.min(w + 3 * p, (kto.clientWidth - w - 4 * p) / Math.max(1, l.length - 1)) / p) * p; l.forEach((e, i) => { e.style.marginLeft = i ? `${krok - w}px` : ''; e.style.setProperty('--luk', l.length > 1 ? ((i / (l.length - 1)) * 2 - 1).toFixed(2) : 0); e.style.zIndex = l.length - i; }); }
  }
  lec(przed) { // płynne przejście z poprzedniego miejsca; nowa karta rywala wychodzi z jego talii
    const talon = this.d.talon.getBoundingClientRect(); for (const [id, e] of this.karty) { if (!e.isConnected) continue; const a = przed.get(id) ?? (e.nowa === 1 ? talon : null), b = e.getBoundingClientRect(); if (!a?.width) { if (!przed.has(id)) e.animate([{ transform: 'translateY(60px) scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: this.krokow(5) }); continue; } e.nowa = null; const x = a.left - b.left, y = a.top - b.top; if (Math.hypot(x, y) < 3) continue; const daleko = Math.abs(y) > 30; e.animate([{ transform: `translate(${x}px, ${y}px) scale(${(a.width / b.width).toFixed(3)})`, transformOrigin: '0 0', zIndex: 99 }, { transform: 'none', transformOrigin: '0 0', zIndex: 99 }], { duration: daleko ? 380 : 180, easing: this.krokow(daleko ? 9 : 4) }); }
  }
  naStole(id) { for (const g of [1, 0]) for (const c of this.s.stoly[this.runda]?.rz[g] ?? []) if (c.id === id) return [c, g]; const c = this.moja(id); return c ? [c, 0] : [null, 0]; }
  opisz() { const [c, g] = this.naStole(this.wybor); if (!c) return this.opiszKarte(null); if (g && c.zak && !c.wid) return this.opiszKarte('tyl'); this.opiszKarte(c.k, G.premia(c.k, this.moja(c.id) ? this.s.r : this.runda) && !c.bezPory); }
  opiszKarte(id, bon = 0) {
    const D = this.d; if (!id || id === 'tyl') D.opis.textContent = id ? 'Zakryta karta rywala. Odkryje się na koniec partii.' : ''; else { const K = KARTY[id]; D.opis.innerHTML = `<b>${K.n}</b> <span>${RZ[K.r].toLowerCase()}, ${KLASY[K.t].toLowerCase()}, siła ${K.s}${bon ? ` +${USTAW.premia} za porę` : ''}.</span> ${K.o}`; }
    if (this.pokazana !== id) { this.pokazana = id; D.podglad.innerHTML = !id ? '' : id === 'tyl' ? TYL : karta(id); }
  }
  podpowiedzi() { const pad = this.przez === 'pad', n = (i) => nameOf(this.rodzaj, i), k = pad ? [n(B.A), n(B.Y), `${n(B.LB)} ${n(B.RB)}`, n(B.B), n(B.X), n(B.RT)] : ['Enter', 'P', '1 2 3', 'Esc', 'V', 'N'], h = k.join(); if (this.byloK !== h) { this.byloK = h; [...this.d.menu.querySelectorAll('kbd'), this.d.wyglad.lastChild, this.d.muzyka.lastChild].forEach((e, i) => { e.textContent = k[i]; }); } }

  // ---------- wejście ----------
  wskaz(id, przez) { this.przez = przez; if (this.wybor === id) return; this.karty.get(this.wybor)?.classList.remove('on'); this.wybor = id; this.karty.get(id)?.classList.add('on'); this.dzwiek('krok'); this.opisz(); this.podpowiedzi(); }
  klik(e) {
    const p = e.target.closest('[data-p]'), k = e.target.closest('[data-id]'), t = e.target.closest('[data-t]'); globalThis.document?.activeElement?.blur?.(); this.przez = 'mysz'; if (e.target.closest('.pk-wyglad')) return this.przelacz(); if (e.target.closest('.pk-muzyka')) return this.muzyka.przelacz(); if (p) { this.poz = +p.dataset.p; const w = this.lista[this.poz], d = +e.target.closest('[data-d]')?.dataset.d; if (w.zmien) { if (d || w.strzalki) w.zmien(d || 1); this.panel(); } else this.zatwierdz(); return; }
    if (this.faza !== 'gra') return; if (e.target.closest('.pk-pas')) return this.pasuj(); if (e.target.closest('.pk-wstan')) return this.wstan(); if (e.target.closest('.pk-zagraj')) return this.zagraj(); if (e.target.closest('.pk-stoly')) return this.obejrzyj((this.runda + 1) % (this.s.r + 1)); if (t) return this.obejrzyj(+t.dataset.t); if (!k) { if (this.zajete) this.pomin?.(); return; } const id = +k.dataset.id, dotyk = e.pointerType === 'touch' && this.wybor !== id; if (this.wybor !== id) this.wskaz(id, 'mysz'); if (this.zajete) return this.pomin?.(); if (!dotyk && this.moja(id)) this.zagraj(id);
  }
  zatwierdz() { if (this.faza === 'wejscie') return; if (this.faza === 'gra') { if (this.zajete) return this.pomin?.(); return this.zagraj(); } const w = this.lista[this.poz]; if (w?.nie) return this.dzwiek('odloz'); if (w?.zrob) w.zrob(); else if (w?.zmien) this.naPozycje(3); }
  obejrzyj(r) { const s = this.s; if (this.zajete || !s?.stoly[r]) return; this.pod = r === s.r ? null : r; this.dzwiek('karta'); this.rysuj(); }
  ruch(x, y) {
    if (this.faza === 'wejscie') return; const N = this.lista?.length; if (this.faza === 'para') { if (x) this.naPozycje(x > 0 ? 1 : 0); return; } if (this.faza === 'karty') { const G2 = [...this.d.panel.querySelectorAll('[data-p]')], wRzedzie = G2.filter((q) => q.offsetTop === G2[0].offsetTop).length, i = this.poz + x + y * wRzedzie; if (i >= 0 && i < N) this.naPozycje(i); return; }
    if (this.faza !== 'gra') { if (y) this.naPozycje((this.poz + y + N) % N); else if (this.lista[this.poz]?.zmien) { this.lista[this.poz].zmien(x); this.panel(); } return; }
    const s = this.s, t = s.stoly[this.runda], R = [t.rz[1], t.rz[0], s.reka[0]]; let i = R.findIndex((l) => l.some((c) => c.id === this.wybor)); if (i < 0) i = 2; let j = Math.max(0, R[i].findIndex((c) => c.id === this.wybor)); if (x) j = R[i].length ? (j + x + R[i].length) % R[i].length : 0;
    if (y) { const e = this.karty.get(this.wybor)?.getBoundingClientRect(), sx = e ? e.left + e.width / 2 : 0; let n = i + y; while (R[n] && !R[n].length) n += y; if (!R[n]) return; i = n; j = R[i].map((c, q) => { const b = this.karty.get(c.id)?.getBoundingClientRect(); return [b ? Math.abs(b.left + b.width / 2 - sx) : 1e9, q]; }).sort((a, b) => a[0] - b[0])[0][1]; } const c = R[i][j]; if (this.pewne) { this.pewne = null; this.mowTure(); } if (c) this.wskaz(c.id, this.przez);
  }
  klawisz(e) { // true = klawisz należy do partii
    if (!this.on) return false; const c = e.code, r = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }[c]; if (this.przez !== 'klawiatura') { this.przez = 'klawiatura'; this.podpowiedzi(); } if (r) { this.ruch(...r); return true; } if (e.repeat) return true;
    if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') this.zatwierdz(); else if (c === 'KeyP') this.pasuj(); else if (c === 'KeyV') this.przelacz(); else if (c === 'KeyN') this.muzyka?.przelacz(); else if (/^Digit[123]$/.test(c) && this.faza === 'gra') this.obejrzyj(+c.at(-1) - 1); else if (c === 'Escape' || c === 'Backspace') this.wstan(); return true;
  }
  wstan() { if (this.faza === 'karty') return this.przedPowrot(); if (this.faza === 'wejscie' || this.faza === 'para') return; if (this.faza !== 'gra') return this.zamknij(); if (this.pod != null) { this.pod = null; return this.rysuj(); } this.poddaj(); }
  pad(p, now) {
    if (this.rodzaj !== p.kind) this.rodzaj = p.kind; if (p.any && this.przez !== 'pad') { this.przez = 'pad'; this.podpowiedzi(); } if (p.hit(B.A)) return this.zatwierdz(); if (p.hit(B.B)) return this.wstan(); if (p.hit(B.X)) return this.przelacz(); if (p.hit(B.RT)) return this.muzyka?.przelacz(); if (this.faza === 'gra') { if (p.hit(B.Y)) return this.pasuj(); if (p.hit(B.LB)) return this.obejrzyj(Math.max(0, this.runda - 1)); if (p.hit(B.RB)) return this.obejrzyj(Math.min(this.s.r, this.runda + 1)); }
    const x = p.on(B.LEFT) || p.lx < -0.55 ? -1 : p.on(B.RIGHT) || p.lx > 0.55 ? 1 : 0, y = p.on(B.UP) || p.ly > 0.55 ? -1 : p.on(B.DOWN) || p.ly < -0.55 ? 1 : 0; if (!x && !y) { this.powt = 0; return; } if (this.powt && now < this.powt) return; this.ruch(y ? 0 : x, y); this.powt = now + (this.powt ? 130 : 340);
  }
  klatka(now) { if (!this.on) return; const p = this.controls.pad?.poll?.(); if (p) this.pad(p, now); }
}
