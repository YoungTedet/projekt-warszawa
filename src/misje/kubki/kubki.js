// Misja poboczna „Trzy kubki”: na Patelni Waldek ogrywa ludzi, a Sylwek udaje obcego i mu pomaga. Oskar śledzi kubek, łapie oszusta za rękę i po trzech wpadkach zawstydza go przed ludźmi.
// Rozmowy i kamera: ../scena.js, zasady i oszustwa: zasady.js, kubki i dłonie: stolik.js, teksty: kwestie.js, miejsca: miejsce.js. Opis: docs/misje.md.
import * as THREE from 'three';
import { B, nameOf } from '../../player/gamepad.js';
import { portfel, zl } from '../../gracz/portfel.js';
import { gracz } from '../../people/miasto.js';
import { STALI } from '../../people/obsada.js';
import { compile } from '../../world/shaders.js';
import { Postac } from '../postac.js';
import { Scena, clamp, czasKwestii } from '../scena.js';
import { NEAR } from '../../ui/dymki.js';
import { STOLIK, DNO, BLAT, OSKAR, DESKA, LUDZIE, BRYLY, zeStolika, startKubkow } from './miejsce.js';
import { Rozdanie, OSZUSTWA, POZIOMY, STAWKI, WPADEK, ZAPAS, ODSTEP, oszukuje, rekordowy } from './zasady.js';
import { Stolik, tasuje } from './stolik.js';
import * as K from './kwestie.js';

const { hypot, min, max, exp } = Math, WCZYTAJ = 60, WIDAC = 85, SLYCHAC = 26, WOLA_CO = 11, REKORD = 5, los = (l) => l[Math.floor(Math.random() * l.length)];
const NOWA = { stan: 'nowa', wpadki: 0, kolejka: 0, stracil: 0, uczciwaPrzed: false, nastawienie: null, los: null }; // stracil: ile Waldek przegrał uczciwie; nastawienie: skutek ostatniej odpowiedzi; los: 'zostaje' (gra uczciwie na rekord) albo 'uciekl'
const WIDZOWIE = ['basia', 'widz1', 'widz2', 'widz3'];

export class Kubki extends Scena {
  // g jak w Scena, do tego karta(id): dokłada kartę do talii.
  constructor(g, { odNowa = false } = {}) {
    super(g, 'kubki', K.IMIE, { ...NOWA, rekord: 0 }); this.zaczepni = { W: K.IMIE.W }; this.poziom = DNO; if (odNowa) this.zapisz(NOWA); this.root = new THREE.Group(); this.root.name = 'misja z kubkami'; this.root.visible = false; this.root.userData.place = 'both'; g.scene.add(this.root); this.wolaT = 2; this.mowiDo = 0; this.cisza = 0; this.odwrot = 0; this.czasTlumu = 0; this.nieMa = this.uciekl;
    this.bryly = BRYLY.map(({ id, h, r }) => { const b = { id, y0: DNO, y1: DNO + h, rings: [r], zywy: true, off: true }; g.collision.add(b); return b; }); if (!this.nieMa) { for (const o of LUDZIE) g.walkers?.post(...o.p, 0.5); g.walkers?.post(STOLIK.x, STOLIK.z, 0.7); g.walkers?.post(...zeStolika(...OSKAR), 0.7); } this.znak();
  }
  get wygrana() { return this.zapis.stan === 'wygrana'; }
  get uciekl() { return this.wygrana && this.zapis.los === 'uciekl'; }
  get wToku() { return false; } // nic się nie śpieszy: na minimapie zostaje sam znak zapytania
  cel() { return null; }
  znak() { const m = this.g.minimap(), on = !this.wygrana; if (!m || this.znakOn === on) return; this.znakOn = on; m.znaki = m.znaki.filter((q) => q.id !== 'kubki'); if (on) m.znaki.push({ id: 'kubki', x: STOLIK.x, z: STOLIK.z, typ: '?' }); }
  menu() {
    const Z = this.zapis; return { label: 'Misja: trzy kubki', sub: this.uciekl ? 'Waldek uciekł z Patelni. Wybierz, żeby zagrać tę misję od nowa.' : this.wygrana ? `Waldek gra uczciwie i za darmo. Twój rekord: ${Z.rekord}.` : 'Cwaniak ogrywa ludzi na Patelni. Złap go trzy razy za rękę.', value: this.wygrana ? 'zaliczona' : Z.wpadki ? `wpadki: ${Z.wpadki} z ${WPADEK}` : Z.stan === 'nowa' ? 'nowa' : 'w toku',
      act: () => { const g = this.g; g.skate.menu.close(); if (this.scena) return; if (this.uciekl) this.odNowa(); if (g.skate.active) g.toggleBoard(); g.goTo(...startKubkow()); } };
  }
  odNowa() { this.zapisz(NOWA); this.nieMa = false; if (this.gotowy) { this.ustaw(); for (const id of ['waldek', 'sylwek']) this.l[id].grupa.visible = true; } this.znak(); }

