// Misja poboczna z zepsutym autem: Rysiek trzyma pęknięty wąż pod Pałacem, a Oskar w osiem minut znajduje króciec w sklepie u Zbyszka i wymienia go w silniku.
// Rozmowy i kamera: ../scena.js, teksty: kwestie.js, zasady i czas: zagadka.js, ulica: widok.js, wnętrze sklepu: sklep.js, naprawa: silnik.js, wskaźniki: src/ui/misja-auto.js. Opis: docs/misje.md.
import * as THREE from 'three';
import { B, nameOf } from '../../player/gamepad.js';
import { portfel } from '../../gracz/portfel.js';
import { kontakty } from '../../gracz/kontakty.js';
import { gracz } from '../../people/miasto.js';
import { STALI } from '../../people/obsada.js';
import { EkranAuta } from '../../ui/misja-auto.js';
import { compile } from '../../world/shaders.js';
import { Postac } from '../postac.js';
import { Scena, clamp, czasKwestii } from '../scena.js';
import { AUTO, BRYLA, BRYLA_R, DRZWI, OKOLICA, ROZMOWA, RYSIEK, SKLEP, startAuta, zAuta, zeSklepu } from './miejsce.js';
import { KAR, LIMIT, nowa, przesun, roznice } from './zagadka.js';
import { Sklep } from './sklep.js';
import { Widok } from './widok.js';
import * as K from './kwestie.js';

const { PI, sin, cos, hypot, min } = Math, WCZYTAJ = 95, WIDAC = 130, SLYCHAC = 35, WOLA_CO = 9, los = (l) => l[Math.floor(Math.random() * l.length)], CECHY = ['sruby', 'czujnik', 'kolano', 'rurka', 'metal'];
const LADA_O = { p: [-1.0, -1.5] }, ZBYSZEK = [-1.1, -3.05]; // gdzie przy ladzie staje Oskar i gdzie stoi Zbyszek (osie sklepu)
// Listy { o, l } z kwestie.js → wybór ze scena.js. Na przycisku stoi całe zdanie Oskara; wynikiem jest wybrany wpis.
const wybor = (l) => ({ wybor: l.map((p) => (p.l?.[0]?.kto === 'O' ? { ...p.l[0], dalej: p.l.slice(1), skutek: p.skutek, wynik: p } : { skrot: p.o, dalej: p.l ?? [], skutek: p.skutek, wynik: p })) });

