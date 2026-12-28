import './karta.css';
import './partia.css';
import { KARTY, KLASY, TALIE } from './dane.js';
import { karta, mala, tyl, pora, RZ } from './rysuj.js';
import { ocena } from './kolekcja.js';
import { G, PORY, USTAW, kopia } from './zasady.js';
import { portfel as wspolny, zl } from '../gracz/portfel.js';
import { B, nameOf } from '../player/gamepad.js';
// Partia Warszawomony w grze: nakładka na dole ekranu, nad nią widać rywala i widzów. Trzy części: przed (talia i stawka), gra, po (wynik i nagroda).
// Użycie: controls.partia.otworz({ rywal: { imie, talia, poziom }, stawka, koniec }). `stawka` to liczba albo lista do wyboru. `koniec` dostaje { wynik: 'wygrana' | 'przegrana' | 'poddana' | null, stawka, nagroda: { zl, karta }, partie }, null = nikt nie zagrał.
// Dla sceny: `on`, naRuch({ kto, karta, zakryta, pas }), naWynik({ wynik }), naPore(runda 0–2), klatka(now) raz na klatkę (czyta pada).
const POZIOMY = { 1: 5, 2: 25, 3: 110 }, STAWKI = [0, 10, 20, 50, 100], ODWIDZOW = 5, ZAPIS = 'warszawa3d.partia'; // POZIOMY: ile prób rozgrywa bot przed ruchem; ODWIDZOW: nagroda za wygraną bez stawki
const PO = ['w dzień', 'o złotej godzinie', 'w nocy'], TYL = tyl(), WAGI = [8, 5, 3, 1.5], esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const kart = (n) => `${n} ${n === 1 ? 'karta' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? 'karty' : 'kart'}`;

export class Partia {
  constructor(root, { controls, kolekcja, dzwiek = () => {}, portfel = wspolny, magazyn = globalThis.localStorage, tempo = 1 } = {}) {
    Object.assign(this, { controls, kolekcja, dzwiek, portfel, magazyn, tempo }); this.on = false; this.nr = 0; this.karty = new Map(); this.przez = 'klawiatura'; this.rodzaj = 'xbox'; this.naRuch = this.naWynik = this.naPore = null; this.powt = 0; this.ruszaj = !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const el = (this.el = document.createElement('section')); el.className = 'pk'; el.hidden = true; el.setAttribute('aria-label', 'Warszawomony');
    el.innerHTML = `<div class="pk-glowa"><div class="pk-rundy">${PORY.map((n, i) => `<button data-t="${i}">${pora(i)}<span>${n}</span><b></b></button>`).join('')}</div><div class="pk-rywal"><i>${TYL}</i><span></span></div></div>
<div class="pk-mata"><div class="pk-stol"><div class="pk-rzad pk-on"><div class="pk-suma"><small></small><b></b><em></em></div><div class="pk-lista"></div></div><div class="pk-rzad pk-ja"><div class="pk-suma"><small></small><b></b><em></em></div><div class="pk-lista"></div></div><div class="pk-mowi"><p class="pk-msg" aria-live="polite"></p><p class="pk-opis"></p></div><div class="pk-reka"></div></div><div class="pk-bok"><div class="pk-podglad"></div><div class="pk-guziki"><button class="pk-pas">Pasuję</button><button class="pk-wstan">Wstań</button></div></div><div class="pk-panel" hidden></div><p class="pk-klawisze"></p></div>`;
    root.append(el); const $ = (s) => el.querySelector(s); this.d = { rundy: [...el.querySelectorAll('.pk-rundy button')], rywal: $('.pk-rywal span'), talon: $('.pk-rywal i'), rz: [$('.pk-ja'), $('.pk-on')], msg: $('.pk-msg'), opis: $('.pk-opis'), reka: $('.pk-reka'), podglad: $('.pk-podglad'), pas: $('.pk-pas'), stol: $('.pk-stol'), bok: $('.pk-bok'), panel: $('.pk-panel'), klawisze: $('.pk-klawisze') };
    el.addEventListener('click', (e) => this.klik(e)); el.addEventListener('pointerover', (e) => { const b = e.target.closest('[data-id]'); if (b && e.pointerType === 'mouse' && this.faza === 'gra') this.wskaz(+b.dataset.id, 'mysz'); const p = e.target.closest('[data-p]'); if (p && e.pointerType === 'mouse') { this.poz = +p.dataset.p; for (const q of this.d.panel.querySelectorAll('[data-p]')) q.classList.toggle('on', q === p); } }); // bez rysowania od nowa: podmieniony przycisk nie dostałby kliknięcia
    addEventListener('resize', () => { if (this.on) this.ulozReke(); }); this.oddaj();
  }
  // Partia przerwana zamknięciem strony: stawka wraca do portfela.
  oddaj() { let d = 0; try { d = +this.magazyn?.getItem(ZAPIS) || 0; this.magazyn?.removeItem(ZAPIS); } catch { /* bez zapisu nie ma czego oddawać */ } if (d > 0) this.portfel.dodaj(d, 'Zwrot stawki za przerwaną partię'); }
  zapisz(d) { try { if (d) this.magazyn?.setItem(ZAPIS, String(d)); else this.magazyn?.removeItem(ZAPIS); } catch { /* jw. */ } }

