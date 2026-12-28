// Pierwsza misja: Tentacion X siedzi z szachami na najlepszym murku przy iglicy. Oskar próbuje go stamtąd wyprosić i wyzywa go na partię; po wygranej murek jest wolny, a szachista gra na ławce.
// Najpierw woła go Jonasz, kolega ze spotu, i mówi, co się stało. Rozmowy, kamera i wejście: scena.js; tu jest scenariusz, życie poza sceną i partia.
// Miejsce: miejsce.js, teksty: kwestie.js, zasady: szachy.js, plansza: plansza.js, postacie: postac.js, Jonasz: kolega.js, ekran: src/ui/misja.js. Opis i źródła: docs/misje.md.
import * as THREE from 'three';
import { B, nameOf } from '../player/gamepad.js';
import { gracz } from '../people/miasto.js';
import { STALI } from '../people/obsada.js';
import { compile } from '../world/shaders.js';
import { Scena, clamp, czasKwestii } from './scena.js';
import { Kolega } from './kolega.js';
import { Postac } from './postac.js';
import { Partia, COFNIEC, NAZWA, ruchBota } from './szachy.js';
import { Plansza, wczytajSzachy } from './plansza.js';
import { PLANSZA, ON, MY, STOI, START, LAWKA, BRYLA, WYS, KAT_W, punkt, zajety } from './miejsce.js';
import * as K from './kwestie.js';

const BLISKO = 3, WCZYTAJ = 75, FIGURY = 26, WIDAC = 110, EJ_CO = 14, KOL = 'abcdefgh';
const NAD_PLANSZA = { day: 1.08, golden: 1.6, night: 1.35 }; // ekspozycja w trakcie partii
const DOPELNIACZ = { p: 'piona', n: 'skoczka', b: 'gońca', r: 'wieżę', q: 'hetmana' };
const wPunkcie = ({ u, w }, y) => { const [x, z] = punkt(u, w); return [x, y, z]; };

export class Szachista extends Scena {
  // g jak w Scena, do tego paczka(): nagroda za pierwszą wygraną
  constructor(g, { odNowa = false } = {}) {
    super(g, 'szachista', K.IMIE, { stan: 'nowa', kolega: false, wygrane: 0, przegrane: 0, ruchy: null, cofniete: 0 }); if (odNowa) Object.assign(this.zapis, { stan: 'nowa', kolega: false, ruchy: null, cofniete: 0 }); this.ejT = 0;
    this.root = new THREE.Group(); this.root.name = 'szachista'; this.root.visible = false; g.scene.add(this.root); this.grupa = new THREE.Group(); this.root.add(this.grupa); this.jonasz = new Kolega(this);
    this.bryla = { id: 'szachista', y0: WYS, y1: WYS + 0.95, rings: [BRYLA], zywy: true, off: true }; g.collision.add(this.bryla); g.walkers?.post(...punkt(STOI.u, STOI.w), 0.5); g.walkers?.post(...punkt(6.4, 1.9), 1);
    this.wolna = this.zapis.stan === 'wygrana'; if (!this.wolna) this.zajmij();
  }
  zajmij() { this.oddaj ??= this.g.skate.skater.zajmij(zajety); this.bryla.off = false; }
  zwolnij() { this.oddaj?.(); this.oddaj = null; this.bryla.off = true; }
  // Cel na minimapie: najpierw Jonasz, potem szachista, dopóki murek jest zajęty.
  get wola() { return !this.wolna && this.zapis.stan === 'nowa' && !this.zapis.kolega; }
  cel() { if (this.wolna) return null; const [x, z] = this.wola ? [this.jonasz.x, this.jonasz.z] : punkt(ON.u, ON.w); return { x, z }; }
  get wToku() { return !this.wolna && (this.zapis.kolega || this.zapis.stan !== 'nowa'); }
  menu() {
    return { label: 'Misja: szachista z iglicy', sub: this.wolna ? 'Murek odzyskany. Wybierz, żeby zagrać tę misję od nowa.' : 'Ktoś zajął najlepszy murek przy iglicy. Pogadaj z Jonaszem i wygraj partię szachów.', value: this.wolna ? 'wygrana' : this.zapis.ruchy?.length ? 'partia w toku' : this.wToku ? 'w toku' : 'nowa',
      act: () => { this.g.skate.menu.close(); if (this.wolna) this.odNowa(); if (this.g.skate.active) this.g.toggleBoard(); this.g.goTo(...punkt(START.u, START.w), START.yaw, -4); } };
  }
  odNowa() { if (this.scena) return; this.wolna = false; this.zapisz({ stan: 'nowa', kolega: false, ruchy: null, cofniete: 0 }); this.zajmij(); this.usadz(); }
  get gdzie() { return this.wolna ? [LAWKA.x, LAWKA.z] : punkt(ON.u, ON.w); }

