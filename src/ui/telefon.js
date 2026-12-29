import './telefon.css';
import { B, nameOf } from '../player/gamepad.js';
import { STACJE } from '../radio/piosenki.js';
import { folder } from '../radio/pliki.js';
import { TAPETA, IKONY } from './telefon-rysunki.js';
import { Talia } from '../karty/apka.js';
import { kontakty } from '../gracz/kontakty.js';
import { wiadomosci } from '../gracz/wiadomosci.js';
// Telefon gracza: krzyżak w lewo na padzie albo klawisz P. Gra toczy się dalej, telefon zabiera tylko krzyżak, A i B (na klawiaturze strzałki, Enter i Esc).
// Trzy stany: „ukryty”, „otwarty” i „nizej” (samo okienko z filmem w rogu, bo film z YouTube musi być widoczny, dopóki gra).
const MOJE = new Set([B.UP, B.DOWN, B.LEFT, B.RIGHT, B.A, B.B]), esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const GODZINA = { day: 12 * 60 + 40, golden: 19 * 60 + 25, night: 23 * 60 + 5 }, DZIEN = new Intl.DateTimeFormat('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' }), PODPOWIEDZ = 7000;
const DLON = (pora) => `${import.meta.env?.BASE_URL ?? '/'}img/telefon/dlon-${{ golden: 'zlota', night: 'noc' }[pora] ?? 'dzien'}.webp`;
const BAZA = (ekran) => (ekran === 'zdjecie' ? 'zdjecia' : ekran === 'wiadomosc' ? 'wiadomosci' : ekran.split('-')[0]); // aplikacja, do której należy ekran
const KOLUMNY = (n) => (n > 5 ? Math.ceil(n / 2) : n); // od sześciu ikon dok ma dwa rzędy
const minuty = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, SLUPKI = '<i class="slupki"><u></u><u></u><u></u><u></u></i>';
// Sprężyna jako krzywa CSS: rozwiązanie tłumionego oscylatora. `odbicie` 0 = bez przeskoku.
export function sprezyna(odbicie = 0.2, n = 36) {
  const z = 1 - odbicie, w = 7.4 / z, d = w * Math.sqrt(Math.max(1e-4, 1 - z * z)), l = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return +(1 - Math.exp(-z * w * t) * (Math.cos(d * t) + ((z * w) / d) * Math.sin(d * t))).toFixed(4); }); l[n] = 1; return `linear(${l.join(', ')})`;
}
const zna = (w) => globalThis.CSS?.supports?.('transition-timing-function', w), KRZYWA = (o) => { const w = sprezyna(o); return zna(w) ? w : 'cubic-bezier(.2, .9, .25, 1)'; };