export class Auto extends Scena {
  constructor(g, { odNowa = false } = {}) {
    super(g, 'auto', { R: K.IMIE.R, S: K.IMIE.S }, { stan: 'nowa' }); this.zaczepni = { R: K.IMIE.R }; if (odNowa) this.zapisz({ stan: 'nowa' }); this.ea = new EkranAuta(g.hud.root); this.etap = null; this.zostalo = LIMIT; this.wolaT = 3; this.mowiDo = 0; this.kopia = 0; this.zag = nowa(); this.zawartosc = new Map(); this.w = null; this.wSklepie = false; this.nieMa = this.zapis.stan === 'zrobione';
    this.bryly = [['zepsuta Łata', 1.05, BRYLA], ['Rysiek', 1.8, BRYLA_R]].map(([id, y1, r]) => { const b = { id, y0: 0, y1, rings: [r], zywy: true, off: true }; g.collision.add(b); return b; }); if (!this.nieMa) g.walkers?.post(...zAuta(...RYSIEK.p), 0.6); this.znak();
  }
  get wToku() { return !!this.etap; }
  get zalatwione() { return this.zapis.stan === 'zrobione'; }
  get gdzieR() { return zAuta(...RYSIEK.p); }
  // Droga na minimapie i w Mapach: najpierw tylko do okolicy sklepu, a kto już w nim był, tego prowadzi pod drzwi. Z częścią wraca się do Ryśka.
  cel() { if (!this.etap) return null; const s = this.etap === 'szuka'; if (s && !this.znaSklep) return { ...OKOLICA, trasa: true, nazwa: 'Sklep AUTO-GRAT gdzieś tutaj' }; const [x, z] = s ? zeSklepu(...DRZWI) : this.gdzieR; return { x, z, trasa: true, nazwa: s ? 'AUTO-GRAT' : K.IMIE.R }; }
  // Znak zapytania na minimapie, dopóki misja czeka.
  znak() { const m = this.g.minimap(), on = !this.etap && !this.zalatwione; if (!m || this.znakOn === on) return; this.znakOn = on; m.znaki = m.znaki.filter((q) => q.id !== 'auto'); if (on) m.znaki.push({ id: 'auto', x: AUTO.x, z: AUTO.z, typ: '?' }); }
  menu() { const s = this.zapis.stan; return { label: 'Misja: zepsuta Łata', sub: this.zalatwione ? 'Łata jeździ. Wybierz, żeby zagrać tę misję od nowa.' : 'Na parkingu pod Pałacem ktoś trzyma pęknięty wąż i woła o pomoc.', value: this.etap ? 'trwa' : { nowa: 'nowa', padla: 'nieudana, można powtórzyć', zrobione: 'zaliczona' }[s], act: () => { const g = this.g; g.skate.menu.close(); if (this.etap || this.scena) return; if (this.zalatwione) this.odNowa(); if (g.skate.active) g.toggleBoard(); g.goTo(...startAuta()); } }; }
  odNowa() { this.zapisz({ stan: 'nowa' }); this.nieMa = false; this.nowaZagadka(); this.wId?.staw(true); if (this.wId) Object.assign(this.wId, { maska: true, sila: 0.3, dym: 0, puls: 0.2 }); this.znak(); }
  nowaZagadka() { this.zag = nowa(); this.zawartosc.clear(); this.w = null; this.uLady = false; this.S?.zeruj(); this.wId?.nowySilnik(this.zag.cel); }

  // ---------- czas ----------
  start() { this.etap = 'szuka'; this.znaSklep = false; this.zostalo = LIMIT; this.ostrzezenia = [[LIMIT / 2, 'polowa'], [120, 'dwie'], [30, 'pol']]; this.znak(); this.wczytajSklep(); this.g.skate.ui.toast('Znajdź sklep AUTO-GRAT przy Świętokrzyskiej. Droga do okolicy jest na minimapie i w Mapach.'); }
  opisEtapu() { return { szuka: this.wSklepie ? 'Znajdź właściwy króciec' : 'Sklep AUTO-GRAT, Świętokrzyska', ma: 'Zawieź króciec Ryśkowi', naprawa: 'Wymień króciec' }[this.etap] ?? ''; }
  // Odlicza; true, gdy czas właśnie się skończył.
  tyka(dt, ile = dt) {
    if (!this.etap) return false; this.zostalo = Math.max(0, this.zostalo - ile); this.ea.zegar(this.zostalo, LIMIT, this.opisEtapu()); const o = this.ostrzezenia[0]; if (o && this.zostalo <= o[0]) { this.ostrzezenia.shift(); this.g.skate.ui.toast(K.ILE[o[1]]); }
    if (this.wId) { this.wId.puls = clamp(1.1 - this.zostalo / 200, 0.2, 1); this.wId.sila = 0.3 + 0.5 * clamp(1 - this.zostalo / 120); } return this.zostalo <= 0;
  }
  kara(s) { this.ea.kara(); this.tyka(0, s); }
  // Czas minął: auta nie da się już uratować, ale misję można powtórzyć.
  przepadlo(telefon = true) { this.etap = null; this.w = null; this.zapisz({ stan: 'padla' }); this.ea.zegar(null); this.ea.kartka(null); this.dymiT = 40; if (this.wId) { this.wId.sila = 1; this.wId.dym = 1; this.wId.puls = 0; this.wId.staw(false); } this.znak(); if (telefon) this.g.skate.ui.toast(K.TELEFON); }

