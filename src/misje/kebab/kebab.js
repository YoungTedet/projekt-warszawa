// Misja poboczna „Kebab o trzeciej w nocy”: szef budy Lessi idzie po bułki, a Oskar przez jedną noc stoi za ladą. Klient mówi zamówienie raz, a kebaba składa się z pamięci; z każdą godziną mówią coraz mniej wyraźnie.
// Rozmowy i kamera: ../scena.js, zasady: zasady.js, teksty: kwestie.js, lada i ręce: lada.js, klienci: klient.js, wskaźniki: src/ui/misja-kebab.js. Opis: docs/misje.md.
import * as THREE from 'three';
import { B, nameOf } from '../../player/gamepad.js';
import { portfel } from '../../gracz/portfel.js';
import { gracz } from '../../people/miasto.js';
import { STALI } from '../../people/obsada.js';
import { EkranKebab } from '../../ui/misja-kebab.js';
import { compile } from '../../world/shaders.js';
import { Postac } from '../postac.js';
import { Scena, clamp, czasKwestii } from '../scena.js';
import { DESKA, OD_OKNA, PRZY_BUDZIE, ROZMOWA, SZEF, naBude, start, zBudy } from './miejsce.js';
import { GODZINY, GRUPA, KROI, PYTANIE, cierpliwosc, noc, ocen, porownaj, skuch } from './zasady.js';
import { Klient } from './klient.js';
import { CIALO, GDZIE, Lada, OKO, POLKA, punkt } from './lada.js';
import * as K from './kwestie.js';

const { hypot, sin, min, max, exp, round } = Math, WCZYTAJ = 60, WIDAC = 120, los = (l) => l[Math.floor(Math.random() * l.length)], pozno = (h) => +(h >= 3), przyOknie = (u, v) => v > 2.96 && v < PRZY_BUDZIE && u > -1.5 && u < 3.2, MINUTY = [1320, 1440, 1500, 1560, 1620, 1680];
export class Kebab extends Scena {
  constructor(g, { odNowa = false } = {}) {
    super(g, 'kebab', { L: K.IMIE.L }, { stan: 'nowa', godzina: 0 }); if (odNowa) this.zapisz({ stan: 'nowa', godzina: 0 }); this.ek = new EkranKebab(g.hud.root); this.wolaT = 2; this.mowiDo = 0; this.klienci = []; this.zmiana = false; const [x, z] = zBudy(...SZEF);
    this.bryla = { id: 'szef Lessi', y0: 0, y1: 1.8, rings: [[[x - 0.22, z - 0.22], [x + 0.22, z - 0.22], [x + 0.22, z + 0.22], [x - 0.22, z + 0.22]]], zywy: true, off: true }; g.collision.add(this.bryla); g.walkers?.post(x, z, 0.5); this.znak();
  }
  get wToku() { return this.zmiana; }
  get zalatwione() { return this.zapis.stan === 'zrobione'; }
  get gdzie() { return zBudy(...SZEF); }
  cel() { return null; }
  znak() { const m = this.g.minimap(), on = !this.zalatwione; if (!m || this.znakOn === on) return; this.znakOn = on; m.znaki = m.znaki.filter((q) => q.id !== 'kebab'); if (on) { const [x, z] = this.gdzie; m.znaki.push({ id: 'kebab', x, z, typ: '?' }); } }
  menu() { const s = this.zapis.stan; return { label: 'Misja: kebab o trzeciej w nocy', sub: this.zalatwione ? 'Szef Lessi chętnie odda Ci ladę na jeszcze jedną noc, za napiwki.' : 'Szef budy Kebab Lessi pod Pałacem szuka kogoś na zmianę.', value: { nowa: 'nowa', padla: 'nieudana, można powtórzyć', zrobione: 'zaliczona' }[s], act: () => { const g = this.g; g.skate.menu.close(); if (this.scena) return; if (g.skate.active) g.toggleBoard(); g.goTo(...start()); } }; }

