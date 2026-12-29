// Misja poboczna „Brokuły na Zagrodzie”: skejci wołają Oskara, bo brokuły na Kukirinach zajęły skatepark. Oskar każe im wypierdalać, a potem ściga się z Oliwierem 67km/h 9cm dużą hulajnogą przez 1,2 km wyreżyserowanego miasta.
// Jazda: jazda.js, Oliwier: rywal.js, co się dzieje na trasie: zdarzenia.js, wygląd: widok.js i jezdziec.js, faza po trzecim buchu: faza.js, teksty: kwestie.js, wskaźniki: ../../ui/misja-wyscig.js. Opis: docs/misje.md.
import * as THREE from 'three';
import { portfel, zl } from '../../gracz/portfel.js';
import { gracz } from '../../people/miasto.js';
import { STALI } from '../../people/obsada.js';
import { B, nameOf } from '../../player/gamepad.js';
import { project } from '../../ui/dymki.js';
import { EkranWyscigu } from '../../ui/misja-wyscig.js';
import { compile } from '../../world/shaders.js';
import { Muzyka } from '../muzyka.js';
import { Postac } from '../postac.js';
import { LEKCJE } from './samouczek.js';
import { Scena, clamp, czasKwestii, ease } from '../scena.js';
import { Dzwiek } from './dzwiek.js';
import { Faza } from './faza.js';
import { BUCH, J as PROGI, Jazda, KMH } from './jazda.js';
import { Jezdziec, prowadzi } from './jezdziec.js';
import * as K from './kwestie.js';
import { ANG_B, ANG_S, BETON, DESKA_B, DESKA_S, KOLKO, ODEJSCIE, ROZMOWA_B, ROZMOWA_S, SKEJCI, START, startWyscigu } from './miejsce.js';
import { buchO, pali, stoiZHulajka } from './pozy.js';
import { Rywal } from './rywal.js';
import { slupki } from './slupki.js';
import { puszka } from './sprzet.js';
import { META, START_S, nastepny, przyTrasie, punkt, rzut, wrap } from './trasa.js';
import { Widok } from './widok.js';
import { OMIJA, Rezyser } from './zdarzenia.js';