  // ---------- wczytanie i życie na ulicy ----------
  wczytaj() { return (this.praca ??= new Widok(this.g, this.g.scene).wczytaj(this.zag.cel).then((w) => { this.wId = w; this.osoby.R = w.R; if (this.zapis.stan === 'padla') w.staw(false); for (const b of this.bryly) b.off = false; }).catch((e) => { console.warn('Misja z autem:', e.message); this.blad = true; })); }
  wczytajSklep() {
    return (this.pracaS ??= (async () => {
      const g = this.g, [S, f] = await Promise.all([new Sklep(g.renderer).wczytaj(), gracz(STALI.zbyszek, g.renderer)]), Z = new Postac(f), w = new THREE.Group(); f.mesh.name = 'Zbyszek'; w.add(f.mesh); S.scene.add(w); Z.staw(...S.swiat(ZBYSZEK[0], 0, ZBYSZEK[1]), PI / 2); Z.robi('idle', 0); Z.krok(0.1); Z.naScene(w);
      const l = []; S.scene.traverse((o) => { if (o.isMesh) l.push(o); }); await compile(g.renderer, l, g.camera, S.scene, g.target()); this.zGrupa = w; this.osoby.S = Z; this.S = S; return S;
    })().catch((e) => { console.warn('Sklep:', e.message); this.pracaS = null; }));
  }
  krok(dt, me, deska) {
    this.znak(); this.podpowiedz = null; const d = hypot(me.x - AUTO.x, me.z - AUTO.z), menu = this.g.skate.menu.open; if (d < WCZYTAJ && !this.nieMa && Widok.gotowe()) this.wczytaj(); const W = this.wId; this.ea.pokaz(!!this.etap);
    if (this.etap && !menu && this.tyka(dt)) this.przepadlo();
    if (W) {
      W.root.visible = d < WIDAC && !this.nieMa; for (const b of this.bryly) b.off = this.nieMa || (b.id === 'Rysiek' && !W.trzyma);
      if (W.root.visible) { const R = W.R, oczy = [me.x, me.y + 1.6, me.z]; this.mowiDo -= dt; R.mowi = this.mowiDo > 0 ? 1 : 0; this.zerka = (this.zerka ?? 2) - dt; if (this.zerka < -2.5) this.zerka = 2 + Math.random() * 4; const [sx, sz] = zAuta(1.5, 0); R.wzrok = d < 25 && (this.mowiDo > 0 || this.zerka < 0 || !W.trzyma) ? oczy : [sx, 0.75, sz]; if (this.dymiT > 0 && (this.dymiT -= dt) <= 0) W.sila = 0.12; W.krok(dt, d); }
      if (W.root.visible && !this.etap && !this.zalatwione && d < SLYCHAC && d > 3.2 && (this.wolaT -= dt) < 0) { this.wolaT = WOLA_CO; this.wola(los(deska ? K.WOLA.deska : K.WOLA.pieszo)); }
    }
    const [x, z] = this.gdzieR, stoi = !(deska && me.v > 1.5) && Math.abs(me.y) < 0.6; if (!stoi) return; if (W && !this.nieMa && hypot(me.x - x, me.z - z) < 2.9) this.podpowiedz = K.IMIE.R;
    else { const [a, b] = zeSklepu(...DRZWI), e = hypot(me.x - a, me.z - b); if (e < 40) this.wczytajSklep(); if (e < 1.7) this.podpowiedz = { co: 'wejdź', kto: 'AUTO-GRAT' }; }
  }
  // Okrzyk w dymku nad głową.
  wola(q) { const dur = czasKwestii(q.tekst) + 0.5; this.mowiDo = dur; this.g.captions()?.bubbles.say({ key: 'rysiek', group: 'rysiek', kto: K.IMIE.R, tekst: q.tekst, mood: 'krzyk', dur, src: () => { const [x, y, z] = this.wId.R.oczy(); return { x, y, z, top: y + 0.24 }; } }); this.glos(q); }