  // ---------- wczytanie i zwykłe życie ----------
  async wczytaj() {
    const { renderer, camera, scene } = this.g, [f, s] = await Promise.all([gracz(STALI.szachista, renderer), wczytajSzachy(), this.jonasz.wczytaj(renderer)]); this.on = new Postac(f); this.on.f.mesh.name = 'szachista'; this.grupa.add(f.mesh); this.root.add(this.jonasz.root); this.osoby = { T: this.on, J: this.jonasz.kto };
    this.plansza = new Plansza(s); this.plansza.dzwiek = (co, m) => this.stuk(co, m); this.plansza.ustaw(new Partia(this.zapis.ruchy ?? []).figury()); this.root.add(this.plansza.root); const l = []; this.root.traverse((o) => { if (o.isMesh) l.push(o); }); this.root.visible = false; await compile(renderer, l, camera, scene, this.g.target()); this.usadz(); this.gotowy = true;
  }
  // Ustawia jego i planszę tam, gdzie ma siedzieć: na murku albo po przegranej na ławce, z planszą obok siebie.
  usadz() {
    if (!this.on) return; const P = this.plansza.root; if (this.wolna && !this.scenaGry) { const c = Math.cos(LAWKA.a), s = Math.sin(LAWKA.a); this.on.staw(LAWKA.x - c * 0.06 + s * 0.42, 0, LAWKA.z - s * 0.06 - c * 0.42, LAWKA.a); this.on.robi('sit', 0); P.position.set(LAWKA.x - s * 0.28, 0.452, LAWKA.z + c * 0.28); P.rotation.y = -LAWKA.a + 0.12; P.scale.setScalar(0.8); this.plansza.ustaw(new Partia().figury()); }
    else { const [x, z] = punkt(ON.u, ON.w); this.on.staw(x, WYS, z, KAT_W); this.on.robi('siad', 0); const [a, b] = punkt(PLANSZA.u, PLANSZA.w); P.position.set(a, WYS, b); P.rotation.y = Math.atan2(-Math.cos(KAT_W), -Math.sin(KAT_W)); P.scale.setScalar(1); }
    this.on.naScene(this.grupa);
  }
  stuk(co, m) { const S = this.g.sound; if (!S.ctx) return; const p = new THREE.Vector3(); m.getWorldPosition(p); const o = S.at(p.x, p.z, 18, p.y, S.bus.deska, 2.2); if (!o) return; const g = co === 'stawia' ? 1 : 0.6, r = 0.92 + Math.random() * 0.16; S.hit(1150 * r, 0.035, 0.5 * g, 3, 'bandpass', { to: o.to, delay: o.delay }); S.hit(420 * r, 0.07, 0.7 * g, 2.2, 'bandpass', { to: o.to, delay: o.delay }); S.hit(150 * r, 0.05, 0.35 * g, 1, 'lowpass', { to: o.to, delay: o.delay }); }
  // Co klatkę poza sceną. me: gracz { x, y, z, v }, deska: czy jedzie.
  krok(dt, me, deska) {
    const [X, Z] = this.gdzie, d = Math.hypot(me.x - X, me.z - Z); if (d < WCZYTAJ && !this.praca) this.praca = this.wczytaj().catch((e) => { console.warn('Szachista:', e.message); this.proby = (this.proby ?? 0) + 1; if (this.proby < 4) setTimeout(() => { this.praca = null; }, 3000 * this.proby); /* zerwane pobieranie: druga próba */ else this.zwolnij(); });
    if (!this.gotowy) return; this.root.visible = d < WIDAC; if (!this.root.visible) { this.podpowiedz = null; return; } this.szczegoly(d);
    if (d < 45) { // pozycja na planszy, a co jakiś czas zerknięcie na gracza
      const A = this.on; this.zerka = (this.zerka ?? 3) - dt; if (this.zerka < -2.6) this.zerka = 3 + Math.random() * 6; const oczy = [me.x, me.y + 1.6, me.z], nad = this.wolna ? [this.plansza.root.position.x, 0.5, this.plansza.root.position.z] : wPunkcie(PLANSZA, WYS); A.wzrok = d < 7 && this.zerka < 0 ? oczy : this.wolna ? [LAWKA.x + Math.cos(LAWKA.a) * 9, 1.1, LAWKA.z + Math.sin(LAWKA.a) * 9] : nad;
      this.ejT -= dt; if (deska && !this.wolna && d < 3.8 && me.v > 1.6 && this.ejT < 0) { this.ejT = EJ_CO; this.krzyk(); } A.mowi = this.mowiDo > 0 ? 1 : 0; this.mowiDo = (this.mowiDo ?? 0) - dt; A.krok(dt); this.plansza.krok(dt);
    }
    const dj = this.jonasz.zyj(dt, me), wolno = !(deska && me.v > 1.5), on = wolno && d < BLISKO && Math.abs(me.y - (this.wolna ? 0 : 0.25)) < 0.6, jonasz = wolno && dj < 2.6 && Math.abs(me.y) < 0.6; this.podpowiedz = on && !(jonasz && dj < d) ? K.IMIE.T : jonasz ? K.IMIE.J : null;
  }
  szczegoly(d) { const P = this.plansza, on = d < FIGURY; if (P.bliskie === on) return; P.bliskie = on; for (const m of P.root.children) if (m !== P.deska) m.visible = on; if (on) P.pokaz({}); }
  krzyk() { const q = K.EJ[Math.floor(Math.random() * K.EJ.length)], dur = czasKwestii(q.tekst); this.mowiDo = dur; const h = () => { const [x, y, z] = this.on.oczy(); return { x, y, z, top: y + 0.22 }; }; this.g.captions()?.bubbles.say({ key: 'szachista', group: 'szachista', kto: K.IMIE.T, tekst: q.tekst, mood: 'krzyk', dur, src: h }); this.glos(q); }