export class Telefon {
  // radio: src/radio/radio.js; aparat: src/ui/aparat.js; mixer: szyny głośności; pora(): id pory dnia; naDesce(): widać całą postać, więc telefon trzyma ona (src/player/telefon-reka.js), a nie dłoń na ekranie.
  constructor(root, { controls, radio, aparat, mixer, pora = () => 'day', naDesce = () => false, poGlosnosci = () => {}, karty = {}, dzwonek = () => {} }) {
    Object.assign(this, { controls, radio, aparat, mixer, pora, naDesce, poGlosnosci }); this.stan = 'ukryty'; this.ekran = 'pulpit'; this.wiersz = 2; this.wiersze = []; this.przez = 'klawiatura'; this.rodzaj = 'xbox'; this.start = performance.now(); this.powt = 0; this.dawny = null; this.pomoc = 0; this.ruszaj = !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const el = (this.el = document.createElement('div')); el.className = 'telefon'; el.dataset.stan = 'ukryty'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Telefon'); this.lagodna = KRZYWA(0); this.zywa = KRZYWA(0.22); el.style.setProperty('--lagodna', this.lagodna); el.style.setProperty('--zywa', this.zywa);
    el.innerHTML = `<div class="ekran"><div class="pulpit"><div class="tapeta">${TAPETA}</div><p class="duzy"><small></small><b></b></p><div class="nad"></div><div class="dok"></div></div>
      <div class="apka" hidden><div class="okladka"></div><div class="tresc"></div></div><div class="film" hidden></div>
      <header><b class="zegar"></b><div class="wyspa"><i class="znaczek"></i>${SLUPKI}</div><span class="zasieg">${IKONY.zasieg}</span></header><i class="kreska"></i></div><img class="reka" alt="" draggable="false"><p class="podpowiedz"></p><p class="regulamin">Regulamin YouTube wymaga, by film był zawsze widoczny</p>`;
    root.append(el); const $ = (s) => el.querySelector(s); this.szyba = $('.ekran'); this.dom = $('.pulpit'); this.dok = $('.dok'); this.nad = $('.nad'); this.apka = $('.apka'); this.tresc = $('.tresc'); this.stopka = $('.podpowiedz'); this.film = $('.film'); this.zegar = $('.zegar'); this.okladka = $('.okladka'); this.dlon = $('.reka'); this.wDloni();
    el.addEventListener('click', (e) => { const w = e.target.closest('[data-i]'), t = e.target.closest('[data-w]'), s = e.target.closest('.suwak'); document.activeElement?.blur?.(); this.przez = 'mysz'; if (s) return; if (t || e.target.closest('.kreska')) this.wroc(); else if (w) { this.wiersz = Number(w.dataset.i); this.wybierz(Number(e.target.closest('[data-d]')?.dataset.d ?? 0)); } this.rysuj(); });
    const suwak = (e) => { const s = e.type === 'pointerdown' ? e.target.closest('.suwak') : this.ciagnie; if (!s?.isConnected) return; if (e.type === 'pointerdown') { this.ciagnie = s; el.setPointerCapture?.(e.pointerId); } const q = s.getBoundingClientRect(); this.ustawGlos((e.clientX - q.left) / q.width); };
    el.addEventListener('pointerdown', suwak); el.addEventListener('pointermove', suwak); for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, () => { this.ciagnie = null; });
    // Kliknięcie w film oddaje klawiaturę ramce YouTube, więc zaraz potem wraca ona do gry.
    addEventListener('blur', () => setTimeout(() => { if (document.activeElement?.tagName === 'IFRAME' && el.contains(document.activeElement)) { document.activeElement.blur(); window.focus(); } }, 80));
    this.talia = new Talia(this, { root, ...karty }); this.dzwonek = dzwonek; this.ban = document.createElement('button'); this.ban.type = 'button'; this.ban.className = 'sms-baner'; this.ban.hidden = true; this.ban.addEventListener('click', () => { this.przez = 'mysz'; this.rozmowa(this.banId); }); root.append(this.ban); wiadomosci.sluchaj((id, t) => this.sms(id, t));
    folder.ostatni().then((f) => { this.dawny = f; if (f?.zgoda) f.wczytaj().then((l) => l && this.radio.dodajPliki(l)).catch(() => {}); });
  }
  get otwarty() { return this.stan === 'otwarty'; }
  // Dopóki jest coś nieprzeczytanego, telefon otwiera się od razu na rozmowie.
  otworz() { if (this.otwarty) return; const nowy = wiadomosci.watki.find((w) => w.nowe); if (nowy && this.ekran !== 'wiadomosc') { this.ekran = 'wiadomosc'; this.kto = nowy.id; this.wiersz = 0; this.apka.hidden = false; } this.powiadom(null); this.mapa?.przygotuj(); setTimeout(() => this.otwarty && this.talia.przygotuj(), 700); const zFilmu = this.stan === 'nizej'; this.stan = 'otwarty'; this.odswiez(); this.pomoc = performance.now() + PODPOWIEDZ; document.exitPointerLock?.(); this.wDloni(); this.rysuj(true); this.wyjmij(zFilmu); if (this.ekran === 'wiadomosc') wiadomosci.przeczytane(this.kto); }
  // Z kieszeni: przedramię unosi się z prawego dolnego rogu, a nadgarstek odwraca ekran do oczu. Z okienkiem filmu ruch jest krótszy, żeby film nie znikał z ekranu.
  wyjmij(zFilmu) {
    const el = this.el; if (!this.ruszaj || !el.classList.contains('w-dloni')) return; const gdzie = (x, y, a, b) => `perspective(1500px) translate(${x}px, ${y}px) rotate(${a}deg) rotateY(${b}deg)`, dol = el.offsetHeight;
    const kroki = [{ transform: gdzie(210, dol + 150, -34, -46), easing: 'cubic-bezier(.35, .1, .5, 1)' }, { transform: gdzie(64, dol * 0.34, -17, -30), offset: 0.46, easing: 'cubic-bezier(.35, 0, .25, 1)' }, { transform: gdzie(-5, -9, 1.6, 3), offset: 0.84, easing: 'ease-in-out' }, { transform: gdzie(0, 0, 0, 0) }]; if (zFilmu) { kroki.shift(); kroki[0].offset = 0; kroki[1].offset = 0.7; }
    this.wyj?.cancel(); el.style.transition = 'none'; this.wyj = el.animate(kroki, { duration: zFilmu ? 520 : 860 }); this.wyj.onfinish = this.wyj.oncancel = () => { el.style.transition = ''; };
  }
  // Dłoń z rękawem w świetle danej pory dnia; na desce telefon trzyma widoczna postać.
  wDloni() { const a = DLON(this.pora()); if (this.dlon.getAttribute('src') !== a) this.dlon.src = a; this.el.classList.toggle('w-dloni', !this.naDesce()); }
  // Schowanie: gdy gra film, zostaje samo okienko z filmem; w innym razie znika wszystko.
  schowaj() { this.wyj?.cancel(); this.el.style.transition = ''; if (this.aparat.on) this.zamknijAparat(); this.stan = 'ukryty'; this.rysuj(); }
  wroc() { if (this.aparat.on) return this.zamknijAparat(); if (this.ekran === 'pulpit') return this.schowaj(); if (this.ekran === 'zdjecie') return this.idz('zdjecia', -1); if (this.ekran === 'wiadomosc') return this.idz('wiadomosci', -1); this.idz('pulpit'); }
  // Przejścia jak w telefonie: aplikacja wyrasta z ikony i do niej wraca, a kolejne strony wjeżdżają z boku (`bok` 1 albo -1).
  idz(ekran, bok = 1) {
    const byl = this.ekran; if (byl === ekran) return this.rysuj(true); this.ekran = ekran; this.wiersz = ekran === 'pulpit' ? Math.max(0, this.pulpit().findIndex((q) => q.ekran === BAZA(byl))) : 0;
    this.odswiez(); this.rysuj(true); if (byl === 'pulpit') this.zIkony(ekran, true); else if (ekran === 'pulpit') this.zIkony(byl, false); else if (this.ruszaj && bok) this.tresc.animate([{ transform: `translateX(${bok * 70}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: this.lagodna });
  }
  zIkony(ekran, otwiera) {
    const a = this.apka, i = this.pulpit().findIndex((q) => q.ekran === BAZA(ekran)), ik = this.dom.querySelector(`[data-i="${i}"]`); this.ruch2?.cancel(); a.hidden = false; const koniec = () => { a.hidden = this.ekran === 'pulpit'; if (a.hidden) a.dataset.ekran = ''; }; if (!this.ruszaj || !ik) return koniec();
    const E = this.szyba.getBoundingClientRect(), q = this.miejsceIkony(ik), k = q.w / E.width, maly = { transform: `translate(${q.x}px, ${q.y}px) scale(${k})`, clipPath: `inset(0 0 ${E.height - q.h / k}px 0 round ${q.r / k}px)` }, duzy = { transform: 'none', clipPath: 'inset(0 0 0px 0 round 44px)' };
    this.ruch2 = a.animate(otwiera ? [{ ...maly, opacity: 0 }, { opacity: 1, offset: 0.12 }, { ...duzy, opacity: 1 }] : [{ ...duzy, opacity: 1 }, { opacity: 1, offset: 0.55 }, { ...maly, opacity: 0 }], { duration: otwiera ? 520 : 420, easing: this.lagodna }); this.ruch2.onfinish = koniec;
  }
  // Miejsce ikony albo widżetu bez powiększenia, które pulpit ma w tle aplikacji.
  miejsceIkony(b) { let x = 0, y = 0; for (let n = b; n && n !== this.szyba; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } const ik = b.classList.contains('app') && b.querySelector('svg'); if (!ik) return { x, y, w: b.offsetWidth, h: b.offsetHeight, r: 26 }; const w = ik.clientWidth || 58; return { x: x + (b.offsetWidth - w) / 2, y: y + 8, w, h: w, r: w * 0.24 }; }
  // ---------- mapy ----------
  // Telefon się chowa, a kamera odjeżdża w górę (src/ui/mapa.js). Film z YouTube zostaje na wierzchu, nad mapą.
  otworzMape() { if (!this.mapa || this.mapa.on) return; this.schowaj(); this.controls.keys.clear(); this.mapa.otworz(); }
  // ---------- karty ----------
  // „Twoja Talia” zajmuje cały ekran (src/karty/apka.js); po jej zamknięciu telefon wraca na ekran początkowy.
  otworzTalie() { if (this.talia.on) return; const q = this.dom.querySelector('.wt-widget')?.getBoundingClientRect(); this.schowaj(); this.controls.keys?.clear(); document.exitPointerLock?.(); this.talia.otworz(q); }
  // ---------- aparat ----------
  // Film z YouTube nie może grać, gdy go nie widać, więc na czas zdjęć radio z YouTube staje. Własne pliki grają dalej.
  otworzAparat() { this.wznow = this.radio.film && this.radio.gra; if (this.wznow) this.radio.pauza(); this.aparat.otworz(); if (navigator.userActivation?.isActive) this.controls.lock(); this.rysuj(); }
  zamknijAparat() { this.aparat.zamknij(); if (this.wznow) this.radio.graj(); this.wznow = false; this.rysuj(true); }
  // ---------- wejście ----------
  // Zwraca pada bez przycisków, które zabrał telefon.
  pad(p, now) {
    if (this.mapa?.on) return this.bez(p); if (this.rodzaj !== p.kind) this.rodzaj = p.kind; if (!this.otwarty) { if (!p.hit(B.LEFT) || p.on(B.LB)) return p; this.przez = 'pad'; this.otworz(); return this.bez(p); }
    if ([...MOJE].some((i) => p.hit(i))) this.przez = 'pad'; const y = p.on(B.UP) ? -1 : p.on(B.DOWN) ? 1 : 0, x = p.on(B.LEFT) ? -1 : p.on(B.RIGHT) ? 1 : 0, nowy = [B.UP, B.DOWN, B.LEFT, B.RIGHT].some((i) => p.hit(i));
    if ((y || x) && (nowy || now > this.powt)) { this.powt = now + (nowy ? 340 : this.aparat.on ? 60 : 110); this.ruch(x, y, nowy); } if (p.hit(B.A)) this.zatwierdz(); else if (p.hit(B.B)) { this.wroc(); this.trzymaB = now; } else if (!p.on(B.B)) this.trzymaB = 0; else if (this.trzymaB && now - this.trzymaB > 450) { this.trzymaB = 0; this.schowaj(); } return this.bez(p);
  }
  bez(p) { return { ...p, on: (i) => !MOJE.has(i) && p.on(i), hit: (i) => !MOJE.has(i) && p.hit(i), value: (i) => (MOJE.has(i) ? 0 : p.value(i)) }; }
  // Klawisz; true, gdy nie ma trafić do gry.
  klawisz(e) {
    if (this.mapa?.on) return this.mapa.klawisz(e); if (this.talia.on) return this.talia.klawisz(e); const c = e.code; if (c === 'KeyP') { if (!e.repeat) { this.przez = 'klawiatura'; this.otwarty ? this.schowaj() : this.otworz(); } return true; } if (!this.otwarty) return false;
    const r = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[c]; if (r) { this.przez = 'klawiatura'; this.ruch(...r, !e.repeat); return true; }
    if (c === 'Enter' || c === 'NumpadEnter') { if (!e.repeat) { this.przez = 'klawiatura'; this.zatwierdz(); } return true; } if (c === 'Escape' || c === 'Backspace') { this.przez = 'klawiatura'; this.wroc(); return true; } return false;
  }
  ruch(x, y, nowy = true) {
    if (this.aparat.on) { if (y) this.aparat.zoom(-y); else if (nowy && x < 0) { this.zamknijAparat(); this.idz('zdjecia'); } return; }
    const W = this.wiersze, w = W[this.wiersz], n = W.length; if (!n) return; const kol = w?.kolumny ?? 1, grupa = (i) => W[i]?.grupa;
    if (x && w?.zmien) w.zmien(x); else if (x) { const i = this.wiersz + x; if (kol > 1 && grupa(i) === w.grupa) this.wiersz = i; }
    else if (nowy || (this.wiersz + y >= 0 && this.wiersz + y < n)) {
      let i = this.wiersz + y * kol; if (kol > 1 && grupa(i) !== w.grupa) { i = this.wiersz; while (i >= 0 && i < n && grupa(i) === w.grupa) i += y; } i = (i + n) % n;
      if (grupa(i) && grupa(i) !== w.grupa) while (i > 0 && grupa(i - 1) === grupa(i)) i--; this.wiersz = i; // do grupy przycisków wchodzi się na pierwszy
    }
    this.rysuj(true);
  }
  zatwierdz() { if (this.aparat.on) return this.aparat.zdjecie(); this.stuk(); this.wybierz(0); this.rysuj(true); }
  stuk() { const b = this.przyciski()[this.wiersz]; if (b && this.ruszaj) b.animate([{ scale: 1 }, { scale: 0.94, offset: 0.35 }, { scale: 1 }], { duration: 240, easing: 'ease-out' }); }
  wybierz(d = 0) { const w = this.wiersze[this.wiersz]; if (!w) return; if (d && w.zmien) w.zmien(d); else if (w.zrob) w.zrob(); else w.zmien?.(1); }
  // ---------- ekrany ----------
  // Przycisk chowania z klawiszem, którym zrobi się to samo bez szukania go na ekranie.
  chowanie(klasa) { return { klasa: `${klasa} schowaj`, html: `${IKONY.schowaj}<span>Schowaj telefon</span><kbd>${this.przez === 'pad' ? `przytrzymaj ${nameOf(this.rodzaj, B.B)}` : 'P'}</kbd>`, zrob: () => this.schowaj() }; }
  pulpit() { return [{ klasa: 'wt-widget', ekran: 'talia', nazwa: 'Twoja Talia', html: this.talia.widget(), zrob: () => this.otworzTalie() }, this.chowanie('pigula'), { klasa: 'app', kolumny: 4, grupa: 'dok', ekran: 'radio', html: `${IKONY.radio}<span>Radio</span>`, zrob: () => this.idz('radio') }, { klasa: 'app', kolumny: 4, grupa: 'dok', html: `${IKONY.mapy}<span>Mapy</span>`, zrob: () => this.otworzMape() }, { klasa: 'app', kolumny: 4, grupa: 'dok', html: `${IKONY.aparat}<span>Aparat</span>`, zrob: () => this.otworzAparat() }, { klasa: 'app', kolumny: 4, grupa: 'dok', ekran: 'zdjecia', html: `${IKONY.zdjecia}<span>Zdjęcia</span>`, zrob: () => this.idz('zdjecia') }, { klasa: 'app', kolumny: 4, grupa: 'dok', ekran: 'wiadomosci', html: `${IKONY.wiadomosci}${wiadomosci.ile ? `<em class="licznik">${wiadomosci.ile}</em>` : ''}<span>Wiadomości</span>`, zrob: () => this.idz('wiadomosci') }, ...(kontakty.lista.length ? [{ klasa: 'app', kolumny: 4, grupa: 'dok', ekran: 'kontakty', html: `${IKONY.kontakty}<span>Kontakty</span>`, zrob: () => this.idz('kontakty') }] : [])].map((q, _, l) => (q.grupa === 'dok' ? { ...q, kolumny: KOLUMNY(l.length - 2) } : q)); }
  // Numery zdobyte w misjach (src/gracz/kontakty.js); wybrany kontakt odbiera i mówi jedno zdanie.
  kontaktyRzedy() { return [...kontakty.lista.map((k) => ({ klasa: 'rzad', html: `${IKONY.sluchawka}<span>${esc(k.imie)}<small>${esc(k.opis)}</small></span>`, zrob: () => { this.odebral = { id: k.id, tekst: kontakty.zadzwon(k.id) }; this.rysuj(); } })), this.chowanie('rzad')]; }
  // ---------- wiadomości ----------
  // Wątki i odpowiedzi: src/gracz/wiadomosci.js. Nowy SMS spada na ekran gry jako powiadomienie, z dowolnego miejsca w mieście.
  sms(id, tekst) { const tu = this.otwarty && this.ekran === 'wiadomosc' && this.kto === id; if (tekst) { this.dzwonek(); if (tu) wiadomosci.przeczytane(id); else this.powiadom(id, tekst); } this.rysuj(tu); }
  powiadom(id, tekst) { const el = this.ban; clearTimeout(this.banT); el.hidden = !id; if (!id) return; this.banId = id; const imie = wiadomosci.lista.find((w) => w.id === id)?.imie ?? '', pad = this.przez === 'pad' || this.controls.pad?.raw; el.innerHTML = `<i>${esc(imie[0] ?? '')}</i><span><b>${esc(imie)}</b>${esc(tekst)}</span><small><kbd>${pad ? 'krzyżak ◀' : 'P'}</kbd>Odpisz</small>`; this.banT = setTimeout(() => this.powiadom(null), 20000); }
  rozmowa(id) { this.kto = id; this.powiadom(null); if (this.otwarty) { if (this.ekran !== 'wiadomosc') this.idz('wiadomosc'); } else { this.ekran = 'wiadomosc'; this.wiersz = 0; this.otworz(); } wiadomosci.przeczytane(id); this.rysuj(true); }
  wiadomosciRzedy() { return [...wiadomosci.lista.map((w) => ({ klasa: `rzad watek${w.nowe ? ' nowy' : ''}`, html: `<i>${esc(w.imie[0])}</i><span>${esc(w.imie)}<small>${esc(wiadomosci.pisza[w.id] ? 'pisze…' : w.l.at(-1)?.[1] ?? '')}</small></span>${w.nowe ? `<em class="licznik">${w.nowe}</em>` : ''}`, zrob: () => { this.kto = w.id; this.idz('wiadomosc'); wiadomosci.przeczytane(w.id); } })), this.chowanie('rzad')]; }
  wiadomoscRzedy() { return [...(wiadomosci.pyta[this.kto]?.o ?? []).map((t, i) => ({ klasa: 'odpisz', html: esc(t), zrob: () => { wiadomosci.odpowiedz(this.kto, i); this.wiersz = 0; } })), this.chowanie('rzad')]; }
  ustawGlos(v) { this.mixer.set('radio', Math.min(1, Math.max(0, Math.round(v * 20) / 20))); this.poGlosnosci(); this.glos(); }
  async wybierzFolder(f) {
    const R = this.radio; if (navigator.userActivation && !navigator.userActivation.isActive) { R.stan = 'Przeglądarka otworzy folder tylko po kliknięciu myszą albo klawiszu Enter.'; return this.rysuj(); }
    try { const l = await f(); if (l) { R.dodajPliki(l); this.dawny = null; } } catch (e) { R.stan = `Nie udało się otworzyć folderu: ${e.message}`; } this.rysuj();
  }
  radioRzedy() {
    const R = this.radio, pliki = R.zrodlo === 'pliki', S = R.stacja, mam = new Map(R.lista.map((p) => [p.wzor ?? p, p])), ta = R.teraz?.p ?? R.kolejka.find((q) => q.p)?.p;
    const W = [{ klasa: 'guz graj', kolumny: 2, grupa: 'graj', nazwa: R.gra ? 'Zatrzymaj' : 'Graj', html: R.gra ? IKONY.pauza : IKONY.graj, zrob: () => R.przelacz() }, { klasa: 'guz', kolumny: 2, grupa: 'graj', nazwa: 'Następna piosenka', html: IKONY.dalej, zrob: () => R.nastepna() }, { klasa: 'glosnosc', nazwa: 'Głośność', html: `${IKONY.cicho}<i class="suwak"><em></em></i>${IKONY.glosno}`, zrob: () => {}, zmien: (d) => this.ustawGlos(this.mixer.vol.radio + d * 0.1) }, this.chowanie('rzad')];
    STACJE.forEach((s, i) => W.push({ klasa: `stacja ${s.id}${i === R.nr ? ' on' : ''}`, kolumny: 2, grupa: 'stacje', html: `<strong>${s.nazwa}</strong><small>${i === R.nr ? (R.gra ? 'Na antenie' : 'Wybrana') : 'Przełącz'}</small>`, zrob: () => { if (i !== R.nr) { R.ustawStacje(i); if (!R.gra && R.lista.length) R.graj(); } else R.przelacz(); } }));
    W.push({ klasa: 'zrodlo', nazwa: 'Skąd grać', html: '<i class="wybor"><u>YouTube</u><u>Moje pliki</u></i>', zmien: () => R.ustawZrodlo(pliki ? 'youtube' : 'pliki') });
    if (pliki) { if (this.dawny && !R.pliki) W.push({ klasa: 'rzad', html: `${IKONY.folder}<span>Wczytaj znowu folder „${esc(this.dawny.nazwa)}”</span>`, zrob: () => this.wybierzFolder(this.dawny.wczytaj) }); W.push({ klasa: 'rzad', html: `${IKONY.folder}<span>${R.pliki ? 'Zmień folder z piosenkami' : 'Wybierz folder z piosenkami'}<small>${R.pliki ? `Znalezione: ${R.lista.length}` : 'Pliki zostają na Twoim dysku'}</small></span>`, zrob: () => this.wybierzFolder(folder.wybierz) }); }
    const wlasne = pliki ? R.lista.filter((p) => p.wlasna) : [];
    S.piosenki.forEach((p, i) => { const q = pliki ? mam.get(p) : p, da = q && R.dostepna(q), gra = q && q === ta; W.push({ naglowek: i ? '' : 'Polecane piosenki', klasa: `piosenka${da ? '' : ' brak'}${gra ? ' gra' : ''}${i ? '' : ' pierwsza'}${i === S.piosenki.length - 1 ? ' ostatnia' : ''}`, html: `<span><b>${esc(p.t)}</b><small>${esc(p.a)}${!pliki && p.film ? `, film: ${esc(p.film)}` : ''}</small></span>${gra ? SLUPKI : `<i>${da ? minuty(p.s) : pliki ? 'brak pliku' : 'niedostępna'}</i>`}`, zrob: () => { if (da) R.graj(q); } }); });
    wlasne.forEach((p, i) => W.push({ naglowek: i ? '' : 'Inne z Twojego folderu', klasa: `piosenka${p === ta ? ' gra' : ''}${i ? '' : ' pierwsza'}${i === wlasne.length - 1 ? ' ostatnia' : ''}`, html: `<span><b>${esc(p.t)}</b><small>${esc(p.a)}</small></span>${p === ta ? SLUPKI : ''}`, zrob: () => R.graj(p) })); return W;
  }
  zdjeciaRzedy() { const Z = this.aparat.zdjecia; return [{ klasa: 'rzad', html: `${IKONY.aparat}<span>Zrób zdjęcie</span>`, zrob: () => this.otworzAparat() }, this.chowanie('rzad'), ...Z.map((z) => ({ klasa: 'fotka', kolumny: 3, grupa: 'fotki', nazwa: `Zdjęcie z ${z.kiedy}`, html: `<img src="${z.url}" alt="">`, zrob: () => { this.wybrane = z; this.idz('zdjecie'); } }))]; }
  zdjecieRzedy() { const z = this.wybrane; return [{ klasa: 'guzik', kolumny: 2, grupa: 'foto', html: `${IKONY.zapisz}<span>Zapisz</span>`, zrob: () => this.aparat.zapisz(z) }, { klasa: 'guzik zly', kolumny: 2, grupa: 'foto', html: `${IKONY.kosz}<span>Usuń</span>`, zrob: () => { this.aparat.usun(z); this.idz('zdjecia', -1); } }]; }
  // Część ekranu, której się nie wybiera.
  gora() {
    if (this.ekran === 'zdjecia') return `<h2><button data-w="1" aria-label="Wróć">‹</button>Zdjęcia</h2>${this.aparat.zdjecia.length ? '' : '<p class="nota">Nie ma jeszcze żadnych zdjęć.</p>'}`;
    if (this.ekran === 'kontakty') { const q = this.odebral, k = q && kontakty.lista.find((w) => w.id === q.id); return `<h2><button data-w="1" aria-label="Wróć">‹</button>Kontakty</h2>${k ? `<p class="rozmowa"><b>${esc(k.imie)}</b>${esc(q.tekst)}</p>` : ''}`; }
    if (this.ekran === 'wiadomosci') return `<h2><button data-w="1" aria-label="Wróć">‹</button>Wiadomości</h2>${wiadomosci.watki.length ? '' : '<p class="nota">Na razie nikt nie napisał.</p>'}`;
    if (this.ekran === 'wiadomosc') { const w = wiadomosci.lista.find((q) => q.id === this.kto); return `<h2 class="kto"><button data-w="1" aria-label="Wróć">‹</button><small>${esc(w?.imie ?? '')}</small></h2><div class="czat">${(w?.l ?? []).map(([k, t]) => `<p class="${k}">${esc(t)}</p>`).join('')}${wiadomosci.pisza[this.kto] ? '<p class="on kropki"><i></i><i></i><i></i></p>' : ''}</div>`; }
    if (this.ekran === 'zdjecie') return `<h2><button data-w="1" aria-label="Wróć">‹</button><small>${esc(this.wybrane.kiedy)}</small></h2><img class="duze" src="${this.wybrane.url}" alt="Zdjęcie z ${esc(this.wybrane.kiedy)}">`;
    const R = this.radio, q = R.teraz, p = q?.p; return `<div class="utwor${R.stan ? ' uwaga' : ''}"><b>${esc(p ? p.t : q ? (q.za ? `Zaraz: ${q.za.t}` : 'Wiadomości z miasta') : R.stacja.nazwa)}</b><small>${esc(R.stan || (p ? p.a || R.stacja.nazwa : q ? R.stacja.nazwa : 'Radio'))}</small></div><div class="postep"><i><em></em></i><span></span><span></span></div>`;
  }
  // ---------- rysowanie ----------
  // Treść składana od nowa po każdym wyjęciu telefonu i zmianie ekranu, na wypadek gdyby przeglądarka zgubiła jej obraz, gdy była ukryta.
  odswiez() { const t = this.tresc; this.bylo = null; t.style.display = 'none'; void t.offsetHeight; t.style.display = ''; }
  // Przewija samą listę. scrollIntoView ruszało też ramki nad nią, a płynny ruch w trakcie wymiany treści gubił w Safari obraz.
  przewin(b, plynnie) { if (this.ekran === 'wiadomosc') { this.tresc.scrollTop = 1e5; return; } const t = this.tresc, H = t.clientHeight, y = !b || this.wiersz < 3 ? 0 : Math.max(0, Math.min(b.offsetTop - 26, Math.max(t.scrollTop, b.offsetTop + b.offsetHeight + 34 - H))); if (Math.abs(y - t.scrollTop) < 1) return; if (plynnie && this.ruszaj) t.scrollTo({ top: y, behavior: 'smooth' }); else t.scrollTop = y; }
  godzina() { const m = (GODZINA[this.pora()] ?? 720) + Math.floor((performance.now() - this.start) / 60000); return `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`; }
  przyciski() { return (this.ekran === 'pulpit' ? this.dom : this.tresc).querySelectorAll('[data-i]'); }
  html(W, od = 0) { return W.map((w, i) => `${w.naglowek ? `<h3>${w.naglowek}</h3>` : ''}<button data-i="${i + od}" class="${w.klasa}"${w.nazwa ? ` aria-label="${esc(w.nazwa)}"` : ''}>${w.html}</button>`).join(''); }
  rysuj(pokaz = false) {
    const R = this.radio, el = this.el; if (!this.otwarty) this.stan = R.film && (R.gra || (this.stan === 'nizej' && R.teraz)) ? 'nizej' : 'ukryty'; // dopóki film gra, musi być widoczny; zatrzymany kliknięciem zostaje, żeby dało się go kliknąć jeszcze raz
    const film = R.film && (R.gra || (this.stan !== 'ukryty' && !!R.teraz));
    el.dataset.stan = this.aparat.on ? 'aparat' : this.stan; el.dataset.ekran = this.ekran; el.dataset.stacja = R.stacja.id; el.classList.toggle('gra', R.gra); el.classList.toggle('z-filmem', film); this.film.hidden = !film;
    if (this.stan === 'ukryty' && !el.dataset.byl) return; el.dataset.byl = '1'; this.czas(); if (!this.otwarty || this.aparat.on) return;
    const D = this.pulpit(), nad = this.html(D.slice(0, 2)); const dok = this.html(D.slice(2), 2); if (this.bylDok !== dok) { this.dok.innerHTML = this.bylDok = dok; this.dok.style.setProperty('--ile', KOLUMNY(D.length - 2)); this.el.classList.toggle('dwa-rzedy', D.length > 7); } /* szósta ikona dochodzi z pierwszym kontaktem, a licznik z nową wiadomością */ if (this.byloNad !== nad) this.nad.innerHTML = this.byloNad = nad;
    this.wiersze = { pulpit: () => this.pulpit(), radio: () => this.radioRzedy(), zdjecia: () => this.zdjeciaRzedy(), zdjecie: () => this.zdjecieRzedy(), kontakty: () => this.kontaktyRzedy(), wiadomosci: () => this.wiadomosciRzedy(), wiadomosc: () => this.wiadomoscRzedy() }[this.ekran](); this.wiersz = Math.max(0, Math.min(this.wiersze.length - 1, this.wiersz));
    if (this.ekran !== 'pulpit') { this.apka.hidden = false; this.apka.dataset.ekran = this.ekran; }
    if (this.ekran !== 'pulpit') {
      this.okladka.className = `okladka ${R.stacja.id}`; const o = `<strong>${R.stacja.nazwa}</strong>${SLUPKI}`; if (this.bylaOkl !== o) this.okladka.innerHTML = this.bylaOkl = o;
      const html = `${this.gora()}<div class="lista">${this.html(this.wiersze)}</div>${this.ekran === 'radio' ? '<p class="nota">Gra nie zawiera tych nagrań, a artyści nie są z nią związani.</p>' : ''}`;
      const nowa = html !== this.bylo; if (nowa) { const top = this.tresc.scrollTop, ten = this.tresc.dataset.ekran === this.ekran, t0 = this.tresc.querySelector('.utwor b')?.textContent; this.tresc.innerHTML = this.bylo = html; this.tresc.dataset.ekran = this.ekran; this.tresc.scrollTop = ten ? top : 0; const u = this.tresc.querySelector('.utwor'); if (ten && u && this.ruszaj && u.firstChild.textContent !== t0) u.animate([{ transform: 'translateY(8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: this.lagodna }); }
      const w = this.tresc.querySelector('.wybor'); if (w) w.dataset.k = R.zrodlo === 'pliki' ? 1 : 0; this.glos(); this.postep(); this.nowa = nowa;
    }
    const l = this.przyciski(); l.forEach((b, i) => b.classList.toggle('wsk', i === this.wiersz && this.przez !== 'mysz')); if (pokaz && this.ekran !== 'pulpit') this.przewin(l[this.wiersz], !this.nowa);
    const A = nameOf(this.rodzaj, B.A), Bb = nameOf(this.rodzaj, B.B), w = this.wiersze[this.wiersz], t = this.przez === 'pad' ? `Krzyżak: ${w?.zmien ? 'wybór i zmiana' : 'wybór'}, ${A}: zatwierdź, ${Bb}: wróć, przytrzymaj ${Bb}: schowaj` : this.przez === 'mysz' ? 'P: schowaj telefon' : 'Strzałki, Enter: zatwierdź, Esc: wróć, P: schowaj'; if (this.stopka.textContent !== t) { this.stopka.textContent = t; this.pomoc = performance.now() + PODPOWIEDZ; } this.stopka.classList.toggle('on', performance.now() < this.pomoc);
  }
  glos() { this.tresc.querySelector('.suwak')?.style.setProperty('--v', this.mixer.vol.radio); }
  czas() { const g = this.godzina(); if (this.zegar.textContent === g) return; this.zegar.textContent = g; this.dom.querySelector('.duzy b').textContent = g; this.dom.querySelector('.duzy small').textContent = DZIEN.format(new Date()); }
  postep() { const p = this.tresc.querySelector('.postep'); if (!p) return; const [t, d] = this.radio.czas, jest = d > 0 && Number.isFinite(d); p.classList.toggle('jest', jest); if (!jest) return; p.style.setProperty('--p', Math.min(1, t / d)); p.children[1].textContent = minuty(t); p.children[2].textContent = `-${minuty(Math.max(0, d - t))}`; }
  // Dwa razy na sekundę: zegar i postęp piosenki; nic nie kosztuje, gdy telefon jest schowany.
  // chod: ruch głowy w tej klatce (player/stride.js); dłoń z telefonem kołysze się w rytmie kroków, a na postoju lekko oddycha.
  klatka(now, chod = null) {
    if (!this.otwarty) return; if (this.ruszaj && chod && !this.aparat.on) { const T = now / 1000, x = chod.x * 420 + 1.6 * Math.sin(T * 0.9), y = -chod.y * 330 + 2.2 * Math.sin(T * 1.35), K = (this.kol ??= [0, 0]); K[0] += (x - K[0]) * 0.22; K[1] += (y - K[1]) * 0.22; this.el.style.translate = `${K[0].toFixed(2)}px ${K[1].toFixed(2)}px`; } else if (this.kol) { this.kol = null; this.el.style.translate = ''; }
    if (this.el.classList.contains('w-dloni') === this.naDesce()) this.wDloni(); if (now < (this.nast ?? 0)) return; this.nast = now + 500; this.czas(); if (this.ekran === 'radio') this.postep(); if (this.pomoc && performance.now() > this.pomoc) { this.pomoc = 0; this.stopka.classList.remove('on'); }
  }
}
