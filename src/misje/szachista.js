// Pierwsza misja: Tentacion X siedzi z szachami na najlepszym murku przy iglicy. Oskar próbuje go stamtąd wyprosić i wyzywa go na partię; po wygranej murek jest wolny, a szachista gra na ławce.
// Najpierw woła go Jonasz, kolega ze spotu, i mówi, co się stało. Rozmowy, kamera i wejście: scena.js; tu jest scenariusz, życie poza sceną i partia.
// Tentacion X streamuje: telefon leży obok niego (stream.js), a czat widzów (czat.js) reaguje na rozmowę i partię.
// W trakcie partii gada (gadanie.js), a odpowiedzi Oskara zmieniają jego grę. Po przegranej Jonasz daje cztery piwa (piwo.js) i Tentacion X gra słabiej.
// Miejsce: miejsce.js, teksty: kwestie.js i gadka.js, zasady: szachy.js, plansza: plansza.js, postacie: postac.js, Jonasz: kolega.js, ekran: src/ui/misja.js. Opis i źródła: docs/misje.md.
import * as THREE from 'three';
import { B, nameOf } from '../player/gamepad.js';
import { gracz } from '../people/miasto.js';
import { STALI } from '../people/obsada.js';
import { compile } from '../world/shaders.js';
import { Scena, clamp, czasKwestii } from './scena.js';
import { Kwestie, spis } from '../audio/kwestie.js';
import { URLS } from './nagrania.js';
import { Kolega } from './kolega.js';
import { Postac } from './postac.js';
import { Gadanie, zostaloTematow } from './gadanie.js';
import { Piwo } from './piwo.js';
import { NAJWIECEJ, NAMYSL, SPOSOBY, Wymowka } from './oszustwo.js';
import * as SZ from './oszustwo.js';
import { Czat } from './czat.js';
import { Stream } from './stream.js';
import { Partia, COFNIEC, ELO, ELO_PO_PIWIE, NAZWA, mysli } from './szachy.js';
import { Plansza, wczytajSzachy } from './plansza.js';
import { PLANSZA, ON, MY, STOI, KOLEGA, START, LAWKA, BRYLA, TELEFON, WYS, KAT_W, punkt, zajety } from './miejsce.js';
import * as K from './kwestie.js';

const BLISKO = 3, WCZYTAJ = 75, FIGURY = 26, WIDAC = 110, EJ_CO = 14, KOL = 'abcdefgh';
const NAD_PLANSZA = { day: 1.08, golden: 1.6, night: 1.35 }; // ekspozycja w trakcie partii
const NASTROJ = { szybko: 'Podpuszczony: gra od ręki', zly: 'Wkurzony: gra uważniej' }, SPOKOJNIEJ = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DOPELNIACZ = { p: 'piona', n: 'skoczka', b: 'gońca', r: 'wieżę', q: 'hetmana' };
const WOLNO = 0.3; // tempo świata, gdy Tentacion X nie patrzy, a Oskar podmienia figury
const NOWA = { stan: 'nowa', kolega: false, ruchy: null, cofniete: 0, przegral: false, piwo: null, oszust: null, powaga: null }; // oszust: oszustwa w trwającej partii { ile, uzyte, pytania, odwet };  przegral: po porażce Jonasz ma pomysł; piwo: null, 'mam' (niesie je Oskar) albo 'wypite'
const wPunkcie = ({ u, w }, y) => { const [x, z] = punkt(u, w); return [x, y, z]; };

export class Szachista extends Scena {
  // g jak w Scena, do tego paczka(): nagroda za pierwszą wygraną
  constructor(g, { odNowa = false } = {}) {
    super(g, 'szachista', K.IMIE, { ...NOWA, wygrane: 0, przegrane: 0 }); if (odNowa) Object.assign(this.zapis, NOWA); this.ejT = 0; this.skala = 0; this.slyszane = new Set(); this.pija = new Set(); this.czat = new Czat(); this.nagr = new Kwestie(g.sound, spis(URLS));
    this.root = new THREE.Group(); this.root.name = 'szachista'; this.root.visible = false; g.scene.add(this.root); this.grupa = new THREE.Group(); this.root.add(this.grupa); this.jonasz = new Kolega(this);
    this.bryla = { id: 'szachista', y0: WYS, y1: WYS + 0.95, rings: [BRYLA], zywy: true, off: true }; g.collision.add(this.bryla); g.walkers?.post(...punkt(STOI.u, STOI.w), 0.5); g.walkers?.post(...punkt(6.4, 1.9), 1);
    this.wolna = this.zapis.stan === 'wygrana'; if (!this.wolna) this.zajmij();
  }
  zajmij() { this.oddaj ??= this.g.skate.skater.zajmij(zajety); this.bryla.off = false; }
  zwolnij() { this.oddaj?.(); this.oddaj = null; this.bryla.off = true; }
  // Cel na minimapie: najpierw Jonasz, potem szachista, dopóki murek jest zajęty. Po przegranej znowu Jonasz, bo ma piwo i pomysł.
  get pomysl() { return !this.wolna && this.zapis.przegral && !this.zapis.piwo; }
  get wola() { return this.pomysl || (!this.wolna && this.zapis.stan === 'nowa' && !this.zapis.kolega); }
  get miejsceZnaku() { const [x, z] = this.wola ? [this.jonasz.x, this.jonasz.z] : punkt(ON.u, ON.w); return { x, z }; }
  cel() { return null; } // na mapach stoi znak zapytania, a nie gwiazdka celu
  znak() { const m = this.g.minimap(); if (!m) return; const q = this.wolna ? null : this.miejsceZnaku, k = q ? `${q.x} ${q.z}` : ''; if (k === this.znakBylo) return; this.znakBylo = k; m.znaki = m.znaki.filter((o) => o.id !== 'szachista'); if (q) m.znaki.push({ id: 'szachista', ...q, typ: '?' }); }
  get wToku() { return !this.wolna && (this.zapis.kolega || this.zapis.stan !== 'nowa'); }
  menu() {
    return { label: 'Misja: szachista z iglicy', sub: this.wolna ? 'Murek odzyskany. Wybierz, żeby zagrać tę misję od nowa.' : 'Ktoś zajął najlepszy murek przy iglicy. Pogadaj z Jonaszem i wygraj partię szachów.', value: this.wolna ? 'wygrana' : this.zapis.ruchy?.length ? 'partia w toku' : this.wToku ? 'w toku' : 'nowa',
      act: () => { this.g.skate.menu.close(); if (this.wolna) this.odNowa(); if (this.g.skate.active) this.g.toggleBoard(); this.g.goTo(...punkt(START.u, START.w), START.yaw, -4); } };
  }
  odNowa() { if (this.scena) return; this.wolna = false; this.zapisz(NOWA); this.zajmij(); this.usadz(); this.puszki(); }
  get gdzie() { return this.wolna ? [LAWKA.x, LAWKA.z] : punkt(ON.u, ON.w); }