  // ---------- wczytanie i życie na placu ----------
  async wczytaj() {
    const { renderer, camera, scene } = this.g, F = []; for (const o of LUDZIE) F.push(await gracz(STALI[o.id], renderer)); // po kolei, żeby sześć osób naraz nie zatrzymało klatki
    this.S = new Stolik(); this.root.add(this.S.root); this.l = {};
    LUDZIE.forEach((o, i) => { const kto = new Postac(F[i]), grupa = new THREE.Group(); F[i].mesh.name = `kubki: ${o.id}`; grupa.add(F[i].mesh); this.root.add(grupa); this.l[o.id] = { o, kto, grupa }; }); this.osoby = { W: this.l.waldek.kto, S: this.l.sylwek.kto, B: this.l.basia.kto }; this.poza = (t) => tasuje(t, this.osoby.W, this.S); this.R = new Rozdanie(); this.ustaw(); this.zyje(0.05);
    const l = []; this.root.traverse((o) => { if (o.isMesh) l.push(o); }); await compile(renderer, l, camera, scene, this.g.target()); this.gotowy = true;
  }
  ustaw() { for (const { o, kto } of Object.values(this.l)) { kto.staw(o.p[0], DNO, o.p[1], o.ang); kto.robi(o.id === 'waldek' ? this.poza : { sylwek: 'idle', basia: 'crossed', widz1: 'listen', widz2: 'idle', widz3: 'phone' }[o.id], 0); } }
  spokojnie(id) { return { sylwek: 'idle', basia: 'crossed', widz1: 'listen', widz2: 'idle', widz3: 'listen' }[id]; }
  // Rusza wszystkimi ludźmi i stolikiem.
  zyje(dt) { this.S.krok(dt, this.R); for (const { kto, grupa } of Object.values(this.l)) { if (!grupa.visible) continue; kto.krok(dt); kto.naScene(grupa); } if (this.czasTlumu > 0 && (this.czasTlumu -= dt) <= 0) for (const id of WIDZOWIE) this.l[id].kto.robi(this.spokojnie(id)); }
  tlum(klip, s = 2.5, bez = null) { this.czasTlumu = s; for (const id of WIDZOWIE) if (id !== bez) { const k = this.l[id].kto; k.robi(Array.isArray(klip) ? los(klip) : klip); k.nastroj = klip === 'shame' ? null : 'smiech'; } }
  krok(dt, me, deska) {
    this.znak(); this.podpowiedz = null; const d = hypot(me.x - STOLIK.x, me.z - STOLIK.z); if (this.nieMa) { if (d > 45 && this.root.visible) this.root.visible = false; if (!this.root.visible) { for (const b of this.bryly) b.off = true; return; } }
    if (d < WCZYTAJ && !this.praca) this.praca = this.wczytaj().then(() => { for (const b of this.bryly) b.off = this.nieMa; }).catch((e) => { console.warn('Trzy kubki:', e.message); this.proby = (this.proby ?? 0) + 1; if (this.proby < 4) setTimeout(() => { this.praca = null; }, 3000 * this.proby); });
    if (!this.gotowy) return; if (!this.nieMa) { this.root.visible = d < WIDAC; for (const b of this.bryly) b.off = false; } if (!this.root.visible || d > 45) return;
    if (!this.nieMa) this.naNiby(dt); const oczy = [me.x, me.y + 1.6, me.z], stol = this.S.swiat([0, BLAT + 0.05, 0]); this.mowiDo -= dt; this.zerka = (this.zerka ?? 3) - dt; if (this.zerka < -2.2) this.zerka = 3 + Math.random() * 5;
    for (const [id, { kto }] of Object.entries(this.l)) { kto.wzrok = d < 8 && this.zerka < 0 && (id === 'waldek' || id === 'basia') ? oczy : stol; kto.mowi = id === 'waldek' && this.mowiDo > 0 ? 1 : 0; } if (this.mowiDo > 0) this.osoby.W.wzrok = oczy; this.zyje(dt); if (this.nieMa) return;
    const blisko = Math.abs(me.y - DNO) < 0.7; if (blisko && d < SLYCHAC && d > 2.6 && !this.wygrana && (this.wolaT -= dt) < 0) { this.wolaT = WOLA_CO + Math.random() * 5; this.wola(los(K.WOLA)); } if (blisko && d < 2.5 && !(deska && me.v > 1.5)) this.podpowiedz = K.IMIE.W;
  }
  // Poza rozmową kubki krążą same, a co rozdanie kulka się pokazuje.
  naNiby(dt) { const R = this.R; if (R.koniec) { this.cisza += dt; this.S.odkryta = this.cisza > 0.8; this.S.podnies[R.kulka] = this.cisza > 0.8 && this.cisza < 2.8 ? 1 : 0; if (this.cisza > 3.8) { this.cisza = 0; this.R = this.czyste(new Rozdanie({ poziom: { ile: 7, czas: 0.6 } })); } } else for (const z of R.krok(dt)) this.dzwiek(z.co); }
  // Nowe rozdanie zaczyna się od kubków leżących w pustych miejscach; siatki są takie same, więc zmiana numerów jest niewidoczna.
  czyste(R) { this.S.podnies.fill(0); this.S.wyzej.fill(0); this.S.odkryta = false; this.S.gdzie = null; this.S.krokR = null; return R; }
  wola(q) { const dur = czasKwestii(q.tekst) + 0.5, N = this.g.captions(), m = this.g.mover; this.mowiDo = dur; if (N && hypot(m.x - STOLIK.x, m.z - STOLIK.z) < NEAR) N.bubbles.say({ key: 'kubki', group: 'kubki', kto: K.IMIE.W, tekst: q.tekst, mood: 'krzyk', dur, src: () => { const [x, y, z] = this.osoby.W.oczy(); return { x, y, z, top: y + 0.24 }; } }); this.glos(q); }