  // ---------- wejście i wyjście ze sceny ----------
  // Klawisz E albo B na padzie obok niego; true, gdy zaczyna się rozmowa.
  zagadaj() {
    if (this.scena || !this.gotowy || !this.podpowiedz) return false; this.scenaGry = false; const J = this.jonasz; if (this.podpowiedz === K.IMIE.J) return this.zacznij(this.zKolega(), { z: J.kto, ...J.miejsce() });
    const c = Math.cos(LAWKA.a), s = Math.sin(LAWKA.a), [dx, dz] = this.wolna ? [LAWKA.x + c * 1.6 + s * 1.3, LAWKA.z + s * 1.6 - c * 1.3] : punkt(STOI.u + 0.25, STOI.w - 1.3); return this.zacznij(this.scenariusz(), { z: this.on, stoi: this.wolna ? [LAWKA.x + c * 1.25 + s * 0.5, LAWKA.z + s * 1.25 - c * 0.5] : punkt(STOI.u, STOI.w), deska: { x: dx, z: dz, dir: -KAT_W - Math.PI / 2 + 0.25 } });
  }
  poRozmowie() { return this.gdzie; } // po każdej rozmowie Oskar patrzy w stronę szachisty
  poScenie() { this.plansza.pokaz({}); this.scenaGry = false; this.on.siega = 0; this.on.cel = null; }

  // ---------- klatka sceny ----------
  ruch(dt) { this.on.krok(dt); this.on.naScene(this.grupa); this.jonasz.krok(dt); this.plansza.krok(dt); this.root.visible = true; }
  zOczuOskara(dt) { return this.scenaGry && this.kadr === 'gra' ? this.planGry(dt) : null; }
  swiatlo() { return this.scenaGry && this.kadr === 'gra' ? NAD_PLANSZA[this.g.sky.current.id] ?? 1 : super.swiatlo(); } // jak oko, które przyzwyczaja się do cienia: czarne figury mają być czytelne
  wTle() { return this.scenaGry && this.kadr === 'gra' && !this.poPartii; }