  // ---------- wejście w scenę ----------
  zagadaj() {
    const p = this.podpowiedz; if (!p || this.scena) return false; if (p !== K.IMIE.R) return this.wejdz(); const [x, z] = zAuta(...ROZMOWA), [a, b] = zAuta(ROZMOWA[0] + 0.7, ROZMOWA[1] + 0.5); this.wSklepie = false; this.podpowiedz = null; return this.zacznij(this.uRyska(), { z: this.wId.R, stoi: [x, z], deska: { x: a, z: b, dir: AUTO.a } });
  }
  wejdz() {
    if (!this.S) { this.g.skate.ui.toast('Zbyszek szuka klucza do drzwi. Spróbuj za chwilę.'); this.wczytajSklep(); return false; } const [a, b] = zeSklepu(2.5, 1.5); this.wSklepie = this.znaSklep = true; this.stoiL = LADA_O.p; const ok = this.zacznij(this.wSrodku(), { z: this.osoby.S, stoi: [0, 0], deska: { x: a, z: b, dir: 0.3 } }); if (!ok) { this.wSklepie = false; return false; }
    this.od = null; this.ekran.ciemno(1); this.S.scene.add(this.g.body.root); this.widokZOczu = null; if (this.etap === 'szuka') this.g.controls.lock(); return true;
  }
  // W sklepie Oskar stoi w osobnej scenie, a gracz (mover) zostaje na ulicy przed drzwiami.
  stoje(x, z) { if (!this.wSklepie) return super.stoje(x, z); const [X, , Z] = this.S.swiat(this.stoiL[0], 0, this.stoiL[1]), T = this.z; this.ja.staw(X, 0, Z, Math.atan2(T.z - Z, T.x - X)); this.ja.robi('listen', 0); this.ja.naScene(this.g.body.root); this.widokCiala(false); }
  poRozmowie() { return this.wyszedl ? zeSklepu(DRZWI[0], 9) : null; }
  koniec() {
    this.napisy(); this.chodzi = false; this.idzie = false; this.ea.kartka(null); this.g.body.root.visible = true;
    if (this.wSklepie) { const g = this.g, [x, z] = zeSklepu(...DRZWI); this.wSklepie = false; this.wyszedl = true; this.S.pokaz(null); g.scene.add(g.body.root); Object.assign(g.mover, { x, y: 0, z, vx: 0, vz: 0, vy: 0 }); g.camera.position.set(x, 1.62, z); g.camera.lookAt(...[zeSklepu(DRZWI[0], 9)].map(([a, b]) => [a, 1.5, b])[0]); }
    super.koniec(); this.wyszedl = false;
  }
  zOczuOskara(dt) {
    if (this.reperuje) { const [x, z] = zAuta(1.42, -0.87), [a, b] = zAuta(1.45, -0.02), k = 0.004 * sin((this.oddech = (this.oddech ?? 0) + dt) * 1.1); return { p: [x, 1.66 + k, z], c: [a, 0.66, b], fov: 42, obrot: [0, 0], bliska: 0.12 }; }
    if (!this.idzie) return super.zOczuOskara(dt); /* rozmowa */ const S = this.S, p = S.swiat(S.x, 1.66, S.z), h = cos(S.pitch); return { p, c: [p[0] - sin(S.yaw) * h, p[1] + sin(S.pitch), p[2] - cos(S.yaw) * h], fov: 64, obrot: [0, 0], bliska: 0.05 };
  }
  kamera(dt) { super.kamera(dt); if (this.idzie) { this.S.oko(this.g.camera); this.S.trzyma(this.g.camera, dt, this.oglada, this.skad); } }
  ruch(dt) { if (this.wSklepie) { const Z = this.osoby.S; if (this.idzie) Z.wzrok = this.S.z > -4.3 ? this.S.swiat(this.S.x, 1.6, this.S.z) : null; Z.krok(dt); Z.naScene(this.zGrupa); } else this.wId.krok(dt, 3); }
  swiatlo() { return this.wSklepie ? 1 : super.swiatlo() * (this.reperuje ? 1.15 : 1); }
  rysuj(post, sky) { if (!this.wSklepie) return false; this.S.rysuj(post, sky, sky.current.id); return true; }
  napisy() { this.ea.celownik(false); this.ea.licznik(null); this.ea.kolko(null); this.ea.polecenie(null); this.ekran.klawisze(null); }
  przycisk(i, klawisz) { return this.urzadzenie === 'pad' ? nameOf(this.g.controls.pad.kind, i) : klawisz; }
  // Od słów Oskara coś się zmienia: ile pudeł trzeba przejrzeć i jak Rysiek prowadzi naprawę.
  skutek(s) { if (s === 'swoj') przesun(this.zag, -4); else if (s === 'obrazony') przesun(this.zag, 3); else this.rysiekJak = s; }
  stuk(f, t, g, q = 2) { const S = this.g.sound; if (S.ctx) S.hit(f * (0.94 + Math.random() * 0.12), t, g, q, 'bandpass', { to: S.bus.deska }); }
  drga(m, ms) { this.g.controls.pad.rumble(m, m * 0.6, ms); }