  // ---------- dźwięk i wskazówki ----------
  dzwiek(co) {
    const S = this.g.sound; if (!S.ctx) return; const o = S.at(STOLIK.x, STOLIK.z, 16, DNO + BLAT, S.bus.deska, 2); if (!o) return; const p = { to: o.to, delay: o.delay }, r = 0.92 + Math.random() * 0.16;
    if (co === 'zamiana' || co === 'przerzut') { S.hit(1900 * r, 0.16, 0.16, 0.7, 'bandpass', p); S.hit(3100 * r, 0.05, 0.12, 6, 'bandpass', { ...p, delay: (o.delay ?? 0) + 0.1 }); } if (co === 'przerzut') S.hit(4200, 0.03, 0.22, 8, 'bandpass', { ...p, delay: (o.delay ?? 0) + 0.55 }); // cichy stuk kulki: podpowiedź dla uważnych
    if (co === 'stawia') { S.hit(2400 * r, 0.05, 0.4, 5, 'bandpass', p); S.hit(260 * r, 0.06, 0.4, 1.5, 'bandpass', p); } if (co === 'kulka') for (let i = 0; i < 5; i++) S.hit(900 * r, 0.03, 0.35 * 0.7 ** i, 4, 'bandpass', { ...p, delay: (o.delay ?? 0) + 0.32 * (1 - 0.7 ** i) });
  }
  drga(m, ms) { this.g.controls.pad.rumble(m, m * 0.6, ms); }
  przycisk(i, klawisz) { return this.urzadzenie === 'pad' ? nameOf(this.g.controls.pad.kind, i) : klawisz; }
  licznik(t = null) { this.ekran.nastroj(t ?? (this.wygrana ? `Seria: ${this.seria ?? 0}, rekord: ${this.zapis.rekord}` : `Wpadki Waldka: ${this.zapis.wpadki} z ${WPADEK}`), t ? 'zly' : ''); }
  // Kwestia w tle, bez zatrzymywania gry.
  wtrac(q) { const m = this.osoby[q.kto]; if (this.wtracil) this.wtracil.m.mowi = 0; this.wtracil = { m, t: czasKwestii(q.tekst) }; m.mowi = 1; this.ekran.mowa(q.kto, K.IMIE[q.kto], q.tekst); this.glos(q); }
  cicho() { if (!this.wtracil) return; this.wtracil.m.mowi = 0; this.wtracil = null; this.ekran.mowa(null); }

