// Misja poboczna „Randka w ciemno”: Gracjan zaczepia Oskara na placu Centralnym, siada z Paulą na ławce, a Oskar z ławki naprzeciwko podpowiada mu przez słuchawkę. Która podpowiedź zadziała, widać tylko po minie Pauli.
// Gracjan co jakiś czas sięga po telefon, żeby zapytać Geminiego, aż Paula to zauważa i trzeba się wytłumaczyć. Zasady: gra.js, teksty: kwestie.js, pozy i miny: pozy.js i mina.js, miejsca: miejsce.js, wspólna podstawa: ../scena.js. Opis: docs/misje.md.
import * as THREE from 'three';
import { B, nameOf } from '../../player/gamepad.js';
import { portfel } from '../../gracz/portfel.js';
import { kontakty } from '../../gracz/kontakty.js';
import { gracz } from '../../people/miasto.js';
import { STALI } from '../../people/obsada.js';
import { compile } from '../../world/shaders.js';
import { Postac } from '../postac.js';
import { Scena, clamp, czasKwestii } from '../scena.js';
import { BRYLA_G, CZEKA, GRACJAN, ON, ONA, OSKAR, PARA, PRZYCHODZI, SKRET, STAJE, naLawce, startRandki } from './miejsce.js';
import { CZAS, Gra, NA_TELEFON } from './gra.js';
import { dajMine } from './mina.js';
import * as Z from './pozy.js';
import * as K from './kwestie.js';

const { PI, hypot, exp, max, min } = Math, WCZYTAJ = 70, WIDAC = 110, SLYCHAC = 32, WOLA_CO = 9, los = (l) => l[Math.floor(Math.random() * l.length)], UCHO = [0.004, 1.592, -0.083]; // m: lewe ucho w pozycji wyjściowej, od strony Oskara

export class Randka extends Scena {
  constructor(g, { odNowa = false } = {}) {
    super(g, 'randka', K.IMIE, { stan: 'nowa', konce: [] }); if (odNowa) this.zapisz({ stan: 'nowa' }); this.wolaT = 2; this.mowiDo = 0; this.nieMa = this.zapis.stan === 'zrobione'; this.miny = {}; this.cele = {}; this.telefonK = 0; this.start = {};
    this.root = new THREE.Group(); this.root.name = 'randka'; this.root.visible = false; g.scene.add(this.root); this.bryla = { id: 'Gracjan', y0: 0, y1: 1.8, rings: [BRYLA_G], zywy: true, off: true }; g.collision.add(this.bryla); if (!this.nieMa) g.walkers?.post(GRACJAN.x, GRACJAN.z, 0.6); this.znak();
  }
  // Znak zapytania na minimapie, dopóki misja czeka. Każda misja poboczna dokłada i zdejmuje tylko swój.
  znak() { const m = this.g.minimap(), on = !this.scena && !this.nieMa; if (!m) return; const jest = m.znaki.includes(this.mojZnak); this.mojZnak ??= { id: 'randka', x: GRACJAN.x, z: GRACJAN.z, typ: '?' }; if (on && !jest) m.znaki.push(this.mojZnak); else if (!on && jest) m.znaki = m.znaki.filter((q) => q !== this.mojZnak); }
  menu() {
    const s = this.zapis.stan, n = this.zapis.konce.length, ile = Object.keys(K.KONCE).length; return { label: 'Misja: randka w ciemno', sub: n ? `Odkryte zakończenia: ${n} z ${ile}. Wybierz, żeby zagrać jeszcze raz.` : 'Na placu Centralnym Gracjan szuka kogoś, kto podpowie mu na randce.', value: { nowa: 'nowa', znowu: 'można powtórzyć', zrobione: 'zaliczona' }[s],
      act: () => { const g = this.g; g.skate.menu.close(); if (this.scena) return; if (this.nieMa) { this.nieMa = false; this.zapisz({ stan: 'znowu' }); this.stanie(); } if (g.skate.active) g.toggleBoard(); g.goTo(...startRandki()); } };
  }