  // ---------- przed partią ----------
  otworz({ rywal = {}, stawka = STAWKI, koniec = null } = {}) {
    if (this.on) return false; this.rywal = { imie: 'Rywal', talia: 'zbawix', poziom: 1, ...rywal }; this.koniecF = koniec; this.partie = []; this.stawki = Array.isArray(stawka) ? stawka : [stawka]; this.nrStawki = Math.max(0, this.stawki.findLastIndex((x, i) => i < 2 && this.portfel.stac(x)));
    this.on = true; this.controls.telefon?.schowaj?.(); this.controls.keys?.clear?.(); globalThis.document?.exitPointerLock?.(); this.el.hidden = false; this.el.parentElement.classList.add('przy-stole'); if (this.ruszaj) this.el.animate([{ transform: 'translateY(60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.2, .8, .2, 1)' });
    this.przed(); return true;
  }
  talie() {
    const K = this.kolekcja(), moje = K.talie.filter((t) => ocena(t.k).dobra).map((t) => ({ n: t.nazwa, k: t.k, id: t.id })); if (moje.length) { const g = moje.findIndex((t) => t.id === K.glowna); if (g > 0) moje.unshift(...moje.splice(g, 1)); return moje; }
    return Object.entries(TALIE).map(([id, t]) => ({ n: t.n, k: t.k, start: K.pusta ? id : null, pozyczona: !K.pusta, o: t.o }));
  }
  przed() { this.faza = 'przed'; this.mojeTalie = this.talie(); this.nrTalii = Math.min(this.nrTalii ?? 0, this.mojeTalie.length - 1); this.poz = 2; this.pora(0); this.panel(true); }
  get stawka() { return this.stawki[this.nrStawki]; }
  pozycje() {
    if (this.faza === 'po') { const w = this.wynik, r = this.portfel.stac(this.stawka); return [{ html: `${w.wynik === 'wygrana' ? 'Jeszcze raz' : 'Rewanż'}${this.stawka ? `<small>o ${zl(this.stawka)}</small>` : ''}`, klasa: 'pk-tak', nie: !r, zrob: () => this.przed2() }, { html: 'Zmień talię albo stawkę', zrob: () => this.przed() }, { html: 'Wstań od stołu', zrob: () => this.zamknij() }]; }
    const t = this.mojeTalie[this.nrTalii], s = this.stawka, stac = this.portfel.stac(s), obrot = (n, d, ile) => (n + d + ile) % ile;
    return [{ klasa: 'pk-wyb', html: `<small>${t.start ? 'Wybierz pierwszą talię, zostanie Twoja' : t.pozyczona ? 'Pożyczona talia, bo Twoja nie ma 90 punktów' : 'Twoja talia'}</small><b>${esc(t.n)}</b><em>${kart(t.k.length)}</em>`, strzalki: this.mojeTalie.length > 1, zmien: (d) => { this.nrTalii = obrot(this.nrTalii, d, this.mojeTalie.length); this.dzwiek('karta'); } },
      { klasa: 'pk-wyb', html: `<small>Stawka, masz ${zl(this.portfel.stan)}</small><b>${s ? zl(s) : 'Bez pieniędzy'}</b><em>${!stac ? 'Nie stać Cię na tyle' : s ? `Wygrana: ${zl(2 * s)} i karta rywala` : `Wygrana: ${zl(ODWIDZOW)} od widzów`}</em>`, strzalki: this.stawki.length > 1, zmien: (d) => { this.nrStawki = obrot(this.nrStawki, d, this.stawki.length); this.dzwiek('klik'); } },
      { klasa: 'pk-tak', html: 'Gramy', nie: !stac, zrob: () => this.przed2() }, { html: 'Nie teraz', zrob: () => this.zamknij() }];
  }
  panel(nowy = false) {
    if (this.faza === 'gra') return; const P = (this.lista = this.pozycje()); this.poz = Math.max(0, Math.min(P.length - 1, this.poz)); const d = this.d.panel; d.hidden = false; this.d.stol.hidden = this.d.bok.hidden = true; d.className = `pk-panel pk-${this.faza}`;
    const guz = (p, i) => `<button data-p="${i}" class="${p.klasa ?? ''}${i === this.poz ? ' on' : ''}" ${p.nie ? 'aria-disabled="true"' : ''}>${p.strzalki ? '<i data-d="-1">‹</i>' : ''}<span>${p.html}</span>${p.strzalki ? '<i data-d="1">›</i>' : ''}</button>`;
    if (this.faza === 'przed') {
      const t = this.mojeTalie[this.nrTalii], naj = [...t.k].sort((a, b) => KARTY[b].r - KARTY[a].r || KARTY[b].c - KARTY[a].c).slice(0, 5);
      d.innerHTML = `<div class="pk-lewa"><h2>Gra z: ${esc(this.rywal.imie)}</h2><p class="pk-kto">${esc(this.rywal.opis ?? '')}</p><p>Wykładacie na zmianę po karcie albo pasujecie. Kto ma więcej siły, bierze rundę, a partię wygrywa ten, kto weźmie dwie z trzech.</p><p>Rundy to dzień, złota godzina i noc. Karta zagrana w swojej porze ma +${USTAW.premia}. Trzecia karta w każdej rundzie leży zakryta do końca partii. Kart z ręki musi starczyć na wszystkie rundy.</p></div><div class="pk-wybory">${P.map(guz).join('')}</div><div class="pk-wachlarz">${naj.map((id) => `<div>${mala(id)}</div>`).join('')}</div>`;
    } else {
      const w = this.wynik, n = w.nagroda, wyg = w.wynik === 'wygrana', tym = this.s?.tym, odwr = tym && w.wynik !== 'poddana' && +(tym[1] > tym[0]) !== this.s.wynik;
      d.innerHTML = `<div class="pk-lewa"><h2>${wyg ? 'Wygrana' : w.wynik === 'poddana' ? 'Partia poddana' : 'Przegrana'}${w.wynik === 'poddana' ? '' : ` ${this.s.pkt[0]} : ${this.s.pkt[1]}`}</h2><p>${wyg ? `Dostajesz ${zl(n.zl)}${n.karta ? ` i kartę z talii rywala: ${KARTY[n.karta].n}` : ''}.` : w.stawka ? `Stawka ${zl(w.stawka)} zostaje na stole.` : 'Nic nie tracisz, graliście bez pieniędzy.'}${odwr ? ` Zakryte karty odwróciły wynik: przed ich odkryciem było ${tym[0]} : ${tym[1]}.` : ''}</p><p class="pk-stan">Masz teraz <b>${zl(this.portfel.stan)}</b></p></div><div class="pk-wybory">${P.map(guz).join('')}</div>${n.karta ? `<div class="pk-nagroda">${karta(n.karta)}</div>` : `<div class="pk-wachlarz">${this.mocne().map((id) => `<div>${mala(id)}</div>`).join('')}</div>`}`;
    }
    if (nowy && this.ruszaj) d.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'ease-out' }); this.glowa(); this.podpowiedzi();
  }
  mocne() { const s = this.s, g = s.koniec ? s.wynik : 1; return s.stoly.flatMap((t, r) => t.rz[g].filter((c) => !c.zak && !c.byl).map((c) => [G.sila(s, r, c, g), c.k])).sort((a, b) => b[0] - a[0]).slice(0, 5).map((x) => x[1]); } // najmocniejsze karty zwycięzcy
  przed2() { // z panelu do gry: pierwsza talia trafia do kolekcji, stawka na stół
    const t = this.mojeTalie[this.nrTalii]; if (!this.portfel.wydaj(this.stawka, `Stawka: ${this.rywal.imie}`)) return; this.zapisz(this.stawka); if (t.start) { this.kolekcja().start(t.start); this.mojeTalie = this.talie(); this.nrTalii = 0; }
    this.dzwiek('gotowa'); this.zacznij(t.k);
  }

  // ---------- gra ----------
  zacznij(moja) {
    const nr = ++this.nr; this.wyczysc(); this.s = G.nowa(moja, this.rywal.talia); this.s.reka[0].sort((a, b) => KARTY[a.k].p[0] - KARTY[b.k].p[0] || KARTY[b.k].s - KARTY[a.k].s); Object.assign(this, { faza: 'gra', zajete: false, pod: null, msg: '', pewne: null, wybor: this.s.reka[0][0]?.id ?? null }); this.d.panel.hidden = true; this.d.stol.hidden = this.d.bok.hidden = false; this.rysuj(); if (this.s.tura === 1) this.rywalGra(nr); else this.mowTure();
  }
  wyczysc() { for (const e of this.karty.values()) e.remove(); this.karty.clear(); }
  czekaj(ms) { return new Promise((r) => { const t = setTimeout(r, ms * this.tempo); this.pomin = () => { clearTimeout(t); r(); }; }); }
  async wykonaj(g, id) { // jeden ruch: silnik liczy go od razu, a ekran pokazuje krok po kroku
    const nr = this.nr, q = kopia(this.s), kroki = [], c = id == null ? null : q.reka[g].find((x) => x.id === id), zakryta = c && G.nastZakryta(q, g); this.zajete = true; this.pod = this.pewne = null;
    const krok = (m) => kroki.push([kopia(q), m]); if (id == null) G.pasuj(q, g, krok); else G.zagraj(q, g, id, krok); this.naRuch?.({ kto: g ? 'rywal' : 'gracz', karta: c?.k ?? null, zakryta: !!zakryta, pas: id == null });
    for (const [s, m] of kroki) { if (nr !== this.nr) return false; const ile = (x) => x.stoly.reduce((a, t) => a + t.rz[0].length + t.rz[1].length, 0), przed = this.s; this.s = s; this.msg = this.popraw(m); this.dzwiek(s.final ? (/Odkrywamy/.test(m) ? 'szelest' : /ukrywał|zakryta/.test(m) ? 'karta' : 'krok') : ile(s) > ile(przed) ? 'karta' : 'krok'); this.rysuj(); await this.czekaj(s.final ? 1250 : /^(Druga|Trzecia) runda/.test(m) ? 1500 : 850); }
    if (nr !== this.nr) return false; this.s = q; this.zajete = false; this.msg = ''; if (!this.moja(this.wybor)) this.wybor = q.reka[0][Math.min(this.nrWReku ?? 0, q.reka[0].length - 1)]?.id ?? null; if (q.koniec) { await this.czekaj(300); if (nr === this.nr) this.rozlicz(q.wynik ? 'przegrana' : 'wygrana'); return false; } return true;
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
  // Bot liczy w tle, a gdy przeglądarka na to nie pozwala, na miejscu i krócej.
  pomysl() {
    const prob = POZIOMY[this.rywal.poziom] ?? 25, tu = () => G.bot(this.s, 1, Math.min(prob, 20)); if (this.bezBota) return Promise.resolve(tu());
    return new Promise((r) => { const nr = (this.nrBota = (this.nrBota ?? 0) + 1), padl = () => { this.bezBota = true; this.bot?.terminate(); this.bot = null; r(tu()); }; try { this.bot ??= new Worker(new URL('./bot.js', import.meta.url), { type: 'module' }); } catch { return padl(); } const t = setTimeout(padl, 6000); this.bot.onmessage = ({ data }) => { if (data.nr !== nr) return; clearTimeout(t); r(data.id); }; this.bot.onerror = () => { clearTimeout(t); padl(); }; this.bot.postMessage({ nr, s: this.s, prob }); });
  }
  mowTure() { const s = this.s; this.msg = s.pas[1] ? `${this.rywal.imie} pasuje. Przebij albo spasuj i oszczędź karty.` : G.nastZakryta(s, 0) ? 'To Twoja trzecia karta, więc będzie zakryta. Zadziała dopiero na koniec partii. Co ukrywasz?' : 'Twój ruch.'; this.rysuj(); }
  rozlicz(wynik) {
    const s = this.stawka, nagroda = { zl: 0, karta: null }; this.zapisz(0); if (wynik === 'wygrana') { nagroda.zl = s ? 2 * s : ODWIDZOW; if (s) nagroda.karta = this.kartaRywala(); this.portfel.dodaj(nagroda.zl, `Wygrana: ${this.rywal.imie}`); if (nagroda.karta) this.kolekcja().dodaj(nagroda.karta); }
    this.wynik = { wynik, stawka: s, nagroda }; this.partie.push(this.wynik); this.faza = 'po'; this.poz = 0; this.zajete = false; this.dzwiek(wynik === 'wygrana' ? 'legendarna' : 'odloz'); this.naWynik?.(this.wynik); this.panel(true);
  }
  kartaRywala() { const K = this.kolekcja(), l = (TALIE[this.rywal.talia]?.k ?? this.rywal.talia).filter((id) => !K.mam.has(id)); let x = Math.random() * l.reduce((a, id) => a + WAGI[KARTY[id].r], 0); return l.find((id) => (x -= WAGI[KARTY[id].r]) < 0) ?? l[0] ?? null; }
  poddaj() { if (this.pewne !== 'wstan') { this.pewne = 'wstan'; this.msg = `Na pewno wstajesz od stołu? ${this.stawka ? `Stawka ${zl(this.stawka)} przepadnie. ` : ''}Naciśnij jeszcze raz.`; return this.rysuj(); } this.nr++; this.pomin?.(); this.rozlicz('poddana'); }
  zamknij() {
    if (!this.on) return; this.nr++; this.on = false; this.pora(null); this.el.parentElement.classList.remove('przy-stole'); this.controls.keys?.clear?.(); const ost = this.partie.at(-1) ?? { wynik: null, stawka: 0, nagroda: { zl: 0, karta: null } }, f = this.koniecF, schowaj = () => { if (!this.on) { this.el.hidden = true; this.wyczysc(); this.bot?.terminate(); this.bot = null; } };
    if (this.ruszaj) { const a = this.el.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(50%)', opacity: 0 }], { duration: 260, easing: 'ease-in' }); a.onfinish = schowaj; setTimeout(schowaj, 400); } else schowaj(); f?.({ ...ost, partie: this.partie });
  }

  // ---------- rysowanie ----------
  get runda() { return this.pod ?? this.s?.widok ?? 0; }
  pora(r) { if (r === this.bylaPora) return; this.bylaPora = r; if (r != null) this.el.dataset.pora = r; this.naPore?.(r); }
  glowa() {
    const s = this.faza === 'przed' ? null : this.s, r = s ? this.runda : 0; this.d.rundy.forEach((b, i) => { const t = s?.stoly[i], zk = (g) => (t.rz[g].some((c) => c.zak) ? '+?' : ''); b.setAttribute('aria-current', i === r); b.disabled = !t; b.dataset.wyn = t?.wyn ?? ''; b.lastChild.textContent = t ? `${G.suma(s, i, 0)}${zk(0)} : ${G.suma(s, i, 1)}${zk(1)}` : ''; });
    this.d.rywal.innerHTML = `<b>${esc(this.rywal.imie)}</b>${s && this.faza === 'gra' ? `, w ręce ${kart(s.reka[1].length)}` : ''}${s && this.stawka && this.faza === 'gra' ? `<em>W puli ${zl(2 * this.stawka)}</em>` : ''}`;
  }
  el1(c, g) { // jeden element na kartę przez całą partię, więc karta z ręki naprawdę przelatuje na stół
    let e = this.karty.get(c.id); if (!e) { e = document.createElement('button'); e.className = 'pk-k'; e.dataset.id = c.id; e.innerHTML = '<div class="pk-obr"></div>'; this.karty.set(c.id, e); e.nowa = g; } return e;
  }
  wpisz(e, klasa, html, znak) { e.className = klasa; if (e.html === html) return; const byl = e.znak; e.html = html; e.znak = znak; e.firstChild.innerHTML = html; if (!this.ruszaj || byl === undefined) return; const o = e.firstChild; if ((byl === 'zak') !== (znak === 'zak')) o.animate([{ transform: 'perspective(600px) rotateY(90deg)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); else if (byl !== znak) o.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.16)', filter: 'brightness(1.35)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' }); }
  rysuj() {
    if (this.faza !== 'gra') return; const s = this.s, r = this.runda, t = s.stoly[r], D = this.d, przed = new Map(), ruszaj = this.ruszaj; if (ruszaj) for (const [id, e] of this.karty) if (e.isConnected) przed.set(id, e.getBoundingClientRect()); this.pora(s.r); this.el.dataset.pora = r; this.glowa();
    const naStole = new Set(); for (const g of [0, 1]) {
      const lista = D.rz[g].querySelector('.pk-lista'), l = t.rz[g].map((c) => { naStole.add(c.id); const e = this.el1(c, g), v = G.sila(s, r, c, g), kryta = g && c.zak && !c.wid; e.disabled = false; this.wpisz(e, `pk-k${c.zak && !kryta ? ' pk-moja' : ''}${this.wybor === c.id ? ' on' : ''}`, kryta ? TYL : mala(c.k, { sila: v }), kryta ? 'zak' : v); e.setAttribute('aria-label', kryta ? 'Zakryta karta rywala' : `${KARTY[c.k].n}, siła ${v}`); return e; });
      if (!g && r === s.r && !s.pas[0] && !s.final && G.nastZakryta(s, 0)) l.push((this.slot ??= Object.assign(document.createElement('span'), { className: 'pk-slot', textContent: 'Następna będzie zakryta' }))); this.ustaw(lista, l);
      const z = t.rz[g].find((c) => c.zak), [n, b, m] = D.rz[g].firstChild.children, suma = String(G.suma(s, r, g)); n.textContent = g ? this.rywal.imie : 'Ty'; m.textContent = [z ? (g && !z.wid ? '+ zakryta' : `+ zakryta ${G.sila(s, r, z, g)}`) : '', r === s.r && s.pas[g] && !s.final ? 'pas' : ''].filter(Boolean).join(', '); if (b.textContent !== suma) { b.textContent = suma; if (ruszaj) b.animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 340, easing: 'ease-out' }); }
      D.rz[g].classList.toggle('pk-gora', t.wyn != null ? t.wyn === g : false);
    }
    const moj = this.mojRuch && this.pod == null; this.ustaw(D.reka, s.reka[0].map((c) => { naStole.add(c.id); const e = this.el1(c, 0), v = G.sila(s, s.r, c, 0); this.wpisz(e, `pk-k pk-wreku${this.wybor === c.id ? ' on' : ''}${moj ? '' : ' pk-nie'}`, mala(c.k, { sila: v }), v); e.setAttribute('aria-label', `${KARTY[c.k].n}, siła ${v}`); return e; })); for (const [id, e] of this.karty) if (!naStole.has(id)) e.remove();
    D.msg.textContent = this.pod != null && this.pod !== s.r ? `Tak wyglądał stół ${PO[this.pod]}.` : this.msg; D.pas.disabled = !moj; D.pas.textContent = this.pewne === 'pas' ? 'Na pewno?' : 'Pasuję'; this.ulozReke(); this.opisz(); this.podpowiedzi(); if (ruszaj) this.lec(przed);
  }
  ustaw(kto, l) { l.forEach((e, i) => { if (kto.children[i] !== e) kto.insertBefore(e, kto.children[i] ?? null); }); while (kto.children.length > l.length) kto.lastChild.remove(); }
  // Karty w ręce zachodzą na siebie, gdy jest ich dużo. Lewa leży na wierzchu, więc zawsze widać siłę w prawym górnym rogu.
  ulozReke() {
    if (this.faza !== 'gra') return; const D = this.d; for (const [kto, odstep] of [[D.reka, 0.07], [D.rz[0].querySelector('.pk-lista'), 0.09], [D.rz[1].querySelector('.pk-lista'), 0.09]]) { const l = [...kto.children], w = l[0]?.offsetWidth; if (!w) continue; const krok = Math.min(w * (1 + odstep), (kto.clientWidth - w - 4) / Math.max(1, l.length - 1)); l.forEach((e, i) => { e.style.marginLeft = i ? `${(krok - w).toFixed(1)}px` : ''; e.style.zIndex = l.length - i; if (kto === D.reka) { const x = l.length > 1 ? (i / (l.length - 1)) * 2 - 1 : 0; e.style.setProperty('--a', `${(x * Math.min(7, l.length * 0.6)).toFixed(2)}deg`); e.style.setProperty('--y', `${(x * x * 4).toFixed(1)}%`); } }); }
  }
  lec(przed) { // płynne przejście z poprzedniego miejsca; nowa karta rywala wychodzi z jego talii
    const talon = this.d.talon.getBoundingClientRect(); for (const [id, e] of this.karty) { if (!e.isConnected) continue; const a = przed.get(id) ?? (e.nowa === 1 ? talon : null), b = e.getBoundingClientRect(); if (!a?.width) { if (!przed.has(id)) e.animate([{ transform: 'translateY(60px) scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 360, easing: 'ease-out' }); continue; } e.nowa = null; const x = a.left - b.left, y = a.top - b.top; if (Math.hypot(x, y) < 3) continue; const daleko = Math.abs(y) > 30; e.animate([{ transform: `translate(${x}px, ${y}px) scale(${(a.width / b.width).toFixed(3)})`, transformOrigin: '0 0', zIndex: 99 }, { transform: 'none', transformOrigin: '0 0', zIndex: 99 }], { duration: daleko ? 460 : 240, easing: 'cubic-bezier(.2, .8, .25, 1)' }); }
  }
  naStole(id) { for (const g of [1, 0]) for (const c of this.s.stoly[this.runda]?.rz[g] ?? []) if (c.id === id) return [c, g]; const c = this.moja(id); return c ? [c, 0] : [null, 0]; }
  opisz() {
    const s = this.s, [c, g] = this.naStole(this.wybor), D = this.d; if (!c || (g && c.zak && !c.wid)) { D.opis.textContent = c ? 'Zakryta karta rywala. Odkryje się na koniec partii.' : ''; if (this.pokazana !== null) { this.pokazana = null; D.podglad.innerHTML = c ? TYL : ''; } return; } const K = KARTY[c.k], bon = G.premia(c.k, this.moja(c.id) ? s.r : this.runda) && !c.bezPory;
    D.opis.innerHTML = `<b>${K.n}</b> <span>${RZ[K.r].toLowerCase()}, ${KLASY[K.t].toLowerCase()}, siła ${K.s}${bon ? ` +${USTAW.premia} za porę` : ''}</span> ${K.o}`; if (this.pokazana !== c.k) { this.pokazana = c.k; D.podglad.innerHTML = karta(c.k); }
  }
  podpowiedzi() {
    const pad = this.przez === 'pad', n = (i) => nameOf(this.rodzaj, i), k = this.faza === 'gra' ? (pad ? [[`krzyżak`, 'wybór karty'], [n(B.A), 'zagraj'], [n(B.Y), 'pasuj'], [`${n(B.LB)} ${n(B.RB)}`, 'poprzednie rundy'], [n(B.B), 'wstań']] : [['← →', 'wybór karty'], ['Enter', 'zagraj'], ['P', 'pasuj'], ['1 2 3', 'poprzednie rundy'], ['Esc', 'wstań']]) : pad ? [['krzyżak', 'wybór i zmiana'], [n(B.A), 'zatwierdź'], [n(B.B), 'wstań']] : [['strzałki', 'wybór i zmiana'], ['Enter', 'zatwierdź'], ['Esc', 'wstań']];
    const h = k.map(([a, b]) => `<span><kbd>${a}</kbd>${b}</span>`).join(''); if (this.byloK !== h) this.d.klawisze.innerHTML = this.byloK = h;
  }

  // ---------- wejście ----------
  wskaz(id, przez) { this.przez = przez; if (this.wybor === id) return; this.karty.get(this.wybor)?.classList.remove('on'); this.wybor = id; this.karty.get(id)?.classList.add('on'); this.dzwiek('krok'); this.opisz(); this.podpowiedzi(); }
  klik(e) {
    const p = e.target.closest('[data-p]'), k = e.target.closest('[data-id]'), t = e.target.closest('[data-t]'); globalThis.document?.activeElement?.blur?.(); this.przez = 'mysz'; if (p) { this.poz = +p.dataset.p; const w = this.lista[this.poz], d = +e.target.closest('[data-d]')?.dataset.d; if (w.zmien) { if (d || w.strzalki) w.zmien(d || 1); this.panel(); } else this.zatwierdz(); return; }
    if (this.faza !== 'gra') return; if (e.target.closest('.pk-pas')) return this.pasuj(); if (e.target.closest('.pk-wstan')) return this.wstan(); if (t) return this.obejrzyj(+t.dataset.t); if (!k) { if (this.zajete) this.pomin?.(); return; } const id = +k.dataset.id, dotyk = e.pointerType === 'touch' && this.wybor !== id; if (this.wybor !== id) this.wskaz(id, 'mysz'); if (this.zajete) return this.pomin?.(); if (!dotyk && this.moja(id)) this.zagraj(id);
  }
  zatwierdz() { if (this.faza === 'gra') { if (this.zajete) return this.pomin?.(); return this.zagraj(); } const w = this.lista[this.poz]; if (w?.nie) return this.dzwiek('odloz'); if (w?.zrob) w.zrob(); else if (w?.zmien) { this.poz = 2; this.panel(); } }
  obejrzyj(r) { const s = this.s; if (this.zajete || !s?.stoly[r]) return; this.pod = r === s.r ? null : r; this.dzwiek('karta'); this.rysuj(); }
  ruch(x, y) {
    if (this.faza !== 'gra') { if (y) { this.poz = (this.poz + y + this.lista.length) % this.lista.length; this.dzwiek('krok'); } else this.lista[this.poz]?.zmien?.(x); return this.panel(); }
    const s = this.s, t = s.stoly[this.runda], R = [t.rz[1], t.rz[0], s.reka[0]]; let i = R.findIndex((l) => l.some((c) => c.id === this.wybor)); if (i < 0) i = 2; let j = Math.max(0, R[i].findIndex((c) => c.id === this.wybor)); if (x) j = R[i].length ? (j + x + R[i].length) % R[i].length : 0;
    if (y) { const e = this.karty.get(this.wybor)?.getBoundingClientRect(), sx = e ? e.left + e.width / 2 : 0; let n = i + y; while (R[n] && !R[n].length) n += y; if (!R[n]) return; i = n; j = R[i].map((c, q) => { const b = this.karty.get(c.id)?.getBoundingClientRect(); return [b ? Math.abs(b.left + b.width / 2 - sx) : 1e9, q]; }).sort((a, b) => a[0] - b[0])[0][1]; } const c = R[i][j]; if (this.pewne) { this.pewne = null; this.mowTure(); } if (c) this.wskaz(c.id, this.przez);
  }
  klawisz(e) { // true = klawisz należy do partii
    if (!this.on) return false; const c = e.code, r = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }[c]; if (this.przez !== 'klawiatura') { this.przez = 'klawiatura'; this.podpowiedzi(); } if (r) { this.ruch(...r); return true; } if (e.repeat) return true;
    if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') this.zatwierdz(); else if (c === 'KeyP') this.pasuj(); else if (/^Digit[123]$/.test(c) && this.faza === 'gra') this.obejrzyj(+c.at(-1) - 1); else if (c === 'Escape' || c === 'Backspace') this.wstan(); return true;
  }
  wstan() { if (this.faza !== 'gra') return this.zamknij(); if (this.pod != null) { this.pod = null; return this.rysuj(); } this.poddaj(); }
  pad(p, now) {
    if (this.rodzaj !== p.kind) this.rodzaj = p.kind; if (p.any && this.przez !== 'pad') { this.przez = 'pad'; this.podpowiedzi(); } if (p.hit(B.A)) return this.zatwierdz(); if (p.hit(B.B)) return this.wstan(); if (this.faza === 'gra') { if (p.hit(B.Y)) return this.pasuj(); if (p.hit(B.LB)) return this.obejrzyj(Math.max(0, this.runda - 1)); if (p.hit(B.RB)) return this.obejrzyj(Math.min(this.s.r, this.runda + 1)); }
    const x = p.on(B.LEFT) || p.lx < -0.55 ? -1 : p.on(B.RIGHT) || p.lx > 0.55 ? 1 : 0, y = p.on(B.UP) || p.ly > 0.55 ? -1 : p.on(B.DOWN) || p.ly < -0.55 ? 1 : 0; if (!x && !y) { this.powt = 0; return; } if (this.powt && now < this.powt) return; this.ruch(y ? 0 : x, y); this.powt = now + (this.powt ? 130 : 340);
  }
  klatka(now) { if (!this.on) return; const p = this.controls.pad?.poll?.(); if (p) this.pad(p, now); }
}