  // ---------- rozmowy z Ryśkiem ----------
  *uRyska() {
    yield* this.czekaj(0.5); if (this.etap === 'ma' || this.etap === 'naprawa') return yield* this.naprawa(); if (this.etap === 'szuka') { yield* this.rozmowa(K.CZEKA); return yield* this.przypomni(); } if (this.zalatwione) return yield* this.rozmowa(K.PO_NAPRAWIE);
    if (this.zapis.stan === 'padla') { yield* this.rozmowa(K.ZNOWU); const w = yield* this.rozmowa([wybor(K.ZNOWU_WYBOR)]); if (!w?.tak) return; yield* this.mrok(1); this.nowaZagadka(); this.wId.staw(true); Object.assign(this.wId, { sila: 0.3, dym: 0, puls: 0.2 }); this.dymiT = 0; this.widokZOczu = null; yield* this.mrok(0); return yield* this.opisuje(true); }
    yield* this.rozmowa(K.POCZATEK); yield* this.rozmowa([wybor(K.PYTANIA)]); yield* this.rozmowa(K.SKLEP); const l = K.DOPYTAJ.filter((p) => !p.koniec && !p.nie), koniec = K.DOPYTAJ.find((p) => p.koniec), nie = K.DOPYTAJ.find((p) => p.nie); let opisal = false;
    for (;;) {
      const w = yield* this.rozmowa([wybor([...l, { ...koniec, l: K.JEDZ }, { ...nie, l: K.NIE }].map((p) => (p.opis ? { ...p, l: K.opis(this.zag.cel, CECHY) } : p)))]); if (w.nie) return; if (w.koniec) break; if (w.opis) opisal = true; l.splice(l.findIndex((p) => p.o === w.o), 1);
    }
    yield* this.opisuje(!opisal);
  }
  *opisuje(trzeba) { if (trzeba) { yield* this.kwestia(K.KRZYCZY); yield* this.rozmowa(K.opis(this.zag.cel, CECHY).slice(1)); } this.start(); }
  *przypomni() { yield* this.rozmowa(K.opis(this.zag.cel, CECHY).slice(1)); }
  kartka() { this.ea.kartka(CECHY.map((k) => K.OPIS[k][this.zag.cel[k]][1])); }