  // Partia z oczu Oskara: siedzi naprzeciwko, widzi swoje ręce, planszę i Tentaciona X. G.on: 0 pochylony wybiera ruch, 1 siedzi prosto i ma przed sobą jego i planszę, 2 patrzy mu w twarz. Widok 1: z góry na planszę.
  planGry(dt) {
    const w = (u, v, y) => { const [x, z] = punkt(PLANSZA.u + u, PLANSZA.w + v); return [x, WYS + y, z]; }, G = (this.gra ??= { widok: 0, on: 0, p: null }), o = this.ja.oczy(), t = this.on.oczy(), mix = (a, b, k) => a.map((q, n) => q + (b[n] - q) * k);
    G.lift = (G.lift ?? 1) + (G.on - (G.lift ?? 1)) * (1 - Math.exp(-dt * 2.8)); G.siad ??= o; const l = Math.min(1, G.lift), f = Math.max(0, G.lift - 1), glowa = mix(G.siad, o, 0.35), nad = w(0, 0.44, 0.7); // głowa idzie za tułowiem tylko trochę, żeby obraz nie skakał przy każdym sięganiu
    const q = G.widok === 1 ? { p: w(0, 0.14, 0.95), c: w(0, 0.01, 0), fov: 41 } : { p: mix(mix(glowa, nad, 0.42), glowa, l), c: mix(mix(w(0, -0.1, 0.03), w(0, -0.25, 0.27), l), [t[0], t[1] - 0.1, t[2]], f), fov: 58 + 11 * l - 17 * f };
    if (!G.p) { G.p = q.p; G.c = q.c; G.fov = q.fov; } const z = 1 - Math.exp(-dt * 6); for (let n = 0; n < 3; n++) { G.p[n] += (q.p[n] - G.p[n]) * z; G.c[n] += (q.c[n] - G.c[n]) * z; } G.fov += (q.fov - G.fov) * z; this.rozgladaj(dt, G); return G;
  }
  // Rozglądanie się: prawa gałka albo mysz przy krawędzi ekranu; po puszczeniu wzrok wraca.
  rozgladaj(dt, G) {
    const w = this.we ?? {}, M = this.mysz, brzeg = (v) => Math.sign(v) * clamp((Math.abs(v) - 0.84) / 0.16), mysz = this.urzadzenie === 'mysz' && !this.ekran.opcje.length && G.widok === 0, x = w.rx || (mysz ? brzeg(M.x) : 0), y = w.ry || (mysz ? Math.max(0, brzeg(M.y)) : 0), z = 1 - Math.exp(-dt * (x || y ? 3.4 : 5)); G.obrot ??= [0, 0]; const cel = G.widok === 1 ? [0, 0] : [-x * 1.25, y > 0 ? y * 0.8 : y * 0.35]; for (const n of [0, 1]) G.obrot[n] += (cel[n] - G.obrot[n]) * z;
  }

