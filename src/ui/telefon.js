import './telefon.css';
import { B, nameOf } from '../player/gamepad.js';
import { STACJE } from '../radio/piosenki.js';
import { folder } from '../radio/pliki.js';
import { TAPETA, IKONY } from './telefon-rysunki.js';
// Telefon gracza: krzyżak w lewo na padzie albo klawisz P. Gra toczy się dalej, telefon zabiera tylko krzyżak, A i B (na klawiaturze strzałki, Enter i Esc).
// Trzy stany: „ukryty”, „otwarty” i „nizej” (sam film i tytuł w rogu, bo film z YouTube musi być widoczny, dopóki gra).
const MOJE = new Set([B.UP, B.DOWN, B.LEFT, B.RIGHT, B.A, B.B]), esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const GODZINA = { day: 12 * 60 + 40, golden: 19 * 60 + 25, night: 23 * 60 + 5 };
const minuty = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export class Telefon {
  // radio: src/radio/radio.js; aparat: src/ui/aparat.js; mixer: szyny głośności; pora(): id pory dnia; menu(): czy otwarte jest menu gry.
  constructor(root, { controls, radio, aparat, mixer, pora = () => 'day', poGlosnosci = () => {} }) {
    Object.assign(this, { controls, radio, aparat, mixer, pora, poGlosnosci }); this.stan = 'ukryty'; this.ekran = 'pulpit'; this.wiersz = 0; this.wiersze = []; this.przez = 'klawiatura'; this.rodzaj = 'xbox'; this.start = performance.now(); this.powt = 0; this.dawny = null;
    const el = (this.el = document.createElement('div')); el.className = 'telefon'; el.dataset.stan = 'ukryty'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Telefon');
    el.innerHTML = `<div class="ekran"><header><b class="zegar"></b><i class="wyspa"></i><span class="zasieg">${IKONY.zasieg}</span></header><div class="film" hidden></div><div class="okladka" hidden></div>
      <div class="teraz" hidden><span><b></b><small></small></span><button data-r="graj" aria-label="Graj lub zatrzymaj"></button><button data-r="dalej" aria-label="Następna piosenka">${IKONY.dalej}</button></div>
      <div class="tresc"></div><footer></footer></div>`;
    root.append(el); const $ = (s) => el.querySelector(s); this.tresc = $('.tresc'); this.stopka = $('footer'); this.film = $('.film'); this.zegar = $('.zegar'); this.okladka = $('.okladka'); this.teraz = $('.teraz');
    el.addEventListener('click', (e) => { const r = e.target.closest('[data-r]'), w = e.target.closest('[data-i]'), t = e.target.closest('[data-w]'); document.activeElement?.blur?.(); this.przez = 'mysz'; if (r) (r.dataset.r === 'graj' ? this.radio.przelacz() : this.radio.nastepna()); else if (t) this.wroc(); else if (this.stan === 'nizej') return this.otworz(); else if (w) { this.wiersz = Number(w.dataset.i); this.wybierz(Number(e.target.closest('[data-d]')?.dataset.d ?? 0)); } this.rysuj(); });
    // Kliknięcie w film oddaje klawiaturę ramce YouTube, więc zaraz potem wraca ona do gry.
    addEventListener('blur', () => setTimeout(() => { if (document.activeElement?.tagName === 'IFRAME' && el.contains(document.activeElement)) { document.activeElement.blur(); window.focus(); } }, 80));
    folder.ostatni().then((f) => { this.dawny = f; if (f?.zgoda) f.wczytaj().then((l) => l && this.radio.dodajPliki(l)).catch(() => {}); });
  }
  get otwarty() { return this.stan === 'otwarty'; }
  otworz() { if (this.otwarty) return; this.stan = 'otwarty'; document.exitPointerLock?.(); this.rysuj(true); }
  // Schowanie: gdy gra film, telefon zjeżdża niżej i film zostaje na widoku; w innym razie znika cały.
  schowaj() { if (this.aparat.on) this.zamknijAparat(); this.stan = this.radio.film && this.radio.gra ? 'nizej' : 'ukryty'; this.rysuj(); }
  wroc() { if (this.aparat.on) return this.zamknijAparat(); if (this.ekran === 'pulpit') return this.schowaj(); this.ekran = this.ekran === 'zdjecie' ? 'zdjecia' : 'pulpit'; this.wiersz = 0; this.rysuj(true); }
  idz(ekran) { this.ekran = ekran; this.wiersz = 0; this.rysuj(true); }
  // ---------- aparat ----------
  // Film z YouTube nie może grać, gdy go nie widać, więc na czas zdjęć radio z YouTube staje. Własne pliki grają dalej.
  otworzAparat() { this.wznow = this.radio.film && this.radio.gra; if (this.wznow) this.radio.pauza(); this.aparat.otworz(); if (navigator.userActivation?.isActive) this.controls.lock(); this.rysuj(); }
  zamknijAparat() { this.aparat.zamknij(); if (this.wznow) this.radio.graj(); this.wznow = false; this.rysuj(true); }
  // ---------- wejście ----------
  // Zwraca pada bez przycisków, które zabrał telefon.
  pad(p, now) {
    if (this.rodzaj !== p.kind) this.rodzaj = p.kind; if (!this.otwarty) { if (!p.hit(B.LEFT) || p.on(B.LB)) return p; this.przez = 'pad'; this.otworz(); return this.bez(p); }
    if ([...MOJE].some((i) => p.hit(i))) this.przez = 'pad'; const y = p.on(B.UP) ? -1 : p.on(B.DOWN) ? 1 : 0, x = p.on(B.LEFT) ? -1 : p.on(B.RIGHT) ? 1 : 0, nowy = [B.UP, B.DOWN, B.LEFT, B.RIGHT].some((i) => p.hit(i));
    if ((y || x) && (nowy || now > this.powt)) { this.powt = now + (nowy ? 340 : this.aparat.on ? 60 : 110); this.ruch(x, y, nowy); } if (p.hit(B.A)) this.zatwierdz(); else if (p.hit(B.B)) this.wroc(); return this.bez(p);
  }
  bez(p) { return { ...p, on: (i) => !MOJE.has(i) && p.on(i), hit: (i) => !MOJE.has(i) && p.hit(i), value: (i) => (MOJE.has(i) ? 0 : p.value(i)) }; }
  // Klawisz; true, gdy nie ma trafić do gry.
  klawisz(e) {
    const c = e.code; if (c === 'KeyP') { if (!e.repeat) { this.przez = 'klawiatura'; this.otwarty ? this.schowaj() : this.otworz(); } return true; } if (!this.otwarty) return false;
    const r = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[c]; if (r) { this.przez = 'klawiatura'; this.ruch(...r, !e.repeat); return true; }
    if (c === 'Enter' || c === 'NumpadEnter') { if (!e.repeat) { this.przez = 'klawiatura'; this.zatwierdz(); } return true; } if (c === 'Escape' || c === 'Backspace') { this.przez = 'klawiatura'; this.wroc(); return true; } return false;
  }
  ruch(x, y, nowy = true) {
    if (this.aparat.on) { if (y) this.aparat.zoom(-y); else if (nowy && x < 0) { this.zamknijAparat(); this.idz('zdjecia'); } return; }
    const W = this.wiersze, w = W[this.wiersz], n = W.length; if (!n) return; const kol = w?.kolumny ?? 1;
    if (x && w?.zmien) w.zmien(x); else if (x) { if (nowy || kol > 1) this.wiersz = (this.wiersz + x + n) % n; } else if (nowy || (this.wiersz + y >= 0 && this.wiersz + y < n)) { let i = this.wiersz + y * kol; if (kol > 1 && (i < 0 || i >= n || W[i]?.kolumny !== kol)) i = y > 0 ? W.findIndex((q, k) => k > this.wiersz && q.kolumny !== kol) : W.findLastIndex((q, k) => k < this.wiersz && q.kolumny !== kol); if (i === -1 && kol > 1) i = this.wiersz; this.wiersz = (i + n) % n; }
    this.rysuj(true);
  }
  zatwierdz() { if (this.aparat.on) return this.aparat.zdjecie(); this.wybierz(0); this.rysuj(true); }
  wybierz(d = 0) { const w = this.wiersze[this.wiersz]; if (!w) return; if (d && w.zmien) w.zmien(d); else if (w.zrob) w.zrob(); else w.zmien?.(1); }
  // ---------- ekrany ----------
  pulpit() { return [{ klasa: 'app', kolumny: 2, html: `${IKONY.radio}<span>Radio</span>`, zrob: () => this.idz('radio') }, { klasa: 'app', kolumny: 2, html: `${IKONY.aparat}<span>Aparat</span>`, zrob: () => this.otworzAparat() }]; }
  glosnosc() { const v = Math.round(this.mixer.vol.radio * 10); return { klasa: 'rzad', html: `<span>Głośność</span><i class="suwak"><u data-d="-1">−</u><em style="--v:${v * 10}%"></em><u data-d="1">+</u></i>`, zmien: (d) => { this.mixer.set('radio', Math.min(10, Math.max(0, v + d)) / 10); this.poGlosnosci(); } }; }
  async wybierzFolder(f) {
    const R = this.radio; if (navigator.userActivation && !navigator.userActivation.isActive) { R.stan = 'Przeglądarka otworzy folder tylko po kliknięciu myszą albo klawiszu Enter.'; return this.rysuj(); }
    try { const l = await f(); if (l) { R.dodajPliki(l); this.dawny = null; } } catch (e) { R.stan = `Nie udało się otworzyć folderu: ${e.message}`; } this.rysuj();
  }
  radioRzedy() {
    const R = this.radio, pliki = R.zrodlo === 'pliki', S = R.stacja, mam = new Map(R.lista.map((p) => [p.wzor ?? p, p])), ta = R.teraz?.p ?? R.kolejka.find((q) => q.p)?.p, W = [];
    STACJE.forEach((s, i) => W.push({ klasa: `stacja ${s.id}${i === R.nr ? ' on' : ''}`, kolumny: 2, html: `<strong>${s.nazwa}</strong><small>${i === R.nr ? (R.gra ? 'gra teraz' : 'wybrana') : 'przełącz'}</small>`, zrob: () => { if (i !== R.nr) { R.ustawStacje(i); if (!R.gra && R.lista.length) R.graj(); } else R.przelacz(); } }));
    W.push(this.glosnosc(), { klasa: 'rzad', html: `<span>Skąd grać</span><i class="wybor"><u class="${pliki ? '' : 'on'}">YouTube</u><u class="${pliki ? 'on' : ''}">Moje pliki</u></i>`, zmien: () => R.ustawZrodlo(pliki ? 'youtube' : 'pliki') });
    if (pliki) { if (this.dawny && !R.pliki) W.push({ klasa: 'rzad guzik', html: `<span>Wczytaj znowu folder „${esc(this.dawny.nazwa)}”</span>`, zrob: () => this.wybierzFolder(this.dawny.wczytaj) }); W.push({ klasa: 'rzad guzik', html: `<span>${R.pliki ? 'Zmień folder z piosenkami' : 'Wybierz folder z piosenkami'}</span><small>${R.pliki ? `Znalezione: ${R.lista.length}` : 'Pliki zostają na Twoim dysku'}</small>`, zrob: () => this.wybierzFolder(folder.wybierz) }); }
    const wlasne = pliki ? R.lista.filter((p) => p.wlasna) : [];
    S.piosenki.forEach((p, i) => { const q = pliki ? mam.get(p) : p, da = q && R.dostepna(q); W.push({ naglowek: i ? '' : 'Polecane piosenki', klasa: `piosenka${da ? '' : ' brak'}${q && q === ta ? ' gra' : ''}`, html: `<span><b>${esc(p.t)}</b><small>${esc(p.a)}${!pliki && p.film ? `, film: ${esc(p.film)}` : ''}</small></span><i>${da ? minuty(p.s) : pliki ? 'brak pliku' : 'niedostępna'}</i>`, zrob: () => { if (da) R.graj(q); } }); });
    wlasne.forEach((p, i) => W.push({ naglowek: i ? '' : 'Inne z Twojego folderu', klasa: `piosenka${p === ta ? ' gra' : ''}`, html: `<span><b>${esc(p.t)}</b><small>${esc(p.a)}</small></span>`, zrob: () => R.graj(p) })); return W;
  }
  zdjeciaRzedy() { const Z = this.aparat.zdjecia; return [{ klasa: 'rzad guzik', html: '<span>Wróć do aparatu</span>', zrob: () => this.otworzAparat() }, ...Z.map((z) => ({ klasa: 'fotka', kolumny: 3, html: `<img src="${z.url}" alt="Zdjęcie z ${esc(z.kiedy)}">`, zrob: () => { this.wybrane = z; this.idz('zdjecie'); } }))]; }
  zdjecieRzedy() { const z = this.wybrane; return [{ klasa: 'duze', html: `<img src="${z.url}" alt="Zdjęcie z ${esc(z.kiedy)}"><small>${esc(z.kiedy)}</small>` }, { klasa: 'rzad guzik', html: '<span>Zapisz na dysku</span>', zrob: () => this.aparat.zapisz(z) }, { klasa: 'rzad guzik', html: '<span>Usuń zdjęcie</span>', zrob: () => { this.aparat.usun(z); this.idz('zdjecia'); } }]; }
  // ---------- rysowanie ----------
  tytul() { return { radio: 'Radio', zdjecia: 'Zdjęcia', zdjecie: 'Zdjęcie' }[this.ekran] ?? ''; }
  godzina() { const m = (GODZINA[this.pora()] ?? 720) + Math.floor((performance.now() - this.start) / 60000); return `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`; }
  rysuj(pokaz = false) {
    const R = this.radio, el = this.el; if (this.stan === 'nizej' && !(R.film && R.gra)) this.stan = 'ukryty'; // film stanął, więc nie ma czego pokazywać w rogu
    el.dataset.stan = this.aparat.on ? 'aparat' : this.stan; el.dataset.ekran = this.ekran; this.film.hidden = !R.film; const okl = R.zrodlo === 'pliki' && R.teraz && this.ekran === 'radio'; this.okladka.hidden = !okl; this.okladka.className = `okladka ${R.stacja.id}`; if (okl) this.okladka.textContent = R.stacja.nazwa;
    const q = R.teraz, p = q?.p; this.teraz.hidden = !q && !R.stan; const [b, s] = [this.teraz.querySelector('b'), this.teraz.querySelector('small')]; b.textContent = p ? p.t : q ? (q.za ? 'Zapowiedź' : 'Wiadomości z miasta') : R.stacja.nazwa; s.textContent = R.stan || (p ? p.a || R.stacja.nazwa : R.stacja.nazwa); this.teraz.classList.toggle('uwaga', !!R.stan); this.teraz.querySelector('[data-r=graj]').innerHTML = R.gra ? IKONY.pauza : IKONY.graj;
    if (this.stan === 'ukryty' && !el.dataset.byl) return; el.dataset.byl = '1'; this.zegar.textContent = this.godzina(); if (!this.otwarty || this.aparat.on) return;
    this.wiersze = { pulpit: () => this.pulpit(), radio: () => this.radioRzedy(), zdjecia: () => this.zdjeciaRzedy(), zdjecie: () => this.zdjecieRzedy() }[this.ekran](); this.wiersz = Math.max(0, Math.min(this.wiersze.length - 1, this.wiersz));
    const html = `${this.ekran === 'pulpit' ? `<div class="tapeta">${TAPETA}</div><p class="duzy">${this.godzina()}</p>` : `<h2><button data-w="1" aria-label="Wróć">‹</button>${this.tytul()}</h2>`}<div class="lista">${this.wiersze.map((w, i) => `${w.naglowek ? `<h3>${w.naglowek}</h3>` : ''}<button data-i="${i}" class="${w.klasa}${i === this.wiersz && this.przez !== 'mysz' ? ' wsk' : ''}">${w.html}</button>`).join('')}</div>${this.ekran === 'radio' ? '<p class="nota">Gra nie zawiera tych nagrań, a artyści nie są z nią związani.</p>' : ''}${this.ekran === 'zdjecia' && !this.aparat.zdjecia.length ? '<p class="nota">Nie ma jeszcze żadnych zdjęć.</p>' : ''}`;
    if (html !== this.bylo) { const top = this.tresc.scrollTop, ten = this.tresc.dataset.ekran === this.ekran; this.tresc.innerHTML = this.bylo = html; this.tresc.dataset.ekran = this.ekran; this.tresc.scrollTop = ten ? top : 0; } if (pokaz) this.tresc.querySelector('.wsk')?.scrollIntoView({ block: 'nearest' });
    const A = nameOf(this.rodzaj, B.A), Bb = nameOf(this.rodzaj, B.B), w = this.wiersze[this.wiersz]; this.stopka.textContent = this.przez === 'pad' ? `Krzyżak: ${w?.zmien ? 'wybór i zmiana' : 'wybór'}, ${A}: zatwierdź, ${Bb}: wróć` : this.przez === 'mysz' ? 'P: schowaj telefon' : `Strzałki, Enter: zatwierdź, Esc: wróć, P: schowaj`;
  }
  // Raz na klatkę: zegar i podpowiedzi aparatu; nic nie kosztuje, gdy telefon jest schowany.
  klatka(now) { if (this.stan === 'ukryty' || now < (this.nast ?? 0)) return; this.nast = now + 1000; const g = this.godzina(); if (this.zegar.textContent !== g) this.rysuj(); }
}