  // ---------- wczytanie i zwykłe życie ----------
  async wczytaj() {
    const { renderer, camera, scene } = this.g, [f, s] = await Promise.all([gracz(STALI.szachista, renderer), wczytajSzachy(), this.jonasz.wczytaj(renderer)]); this.on = new Postac(f); this.on.f.mesh.name = 'szachista'; this.grupa.add(f.mesh); this.root.add(this.jonasz.root); this.osoby = { T: this.on, J: this.jonasz.kto }; this.piwo = new Piwo(); this.root.add(this.piwo.root); this.stream = new Stream(); this.root.add(this.stream.root);
    this.plansza = new Plansza(s); this.plansza.dzwiek = (co, m) => this.stuk(co, m); this.plansza.ustaw(new Partia(this.zapis.ruchy ?? []).figury()); this.root.add(this.plansza.root); const l = []; this.root.traverse((o) => { if (o.isMesh) l.push(o); }); this.puszki(); this.root.visible = false; await compile(renderer, l, camera, scene, this.g.target()); this.usadz(); this.gotowy = true;
  }
  // Ustawia jego i planszę tam, gdzie ma siedzieć: na murku albo po przegranej na ławce, z planszą obok siebie.
  usadz() {
    if (!this.on) return; const P = this.plansza.root; if (this.wolna && !this.scenaGry) { const c = Math.cos(LAWKA.a), s = Math.sin(LAWKA.a); this.on.staw(LAWKA.x - c * 0.06 + s * 0.42, 0, LAWKA.z - s * 0.06 - c * 0.42, LAWKA.a); this.on.robi('sit', 0); P.position.set(LAWKA.x - s * 0.28, 0.452, LAWKA.z + c * 0.28); P.rotation.y = -LAWKA.a + 0.12; P.scale.setScalar(0.8); this.plansza.ustaw(new Partia().figury()); this.stream.staw([LAWKA.x - s * 0.68, 0.452, LAWKA.z + c * 0.68], [LAWKA.x + c * 0.7 + s * 0.42, LAWKA.z + s * 0.7 - c * 0.42]); }
    else { const [x, z] = punkt(ON.u, ON.w); this.on.staw(x, WYS, z, KAT_W); this.on.robi('siad', 0); const [a, b] = punkt(PLANSZA.u, PLANSZA.w); P.position.set(a, WYS, b); P.rotation.y = Math.atan2(-Math.cos(KAT_W), -Math.sin(KAT_W)); P.scale.setScalar(1); this.stream.staw(wPunkcie(TELEFON, WYS), punkt(PLANSZA.u + 0.62, 0.32)); }
    this.naCo.telefon = this.stream.punkt; this.naCo.plansza = [P.position.x, P.position.y, P.position.z]; this.ekranik();
    this.naCo.golab = wPunkcie({ u: PLANSZA.u + 4.5, w: -3.4 }, 0.1); this.naCo.schody = wPunkcie({ u: -14, w: -9 }, 4);
    this.on.naScene(this.grupa);
  }
  // Obraz na telefonie zmienia się tylko z nową wiadomością i po ruchu.
  ekranik() { this.stream.rysuj(this.czat, (this.scenaGry ? this.p : null)?.figury() ?? new Partia(this.wolna ? [] : this.zapis.ruchy ?? []).figury()); }
  streamuj(dt) { if (this.czat.krok(dt)) { this.ekranik(); if (this.naCzacie) this.ekran.czat(this.czat); } }
  // Gdzie stoi piwo: przy desce Jonasza, dopóki go nie odda, a potem na murku, dwie puszki obok każdego z grających (0 i 1 Tentacion X, 2 i 3 Oskar).
  puszki() {
    const P = this.piwo, Z = this.zapis; if (!P) return; P.schowaj(); this.naCo.piwo = wPunkcie({ u: KOLEGA.u - 0.62, w: KOLEGA.w + 0.2 }, 0.1);
    if (this.pomysl) for (let i = 0; i < 4; i++) P.staw(i, wPunkcie({ u: KOLEGA.u - 0.62 + (i % 2) * 0.072, w: KOLEGA.w + 0.2 + (i >> 1) * 0.072 }, 0)); else if (!this.wolna && (Z.piwo === 'wypite' || this.nalane)) for (const i of this.scenaGry ? [0, 1, 2, 3] : [0, 1]) { const s = i < 2 ? 1 : -1, d = i % 2; P.staw(i, wPunkcie({ u: PLANSZA.u + s * (0.35 + d * 0.085), w: -s * (0.45 + d * 0.07) }, WYS)); }
  }
  stuk(co, m) { const S = this.g.sound; if (!S.ctx) return; const p = new THREE.Vector3(); m.getWorldPosition(p); const o = S.at(p.x, p.z, 18, p.y, S.bus.deska, 2.2); if (!o) return; const g = co === 'stawia' ? 1 : 0.6, r = 0.92 + Math.random() * 0.16; S.hit(1150 * r, 0.035, 0.5 * g, 3, 'bandpass', { to: o.to, delay: o.delay }); S.hit(420 * r, 0.07, 0.7 * g, 2.2, 'bandpass', { to: o.to, delay: o.delay }); S.hit(150 * r, 0.05, 0.35 * g, 1, 'lowpass', { to: o.to, delay: o.delay }); }
  // Co klatkę poza sceną. me: gracz { x, y, z, v }, deska: czy jedzie.
  krok(dt, me, deska) {
    this.znak();
    const [X, Z] = this.gdzie, d = Math.hypot(me.x - X, me.z - Z); if (d < WCZYTAJ && !this.praca) this.praca = this.wczytaj().catch((e) => { console.warn('Szachista:', e.message); this.proby = (this.proby ?? 0) + 1; if (this.proby < 4) setTimeout(() => { this.praca = null; }, 3000 * this.proby); /* zerwane pobieranie: druga próba */ else this.zwolnij(); });
    if (!this.gotowy) return; this.root.visible = d < WIDAC; if (!this.root.visible) { this.podpowiedz = null; if (this.jonasz.mowiDo > 0) this.jonasz.krok(dt); return; } this.szczegoly(d); if (d < 45 && this.g.sound.ctx && !this.okrzyki) { this.okrzyki = true; this.gotujGlos([...K.WOLA, K.NASZ, K.POMYSL, ...K.EJ]); }
    if (d < 45) { // pozycja na planszy, a co jakiś czas zerknięcie na gracza
      const A = this.on; this.zerka = (this.zerka ?? 3) - dt; if (this.zerka < -2.6) this.zerka = 3 + Math.random() * 6; const oczy = [me.x, me.y + 1.6, me.z], nad = this.wolna ? [this.plansza.root.position.x, 0.5, this.plansza.root.position.z] : wPunkcie(PLANSZA, WYS); A.wzrok = d < 7 && this.zerka < 0 ? oczy : this.wolna || this.zerka > 4.5 ? this.naCo.telefon : nad;
      this.ejT -= dt; if (deska && !this.wolna && d < 3.8 && me.v > 1.6 && this.ejT < 0) { this.ejT = EJ_CO; this.krzyk(); } A.mowi = this.mowiDo > 0 ? 1 : 0; this.mowiDo = (this.mowiDo ?? 0) - dt; if (A.nagranie && this.mowiDo <= 0) { A.nagranie = null; this.nagr.cicho(); } A.krok(dt); this.plansza.krok(dt); if (d < 14) this.streamuj(dt); // z daleka nie widać, co jest na ekranie
    }
    const dj = this.jonasz.zyj(dt, me), wolno = !(deska && me.v > 1.5), on = wolno && d < BLISKO && Math.abs(me.y - (this.wolna ? 0 : 0.25)) < 0.6, jonasz = wolno && dj < 2.6 && Math.abs(me.y) < 0.6; this.podpowiedz = on && !(jonasz && dj < d) ? K.IMIE.T : jonasz ? K.IMIE.J : null;
  }
  szczegoly(d) { const P = this.plansza, on = d < FIGURY; if (P.bliskie === on) return; P.bliskie = on; for (const m of P.root.children) if (m !== P.deska) m.visible = on; if (on) P.pokaz({}); }
  krzyk() { this.czat.zdarz('deska'); const q = K.EJ[Math.floor(Math.random() * K.EJ.length)], gra = this.glos(q, this.on.oczy()), dur = Math.max(czasKwestii(q.tekst), gra?.dur ?? 0); this.mowiDo = dur; this.on.nagranie = gra?.usta ?? null; const h = () => { const [x, y, z] = this.on.oczy(); return { x, y, z, top: y + 0.22 }; }; this.g.captions()?.bubbles.say({ key: 'szachista', group: 'szachista', kto: K.IMIE.T, tekst: q.tekst, mood: 'krzyk', dur, src: h }); }