  // ---------- scenariusz ----------
  // Jonasz: przy pierwszym spotkaniu opowiada, kto zajął murek; potem pyta, jak poszło.
  *zKolega() { yield* this.czekaj(0.5); const Z = this.zapis; if (this.wolna) return yield* this.rozmowa(K.KOLEGA_PO); if (Z.stan !== 'nowa') return yield* this.rozmowa(K.KOLEGA_WIE); if (Z.kolega) return yield* this.rozmowa(K.KOLEGA_CZEKA); yield* this.rozmowa(K.KOLEGA); this.zapisz({ kolega: true }); }
  *scenariusz() {
    const Z = this.zapis; yield* this.czekaj(0.55); if (this.wolna) return yield* this.naLawce();
    if (Z.stan === 'nowa') { yield* this.rozmowa(K.POCZATEK); this.zapisz({ stan: 'wyzwanie' }); } else yield* this.rozmowa(K.ZNOWU);
    this.ujecie('oba'); const trwa = !!Z.ruchy?.length, l = trwa ? ['Dokończ partię', 'Nowa partia', 'Nie teraz'] : ['Zagraj', 'Nie teraz'], k = yield* this.wybor(l); if (k === l.length - 1) return yield* this.rozmowa(K.NIE_TERAZ);
    yield* this.rozmowa(trwa && k === 0 ? K.DOKONCZ : K.SIADAJ); let p = new Partia(trwa && k === 0 ? Z.ruchy : [], trwa && k === 0 ? Z.cofniete : 0);
    for (;;) {
      const w = yield* this.partia(p); if (!w) { yield* this.wstaje(); return yield* this.rozmowa(K.WYCHODZI); }
      this.ekran.tryb('kino'); yield* this.czekaj(0.4); // rozmowa po partii dalej z oczu Oskara
      if (w.kto === 'w') { yield* this.rozmowa(w.jak === 'mat' ? K.WYGRANA.mat : K.WYGRANA.poddanie); yield* this.rozmowa(K.WYGRANA.dalej); return yield* this.oddajeMurek(); }
      yield* this.rozmowa(w.kto === 'b' ? K.PRZEGRANA[w.jak] ?? K.PRZEGRANA.mat : K.REMIS); if ((yield* this.wybor(['Rewanż', 'Nie teraz'])) === 1) { yield* this.wstaje(); return yield* this.rozmowa(K.NIE_TERAZ); } p = new Partia();
    }
  }
  *naLawce() {
    yield* this.rozmowa(K.NA_LAWCE); this.ujecie('oba'); if ((yield* this.wybor(['Rewanż', 'Nie teraz'])) === 1) return yield* this.rozmowa(K.NIE_TERAZ.slice(0, 1)); yield* this.rozmowa(K.REWANZ); this.zajmij(); const w = yield* this.partia(new Partia());
    if (w) { this.ekran.tryb('kino'); yield* this.rozmowa(K.PO_REWANZU[w.kto ?? 'r']); } yield* this.mrok(1); this.scenaGry = this.odwrotnie = false; this.zwolnij(); this.usadz(); this.stoje(LAWKA.x + Math.cos(LAWKA.a) * 1.25, LAWKA.z + Math.sin(LAWKA.a) * 1.25); this.kadr = null; this.ujecie('oba'); yield* this.mrok(0);
  }
  *siada() { yield* this.mrok(1); this.scenaGry = true; this.usadz(); const [x, z] = punkt(MY.u, MY.w); Object.assign(this.g.mover, { x, y: WYS, z }); this.ja.staw(x, WYS, z, KAT_W + Math.PI); this.ja.robi('siad', 0); this.widokCiala(false); this.poPartii = false; this.odwrotnie = true; this.gra = { widok: this.gra?.widok ?? 0, on: 0, p: null }; }
  *wstaje() { yield* this.mrok(1); this.scenaGry = this.odwrotnie = false; this.ekran.tryb('kino'); const [x, z] = punkt(STOI.u, STOI.w); this.stoje(x, z); this.kadr = null; this.ujecie('T'); yield* this.mrok(0); }
  *oddajeMurek() {
    yield* this.mrok(1, 0.6); this.wolna = true; this.scenaGry = this.odwrotnie = false; this.zwolnij(); this.zapisz({ stan: 'wygrana', ruchy: null, cofniete: 0, wygrane: this.zapis.wygrane + 1 }); this.usadz(); const [x, z] = punkt(STOI.u + 0.2, STOI.w - 1.5); this.stoje(x, z); this.ekran.tryb('kino'); this.on.wzrok = null; yield* this.czekaj(0.35);
    const [a, b] = punkt(6.5, 4.1), [e, f] = punkt(3.6, -0.3); this.stalyKadr = { p: [a, 1.65, b], c: [e, 0.8, f], fov: 50 }; // bliżej murka niż chodnik, więc nikt nie przechodzi przed kamerą
    this.plan = (k, t) => ({ ...this.stalyKadr, p: this.stalyKadr.p.map((v, i) => v + (i === 1 ? -0.012 : 0) * t) }); yield* this.mrok(0, 0.6); this.g.skate.ui.toast('Iglica odblokowana. Najlepszy murek jest wasz.'); this.g.sound.menuDzwiek?.(); this.jonasz.mow(K.NASZ); yield* this.czekaj(2.6);
    if (!this.zapis.nagroda && this.g.paczka()) { this.zapisz({ nagroda: true }); this.g.skate.ui.toast('Nagroda: paczka kart. Czeka w telefonie, w aplikacji „Twoja Talia”.'); yield* this.czekaj(1.6); } delete this.plan;
  }

