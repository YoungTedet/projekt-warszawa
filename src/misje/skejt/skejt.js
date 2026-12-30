// Gra w S.K.A.T.E. na Zagrodzie: Bolo prowadzi tabelę pięciu skaterów, a Oskar gra z nimi po kolei. Pojawia się po wygonieniu brokułów (misja „wyscig”).
// Zasady: zasady.js, triki: triki.js, siła rywali i poziomy: skaterzy.js, miejsca i trasy: miejsce.js, teksty: kwestie.js, ekran: src/ui/misja-skejt.js. Rywal jeździ na prawdziwej fizyce (film/aktor.js, film/pilot.js). Opis: docs/misje.md.
import * as THREE from 'three';
import { B, nameOf } from '../../player/gamepad.js';
import { portfel, zl } from '../../gracz/portfel.js';
import { gracz } from '../../people/miasto.js';
import { STALI } from '../../people/obsada.js';
import { DEFS, palm } from '../../people/clips.js';
import { boardModel } from '../../skate/rider.js';
import { EkranSkejta } from '../../ui/misja-skejt.js';
import { Aktor } from '../film/aktor.js';
import { Postac } from '../postac.js';
import { Scena, clamp, czasKwestii } from '../scena.js';
import { ANG_H, ANG_R, DESKA, HOST, KURS, KX, KZ, PATRZY, ROZMOWA, RUSZA, RYWAL, STOP, metr, naPasie, startSkejt, trasa } from './miejsce.js';
import { Mecz, RECE, SLOWO, reka } from './zasady.js';
import { RANKING0, Rywal, SKATERZY, nauka, poMeczu, poziom, skater, spodziewany } from './skaterzy.js';
import { jak, klucz, ksztalt, nazwa, popis, zLadowania } from './triki.js';
import * as K from './kwestie.js';

const { abs, exp, hypot, max, min, round, sin } = Math, WCZYTAJ = 95, WIDAC = 130, SLYCHAC = 26, WOLA_CO = 13, CZAS = 25, POZA = 8, los = (t) => t[Math.floor(Math.random() * t.length)];
const NIC = { gest: true, fwd: 0, back: 0, side: 0, crouch: 0 }, ZAPIS = { stan: 'nowa', ranking: RANKING0, mecze: 0, wygrane: 0, pokonani: [], pamiec: {}, znane: {} };
const piesc = (t) => { const P = DEFS.idle.pose((t / 9) % 1), m = abs(sin(t * 5.2)); return { ...P, armR: { to: [0.36, 1.02 + 0.13 * m, 0.1], pole: [-0.4, -0.7, 0.5], handM: palm(1, [1, 0.1, 0], [0, -1, 0]) } }; };