  // ---------- szef przed budą ----------
  wczytaj() {
    return (this.praca ??= (async () => {
      const g = this.g, S = new Postac(await gracz(STALI.lessi, g.renderer)); this.grupa = new THREE.Group(); this.grupa.name = 'szef Lessi'; S.f.mesh.name = 'Szef Lessi'; this.grupa.add(S.f.mesh); g.scene.add(this.grupa); const [x, z] = this.gdzie; S.staw(x, 0, z, OD_OKNA); S.robi('idle', 0); S.krok(0.1); S.naScene(this.grupa); await compile(g.renderer, [S.f.mesh], g.camera, g.scene, g.target()); this.S = this.osoby.L = S; this.bryla.off = false;
    })().catch((e) => console.warn('Misja z kebabem:', e.message)));
  }
  krok(dt, me, deska) {
    this.znak(); this.podpowiedz = null; const [x, z] = this.gdzie, d = hypot(me.x - x, me.z - z), S = this.S; if (d < WCZYTAJ) this.wczytaj(); if (d < 25) this.wczytajLade(); if (!S) return;
    this.grupa.visible = d < WIDAC; if (!this.grupa.visible) return; this.mowiDo -= dt; S.mowi = this.mowiDo > 0 ? 1 : 0; S.wzrok = d < 14 ? [me.x, me.y + 1.6, me.z] : null; S.krok(dt); S.naScene(this.grupa);
    if (!this.zalatwione && d < 22 && d > 3.2 && (this.wolaT -= dt) < 0) { this.wolaT = 11; const q = los(K.WOLA), dur = czasKwestii(q.tekst) + 0.5; this.mowiDo = dur; this.g.captions()?.bubbles.say({ key: 'szef-lessi', group: 'szef-lessi', kto: K.IMIE.L, tekst: q.tekst, mood: 'krzyk', dur, src: () => { const [a, y, b] = S.oczy(); return { x: a, y, z: b, top: y + 0.24 }; } }); }
    if (d < 2.6 && !(deska && me.v > 1.5) && Math.abs(me.y) < 0.6) this.podpowiedz = K.IMIE.L;
  }
  zagadaj() { if (!this.podpowiedz || this.scena || !this.S) return false; const [x, z] = zBudy(...DESKA); this.podpowiedz = null; this.g.idlers?.()?.zwolnij((s) => { const [u, v] = naBude(s.x, s.z); return przyOknie(u, v); }); return this.zacznij(this.uSzefa(), { z: this.S, stoi: zBudy(...ROZMOWA), deska: { x, z, dir: 0.4 } }); }
  poScenie() { this.g.idlers?.()?.zwolnij(null); this.zmiana = false; this.ek.pokaz(false); }
  skutek(s) { this.styl = s; }

  // ---------- rozmowa ----------
  *uSzefa() {
    yield* this.czekaj(0.4); this.wczytajLade(); let od = 0;
    if (this.zalatwione) { if ((yield* this.rozmowa([...K.PO, { wybor: K.PO_WYBOR }])) !== 'tak') return; }
    else if (this.zapis.stan === 'padla') { const g = this.zapis.godzina, w = yield* this.rozmowa([...K.ZNOWU, { wybor: K.znowuWybor(g ? GODZINY[g] : null) }]); if (w === 'nie') return; if (w === 'dalej') od = g; }
    else { yield* this.rozmowa([...K.POCZATEK, { wybor: K.PYTANIA }]); if ((yield* this.rozmowa([{ wybor: K.DECYZJA }])) !== 'tak') return; yield* this.rozmowa(K.JAK); }
    yield* this.rozmowa([{ wybor: K.STYL }]); this.ileSkuch = skuch(this.styl); yield* this.kwestia(K.LICZBA_SKUCH(this.ileSkuch));
    yield* this.mrok(1); if (!(yield* this.stanZaLada())) return yield* this.mrok(0); const wynik = yield* this.nocka(od); yield* this.mrok(1); this.odejdzOdLady(); yield* this.mrok(0);
    if (wynik === 'koniec') { yield* this.rozmowa(K.REZYGNUJE); return; } if (wynik === 'padla') { yield* this.rozmowa(K.PADLA); return; }
    const pierwszy = !this.zalatwione; yield* this.rozmowa(K.WROCIL); if (!pierwszy) return; yield* this.rozmowa([{ wybor: K.NAGRODA }]); this.zapisz({ stan: 'zrobione', godzina: 0 }); portfel.raz('misja-kebab', 100, 'Misja: noc w Kebab Lessi'); const T = this.g.talia?.(), k = !T ? 'brak' : this.g.karta('kebab') ? 'nowa' : 'juz'; if (k === 'juz') T.dodajPaczki(1); this.znak(); yield* this.kwestia(K.KARTA[k]); this.g.skate.ui.toast({ nowa: 'Nowa karta w Twojej Talii: Kebab Lessi.', juz: 'Masz już kartę Kebab Lessi, więc dostajesz paczkę kart.', brak: 'Misja zaliczona.' }[k]);
  }