const { sin, cos, atan2, hypot, min, max, abs, exp, sign, PI } = Math, los = (l) => l[Math.floor(Math.random() * l.length)], WCZYTAJ = 110, WIDAC = 130, WOLA_CO = 11, NAGRODA = { ostro: 300, spokojnie: 200 }, STAWKA = 50, PIOSENKA = 'kiL_C0XjMD4', KTO_S = { D: 'domino', N: 'dany', J: 'majka' }, KTO_B = { V: 'oliwier', B: 'bruno2', E: 'fabian' }, WLOSY = { V: '#8a5a34', B: '#3b2a20', E: '#c39a5a' };
const BUCHY = [205, 480, 655, 905, 1040]; // m: gdzie Oliwier puszcza chmurę
export class Wyscig extends Scena {
  // g jak w Scena, do tego ruch(), idlers(), karta(id), city.
  constructor(g, { odNowa = false } = {}) {
    super(g, 'wyscig', K.IMIE, { stan: 'nowa', przegrane: 0, rekord: 0 }); if (odNowa) this.zapisz({ stan: 'nowa', przegrane: 0 }); this.ew = new EkranWyscigu(g.hud.root); this.faza = new Faza(g.hud.root); this.dz = new Dzwiek(g.sound); this.root = new THREE.Group(); this.root.name = 'misja: wyścig'; this.root.visible = false; this.root.userData.place = 'both'; g.scene.add(this.root); this.t = 0; this.wolaT = 2; this.mowiDo = {}; this.styl = 'spokojnie'; this.nac = new Set(); this.padByl = []; this.dymki = [];
    this.bryly = Object.entries({ ...SKEJCI, ...BETON }).map(([k, [x, z]]) => { const r = 0.24, b = { id: `wyścig: ${k}`, y0: 0, y1: 1.8, rings: [[[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, c]) => [x + a, z + c])], zywy: true, off: true }; g.collision.add(b); return { k, b }; }); for (const [x, z] of [...Object.values(SKEJCI), ROZMOWA_S]) g.walkers?.post(x, z, 0.6); this.zajmij(); this.znak();
  }
  get wygrana() { return this.zapis.stan === 'wygrana'; }
  get wToku() { return this.zapis.stan === 'idzie'; }
  get lagodnie() { return !!this.g.captions()?.mild; }
  cel() { return this.wToku ? { x: BETON.V[0], z: BETON.V[1], nazwa: 'Brokuły na Zagrodzie', trasa: true } : null; }
  znak() { const m = this.g.minimap(), on = !this.wygrana; if (!m || this.znakOn === on) return; this.znakOn = on; m.znaki = m.znaki.filter((q) => q.id !== 'wyscig'); if (on) m.znaki.push({ id: 'wyscig', x: START[0], z: START[1] - 13, typ: '?' }); }
  // Dopóki brokuły siedzą na Zagrodzie, nie ma tam zwykłych skejtów.
  zajmij() { const S = this.g.idlers?.()?.skaterzy; if (S) S.bez = this.wygrana ? null : 'zagroda'; }
  menu() { const Z = this.zapis, r = Z.rekord ? ` Rekord: ${this.czas(Z.rekord)}.` : ''; return { label: 'Misja: brokuły na Zagrodzie', sub: this.wygrana ? `Skatepark odbity.${r} Oliwier czeka na rewanż.` : 'Brokuły na Kukirinach zajęły skatepark. Skejci proszą o pomoc.', value: this.wygrana ? 'zaliczona' : this.wToku ? 'trwa' : 'nowa', act: () => { const g = this.g; g.skate.menu.close(); if (this.scena) return; if (g.skate.active) g.toggleBoard(); g.goTo(...startWyscigu()); } }; }
  czas(s) { return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`; }

  // ---------- wczytanie i życie poza sceną ----------
  async osoba(k, id, wlosy) {
    const g = this.g, f = await gracz(STALI[id], g.renderer), P = new Postac(f), w = new THREE.Group(); f.mesh.name = `wyścig: ${id}`; w.add(f.mesh); this.root.add(w); const q = new Jezdziec(this.root, P, w, { wlosy, epapieros: { V: '#c8ff2e', E: '#38c6ff', N: '#ff5fa8' }[k] ?? null, sprzet: !!wlosy }); q.k = k; this.l[k] = q; this.osoby[k] = P; return q;
  }
  async wczytaj() {
    this.l = {}; for (const [k, id] of [...Object.entries(KTO_S), ...Object.entries(KTO_B)]) await this.osoba(k, id, WLOSY[k]); for (const k of ['J', 'B']) { const p = puszka(); this.root.add(p); this.l[k].puszka = p; } this.naMiejsca(); const l = []; this.root.traverse((o) => { if (o.isMesh) l.push(o); }); await compile(this.g.renderer, l, this.g.camera, this.g.scene, this.g.target()); this.gotowy = true;
  }
  naMiejsca() {
    const L = this.l; for (const k in SKEJCI) L[k].P.staw(SKEJCI[k][0], 0, SKEJCI[k][1], ANG_S[k]); L.D.P.robi('crossed', 0); L.N.P.robi(pali, 0); L.N.pali = true; L.J.P.robi((t) => this.zPuszka(L.J, t), 0); L.D.widac(true); L.N.widac(true); L.J.widac(true);
    for (const k in BETON) { const q = L[k], [x, z] = BETON[k]; q.P.staw(x, 0, z, ANG_B[k]); q.widac(!this.wygrana); this.hulajkaObok(q); } L.V.P.robi(stoiZHulajka, 0); L.V.pali = true; L.B.P.robi((t) => this.zPuszka(L.B, t), 0); L.E.pali = true; this.E = { a: 0, v: 2.6, x: 0, z: 0, stan: 'kolko' };
  }
  // Oliwier i Fabian stoją na swoich, a hulajnoga Bruna czeka obok na stopce.
  hulajkaObok(q) { const P = q.P; if (q.k === 'B') q.H.staw(P.x + sin(P.ang) * 0.75, 0, P.z - cos(P.ang) * 0.75, P.ang + 0.5, 0.16); else q.H.staw(P.x, 0, P.z, P.ang); }
  zPuszka(q, t) { const u = ((t % 11) + 11) % 11, k = clamp(u / 0.6) * clamp((2.8 - u) / 0.6); if (k > 0.05 && !(q.pije > 0.05) && !q.lyk) { q.lyk = true; this.dz.graj('puszka', { x: q.P.x, z: q.P.z, zasieg: 16 }); } q.pije = k; const P = pali(-1.6), e = ease(k); return { ...P, headAbs: [0.25 * sin(t * 0.6) * (1 - k), 0.04 - 0.2 * k, 0], armR: { to: [0.27 - 0.085 * e, 1.12 + 0.33 * e, 0.15 - 0.09 * e], pole: [-0.2, -1, 0.45], handM: q.dlon ??= P.armR.handM } }; }
  krok(dt, me, deska) {
    this.t += dt; this.znak(); this.podpowiedz = null; if ((this.zajmijT = (this.zajmijT ?? 0) - dt) < 0) { this.zajmijT = 3; this.zajmij(); } const dS = hypot(me.x - SKEJCI.D[0], me.z - SKEJCI.D[1]), dB = hypot(me.x - BETON.V[0], me.z - BETON.V[1]), d = min(dS, dB); if (d < WCZYTAJ && !this.praca) this.praca = this.wczytaj().catch((e) => { console.warn('Wyścig:', e.message); this.proby = (this.proby ?? 0) + 1; if (this.proby < 4) setTimeout(() => { this.praca = null; }, 3000 * this.proby); });
    if (!this.gotowy) return; const bylo = this.root.visible; this.root.visible = d < WIDAC; if (!this.root.visible) { if (bylo) for (const q of this.bryly) q.b.off = true; return; } for (const q of this.bryly) q.b.off = q.k === 'E' || (this.wygrana && !SKEJCI[q.k]);
    for (const k in SKEJCI) { const P = this.osoby[k]; P.wzrok = dS < 14 ? [me.x, me.y + 1.6, me.z] : null; } for (const k in BETON) this.osoby[k].wzrok = dB < 12 && k !== 'E' ? [me.x, me.y + 1.6, me.z] : null; this.zyje(dt); if (abs(me.y) > 1.6) return;
    if (this.zapis.stan === 'nowa' && dS < 30 && dS > 3.4 && (this.wolaT -= dt) < 0) { this.wolaT = WOLA_CO + Math.random() * 4; const q = K.WOLA[(this.nrW = (this.nrW ?? -1) + 1) % K.WOLA.length]; this.wola(q); } if (deska && me.v > 1.5) return; if (dS < 3) this.podpowiedz = K.IMIE.D; else if (dB < 3.4 && !this.wygrana) this.podpowiedz = 'Oliwier';
  }
  zyje(dt) {
    const L = this.l; for (const k in this.mowiDo) { this.mowiDo[k] -= dt; this.osoby[k].mowi = this.mowiDo[k] > 0 ? 1 : 0; } if (this.E && L.E.w.visible) this.fabian(dt); for (const k in L) { const q = L[k]; if (!q.w.visible || (k === 'E' && this.E)) continue; q.stoi(dt); if (q.pali && q.P.co !== 'talk') this.dymek(q); }
  }
  dymek(q) { const { dym } = buchO(q.P.t); if (dym && !q.dymil) { this.kleby()?.chmura(...q.P.usta(), q.P.ang, 1.6, 12, 3); q.dymil = true; } if (!dym) q.dymil = false; }
  kleby() { return this.W?.kleby; }
  // Fabian kręci kółka po betonie, a gdy zaczyna się rozmowa, podjeżdża i staje.
  fabian(dt) {
    const E = this.E, q = this.l.E, P = q.P, [cx, cz] = KOLKO.s, na = (a) => { const u = cos(a) * KOLKO.a, v = sin(a) * KOLKO.b, c = cos(KOLKO.kat), s = sin(KOLKO.kat); return [cx + u * c - v * s, cz + u * s + v * c]; };
    let cel, v = 2.6; if (E.stan === 'kolko') { const [x, z] = na(E.a), [x1, z1] = na(E.a + 0.05), l = hypot(x1 - x, z1 - z) / 0.05; E.a += (v / l) * dt; const [X, Z] = na(E.a); E.ang = atan2(Z - (E.z || Z), X - (E.x || X - 0.01)); E.x = X; E.z = Z; E.v = v; E.pochyl = 0.12; }
    else { cel = BETON.E; const d = hypot(cel[0] - E.x, cel[1] - E.z); v = min(2.6, d * 1.5); E.v = v; const a = d > 0.25 ? atan2(cel[1] - E.z, cel[0] - E.x) : ANG_B.E; E.ang += wrap(a - E.ang) * (1 - exp(-dt * 5)); if (d > 0.04) { E.x += ((cel[0] - E.x) / d) * v * dt; E.z += ((cel[1] - E.z) / d) * v * dt; } E.pochyl = 0; if (d < 0.25) { E.stan = 'stoi'; if (P.co !== stoiZHulajka && P.co !== 'talk') P.robi(stoiZHulajka, 0.4); P.x = E.x; P.z = E.z; P.y = this.g.collision.floor(E.x, E.z, 0.3, 0.4); P.ang = E.ang; q.stoi(dt); q.H.staw(E.x, P.y, E.z, E.ang); return; } }
    q.jazda(dt, { x: E.x, y: max(0, this.g.collision.floor(E.x, E.z, 0.3, 0.4)), z: E.z, ang: E.ang, tor: E.ang, v: E.v, pochyl: E.pochyl, buchT: 0 }, 1);
  }
  wola(q) { const dur = czasKwestii(q.tekst) + 0.6, P = this.osoby[q.kto], bylo = P.co; this.mowiDo[q.kto] = dur; P.robi('wola'); setTimeout(() => { if (!this.scena) P.robi(bylo); }, dur * 1000); this.g.captions()?.bubbles.say({ key: 'wyscig', group: 'wyscig', kto: K.IMIE[q.kto], tekst: q.tekst, mood: 'krzyk', dur, src: () => { const [x, y, z] = P.oczy(); return { x, y, z, top: y + 0.24 }; } }); this.glos(q); }

  // ---------- rozmowy ----------
  *kwestia(q) { yield* super.kwestia(K.lagodna(q, this.lagodnie)); }
  *rozmowa(l) { return yield* super.rozmowa(this.lagodnie ? l.map((q) => (q.wybor ? { ...q, wybor: q.wybor.map((o) => K.lagodna(o, true)) } : q)) : l); }
  skutek(s) { if (s === 'ostro' || s === 'spokojnie') this.ton = s; }
  zagadaj() {
    if (this.scena || !this.gotowy || !this.podpowiedz) return false; const s = this.podpowiedz === K.IMIE.D; this.podpowiedz = null; for (const q of this.bryly) q.b.off = true; const ok = this.zacznij(s ? this.uSkejtow() : this.uBrokulow(), { z: this.osoby[s ? 'D' : 'V'], stoi: s ? ROZMOWA_S : ROZMOWA_B, deska: s ? { x: DESKA_S[0], z: DESKA_S[1], dir: 0.6 } : { x: DESKA_B[0], z: DESKA_B[1], dir: 0.6 } }); if (ok && !s) this.E.stan = 'podjezdza'; return ok;
  }
  poScenie() { this.trwa = this.stop = false; this.chodzi = false; this.ew.pokaz(false); this.ekran.el.classList.remove('sciga'); this.faza.zamknij(); if (this.g.post) this.g.post.ped = 0; this.ew.lekcja(null); this.dz.stop(); this.mapa(false); this.muzyka?.zamknij(); this.W?.pokaz(false); this.wolneMiasto(false); if (this.H) this.H.widac(false); this.g.body.root.rotation.set(0, 0, 0); this.duchy(0); for (const k in this.osoby) { this.osoby[k].mowi = 0; this.osoby[k].nastroj = null; } if (this.l) this.naMiejsca(); this.g.skate.ui.foot?.(null); this.znak(); this.zajmij(); }
  *uSkejtow() {
    this.szykuj(); yield* this.czekaj(0.5); if (this.wygrana) { if ((yield* this.rozmowa(K.TOWARZYSKI)) !== 'tak') return; yield* this.wyscig(true); return; }
    if (this.zapis.stan === 'nowa') { yield* this.rozmowa(K.SKEJCI); this.zapisz({ stan: 'idzie', ton: this.ton }); this.znak(); } else yield* this.rozmowa(los(K.SKEJCI_CZEKAJA));
  }
  *uBrokulow() {
    this.szykuj(); yield* this.czekaj(0.6); if (this.zapis.przegrane) { if ((yield* this.rozmowa(K.ZNOWU)) !== 'tak') return; } else { yield* this.rozmowa(K.BROKULY); this.styl = (yield* this.rozmowa(K.HULAJKA)) ?? 'spokojnie'; this.zapisz({ stan: this.wygrana ? 'wygrana' : 'idzie', styl: this.styl }); } this.styl = this.zapis.styl ?? this.styl; yield* this.wyscig(false);
  }

  // ---------- wyścig ----------
  // Ciężkie rzeczy (statyści, auta, trasa) powstają w trakcie pierwszej rozmowy.
  szykuj() {
    this.praca2 ??= (async () => {
      const g = this.g, C = g.collision; const S = (this.slupy = slupki(g.city, przyTrasie(40))), wolne = (x, z) => !C.hits(x, z, 0, 0.35, 1.6) && !S.some((q) => abs(q[0] - x) < 3 && abs(q[1] - z) < 3 && hypot(q[0] - x, q[1] - z) < q[2] + 0.35); await new Promise((r) => setTimeout(r)); this.R = new Rezyser({ wolne, zdarza: (co, a) => this.naTrasie(co, a) }); await new Promise((r) => setTimeout(r)); this.W = new Widok(g, this.R, wolne); this.W.przygotuj(); await new Promise((r) => setTimeout(r));
      this.J = new Jazda(C, g.skate.skater.places ?? g.sound.places, S, (co, d) => this.naJazde(co, d)); this.wDuch = [0, 1].map(() => { const f = this.osoby.V.f.blizniak(), w = new THREE.Group(); w.add(f.mesh); w.visible = false; this.root.add(w); return { f, w, q: new Jezdziec(this.root, new Postac(f), w, { wlosy: WLOSY.V, epapieros: null }) }; }); for (const d of this.wDuch) d.q.widac(false);
      await compile(g.renderer, [...this.W.siatki(), ...this.wDuch.map((d) => d.f.mesh)], g.camera, g.scene, g.target()); return true;
    })().catch((e) => { console.warn('Wyścig:', e); this.praca2 = null; return false; });
  }
  // Przegrany wyścig o Zagrodę kosztuje 50 zł; kto ma mniej, oddaje resztę i dalej może się ścigać.
  oddaje() { const ile = min(STAWKA, portfel.stan); if (ile > 0) portfel.wydaj(ile, 'Przegrany wyścig z Oliwierem'); this.g.skate.ui.toast(ile > 0 ? `Oliwier zabiera ${zl(ile)}` : 'Nie masz już nic, więc Oliwier bierze tylko satysfakcję'); }
  *czekaNa(p) { let w; p.then((v) => { w = !!v; }); while (w === undefined) yield; return w; }
  // Trasa jest wyreżyserowana, więc na czas wyścigu znikają z niej zwykli przechodnie, siedzący i rowery, a auta przepuszczają hulajnogi.
  wolneMiasto(on) {
    const g = this.g, W = g.walkers, S = g.ruch()?.sim, blisko = przyTrasie(8); if (W) { W.bez = on ? blisko : null; W.bezT = 0; } g.idlers?.()?.zwolnij(on ? (s) => przyTrasie(4)(s.x, s.z) : null); if (S) { S.bez = on ? blisko : null; S.scigajacy = on ? [] : null; if (on) for (const b of S.bikes) if (b.edge && !b.upadek && blisko(b.x, b.z)) for (let i = 0; i < 8 && !S.putBike(b); i++); }
  }
  golebie() { const G = this.g.idlers?.()?.birds, q = punkt(121); if (!G) return; const l = [...G.flocks].sort((a, b) => hypot(a.x - q.x, a.z - q.z) - hypot(b.x - q.x, b.z - q.z)).slice(0, 3); l.forEach((f, i) => this.stado(f, 118 + i * 3.5, [-0.8, 0.9, -0.2][i])); }
  stado(f, s, off) { const p = punkt(s, off); f.x = p.x; f.z = p.z; for (const b of f.birds) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 1.7; Object.assign(b, { x: p.x + cos(a) * r, z: p.z + sin(a) * r, y: 0, mode: 0, t: 0, walk: 0 }); } }

  *wyscig(towarzyski) {
    this.dz.wczytaj(); this.muzyka ??= new Muzyka(this.g, PIOSENKA); yield* this.mrok(1); if (!(yield* this.czekaNa(this.praca2 ?? Promise.resolve(false)))) { this.ekran.ciemno(0); this.g.skate.ui.toast('Hulajnogi nie odpaliły. Spróbuj jeszcze raz za chwilę.'); return; }
    if (!this.zapis.umie) { yield* this.przejazd(towarzyski, true); this.doRozmowy(); this.stanPo(towarzyski); yield* this.mrok(0); }
    else yield* this.mrok(0);
    yield* this.muzyka.zapytaj(this); yield* this.mrok(1);
    for (;;) {
      const co = yield* this.przejazd(towarzyski); if (co === 'uczy') yield* this.przejazd(towarzyski, true); if (co === 'odnowa' || co === 'uczy') continue; this.doRozmowy();
      if (co === 'odpuszcza') { this.stanPo(towarzyski); yield* this.mrok(0); return; }
      if (co === 'wygrana') { yield* this.poWygranej(towarzyski); return; } this.zapisz({ przegrane: this.zapis.przegrane + 1 }); this.stanPo(towarzyski, true); yield* this.mrok(0); this.dz.graj('przegrana'); if (!towarzyski) this.oddaje(); if ((yield* this.rozmowa(K.PRZEGRANA)) !== 'tak') return; yield* this.mrok(1);
    }
  }
  // Rozstawia wszystkich na linii, odlicza i prowadzi jazdę aż do mety.
  // uczy: próba przed startem na tej samej trasie, bez rywala i bez zdarzeń.
  *przejazd(towarzyski, uczy = false) {
    this.uczy = uczy; this.stop = false; this.podglad = null; const g = this.g, J = this.J, Z = this.zapis, L = this.l, W = this.W, R = this.R; this.trwa = true; this.kadr = 'wyscig'; this.ekran.tryb('gra'); this.ekran.klawisze(null); this.ekran.mowa(null); this.widokCiala(false); g.body.root.visible = true; this.wolneMiasto(true); g.walkers.bezT = 1; R.zeruj(); W.znaki.zeruj(); W.zdarza ??= (co, d) => this.naTrasie(co, d); W.pokaz(true); this.mapa(true); if (!uczy) this.muzyka?.graj(); W.kleby.bits.forEach((b) => { b.t = b.len; });
    const p = punkt(START_S, 1.15), m = this.rywal = new Rywal({ pomoc: min(1, Z.przegrane * 0.34), styl: towarzyski ? 'ostro' : this.styl, omija: OMIJA, buchy: BUCHY.map((s) => s + Math.random() * 14) }); m.staw(START_S, -1.05); J.staw(p.x, p.z, p.ang); J.rampy = []; this.H ??= new Jezdziec(this.root, this.ja, g.body.root, { epapieros: '#ff5fa8' }); this.H.P = this.ja; this.H.w = g.body.root; this.H.widac(true); L.V.widac(true); for (const k of ['B', 'E']) L[k].widac(false); this.G = { s: START_S, off: 1.15, x: J.x, z: J.z, tor: J.tor, v: 0 }; this.zegar = 0; this.chmury = []; this.mglaK = 0; this.dymki = []; this.pierwszy = null; this.zgub = 0; this.utknal = 0; this.kam = null; this.koniecT = null; this.wynik = null; this.styki = 0; this.poprz = 0; this.zakL = 0; this.golebie(); this.ja.wzrok = null; this.ja.nastroj = null; this.osoby.V.wzrok = null; this.dz.start(); this.ew.pokaz(true); this.ew.stan({ kmh: 0, turbo: J.turbo, pali: false, stopien: 0, chybo: 0, buchy: 0, faza: false, pierwszy: true, strata: 0, czas: 0, ty: 0, on: 0, skret: 0 });
    this.jedzie = false; for (let i = 0; i < 3; i++) yield; g.walkers.bezT = 0; this.ew.lekcja(null); yield* this.mrok(0); if (uczy) { yield* this.samouczek(); return 'odnowa'; }
    // Najazd kamery, odliczanie; gaz wciśnięty tuż przed startem daje dobry start.
    this.klawiszeJazdy(); let trzyma = -9; const T0 = 1.5; for (let t = 0; t < T0 + 3; ) { const dt = yield; t += dt; this.wjazd = clamp(1 - t / 2); const n = Math.ceil(T0 + 3 - t), w = this.czytaj(); if (t > T0) { if (n !== this.bipnal && n > 0) { this.bipnal = n; this.dz.graj('bip'); } this.ew.odlicz(n > 0 ? String(n) : ''); } if (w.gaz > 0.5) { if (trzyma < 0) trzyma = t; } else trzyma = -9; }
    this.bipnal = 0; this.wjazd = 0; this.ew.odlicz('JAZDA!'); this.dz.graj('jazda'); this.jedzie = true; if (trzyma > 0 && T0 + 3 - trzyma < 0.75) { J.v = 5; J.dodajTurbo(0.2); this.ew.okrzyk('Idealny start!', 'dobrze'); this.dz.graj('turbo'); } this.krzyknij('V', los(K.JAZDA.obok));
    let klaw = 14; for (;;) {
      const dt = yield, w = this.czytaj(); if (klaw > 0 && (klaw -= dt) <= 0) this.ekran.klawisze(null); if (w.pauza) { const co = yield* this.pauza(); if (co) return co; if (klaw > 0) this.klawiszeJazdy(); continue; } if (this.koniecT !== null && (this.koniecT -= dt) < 0) break;
    }
    yield* this.mrok(1); return this.wynik;
  }
  // Mini samouczek: jedna rzecz naraz, każda zalicza się po zrobieniu. Pomija go Menu albo Esc, a wraca się do niego z pauzy.
  *samouczek() {
    const J = this.J, pad = () => this.urzadzenie === 'pad', n = (i) => (i === B.L3 ? 'lewa gałka' : nameOf(this.g.controls.pad.kind, i)); this.wjazd = 0; this.jedzie = true; let koniec = false;
    for (let i = 0; i < LEKCJE.length && !koniec; i++) {
      const L = LEKCJE[i], stan = { t: 0, buchy: J.buchy }; if (L.start) L.start(J); for (let zrobione = false, t = 0; !zrobione; ) {
        const dt = yield; t += dt; const w = this.czytaj(); if (w.pauza) { koniec = true; break; } if (this.G.s > 235) { yield* this.mrok(1); const p = punkt(START_S, 1.15); J.staw(p.x, p.z, p.ang); this.G.s = START_S; if (L.start) L.start(J); yield* this.mrok(0); }
        const ile = clamp(L.ile(J, w, stan, dt)); zrobione = ile >= 1; this.ew.lekcja({ nr: i + 1, z: LEKCJE.length, klawisz: pad() ? L.pad.map(n) : L.klawisze, tytul: L.tytul, tekst: L.tekst, ile, pomin: `${pad() ? n(B.MENU) : 'Esc'}: pomiń próbę` });
      }
      if (koniec) break; this.dz.graj('przod'); this.drga(0.3, 90); const po = L.pokaz; if (po) this.ew.lekcja({ nr: i + 1, z: LEKCJE.length, klawisz: [], tytul: L.tytul, tekst: po.tekst, ile: 1, pomin: '' }); this.ew.lekcja({ dobrze: true });
      if (po?.podglad) { const m = this.rywal, s = max(1, this.G.s - 12); m.staw(s, clamp(this.G.off, -1, 1)); m.v = max(5, J.v + 1.5); this.podglad = 1; } L.koniec?.(J);
      for (let t = 0; t < (po?.sek ?? 0.7); ) { t += yield; if (po?.podglad && t > po.sek - 0.6) this.podglad = null; if (this.czytaj().pauza) { koniec = true; break; } }
      if (po?.podglad) { this.podglad = null; this.rywal.staw(START_S, -1.05); this.chmury = []; }
    }
    this.zapisz({ umie: true }); this.ew.lekcja(null); if (!koniec) { this.ew.okrzyk('Umiesz! Teraz na serio', 'dobrze'); for (let t = 0; t < 1.3; ) t += yield; } this.jedzie = false; yield* this.mrok(1);
  }
  *pauza() { this.stop = true; this.ew.pokaz(false); this.dz.cisza(); this.ekran.klawisze(null); const k = yield* this.wybor(['Jedź dalej', 'Od nowa', 'Samouczek', 'Odpuść wyścig'], 0); this.nac.clear(); this.stop = false; if (k === 0) { this.ew.pokaz(true); return null; } yield* this.mrok(1); return ['', 'odnowa', 'uczy'][k] ?? 'odpuszcza'; }
  // Dzwonek: piesi tuż przed kołem schodzą z drogi trochę wcześniej.
  dzwoni() { this.dz.graj('dzwonek'); const J = this.J, c = cos(J.tor), s = sin(J.tor); for (const a of [...this.R.aktorzy, ...this.R.przechodnie]) { if (!a.live || a.co !== 'czlowiek' || a.skok || a.twardy) continue; const dx = a.x - J.x, dz = a.z_ - J.z, u = dx * c + dz * s, w = -dx * s + dz * c; if (u < 1 || u > 13 || abs(w) > 1.1) continue; const k = sign(w || 1), ux = -s * k, uz = c * k; if (this.R.wolne(a.x + ux * 1.3, a.z_ + uz * 1.3)) a.skok = { t: 0, ux, uz, ile: 1.1 }; } }
  klawiszeJazdy() { this.ekran.el.classList.add('sciga'); const pad = this.urzadzenie === 'pad', n = (i) => (i === B.L3 ? 'lewa gałka' : nameOf(this.g.controls.pad.kind, i)); this.ekran.klawisze(pad ? [[n(B.RT), 'gaz'], [n(B.LT), 'hamulec'], [n(B.B), 'poślizg (ładuje turbo)'], [n(B.X), 'turbo'], [n(B.A), 'podskok'], [n(B.Y), 'buch'], [n(B.L3), 'dzwonek'], [n(B.R3), 'widok'], [n(B.MENU), 'pauza']] : [['W', 'gaz'], ['S', 'hamulec'], ['A D', 'skręt'], ['Spacja', 'poślizg (ładuje turbo)'], ['Shift', 'turbo'], ['E', 'podskok'], ['Q', 'buch'], ['F', 'dzwonek'], ['V', 'widok'], ['Esc', 'pauza']]); }

  // ---------- wejście ----------
  klawisz(e) { if (!e.repeat) this.nac.add(e.code); return super.klawisz(e); }
  wejscie(dt) { const w = super.wejscie(dt), raw = this.g.controls.pad.raw, b = raw?.buttons ?? [], teraz = [...b].map((q) => q.value > 0.4); this.hit = (i) => !!teraz[i] && !this.padByl[i]; this.wart = (i) => b[i]?.value ?? 0; this.pada = teraz; if (this.trwa && !this.stop && !this.ekran.opcje.length) w.a = w.b = false; return w; }
  czytaj() {
    const N = this.nac, T = (...k) => k.some((q) => this.trzymane.has(q)), w = this.we ?? {}, v = this.wart ?? (() => 0), h = this.hit ?? (() => false); const o = { gaz: max(v(B.RT) > 0.06 ? v(B.RT) : 0, +T('KeyW', 'ArrowUp')), ham: max(v(B.LT) > 0.06 ? v(B.LT) : 0, +T('KeyS', 'ArrowDown')), sk: clamp(w.lx ?? 0, -1, 1), slizg: v(B.B) > 0.4 || v(B.LB) > 0.4 || T('Space'), turbo: v(B.X) > 0.4 || v(B.RB) > 0.4 || T('ShiftLeft', 'ShiftRight'), skok: h(B.A) || N.has('KeyE'), buch: h(B.Y) || N.has('KeyQ'), dzwonek: h(B.L3) || N.has('KeyF'), pauza: h(B.MENU) || N.has('Escape') || N.has('KeyP') }; this.wJ = o; return o;
  }

  // ---------- klatka jazdy ----------
  klatka(dt) { super.klatka(dt); this.nac.clear(); this.padByl = this.pada ?? []; }
  ruch(dt) {
    this.t += dt; if (!this.trwa) { this.zyje(dt); this.W?.kleby.krok(dt); if (this.W && !this.W.root.visible) { this.W.root.visible = true; this.W.kM.visible = this.W.szyba.visible = this.W.rampa.visible = this.W.meta.visible = false; this.W.znaki.widac(false); } return; } if (this.stop) { if (this.ekran.opcje.length) return; this.stop = false; this.ew.pokaz(true); } // pauza trwa tylko z menu na ekranie, więc przerwana nie zatrzyma następnego wyścigu
    for (const o of [this.W.kM, this.W.meta]) o.visible = true; this.W.znaki.widac(true); const g = this.g, J = this.J, R = this.R, W = this.W, m = this.rywal, G = this.G, po = this.koniecT !== null, we = !this.jedzie ? { gaz: 0, ham: 0, sk: 0 } : this.podglad ? { gaz: J.v < 6 ? 0.6 : 0, ham: 0, sk: clamp(wrap(punkt(G.s + 6).ang - J.tor) * 2 - clamp(G.off * 0.12, -0.3, 0.3), -1, 1) } : po ? { gaz: 0, ham: G.s > META + 1 ? 0.7 : 0.15, sk: clamp(wrap(punkt(G.s + 5).ang - J.tor) * 2, -1, 1) } : this.czytaj();
    if (this.jedzie && !po && !this.uczy) this.zegar += dt; J.rampy = R.rampy(); J.krok(dt, we, m); const q = rzut(J.x, J.z, G.s, 26); G.s = q.s; G.off = q.off; Object.assign(G, { x: J.x, z: J.z, tor: J.tor, v: J.v });
    if (this.jedzie && !this.uczy) { m.krok(dt, G, (co) => this.naRywala(co)); R.krok(dt, G, m); R.zderz(J); this.zderzenie(dt); this.oba(dt); } else if (this.podglad) { m.krok(dt, G); this.oba(dt); } if (J.lezy && J.lezyT < 0.4 && !this.gasnie) { this.gasnie = true; } if (this.gasnie) this.ekran.ciemno(clamp(1 - (J.lezyT - 0.05) / 0.3));
    if (J.lezy && J.lezyT <= dt * 1.6 + 0.012) this.wstan(); else if (!J.lezy && this.gasnie) { this.odslania = (this.odslania ?? 1) - dt * 4; this.ekran.ciemno(max(0, this.odslania)); if (this.odslania <= 0) { this.gasnie = false; this.odslania = undefined; } }
    // Zjechał za daleko albo utknął: wraca na trasę.
    if (this.jedzie && !po) { const poza = G.off > 0 ? G.off - punkt(G.s).r : -G.off - punkt(G.s).l; this.zgub = q.d > 15 || poza > 5.5 ? this.zgub + dt : 0; this.utknal = !J.lezy && we.gaz > 0.5 && abs(J.v) < 0.7 ? this.utknal + dt : 0; if (this.zgub > 0.9 || this.utknal > 2.2) { this.zgub = this.utknal = 0; J.lezyT = 0; J.podnies(this.bezpieczne()); this.ew.okrzyk('Wracasz na trasę', 'zle'); this.gasnie = true; this.odslania = 1; this.kam = null; } }
    // Obraz: Oskar, Oliwier, statyści.
    this.ja.wzrok = null; this.H.jazda(dt, { ...this.stanJ(J), zadarcie: this.zadarcie(dt) }, BUCH.trwa, PROGI.lezy); const v = this.l.V; v.jazda(dt, { x: m.x, y: 0, z: m.z, ang: m.ang, tor: m.tor, v: m.v, pochyl: m.pochyl, buchT: m.buchT }, BUCH.trwa); const F = this.silaFazy(); this.faza.krok(dt, F); this.duchy(F); const ptaki = g.idlers?.()?.birds; if (ptaki) ptaki.rosnie = 1 + 6.5 * F; W.krok(dt, { s: G.s, x: J.x, z: J.z, faza: F, odOsi: abs(G.off), jada: [J, m] }); if ((this.mapaT = (this.mapaT ?? 0) - dt) < 0) { this.mapaT = 0.5; this.mapa(true, G.s); }
    if (J.slizg && !J.lezy && J.y < 0.1) W.iskry(J.x, J.z, J.ang, J.slizg.stopien); if (J.pali) W.kleby.dodaj(J.x - cos(J.ang) * 0.7, 0.2, J.z - sin(J.ang) * 0.7, { v: [-cos(J.tor) * 2, 0.4, -sin(J.tor) * 2], len: 0.3, r: 0.12, rosnie: 0.3, k: 0.7, kolor: [1, 0.5, 0.08] });
    if (this.zerwa && G.s > this.zerwa - 9) { const q = punkt(this.zerwa); this.zerwa = 0; this.dz.graj('golebie', { x: q.x, z: q.z }); } if (!po && we.dzwonek) this.dzwoni(); try { this.dz.krok(J, { gaz: we.gaz, ham: we.ham, faza: F, rywal: this.jedzie ? m : null, auta: R.aktorzy, slupy: this.slupy, tlum: this.uczy ? 0 : max(0, 1 - (G.s - START_S) / 26, 1 - abs(META - G.s) / 45) }, dt); } catch (e) { if (!this.dzZly) console.warn('Dźwięk wyścigu:', e); this.dzZly = true; /* jazda ważniejsza niż dźwięk */ } if (F > 0 && (this.stadoT = (this.stadoT ?? 0) - dt) < 0 && ptaki) { this.stadoT = 2.4; const f = [...ptaki.flocks].filter((s) => !s.birds.some((b) => b.mode)).sort((a, b) => hypot(b.x - J.x, b.z - J.z) - hypot(a.x - J.x, a.z - J.z))[0]; if (f) this.stado(f, min(META - 4, G.s + 34), (Math.random() < 0.5 ? -1 : 1) * 2.4); }
    this.ped(dt); const mo = g.mover; mo.x = J.x; mo.y = J.y; mo.z = J.z; const S = g.ruch()?.sim; if (S?.scigajacy) S.scigajacy = this.jedzie ? [J, m, punkt(G.s + 6), punkt(G.s + 12)] : []; this.wskazniki(dt);
  }
  stanJ(J) { const zeWskaznika = clamp(J.ster * 1.15 + J.drga * 0.4, -0.42, 0.42) + J.trzesie * 0.012 * sin(this.t * 57); return { resor: [J.ugiecie, J.nurt], skret: zeWskaznika, x: J.x, y: J.y + 0.03 * sin(J.podskok * PI), z: J.z, ang: J.ang, tor: J.tor, v: J.v, pochyl: J.pochyl, buchT: J.buchT, lezyT: J.lezyT }; }
  zadarcie(dt) { const J = this.J, na = J.y > 0.06 ? clamp(J.vy * 0.05, -0.15, 0.22) : J.rampy.some((r) => hypot(r.x - J.x, r.z - J.z) < 3) && J.y > 0.02 ? 0.2 : J.pali ? 0.045 : 0; return (this.zad = (this.zad ?? 0) + (na - (this.zad ?? 0)) * min(1, dt * 11)); }
  silaFazy() { const f = this.J.faza; return f > 0 ? clamp(f / 1.6) * clamp((BUCH.faza - f) / 1.1) : 0; }
  // Najbliższe wolne miejsce na trasie: z dala od aktorów i ścian.
  bezpieczne() { const G = this.G; for (const ds of [0, -3, 3, -6, -10]) for (const off of [0, 1.2, -1.2, 2.2, -2.2]) { const s = clamp(G.s + ds, START_S, META - 4), p = punkt(s, off); if (off > p.r - 0.3 || -off > p.l - 0.3) continue; if (this.R.aktorzy.some((a) => a.live && hypot(a.x - p.x, a.z_ - p.z) < (a.co === 'auto' ? 3.4 : 1.2))) continue; if (this.g.collision.hits(p.x, p.z, 0, 0.4, 1.5)) continue; return p; } return punkt(G.s); }
  wstan() { this.J.lezyT = 0; this.J.podnies(this.bezpieczne()); this.J.v = 2.5; this.gasnie = true; this.odslania = 1; this.kam = null; }
  zderzenie(dt) { const J = this.J, m = this.rywal, dx = J.x - m.x, dz = J.z - m.z, d = hypot(dx, dz); this.trykT = (this.trykT ?? 0) - dt; if (d < 0.78 && d > 0.01 && !J.lezy) { J.tracony(dx / d, dz / d, 1.3); m.off -= sign(-dx * sin(m.tor) + dz * cos(m.tor)) * 0.05; if (this.trykT < 0) { this.trykT = 0.7; m.v *= 0.94; this.dz.graj('tarcza'); this.drga(0.5, 120); } } }
  // Prowadzenie, chmury i meta.
  oba(dt) {
    const G = this.G, m = this.rywal, J = this.J, przed = G.s >= m.s; if (this.pierwszy !== null && przed !== this.pierwszy && abs(G.s - m.s) > 1 && this.zegar > 3) { this.pierwszy = przed; this.dz.graj(przed ? 'przod' : 'tyl'); this.ew.okrzyk(przed ? 'Prowadzisz!' : 'Wyprzedził Cię!', przed ? 'dobrze' : 'zle'); if (Math.random() < 0.6) this.krzyknij('V', los(przed ? K.JAZDA.traci : K.JAZDA.prowadzi)); } this.pierwszy ??= przed;
    let mg = 0; for (const c of this.chmury) { c.t += dt; if (c.kto === 'V') { const d = hypot(J.x - c.x, J.z - c.z); const w = clamp((BUCH.chmura + 0.7 - d) / 1.6); if (w > 0.2) c.wSrodku = (c.wSrodku ?? 0) + dt; mg = max(mg, w * clamp(2.6 - (c.wSrodku ?? 0) * 1.5)); /* jedna chmura oślepia najwyżej na niecałe dwie sekundy, także leżącego */ } else if (!c.trafil && hypot(m.x - c.x, m.z - c.z) < BUCH.chmura) { c.trafil = true; if (m.wChmurze()) { this.krzyknij('V', los(K.JAZDA.slepy)); this.ew.okrzyk('Oliwier nic nie widzi!', 'dobrze'); } } } this.chmury = this.chmury.filter((c) => c.t < BUCH.zyje); this.mglaK += (mg * (J.faza > 0 ? 0.6 : 0.93) - this.mglaK) * (1 - exp(-dt * (mg > this.mglaK ? 14 : 2.4))); this.ew.mgla(this.mglaK);
    if (!this.wynik && (G.s > META || m.s > META)) { this.wynik = G.s > META && G.s >= m.s ? 'wygrana' : 'przegrana'; if (this.wynik === 'przegrana') this.koniecT = 2; } if (this.wynik === 'wygrana' && this.koniecT === null) { this.koniecT = 3; const p = punkt(META); this.W.konfetti(p.x, p.z); this.dz.graj('wygrana'); this.drga(0.8, 400); } if (this.wynik && !this.ogloszone) { this.ogloszone = true; this.ew.okrzyk(this.wynik === 'wygrana' ? `Wygrana! ${this.czas(this.zegar)}` : 'Oliwier był szybszy', this.wynik === 'wygrana' ? 'dobrze' : 'zle'); } if (!this.wynik) this.ogloszone = false;
  }
  duchy(F) { const on = F > 0.05; this.wDuch?.forEach((d, i) => { d.q.widac(on); if (!on) return; const m = this.rywal, o = (i ? 1.5 : -1.5) * F * (1 + 0.25 * sin(this.t * 1.7 + i * 2)), u = sin(this.t * 1.1 + i * 3) * 1.4; d.q.jazda(this.dt ?? 0.016, { x: m.x - sin(m.ang) * o + cos(m.ang) * u, y: 0.12 * F * (1 + sin(this.t * 2 + i)), z: m.z + cos(m.ang) * o + sin(m.ang) * u, ang: m.ang + 0.2 * sin(this.t * 1.5 + i), tor: m.tor, v: m.v, pochyl: m.pochyl + 0.25 * sin(this.t * 1.9 + i * 2), buchT: 0 }, 1); }); }
  drga(k, ms) { this.g.controls.pad.rumble(k, k * 0.7, ms); }
  naJazde(co, d = {}) {
    const E = this.ew, J = this.J, D = this.dz, W = this.W; if (co === 'zaciaga') { D.graj('zaciaga'); return; }
    if (co === 'buch') { const x = J.x + cos(J.ang) * 0.2, z = J.z + sin(J.ang) * 0.2; W.kleby.chmura(x, 1.6 + J.y, z, J.tor, J.v, 34, BUCH.zyje); this.chmury.push({ x: x + cos(J.tor) * 1.5, z: z + sin(J.tor) * 1.5, t: 0, kto: 'O' }); D.graj('buch'); if (d.nr < BUCH.doFazy) E.okrzyk(d.nr === 1 ? 'Buch!' : 'Drugi buch...', ''); this.drga(0.25, 180); }
    else if (co === 'faza') { D.graj('faza'); E.okrzyk('Ooo... czemu wszystko faluje?', 'faza'); this.stadoT = 0; } else if (co === 'trzezwy') { D.graj('trzezwy'); E.okrzyk('Dobra, już dobrze', ''); } else if (co === 'stopien') { D.graj('stopien'); this.drga(0.2 + d.st * 0.12, 90); } else if (co === 'oddaje') { D.graj('turbo'); E.okrzyk(['Poślizg!', 'Super poślizg!', 'MEGA poślizg!'][d.st - 1], 'dobrze'); } else if (co === 'turbo') { D.graj('turbo'); this.drga(0.35, 160); }
    else if (co === 'hop' || co === 'laduje' || co === 'kraweznik' || co === 'ociera') { D.graj(co); this.drga(co === 'laduje' ? 0.6 : 0.25, 80); if (co === 'laduje' && d.t > 0.55) { J.dodajTurbo(0.15); E.okrzyk(`Lot: ${d.t.toFixed(1)} s`, 'dobrze'); } } else if (co === 'szarpie') { D.graj('szarpie'); this.drga(0.7, 160); } else if (co === 'gleba') { D.graj('gleba'); this.drga(1, 420); this.H.kier = J.glebaKier; E.okrzyk({ chybot: 'Kierownica wygrała', sciana: 'Bum!', auto: 'Auto było twardsze' }[d.powod] ?? 'Gleba!', 'zle'); if (this.G.s < this.rywal.s + 40) this.krzyknij('V', los(K.JAZDA.gleba)); }
  }
  naRywala(co) { const m = this.rywal, D = this.dz; if (co === 'chwieje') { this.krzyknij('V', K.JAZDA.chwieje[0]); this.ew.okrzyk('Oliwierowi lata kierownica!', 'dobrze'); return; } if (co === 'sport') { this.krzyknij('V', K.JAZDA.sport[0]); this.ew.okrzyk('Oliwier włącza tryb sport', 'zle'); D.graj('turbo', { x: m.x, z: m.z }); } else if (co === 'chmura') { this.W.kleby.chmura(m.x, 1.6, m.z, m.tor, m.v, 34, BUCH.zyje); this.chmury.push({ x: m.x + cos(m.tor) * 1.5, z: m.z + sin(m.tor) * 1.5, t: 0, kto: 'V' }); D.graj('buch', { x: m.x, z: m.z }); if (m.s > this.G.s) this.krzyknij('V', K.JAZDA.chmura[0]); } }
  naTrasie(co, a) {
    const J = this.J, E = this.ew, D = this.dz; if (co === 'krzyk') this.dymek2(a.a, a.tekst); else if (co === 'klakson') D.graj('klakson', { x: a.x, z: a.z_ }); else if (co === 'styk') { this.styki++; J.dodajTurbo(PROGI.styk); D.graj('styk'); if (a.co === 'czlowiek' && Math.random() < 0.6) D.graj('oj', { x: a.x, z: a.z_ }); E.okrzyk('Na styk!', 'dobrze'); } else if (co === 'szyba') { D.graj('szklo', { x: a.x, z: a.z_ }); this.W.odlamki(a.x, a.z_, J.tor, J.v); E.okrzyk('Szyba!', 'zle'); this.drga(0.8, 200); } else if (co === 'pacholek') { D.graj('pacholek', { x: a.x, z: a.z_ }); if (a.moj) this.drga(0.35, 80); } else if (co === 'karton') { D.graj('karton', { x: a.x, z: a.z_ }); this.drga(0.3, 70); } else if (co === 'golebie') this.zerwa = a.s; else if (co === 'potracil') { D.graj('potracil', { x: a.x, z: a.z_ }); this.drga(0.5, 120); }
  }
  // ---------- dymki i wskaźniki ----------
  dymek2(a, tekst) { this.dymki = this.dymki.filter((d) => d.a !== a).slice(-3); this.dymki.push({ a, tekst, t: 2.6, src: () => [a.x, 1.95, a.z_] }); }
  krzyknij(k, tekst) { const P = this.osoby[k]; this.dymki = this.dymki.filter((d) => d.a !== P).slice(-3); this.dymki.push({ a: P, tekst, t: 2.8, src: () => [P.x, 2.05, P.z] }); this.mowiDo[k] = 2; }
  wskazniki(dt) {
    const J = this.J, G = this.G, m = this.rywal; if (this.H?.H) { this.H.H.kier.g ?? this.H.H.kier.zEkranem(); this.H.H.kier.licznik({ kmh: abs(J.v) * KMH, turbo: J.turbo, pali: J.pali, stopien: J.slizg?.stopien ?? 0, chybo: J.lezy ? 0 : J.chybo, faza: this.silaFazy(), t: this.t }); }  this.ew.stan({ kmh: abs(J.v) * KMH, turbo: J.turbo, pali: J.pali, stopien: J.slizg?.stopien ?? 0, chybo: J.lezy ? 0 : J.chybo, buchy: J.buchy, faza: J.faza > 0, pierwszy: G.s >= m.s, strata: m.s - G.s, czas: this.zegar, ty: clamp(G.s / META), on: clamp(m.s / META), skret: this.dokad(J, G) }); this.czujeDroge(dt);
    const c = this.g.camera, W = this.g.hud.root.clientWidth || innerWidth, H = this.g.hud.root.clientHeight || innerHeight, l = [], daj = (id, [x, y, z], tekst, rodzaj, a = 1) => { const q = project(c, { x, y, z }, W, H), d = hypot(x - c.position.x, z - c.position.z); if (q.front && d < 60 && q.x > 40 && q.x < W - 40 && q.y > 30 && q.y < H - 60) l.push({ id, x: q.x, y: q.y, tekst, rodzaj, a: a * clamp((60 - d) / 12), k: clamp(1.25 - d / 50, 0.62, 1.1) }); };
    if (!this.dymki.some((d) => d.a === this.osoby.V)) daj('V', [m.x, 2.12, m.z], K.IMIE.V, 'imie'); if (this.silaFazy() > 0.1) this.wDuch.forEach((d, i) => daj(`duch${i}`, [d.q.P.x, 2.2, d.q.P.z], K.IMIE.V, 'imie')); for (const d of this.dymki) { d.t -= dt; const [x, y, z] = d.src(); daj(d.tekst, [x, y, z], d.tekst, 'krzyk', clamp(d.t * 3)); } this.dymki = this.dymki.filter((d) => d.t > 0); this.ew.dymki(l); if (this.mowiDo.V !== undefined) { this.mowiDo.V -= dt; this.osoby.V.mowi = this.mowiDo.V > 0 ? 1 : 0; }
  }
  // Strzałka na ekranie: następny zakręt z odległością albo droga powrotna, gdy gracz zjechał z trasy.
  dokad(J, G) { if (this.uczy || this.koniecT !== null || !this.jedzie || J.lezy) return null; const p = punkt(G.s), poza = max(G.off - p.r, -G.off - p.l); if (poza > 1.6 || abs(wrap(J.tor - p.ang)) > 2 && J.v > 3) return { strona: abs(wrap(J.tor - p.ang)) > 2 ? sign(wrap(p.ang - J.tor)) : -sign(G.off), wroc: true }; const z = nastepny(G.s); return z ? { strona: z.strona, m: z.a - G.s, ostry: z.kat > 45 } : null; }
  // Trasa przed graczem na minimapie; przed wyścigiem i po nim zostaje to, co było.
  mapa(on, s = START_S) { const m = this.g.minimap(); this.g.hud.root.classList.toggle('wyscig-mapa', on); if (!m) return; if (!on) { if (this.mapaBylo) { [m.route, m.goal, m.znaki] = this.mapaBylo; this.mapaBylo = null; } return; } if (!this.mapaBylo) { this.mapaBylo = [m.route, m.goal, m.znaki]; m.znaki = []; } const l = []; for (let q = s; q < META; q += 4) { const p = punkt(q); l.push([p.x, p.z]); } const k = punkt(META); l.push([k.x, k.z]); m.route = l; m.goal = { x: k.x, z: k.z }; }
  // Drżenie pada: nierówności, kierownica, która zaczyna latać, i tył, który właśnie puszcza.
  czujeDroge(dt) { const J = this.J; if (J.lezy || (this.czujeT = (this.czujeT ?? 0) - dt) > 0) return; const k = max(J.chybo > 0.5 ? J.chybo * 0.6 : 0, J.trzesie * 0.3, clamp((abs(J.poslizg) - 0.08) * 1.3) * 0.45) * (J.y > 0.06 ? 0 : 1); if (k > 0.06) { this.czujeT = 0.09; this.drga(k, 110); } }
  po(plotno) { if (this.trwa) this.faza.po(plotno); }

  // ---------- kamera ----------
  swiatlo() { return this.trwa ? 1 : super.swiatlo(); }
  // Wyścig widać z oczu Oskara: kierownica, dłonie i licznik w kadrze. Z zewnątrz jest tylko najazd przed startem i chwila za metą; V albo prawa gałka przełącza na stały widok zza pleców.
  zOczuOskara(dt) {
    if (!this.trwa) return super.zOczuOskara(dt); const J = this.J, C = (this.kam ??= { a: J.tor, d: 3.6, fov: 62, y: J.y, z: 0, sk: 0, o: null, yaw: J.ang, roll: 0, pit: 0, fo: 72, wys: null }), k = (n) => 1 - exp(-dt * n), v = abs(J.v), F = this.silaFazy(), t = this.t;
    if (this.jedzie && ((this.hit?.(B.R3) ?? false) || this.nac.has('KeyV'))) this.zapisz({ zza: !this.zapis.zza });
    const cel = this.zapis.zza || this.wynik || this.podglad ? 1 : this.wjazd ? ease(clamp((this.wjazd - 0.12) / 0.5)) : 0; C.o = C.o === null ? cel : this.wjazd ? cel : C.o + clamp(cel - C.o, -dt / 0.5, dt / 0.5); const o = ease(C.o); this.widokCiala(o < 0.06); if (this.g.body.bare.mesh.visible && J.lezy) this.g.body.bare.mesh.visible = false; else if (o < 0.06) this.g.body.bare.mesh.visible = !J.lezy; this.ew.zOczu(o < 0.5);
    this.H.s.zOczu = o < 0.5; const E = this.oczyJazdy(dt, C, F); if (o < 0.002) return { ...E, obrot: this.obrot, bliska: 0.07 };
    C.a = wrap(C.a + wrap(J.tor + J.poslizg * 0.35 - C.a) * k(J.lezy ? 1.2 : 5.5)); C.y += (J.y - C.y) * k(7); const D = 3.35 + v * 0.055 + (J.pali ? 0.35 : 0); let d = 0.8; const a = C.a + (this.wjazd ? ease(this.wjazd) * 2.7 : this.podglad ? 2.85 : this.wynik ? 2.4 * ease(clamp((3 - (this.koniecT ?? 3)) / 2)) : 0), cx = cos(a), cz = sin(a); for (; d < D; d += 0.3) if (this.g.collision.hits(J.x - cx * d, J.z - cz * d, 1.7, 0.22, 0.3, 0, 0)) break; d = min(D, d); C.d += (d - C.d) * k(d < C.d ? 16 : 3); C.fov += (61 + v * 1.15 + (J.pali ? 9 : 0) + (F ? 5 * sin(t * 1.3) * F : 0) - C.fov) * k(5); C.z += (-J.pochyl * 0.2 + F * 0.13 * sin(t * 0.9) - C.z) * k(6); C.sk += ((J.kier ?? 0) - C.sk) * k(3);
    const dr = J.chybo * 0.018 + (J.pali ? 0.006 : 0) + J.podskok * 0.012, wst = (f) => dr * sin(t * f), bok = C.sk * 0.35, h = 1.62 + C.d * 0.12, p = [J.x - cx * C.d - cz * bok * 0.4 + wst(43), C.y + h + wst(51), J.z - cz * C.d + cx * bok * 0.4], c = [J.x + cx * 4 - cz * bok, C.y + 1.08, J.z + cz * 4 + cx * bok], miesza = (A, W) => A.map((q, i) => q + (W[i] - q) * o);
    return { p: miesza(E.p, p), c: miesza(E.c, c), fov: E.fov + (min(84, C.fov) - E.fov) * o, obrot: this.obrot.map((q) => q * (1 - o)), przechyl: E.przechyl + (C.z - E.przechyl) * o, bliska: 0.07 };
  }
  // Głowa jadącego: przechyla się mniej niż hulajnoga, patrzy tam, dokąd jedzie (a nie tam, gdzie zniosło przód), nurkuje przy hamowaniu i tłumi drgania, które na kierownicy widać w całości.
  oczyJazdy(dt, C, F) {
    const J = this.J, t = this.t, v = abs(J.v), k = (n) => 1 - exp(-dt * n), O = this.H.oczy(), lezy = J.lezy ? clamp((PROGI.lezy - J.lezyT) / 0.42) : 0, up = ease(lezy); this.rozgladaj(dt, !J.lezy);
    const r = [O[0] - J.x, O[1] - J.y, O[2] - J.z]; C.wys = C.wys ? C.wys.map((q, i) => q + (r[i] - q) * k(i === 1 ? 14 : 26)) : r; C.y += (J.y - C.y) * k(J.y > 0.06 ? 40 : 16); C.yE = C.yE === undefined ? J.y : C.yE + (J.y - C.yE) * k(18);
    C.yaw = wrap(C.yaw + wrap(J.ang - J.poslizg * 0.5 + clamp(J.torV * 0.16, -0.22, 0.22) - C.yaw) * k(11)); C.roll += (J.pochyl * 0.5 - C.roll) * k(10); C.pit += (J.nurt * 0.9 - 0.008 * max(0, J.przec) * -1 - C.pit) * k(9); const ped = clamp(v / 12.4, 0, 1.12); C.fo += (64 + 23 * ped ** 1.4 + (J.pali ? 9 : 0) - 5 * clamp(-J.przec / 9) + (F ? 5 * sin(t * 1.3) * F : 0) - C.fo) * k(4);
    const na = J.y > 0.06 || lezy ? 0 : 1, tr = J.trzesie * 0.0024 + J.chybo * 0.005 + (J.pali ? 0.0016 : 0) + na * 0.0011 * ped * ped, st = (f) => tr * sin(t * f), kop = J.podskok * 0.012 * sin(J.podskok * 9), s = J.glebaKier ?? 1, yaw = C.yaw + up * s * 0.5 + st(31), pit = -0.3 + C.pit + kop + st(47) + F * 0.03 * sin(t * 1.1) - 0.1 * up, cy = cos(yaw), sy = sin(yaw);
    const p = [J.x + C.wys[0] + cy * up * 0.5, (C.yE + C.wys[1] - 0.07 * ped * ped) * (1 - up) + 0.3 * up + 0.12 * sin(PI * clamp(lezy)) + st(53), J.z + C.wys[2] + sy * up * 0.5]; return { p, c: [p[0] + cy * cos(pit) * 5, p[1] + sin(pit) * 5, p[2] + sy * cos(pit) * 5], fov: min(100, C.fo), przechyl: -C.roll + F * 0.12 * sin(t * 0.9) - s * up * 1.15 };
  }
  // Pęd w obrazie: rozmyte brzegi i wszystko, co wisi w powietrzu i mija głowę (liście, pył), a na miękkim także grudki spod koła.
  ped(dt) {
    const J = this.J, K = this.W.kleby, v = abs(J.v), k = clamp((v - 5) / 8.5), P = this.g.post; if (P) P.ped = this.jedzie && !J.lezy ? (J.pali ? 0.165 : 0.115) * k ** 1.5 : 0; if (!this.jedzie || J.lezy) return;
    const c = cos(J.tor), s = sin(J.tor); this.drobT = (this.drobT ?? 0) + dt * (4 + 34 * k) * (v > 3 ? 1 : 0); while (this.drobT > 1) { this.drobT--; const d = 9 + Math.random() * 9, b = (Math.random() < 0.5 ? -1 : 1) * (0.7 + Math.random() * 3), lisc = Math.random() < 0.45; K.dodaj(J.x + c * d - s * b, 0.15 + Math.random() * 2.4, J.z + s * d + c * b, { v: [(Math.random() - 0.5) * 1.2 - c * v * 0.12, 0.2, (Math.random() - 0.5) * 1.2 - s * v * 0.12], len: 1.7, r: lisc ? 0.045 : 0.016, rosnie: 0, k: lisc ? 0.95 : 0.6, kolor: lisc ? los([[0.55, 0.2, 0.03], [0.62, 0.36, 0.05], [0.3, 0.12, 0.03]]) : [0.75, 0.72, 0.65], ostre: true, ciezkie: 0.25 }); }
    if ((J.grunt === 'trawa' || J.grunt === 'ziemia') && J.y < 0.06 && v > 3 && Math.random() < dt * 40) K.dodaj(J.x + c * 0.5, 0.05, J.z + s * 0.5, { v: [c * v * 0.7 + (Math.random() - 0.5) * 2, 1 + Math.random() * 1.6, s * v * 0.7 + (Math.random() - 0.5) * 2], len: 0.6, r: 0.03, rosnie: 0, k: 1, kolor: [0.09, 0.06, 0.03], ostre: true, ciezkie: 9 });
  }
  kamera(dt) { if (this.trwa) this.H?.popraw(); super.kamera(dt); if (this.trwa) this.od = null; }

  // ---------- po wyścigu ----------
  doRozmowy() { const g = this.g; this.trwa = this.stop = false; this.podglad = null; this.gasnie = false; this.odslania = undefined; this.ew.pokaz(false); this.ekran.el.classList.remove('sciga'); this.faza.zamknij(); if (this.g.post) this.g.post.ped = 0; this.ew.lekcja(null); this.dz.stop(); this.mapa(false); this.muzyka?.stop(); this.duchy(0); this.W.pokaz(false); this.H.widac(false); g.body.root.visible = true; this.wolneMiasto(false); this.ekran.tryb('kino'); this.ekran.klawisze(null); this.kadr = null; this.od = null; const G = g.idlers?.()?.birds; if (G) G.rosnie = 1; this.ja.robi('listen', 0); this.J.v = 0; this.widokCiala(false); }
  // Obie ekipy wracają na swoje miejsca, a Oskar staje przed tymi, z którymi teraz mówi.
  stanPo(towarzyski) { this.naMiejsca(); if (towarzyski) { const L = this.l.V; L.widac(true); L.P.staw(SKEJCI.D[0] + 1.1, 0, SKEJCI.D[1] + 0.1, ANG_S.D); this.hulajkaObok(L); this.z = L.P; this.stoje(...ROZMOWA_S); } else { this.E.stan = 'podjezdza'; [this.E.x, this.E.z] = BETON.E; this.E.ang = ANG_B.E; this.z = this.osoby.V; this.stoje(...ROZMOWA_B); } this.widokZOczu = null; this.od = null; }
  *poWygranej(towarzyski) {
    const Z = this.zapis, rekord = !Z.rekord || this.zegar < Z.rekord; if (rekord) this.zapisz({ rekord: this.zegar }); this.stanPo(towarzyski); yield* this.mrok(0); if (towarzyski) { yield* this.kwestia(K.WYGRANA[0]); this.g.skate.ui.toast(rekord ? `Nowy rekord trasy: ${this.czas(this.zegar)}` : `Czas ${this.czas(this.zegar)}, rekord ${this.czas(Z.rekord)}`); return; }
    yield* this.rozmowa(K.WYGRANA); const ile = NAGRODA[this.styl] ?? 200, nowa = this.g.karta?.('kukirin'); portfel.dodaj(ile, 'Misja: brokuły na Zagrodzie'); this.g.skate.ui.toast(`${nowa ? 'Legendarna karta Kukirin i' : 'Nagroda:'} ${zl(ile)}`);
    // Brokuły wyprowadzają hulajnogi na piechotę.
    const L = ['V', 'B', 'E'].map((k, i) => ({ q: this.l[k], i, faza: i * 0.37, n: 0 })); this.odchodza = true; this.E = null; for (const o of L) { o.poza = () => prowadzi(o.faza); o.q.pali = false; if (o.q.puszka) { o.q.puszka.visible = false; o.pu = o.q.puszka; o.q.puszka = null; } o.q.P.wzrok = null; } for (let t = 0; t < 7.5; ) {
      const dt = yield; t += dt; for (const o of L) { if (t < o.i * 0.7) continue; const P = o.q.P, c = ODEJSCIE[o.n] ?? ODEJSCIE.at(-1), dx = c[0] - P.x, dz = c[1] - P.z; if (hypot(dx, dz) < 1.2 && o.n < ODEJSCIE.length - 1) o.n++; if (P.co !== o.poza) P.robi(o.poza, 0.3); P.ang += wrap(atan2(dz, dx) - P.ang) * (1 - exp(-dt * 4)); const v = 1.15; P.x += cos(P.ang) * v * dt; P.z += sin(P.ang) * v * dt; P.y = max(0, this.g.collision.floor(P.x, P.z, 0.3, 0.4)); o.faza += (v * dt) / 1.4; o.q.H.staw(P.x + sin(P.ang) * 0.4, P.y, P.z - cos(P.ang) * 0.4, P.ang); o.q.H.krec(v * dt); } const s = [0, 0, 0]; for (const o of L) { s[0] += o.q.P.x / 3; s[2] += o.q.P.z / 3; } this.patrz = [s[0], 1.3, s[2]]; if (t > 2 && (this.we.a || this.mysz.klik)) break;
    }
    this.patrz = null; yield* this.mrok(1); for (const o of L) if (o.pu) o.q.puszka = o.pu; this.zapisz({ stan: 'wygrana' }); this.odchodza = false; this.naMiejsca(); this.zajmij(); this.znak(); this.z = this.osoby.D; this.stoje(...ROZMOWA_S); this.widokZOczu = null; yield* this.mrok(0); this.odblokuj('Skatepark Zagroda', 'Brokuły oddały beton'); yield* this.czekaj(3); yield* this.rozmowa(K.PO_WYGRANEJ);
  }
}