  // ---------- sklep ----------
  *wSrodku() {
    const S = this.S; this.napisy(); this.ea.pokaz(true); this.g.body.root.visible = true; this.widokZOczu = null; if (this.etap === 'szuka') this.kartka(); yield* this.czekaj(0.25); yield* this.mrok(0);
    if (this.etap !== 'szuka') { yield* this.rozmowa(this.etap || !this.zalatwione ? K.ZAMKNIETE : K.PO); return yield* this.mrok(1); }
    if (!this.uLady) { yield* this.rozmowa(K.WCHODZI); yield* this.rozmowa([wybor(K.LADA)]); yield* this.rozmowa(K.BAJZEL); this.uLady = true; } [S.x, S.z] = [0.9, -1.2]; S.yaw = -0.25; S.pitch = -0.06; S.vx = S.vz = 0;
    for (;;) {
      const co = yield* this.szuka(); if (co === 'czas') { this.ekran.tryb('kino'); this.przepadlo(); yield* this.mrok(1); return; } if (co === 'wyjscie') return yield* this.mrok(1); // przy ladzie
      yield* this.mrok(1, 0.16); this.idzie = false; this.chodzi = false; this.napisy(); this.ekran.tryb('kino'); this.g.body.root.visible = true; S.wskaz(null); if (S.czesc) S.czesc.visible = false; this.stoiL = LADA_O.p; this.stoje(); this.widokZOczu = null; yield* this.mrok(0, 0.2);
      if (this.w) { yield* this.rozmowa(K.POKAZ); const c = this.w.c; if (this.w.dobry) { yield* this.rozmowa(K.DOBRY); yield* this.rozmowa([wybor(K.DOBRY_KONIEC)]); this.etap = 'ma'; yield* this.mrok(1); return; } const k = los(roznice(c, this.zag.cel)); yield* this.rozmowa(K.zly(k, this.zag.cel[k])); this.w = null; S.pokaz(null); }
      else yield* this.rozmowa([...K.SZUKASZ, wybor(K.SZUKASZ_WYBOR)]); [S.x, S.z] = [0.9, -1.75]; S.yaw = -0.35;
    }
  }
  // Swobodne chodzenie po sklepie; kończy się przy ladzie, przy drzwiach albo z końcem czasu.
  *szuka() {
    const S = this.S; this.g.body.root.visible = false; this.idzie = true; this.chodzi = true; this.oglada = false; this.ekran.tryb('gra'); this.mysz.mx = this.mysz.my = 0; if (S.czesc) S.czesc.visible = true; let krokT = 0;
    for (;;) {
      const dt = yield, w = this.we, zlapany = this.g.controls.locked; if (this.tyka(dt)) return 'czas'; this.rozejrzyj(dt, w); krokT += S.idz({ fwd: w.ly, side: w.lx, fast: w.bieg }, dt); if (krokT > 0.72) { krokT = 0; this.stuk(190, 0.05, 0.16, 1); }
      const c = S.cel(), a = w.a || (zlapany && this.mysz.klik); S.wskaz(c?.co === 'pudlo' ? c.i : null); const k = this.przycisk(B.A, zlapany ? 'klik' : 'E'); this.ea.celownik(true, !c ? null : `${k}: ${c.co === 'wyjscie' ? 'wyjdź na ulicę' : c.co === 'lada' ? (this.w ? 'pokaż Zbyszkowi' : 'zagadaj do Zbyszka') : this.zawartosc.has(c.i) ? 'zajrzyj jeszcze raz' : 'otwórz pudło'}`);
      this.ea.licznik(`Sprawdzone pudła: ${this.zawartosc.size}`); this.ekran.klawisze(this.urzadzenie === 'pad' ? [['lewa gałka', 'chodzenie'], ['prawa gałka', 'rozglądanie'], ['L3', 'bieg']] : [['WASD', 'chodzenie'], ['mysz', zlapany ? 'rozglądanie' : 'kliknij, żeby się rozglądać'], ['Shift', 'bieg']]);
      if (!c || !a) continue; if (c.co !== 'pudlo') return c.co; if ((yield* this.pudlo(c.i)) === 'czas') return 'czas';
    }
  }
  rozejrzyj(dt, w) { const S = this.S, m = 0.0022 * (this.g.controls.sens ?? 1), g = (v) => Math.sign(v) * v * v; S.yaw -= w.mx * m + g(w.rx) * dt * 2.9; S.pitch = clamp(S.pitch - w.my * m + this.pion(w.ry) * dt * 1.9, -1.15, 0.9); }
  pion(v) { return -Math.sign(v) * v * v; } // prawa gałka w dół = wzrok w dół, jak pieszo
  // Jedno pudło: rzecz wyjęta przed oczy, którą można obracać; króciec można wziąć do lady.
  *pudlo(i) {
    const S = this.S, Q = S.lista[i]; let q = this.zawartosc.get(i); if (!q) { q = this.zag.pudla[this.zawartosc.size % this.zag.pudla.length]; this.zawartosc.set(i, q); S.otworz(i); this.stuk(900, 0.09, 0.3, 0.8); this.stuk(420, 0.12, 0.25, 0.8); }
    this.w = null; S.wskaz(null); S.pokaz(q); this.oglada = true; this.skad = Q; const kr = q.typ === 'krociec'; this.ea.celownik(false); yield;
    for (;;) {
      this.ekran.klawisze([[this.urzadzenie === 'pad' ? 'gałki' : 'mysz, strzałki', 'obracaj'], kr && [this.przycisk(B.A, 'E'), 'biorę ten'], [this.przycisk(B.B, 'Esc'), kr ? 'odkładam' : 'to nie to']].filter(Boolean)); this.ea.licznik(`Sprawdzone pudła: ${this.zawartosc.size}`);
      const dt = yield, w = this.we; if (this.tyka(dt)) return 'czas'; S.obrot[1] += ((w.lx || w.rx) * 2.6) * dt + w.mx * 0.008; S.obrot[0] += (-(w.ly || -this.pion(w.ry)) * 2.2) * dt + w.my * 0.008; const klik = this.mysz.klik;
      if (kr && (w.a || klik)) { this.w = q; this.oglada = false; this.skad = null; this.stuk(1400, 0.03, 0.25, 4); return; } if (w.b || (!kr && (w.a || klik))) { S.pokaz(null); this.oglada = false; this.stuk(500, 0.07, 0.25, 1); return; }
    }
  }