  // ---------- wejście i wyjście ze sceny ----------
  // Klawisz E albo B na padzie obok niego; true, gdy zaczyna się rozmowa.
  zagadaj() {
    if (this.scena || !this.gotowy || !this.podpowiedz) return false; this.scenaGry = false; const J = this.jonasz; if (this.podpowiedz === K.IMIE.J) return this.zacznij(this.zKolega(), { z: J.kto, ...J.miejsce() });
    this.naCzacie = true; this.czat.zdarz('gosc'); this.czat.tlo('gosc');    const c = Math.cos(LAWKA.a), s = Math.sin(LAWKA.a), [dx, dz] = this.wolna ? [LAWKA.x + c * 1.6 + s * 1.3, LAWKA.z + s * 1.6 - c * 1.3] : punkt(STOI.u + 0.25, STOI.w - 1.3); return this.zacznij(this.scenariusz(), { z: this.on, stoi: this.wolna ? [LAWKA.x + c * 1.25 + s * 0.5, LAWKA.z + s * 1.25 - c * 0.5] : punkt(STOI.u, STOI.w), deska: { x: dx, z: dz, dir: -KAT_W - Math.PI / 2 + 0.25 } });
  }
  poRozmowie() { return this.gdzie; } // po każdej rozmowie Oskar patrzy w stronę szachisty
  poScenie() { this.ekran.okazja(null); this.ekran.wolno(false); this.nagr.cicho(); this.on.nagranie = this.ja.nagranie = this.jonasz.kto.nagranie = null; this.naCzacie = false; this.czat.tlo('zwykle'); this.ekranik(); this.plansza.pokaz({}); this.scenaGry = false; this.on.siega = 0; this.on.cel = null; this.on.puszka = this.ja.puszka = null; this.on.pije = 0; this.pija.clear(); this.puszki(); }

  // ---------- klatka sceny ----------
  ruch(dt) { if (this.naCzacie && this.ekran.czatEl.hidden) this.ekran.czat(this.czat); this.streamuj(dt); this.gadaj(dt); for (const l of this.pija) if (l.next(dt).done) this.pija.delete(l); this.on.krok(dt); this.on.naScene(this.grupa); this.jonasz.krok(dt); this.plansza.krok(dt); this.root.visible = true; }
  zOczuOskara(dt) { const q = this.scenaGry && this.kadr === 'gra' ? this.planGry(dt) : super.zOczuOskara(dt); return this.kreci(q, dt); }
  // Gdy Oskar pije, cały obraz robi obrót, a potem jeszcze chwilę się kołysze (życzenie Tadeusza z 28.12.2026). Do końca partii zostaje lekkie kołysanie, przy którym widać, co stoi na planszy.
  kreci(q, dt) {
    const S = (this.swiat ??= { sila: 0, obrot: 1, pil: 0 }), stale = this.zapis.piwo === 'wypite' && !this.wolna ? 0.22 : 0, pije = this.ja.pije ? 1 : 0; if (pije && !S.pil) { S.obrot = 0; S.sila = 1; } S.pil = pije; S.obrot = Math.min(1, S.obrot + dt / 3.6); if (S.obrot >= 1) S.sila += (stale - S.sila) * (1 - Math.exp(-dt / 5)); q.przechyl = 0; if (S.sila < 0.004 || SPOKOJNIEJ) return q;
    const t = this.ja.t, s = S.sila, k = S.obrot; q.przechyl = k * k * (3 - 2 * k) * Math.PI * 2 + s * (0.17 * Math.sin(t * 0.8) + 0.06 * Math.sin(t * 1.9)); return { ...q, p: [q.p[0] + s * 0.035 * Math.sin(t * 0.9), q.p[1] + s * 0.02 * Math.sin(t * 1.3), q.p[2] + s * 0.035 * Math.cos(t * 0.7)], c: [q.c[0] + s * 0.07 * Math.sin(t * 1.1), q.c[1] + s * 0.05 * Math.cos(t * 0.8), q.c[2] + s * 0.07 * Math.cos(t * 1.1)], fov: q.fov + s * 5 * Math.sin(t * 1.5) };
  }
  // Poziom „na poważnie” działa do końca tej partii i ma pierwszeństwo przed piwem.
  get zwykle() { return this.zapis.piwo === 'wypite' && !this.wolna ? ELO_PO_PIWIE : ELO; }
  get elo() { return (this.zapis.powaga ?? this.zwykle) + (this.gada?.elo ?? 0); }
  // To, co Oskar mówi przed partią, też działa: jedno podpuszczenie albo jedna zaczepka już się liczy.
  skutek(s) { this.skala = s === 'podpusc' ? 1 : s === 'wkurz' ? -1 : 0; }
  swiatlo() { return this.scenaGry && this.kadr === 'gra' ? NAD_PLANSZA[this.g.sky.current.id] ?? 1 : super.swiatlo(); } // jak oko, które przyzwyczaja się do cienia: czarne figury mają być czytelne
  wTle() { return this.scenaGry && this.kadr === 'gra' && !this.poPartii; }