  // ---------- partia ----------
  *partia(p) {
    this.p = p; yield* this.siada(); const P = this.plansza, E = this.ekran; this.szczegoly(0); P.ustaw(p.figury(), p.zbite()); this.kadr = null; this.ujecie('gra'); E.tryb('gra'); this.kursor ??= 'e2'; this.wybrane = null; this.ostatni = []; this.cisza = 0; this.ileRuchow = 0; this.odswiez(); this.widokCiala(true); this.gra.on = 1; this.gra.lift = 1.6; yield* this.mrok(0, 0.5); // siada i najpierw widzi jego
    let w; while (!(w = p.wynik())) {
      if (p.kolej === 'w') { const co = yield* this.mojRuch(p); if (co === 'wyjdz') { this.zapisz({ ruchy: this.wolna ? null : p.ruchy, cofniete: p.cofniete }); E.stan(null); E.zbite(null); E.klawisze(null); this.widokCiala(false); return null; } if (co === 'poddaj') p.poddaj('w'); }
      else { yield* this.jegoRuch(p); if (p.maDosc()) p.poddaj('b'); }
    }
    this.odswiez(); E.stan(w.jak === 'mat' ? 'Szach-mat' : w.kto === 'w' ? 'Tentacion X się poddaje' : w.kto === 'b' ? 'Poddajesz partię' : `Remis: ${w.jak}`, w.kto === 'w' ? '' : 'szach'); E.klawisze(null); this.gra.on = 1; yield* this.czekaj(1.6); E.stan(null); E.zbite(null); P.pokaz({}); this.gra.widok = 0; this.gra.on = 2; this.poPartii = true; this.zapisz({ ruchy: null, cofniete: 0, przegrane: this.zapis.przegrane + (w.kto === 'b' ? 1 : 0) }); return w;
  }
  odswiez() {
    const p = this.p, m = this.wybrane ? p.dokad(this.wybrane) : [], mysz = this.urzadzenie === 'mysz'; this.plansza.pokaz({ ostatni: this.ostatni, szach: p.szach(), wybrane: this.wybrane, mozna: m.filter((q) => !q.captured).map((q) => q.to), bicie: m.filter((q) => q.captured).map((q) => q.to), kursor: p.kolej === 'w' && !p.wynik() ? (mysz ? this.pod : this.kursor) : null }); this.ekran.zbite(p.zbite(), p.saldo());
  }
  napisy(p) {
    if (!p) return this.ekran.klawisze(null);
    const u = this.urzadzenie, k = this.g.controls.pad.kind, n = (i) => nameOf(k, i), zostalo = COFNIEC - p.cofniete, cof = zostalo > 0 && p.ruchy.length > 1 ? `cofnij ruch (${zostalo})` : null, wid = ['pochyl się nad planszę', 'usiądź prosto'][this.gra.widok];
    const l = u === 'pad' ? [['lewa gałka', 'wybór pola'], [n(B.A), this.wybrane ? 'połóż figurę' : 'weź figurę'], [n(B.B), this.wybrane ? 'odłóż' : 'odejdź od planszy'], cof && [n(B.X), cof], [n(B.Y), wid], ['prawa gałka', 'rozejrzyj się']] : [u === 'mysz' ? ['mysz', 'kliknij figurę, potem pole'] : ['strzałki', 'wybór pola'], u === 'mysz' ? null : ['Enter', this.wybrane ? 'połóż figurę' : 'weź figurę'], ['Esc', this.wybrane ? 'odłóż' : 'odejdź od planszy'], cof && ['Z', cof], ['C', wid], u === 'mysz' && ['krawędź ekranu', 'rozejrzyj się']]; this.ekran.klawisze(l.filter(Boolean));
  }
  *mojRuch(p) {
    const P = this.plansza, E = this.ekran; this.gra.on = 1; let stoi = 0; this.on.siega = 0; this.odswiez();
    for (;;) {
      const szach = p.szach(); E.stan(szach ? 'Szach! Broń króla' : 'Twój ruch', szach ? 'szach' : ''); this.napisy(p); this.ja.wzrok = P.punkt(this.kursor, 0); this.on.wzrok = stoi > 9 && stoi % 11 < 3 ? this.ja.oczy() : P.punkt(this.kursor, 0); const bylo = this.urzadzenie; stoi += yield; const w = this.we; let pole = null, zmiana = bylo !== this.urzadzenie;
      if (stoi > 45 && !this.ponaglil) { this.ponaglil = true; this.uwaga('dlugo'); } this.uwagaKrok();
      if (w.y) this.gra.widok = 1 - this.gra.widok; if (w.dx || w.dy || w.a || (this.urzadzenie === 'mysz' && this.pod)) this.gra.on = 0; // zaczyna wybierać: nachyla się i zostaje tak do końca ruchu
      if (w.dx || w.dy) { const c = clamp(KOL.indexOf(this.kursor[0]) + w.dx, 0, 7), r = clamp(Number(this.kursor[1]) + w.dy, 1, 8); this.kursor = KOL[c] + r; zmiana = true; }
      if (this.urzadzenie === 'mysz') { const t = P.wskaz(this.mysz.x, this.mysz.y, this.g.camera); if (t !== this.pod) { this.pod = t; zmiana = true; } if (t) this.kursor = t; if (this.mysz.klik) pole = t ?? 'nic'; else if (this.mysz.puszczone && this.wybrane && t && t !== this.wybrane) pole = t; }
      if (w.a) pole = this.kursor;
      if (w.x && p.cofnij()) { this.wybrane = null; this.ostatni = []; P.ustaw(p.figury(), p.zbite()); this.zapisz({ ruchy: this.wolna ? null : p.ruchy, cofniete: p.cofniete }); this.uwaga('cofa', 1); zmiana = true; }
      if (w.b) { if (this.wybrane) { this.wybrane = null; zmiana = true; } else { this.wybrane = null; this.odswiez(); E.klawisze(null); const k = yield* this.wybor(this.wolna ? ['Graj dalej', 'Zakończ'] : ['Graj dalej', 'Wstań i dokończ później', 'Poddaj partię'], 0); if (k === 1) return 'wyjdz'; if (k === 2) return 'poddaj'; zmiana = true; } }
      if (pole) {
        const f = pole === 'nic' ? null : p.figura(pole); zmiana = true;
        if (this.wybrane && p.dokad(this.wybrane).some((q) => q.to === pole)) { const r = p.ruch(this.wybrane, pole); this.wybrane = null; this.ponaglil = false; yield* this.kladzie(this.ja, r, 0.42); this.gra.on = 1; this.poRuchu(r); return 'ruch'; }
        this.wybrane = f?.color === 'w' && pole !== this.wybrane ? pole : null; if (this.wybrane) { this.stuknij(); if (!p.dokad(pole).length) { this.wybrane = null; E.stan('Ta figura nie ma ruchu', 'szach'); this.odswiez(); yield* this.czekaj(0.7); } }
      }
      if (zmiana) this.odswiez();
    }
  }
  stuknij() { const S = this.g.sound; if (S.ctx) { S.hit(1500, 0.02, 0.16, 4, 'bandpass', { to: S.bus.deska }); this.g.controls.pad.rumble(0, 0.25, 25); } }
  // Ręka bierze figurę, przenosi ją i odkłada; `czas` to sam przelot.
  *kladzie(kto, r, czas) {
    const P = this.plansza, szyb = kto === this.ja ? 5.2 : 2.6, m0 = P.pola.get(r.z); kto.cel = P.nadFigura(m0); kto.trzyma = true; kto.wraca = false; this.napisy(null); this.odswiez(); P.pokaz({ ostatni: [r.z] }); while (kto.siega < 1) { kto.cel = P.nadFigura(m0); kto.siega = Math.min(1, kto.siega + (yield) * szyb); }
    yield* this.czekaj(kto === this.ja ? 0.03 : 0.12); const m = P.zagraj(r, czas); while (P.ruchy.some((q) => q.m === m)) { kto.cel = P.nadFigura(m); kto.wzrok = P.punkt(r.na, 0); yield; } this.g.controls.pad.rumble(kto === this.ja ? 0.25 : 0.1, 0.2, 40); kto.trzyma = false;
    this.ostatni = [r.z, r.na]; this.odswiez(); const z = kto.cel; let t = 0; while (kto.siega > 0) { kto.cel = [z[0], z[1] + 0.05 * Math.min(1, t * 4), z[2]]; const d = yield; t += d; kto.siega = Math.max(0, kto.siega - d * szyb * 0.8); if (kto === this.ja && kto.siega < 0.5 && !P.trwa) { kto.wraca = true; break; } } while (P.trwa) yield; kto.cel = kto.siega > 0 ? kto.cel : null;
  }
  poRuchu(r) { this.ileRuchow++; this.zapisz({ ruchy: this.wolna ? null : this.p.ruchy, cofniete: this.p.cofniete }); if (this.p.wynik()) return; if (r.kolor === 'w') { if (r.bite?.typ === 'q') this.uwaga('tracihetmana', 1); else if (r.szach) this.uwaga('szachOskara'); else if (r.bite && r.bite.typ !== 'p') this.uwaga('traci', 0.7); } else if (r.szach) this.uwaga('szach', 0.8); else if (r.bite && r.bite.typ !== 'p') this.uwaga('bije', 0.7); }
  // Krótka uwaga przeciwnika nad planszą; najwyżej jedna na trzy ruchy, a `szansa` 1 mówi się zawsze.
  uwaga(rodzaj, szansa = 0.45) { if (this.mowiT > 0 || (szansa < 1 && (this.ileRuchow - (this.ostatniaUwaga ?? -9) < 3 || Math.random() > szansa))) return; this.ostatniaUwaga = this.ileRuchow; const l = K.W_GRZE[rodzaj], q = l[Math.floor(Math.random() * l.length)]; this.mowiT = Math.max(1.8, czasKwestii(q.tekst)); this.ekran.mowa('T', K.IMIE.T, q.tekst); this.on.mowi = 1; this.glos(q); }
  uwagaKrok(dt = this.dt) { if (!(this.mowiT > 0)) return; this.mowiT -= dt; if (this.mowiT < 0.4) this.on.mowi = 0; if (this.mowiT <= 0) { this.ekran.mowa(null); this.on.mowi = 0; } }
  // Myśli w osobnym wątku; gdy przeglądarka go nie da, liczy w tej klatce.
  pytaj(fen) {
    const o = { ruch: null }; if (this.watek === undefined) { try { this.watek = new Worker(new URL('./bot-watek.js', import.meta.url), { type: 'module' }); this.watek.onerror = () => { this.watek = null; if (this.czeka && !this.czeka.ruch) this.czeka.ruch = ruchBota(this.czeka.fen); }; } catch { this.watek = null; } }
    o.fen = fen; this.czeka = o; if (!this.watek) { o.ruch = ruchBota(fen); return o; } const nr = (this.nrPytania = (this.nrPytania ?? 0) + 1); this.watek.onmessage = ({ data }) => { if (data.nr === nr) o.ruch = data.ruch; }; this.watek.postMessage({ nr, fen }); return o;
  }
  *jegoRuch(p) {
    const E = this.ekran, P = this.plansza, o = this.pytaj(p.fen), wiele = p.c.moves().length, czas = (this.ileRuchow < 6 ? 0.7 : 1.1) + Math.random() * (wiele > 24 ? 1.5 : 0.7); E.stan('Tentacion X myśli…', 'on'); E.klawisze(null); this.gra.on = 1; let gdzie = 'e4', nast = 0;
    for (let t = 0; t < czas || !o.ruch; ) { if (t > nast) { nast = t + 0.35 + Math.random() * 0.5; gdzie = KOL[Math.floor(Math.random() * 6) + 1] + (3 + Math.floor(Math.random() * 4)); } this.on.wzrok = P.punkt(gdzie, 0); this.ja.wzrok = t < 0.5 ? P.punkt(gdzie, 0) : this.on.oczy(); t += yield; this.uwagaKrok(); if (t > 9 && !o.ruch) o.ruch = ruchBota(p.fen); if (this.we.y) this.gra.widok = 1 - this.gra.widok; }
    const r = p.ruch(o.ruch.from, o.ruch.to, o.ruch.promotion ?? 'q'); yield* this.kladzie(this.on, r, 0.62); E.stan(`Tentacion X: ${NAZWA[r.typ]} na ${r.na}${r.bite ? `, bije ${DOPELNIACZ[r.bite.typ]}` : ''}`, r.szach ? 'szach' : ''); this.poRuchu(r); if (!p.wynik()) yield* this.czekaj(0.35);
  }
}