  // ---------- naprawa ----------
  *naprawa() {
    const W = this.wId, S = W.S, g = this.g; if (this.etap === 'ma') { yield* this.rozmowa(K.MAM); yield* this.rozmowa([wybor(K.ZACZYNA)]); } this.etap = 'naprawa'; this.w = null; yield* this.mrok(1);
    const [x, z] = zAuta(1.42, -1.2); this.stoje(x, z); g.body.root.visible = false; this.reperuje = true; this.ekran.tryb('gra'); this.ea.pokaz(true); let id = null, krokow = 0, jasno = this.rysiekJak === 'powoli', uwaga = null, uwagaT = 0, zleT = 0; yield* this.mrok(0); S.root.updateMatrixWorld(true); const powiedz = (t, s = 2.6, zle = false) => { uwaga = [t, zle]; uwagaT = s; if (zle) zleT = 0.5; };
    while (!S.koniec) {
      const dt = yield, w = this.we, kam = g.camera; if (this.tyka(dt)) return yield* this.puscilo(); uwagaT -= dt; zleT -= dt; const wolny = !S.zajety, mysz = this.urzadzenie === 'mysz', trzyma = w.trzymaA || !!this.mysz.dol; if (!S.lista().some(([q]) => q === id)) id = null;
      const pod = mysz ? S.podKursorem(this.mysz.x, this.mysz.y, kam) : null; if (wolny) { if (pod) id = pod; else if (w.dx || w.dy) id = S.obok(id, w.dx, w.dy, kam); id ??= S.obok(null, 0, 0, kam); }
      if (w.x && wolny) { jasno = true; uwagaT = 0; }
      if (w.b && wolny) { this.ekran.klawisze(null); this.ea.polecenie(null); if ((yield* this.wybor(['Naprawiam dalej', 'Zaraz wrócę'], 0)) === 1) { yield* this.mrok(1); this.konczyNaprawe(); return; } continue; }
      const zd = [], start = wolny && id && (w.a || (this.mysz.klik && pod)); if (start) { const e = S.zacznij(id); if (e) zd.push(e); else this.stuk(1200, 0.03, 0.2, 3); }
      zd.push(...S.krok(dt, trzyma)); for (const e of zd) {
        if (e.co === 'mylka') { powiedz(K.MYLKA[e.klucz] ?? K.MYLKA.inne, 2.8, true); if (e.klucz !== 'juz') this.kara(this.rysiekJak === 'spokojnie' ? KAR / 2 : KAR); this.drga(0.7, 160); this.stuk(160, 0.18, 0.6, 1); } else if (e.co === 'luzno') powiedz(los(K.LUZNO), 2.2, true); else if (e.co === 'mocno') { powiedz(los(K.MOCNO), 2.4, true); this.drga(0.8, 200); this.stuk(300, 0.12, 0.6, 1); } else if (e.co === 'dobrze') { powiedz(los(K.DOBRZE), 1.1); this.drga(0.3, 60); this.stuk(1800, 0.03, 0.35, 5); }
        else if (e.co === 'sztuka') { this.stuk(1500, 0.04, 0.3, 4); id = S.krokT.co.find((q) => S.moznaTeraz(q)) ?? id; } else if (e.co === 'krok') { jasno = this.rysiekJak === 'powoli' && ++krokow < 5; this.stuk(700, 0.06, 0.35, 2); if (e.bylo === 'nowy') powiedz(K.POLOWA.tekst, 3); }
      }
      if (S.praca && S.pasek) { this.grz = (this.grz ?? 0) - dt; if (trzyma && this.grz < 0) { this.grz = S.pasek.jak === 'lej' ? 0.16 : 0.075; S.pasek.jak === 'lej' ? this.stuk(520, 0.12, 0.12, 1.5) : this.stuk(2600, 0.014, 0.16, 5); } }
      const cel = S.naEkranie(kam).find((q) => q.id === (S.praca?.id ?? id)); this.ea.kolko(cel ? [((cel.x / kam.aspect + 1) / 2) * innerWidth, ((1 - cel.y) / 2) * innerHeight] : null, S.pasek, zleT > 0);
      const P = S.krokT, tekst = uwagaT > 0 ? uwaga[0] : P && K.POLEC[P.id][+jasno]; this.ea.polecenie(tekst, K.IMIE.R, uwagaT > 0 && uwaga[1]); const A = mysz ? 'przycisk myszy' : this.przycisk(B.A, 'E'), jak = P?.jak; this.ekran.klawisze([mysz ? ['mysz', 'wskaż część'] : [this.urzadzenie === 'pad' ? 'gałka' : 'strzałki', 'wskaż część'], [A, { odkrec: 'przytrzymaj, żeby odkręcić', dokrec: 'przytrzymaj i puść na zielonym', lej: 'przytrzymaj, żeby lać', ruch: 'chwyć' }[jak] ?? 'chwyć'], !jasno && [this.przycisk(B.X, 'Z'), '„Że co?” Niech powie jaśniej']].filter(Boolean));
    }
    this.etap = null; this.ea.zegar(null); yield* this.czekaj(0.4); yield* this.mrok(1); this.konczyNaprawe(); W.maska = false; W.sila = 0; W.puls = 0; W.staw(false); this.z = W.R; this.stoje(...zAuta(3.7, 1.5)); this.widokZOczu = null; yield* this.mrok(0);
    yield* this.rozmowa(K.ODPALA); this.odpala(); yield* this.czekaj(2.4); yield* this.rozmowa(K.UDALO); yield* this.rozmowa([wybor(K.NAGRODA)]); this.zapisz({ stan: 'zrobione' }); portfel.raz('misja-auto', 150, 'Misja: króciec dla Ryśka'); const nowy = kontakty.dodaj('heniek'); this.znak(); yield* this.rozmowa(K.KONTAKT); if (nowy) this.g.skate.ui.toast('Nowy numer w telefonie: Heniek, mechanik. Zajrzyj do Kontaktów.');
  }
  konczyNaprawe() { this.reperuje = false; this.g.body.root.visible = true; this.napisy(); this.ekran.tryb('kino'); }
  *puscilo() { yield* this.mrok(1, 0.2); this.konczyNaprawe(); this.przepadlo(false); this.z = this.wId.R; this.stoje(...zAuta(3.7, 1.5)); this.widokZOczu = null; yield* this.mrok(0); yield* this.rozmowa(K.PUSCILO); }
  // Rozrusznik i pracujący silnik.
  odpala() { const S = this.g.sound; if (!S.ctx) return; for (let i = 0; i < 7; i++) S.hit(210, 0.12, 0.5, 2, 'bandpass', { to: S.bus.miasto, delay: i * 0.17 }); for (let i = 0; i < 60; i++) S.hit(85 + (i % 2) * 12, 0.07, min(0.8, 0.4 + i * 0.05), 1.5, 'lowpass', { to: S.bus.miasto, delay: 1.25 + i * 0.062 }); }
}