  // Partia z oczu Oskara: siedzi naprzeciwko, widzi swoje ręce, planszę i Tentaciona X. G.on: 0 pochylony wybiera ruch, 1 siedzi prosto i ma przed sobą jego i planszę, 2 patrzy mu w twarz. Widok 1: z góry na planszę.
  planGry(dt) {
    const w = (u, v, y) => { const [x, z] = punkt(PLANSZA.u + u, PLANSZA.w + v); return [x, WYS + y, z]; }, G = (this.gra ??= { widok: 0, on: 0, p: null }), o = this.ja.oczy(), t = this.on.oczy(), mix = (a, b, k) => a.map((q, n) => q + (b[n] - q) * k);
    G.lift = (G.lift ?? 1) + (G.on - (G.lift ?? 1)) * (1 - Math.exp(-dt * 2.8)); G.siad ??= o; const l = Math.min(1, G.lift), f = Math.max(0, G.lift - 1), glowa = mix(G.siad, o, 0.35), nad = w(0, 0.44, 0.7); // głowa idzie za tułowiem tylko trochę, żeby obraz nie skakał przy każdym sięganiu
    const q = G.widok === 1 ? { p: w(0, 0.14, 0.95), c: w(0, 0.01, 0), fov: 41 } : { p: mix(mix(glowa, nad, 0.42), glowa, l), c: mix(mix(w(0, -0.1, 0.03), w(0, -0.25, 0.27), l), [t[0], t[1] - 0.1, t[2]], f), fov: 58 + 11 * l - 17 * f }; const ku = (n, cel, v) => { G[n] = (G[n] ?? 0) + (cel - (G[n] ?? 0)) * (1 - Math.exp(-dt * v)); return G[n]; }, J = this.ja, pije = ku('pije', J.pije ? 1 : 0, 5), niesie = ku('niesie', J.puszka !== null && J.siega > 0.9 ? 1 : 0, 4) * (1 - pije); G.bliska = J.puszka === null ? 0.3 : 0.07;
    if (pije + niesie > 0.001 && G.widok === 0) { const d = [t[0] - o[0], 0, t[2] - o[2]], L = Math.hypot(d[0], d[2]); q.p = q.p.map((v, n) => v - (d[n] / L) * 0.13 * pije + (n === 1 ? 0.035 * pije : 0)); if (J.cel) q.c = mix(q.c, J.cel, 0.22 * niesie); q.fov += 22 * pije + 7 * niesie; } // z puszką w ręku: przy toaście wzrok schodzi trochę na nią, a przy piciu głowa się odchyla, żeby było widać, co trzyma
    if (!G.p) { G.p = q.p; G.c = q.c; G.fov = q.fov; } const z = 1 - Math.exp(-dt * 6); for (let n = 0; n < 3; n++) { G.p[n] += (q.p[n] - G.p[n]) * z; G.c[n] += (q.c[n] - G.c[n]) * z; } G.fov += (q.fov - G.fov) * z; this.rozgladaj(dt, G.widok === 0); const zerk = ku('zerk', G.odwrocony ? 1 : 0, 4); G.obrot = [this.obrot[0] - zerk * 1.7, this.obrot[1] + zerk * 0.1]; return G; // zerk: Oskar dał się nabrać i patrzy za siebie
  }
  // ---------- gadanie w trakcie partii ----------
  zacznijGadac() {
    if (zostaloTematow(this.slyszane) < 13) this.slyszane.clear(); /* w następnej partii najpierw to, czego jeszcze nie było */ const E = this.ekran, kto = (q) => (q === 'O' ? this.ja : this.on);
    this.gada = new Gadanie({ uzyte: this.slyszane, skala: this.skala, piwo: this.zapis.piwo === 'wypite' && !this.wolna, zmiana: (n) => { this.czat.zdarz(n); E.nastroj(NASTROJ[n], n); if (n !== 'spokoj') this.g.sound.menuDzwiek?.(); }, pokaz: (l) => { this.odp = l; this.odpowiedzi(); }, slychac: (co) => this.czat.zdarz(co),
      mow: (q) => { const dur = Math.max(czasKwestii(q.tekst), this.glos(q)?.dur ?? 0), m = kto(q.kto); this.napis = q; E.mowa(q.kto, K.IMIE[q.kto], q.tekst); m.mowi = 1; m.nastroj = q.nastroj ?? null; return dur; }, cicho: (q, czeka) => { kto(q).mowi = 0; if (!czeka) { this.napis = null; E.mowa(null); } } }); this.gada.uzyte = this.slyszane; this.lykT = 14; this.lykO = 3; this.lykow = 0;
  }
  przestan() { this.cisza = false; if (!this.gada) return; this.skala = Math.sign(this.gada.skala); this.gada = null; this.odp = this.napis = null; this.ekran.odpowiedzi(null); this.ekran.nastroj(null); this.ekran.mowa(null); this.on.mowi = this.ja.mowi = 0; }
  odpowiedzi() { const n = this.odp && this.przyciski(); this.ekran.odpowiedzi(this.odp && this.odp.map((q, i) => [n[i], q.tekst]), czasKwestii(this.napis?.tekst ?? '') + 9); this.odpU = this.urzadzenie; }
  przyciski() { const k = this.g.controls.pad.kind; return this.urzadzenie === 'pad' ? [B.LB, B.RB, B.RT].map((i) => nameOf(k, i)) : ['1', '2', '3']; }
  // Co klatkę: rozmowa toczy się obok gry, a przy otwartym menu partii czeka.
  gadaj(dt) {
    const G = this.gada, E = this.ekran; if (!G) return; if (E.opcje.length || this.cisza) { if (!this.gadaStoi) { this.gadaStoi = true; E.odpowiedzi(null); this.on.mowi = this.ja.mowi = 0; } return; }
    if (this.gadaStoi) { this.gadaStoi = false; if (this.napis) E.mowa(this.napis.kto, K.IMIE[this.napis.kto], this.napis.tekst); if (this.odp) this.odpowiedzi(); } if (this.odp && this.odpU !== this.urzadzenie) { this.odpU = this.urzadzenie; E.odpKlawisze(this.przyciski()); }
    G.krok(dt, this.we.odp || E.odpKlik); E.odpKlik = 0;
    if (G.piwo && this.p?.kolej === 'w' && !this.on.mowi && !this.pija.size && (this.lykT -= dt) < 0) { this.lykT = 28 + Math.random() * 25; this.on.wzrok = this.ja.oczy(); this.pija.add(this.piwo.lyk(this.on, 1, { ile: 1.2 })); } // popija drugą puszkę, gdy czeka na ruch
  }