export class Skejt extends Scena {
  constructor(g, { odNowa = false } = {}) {
    super(g, 'skejt', K.IMIE, structuredClone(ZAPIS)); this.odNowa = odNowa; this.zaczepni = { L: 'Bolo' }; this.es = new EkranSkejta(g.hud.root); this.M = null; this.wolaT = 3; this.aktorzy = {}; this.root = new THREE.Group(); this.root.name = 'skejt'; this.root.visible = false; g.scene.add(this.root);
    this.bryly = [HOST, RYWAL].map(([x, z], i) => { const r = 0.24, b = { id: `skejt: ${i}`, y0: 0, y1: 1.8, rings: [[[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, c]) => [x + a, z + c])], zywy: true, off: true }; g.collision.add(b); return b; }); for (const p of [HOST, RYWAL, ROZMOWA]) g.walkers?.post(...p, 0.6);
    this.film = { wejscie: (dt, { pad, mouse }) => { const I = this.g.skate.input; if (pad?.any) I.device = 'pad'; else if (!pad || hypot(...mouse) > 6) I.device = 'klawiatura'; if (pad?.hit(B.A)) this.pominAlboNie(); if (pad?.hit(B.X)) this.docinek(); return NIC; }, key: (k) => this.klawiszRywala(k), kamera: (c, dt) => this.kameraRywala(c, dt), zdarzenie() {} };
  }
  misja(n) { return this.g.misje?.()?.lista.find((m) => m.nazwa === n); }
  get dostepna() { return this.odNowa || !!this.misja('wyscig')?.wygrana; } // najpierw trzeba odbić skatepark
  get wygrana() { return this.zapis.pokonani.length === SKATERZY.length; }
  get wToku() { return !!this.M; }
  get dostepni() { let i = 0; while (i < SKATERZY.length && this.zapis.pokonani.includes(SKATERZY[i].id)) i++; return SKATERZY.slice(0, i + 1); }
  cel() { return null; }
  znak() { const m = this.g.minimap(), on = this.dostepna && !this.wygrana && !this.M; if (!m || this.znakOn === on) return; this.znakOn = on; m.znaki = m.znaki.filter((q) => q.id !== this.nazwa); if (on) m.znaki.push({ id: this.nazwa, x: HOST[0], z: HOST[1], typ: 'deska' }); }
  menu() {
    const Z = this.zapis, p = poziom(Z.ranking); if (!this.dostepna) return { label: 'Gra w S.K.A.T.E.', sub: 'Najpierw odbij Zagrodę z rąk brokułów.', value: 'zamknięta', act: () => true };
    return { label: 'Gra w S.K.A.T.E.', sub: `Poziom ${p.nr}: ${p.nazwa}. Ranking ${Z.ranking}, pokonani ${Z.pokonani.length} z ${SKATERZY.length}. Czeka Bolo na Zagrodzie.`, value: this.M ? 'trwa' : Z.pokonani.length === SKATERZY.length ? 'król Zagrody' : Z.mecze ? 'w toku' : 'nowa', act: () => { const g = this.g; g.skate.menu.close(); if (this.scena || this.M) return; if (g.skate.active) g.toggleBoard(); g.goTo(...startSkejt()); } };
  }

  // ---------- na Zagrodzie ----------
  async osoba(id) { const f = await gracz(STALI[id], this.g.renderer), w = new THREE.Group(); f.mesh.name = `skejt ${id}`; w.add(f.mesh); this.root.add(w); w.visible = false; return { f, w, P: new Postac(f) }; }
  async wczytaj() { const h = (this.host = await this.osoba('bolo')); this.osoby.L = h.P; h.w.visible = true; this.naMiejsce(h, HOST, ANG_H); h.P.robi('idle', 0); const d = boardModel(); d.position.set(...naPasie(-15.95, 3.35).toSpliced(1, 0, 0)); d.rotation.y = 0.9; this.root.add(d); this.deskaL = d; }
  naMiejsce(o, [x, z], ang) { o.P.staw(x, 0, z, ang); o.P.naScene(o.w); }
  widac(o, on) { if (o) { o.w.visible = on; if (o === this.host) this.deskaL.visible = on; } }
  // Rywal: druga postać obok Bola i ten sam człowiek na desce. Dany, Domino i Majka stoją też przy ławkach (misja „wyscig”), więc na czas meczu tamta figura znika.
  *wezwij(S) { let q = null, blad = false; if (S.id === 'bolo') q = this.host; else if (!this.goscie?.[S.id]) { this.osoba(S.kto).then((o) => { (this.goscie ??= {})[S.id] = o; }).catch((e) => { console.warn('S.K.A.T.E.:', e.message); blad = true; }); for (let t = 0; !this.goscie?.[S.id] && !blad && t < 15; ) t += yield; } q ??= this.goscie?.[S.id]; if (!q) return null; this.osoby[S.litera] = q.P; if (S.id !== 'bolo') this.naMiejsce(q, RYWAL, ANG_R); q.P.robi('idle', 0); this.widac(q, true); this.obok(S, false); return q; }
  obok(S, on) { this.misja('wyscig')?.l?.[S.litera]?.widac?.(on); }
  krok(dt, me, deska) {
    this.podpowiedz = null; if (!this.dostepna) return; this.znak(); const d = hypot(me.x - HOST[0], me.z - HOST[1]); if (d < WCZYTAJ && !this.praca) this.praca = this.wczytaj().then(() => { this.gotowy = true; }).catch((e) => { console.warn('S.K.A.T.E.:', e.message); setTimeout(() => { this.praca = null; }, 8000); });
    if (!this.gotowy) return; const M = this.M; this.root.visible = !!M || d < WIDAC; this.bryly[0].off = !this.root.visible || !this.host.w.visible; this.bryly[1].off = !M || M.on === this.host || !M.on.w.visible; if (!this.root.visible) return;
    if (M) this.gra(dt, me, deska); const H = this.host.P, oczy = [me.x, me.y + 1.6, me.z]; if (!M) H.wzrok = d < 14 ? oczy : null; this.mowiT = (this.mowiT ?? 0) - dt; if (this.mowiT <= 0) for (const k in this.osoby) this.osoby[k].mowi = 0; this.zyja(dt);
    if (M || this.scena) return; if (d < SLYCHAC && d > 4 && !this.zapis.mecze && (this.wolaT -= dt) < 0) { this.wolaT = WOLA_CO; this.dymek(los(K.WOLA)); } if (!(deska && me.v > 1.5) && abs(me.y) < 1 && d < 2.8) this.podpowiedz = 'Bolo';
  }
  zyja(dt) { for (const o of [this.host, ...Object.values(this.goscie ?? {})]) if (o.w.visible) { o.P.krok(dt); o.P.naScene(o.w); } }
  dymek(q, gdzie = null) { const p = this.osoby[q.kto], dur = czasKwestii(q.tekst) + 0.4; this.mowiT = dur; if (p) p.mowi = 1; this.g.captions()?.bubbles.say({ key: 'skejt', group: 'skejt', kto: K.IMIE[q.kto], tekst: q.tekst, mood: 'krzyk', dur, src: gdzie ?? (() => { const [x, y, z] = p.oczy(); return { x, y, z, top: y + 0.24 }; }) }); }
  schowaj(on) { this.ukryty = on; if (this.gotowy) { this.root.visible = !on; this.bryly[0].off = on; } } // wyścig z Oliwierem jedzie przez skatepark
  zagadaj() { if (!this.podpowiedz || this.scena || this.M || !this.g.body.gotowe) return false; this.podpowiedz = null; return this.wejdz(this.uBola()); }
  wejdz(gen) { this.osoby.L.wzrok = null; return this.zacznij(gen, { z: this.osoby.L, stoi: ROZMOWA, deska: { x: DESKA[0], z: DESKA[1], dir: KURS } }); }
  ruch(dt) { this.zyja(dt); }
  poScenie() { this.es.pokaz(false); this.es.poziom(null); const R = this.rusza; this.rusza = null; if (R) return this.start(R); if (!this.M) this.sprzataj(); }
  sprzataj() { for (const id in this.goscie ?? {}) { this.widac(this.goscie[id], false); this.obok(skater(id), true); } this.widac(this.host, true); this.znak(); }

  // ---------- rozmowy ----------
  *uBola() {
    yield* this.czekaj(0.4); if (this.zapis.stan === 'nowa') { yield* this.rozmowa(K.POCZATEK); yield* this.rozmowa(K.PYTA_ZASADY); if ((yield* this.wybor(['Przypomnij.', 'Znam. Gramy.'], 1, this.ostatnia)) === 0) yield* this.rozmowa(K.ZASADY); this.zapisz({ stan: 'gra' }); } yield* this.kogo();
  }
  szansa(S) { return round(spodziewany(this.zapis.ranking, S.ranking) * 100); }
  *kogo() {
    for (;;) {
      this.z = this.osoby.L; yield* this.kwestia(los(K.KOGO)); const D = this.dostepni, l = [...D.map((S) => `${S.imie}, ranking ${S.ranking}, twoje szanse ${this.szansa(S)}%${this.zapis.pokonani.includes(S.id) ? '' : `. ${S.opis}`}`), 'Przypomnij zasady', 'Na razie odpuszczam'], n = yield* this.wybor(l, l.length - 1, this.ostatnia);
      if (n === l.length - 1) return yield* this.kwestia(K.NARAZIE); if (n === l.length - 2) { yield* this.rozmowa(K.ZASADY); continue; } if (yield* this.przed(D[n])) return;
    }
  }
  // Zaczepka, stawka i kto zaczyna. Oddaje true, gdy mecz rusza.
  *przed(S) {
    if (S.id === 'bolo') yield* this.rozmowa(K.ZMIANA); else { yield* this.mrok(1, 0.25); if (!(yield* this.wezwij(S))) { yield* this.mrok(0); return false; } this.z = this.osoby[S.litera]; this.widokZOczu = null; yield* this.mrok(0, 0.25); } this.osoby[S.litera] ??= this.host.P; this.z = this.osoby[S.litera];
    const p = this.zapis.pamiec[S.id], nastroj = (yield* this.rozmowa(p ? [...K.ZNOWU[S.id], K.PRZED[S.id][1]] : K.PRZED[S.id])) ?? 'luz', O = [{ ile: 5, zl: 0, t: 'Pełne S.K.A.T.E. za honor' }, { ile: 5, zl: 50, t: 'Pełne S.K.A.T.E. o 50 zł' }, { ile: 3, zl: 0, t: 'Szybkie S.K.A. za honor (trzy litery)' }, { ile: 3, zl: 20, t: 'Szybkie S.K.A. o 20 zł' }].filter((o) => portfel.stac(o.zl)), st = O[yield* this.wybor(O.map((o) => o.t), 0, { kto: S.litera, tekst: 'Jak gramy?' })];
    const R = new Rywal(skater(S.id), { pamiec: p, nastroj, proste: this.proste, znane: this.zapis.znane }); let kto = 0;
    while (!kto) { const ja = RECE[yield* this.wybor(RECE.map((r) => K.RECE_NAZWY[r]), 0, { kto: S.litera, tekst: 'Kamień, papier, nożyce. Kto wygra, ten zaczyna.' })], on = R.reka(); this.z.robi(piesc, 0.15); this.ja.robi(piesc, 0.15); yield* this.czekaj(1.1); kto = reka(ja, on); this.z.robi('idle', 0.2); this.ja.robi('listen', 0.2); yield* this.kwestia({ kto: S.litera, tekst: `${K.RECE_NAZWY[on]}. ${los(K.MAL_MA_RAC[!kto ? 'remis' : kto > 0 ? 'ja' : 'on'])}`, klip: 'talk' }); }
    if (st.zl) portfel.wydaj(st.zl, `S.K.A.T.E.: stawka, ${S.imie}`); this.rusza = { S, R, ile: st.ile, stawka: st.zl, zaczyna: kto > 0 ? 'ja' : 'on' }; yield* this.mrok(1); return true;
  }
  get proste() { const S = this.g.skate; return S.set.scheme === 'proste' && S.input.device !== 'pad'; }

  // ---------- mecz ----------
  start({ S, R, ile, stawka, zaczyna }) {
    const K_ = this.g.skate, on = S.id === 'bolo' ? this.host : this.goscie[S.id]; this.M = { S, R, on, ile, stawka, gra: new Mecz(zaczyna, ile), faza: 'pauza', t: 0, za: 0.05, stracone: [], docinek: true }; this.aktorzy[S.id] ??= new Aktor(this.g, on.f.blizniak(), S.kolor); this.znak(); this.misja('wyscig')?.zajmij();
    this.zdarzenie = K_.event; K_.event = (t, d) => { this.zdarzenie.call(K_, t, d); this.naDesce(t, d ?? {}); }; this.es.pokaz(true); this.tylkoMy(true); this.tablica(); this.dalej();
  }
  tylkoMy(on) { const B = this.g.captions()?.bubbles; if (B) { B.tylko = on ? 'skejt' : null; if (on) B.clear(); } } // rozmowy przechodniów zasłaniałyby litery
  tablica() { const M = this.M, k = M.gra.koniec ? null : M.gra.teraz, L = M.gra.litery; this.es.tablica([{ imie: 'Oskar', litery: L.ja, on: k === 'ja' }, { imie: M.S.imie, litery: L.on, on: k === 'on' }], M.ile); }
  naDeske(x, z, dir) { const g = this.g, S = g.skate; if (!S.active) { g.goTo(x, z); S.hop = true; g.toggleBoard(); } if (!S.active) return false; S.skater.place(x, z, dir); S.input.reset(); S.cam.reset(S.skater); S.oczy.reset(S.skater); return true; }
  oddajFilm() { const S = this.g.skate; if (S.film === this.film) { S.film = null; this.g.controls.film = null; S.apply(); } }
  dalej() { const M = this.M; if (M.gra.koniec) return this.zakoncz(); M.t = 0; this.tablica(); if (M.gra.teraz === 'on') this.jedzieOn(); else this.jedzieJa(); }
  pauza(s) { this.M.faza = 'pauza'; this.M.t = 0; this.M.za = s; this.tablica(); }
  gra(dt, me, deska) {
    const M = this.M, S = this.g.skate; if (S.menu.open) return; M.t += dt; if (M.faza === 'pauza') { if (S.film === this.film) this.aktorzy[M.S.id].krok(dt); if (M.t > M.za) this.dalej(); return; }
    if (M.faza === 'on') return this.graOn(dt); this.graJa(dt, me, deska);
  }

  // Próba rywala: kamera z boku, można ją pominąć.
  jedzieOn() {
    const M = this.M, S = this.g.skate, ust = M.gra.faza === 'ustawia', t = ust ? M.R.wybiera(M.gra.uzyte) : M.gra.trik, A = this.aktorzy[M.S.id]; this.naDeske(...PATRZY, KURS - Math.PI / 2); S.spot = null; S.film = this.film; this.g.controls.film = this.film; this.widac(M.on, false); if (M.on === this.host) this.deskaL.visible = true;
    M.trik = t; M.wynik = null; M.pomin = false; M.faza = 'on'; M.kam = null; this.es.patrzy(true); A.ustaw(trasa(t, { tempo: M.S.tempo })); A.jedz(); M.po = 0; this.es.stan(nazwa(t), ust ? `${M.S.imie} ustawia` : M.gra.proba > 1 ? `${M.S.imie} powtarza, ostatnia próba` : `${M.S.imie} powtarza`);
  }
  rozstrzygnij() { const M = this.M, P = this.aktorzy[M.S.id].pilot; if (M.wynik !== null) return; M.wynik = M.R.probuje(M.trik, { litery: M.gra.litery.on, powtarza: M.gra.faza === 'powtarza' }); const q = P.trasa.triki[0]; if (!M.wynik) Object.assign(q, trasa(M.trik, { ok: false }).triki[0]); }
  graOn(dt) {
    const M = this.M, A = this.aktorzy[M.S.id], P = A.pilot; A.krok(dt); if (P.trik && P.m > P.trasa.triki[0].s - 3.2) this.rozstrzygnij(); const po = A.gleba || P.nr > 0 || P.faza === 'dol';
    this.es.klawisze([[this.przycisk(B.A, 'Spacja'), 'pomiń'], ...(M.docinek && M.wynik === null ? [[this.przycisk(B.X, 'E'), 'docinek (raz na mecz)']] : [])]);
    if (M.pomin) { this.rozstrzygnij(); return this.poOn(0.9); } if (po && M.wynik !== null) return this.poOn(A.gleba ? 2 : 1.7); if (M.t > 14) { M.wynik = false; this.poOn(0.6); }
  }
  poOn(s) {
    const M = this.M, t = M.trik, ok = M.wynik, r = M.gra.wynik(ok, t), I = M.S.imie, G = K.GRA[M.S.id]; this.es.klawisze(null); if (r === 'litera' || r === 'koniec') M.stracone.push(t);
    const [a, b, c] = { ustawiony: [nazwa(t), 'Teraz ty. Powtórz to.', ''], powtorzony: [`${I} powtarza`, 'Ustawiasz dalej.', 'zle'], pudlo: [`${I} nie trafia`, 'Teraz ty ustawiasz.', 'dobrze'], jeszcze: ['Pudło', `${I} ma jeszcze jedną próbę.`, 'dobrze'], litera: [`Litera ${SLOWO[M.gra.litery.on - 1]}: ${I}`, 'Ustawiasz dalej.', 'dobrze'], koniec: [`Wygrywasz: ${I} ma całe słowo`, '', 'dobrze'] }[r]; this.es.stan(a, b, c); this.dzwiek(ok ? 'traf' : 'gleba'); const A = this.aktorzy[M.S.id].s; if (Math.random() < 0.7) this.dymek({ kto: M.S.litera, tekst: los(ok ? G.trafil : G.spadl) }, () => ({ x: A.x, y: A.y + 1.7, z: A.z, top: A.y + 1.95 })); this.pauza(s);
  }
  klawiszRywala(k) { if (k === 'Space') this.pominAlboNie(); else if (k === 'KeyE') this.docinek(); return k !== 'KeyM' && k !== 'KeyN'; }
  pominAlboNie() { const M = this.M; if (!M) return; if (M.faza === 'on') M.pomin = true; else if (M.faza === 'pauza') M.za = min(M.za, M.t + 0.05); }
  docinek() { const M = this.M; if (!M?.docinek || M.faza !== 'on' || M.wynik !== null) return; M.docinek = false; const ok = M.R.docinek(), A = this.aktorzy[M.S.id].s; this.es.stan(`„${los(K.DOCINKI)}”`, ok ? `${M.S.imie} się rozprasza` : `Na to ${M.S.imie} nie reaguje`, ok ? 'dobrze' : 'zle'); this.dymek({ kto: M.S.litera, tekst: los(K.PO_DOCINKU[ok ? 'tak' : 'nie']) }, () => ({ x: A.x, y: A.y + 1.7, z: A.z, top: A.y + 1.95 })); }
  przycisk(i, k) { return this.g.skate.input.device === 'pad' ? nameOf(this.g.controls.pad.kind, i) : k; }
  // Wózek kamerowy: jedzie bokiem przy betonie, nisko, odrobinę przed skaterem.
  kameraRywala(c, dt) {
    const M = this.M, A = M && this.aktorzy[M.S.id].s; if (!A) return; const u = clamp(metr(A.x, A.z) + 0.6, RUSZA + 1, STOP + 1), [x, z] = naPasie(u + 0.9, -4.3), cel = [A.x + KX * 0.35, A.y * 0.55 + 0.85, A.z + KZ * 0.35], V = (M.kam ??= { p: [x, 1.15, z], c: cel }), k = 1 - exp(-dt * 7); [x, 1.15, z].forEach((v, i) => { V.p[i] += (v - V.p[i]) * k; V.c[i] += (cel[i] - V.c[i]) * (1 - exp(-dt * 12)); });
    c.position.set(...V.p); c.up.set(0, 1, 0); c.rotation.order = 'YXZ'; c.lookAt(...V.c); const C = this.g.controls; C.yaw = c.rotation.y; C.pitch = c.rotation.x; if (abs(c.fov - 47) > 0.05) { c.fov = 47; c.updateProjectionMatrix(); }
  }

  // Próba gracza: zwykłe sterowanie, start z początku pasa.
  jedzieJa() {
    const M = this.M, S = this.g.skate, g = M.gra, t = g.faza === 'powtarza' ? g.trik : null; this.oddajFilm(); this.es.patrzy(false); this.aktorzy[M.S.id].schowaj(); this.widac(M.on, true); if (M.on !== this.host) this.widac(this.host, true); M.on.P.robi('idle', 0.2); M.trik = t; M.faza = 'ja'; M.t = 0; M.wybil = false; M.cofnij = 0; M.ollie = false; M.poza = 0;
    this.staw(); if (t) this.es.stan(nazwa(t), g.prob > 1 ? (g.proba > 1 ? 'Ostatnia próba' : 'Powtórz. Masz dwie próby.') : 'Powtórz'); else this.es.stan('Ustaw trik', `${M.S.imie} będzie musiał${M.S.id === 'majka' ? 'a' : ''} go powtórzyć`);
  }
  staw() {
    const M = this.M, S = this.g.skate, t = M.trik, [x, z] = naPasie(RUSZA); if (!this.naDeske(x, z, KURS)) return; S.goSpot({ id: 'skejt', karta: () => this.karta(), start: [x, z, KURS] }); S.ui.call('', '', 'small'); M.wybil = false; M.cofnij = 0; if (t?.sw) S.skater.switched = !S.skater.switched; S.card();
  }
  // Karta z rysunkiem gestu po lewej (session.js pyta o nią przy każdej zmianie urządzenia).
  karta() { const M = this.M, S = this.g.skate, t = M?.trik, L = S.lab(); if (!M) return null; if (t) return { tytul: nazwa(t), tekst: jak(t, L, S.feetSide()), ksztalt: ksztalt(t), stopka: `Od nowa przed wybiciem: ${L.back}` }; const l = [...M.gra.uzyte]; return { tytul: 'Twój trik', tekst: `Dowolny z płaskiego, każdy tylko raz.${l.length ? ` Już były: ${M.gra.historia.filter((h) => h.faza === 'ustawia' && h.ok).slice(-6).map((h) => popis(nazwa(h.trik))).join(', ')}.` : ''}`, ksztalt: null, stopka: `Od nowa przed wybiciem: ${L.back}` }; }
  naDesce(typ, d) {
    const M = this.M; if (!M || M.faza !== 'ja' || M.stawia) return; if (typ === 'pop') { M.wybil = true; return; }
    if (typ === 'wrocil') { if (M.wybil && !M.cofnij) return this.poJa(false, 'Powrót po wybiciu to pudło.'); if (M.trik?.sw) this.g.skate.skater.switched = !this.g.skate.skater.switched; M.wybil = false; return; }
    if (typ === 'bail') { if (M.cofnij) return; if (!M.wybil) { M.cofnij = 1.5; return this.es.stan('Jeszcze przed trikiem', 'To się nie liczy. Od nowa.'); } return this.poJa(false); }
    if (typ !== 'land' || M.cofnij) return; const r = zLadowania(d), t = M.trik; if (r.nie) { M.wybil = false; if (r.nie !== 'nic') this.odNowaProba({ rampa: 'Rampa się nie liczy', slizg: 'Ślizgi się nie liczą', cyrk: 'To już cyrk, nie S.K.A.T.E.' }[r.nie], 'Tylko jeden trik z płaskiego. Od nowa.'); return; }
    const k = klucz(r.trik), T = klucz(t ?? r.trik); if (t && k === T) return this.poJa(true); if (!t) { if (M.gra.byl(r.trik)) return this.odNowaProba(`${nazwa(r.trik)} już był`, 'Ustaw coś innego.'); M.trik = r.trik; return this.poJa(true); }
    if (!r.trik.flip && !r.trik.half && !M.ollie) { M.ollie = true; return this.odNowaProba('Samo ollie', 'Raz ci to daruję. Jeszcze raz.'); } this.poJa(false, `To był ${popis(nazwa(r.trik))}.`);
  }
  odNowaProba(t, pod) { this.es.stan(t, pod, 'zle'); this.M.cofnij = 1.3; }
  graJa(dt, me, deska) {
    const M = this.M, S = this.g.skate; if (!deska || !S.active) { if (M.cofnij) { M.cofnij = 0; return this.jedzieJa(); } M.poza += dt; this.es.stan('Wróć na deskę', `Walkower za ${Math.ceil(POZA - M.poza)} s`, 'zle'); if (M.poza > POZA) { M.walkower = true; M.gra.poddaj('ja'); this.zakoncz(); } return; } if (M.poza) { M.poza = 0; return this.jedzieJa(); }
    if (S.spot?.id !== 'skejt' || hypot(me.x - HOST[0], me.z - HOST[1]) > 70) { M.walkower = true; M.gra.poddaj('ja'); return this.zakoncz(); } // inne wyzwanie z menu albo podróż z Map
    if (M.cofnij) { M.cofnij -= dt; if (M.cofnij <= 0) { M.cofnij = 0; this.staw(); this.es.stan(M.trik ? nazwa(M.trik) : 'Ustaw trik', M.trik ? 'Powtórz' : ''); } return; }
    if (!M.wybil && S.skater.state === 'roll' && metr(me.x, me.z) > STOP + 3.5) return this.odNowaProba('Koniec betonu', 'Od nowa.'); const z = CZAS - M.t; if (z < 6 && !M.wybil) this.es.stan(M.trik ? nazwa(M.trik) : 'Ustaw trik', `Zostało ${Math.max(0, Math.ceil(z))} s`, 'zle'); if (z <= 0 && S.skater.state === 'roll') this.poJa(false, 'Koniec czasu.');
  }
  poJa(ok, czemu = '') {
    const M = this.M, t = M.trik, ust = M.gra.faza === 'ustawia'; if (t) { const Z = this.zapis.znane, k = klucz(t), [n, u] = Z[k] ?? [0, 0]; Z[k] = [min(20, n + 1), min(20, u + ok)]; this.zapisz(); } const r = M.gra.wynik(ok, t ?? undefined), I = M.S.imie, G = K.GRA[M.S.id], P = M.on.P;
    const [a, b, c] = { ustawiony: [nazwa(t ?? { flip: null, half: 0 }), `${I} musi to powtórzyć.`, 'dobrze'], powtorzony: ['Powtórzone', `${I} ustawia dalej.`, 'dobrze'], pudlo: ['Pudło', `${czemu ? `${czemu} ` : ''}Teraz ustawia ${I}.`, 'zle'], jeszcze: ['Pudło', `${czemu ? `${czemu} ` : ''}Masz jeszcze jedną próbę.`, 'zle'], litera: [`Masz literę ${SLOWO[M.gra.litery.ja - 1]}`, `${czemu ? `${czemu} ` : ''}${I} ustawia dalej.`, 'zle'], koniec: ['Masz całe słowo', `${czemu ? `${czemu} ` : ''}${I} wygrywa.`, 'zle'] }[r];
    this.es.stan(a, b, c); this.dzwiek(ok ? 'traf' : r === 'litera' || r === 'koniec' ? 'litera' : 'gleba'); P.nastroj = ok ? null : 'smiech'; P.robi(ok ? 'shrug' : 'laugh', 0.3); if (r === 'litera' || (ok && Math.random() < 0.6)) this.dymek({ kto: M.S.litera, tekst: los(ok ? G.tyTrafiles : G.litera) }); if (ust && !ok) M.trik = null; this.pauza(ok ? 1.9 : 2.1);
  }
  dzwiek(co) { const S = this.g.sound, to = { to: S.bus?.deska }; if (!S.ctx) return; if (co === 'traf') [880, 1320].forEach((f, i) => S.hit(f, 0.14, 0.32, 9, 'bandpass', { ...to, delay: i * 0.07 })); else if (co === 'litera') [420, 300].forEach((f, i) => S.hit(f, 0.22, 0.42, 7, 'bandpass', { ...to, delay: i * 0.12 })); else S.hit(260, 0.16, 0.3, 4, 'bandpass', to); }

  // ---------- koniec ----------
  koniecGry() { const S = this.g.skate; this.tylkoMy(false); this.oddajFilm(); if (this.zdarzenie) { S.event = this.zdarzenie; this.zdarzenie = null; } if (S.spot?.id === 'skejt') S.spot = null; if (S.active) { S.ui.call('', '', 'small'); S.card(); } for (const k in this.aktorzy) this.aktorzy[k].schowaj(); this.es.klawisze(null); this.es.pokaz(false); this.widac(this.host, true); if (this.M?.on) { this.widac(this.M.on, true); this.M.on.P.nastroj = null; this.M.on.P.robi('idle', 0); } }
  zakoncz() {
    const M = this.M, w = M.gra.koniec === 'ja', Z = this.zapis, id = M.S.id, p0 = Z.ranking, p1 = poMeczu(p0, M.S.ranking, w, Z.mecze), cale = M.ile === 5, ranking = cale ? p1 : round(p0 + (p1 - p0) / 2), nowy = w && cale && !Z.pokonani.includes(id); // szybka gra waży połowę i nie zalicza rywala
    this.zapisz({ ranking, mecze: Z.mecze + 1, wygrane: Z.wygrane + w, pokonani: nowy ? [...Z.pokonani, id] : Z.pokonani, pamiec: { ...Z.pamiec, [id]: nauka(Z.pamiec[id], w, w ? M.stracone : []) } }); if (w && M.stawka) portfel.dodaj(M.stawka * 2, `S.K.A.T.E.: wygrana, ${M.S.imie}`); if (nowy) portfel.raz(`skejt-${id}`, M.S.nagroda, `S.K.A.T.E.: ${M.S.imie} po raz pierwszy`);
    this.koniecGry(); this.M = null; this.misja('wyscig')?.zajmij(); this.naDeske(...PATRZY, KURS); this.ekran.ciemno(1); if (!this.wejdz(this.poMeczu(M, w, nowy, p0, ranking))) { this.ekran.ciemno(0); this.sprzataj(); }
  }
  *poMeczu(M, w, nowy, p0, p1) {
    this.od = null; const S = M.S, a = poziom(p0), b = poziom(p1); this.z = this.osoby[S.litera]; this.widokZOczu = null; yield; yield* this.mrok(0); this.es.pokaz(true); this.g.hud.root.classList.remove('gra-skejt'); const zysk = (w ? M.stawka : 0) + (nowy ? S.nagroda : 0);
    this.es.poziom({ tytul: b.nr > a.nr ? `Nowy poziom ${b.nr}: ${b.nazwa}` : `Poziom ${b.nr}: ${b.nazwa}`, od: b.nr === a.nr ? a.k : b.nr > a.nr ? 0 : 1, k: b.k, opis: `Ranking ${p1} (${p1 >= p0 ? '+' : '−'}${abs(p1 - p0)})${b.do ? `, następny poziom od ${b.do}` : ''}${zysk ? `. Zarobek ${zl(zysk)}` : !w && M.stawka ? `. Strata ${zl(M.stawka)}` : ''}` });
    yield* this.rozmowa(M.walkower ? K.WALKOWER : w ? K.WYGRANA[S.id] : K.PRZEGRANA[S.id]); if (nowy) { if (this.wygrana) { this.odblokuj('Król Zagrody', 'Cała tabela pokonana'); yield* this.rozmowa(K.KROL); } else yield* this.rozmowa(K.NASTEPNY(K.AWANS[S.id])); } this.es.poziom(null); this.es.pokaz(false);
    const l = ['Rewanż', 'Ktoś inny', 'Na dziś starczy'], n = yield* this.wybor(l, 2, { kto: S.litera, tekst: 'To co teraz?' }); if (n === 0 && (yield* this.przed(S))) return; if (n === 1) { yield* this.mrok(1, 0.2); for (const id in this.goscie ?? {}) { this.widac(this.goscie[id], false); this.obok(skater(id), true); } this.z = this.osoby.L; this.widokZOczu = null; yield* this.mrok(0, 0.2); yield* this.kogo(); }
  }
}