  // ---------- wejście za ladę ----------
  wczytajLade() { return (this.pracaL ??= Lada.pobierz().then(async (m) => { const g = this.g, L = await Lada.zbuduj(m), l = []; L.uloz([]); L.root.traverse((o) => { if (o.isMesh) l.push(o); }); await compile(g.renderer, l, g.camera, g.scene, g.target()); this.lada = L; }).catch((e) => { console.warn('Lada:', e.message); this.pracaL = null; })); }
  *stanZaLada() {
    for (let t = 0; !this.lada && t < 12; ) t += yield; if (!this.lada) { this.g.skate.ui.toast('Lada się nie wczytała. Spróbuj jeszcze raz.'); return false; } const g = this.g, L = this.lada; this.bylaPora = true; g.pora?.(2); g.scene.add(L.root); L.root.updateMatrixWorld(true); this.schowaj(true); g.idlers?.()?.zwolnij((s) => { const [u, v] = naBude(s.x, s.z); return przyOknie(u, v) || (v > 0 && v < 2.96 && u > 0 && u < 6); }); /* znikają też zwykli sprzedawcy, bo jeden stoi tuż przed oczami */ this.grupa.visible = false; this.bryla.off = true; this.zmiana = true;
    const [x, z] = zBudy(...CIALO), J = this.ja; J.staw(x, 0, z, OD_OKNA); J.wzrok = null; J.robi('idle', 0); J.nastroj = null; this.widokCiala(true); this.wych = [0, 0]; this.patrzy = 0; this.id = 'bulka'; this.ekran.tryb('gra'); this.ek.pokaz(true); this.od = null; L.wyczysc(); L.rece(); yield; yield; yield* this.mrok(0); return true;
  }
  odejdzOdLady() { const g = this.g; this.zmiana = false; this.ek.pokaz(false); this.ekran.odpowiedzi(null); this.ekran.klawisze(null); this.ekran.tryb('kino'); this.lada.root.removeFromParent(); this.lada.wyczysc(); this.schowaj(false); for (const k of this.klienci) { k.kebab?.removeFromParent(); k.zwolnij(); } this.klienci = []; this.grupa.visible = true; this.bryla.off = false; this.g.pora?.(null); this.z = this.S; this.widokZOczu = null; this.stoje(...zBudy(...ROZMOWA)); g.body.root.visible = true; }
  // Na czas zmiany chowa malowane wnętrze budy, bo na jego miejscu stoi prawdziwa lada.
  schowaj(on) { if (!this.wnetrze?.length) { this.wnetrze = []; this.g.scene.traverse((o) => { if (o.name === 'wnętrze Lessi' || o.name === 'żar Lessi' || o.name === 'para Lessi') this.wnetrze.push(o); }); } for (const o of this.wnetrze) o.layers.set(on ? 5 : 0); }
  swiat(u, y, v) { const [x, z] = zBudy(u, v); return [x, y, z]; }
  zOczuOskara(dt) {
    if (!this.zmiana) return super.zOczuOskara(dt); const k = 1 - exp(-dt * 5), slucha = this.slucha ? 1 : 0, q = punkt(this.id), W = this.wych; this.patrzy += (slucha - this.patrzy) * k; this.oddech = (this.oddech ?? 0) + dt; const cu = (q[0] - 2.1) * (q[0] < 1.4 ? 0.52 : 0.45) * (1 - 0.5 * this.patrzy), cv = (q[2] - 2.5) * 0.12; W[0] += (cu - W[0]) * k; W[1] += (cv - W[1]) * k; this.rozgladaj(dt);
    return { p: this.swiat(OKO[0] + W[0] * 0.35, OKO[1] + 0.004 * sin(this.oddech * 1.3), OKO[2]), c: this.swiat(2.1 + W[0], 1.15 + 0.17 * this.patrzy + W[1], 2.62), fov: 62, obrot: this.obrot, bliska: 0.08 };
  }
  swiatlo() { return this.zmiana ? 1.2 : super.swiatlo(); }
  // Ruch wszystkiego, co żyje w scenie; ręce liczy lada.
  ruch(dt) {
    if (!this.zmiana) { this.S.krok(dt); this.S.naScene(this.grupa); return; } if (!this.wnetrze.length && (this.szukaT = (this.szukaT ?? 0) - dt) < 0) { this.szukaT = 2; this.schowaj(true); } /* detale miasta dochodzą po kaflach, więc wnętrze mogło się dopiero wczytać */ this.lada.krok(dt, this.podaje ? null : this.id); const oczy = this.swiat(OKO[0], OKO[1], OKO[2]); for (const k of this.klienci) k.krok(dt, oczy); this.klienci = this.klienci.filter((k) => !k.koniec || (k.kebab?.removeFromParent(), k.zwolnij(), false)); this.g.sky.touch?.();
  }
  kamera(dt) { super.kamera(dt); if (this.zmiana) { this.lada.schowaj(this.ja.oczami, [-0.45, 1.25, 0]); this.wskazniki(dt); } }
  naEkran(q) { const v = (this.v3 ??= new THREE.Vector3()).set(...q).project(this.g.camera); return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight]; }
  wskazniki(dt) {
    const E = this.ek, k = this.klient, c = this.g.camera; c.updateMatrixWorld(); if (k?.P) { const [x, y, z] = k.P.oczy(), n = E.dymek(dt, ...this.naEkran([x, y + 0.2, z])); k.mow(E.mowiT); if (n) this.mamrocze(k); }
    const w = this.id && !this.podaje, p = w ? this.naEkran(this.swiat(...punkt(this.id))) : null; E.tu(p, this.id === 'podaj' ? (this.lista.length ? 'Podaj' : 'Pusta deska') : K.NAZWA[this.id], this.kroi ? { k: this.kroi.k, zielone: [KROI.od, KROI.do] } : null);
    if (this.oskarT > 0 && (this.oskarT -= dt) <= 0) E.oskar(null); if (this.rachT > 0 && (this.rachT -= dt) <= 0) E.rachunek(null);
  }

  // ---------- dźwięki ----------
  stuk(f, t, g, q = 2) { const S = this.g.sound; if (S.ctx) S.hit(f * (0.94 + Math.random() * 0.12), t, g, q, 'bandpass', { to: S.bus.deska }); }
  mamrocze(k) { const f = k.k.szept ? 1900 : /^(prezentacja|impreza|rzucona)$/.test(k.k.id) ? 330 : 165 + (k.k.osoba.charCodeAt(2) % 7) * 9; this.stuk(f, 0.09, k.k.szept ? 0.05 : 0.22, k.k.szept ? 0.7 : 5); }
  drga(m, ms) { this.g.controls.pad.rumble(m, m * 0.6, ms); }
  przycisk(i, klawisz) { return this.urzadzenie === 'pad' ? nameOf(this.g.controls.pad.kind, i) : klawisz; }
  mowiOskar(t, s = 1.8) { this.ek.oskar(t); this.oskarT = s; }

  // ---------- noc ----------
  *nocka(od) {
    const l = noc(K.KLIENCI, Math.random, od), M = this.ileSkuch, E = this.ek; this.skuchy = 0; this.napiwki = 0; this.minuta = MINUTY[od]; let h = -1; this.lista = []; this.kolejne = l.map((k) => new Opis(k)); this.nr = 0; this.uzupelnij();
    for (let i = 0; i < l.length; i++) {
      const k = l[i], tej = l.filter((q) => q.h === k.h), w = tej.indexOf(k); this.nr = i; if (k.h !== h) { h = k.h; this.zapisz({ godzina: h }); if (K.SMS[h] && i) this.g.skate.ui.toast(K.SMS[h]); if (i) this.stuk(880, 0.1, 0.25, 9); } this.h = h; this.zegarDo = MINUTY[h] + ((MINUTY[h + 1] - MINUTY[h]) * w) / tej.length; this.uzupelnij();
      const o = yield* this.obsluz(this.kolejne[i], k); if (o === 'koniec') return o; if (this.skuchy >= M) { yield* this.czekaj(2.2); this.oddajNapiwki(); if (!this.zalatwione) this.zapisz({ stan: 'padla' }); return 'padla'; }
    }
    this.zegarDo = MINUTY[5]; for (let t = 0; t < 2.6; ) { const dt = yield; t += dt; this.czas(dt); } this.oddajNapiwki(); return 'tak';
  }
  oddajNapiwki() { if (this.napiwki) portfel.dodaj(this.napiwki, 'Napiwki z Kebab Lessi'); this.napiwki = 0; }
  // Trzech najbliższych klientów stoi w kolejce, dwóch następnych wczytuje się na zapas.
  uzupelnij() { this.kolejne.slice(this.nr, this.nr + 4).forEach((o) => { if (!o.k) { o.k = new Klient(this.g, o.opis, this.g.scene); this.klienci.push(o.k); } }); }
  kolejka(dt) { this.przerwa = (this.przerwa ?? 0) - dt; this.kolejne.slice(this.nr, this.nr + 3).forEach((o, i) => { const k = o.k; if (!k?.gotowy || k.stan === 'odchodzi') return; if (k.stan === 'czeka') { if (this.przerwa < 0 && (!i || this.kolejne[this.nr + i - 1].k.stan !== 'czeka')) { this.przerwa = 1.6; k.wejdz(i); } } else k.miejsce(i); }); }
  czas(dt) { this.minuta += (this.zegarDo - this.minuta) * (1 - exp(-dt * 1.2)); const m = round(this.minuta) % 1440; this.ek.stan(`${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`, this.skuchy, this.ileSkuch, this.napiwki); this.kolejka(dt); }

  // Jeden klient: podchodzi, mówi, czeka na kebaba i ocenia.
  *obsluz(o, k) {
    const E = this.ek, L = this.lada; this.klient = null; this.lista = []; this.podaje = false; this.kroi = null; L.wyczysc(); this.id = 'bulka'; let czekal = 0;
    while (!(o.k?.stoi && o.k.nr === 0)) { const dt = yield; this.czas(dt); this.praca_(dt); czekal += dt; if (o.k?.blad || czekal > 45) return; /* postać się nie wczytała: następny */ } const c = (this.klient = o.k), calosc = cierpliwosc(k.h, this.styl), S = { k, zost: calosc, calosc, co: 0, gada: k.gada ? 7 + Math.random() * 4 : Infinity, stan: 'mowi', bonus: 0, kara: 0 }; this.mow(k, k.m.t); this.slucha = true; let pierwszy = k.id === 'zenek' && !this.zalatwione;
    for (;;) {
      const dt = yield; this.czas(dt); const w = this.we; if (!E.mowiT) this.slucha = false; if (!E.mowiT && !pierwszy) S.zost -= dt; E.glod(clamp(S.zost / S.calosc)); if (pierwszy && this.lista.length > 1) pierwszy = false;
      if (w.menu) { E.pokaz(false); const n = yield* this.wybor(['Gotuję dalej', 'Kończę na dziś'], 0); E.pokaz(true); this.ekran.tryb('gra'); if (n === 1) { this.oddajNapiwki(); return 'koniec'; } continue; }
      if (S.zost <= 0 && !L.zajete && !this.kroi) { this.zamknijGadke(S); this.skucha(); this.mow(k, los(K.ODCHODZI[pozno(k.h)])); E.glod(null); E.rachunek('Klient odszedł bez kebaba', k.z.map((q) => [K.NAZWA[q], 'ok']), 0, 'zle'); this.rachT = 4.5; yield* this.zegnaj(c, null, 1.8); return; }
      this.gadka(dt, S, c); this.pytania(w, S); if (this.praca_(dt)) { this.zamknijGadke(S); return yield* this.wydaj(c, S); } this.legenda();
    }
  }
  mow(k, t, szybko = false) { const m = min(4, k.h), czas = this.ek.mowi(k.imie, t, { mgla: k.kiwa < 0.05 ? min(m, 1) : m, szept: k.szept, tempo: k.id === 'kurier' ? 34 : 15 - m * 0.7, zostaje: szybko ? 1.4 : 2.6 - m * 0.25 }); this.dlugoMowi = czas; }
  // „Co?” powtarza inaczej, „Czyli…” sprawdza to, co leży na desce. Jedno i drugie zjada cierpliwość.
  pytania(w, S) {
    if (this.ek.mowiT || S.stan === 'gada') return; const k = S.k;
    if (w.x) { S.zost -= PYTANIE.co; this.mowiOskar(los(K.PYTA), 1.6); this.mow(k, k.co[S.co++ % k.co.length].t); this.slucha = true; this.stuk(260, 0.08, 0.2, 3); }
    else if (w.y) { S.zost -= PYTANIE.czyli; const l = this.lista; if (!l.length) { this.mowiOskar(K.NIC_NIE_MA, 2.2); return; } this.mowiOskar(`Czyli: ${l.map((q) => K.CZYLI[q]).join(', ')}?`, 3); const r = porownaj(k.z, l), t = r.nadto.length ? K.ZBEDNE[r.nadto[0]] : r.brak.length ? K.BRAKUJE[r.brak[0]] : los(K.ZGADZA); this.mow(k, t, true); }
  }
  // Zaczepka klienta w trakcie pracy: odpowiedź zmienia jego cierpliwość i napiwek.
  gadka(dt, S, c) {
    const g = S.k.gada; if (S.stan === 'mowi') { if (!this.ek.mowiT && (S.gada -= dt) <= 0 && S.zost > 9) { S.stan = 'gada'; S.t = 9; this.mow(S.k, g.t); this.ekran.odpowiedzi(g.o.map((o, i) => [this.klawiszOdp(i), o[0]]), 9); } return; }
    if (S.stan !== 'gada') return; this.ekran.odpKlawisze([0, 1, 2].map((i) => this.klawiszOdp(i))); S.t -= dt; const n = this.we.odp || this.ekran.odpKlik; if (n && n <= g.o.length) { const [ja, on, s, zl] = g.o[n - 1]; this.ekran.odpowiedzi(null); S.stan = 'po'; S.zost = min(S.calosc, S.zost + s); S.bonus += zl; this.mowiOskar(ja, 2.2); this.mow(S.k, on, true); if (s > 0) c.P.nastroj = 'smiech'; } else if (S.t <= 0) this.zamknijGadke(S);
  }
  klawiszOdp(i) { return this.urzadzenie === 'pad' ? nameOf(this.g.controls.pad.kind, [B.LB, B.RB, B.RT][i]) : String(i + 1); }
  zamknijGadke(S) { if (S.stan === 'gada') { this.ekran.odpowiedzi(null); S.stan = 'po'; } }
  legenda() { const m = this.urzadzenie === 'mysz', p = this.urzadzenie === 'pad'; this.ekran.klawisze([[m ? 'mysz' : p ? 'gałka' : 'strzałki', 'wskaż'], [m ? 'przycisk myszy' : this.przycisk(B.A, 'E'), this.id === 'podaj' ? 'podaj kebaba' : GRUPA[this.id] === 'mieso' && this.id !== 'falafel' ? 'przytrzymaj i puść na zielonym' : 'weź'], [this.przycisk(B.B, 'Backspace'), 'zdejmij ostatnie'], [this.przycisk(B.X, 'Z'), '„Co?” (powtórzy)'], [this.przycisk(B.Y, 'C'), '„Czyli…” (sprawdzi)'], [p ? 'Menu' : 'P', 'koniec zmiany']]); }

  // Praca przy ladzie: wskazywanie, branie, krojenie i podawanie. true: kebab idzie do klienta.
  praca_(dt) {
    const w = this.we, L = this.lada, mysz = this.urzadzenie === 'mysz', trzyma = w.trzymaA || !!this.mysz.dol, ek = {}; for (const id of Object.keys(GDZIE)) ek[id] = this.naEkran(this.swiat(...punkt(id)));
    if (this.kroi) return this.krojenie(dt, trzyma); let pod = null; if (mysz && !this.ekran.nadOdpowiedzia) { const x = ((this.mysz.x + 1) / 2) * innerWidth, y = ((1 - this.mysz.y) / 2) * innerHeight; let naj = innerHeight * 0.13; for (const [id, q] of Object.entries(ek)) { const d = hypot(q[0] - x, q[1] - y); if (d < naj) { naj = d; pod = id; } } if (pod) this.id = pod; }
    if (w.dx || w.dy) { const n = Lada.obok(ek, this.id, w.dx, w.dy); if (n !== this.id) { this.id = n; this.stuk(1700, 0.012, 0.07, 4); } } if (!this.klient) return false;
    if (w.b && this.lista.length && !L.zajete) { this.lista.pop(); L.uloz(this.lista); this.stuk(420, 0.06, 0.2, 1); }
    if (w.a || (this.mysz.klik && pod)) this.bufor = { id: this.id, t: 0.5 }; const b = this.bufor; if (!b) return false; b.t -= dt; if (L.zajete && b.t > 0) return false; this.bufor = null; if (L.zajete) return false; return this.wez(b.id, trzyma);
  }
  wez(id, trzyma) {
    const L = this.lada, l = this.lista, g = GRUPA[id], chleb = l.find((q) => GRUPA[q] === 'chleb'); if (id === 'podaj') { if (!l.length) { this.nie('Najpierw coś złóż.'); return false; } return true; }
    if (g !== 'chleb' && !chleb) { this.nie('Najpierw pieczywo, bo sos poleci na blat.'); return false; } if (l.includes(id)) { this.nie(`${K.NAZWA[id]} już tam jest.`); return false; }
    if (id === 'kurczak' || id === 'wolowina') { this.kroi = { id, k: 0, byl: trzyma }; L.kroj(id); return false; }
    this.stuk(g === 'sos' ? 520 : 900, 0.05, 0.16, 1.2); L.bierz(id, () => this.doloz(id)); this.dalej(id); return false;
  }
  // Wskaźnik sam przechodzi z pieczywa do mięsa, a z mięsa do warzyw, bo tą drogą idzie każdy kebab. Mysz wskazuje sama.
  dalej(id) { if (this.urzadzenie === 'mysz') return; const g = GRUPA[id], ma = (q) => this.lista.some((x) => GRUPA[x] === q); if (g === 'chleb' && !ma('mieso')) this.id = 'kurczak'; else if (g === 'mieso' && !ma('warzywa')) this.id = 'pomidor'; }
  doloz(id) { const l = this.lista; if (GRUPA[id] === 'chleb') { const i = l.findIndex((q) => GRUPA[q] === 'chleb'); if (i >= 0) l.splice(i, 1); l.unshift(id); } else l.push(id); this.lada.uloz(l); this.stuk(GRUPA[id] === 'sos' ? 300 : 240, 0.07, 0.22, 1); }
  nie(t) { this.mowiOskar(t, 1.6); this.stuk(150, 0.1, 0.3, 2); this.drga(0.3, 70); }
  krojenie(dt, trzyma) {
    const Q = this.kroi, L = this.lada; if (trzyma) { Q.k += dt * KROI.tempo; this.grz = (this.grz ?? 0) - dt; if (this.grz < 0) { this.grz = 0.1; this.stuk(2300, 0.05, 0.1, 1.2); } if (Q.k < 1.12) return false; }
    if (Q.k < 0.12 && !trzyma) { this.kroi = null; L.dosc(null); this.mowiOskar('Przytrzymaj i puść na zielonym.', 1.8); return false; } this.kroi = null; const id = Q.id;
    if (Q.k < KROI.od) { this.nie('Za mało, to jest porcja dla gołębia.'); L.dosc(null); return false; } if (Q.k > KROI.do) { this.napiwki = max(0, this.napiwki - 1); this.mowiOskar('Za dużo ukroiłeś. Szef policzy złotówkę.', 1.8); this.drga(0.5, 120); } else { this.stuk(1500, 0.04, 0.25, 5); this.drga(0.2, 50); } L.dosc(() => this.doloz(id)); this.dalej(id); return false;
  }
  skucha() { this.skuchy++; this.stuk(120, 0.3, 0.7, 1); this.drga(0.8, 220); }
  // Pakuje kebaba, stawia na półce, a klient go bierze i ocenia.
  *wydaj(c, S) {
    const E = this.ek, L = this.lada, k = S.k, w = ocen(k.z, this.lista, k.h, S.zost / S.calosc, this.styl), chleb = this.lista.find((q) => GRUPA[q] === 'chleb') ?? 'pudelko', lista = this.lista; this.podaje = true; E.glod(null); this.ekran.klawisze(null); let m = null; this.stuk(1100, 0.16, 0.16, 0.7); L.pakuj(chleb, (q) => { m = q; }); for (let t = 0; !m && t < 3; ) { const dt = yield; t += dt; this.czas(dt); } c.siegnij(this.swiat(POLKA[0], POLKA[1], POLKA[2])); this.slucha = true; for (let t = 0; t < 0.32; ) { const dt = yield; t += dt; this.czas(dt); }
    const kopia = m.clone(); m.visible = false; this.g.scene.add(kopia); c.wez(kopia); const nap = w.jak === 'zle' ? 0 : w.napiwek + (w.jak === 'super' ? S.bonus : 0); this.napiwki += nap; if (w.jak === 'zle') this.skucha(); else if (w.jak === 'super') { this.stuk(1320, 0.09, 0.3, 9); this.stuk(1760, 0.14, 0.25, 9); this.drga(0.3, 60); } c.P.nastroj = w.jak === 'super' ? 'smiech' : null;
    E.rachunek({ super: 'Idealnie!', ujdzie: k.h >= 3 ? 'Prawie. Nie zauważył.' : 'Prawie. Bez napiwku.', zle: 'To nie to zamówienie' }[w.jak], [...k.z.map((q) => [K.NAZWA[q], w.brak.includes(q) ? 'brak' : 'ok']), ...lista.filter((q) => w.nadto.includes(q)).map((q) => [K.NAZWA[q], 'nadto'])], nap, w.jak); this.rachT = 4; this.mow(k, los({ super: K.SUPER, ujdzie: K.UJDZIE, zle: K.ZLE }[w.jak][pozno(k.h)]), true); L.wyczysc(); this.lista = []; yield* this.zegnaj(c, kopia, w.jak === 'zle' ? 1.7 : 1.4);
  }
  *zegnaj(c, m, s) { this.podaje = true; for (let t = 0; t < s; ) { const dt = yield; t += dt; this.czas(dt); } this.slucha = false; c.bierze = null; c.mow(false); this.ek.cisza(); c.odejdz(); this.klient = null; this.podaje = false; }
}
// Klient z listy na noc razem ze swoją postacią, gdy już się wczytała.
class Opis { constructor(opis) { this.opis = opis; this.k = null; } }