  // ---------- wejście, kamera ----------
  zagadaj() { if (this.scena || !this.gotowy || !this.podpowiedz) return false; this.podpowiedz = null; const [x, z] = zeStolika(...DESKA); return this.zacznij(this.scenariusz(), { z: this.osoby.W, stoi: zeStolika(...OSKAR), deska: { x, z, dir: STOLIK.a + 1.2 } }); }
  poRozmowie() { return [STOLIK.x, STOLIK.z]; }
  poScenie() { this.cicho(); this.odwrot = 0; this.cisza = 0; for (const { kto } of Object.values(this.l)) { kto.mowi = 0; kto.nastroj = null; } if (!this.nieMa) { this.osoby.W.robi(this.poza); this.R = this.czyste(new Rozdanie({ poziom: { ile: 7, czas: 0.6 } })); } }
  skutek(s) { this.zapisz({ nastawienie: s }); }
  ruch(dt) { if (this.wtracil && (this.wtracil.t -= dt) < 0) this.cicho(); if (this.kadr === 'gra') { const stol = this.S.swiat([0, BLAT + 0.05, 0]); for (const { kto } of Object.values(this.l)) kto.wzrok = stol; this.ja.wzrok = stol; } this.zyje(dt); this.root.visible = true; }
  // Nad stolikiem: oczy Oskara patrzą na kubki i dłonie Waldka. `odwrot` 0–1: głowa sama odwraca się do Sylwka, gdy ten krzyczy.
  zOczuOskara(dt) {
    if (this.kadr !== 'gra') { this.nad = null; return super.zOczuOskara(dt); } const o = this.ja.oczy(), [x, z] = zeStolika(0.7, 0), V = (this.nad ??= { p: [...this.g.camera.position.toArray()], k: 0 }); V.k = min(1, V.k + dt * 2.2); const k = V.k * V.k * (3 - 2 * V.k), oczy = [x, max(o[1], DNO + 1.56), z]; V.p = V.p.map((v, n) => v + (oczy[n] - v) * (1 - exp(-dt * 7)));
    const stol = this.S.swiat([-0.09, BLAT + 0.09, 0]), s = this.osoby.S.oczy(), e = this.odwrot, w = e * e * (3 - 2 * e), c = stol.map((v, n) => v + (s[n] - v) * w); this.rozgladaj(dt, false); return { p: V.p, c, fov: 52 - 11 * k * (1 - w), obrot: this.obrot, bliska: 0.2 };
  }