  // ---------- wczytanie i życie na ulicy ----------
  wczytaj() {
    return (this.praca ??= (async () => {
      const g = this.g, [a, b] = await Promise.all([gracz(STALI.gracjan, g.renderer), gracz(STALI.paula, g.renderer)]); this.G = this.osoba(a, 'G', 'Gracjan'); this.P = this.osoba(b, 'P', 'Paula'); this.osoby = { G: this.G, P: this.P }; this.rekwizyty();
      const l = []; this.root.traverse((o) => { if (o.isMesh) l.push(o); }); await compile(g.renderer, l, g.camera, g.scene, g.target()); this.stanie(); this.gotowa = true;
    })().catch((e) => { console.warn('Randka:', e.message); this.proby = (this.proby ?? 0) + 1; if (this.proby < 4) setTimeout(() => { this.praca = null; }, 3000 * this.proby); }));
  }
  osoba(f, k, nazwa) { this.miny[k] = dajMine(f); const p = new Postac(f); p.grupa = new THREE.Group(); f.mesh.name = nazwa; p.grupa.add(f.mesh); this.root.add(p.grupa); return p; }
  rekwizyty() {
    const T = (this.telefon = new THREE.Group()), m = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o }); T.name = 'telefon Gracjana'; T.add(new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.156, 0.009), m('#17181c'))); const e = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.146), new THREE.MeshBasicMaterial({ color: '#8fb4ff' })); e.position.z = 0.0052; T.add(e); T.visible = false; this.root.add(T);
    this.sluchawka = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 10, 8), m('#ffffff')); this.sluchawka.name = 'słuchawka Gracjana'; this.sluchawka.scale.set(1, 1.5, 0.8); this.root.add(this.sluchawka);
  }
  // Gracjan stoi sam i czeka na Oskara.
  stanie() { if (!this.G) return; this.naRandce = false; this.G.staw(GRACJAN.x, 0, GRACJAN.z, PI * 0.75); this.G.robi('idle', 0); this.P.grupa.visible = false; this.G.grupa.visible = !this.nieMa; this.bryla.off = this.nieMa; this.telefonK = 0; this.sluchawka.visible = !this.nieMa; }
  krok(dt, me, deska) {
    this.znak(); this.podpowiedz = null; const dx = me.x - GRACJAN.x, dz = me.z - GRACJAN.z, d = hypot(dx, dz); if (d < WCZYTAJ && !this.nieMa) this.wczytaj(); if (!this.gotowa) return; this.root.visible = d < WIDAC && !this.nieMa; if (!this.root.visible) return;
    const A = this.G; this.mowiDo -= dt; A.mowi = this.mowiDo > 0 ? 1 : 0; if (d < 26) { const r = Math.atan2(Math.sin(Math.atan2(dz, dx) - A.ang), Math.cos(Math.atan2(dz, dx) - A.ang)); if (Math.abs(r) > 0.6) this.obraca = true; if (this.obraca) { A.ang += Math.sign(r) * min(Math.abs(r), dt * 2.4); if (Math.abs(r) < 0.04) this.obraca = false; } } A.wzrok = d < 26 ? [me.x, me.y + 1.6, me.z] : null;
    A.robi(this.mowiDo > 0 && d > 5 ? 'wola' : 'idle'); if (d < 45) this.ruszaj(dt);
    if (d < SLYCHAC && d > 3 && (this.wolaT -= dt) < 0) { this.wolaT = WOLA_CO; this.wola(los(K.WOLA)); } if (d < 2.8 && !(deska && me.v > 1.5) && Math.abs(me.y) < 0.6) this.podpowiedz = K.IMIE.G;
  }
  wola(q) { const dur = czasKwestii(q.tekst) + 0.5; this.mowiDo = dur; this.g.captions()?.bubbles.say({ key: 'gracjan', group: 'gracjan', kto: K.IMIE.G, tekst: q.tekst, mood: 'krzyk', dur, src: () => { const [x, y, z] = this.G.oczy(); return { x, y, z, top: y + 0.24 }; } }); this.glos(q); }

  // ---------- wejście i wyjście ----------
  zagadaj() {
    if (!this.podpowiedz || this.scena || !this.gotowa) return false; const m = this.g.mover, A = this.G, d = hypot(m.x - A.x, m.z - A.z) || 1, ux = (m.x - A.x) / d, uz = (m.z - A.z) / d, x = A.x + ux * 1.35, z = A.z + uz * 1.35; A.ang = Math.atan2(uz, ux); this.podpowiedz = null; this.start = {};
    const ok = this.zacznij(this.scenariusz(), { z: A, stoi: [x, z], deska: { x: x - uz * 0.7, z: z + ux * 0.7, dir: A.ang } }); this.znak(); return ok;
  }
  poScenie() { this.ekran.el.classList.remove('randka'); this.stanie(); this.znak(); }
  skutek(s) { this.start[s] = (this.start[s] ?? 0) + 1; }

  // ---------- klatka ----------
  ruch(dt) { if (this.naRandce) this.spojrzenia(dt); this.ruszaj(dt); }
  // Postacie, mimika i rzeczy Gracjana w tej klatce.
  ruszaj(dt) {
    const k = 1 - exp(-dt * 6); for (const [n, p] of Object.entries(this.osoby)) { if (!p.grupa.visible) continue; const v = this.miny[n], c = this.cele[n] ?? [0.1, 0, 0, 0]; for (let i = 0; i < 4; i++) v[i] += ((p.mowi && i === 0 ? c[i] * 0.4 : c[i]) - v[i]) * k; p.krok(dt); p.naScene(p.grupa); }
    const G = this.G, T = this.telefon, chce = G.co === Z.GRACJAN.telefon ? 1 : 0; this.telefonK = clamp(this.telefonK + (chce ? dt / 0.4 : -dt / 0.12)); T.visible = this.telefonK > 0.9; if (T.visible) { T.position.set(...G.swiat(Z.TELEFON)); T.lookAt(...G.oczy()); }
    if (this.sluchawka.visible) { const D = G.f.data, o = 3 * 12, q = [0, 4, 8].map((r) => D[o + r] * UCHO[0] + D[o + r + 1] * UCHO[1] + D[o + r + 2] * UCHO[2] + D[o + r + 3]); this.sluchawka.position.set(...G.swiat(q)); }
  }
  // Kto na co patrzy na ławce: Paula według miny, Gracjan na nią, a w panice na Oskara albo w ziemię.
  spojrzenia(dt) {
    const G = this.G, P = this.P, w = Z.MINA[this.mina].wzrok, t = (this.zegar = (this.zegar ?? 0) + dt), k = this.gra.trema / 100, dol = naLawce(PARA, ONA.u + 0.1, 0.9), bok = naLawce(PARA, 9, 7); G.trema = k; this.cele.P = this.sekundy > 0 ? Z.MINA[this.blysk].twarz : Z.MINA[this.mina].twarz; this.sekundy -= dt; this.cele.G = this.ulga > 0 ? [0.8, 0.4, 0.2, 0] : Z.TREMA(k); this.ulga -= dt;
    P.wzrok = P.patrzyNa ?? (w === 'dol' ? (t % 7 < 1.1 ? G.oczy() : [dol[0], 0.3, dol[1]]) : w === 'bok' ? (t % 9 < 0.9 ? G.oczy() : [bok[0], 1.5, bok[1]]) : this.polprofil(P, G)); P.nastroj = Z.MINA[this.mina].usmiech ? 'smiech' : null;
    G.wzrok = G.co === Z.GRACJAN.telefon ? G.swiat(Z.TELEFON) : G.patrzyNa ?? (k > 0.55 && t % 5 < 1.3 ? this.ja.oczy() : this.polprofil(G, P, 0.75)); this.ja.wzrok = P.oczy();
  }
  // Kto patrzy na drugą osobę na ławce, tego z naprzeciwka widać tylko z profilu, a z profilu nie widać miny. Dlatego głowa staje w pół drogi między nią a Oskarem, jak w filmie.
  polprofil(kto, naKogo, k = 0.52) { const a = kto.oczy(), kier = (b) => { const d = hypot(b[0] - a[0], b[2] - a[2]) || 1; return [(b[0] - a[0]) / d, (b[2] - a[2]) / d]; }, n = naKogo.oczy(), [gx, gz] = kier(n), [ox, oz] = kier(this.ja.oczy()); return [a[0] + gx * k + ox * (1 - k), n[1], a[2] + gz * k + oz * (1 - k)]; }
  ustawMine(m) { this.mina = m; this.P.robi(Z.MINA[m].cialo, 0.6); }

  // ---------- widok z ławki naprzeciwko ----------
  zOczuOskara(dt) {
    if (!this.naRandce) return super.zOczuOskara(dt); const o = this.ja.oczy(), p = this.P.oczy(), g = this.G.oczy(), L = OSKAR, pr = [-Math.sin(L.a), Math.cos(L.a)], lupa = this.lupa ? 1 : 0, bok = lupa ? 0.16 : 0.5, sr = lupa ? p : [(p[0] + g[0]) / 2, p[1] - 0.27, (p[2] + g[2]) / 2]; // para stoi trochę na lewo, bo po prawej są podpowiedzi
    const V = (this.widokR ??= { od: [...o], c: [sr[0] + pr[0] * bok, sr[1], sr[2] + pr[1] * bok], fov: 30 }), cel = [sr[0] + pr[0] * bok, sr[1] - (lupa ? 0.04 : 0), sr[2] + pr[1] * bok], fov = (lupa ? 5.2 : this.sekundy > 0 ? 13.5 : 15.5) * (this.g.camera.aspect < 1.5 ? 1.25 : 1), k = 1 - exp(-dt * 4.5); for (let n = 0; n < 3; n++) V.c[n] += (cel[n] - V.c[n]) * k; V.fov += (fov - V.fov) * k; this.rozgladaj(dt); return { p: V.od, c: V.c, fov: V.fov, obrot: this.obrot };
  }

  // ---------- klocki randki ----------
  // Kwestia na ławce: oni mówią do siebie, a Oskar szepcze do słuchawki. `stoi`: nie da się jej pominąć.
  *mow(q, { stoi = false, przerwij = null } = {}) {
    const E = this.ekran, p = this.osoby[q.kto] ?? null, czas = max(czasKwestii(q.tekst) * (q.kto === 'O' ? 0.8 : 1), this.glos(q)?.dur ?? 0); E.mowa(q.kto, q.kto === 'O' ? 'Oskar, szeptem' : K.IMIE[q.kto], q.tekst); if (p) { p.mowi = 1; if (q.nastroj === 'smiech') this.blyska('rozbawiona', 2.5); } let w = null;
    for (let t = 0; t < czas; ) { if (!stoi) E.dalej(this.dalejNapis()); t += yield; if (przerwij && (w = przerwij(t))) break; if (!stoi && t > 0.25 && (this.we.a || this.mysz.klik)) break; if (p && t > czas - 0.35) p.mowi = 0; } if (p) p.mowi = 0; E.dalej(null); E.mowa(null); if (!w) yield* this.czekaj(0.12); return w;
  }
  blyska(m, s) { this.blysk = m; this.sekundy = s; } // mina na chwilę, bez zmiany pozy
  przycisk(i, klawisz) { return this.urzadzenie === 'pad' ? nameOf(this.g.controls.pad.kind, i) : klawisz; }
  stuk(f, t, g, q = 2) { const S = this.g.sound; if (S.ctx) S.hit(f * (0.95 + Math.random() * 0.1), t, g, q, 'bandpass', { to: S.bus.deska }); }
  wskazniki() {
    const G = this.gra; this.ekran.nastroj(G.panika ? 'Gracjan panikuje i wszystko przekręca' : G.trema > 45 ? 'Gracjan się denerwuje' : null, G.panika ? 'zly' : ''); const n = G.oddechy;
    this.ekran.klawisze([[this.przycisk(B.Y, 'C'), this.lupa ? 'patrz na oboje' : 'przyjrzyj się jej minie'], n > 0 && [this.przycisk(B.X, 'Z'), `uspokój Gracjana (${n})`], [this.przycisk(B.B, 'Esc'), 'przerwij']].filter(Boolean));
  }
  napisyOdp(l) { const n = this.urzadzenie === 'pad' ? [B.LB, B.RB, B.RT].map((i) => nameOf(this.g.controls.pad.kind, i)) : ['1', '2', '3']; return l ? this.ekran.odpowiedzi(l.map((o, i) => [n[i], o.szept.tekst]), CZAS) : this.ekran.odpKlawisze(n); }
  // Czeka na podpowiedź. Zwraca opcję, null (cisza) albo 'przerwij'.
  *podpowiedzi(opcje) {
    const E = this.ekran, G = this.gra; let zostalo = CZAS, u = this.urzadzenie; E.odpKlik = 0; this.napisyOdp(opcje);
    for (;;) {
      this.wskazniki(); const dt = yield, w = this.we; zostalo -= dt; if (u !== this.urzadzenie) { u = this.urzadzenie; this.napisyOdp(null); } if (w.y) this.lupa = !this.lupa;
      const nr = E.odpKlik || w.odp; if (nr && opcje[nr - 1]) { E.odpowiedzi(null); this.stuk(1500, 0.02, 0.16, 4); return opcje[nr - 1]; } if (zostalo <= 0) { E.odpowiedzi(null); return null; }
      if (w.b) { E.odpowiedzi(null); E.klawisze(null); if ((yield* this.wybor(['Podpowiadam dalej', 'Wstaję i idę'], 0)) === 1) return 'przerwij'; zostalo = CZAS; this.napisyOdp(opcje); }
      if (w.x && G.oddech()) { E.odpowiedzi(null); this.ulga = 1.6; yield* this.mow(los(K.ODDYCHAJ)); zostalo = CZAS; this.napisyOdp(opcje); }
    }
  }
  // Gracjan wyciąga telefon. X w porę i chowa, inaczej czyta na głos to, co mu odpisał Gemini. true: przeczytał.
  *siega() {
    const E = this.ekran, G = this.gra, n = this.siegal = (this.siegal ?? -1) + 1; this.G.robi(Z.GRACJAN.telefon, 0.35); E.klawisze(null); this.stuk(700, 0.05, 0.25); const napis = () => E.stan(`${this.przycisk(B.X, 'Z')}: „${K.SCHOWAJ[n % 3].tekst}”`, 'szach'); let t = 0, zlapal = false; E.mowa('G', K.IMIE.G, K.SIEGA[n % 3].tekst); this.G.mowi = 1; this.glos(K.SIEGA[n % 3]);
    while (t < NA_TELEFON) { napis(); t += yield; if (t > 1.6) this.G.mowi = 0; if (this.we.x) { zlapal = true; break; } if (this.we.y) this.lupa = !this.lupa; } this.G.mowi = 0; E.stan(null); E.mowa(null);
    if (zlapal) { yield* this.mow(K.SCHOWAJ[n % 3]); this.G.robi(Z.GRACJAN.siedzi, 0.4); G.schowal(); yield* this.mow(K.SCHOWAL[n % 3]); return false; }
    const [a, b] = K.CZYTA[G.gemini % K.CZYTA.length]; G.czyta(); this.stuk(1900, 0.05, 0.2, 5); yield* this.czekaj(0.5); yield* this.mow(a); this.G.robi(Z.GRACJAN.siedzi, 0.5); this.blyska('zla', 2); yield* this.mow(b); return true;
  }
  // Podpowiedź wykonana: szept, zdanie Gracjana (czasem przekręcone) i odpowiedź Pauli z nową miną.
  *wykonaj(t, o, mina) {
    yield* this.mow(o.szept); const w = this.gra.powiedz(t, o, mina); if (o.sam) this.G.patrzyNa = this.ja.oczy(); yield* this.mow(w.krzywo ? o.krzywo : o.mowi); this.G.patrzyNa = null; if (o.sam) this.sluchawka.visible = false;
    if (w.dobrze) { this.ustawMine('rozbawiona'); this.ulga = 3; } else this.ustawMine(w.zmiana < -7 ? 'zla' : 'znudzona'); this.blyska(this.mina, 2.4); yield* this.czekaj(0.35); yield* this.mow(w.krzywo ? los(K.CO) : (w.dobrze ? o.tak : o.nie) ?? o.nie ?? o.tak); return w;
  }

  // ---------- scenariusz ----------
  *scenariusz() {
    yield* this.czekaj(0.5); const w = yield* this.rozmowa(this.zapis.stan === 'nowa' ? K.POCZATEK : K.ZNOWU); if (!w) return; yield* this.mrok(1, 0.5); const koniec = yield* this.randka(); this.ekran.odpowiedzi(null); this.ekran.klawisze(null); this.ekran.nastroj(null); this.ekran.stan(null); this.ekran.mowa(null); yield* this.mrok(1, 0.6); yield* this.poRandce(koniec);
  }
  siadaja() {
    const [gx, gz] = naLawce(PARA, ON.u, ON.v), [px, pz] = naLawce(PARA, ONA.u, ONA.v), [ox, oz] = naLawce(OSKAR, 0, -0.04), m = this.g.mover, s = this.start; this.gra = new Gra({ spokoj: 9 * (s.spokoj ?? 0) - 9 * (s.niepewny ?? 0), telefon: !!s.telefon }); this.G.staw(gx, 0, gz, PARA.a + SKRET); this.P.staw(px, 0, pz, PARA.a - SKRET * 0.4); this.P.grupa.visible = true; this.G.robi(Z.GRACJAN.siedzi, 0); this.mina = 'spokojna'; this.P.robi(Z.MINA.spokojna.cialo, 0);
    Object.assign(m, { x: ox, y: 0, z: oz, vx: 0, vz: 0, vy: 0 }); this.ja.staw(ox, 0, oz, OSKAR.a); this.ja.robi(Z.OSKAR, 0); this.ja.spokojneRece = true; this.naRandce = true; this.lupa = false; this.widokR = null; this.sekundy = this.ulga = 0; this.siegal = -1; this.sluchawka.visible = true; this.obrot = [0, 0]; this.ekran.tryb('gra'); this.ekran.el.classList.add('randka'); this.ruszaj(0.05); this.ja.krok(0.05);
  }
  // Zwraca klucz zakończenia z KONCE albo null, gdy gracz przerwał.
  *randka() {
    this.siadaja(); const R = this.gra; yield; this.widokR = null; yield* this.mrok(0, 0.7); yield* this.mow(K.PRZYSZLA); for (const q of K.CZESC) yield* this.mow(q); if (!this.zapis.konce.length) this.g.skate.ui.toast('Patrz na minę Pauli. Od niej zależy, która podpowiedź zadziała.');
    for (const [i, t] of R.tematy.entries()) {
      this.ustawMine(t.mina); yield* this.czekaj(0.4); this.wskazniki(); yield* this.mow(t.P); const o = yield* this.podpowiedzi(t.opcje); if (o === 'przerwij') return null; this.lupa = false;
      if (!o) { R.milczy(); if (!(yield* this.siega())) yield* this.mow(los(K.DUKA)); this.ustawMine('znudzona'); } else if (!(R.siegnie.has(i) && (yield* this.siega()))) yield* this.wykonaj(t, o, t.mina); this.wskazniki(); if (R.przerwana) return yield* this.konczy('ucieczka'); yield* this.czekaj(0.5);
    }
    // Wpadka: Gemini odzywa się na głos i Paula już wie.
    this.G.robi(Z.GRACJAN.telefon, 0.35); this.ekran.klawisze(null); yield* this.czekaj(0.7); this.stuk(1900, 0.05, 0.25, 5); this.blyska('ciekawa', 4); yield* this.mow(K.WPADKA[0]); this.ustawMine(R.wpadka()); yield* this.czekaj(0.6); yield* this.mow(K.WPADKA[1]); this.G.robi(Z.GRACJAN.siedzi, 0.4); this.G.patrzyNa = this.ja.oczy(); yield* this.mow(K.RATUJ); this.G.patrzyNa = null;
    for (const k of R.kroki()) {
      if (k.P) { this.ustawMine(R.minaW); yield* this.czekaj(0.4); yield* this.mow(k.P); } const o = yield* this.podpowiedzi(k.opcje); if (o === 'przerwij') return null; this.lupa = false; if (!o) { R.milczy(); yield* this.mow(los(K.DUKA)); R.poWpadce(false); } else R.poWpadce((yield* this.wykonaj(k, o, R.minaW)).dobrze); if (R.przerwana) return yield* this.konczy('ucieczka');
    }
    if (R.sam) yield* this.samNaSam(); return yield* this.konczy(R.koniec());
  }
  // Oskar nic już nie słyszy: widać tylko, jak Gracjan mówi, a Paula reaguje.
  *samNaSam() { const E = this.ekran, dobrze = !!K.KONCE[this.gra.koniec()].wygrana; E.klawisze(null); E.nastroj(null); E.stan(K.CICHO); for (const [kto, mina, s] of [['G', 'speszona', 2.2], ['P', 'ciekawa', 1.5], ['G', dobrze ? 'ciekawa' : 'znudzona', 2], ['P', dobrze ? 'rozbawiona' : 'speszona', 1.6]]) { this.ustawMine(mina); this.osoby[kto].mowi = 1; yield* this.czekaj(s); this.osoby[kto].mowi = 0; yield* this.czekaj(0.25); } E.stan(null); }
  *konczy(k) { const Q = K.KONCE[k]; this.lupa = false; this.ekran.klawisze(null); this.ekran.nastroj(null); this.ustawMine(Q.wygrana ? 'rozbawiona' : k === 'kolega' ? 'ciekawa' : k === 'ucieczka' ? 'speszona' : 'zla'); if (k === 'gemini') this.P.patrzyNa = this.G.swiat(Z.TELEFON); for (const q of Q.l) yield* this.mow(q); this.P.patrzyNa = null; if (!Q.wygrana && k !== 'kolega') this.G.robi(Z.GRACJAN.zalamany, 0.6); yield* this.czekaj(1.1); return k; }
  // Gracjan podchodzi do ławki Oskara i mówi, jak wyszło.
  *poRandce(k) {
    const Q = K.KONCE[k]; this.naRandce = false; this.widokZOczu = null; this.ekran.el.classList.remove('randka'); this.ekran.tryb('kino'); this.z = this.G; this.cele.G = !Q ? null : Q.wygrana ? [0.8, 0.5, 0.2, 0] : [-0.5, 0.2, 0.9, 0]; this.P.grupa.visible = !!Q?.wygrana; this.ja.spokojneRece = false;
    if (this.P.grupa.visible) { this.P.staw(...[CZEKA].map(([x, z]) => [x, 0, z, OSKAR.a + PI])[0]); this.P.robi('idle', 0); this.P.wzrok = this.G.oczy(); this.cele.P = Z.MINA.rozbawiona.twarz; }
    const [x, z] = PRZYCHODZI; this.G.staw(x, 0, z, OSKAR.a + PI); this.G.robi('idle', 0); this.stoje(...STAJE); yield; yield* this.mrok(0, 0.5); if (!Q) return; yield* this.rozmowa(Q.po); const nowe = !this.zapis.konce.includes(k), konce = nowe ? [...this.zapis.konce, k] : this.zapis.konce; this.zapisz({ stan: Q.wygrana ? 'zrobione' : 'znowu', konce });
    if (Q.wygrana) { portfel.raz('misja-randka', Q.kasa, 'Misja: randka Gracjana'); if (kontakty.dodaj('gracjan')) this.g.skate.ui.toast('Nowy numer w telefonie: Gracjan od wind. Zajrzyj do Kontaktów.'); } else if (Q.kasa) portfel.raz('misja-randka-pol', Q.kasa, 'Gracjan: za fatygę');
    yield* this.mrok(1, 0.4); this.nieMa = !!Q.wygrana; this.stanie(); this.g.skate.ui.toast(`Zakończenie „${Q.nazwa}”. Odkryte: ${konce.length} z ${Object.keys(K.KONCE).length}.`); yield* this.mrok(0, 0.4);
  }
}