  // ---------- scenariusz ----------
  // Jonasz: przy pierwszym spotkaniu opowiada, kto zajął murek; potem pyta, jak poszło.
  *zKolega() {
    yield* this.czekaj(0.5); const Z = this.zapis; if (this.wolna) return yield* this.rozmowa(K.KOLEGA_PO); if (this.pomysl) { yield* this.rozmowa(K.PIWO); yield* this.mrok(1, 0.25); this.zapisz({ piwo: 'mam' }); this.puszki(); yield* this.mrok(0, 0.25); this.g.skate.ui.toast('Masz cztery piwa od Jonasza. Zanieś je Tentacionowi X.'); return; }
    if (Z.piwo) return yield* this.rozmowa(Z.piwo === 'mam' ? K.PIWO_CZEKA : K.PIWO_WIE); if (Z.stan !== 'nowa') return yield* this.rozmowa(K.KOLEGA_WIE); if (Z.kolega) return yield* this.rozmowa(K.KOLEGA_CZEKA); yield* this.rozmowa(K.KOLEGA); this.zapisz({ kolega: true });
  }
  *scenariusz() {
    const Z = this.zapis; yield* this.czekaj(0.55); if (this.wolna) return yield* this.naLawce();
    if (Z.stan === 'nowa') { yield* this.rozmowa(K.POCZATEK); this.czat.zdarz('glosowanie'); this.zapisz({ stan: 'wyzwanie' }); } else yield* this.rozmowa(K.ZNOWU);
    const trwa = !!Z.ruchy?.length, piwo = [`Daj mu dwa piwa (${ELO_PO_PIWIE} elo)`, 'piwo'], co = yield* this.zapytaj([Z.piwo === 'mam' && piwo, trwa && [`Dokończ partię (${Z.powaga ?? this.zwykle} elo)`, 'dokoncz'], [`${trwa ? 'Nowa partia' : 'Zagraj'} (${this.zwykle} elo)`, 'nowa'], ['Zagraj na poważnie', 'powaznie'], ['Nie teraz', null]]); if (!co) return yield* this.rozmowa(K.NIE_TERAZ);
    let p = co === 'dokoncz' ? new Partia(Z.ruchy, Z.cofniete) : new Partia(); if (co === 'dokoncz') yield* this.rozmowa(K.DOKONCZ); else yield* this.nowaPartia(co);
    for (;;) {
      const w = yield* this.partia(p); if (!w) { yield* this.wstaje(); return yield* this.rozmowa(K.WYCHODZI); }
      this.ekran.tryb('kino'); yield* this.czekaj(0.4); // rozmowa po partii dalej z oczu Oskara
      if (w.kto === 'w') { yield* this.rozmowa(w.jak === 'mat' ? K.WYGRANA.mat : K.WYGRANA.poddanie); yield* this.rozmowa(K.WYGRANA.dalej); return yield* this.oddajeMurek(); }
      yield* this.rozmowa(w.kto === 'b' ? K.PRZEGRANA[w.jak] ?? K.PRZEGRANA.mat : K.REMIS); if (this.pomysl) { this.puszki(); this.jonasz.kto.robi('wola'); yield* this.kwestia({ ...K.POMYSL, klip: 'wola' }); }
      const d = yield* this.zapytaj([Z.piwo === 'mam' && piwo, [`${Z.powaga ? 'Rewanż na luzie' : 'Rewanż'} (${this.zwykle} elo)`, 'rewanz'], ['Rewanż na poważnie', 'powaznie'], [this.pomysl ? 'Wstań i idź do Jonasza' : 'Nie teraz', null]]); if (!d) { yield* this.wstaje(); return this.pomysl ? undefined : yield* this.rozmowa(K.NIE_TERAZ); } yield* this.nowaPartia(d); p = new Partia();
    }
  }
  // Zanim zacznie się nowa partia: zwykła, z piwem albo na poważnie, czyli z pytaniem „jak bardzo?”.
  *nowaPartia(co) { this.zapisz({ powaga: null }); if (co === 'piwo') yield* this.pijemy(); else if (co === 'powaznie') this.zapisz({ powaga: yield* this.rozmowa(K.POWAZNIE) }); else if (co === 'nowa') yield* this.rozmowa(K.SIADAJ); }
  // Wybór z listy [napis, kod]; ostatni kod to wyjście (B).
  *zapytaj(l) { l = l.filter(Boolean); return l[yield* this.wybor(l.map((q) => q[0]))][1]; }
  // Dwa piwa dla niego, dwa dla Oskara: toast nad planszą, łyk, a półtora piwa później Tentacion X gra na poziomie ELO_PO_PIWIE.
  *pijemy() {
    yield* this.rozmowa(K.CZESTUJE); const p = new Partia(), S = this.g.sound; this.zapisz({ ruchy: null, cofniete: 0 }); this.nalane = true; yield* this.siada(); this.p = p; this.plansza.ustaw(p.figury(), p.zbite()); this.puszki(); this.ujecie('gra'); this.gra.on = this.gra.lift = 2; this.poPartii = true; this.ja.wzrok = this.on.oczy(); this.on.wzrok = this.ja.oczy(); yield* this.mrok(0, 0.5); this.czat.zdarz('toast'); yield* this.kwestia(K.TOAST[0]);
    const [x, z] = punkt(PLANSZA.u, PLANSZA.w), nad = (w) => { const [a, b] = punkt(PLANSZA.u + 0.02, PLANSZA.w + w); return [a, WYS + 0.6, b]; }, brzdek = () => { if (S.ctx) { const o = S.at(x, z, 12, 1, S.bus.deska, 2); if (o) for (const [f, t, v] of [[2650, 0.09, 0.5], [4100, 0.05, 0.3], [620, 0.05, 0.4]]) S.hit(f, t, v, 7, 'bandpass', { to: o.to, delay: o.delay }); } this.g.controls.pad.rumble(0.3, 0.3, 50); };
    const lyki = [this.piwo.lyk(this.on, 0, { toast: nad(-0.036), ile: 2.2 }), this.piwo.lyk(this.ja, 2, { toast: nad(0.036), ile: 2, stuk: brzdek })]; for (const l of lyki) this.pija.add(l); yield* this.czekaj(1.1); yield* this.kwestia(K.TOAST[1]); while (this.pija.size) yield;
    yield* this.mrok(1, 0.5); this.zapisz({ piwo: 'wypite' }); this.ekran.mowa('opis', '', 'Półtora piwa później'); yield* this.czekaj(1.7); this.ekran.mowa(null); this.puszki(); yield* this.mrok(0, 0.7); yield* this.rozmowa(K.PO_PIWIE); this.siedzi = true;
  }
  *naLawce() {
    yield* this.rozmowa(K.NA_LAWCE); const co = yield* this.zapytaj([[`Rewanż (${this.zwykle} elo)`, 'rewanz'], ['Rewanż na poważnie', 'powaznie'], ['Nie teraz', null]]); if (!co) return yield* this.rozmowa(K.NIE_TERAZ.slice(0, 1)); yield* this.nowaPartia(co); yield* this.rozmowa(K.REWANZ); this.zajmij(); const w = yield* this.partia(new Partia());
    if (w) { this.ekran.tryb('kino'); yield* this.rozmowa(K.PO_REWANZU[w.kto ?? 'r']); } yield* this.mrok(1); this.scenaGry = false; this.zwolnij(); this.usadz(); this.stoje(LAWKA.x + Math.cos(LAWKA.a) * 1.25, LAWKA.z + Math.sin(LAWKA.a) * 1.25); this.kadr = null; yield* this.mrok(0);
  }
  *siada() { yield* this.mrok(1); this.scenaGry = true; this.usadz(); const [x, z] = punkt(MY.u, MY.w); Object.assign(this.g.mover, { x, y: WYS, z }); this.ja.staw(x, WYS, z, KAT_W + Math.PI); this.ja.robi('siad', 0); this.ja.spokojneRece = true; this.obrot = [0, 0]; this.poPartii = false; this.gra = { widok: this.gra?.widok ?? 0, on: 0, p: null }; }
  *wstaje() { yield* this.mrok(1); this.scenaGry = false; this.ekran.tryb('kino'); const [x, z] = punkt(STOI.u, STOI.w); this.stoje(x, z); this.kadr = null; this.puszki(); yield* this.mrok(0); }
  // Oskar stoi już przy Jonaszu i patrzy na wolny murek, potem na Jonasza.
  *oddajeMurek() {
    yield* this.mrok(1, 0.6); this.wolna = true; this.nalane = this.scenaGry = false; this.kadr = null; this.zwolnij(); this.zapisz({ ...NOWA, kolega: true, stan: 'wygrana', wygrane: this.zapis.wygrane + 1 }); this.usadz(); this.puszki(); this.stoje(...punkt(6.5, 4.1)); this.ekran.tryb('kino'); this.on.wzrok = null; const [e, f] = punkt(3.7, -0.3); this.patrz = [e, 0.65, f]; this.ja.wzrok = this.patrz; this.ja.ang = Math.atan2(f - this.ja.z, e - this.ja.x); yield* this.czekaj(0.35);
    yield* this.mrok(0, 0.6); this.odblokuj('Iglica', 'Najlepszy murek jest wasz'); yield* this.czekaj(3); this.jonasz.kto.robi('wola'); yield* this.kwestia({ ...K.NASZ, klip: 'wola' });
    if (!this.zapis.nagroda && this.g.paczka()) { this.zapisz({ nagroda: true }); this.g.skate.ui.toast('Nagroda: paczka kart. Czeka w telefonie, w aplikacji „Twoja Talia”.'); yield* this.czekaj(1.4); }
  }