  // ---------- scenariusz ----------
  *scenariusz() {
    const Z = this.zapis; this.R = this.czyste(new Rozdanie()); yield* this.czekaj(0.55); if (this.wygrana) return yield* this.uczciwie();
    if (Z.stan === 'nowa') { yield* this.rozmowa(K.POCZATEK); yield* this.rozmowa([K.WEJSCIE]); this.zapisz({ stan: 'gra' }); } else yield* this.rozmowa(los(K.WRACA));
    for (;;) { const s = yield* this.stawka(); if (s === null) return yield* this.kwestia(los(K.PA)); const co = yield* this.kolejka(s); if (co && Z.wpadki >= WPADEK) return yield* this.final(); }
  }
  // Ile Oskar stawia; null = odchodzi. Bez pieniędzy można grać za Basię.
  *stawka() {
    this.kadr = null; this.ekran.tryb('kino'); this.ekran.nastroj(null); this.z = this.osoby.W; const l = [...STAWKI.filter((s) => portfel.stac(s)).map((s) => [`Stawiam ${zl(s)}`, s]), ['Gram za Basię (0 zł)', 0], ['Odchodzę', null]]; yield* this.kwestia(los(K.STAWIAJ)); const s = l[yield* this.wybor(l.map((q) => q[0]), l.length - 1, this.ostatnia)][1]; if (s === 0) yield* this.kwestia(K.ZA_BASIE); return s;
  }
  // Pokazuje kulkę, przykrywa ją i zaczyna patrzeć na stolik.
  *pokazuje(R) {
    this.osoby.W.robi(this.poza); this.R = this.czyste(R); this.ujecie('gra'); this.ekran.tryb('gra'); this.odwrot = 0; const S = this.S; S.zaznacz(null); this.licznik(); this.ekran.stan('Patrz, gdzie jest kulka'); yield* this.czekaj(0.35); S.odkryta = true; S.podnies[R.kulka] = 1; this.wtrac(los(K.PATRZ)); yield* this.czekaj(1.7); S.podnies[R.kulka] = 0; yield* this.czekaj(0.4); this.dzwiek('stawia'); S.odkryta = false; yield* this.czekaj(0.25);
  }
  // Tasowanie; zwraca 'koniec', 'mam' (złapany) albo 'falsz'.
  *tasowanie(R, lapie) {
    const Z = this.zapis, E = this.ekran, tempo = lapie && Z.nastawienie === 'czujny' ? 1.1 : 1; let gada = 1.6 + Math.random() * 2, wola = 0; E.stan('Śledź kubek z kulką', 'on');
    while (!R.koniec) {
      const dt = yield, trzyma = this.we.trzymaA; for (const z of R.krok(dt * tempo)) {
        this.dzwiek(z.co); if (z.co === 'uwaga') { wola = 2.3; this.wtrac(los(K.UWAGA)); this.osoby.S.robi('shout'); this.tlum('gape', 2.6); this.drga(0.4, 120); } if ((z.co === 'dlon' || z.co === 'przerzut') && Z.nastawienie === 'cynk') { this.drga(0.8, 220); this.licznik('Basia Cię szturcha!'); this.szturch = 1.2; }
      }
      if (this.szturch > 0 && (this.szturch -= dt) <= 0) this.licznik(); if (wola > 0 && (wola -= dt) <= 0) { this.osoby.S.robi('idle'); E.stan('Śledź kubek z kulką', 'on'); }
      const ciagnie = wola > 0 && !trzyma; this.odwrot = clamp(this.odwrot + (ciagnie ? dt / 0.55 : -dt / 0.3)); if (wola > 0) E.stan(trzyma ? 'Nie dajesz się' : `Przytrzymaj ${this.przycisk(B.A, 'spację')}, żeby się nie obejrzeć!`, trzyma ? 'on' : 'szach');
      if (!this.wtracil && (gada -= dt) < 0 && R.oszustwo !== 'uwaga') { gada = 4 + Math.random() * 3; this.wtrac(los(K.GADA)); } if (lapie) E.klawisze([[this.przycisk(B.X, 'Z'), 'Mam cię! (gdy oszukuje)'], wola > 0 && [this.przycisk(B.A, 'Spacja'), 'przytrzymaj: nie odwracaj wzroku']].filter(Boolean));
      if (lapie && this.we.x) { E.klawisze(null); this.odwrot = 0; this.osoby.S.robi('idle'); this.cicho(); this.szturch = 0; return R.lap() ? 'mam' : 'falsz'; }
    }
    this.osoby.S.robi('idle'); this.odwrot = 0; this.szturch = 0; return 'koniec';
  }
  // Wybór kubka: lewo i prawo z zatwierdzeniem, cyfra albo klik w kubek. Przez chwilę po tasowaniu można jeszcze złapać za rękę.
  *wskazuje(R, lapie) {
    const E = this.ekran; let m = 1, czeka = 0; this.wtrac(los(K.GDZIE)); E.stan('Gdzie jest kulka?'); for (;;) {
      this.S.zaznacz(m); const u = this.urzadzenie, moze = lapie && czeka < 1.2; /* tak samo w uczciwej kolejce, żeby podpowiedź niczego nie zdradzała */ E.klawisze([u === 'mysz' ? ['mysz', 'kliknij kubek'] : [u === 'pad' ? 'gałka' : 'strzałki', 'wybierz kubek'], u !== 'mysz' && [this.przycisk(B.A, 'Enter'), 'ten!'], moze && [this.przycisk(B.X, 'Z'), 'Mam cię!']].filter(Boolean)); const dt = yield, w = this.we; R.t += dt; czeka += dt; // okno na złapanie biegnie dalej
      if (w.dx) { m = clamp(m + w.dx, 0, 2); this.dzwiek('zamiana'); } let ok = w.a; if (u === 'mysz' || this.mysz.klik) { const q = this.S.wskaz(this.mysz.x, this.mysz.y, this.g.camera, R); if (q >= 0) { m = q; ok ||= this.mysz.klik; } } if (w.nr >= 1 && w.nr <= 3) { m = w.nr - 1; ok = true; }
      if (moze && w.x) { this.S.zaznacz(null); E.klawisze(null); return R.lap() ? 'mam' : 'falsz'; } if (ok) { E.klawisze(null); E.stan(null); this.cicho(); return m; }
    }
  }
  // Podnosi wskazany kubek, a gdy jest pusty, „znajduje” kulkę pod innym.
  *odkrywa(R, m) {
    const S = this.S, i = R.kubekW(m), dobrze = R.trafiony(m); S.zaznacz(null); S.odkryta = true; S.podnies[i] = 1; this.dzwiek('stawia'); yield* this.czekaj(0.75); if (dobrze) return true;
    const j = R.kulka ?? [0, 1, 2].filter((q) => q !== i)[Math.floor(Math.random() * 2)]; if (R.kulka === null) S.gdzie = { f: 0, r: (1 - R.miejsca[j]) * ODSTEP }; S.podnies[j] = 1; yield* this.czekaj(0.7); return false;
  }
  *kolejka(stawka) {
    const Z = this.zapis, kant = oszukuje(Z) ? OSZUSTWA[min(Z.wpadki, 2)] : null, n = Z.nastawienie; if (stawka) portfel.wydaj(stawka, 'Trzy kubki: stawka'); const R = new Rozdanie({ poziom: POZIOMY[Z.kolejka ? min(3, Z.wpadki + (Z.kolejka > 3 ? 1 : 0)) : 0], oszustwo: kant, zapas: ZAPAS + (n === 'naiwny' ? 0.4 : n === 'czujny' ? -0.15 : 0) });
    yield* this.pokazuje(R); this.zapisz({ kolejka: Z.kolejka + 1, uczciwaPrzed: !kant }); let w = yield* this.tasowanie(R, true); if (w === 'koniec') { w = yield* this.wskazuje(R, true); }
    if (w === 'mam') return yield* this.wpadka(R, stawka); if (w === 'falsz') return yield* this.falsz(R, stawka);
    const dobrze = yield* this.odkrywa(R, w); if (dobrze) { if (stawka) { portfel.dodaj(stawka * 2, 'Trzy kubki: wygrana'); this.zapisz({ stracil: Z.stracil + stawka }); } this.drga(0.4, 120); this.tlum('clap'); }
    yield* this.czekaj(0.5); this.kino(); yield* this.kwestia(los(dobrze ? K.WYGRANA : K.PRZEGRANA)); if (!dobrze && kant) yield* this.kwestia(K.PODPOWIEDZ[kant]); return null;
  }
  kino() { this.kadr = null; this.cicho(); this.ekran.klawisze(null); this.ekran.stan(null); this.ekran.nastroj(null); this.ekran.tryb('kino'); this.z = this.osoby.W; }
  *falsz(R, stawka) {
    const S = this.S; this.ekran.stan(null); if (R.kulka !== null) { S.odkryta = true; S.podnies[R.kulka] = 1; } this.dzwiek('stawia'); yield* this.czekaj(0.6); this.kino(); yield* this.rozmowa(los(K.FALSZ)); this.tlum('shame', 2);
    if (this.zapis.nastawienie === 'czujny' && stawka) { yield* this.kwestia(K.FALSZ_TLUM); portfel.dodaj(stawka, 'Trzy kubki: zwrot stawki'); } return null; // kto wcześniej ostrzegł ludzi, temu tłum odzyskuje stawkę
  }
  // Złapany: kulka wypada z dłoni i toczy się po suknie, wszystkie kubki są puste.
  *wpadka(R, stawka) {
    const Z = this.zapis, S = this.S, co = R.oszustwo, od = R.poloz().kulka; this.cicho(); this.drga(1, 260); this.ekran.stan('Mam cię!', 'szach'); S.podnies.fill(1); S.gdzie = { f: od.f, r: od.r }; this.dzwiek('kulka'); const cel = [0.12, od.r > 0 ? 0.27 : -0.27]; for (let t = 0; t < 0.9; ) { t += yield; const k = 1 - (1 - clamp(t / 0.9)) ** 2; S.gdzie.f = od.f + (cel[0] - od.f) * k; S.gdzie.r = od.r + (cel[1] - od.r) * k; }
    this.zapisz({ wpadki: Z.wpadki + 1 }); if (stawka) portfel.dodaj(stawka * 2, 'Trzy kubki: oszust płaci'); this.licznik(); this.tlum(['shout', 'laugh', 'gape'], 4); yield* this.czekaj(0.9); this.kino(); yield* this.rozmowa(K.WPADKA[co]); const dalej = K.PO_WPADCE[Z.wpadki - 1]; if (dalej && Z.wpadki < WPADEK) yield* this.rozmowa([dalej]); return true;
  }
  *final() {
    const Z = this.zapis, W = this.osoby.W, A = this.l; this.tlum(['shout', 'shame'], 6); yield* this.rozmowa(K.FINAL); W.robi('shame'); const w = yield* this.rozmowa([K.WYROK]); if (w === 'zostaje') this.tlum(['clap', 'laugh'], 6);
    if (w === 'uciekl') { yield* this.mrok(1); this.nieMa = true; A.waldek.grupa.visible = A.sylwek.grupa.visible = false; this.S.podnies.fill(0); for (const b of this.bryly) if (/waldek|sylwek/.test(b.id)) b.off = true; this.z = this.osoby.B; this.widokZOczu = null; yield* this.czekaj(0.3); yield* this.mrok(0); }
    this.zapisz({ stan: 'wygrana', los: w }); this.znak(); yield* this.rozmowa(K.NAGRODA[w]); const kasa = w === 'uciekl' ? 150 : 100, nowa = portfel.raz('misja-kubki', kasa, 'Misja: trzy kubki'), karta = this.g.karta('cwaniak'); this.g.sound.menuDzwiek?.();
    this.g.skate.ui.toast([nowa ? `Nagroda: ${zl(kasa)}` : 'Waldek przyłapany', karta && 'karta „Cwaniak z Pragi”', w === 'zostaje' && 'Waldek gra teraz uczciwie, wróć po rekord'].filter(Boolean).join(', ') + '.'); yield* this.czekaj(1.2);
  }
  // Po misji: uczciwa gra na rekord, bez pieniędzy, coraz szybciej, do pierwszego pudła.
  *uczciwie() {
    const Z = this.zapis; yield* this.rozmowa(los(K.UCZCIWY)); for (;;) {
      if ((yield* this.wybor(['Gram na rekord', 'Nie teraz'], 1, this.ostatnia)) === 1) return yield* this.kwestia(K.PA[0]); let n = 0; for (;;) {
        const R = new Rozdanie({ poziom: rekordowy(n) }); this.seria = n; yield* this.pokazuje(R); yield* this.tasowanie(R, false); const dobrze = yield* this.odkrywa(R, yield* this.wskazuje(R, false)); if (!dobrze) break; n++; this.tlum('clap', 1.5); this.drga(0.3, 90); this.wtrac(los(K.REKORD.trafia)); yield* this.czekaj(1.3);
      }
      yield* this.czekaj(0.5); this.kino(); yield* this.rozmowa(K.REKORD.pudlo); if (n > Z.rekord) { this.zapisz({ rekord: n }); yield* this.rozmowa(K.REKORD.nowy); this.g.skate.ui.toast(`Trzy kubki: nowy rekord ${n}.`); } if (n >= REKORD && portfel.raz('kubki-rekord', 50, `Trzy kubki: seria ${REKORD}`)) this.g.skate.ui.toast(`${REKORD} trafień z rzędu: ${zl(50)}.`);
    }
  }
}