  // ---------- partia ----------
  *partia(p) {
    this.p = p; if (!p.ruchy.length || !this.zapis.oszust) this.zapisz({ oszust: { ile: 0, uzyte: [], pytania: [], odwet: false } }); const siedzi = this.siedzi; this.siedzi = false; if (!siedzi) yield* this.siada(); this.puszki(); const P = this.plansza, E = this.ekran; this.szczegoly(0); P.ustaw(p.figury(), p.zbite()); this.ujecie('gra'); this.poPartii = false; E.tryb('gra'); this.kursor ??= 'e2'; this.wybrane = null; this.ostatni = []; this.ileRuchow = this.okazjaBylo = 0; this.odswiez(); this.gra.on = 1; if (!siedzi) { this.gra.lift = 1.6; yield* this.mrok(0, 0.5); } this.czat.zdarz('start'); this.zacznijGadac(); // siada i najpierw widzi jego
    let w; while (!(w = p.wynik())) {
      if (p.kolej === 'w') { const co = yield* this.mojRuch(p); if (co === 'wyjdz') { this.przestan(); this.czat.zdarz('pa'); this.zapisz({ ruchy: this.wolna ? null : p.ruchy, cofniete: p.cofniete }); E.stan(null); E.zbite(null); E.klawisze(null); return null; } if (co === 'poddaj') p.poddaj('w'); }
      else { if (this.oszust.odwet && !p.szach()) { yield* this.odwet(p); } yield* this.jegoRuch(p); if (p.maDosc()) p.poddaj('b'); }
    }
    this.przestan(); this.czat.zdarz(w.kto === 'w' ? 'onPrzegral' : w.kto === 'b' ? 'onWygral' : 'remis'); this.czat.tlo('gosc'); while (this.pija.size) yield; this.odswiez(); E.stan(w.jak === 'mat' ? 'Szach-mat' : w.kto === 'w' ? 'Tentacion X się poddaje' : w.kto === 'b' ? 'Poddajesz partię' : `Remis: ${w.jak}`, w.kto === 'w' ? '' : 'szach'); E.klawisze(null); this.gra.on = 1; yield* this.czekaj(1.6); E.stan(null); E.zbite(null); P.pokaz({}); this.gra.widok = 0; this.gra.on = 2; this.poPartii = true; this.zapisz({ ruchy: null, cofniete: 0, przegrane: this.zapis.przegrane + (w.kto === 'b' ? 1 : 0), przegral: !this.wolna && (this.zapis.przegral || w.kto === 'b') }); return w;
  }
  odswiez() {
    const p = this.p, m = this.wybrane ? p.dokad(this.wybrane) : [], mysz = this.urzadzenie === 'mysz'; this.plansza.pokaz({ ostatni: this.ostatni, szach: p.szach(), wybrane: this.wybrane, mozna: m.filter((q) => !q.captured).map((q) => q.to), bicie: m.filter((q) => q.captured).map((q) => q.to), kursor: p.kolej === 'w' && !p.wynik() ? (mysz ? this.pod : this.kursor) : null }); this.ekran.zbite(p.zbite(), p.saldo());
  }
  napisy(p) {
    if (!p) return this.ekran.klawisze(null);
    const u = this.urzadzenie, k = this.g.controls.pad.kind, n = (i) => nameOf(k, i), zostalo = COFNIEC - p.cofniete, cof = p.daSieCofnac ? `cofnij ruch (${zostalo})` : null, wid = ['pochyl się nad planszę', 'usiądź prosto'][this.gra.widok];
    const l = u === 'pad' ? [['lewa gałka', 'wybór pola'], [n(B.A), this.wybrane ? 'połóż figurę' : 'weź figurę'], [n(B.B), this.wybrane ? 'odłóż' : 'odejdź od planszy'], cof && [n(B.X), cof], this.wolnoOszukac(p) && [n(B.LT), 'odwróć jego uwagę'], [n(B.Y), wid], ['prawa gałka', 'rozejrzyj się']] : [u === 'mysz' ? ['mysz', 'kliknij figurę, potem pole'] : ['strzałki', 'wybór pola'], u === 'mysz' ? null : ['Enter', this.wybrane ? 'połóż figurę' : 'weź figurę'], ['Esc', this.wybrane ? 'odłóż' : 'odejdź od planszy'], cof && ['Z', cof], this.wolnoOszukac(p) && ['Q', 'odwróć jego uwagę'], ['C', wid], u === 'mysz' && ['krawędź ekranu', 'rozejrzyj się']]; this.ekran.klawisze(l.filter(Boolean));
  }
  *mojRuch(p) {
    const P = this.plansza, E = this.ekran; this.gra.on = 1; let stoi = 0; this.on.siega = 0; this.odswiez(); this.okazja = this.maOkazje(p);
    for (;;) {
      const szach = p.szach(); E.stan(szach ? 'Szach! Broń króla' : 'Twój ruch', szach ? 'szach' : ''); this.napisy(p); this.ja.wzrok = P.punkt(this.kursor, 0); if (!this.pija.size) this.on.wzrok = this.on.mowi && K.doCzatu(this.napis?.tekst ?? '') ? this.naCo.telefon : this.on.mowi || this.odp || (stoi > 9 && stoi % 11 < 3) ? this.ja.oczy() : P.punkt(this.kursor, 0); const bylo = this.urzadzenie; stoi += yield; const w = this.we; let pole = null, zmiana = bylo !== this.urzadzenie;
      E.okazja(this.okazja && !this.wybrane ? { tytul: 'Możesz podmienić figury', opis: 'Odwróć jego uwagę i zamień dwie swoje, które stoją obok siebie', klawisz: this.urzadzenie === 'pad' ? nameOf(this.g.controls.pad.kind, B.LT) : 'Q', mala: this.okazjaBylo > 6 } : null); if (this.okazja && !this.wybrane) this.okazjaBylo += this.dt;
      if (stoi > (this.ponaglil ?? 22)) { this.ponaglil = stoi + 45; this.gada?.zdarz('dlugo'); }
      if (w.y) this.gra.widok = 1 - this.gra.widok; if (w.dx || w.dy || w.a || (this.urzadzenie === 'mysz' && this.pod)) this.gra.on = 0; // zaczyna wybierać: nachyla się i zostaje tak do końca ruchu
      const cel = this.celuj(); pole = cel.pole; zmiana ||= cel.zmiana;
      if (w.lt && this.wolnoOszukac(p)) { this.wybrane = null; E.okazja(null); yield* this.oszukaj(p); this.okazja = this.maOkazje(p); stoi = 0; zmiana = true; pole = null; }
      if (w.x && p.cofnij()) { this.wybrane = null; this.ostatni = []; P.ustaw(p.figury(), p.zbite()); this.okazja = this.maOkazje(p); this.zapisz({ ruchy: this.wolna ? null : p.ruchy, cofniete: p.cofniete }); if (this.gada) { this.gada.poprzednio = null; this.gada.zdarz('cofa'); } zmiana = true; }
      if (w.b) { if (this.wybrane) { this.wybrane = null; zmiana = true; } else { this.wybrane = null; this.odswiez(); E.klawisze(null); E.okazja(null); const k = yield* this.wybor(this.wolna ? ['Graj dalej', 'Zakończ'] : ['Graj dalej', 'Wstań i dokończ później', 'Poddaj partię'], 0); if (k === 1) return 'wyjdz'; if (k === 2) return 'poddaj'; zmiana = true; } }
      if (pole) {
        const f = pole === 'nic' ? null : p.figura(pole); zmiana = true;
        if (this.wybrane && p.dokad(this.wybrane).some((q) => q.to === pole)) { const r = p.ruch(this.wybrane, pole); this.wybrane = null; this.ponaglil = undefined; E.okazja(null); yield* this.kladzie(this.ja, r, 0.42); this.gra.on = 1; this.poRuchu(r); return 'ruch'; }
        this.wybrane = f?.color === 'w' && pole !== this.wybrane ? pole : null; if (this.wybrane) { this.stuknij(); if (!p.dokad(pole).length) { this.wybrane = null; E.stan('Ta figura nie ma ruchu', 'szach'); this.odswiez(); yield* this.czekaj(0.7); } }
      }
      if (zmiana) this.odswiez();
    }
  }
  // Wybór pola gałką, strzałkami albo myszą: { pole: wskazane i zatwierdzone, 'nic' to klik obok, zmiana }.
  celuj() {
    const w = this.we; let pole = null, zmiana = false; if (w.dx || w.dy) { const c = clamp(KOL.indexOf(this.kursor[0]) + w.dx, 0, 7), r = clamp(Number(this.kursor[1]) + w.dy, 1, 8); this.kursor = KOL[c] + r; zmiana = true; }
    if (this.urzadzenie === 'mysz') { const t = this.plansza.wskaz(this.mysz.x, this.mysz.y, this.g.camera); if (t !== this.pod) { this.pod = t; zmiana = true; } if (t) this.kursor = t; if (this.mysz.klik && !this.ekran.nadOdpowiedzia) pole = t ?? 'nic'; else if (this.mysz.puszczone && this.wybrane && t && t !== this.wybrane) pole = t; } if (w.a) pole = this.kursor; return { pole, zmiana };
  }
  // ---------- oszukiwanie po piwie (oszustwo.js) ----------
  get oszust() { return this.zapis.oszust; }
  wolnoOszukac(p) { const o = this.oszust; return !!this.gada?.piwo && !!o && o.ile < NAJWIECEJ && o.uzyte.length < SPOSOBY.length && p.ruchy.length > 1 && !this.pija.size; }
  maOkazje(p) { return this.wolnoOszukac(p) && p.wszystkieZamiany().length > 0; } // zapowiedź na ekranie pokazuje się tylko wtedy, gdy jest co zamienić
  *oszukaj(p) {
    const E = this.ekran, P = this.plansza, o = this.oszust, l = SPOSOBY.filter((s, i) => !o.uzyte.includes(i)); E.klawisze(null); if (!p.wszystkieZamiany().length) { E.stan('Nie ma czego zamienić', 'szach'); yield* this.czekaj(0.9); return; }
    const s = l[yield* this.wybor([...l.map((q) => q.nazwa), 'Jednak nie'])]; if (!s) return; this.cisza = true; this.zapisz({ oszust: { ...o, uzyte: [...o.uzyte, SPOSOBY.indexOf(s)] } }); this.gra.on = 1; yield* this.kwestia(s.mowi);
    E.mowa('T', K.IMIE.T, s.on.tekst); this.on.mowi = 1; this.on.wzrok = this.naCo[s.patrzy]; yield* this.czekaj(0.5); this.gra.on = 0.6; const zamiana = yield* this.podmien(p, s); E.mowa(null); this.on.mowi = 0; this.wybrane = null; this.on.wzrok = this.ja.oczy(); this.odswiez();
    if (!zamiana) { this.gra.on = 1; yield* this.kwestia(SZ.NIC); this.cisza = false; return; }
    this.zapisz({ ruchy: this.wolna ? null : p.ruchy, oszust: { ...this.oszust, ile: this.oszust.ile + 1 } }); this.ostatni = []; this.ekranik(); if (this.gada) this.gada.poprzednio = null; this.czat.zdarz('oszustwo'); E.stan('Czat to widział!', 'szach'); this.gra.on = 2; yield* this.czekaj(2.2); yield* this.zagadaj2(); this.cisza = false;
  }
  // Dopóki on nie patrzy, gracz wskazuje dwie sąsiednie figury. Oddaje true, gdy zdążył. Czas zwalnia do WOLNO (życzenie Tadeusza z 30.12.2026), więc 9 s jego nieuwagi to pół minuty na wybór; pasek na karcie pokazuje, ile zostało.
  *podmien(p, s) {
    const E = this.ekran, P = this.plansza, S = this.g.sound, k = this.g.controls.pad.kind, l = p.wszystkieZamiany().flat(), wolne = [...new Set(l)]; this.wybrane = null; let pary = [], zmiana = true, u = null; if (!wolne.includes(this.kursor)) this.kursor = wolne[0];
    E.stan(null); E.wolno(true); this.gra.on = 0; const cicho = !this.sciszone; if (cicho) { this.sciszone = true; S.mixer.scena(true); } if (S.ctx) S.hit(70, 0.9, 0.7, 2, 'lowpass', { to: S.bus.deska }); this.g.controls.pad.rumble(0.6, 0.2, 220);
    const koniec = () => { this.tempo = 1; E.okazja(null); E.wolno(false); if (cicho) this.glosniej(); };
    for (let t = s.czas; t > 0; ) {
      E.okazja({ tytul: 'Nie patrzy! Podmień figury', opis: this.wybrane ? `${NAZWA[p.figura(this.wybrane).type]}: wskaż figurę obok, z którą ma się zamienić` : 'Wskaż jedną z podświetlonych figur', czas: t / s.czas }); if (t < s.czas - czasKwestii(s.on.tekst)) { this.on.mowi = 0; E.mowa(null); } this.on.wzrok = this.naCo[s.patrzy]; this.ja.wzrok = P.punkt(this.kursor, 0);
      if (u !== this.urzadzenie) { u = this.urzadzenie; zmiana = true; }
      if (zmiana) { E.klawisze([[u === 'pad' ? nameOf(k, B.A) : u === 'mysz' ? 'klik' : 'Enter', this.wybrane ? 'zamień' : 'wybierz figurę']]); P.pokaz({ ostatni: this.wybrane ? [] : wolne, wybrane: this.wybrane, bicie: pary, kursor: u === 'mysz' ? this.pod : this.kursor }); }
      const dt = yield; this.tempo += (WOLNO - this.tempo) * (1 - Math.exp(-dt * 6)); t -= dt * this.tempo; const c = this.celuj(); zmiana = c.zmiana; if (!c.pole) continue; zmiana = true;
      if (this.wybrane && pary.includes(c.pole)) { const z = p.zamien(this.wybrane, c.pole); koniec(); E.klawisze(null); E.stan(`Zamieniasz: ${NAZWA[z.typy[0]]} i ${NAZWA[z.typy[1]]}`); yield* this.zamieniaReka(this.ja, z); return true; }
      this.wybrane = null; pary = c.pole === 'nic' ? [] : p.zamiany(c.pole); if (pary.length) { this.wybrane = c.pole; this.stuknij(); }
    } koniec(); return false;
  }
  *zamieniaReka(kto, z) { const P = this.plansza, m0 = P.pola.get(z.z); P.pokaz({}); kto.wraca = false; kto.cel = P.nadFigura(m0); kto.trzyma = true; while (kto.siega < 1) kto.siega = Math.min(1, kto.siega + (yield) * 6); const m = P.zamien(z.z, z.na, 0.45); while (P.trwa) { kto.cel = P.nadFigura(m); yield; } kto.trzyma = false; kto.wraca = true; this.g.controls.pad.rumble(0.3, 0.3, 60); }
  // Czat doniósł: on dopytuje, a gracz ma go zagadać, zanim minie czas.
  *zagadaj2() {
    const E = this.ekran, W = new Wymowka({ bylo: this.oszust.pytania }), jedna = (l) => l[Math.floor(Math.random() * l.length)]; this.zapisz({ oszust: { ...this.oszust, pytania: [...this.oszust.pytania, ...W.pytania.map((q) => q.id)] } });
    for (const q of W.pytania) { E.stan('Zagadaj go, żeby zapomniał', 'szach'); yield* this.kwestia(q); this.czat.zdarz('naciska'); const o = yield* this.szybko(q, W.odpowiedzi(q)); W.dolicz(o); if (o) { yield* this.kwestia(o); yield* this.kwestia(o.dalej); } }
    const ok = W.zapomnial; this.czat.zdarz(ok ? 'zapomnial' : 'zlapal'); E.stan(ok ? 'Zapomniał!' : 'Zapamiętał to sobie', ok ? '' : 'szach'); if (!ok) this.zapisz({ oszust: { ...this.oszust, odwet: true } }); yield* this.kwestia(jedna(ok ? SZ.ZAPOMNIAL : SZ.PAMIETA));
  }
  // Odpowiedź na czas, tymi samymi przyciskami co w rozmowie obok gry; null, gdy czas minął.
  *szybko(q, l) {
    const E = this.ekran, pokaz = () => { const n = this.przyciski(); E.odpowiedzi(l.map((o, i) => [n[i], o.tekst]), NAMYSL); }; let u = this.urzadzenie, o = null; E.mowa('T', K.IMIE.T, q.tekst); pokaz(); for (let t = 0; t < NAMYSL && !o; ) { t += yield; this.on.wzrok = this.ja.oczy(); if (u !== this.urzadzenie) { u = this.urzadzenie; E.odpKlawisze(this.przyciski()); } o = l[(this.we.odp || E.odpKlik) - 1] ?? null; E.odpKlik = 0; } E.odpowiedzi(null); E.mowa(null); return o;
  }
  // Odwet: teraz to on odwraca uwagę Oskara i zamienia dwie jego figury (decyzja Tadeusza z 29.12.2026), a potem robi swój ruch.
  *odwet(p) {
    const z = p.jegoZamiana(); if (!z) return; const E = this.ekran, jedna = (l) => l[Math.floor(Math.random() * l.length)]; this.cisza = true; this.zapisz({ oszust: { ...this.oszust, odwet: false } }); E.stan(null); this.gra.on = 2; yield* this.kwestia(jedna(SZ.ODWRACA)); this.gra.odwrocony = true; yield* this.czekaj(0.9);
    const q = p.zamien(z.a, z.b); yield* this.zamieniaReka(this.on, q); this.czat.zdarz('odwet'); this.ekranik(); this.zapisz({ ruchy: this.wolna ? null : p.ruchy }); if (this.gada) this.gada.poprzednio = null; yield* this.czekaj(0.4); this.gra.odwrocony = false; this.gra.on = 0;
    this.ostatni = [z.a, z.b]; this.odswiez(); E.stan(`Zamienił Ci figury: ${NAZWA[q.typy[0]]} i ${NAZWA[q.typy[1]]}`, 'szach'); yield* this.czekaj(1.4); for (const l of SZ.ZAMIENIL) yield* this.kwestia(l); this.cisza = false;
  }
  stuknij() { const S = this.g.sound; if (S.ctx) { S.hit(1500, 0.02, 0.16, 4, 'bandpass', { to: S.bus.deska }); this.g.controls.pad.rumble(0, 0.25, 25); } }
  // Ręka bierze figurę, przenosi ją i odkłada; `czas` to sam przelot, `szyb` tempo ręki.
  *kladzie(kto, r, czas, szyb = 5.2) {
    const P = this.plansza, m0 = P.pola.get(r.z); kto.cel = P.nadFigura(m0); kto.trzyma = true; kto.wraca = false; this.napisy(null); this.odswiez(); P.pokaz({ ostatni: [r.z] }); while (kto.siega < 1) { kto.cel = P.nadFigura(m0); kto.siega = Math.min(1, kto.siega + (yield) * szyb); }
    yield* this.czekaj(kto === this.ja ? 0.03 : 0.12); const m = P.zagraj(r, czas); while (P.ruchy.some((q) => q.m === m)) { kto.cel = P.nadFigura(m); kto.wzrok = P.punkt(r.na, 0); yield; } this.g.controls.pad.rumble(kto === this.ja ? 0.25 : 0.1, 0.2, 40); kto.trzyma = false;
    this.ostatni = [r.z, r.na]; this.odswiez(); const z = kto.cel; let t = 0; while (kto.siega > 0) { kto.cel = [z[0], z[1] + 0.05 * Math.min(1, t * 4), z[2]]; const d = yield; t += d; kto.siega = Math.max(0, kto.siega - d * szyb * 0.8); if (kto === this.ja && kto.siega < 0.5 && !P.trwa) { kto.wraca = true; break; } } while (P.trwa) yield; kto.cel = kto.siega > 0 ? kto.cel : null;
  }
  poRuchu(r) {
    this.ekranik(); const o = this.gada?.sytuacja.ocena ?? 0; this.czat.tlo(this.gada?.piwo && this.ileRuchow % 3 === 0 ? 'piwo' : o > 180 ? 'wygrywa' : o < -180 ? 'przegrywa' : 'zwykle'); this.ileRuchow++; this.zapisz({ ruchy: this.wolna ? null : this.p.ruchy, cofniete: this.p.cofniete }); if (this.p.wynik()) return; const G = this.gada, figura = r.bite && r.bite.typ !== 'p'; if (!G) return;
    if (r.kolor === 'w') { if (r.bite?.typ === 'q') G.zdarz('tracihetmana'); else if (r.szach) G.zdarz('szachOskara'); else if (figura) G.zdarz('traci'); } else { G.poRuchu({ figur: this.p.figury().length }); if (r.szach) G.zdarz('szach'); else if (figura) G.zdarz('bije'); }
  }
  // Myśli w osobnym wątku; gdy przeglądarka go nie da, liczy w tej klatce.
  pytaj({ fen, przedtem: przed }) {
    const elo = this.elo, sam = () => mysli(fen, elo, Math.random, przed), o = { wynik: null, sam }; if (this.watek === undefined) { try { this.watek = new Worker(new URL('./bot-watek.js', import.meta.url), { type: 'module' }); this.watek.onerror = () => { this.watek = null; if (this.czeka && !this.czeka.wynik) this.czeka.wynik = this.czeka.sam(); }; } catch { this.watek = null; } }
    this.czeka = o; if (!this.watek) { o.wynik = sam(); return o; } const nr = (this.nrPytania = (this.nrPytania ?? 0) + 1); this.watek.onmessage = ({ data }) => { if (data.nr === nr) o.wynik = data; }; this.watek.postMessage({ nr, fen, elo, przed }); return o;
  }
  *jegoRuch(p) {
    const E = this.ekran, P = this.plansza, o = this.pytaj(p), n = this.gada?.nastroj, wiele = p.c.moves().length, czas = n === 'szybko' ? 0.12 + Math.random() * 0.2 : (this.ileRuchow < 6 ? 0.7 : 1.1) + Math.random() * (wiele > 24 ? 1.5 : 0.7) + (n === 'zly' ? 1.4 : 0); E.stan(n === 'szybko' ? 'Tentacion X gra od ręki' : 'Tentacion X myśli…', 'on'); E.klawisze(null); this.gra.on = 1; let gdzie = 'e4', nast = 0; if (this.gada?.piwo && this.lykow < 4 && (this.lykO -= 1) <= 0 && !this.p.szach()) { this.lykO = 6; this.lykow++; this.pija.add(this.piwo.lyk(this.ja, 3, { ile: 1.3 })); } // co kilka ruchów Oskar też pije; dzieje się to w turze przeciwnika, więc nie przeszkadza w wyborze ruchu
    for (let t = 0; t < czas || !o.wynik || this.pija.size; ) { if (t > nast) { nast = t + 0.35 + Math.random() * 0.5; gdzie = KOL[Math.floor(Math.random() * 6) + 1] + (3 + Math.floor(Math.random() * 4)); } if (!this.pija.size) this.on.wzrok = n === 'szybko' ? this.ja.oczy() : P.punkt(gdzie, 0); this.ja.wzrok = t < 0.5 ? P.punkt(gdzie, 0) : this.on.oczy(); t += yield; if (t > 9 && !o.wynik) o.wynik = o.sam(); if (this.we.y) this.gra.widok = 1 - this.gra.widok; }
    this.gada?.ocen(o.wynik); const q = o.wynik.ruch, r = p.ruch(q.from, q.to, q.promotion ?? 'q'); yield* this.kladzie(this.on, r, n === 'szybko' ? 0.4 : 0.62, n === 'szybko' ? 4.6 : 2.6); E.stan(`Tentacion X: ${NAZWA[r.typ]} na ${r.na}${r.bite ? `, bije ${DOPELNIACZ[r.bite.typ]}` : ''}`, r.szach ? 'szach' : ''); this.poRuchu(r); if (!p.wynik()) yield* this.czekaj(n === 'szybko' ? 0.15 : 0.35);
  }
}
