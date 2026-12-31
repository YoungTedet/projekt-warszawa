// Gra w S.K.A.T.E. na spotach: Bolo z Zagrody prowadzi ranking i mówi, gdzie kto jeździ, a mecze gra się u siedmiu skaterów, każdy na swoim spocie (SPOTY w miejsce.js). Pojawiają się po wygonieniu brokułów (misja „wyscig”).
// Zasady: zasady.js, zadania i linie: triki.js, siła rywali: skaterzy.js, spoty i trasy: miejsce.js, teksty: kwestie.js, ekran: src/ui/misja-skejt.js, ranking całej gry: src/gracz/ranking.js. Rywal jeździ na prawdziwej fizyce (film/aktor.js, film/pilot.js). Opis: docs/misje.md.
import * as THREE from 'three';
import { B, nameOf } from '../../player/gamepad.js';
import { portfel, zl } from '../../gracz/portfel.js';
import { poziom, ranking, spodziewany } from '../../gracz/ranking.js';
import { gracz } from '../../people/miasto.js';
import { STALI } from '../../people/obsada.js';
import { DEFS, palm } from '../../people/clips.js';
import { boardModel } from '../../skate/rider.js';
import { EkranSkejta } from '../../ui/misja-skejt.js';
import { Aktor } from '../film/aktor.js';
import { naDeske } from '../na-deske.js';
import { Postac } from '../postac.js';
import { slupki } from '../wyscig/slupki.js';
import { Scena, czasKwestii } from '../scena.js';
import { startLinii } from '../linie/zadania.js';
import { ANG_H, DESKA, DESKA_BOLA, HOST, ROZMOWA, SPOTY, startSkejt, startSpotu, trasa, uklad } from './miejsce.js';
import { Mecz, RECE, SLOWO, reka } from './zasady.js';
import { Kamera, UJECIA, dobre, kawalki, ustalPlan, widac, zwolnienie } from './ujecia.js';
import { Rywal, SKATERZY, cechy, nauka } from './skaterzy.js';
import { jak, klucz, ksztalt, lista, nazwa, pasuje, popis, samoOllie, zLadowania } from './triki.js';
import * as K from './kwestie.js';

const calmMotion = matchMedia('(prefers-reduced-motion: reduce)').matches, { abs, exp, hypot, max, min, round, sin } = Math, WCZYTAJ = 95, WIDAC = 130, SLYCHAC = 26, WOLA_CO = 13, CZAS = 32, POZA = 8, DALEJ = 2.2, los = (t) => t[Math.floor(Math.random() * t.length)];
const NIC = { gest: true, fwd: 0, back: 0, side: 0, crouch: 0 }, ZAPIS = { stan: 'nowa', mecze: 0, wygrane: 0, pokonani: [], pamiec: {}, znane: {}, szukam: null, wersja: 0 }, WERSJA = 2;
const piesc = (t) => { const P = DEFS.idle.pose((t / 9) % 1), m = abs(sin(t * 5.2)); return { ...P, armR: { to: [0.36, 1.02 + 0.13 * m, 0.1], pole: [-0.4, -0.7, 0.5], handM: palm(1, [1, 0.1, 0], [0, -1, 0]) } }; };

export class Skejt extends Scena {
  constructor(g, { odNowa = false } = {}) {
    super(g, 'skejt', K.IMIE, structuredClone(ZAPIS)); if (this.zapis.wersja !== WERSJA) this.zapisz({ ...structuredClone(ZAPIS), wersja: WERSJA }); /* pierwsza wersja grała tylko na płaskim, więc jej zwycięstwa się nie liczą, a ranking przejmuje ranking.js */
    this.odNowa = odNowa; this.zaczepni = { L: 'Bolo', ...Object.fromEntries(SKATERZY.map((S) => [S.litera, S.imie])) }; this.uIgly = startLinii('igla'); this.es = new EkranSkejta(g.hud.root); this.M = null; this.turniej = null; /* id spotu, na którym trwa turniej: jego skater znika, a pozostali nie zaczepiają */ this.wolaT = 3; this.rankT = 2; this.aktorzy = {}; this.root = new THREE.Group(); this.root.name = 'skejt'; g.scene.add(this.root);
    // Wszyscy, do których można podejść: Bolo i po jednym skaterze na spot.
    this.ludzie = [{ id: 'bolo', kto: 'bolo', litera: 'L', imie: 'Bolo', stoi: HOST, rozmowa: ROZMOWA, ang: ANG_H, deska: { x: DESKA[0], z: DESKA[1], dir: 0 } }, ...SKATERZY.map((S) => { const P = SPOTY[S.spot]; return { id: S.id, kto: S.kto, litera: S.litera, imie: S.imie, S, stoi: P.stoi, rozmowa: P.rozmowa, ang: P.ang, deska: { x: P.deska[0], z: P.deska[1], dir: P.kurs } }; })];
    for (const o of this.ludzie) { const [x, z] = o.stoi, r = 0.24; o.bryla = { id: `skejt: ${o.id}`, y0: 0, y1: 1.8, rings: [[[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, c]) => [x + a, z + c])], zywy: true, off: true }; g.collision.add(o.bryla); g.walkers?.post(...o.stoi, 0.6); g.walkers?.post(...o.rozmowa, 0.6); }
    this.film = { zBoku: true, wejscie: (dt, { pad, mouse }) => { const I = this.g.skate.input; if (pad?.any) I.device = 'pad'; else if (!pad || hypot(...mouse) > 6) I.device = 'klawiatura'; if (pad?.hit(B.A)) this.pominAlboNie(); if (pad?.hit(B.X)) this.docinek(); return NIC; }, key: (k) => this.klawiszRywala(k), kamera: (c, dt) => this.kameraRywala(c, dt), zdarzenie() {} };
  }
  misja(n) { return this.g.misje?.()?.lista.find((m) => m.nazwa === n); }
  get dostepna() { return this.odNowa || !!this.misja('wyscig')?.wygrana; } // najpierw trzeba odbić skatepark
  get wygrana() { return SKATERZY.every((S) => this.zapis.pokonani.includes(S.id)); }
  get wToku() { return !!this.M; }
  get mecz() { return !!this.M; }
  pokonany(id) { return this.zapis.pokonani.includes(id); }
  cel() { const o = this.zapis.szukam && !this.M && this.ludzie.find((q) => q.id === this.zapis.szukam); return o ? { x: o.stoi[0], z: o.stoi[1], trasa: true, nazwa: `S.K.A.T.E.: ${o.imie}` } : null; }
  // Znaki deski: Bolo, dopóki się z nim nie rozmawiało, i niepokonani skaterzy.
  znaki() { const m = this.g.minimap(), l = this.dostepna && !this.M && !this.turniej ? this.ludzie.filter((o) => (o.S ? !this.pokonany(o.id) : this.zapis.stan === 'nowa')) : [], blizej = this.kolejny?.id, k = l.map((o) => o.id).join() + blizej; if (!m || this.znakiK === k) return; this.znakiK = k; m.znaki = m.znaki.filter((q) => q.id !== this.nazwa).concat(l.map((o) => ({ id: this.nazwa, x: o.stoi[0], z: o.stoi[1], typ: 'skejt', blisko: !!o.S && o.id !== blizej }))); }
  get kolejny() { return SKATERZY.find((q) => !this.pokonany(q.id) && ranking.elo >= q.od) ?? SKATERZY.find((q) => !this.pokonany(q.id)); } // z kim teraz: najsłabszy niepokonany, który już zagra
  menu() {
    const p = poziom(ranking.elo); if (!this.dostepna) return { label: 'Gra w S.K.A.T.E.', sub: 'Najpierw odbij Zagrodę z rąk brokułów.', value: 'zamknięta', act: () => true }; const S = this.zapis.stan === 'nowa' ? null : this.kolejny ?? SKATERZY.at(-1);
    return { label: 'Gra w S.K.A.T.E.', sub: S ? `${S.imie}: ${SPOTY[S.spot].nazwa}. Poziom ${p.nr}: ${p.nazwa}, ranking ${ranking.elo}.` : 'Bolo czeka na Zagrodzie z tabelą skaterów.', value: this.M ? 'trwa' : this.wygrana ? 'wszyscy pokonani' : this.zapis.mecze ? `pokonani: ${this.zapis.pokonani.length} z ${SKATERZY.length}` : 'nowa', act: () => { const g = this.g; g.skate.menu.close(); if (this.scena || this.M) return; if (g.skate.active) g.toggleBoard(); g.goTo(...(S ? startSpotu(S.spot) : startSkejt())); } };
  }

  // ---------- w mieście ----------
  async wczytaj(o) { const f = await gracz(STALI[o.kto], this.g.renderer), w = (o.w = new THREE.Group()); f.mesh.name = `skejt ${o.id}`; w.add(f.mesh); this.root.add(w); o.f = f; o.P = this.osoby[o.litera] = new Postac(f); o.P.staw(o.stoi[0], 0, o.stoi[1], o.ang); o.P.naScene(w); o.P.robi('idle', 0); if (!o.S) { const d = (o.d = boardModel()); d.position.set(DESKA_BOLA[0], 0, DESKA_BOLA[1]); d.rotation.y = 0.9; this.root.add(d); } o.gotowy = true; }
  widac(o, on) { if (o?.w) { o.w.visible = on; if (o.d) o.d.visible = on; } }
  // Dany i Majka stoją też przy ławkach na Zagrodzie (misja „wyscig”). Odkąd grają na swoich spotach, tamtych figur nie widać poza sceną tamtej misji.
  obok(on) { const l = this.misja('wyscig')?.l; for (const S of SKATERZY) l?.[S.litera]?.widac?.(on); }
  krok(dt, me, deska) {
    this.podpowiedz = null; if ((this.rankT -= dt) < 0) { this.rankT = 3; this.policzMisje(); } if (!this.dostepna) return; this.znaki(); this.obok(false); const M = this.M; let bliski = null, bd = Infinity;
    for (const o of this.ludzie) {
      const d = (o.dal = hypot(me.x - o.stoi[0], me.z - o.stoi[1])); if (d < WCZYTAJ && !o.praca) o.praca = this.wczytaj(o).catch((e) => { console.warn('S.K.A.T.E.:', e.message); setTimeout(() => { o.praca = null; }, 8000); }); if (!o.gotowy) continue;
      const wid = !(this.ukryty && (!o.S || o.S.spot === 'belka')) && !(this.turniej && o.S?.spot === this.turniej) && !o.jedzie && (d < WIDAC || M?.o === o) && !(o.id === 'igla' && !M && !this.scena && hypot(me.x - this.uIgly[0], me.z - this.uIgly[1]) < d); /* druga Igła prowadzi linię przy granicie */ this.widac(o, wid); o.bryla.off = !wid; if (!wid) continue; if (d < bd) { bd = d; bliski = o; } if (!M) o.P.wzrok = d < 14 ? [me.x, me.y + 1.6, me.z] : null; o.P.krok(dt); o.P.naScene(o.w);
    }
    if (M) this.gra(dt, me, deska); this.mowiT = (this.mowiT ?? 0) - dt; if (this.mowiT <= 0) for (const k in this.osoby) this.osoby[k].mowi = 0; if (this.zapis.szukam && this.ludzie.find((o) => o.id === this.zapis.szukam)?.dal < 9) this.zapisz({ szukam: null });
    if (this.M || this.scena || !bliski || this.turniej) return; if (bd < SLYCHAC && bd > 4 && (bliski.S ? !this.pokonany(bliski.id) : this.zapis.stan === 'nowa') && (this.wolaT -= dt) < 0) { this.wolaT = WOLA_CO; this.dymek({ kto: bliski.litera, tekst: los(K.WOLA[bliski.id]) }); } if (!(deska && me.v > 1.5) && abs(me.y) < 1 && bd < 2.8) { this.podpowiedz = bliski.imie; this.przy = bliski; }
  }
  // Punkty do rankingu za misje i wyzwania zaliczone w całej grze.
  policzMisje() { const m = ranking.miejsce, e = ranking.elo; let Z = {}; try { Z = JSON.parse(localStorage.getItem('warszawa.misje')) ?? {}; } catch { /* brak zapisu */ } const n = ranking.sprawdz(portfel.odebrane, Z); if (n) this.g.skate.ui.toast(`Ranking skaterów: +${ranking.elo - e}, ${n > 1 ? `za ${n} zaliczone rzeczy` : ranking.historia[0].za}. ${ranking.miejsce < m ? `Awans na miejsce ${ranking.miejsce}` : `Miejsce ${ranking.miejsce}`}`); }
  dymek(q, gdzie = null) { const M = this.M, p = M?.S.litera === q.kto ? M.o.P : this.osoby[q.kto], dur = czasKwestii(q.tekst) + 0.4; this.mowiT = dur; if (p) p.mowi = 1; this.g.captions()?.bubbles.say({ key: 'skejt', group: 'skejt', kto: M?.S.litera === q.kto ? M.S.imie : K.IMIE[q.kto], tekst: q.tekst, mood: 'krzyk', dur, src: gdzie ?? (() => { const [x, y, z] = p.oczy(); return { x, y, z, top: y + 0.24 }; }) }); }
  schowaj(on) { this.ukryty = on; const o = this.ludzie[0]; if (o.gotowy) { this.widac(o, !on); o.bryla.off = on; } } // wyścig z Oliwierem jedzie przez skatepark
  zagadaj() { if (!this.podpowiedz || this.scena || this.M || !this.g.body.gotowe) return false; this.podpowiedz = null; const o = this.przy; return this.wejdz(o, o.S ? this.uSkatera(o) : this.uBola()); }
  wejdz(o, gen) { this.przy = o; o.P.wzrok = null; return this.zacznij(gen, { z: o.P, stoi: o.rozmowa, deska: o.deska }); }
  ruch(dt) { for (const o of this.ludzie) if (o.gotowy && o.w.visible) { o.P.krok(dt); o.P.naScene(o.w); } }
  poScenie() { this.es.ranking(null); this.es.poziom(null); this.es.pokaz(false); const R = this.rusza, T = this.naTurniej; this.rusza = this.naTurniej = null; if (R) this.start(R); else if (T) this.misja('turniej')?.zapisy(T); }

  // ---------- rozmowy ----------
  *zasady(kto) { yield* this.rozmowa(K.ZASADY(kto)); }
  *tabela() { this.es.pokaz(true); this.g.hud.root.classList.remove('gra-skejt'); this.es.ranking(ranking.tabela); yield* this.wybor(['Dobra, widzę'], 0, { kto: 'L', tekst: ranking.miejsce === 1 ? 'Pierwszy. Nie wiem, co powiedzieć.' : `Jesteś na miejscu ${ranking.miejsce}. Punkty lecą za mecze i za misje.` }); this.es.ranking(null); this.es.pokaz(false); }
  *uBola() {
    yield* this.czekaj(0.4); if (this.zapis.stan === 'nowa') { yield* this.rozmowa(K.POCZATEK); yield* this.tabela(); this.zapisz({ stan: 'gra' }); } else yield* this.kwestia(los(K.KOGO));
    for (;;) {
      const N = this.kolejny, l = [N && [`Z kim teraz? ${N.imie}, ranking ${ranking.eloInnego(N.id)}`, 'kto'], ['Pokaż wszystkich skaterów', 'lista'], this.misja('turniej') && ['Turnieje', 'turniej'], ['Pokaż tabelę', 'tabela'], ['Przypomnij zasady', 'zasady'], ['Na razie', 'nie']].filter(Boolean), co = l[yield* this.wybor(l.map((q) => q[0]), l.length - 1, this.ostatnia)][1]; let S = co === 'kto' ? N : null;
      if (co === 'lista') { const w = SKATERZY.map((q) => `${q.imie}, ranking ${ranking.eloInnego(q.id)}${this.pokonany(q.id) ? `, pokonan${q.ona ? 'a' : 'y'}` : ranking.elo < q.od ? `, gra od ${q.od}` : ''}`); S = SKATERZY[yield* this.wybor([...w, 'Wróć'], w.length, this.ostatnia)]; if (!S) continue; }
      if (S) { yield* this.rozmowa(K.GDZIE[S.id]); yield* this.kwestia(K.O_NIM(S, cechy(S))); if (ranking.elo < S.od) yield* this.kwestia(K.ZA_NISKO_BOLO(S.imie, S.od)); this.zapisz({ szukam: S.id }); return; }
      if (co === 'turniej') { this.naTurniej = this.ludzie[0]; return; } if (co === 'tabela') yield* this.tabela(); else if (co === 'zasady') yield* this.zasady('L'); else return yield* this.kwestia(K.NARAZIE);
    }
  }
  *uSkatera(o) {
    const { S } = o, P = SPOTY[S.spot]; yield* this.czekaj(0.4); if (ranking.elo < S.od) return yield* this.rozmowa(K.ZA_NISKO[S.id](ranking.elo, S.od)); const p = this.zapis.pamiec[S.id]; if (!p) yield* this.rozmowa(K.SPOT[S.id]);
    for (;;) { const n = yield* this.wybor([`Gramy. Szanse ${round(spodziewany(ranking.elo, ranking.eloInnego(S.id)) * 100)}%`, `Mocne i słabe strony: ${S.imie}`, 'Przypomnij zasady', 'Nie teraz'], 3, this.ostatnia ?? { kto: S.litera, tekst: 'Gramy?' }); if (n === 1) { yield* this.kwestia(K.O_SOBIE(S, cechy(S))); continue; } if (n === 2) { yield* this.zasady(S.litera); yield* this.kwestia({ kto: S.litera, tekst: K.TU[P.id] }); continue; } if (n === 3) return yield* this.kwestia(K.NARAZIE); break; }
    yield* this.przed(o);
  }
  // Zaczepka, stawka i kto zaczyna.
  *przed(o) {
    const { S } = o, P = SPOTY[S.spot], p = this.zapis.pamiec[S.id], nastroj = (yield* this.rozmowa(p ? [...K.ZNOWU[S.id], K.PRZED[S.id][1]] : K.PRZED[S.id])) ?? 'luz', O = [{ ile: 5, zl: 0, t: 'Pełne S.K.A.T.E. za honor' }, { ile: 5, zl: 50, t: 'Pełne S.K.A.T.E. o 50 zł' }, { ile: 3, zl: 0, t: 'Szybkie S.K.A. za honor (trzy litery)' }, { ile: 3, zl: 20, t: 'Szybkie S.K.A. o 20 zł' }].filter((q) => portfel.stac(q.zl)), st = O[yield* this.wybor(O.map((q) => q.t), 0, { kto: S.litera, tekst: 'Jak gramy?' })];
    const R = new Rywal(S, { katalog: P.katalog, pamiec: p, nastroj, proste: this.proste, znane: this.zapis.znane }); let kto = 0;
    while (!kto) { const ja = RECE[yield* this.wybor(RECE.map((r) => K.RECE_NAZWY[r]), 0, { kto: S.litera, tekst: 'Kamień, papier, nożyce. Kto wygra, ten zaczyna.' })], on = R.reka(); this.z.robi(piesc, 0.15); this.ja.robi(piesc, 0.15); yield* this.czekaj(1.1); kto = reka(ja, on); this.z.robi('idle', 0.2); this.ja.robi('listen', 0.2); yield* this.kwestia({ kto: S.litera, tekst: `${K.RECE_NAZWY[on]}. ${los(K.MAL_MA_RAC[!kto ? 'remis' : kto > 0 ? 'ja' : 'on'])}`, klip: 'talk' }); }
    if (st.zl) portfel.wydaj(st.zl, `S.K.A.T.E.: stawka, ${S.imie}`); this.rusza = { o, R, ile: st.ile, stawka: st.zl, zaczyna: kto > 0 ? 'ja' : 'on' }; yield* this.mrok(1);
  }
  get proste() { const S = this.g.skate; return S.set.scheme === 'proste' && S.input.device !== 'pad'; }

  // ---------- mecz ----------
  // spot: inny niż domowy spot rywala, po: funkcja na koniec meczu zamiast rankingu, nagród i rozmowy (tak grają turnieje).
  start({ o, R, ile, stawka = 0, zaczyna, spot = o.S.spot, po = null }) {
    const D = this.g.skate; this.M = { o, S: o.S, P: SPOTY[spot], po, R, ile, stawka, gra: new Mecz(zaczyna, ile), faza: 'pauza', t: 0, za: 0.05, stracone: [], docinek: true, l: [] }; this.aktorzy[o.id] ??= new Aktor(this.g, o.f.blizniak(), o.S.kolor); this.znaki(); this.wszyscy = this.zaczepni; this.zaczepni = {}; /* w meczu nie ma do kogo podchodzić */
    this.zdarzenie = D.event; D.event = (t, d) => { this.zdarzenie.call(D, t, d); this.naDesce(t, d ?? {}); }; this.es.pokaz(true); this.tylkoMy(true); this.luz(this.M.P); this.tablica(); this.dalej();
  }
  // Na czas meczu z przeszkody i rozbiegu znikają ludzie: na ławie Zagrody siedzi kilka osób z nogami na linii jazdy, a po płycie jeździ ekipa. null: wracają.
  luz(P) {
    const I = this.g.idlers?.(), S = I?.skaterzy; I?.zwolnij(P ? (s) => { const [u, v] = P.osie(s.x, s.z); return u > -14 && u < P.dlugosc + 8 && abs(v) < 1.4; } : null);
    if (S && P?.id === 'belka') { this.bezEkipy = [S.bez]; S.bez = 'zagroda'; } else if (S && this.bezEkipy) { [S.bez] = this.bezEkipy; this.bezEkipy = null; }
  }
  tylkoMy(on) { const B = this.g.captions()?.bubbles; if (B) { B.tylko = on ? 'skejt' : null; if (on) B.clear(); } } // rozmowy przechodniów zasłaniałyby litery
  tablica() { const M = this.M, k = M.gra.koniec ? null : M.gra.teraz, L = M.gra.litery; this.es.tablica([{ imie: 'Oskar', litery: L.ja, on: k === 'ja' }, { imie: M.S.imie, litery: L.on, on: k === 'on' }], M.ile); }
  naDeske(x, z, dir) { return naDeske(this.g, x, z, dir); }
  oddajFilm() { const S = this.g.skate; if (S.film === this.film) { S.film = null; this.g.controls.film = null; S.apply(); } }
  dalej() { const M = this.M; if (M.gra.koniec) return this.zakoncz(); M.t = 0; this.tablica(); if (M.gra.teraz === 'on') this.jedzieOn(); else this.jedzieJa(); }
  pauza(s) { this.M.faza = 'pauza'; this.M.t = 0; this.M.za = s; this.tablica(); }
  gra(dt, me, deska) {
    const M = this.M, S = this.g.skate; if (S.menu.open) return; M.t += dt; if (M.faza === 'pauza') { if (S.film === this.film) this.aktorzy[M.o.id].krok(this.czas(dt)); if (M.t > M.za) this.dalej(); return; }
    if (M.faza === 'on') return this.graOn(dt); this.graJa(dt, me, deska);
  }

  // Próba rywala: ujęcia z ujecia.js, można ją pominąć.
  jedzieOn() {
    const M = this.M, P = M.P, S = this.g.skate, ust = M.gra.faza === 'ustawia', t = ust ? M.R.wybiera(M.gra.uzyte) : M.gra.trik, A = this.aktorzy[M.o.id]; this.naDeske(...P.patrzy, Math.atan2(-(P.punkt(...P.droga[1])[0] - P.patrzy[0]), -(P.punkt(...P.droga[1])[1] - P.patrzy[1]))); S.spot = null; S.film = this.film; this.g.controls.film = this.film; M.o.jedzie = true; this.widac(M.o, false);
    M.trik = t; M.wynik = null; M.pomin = false; M.faza = 'on'; M.kam = this.ujecia(P, lista(t)); M.zwol = 1; M.lezy = null; this.es.patrzy(true); A.ustaw(trasa(P, t, { tempo: M.S.tempo })); A.jedz(); this.es.stan(nazwa(t), `${lista(t).length > 1 ? 'Linia. ' : ''}${ust ? `${M.S.imie} ustawia` : M.gra.proba > 1 ? `${M.S.imie} powtarza, ostatnia próba` : `${M.S.imie} powtarza`}`);
  }
  rozstrzygnij() { const M = this.M, T = this.aktorzy[M.o.id].pilot.trasa; if (M.wynik !== null) return; M.wynik = M.R.probuje(M.trik, { litery: M.gra.litery.on, powtarza: M.gra.faza === 'powtarza' }); if (!M.wynik) trasa(M.P, M.trik, { ok: false, tempo: M.S.tempo }).triki.forEach((q, i) => Object.assign(T.triki[i], q)); }
  // Miejsca ujęć: bez ścian, pni i latarni, a na starcie także bez przechodniów, którzy stoją przed obiektywem.
  ujecia(P, l) {
    const W = this.g.collision, slup = (this.slupy ??= {})[P.id] ??= slupki(this.g.city, (x, z) => { const [u, v] = P.osie(x, z); return u > P.start[0] - 8 && u < P.stop + 24 && abs(v - P.start[1]) < 14; }), K = kawalki(P, l), nr = (this.nrUjecia = (this.nrUjecia ?? Math.floor(Math.random() * 10)) + 1);
    const T = { grunt: (x, z) => W.floor(x, z, 1.3), wolne: (x, y, z) => !W.hits(x, z, y - 0.2, 0.2, 0.4, 0, 0), widac: (a, b) => widac(W, slup, a, b) }, ok = (q, n, trik) => ((this.sprawdzone ??= {})[`${P.id} ${q.u0} ${q.u1} ${q.v} ${n} ${trik}`] ??= dobre(P, q, n, trik, T));
    const zajete = ([ax, az], [bx, bz], y) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz; for (const o of this.g.walkers?.people ?? []) { if (abs(o.x - ax) > 14 || abs(o.z - az) > 14) continue; const k = ((o.x - ax) * dx + (o.z - az) * dz) / L; if (k > 0.85 || y + (1 - y) * max(0, k) > 1.95) continue; const m = max(0, k); if (hypot(ax + dx * m - o.x, az + dz * m - o.z) < (k < 0.15 ? 1.1 : 0.5)) return true; } return false; }; // ktoś stoi przed obiektywem
    return new Kamera(P, l, ustalPlan(K, nr, ok), { zajete, dobre: ok });
  }
  // Czas rywala: główny trik leci wolniej, jak w skate wideo.
  czas(dt) { const M = this.M, A = this.aktorzy[M.o.id], L = A.pilot; if (A.gleba) M.lezy = (M.lezy ?? 0) + dt; const z = zwolnienie({ lot: A.s.state === 'air', glowny: !!L.trik && M.P.glowny(L.trik.trik), gleba: M.lezy }); M.zwol += (z - M.zwol) * (1 - exp(-dt * 14)); return dt * M.zwol; }
  graOn(dt) {
    const M = this.M, A = this.aktorzy[M.o.id], L = A.pilot, T = L.trasa.triki; A.krok(this.czas(dt)); if (L.m > T[0].s - 3.2) this.rozstrzygnij(); const po = A.gleba || L.nr >= T.length || (L.nr === T.length - 1 && L.faza === 'dol');
    this.es.klawisze([[this.przycisk(B.A, 'Spacja'), 'pomiń'], ...(M.docinek && M.wynik === null ? [[this.przycisk(B.X, 'E'), 'docinek (raz na mecz)']] : [])]);
    if (M.pomin) { this.rozstrzygnij(); return this.poOn(0.9); } if (po && M.wynik !== null) { if (A.gleba && M.wynik) M.wynik = false; return this.poOn(A.gleba ? 2 : 1.7); } if (M.t > 22 || L.koniec) { M.wynik = false; this.poOn(0.6); }
  }
  poOn(s) {
    const M = this.M, t = M.trik, ok = M.wynik, r = M.gra.wynik(ok, t), I = M.S.imie, G = K.GRA[M.S.id] ?? K.GRA.ogolne; this.es.klawisze(null); if (r === 'litera' || r === 'koniec') M.stracone.push(t);
    const [a, b, c] = { ustawiony: [nazwa(t), 'Teraz ty. Powtórz to.', ''], powtorzony: [`${I} powtarza`, 'Ustawiasz dalej.', 'zle'], pudlo: [`${I} nie trafia`, 'Teraz ty ustawiasz.', 'dobrze'], jeszcze: ['Pudło', `${I} ma jeszcze jedną próbę.`, 'dobrze'], litera: [`Litera ${SLOWO[M.gra.litery.on - 1]}: ${I}`, 'Ustawiasz dalej.', 'dobrze'], koniec: [`Wygrywasz: ${I} ma całe słowo`, '', 'dobrze'] }[r]; this.es.stan(a, b, c); this.dzwiek(ok ? 'traf' : 'gleba'); const A = this.aktorzy[M.o.id].s; if (Math.random() < 0.7) this.dymek({ kto: M.S.litera, tekst: los(ok ? G.trafil : G.spadl) }, () => ({ x: A.x, y: A.y + 1.7, z: A.z, top: A.y + 1.95 })); this.pauza(s);
  }
  klawiszRywala(k) { if (k === 'Space') this.pominAlboNie(); else if (k === 'KeyE') this.docinek(); return k !== 'KeyM' && k !== 'KeyN'; }
  pominAlboNie() { const M = this.M; if (!M) return; if (M.faza === 'on') M.pomin = true; else if (M.faza === 'pauza') M.za = min(M.za, M.t + 0.05); }
  docinek() { const M = this.M; if (!M?.docinek || M.faza !== 'on' || M.wynik !== null) return; M.docinek = false; const ok = M.R.docinek(), A = this.aktorzy[M.o.id].s; this.es.stan(`„${los(K.DOCINKI)}”`, ok ? `${M.S.imie} się rozprasza` : `Na to ${M.S.imie} nie reaguje`, ok ? 'dobrze' : 'zle'); this.dymek({ kto: M.S.litera, tekst: los(K.PO_DOCINKU[ok ? 'tak' : 'nie']) }, () => ({ x: A.x, y: A.y + 1.7, z: A.z, top: A.y + 1.95 })); }
  przycisk(i, k) { return this.g.skate.input.device === 'pad' ? nameOf(this.g.controls.pad.kind, i) : k; }
  kameraRywala(c, dt) {
    const M = this.M, A = M && this.aktorzy[M.o.id]; if (!A || !M.kam) return; const q = M.kam.klatka(dt, A.s.x, A.s.y, A.s.z, !!A.gleba), [a, b, r] = calmMotion ? [0, 0, 0] : q.trzesie, C = this.g.controls;
    c.position.set(...q.p); c.up.set(0, 1, 0); c.rotation.order = 'YXZ'; c.lookAt(...q.c); c.rotation.x += a; c.rotation.y += b; c.rotation.z += r; C.yaw = c.rotation.y; C.pitch = c.rotation.x; if (abs(c.fov - q.fov) > 0.02) { c.fov = q.fov; c.updateProjectionMatrix(); }
  }

  // Próba gracza: zwykłe sterowanie, start z początku rozbiegu.
  jedzieJa() {
    const M = this.M, g = M.gra, t = g.faza === 'powtarza' ? g.trik : null; this.oddajFilm(); this.g.captions()?.bubbles.hush('skejt'); /* dymek nie zostaje nad głową gracza */ this.es.patrzy(false); this.aktorzy[M.o.id].schowaj(); M.o.jedzie = false; this.widac(M.o, true); M.o.P.robi('idle', 0.2); Object.assign(M, { trik: t, faza: 'ja', t: 0, cofnij: 0, poza: 0, darowane: false }); this.staw(); this.napisJa(g.prob > 1 ? (g.proba > 1 ? 'Ostatnia próba' : 'Powtórz. Masz dwie próby.') : null);
  }
  napisJa(pod = null) { const M = this.M, t = M.trik; if (!t) return this.es.stan('Ustaw trik albo linię', M.P.slowo); const l = lista(t), i = M.l.length; this.es.stan(nazwa(t), pod ?? (i ? `Jeszcze: ${popis(nazwa(l.slice(i)))}` : l.length > 1 ? 'Powtórz całą linię' : 'Powtórz')); }
  staw() {
    const M = this.M, S = this.g.skate, t = M.trik, [x, z] = M.P.punkt(...M.P.start), t0 = t && lista(t)[0]; Object.assign(M, { l: [], wybil: false, skok: false, cofnij: 0, skad: null, slizg: null, czeka: 0 }); if (!this.naDeske(x, z, M.P.kurs)) return; S.goSpot({ id: 'skejt', karta: () => this.karta(), start: [x, z, M.P.kurs] }); S.ui.call('', '', 'small'); Object.assign(M, { wybil: false, cofnij: 0 }); if (t0?.sw) S.skater.switched = !S.skater.switched; S.card();
  }
  // Karta z rysunkiem gestu po lewej (session.js pyta o nią przy każdej zmianie urządzenia).
  karta() { const M = this.M, S = this.g.skate, t = M?.trik, L = S.lab(); if (!M) return null; if (t) return { tytul: nazwa(t), tekst: jak(t, L, S.feetSide()), ksztalt: ksztalt(t), stopka: `Od nowa przed wybiciem: ${L.back}` }; const l = M.gra.historia.filter((h) => h.faza === 'ustawia' && h.ok).slice(-5).map((h) => popis(nazwa(h.trik))); return { tytul: 'Twoje zadanie', tekst: `${K.WOLNO[M.P.id]}${l.length ? ` Już były: ${l.join('; ')}.` : ''}`, ksztalt: null, stopka: `Od nowa przed wybiciem: ${L.back}` }; }
  naDesce(typ, d) {
    const M = this.M, s = this.g.skate.skater; if (!M || M.faza !== 'ja') return; const tu = [s.x, s.y, s.z];
    if (typ === 'pop') { M.wybil = M.skok = true; if (!M.slizg) M.skad = tu; return; } if (typ === 'grind') { M.wybil = M.skok = true; if (!d.swap) M.slizg = d.kerb ? [1e6, 1e6] : [s.x, s.z]; return; }
    if (typ === 'link') { if (M.swiezy) { M.l.pop(); M.swiezy = false; } M.skok = true; return; } // manual albo revert zaraz po lądowaniu: ten sam kawałek zgłosi się jeszcze raz
    if (typ === 'wrocil') { if (M.cofnij) return; if (M.czeka > 0 && !M.skok) return this.ustaw(); if (M.wybil) return this.poJa(false, 'Powrót po wybiciu to pudło.'); const t0 = M.trik && lista(M.trik)[0]; if (t0?.sw) s.switched = !s.switched; M.l = []; return; }
    if (typ === 'bail') { if (M.cofnij) return; if (M.czeka > 0 && !M.skok) return this.ustaw(); if (!M.wybil) { M.cofnij = 1.5; return this.es.stan('Jeszcze przed trikiem', 'To się nie liczy. Od nowa.'); } return this.poJa(false); }
    if (typ !== 'land' || M.cofnij) return; const nad = !!M.skad && M.P.przez(M.skad, tu), r = zLadowania(d, { przez: nad, na: M.slizg ? M.P.na(...M.slizg) : null }), minal = M.P.osie(s.x, s.z)[0] > M.P.minal; M.slizg = M.skad = null; M.skok = false; M.swiezy = false; M.wybil = M.l.length > 0;
    if (r.nie === 'nic') return; if (r.nie) return M.l.length ? this.poJa(false, K.NIE[r.nie]) : this.odNowaProba(K.NIE[r.nie], 'Od nowa.');
    if (samoOllie(r.trik)) { if (minal && !M.czeka && !M.l.some(M.P.glowny)) this.poJa(false, M.P.obok); return; } // podskok przed przeszkodą nic nie kosztuje
    if (M.trik) { const l = lista(M.trik), t = l[M.l.length]; if (!pasuje(t, r)) return this.poJa(false, `To był ${popis(nazwa(r.trik))}.`); M.l.push(t); M.swiezy = true; M.wybil = true; return M.l.length === l.length ? this.poJa(true) : this.napisJa(); }
    M.l.push(r.trik); M.swiezy = true; M.wybil = true; const u = uklad(M.P, M.l), jest = M.l.some(M.P.glowny); if (u === 'za duzo') { if (jest && M.czeka) { M.l.pop(); return this.ustaw(); } return this.odNowaProba('Za dużo naraz', K.WOLNO[M.P.id]); }
    if (!jest) return this.es.stan(`${nazwa(M.l)} + …`, `Teraz ${M.P.co}`); if (M.P.wzor.at(-1) !== 'po' || !M.P.glowny(M.l.at(-1))) return this.ustaw(); M.czeka = DALEJ; this.es.stan(nazwa(M.l), 'Dorzuć trik, będzie linia', 'dobrze');
  }
  // Zadanie gotowe: jeden trik albo linia.
  ustaw() { const M = this.M, z = M.l.length > 1 ? M.l : M.l[0]; M.czeka = 0; if (M.gra.byl(z)) return this.odNowaProba(`${nazwa(z)}: to już było`, 'Ustaw coś innego.'); M.trik = z; this.poJa(true); }
  odNowaProba(t, pod) { this.es.stan(t, pod, 'zle'); this.M.cofnij = 1.4; }
  graJa(dt, me, deska) {
    const M = this.M, S = this.g.skate; S.skater.chce = M.trik ? lista(M.trik)[M.l.length]?.slizg ?? null : null; if (!deska || !S.active) { if (M.cofnij) return this.jedzieJa(); M.poza += dt; this.es.stan('Wróć na deskę', `Walkower za ${Math.ceil(POZA - M.poza)} s`, 'zle'); if (M.poza > POZA) this.walkower(); return; } if (M.poza) return this.jedzieJa();
    const s0 = M.P.punkt(...M.P.start); if (S.spot?.id !== 'skejt' || hypot(me.x - s0[0], me.z - s0[1]) > 90) return this.walkower(); // inne wyzwanie z menu albo podróż z Map
    if (M.cofnij) { M.cofnij -= dt; if (M.cofnij <= 0) { this.staw(); this.napisJa(); } return; }
    if (M.czeka > 0) { if (!M.skok && ((M.czeka -= dt) <= 0 || S.skater.v < 1)) this.ustaw(); return; }
    if (!M.skok && S.skater.state === 'roll' && M.P.osie(me.x, me.z)[0] > M.P.stop) { if (M.l.length) return this.poJa(false, 'Linia niedokończona.'); if (M.darowane) return this.poJa(false, 'Drugi raz obok.'); M.darowane = true; return this.odNowaProba('Koniec miejsca', 'Raz ci to daruję. Od nowa.'); }
    const z = CZAS - M.t; if (z < 6 && !M.wybil) this.es.stan(M.trik ? nazwa(M.trik) : 'Ustaw trik albo linię', `Zostało ${max(0, Math.ceil(z))} s`, 'zle'); if (z <= 0 && S.skater.state === 'roll') this.poJa(false, 'Koniec czasu.');
  }
  walkower() { this.M.walkower = true; this.M.gra.poddaj('ja'); this.zakoncz(); }
  poJa(ok, czemu = '') {
    const M = this.M, t = M.trik, ust = M.gra.faza === 'ustawia'; if (t) { const Z = this.zapis.znane, k = klucz(t), [n, u] = Z[k] ?? [0, 0]; Z[k] = [min(20, n + 1), min(20, u + ok)]; this.zapisz(); } const r = M.gra.wynik(ok, t ?? undefined), I = M.S.imie, G = K.GRA[M.S.id] ?? K.GRA.ogolne, P = M.o.P;
    const [a, b, c] = { ustawiony: [t ? nazwa(t) : '', `${I} musi to powtórzyć.`, 'dobrze'], powtorzony: ['Powtórzone', `${I} ustawia dalej.`, 'dobrze'], pudlo: ['Pudło', `${czemu ? `${czemu} ` : ''}Teraz ustawia ${I}.`, 'zle'], jeszcze: ['Pudło', `${czemu ? `${czemu} ` : ''}Masz jeszcze jedną próbę.`, 'zle'], litera: [`Masz literę ${SLOWO[M.gra.litery.ja - 1]}`, `${czemu ? `${czemu} ` : ''}${I} ustawia dalej.`, 'zle'], koniec: ['Masz całe słowo', `${czemu ? `${czemu} ` : ''}${I} wygrywa.`, 'zle'] }[r];
    this.es.stan(a, b, c); this.dzwiek(ok ? 'traf' : r === 'litera' || r === 'koniec' ? 'litera' : 'gleba'); P.nastroj = ok ? null : 'smiech'; P.robi(ok ? 'shrug' : 'laugh', 0.3); if (r === 'litera' || (ok && Math.random() < 0.6)) this.dymek({ kto: M.S.litera, tekst: los(ok ? G.tyTrafiles : G.litera) }); if (ust && !ok) M.trik = null; this.pauza(ok ? 1.9 : 2.1);
  }
  dzwiek(co) { const S = this.g.sound, to = { to: S.bus?.deska }; if (!S.ctx) return; if (co === 'traf') [880, 1320].forEach((f, i) => S.hit(f, 0.14, 0.32, 9, 'bandpass', { ...to, delay: i * 0.07 })); else if (co === 'litera') [420, 300].forEach((f, i) => S.hit(f, 0.22, 0.42, 7, 'bandpass', { ...to, delay: i * 0.12 })); else S.hit(260, 0.16, 0.3, 4, 'bandpass', to); }

  // ---------- koniec ----------
  koniecGry() { const S = this.g.skate, o = this.M?.o; S.skater.chce = null; this.zaczepni = this.wszyscy ?? this.zaczepni; this.tylkoMy(false); this.luz(null); this.oddajFilm(); if (this.zdarzenie) { S.event = this.zdarzenie; this.zdarzenie = null; } if (S.spot?.id === 'skejt') S.spot = null; if (S.active) { S.ui.call('', '', 'small'); S.card(); } for (const k in this.aktorzy) this.aktorzy[k].schowaj(); this.es.klawisze(null); this.es.pokaz(false); if (o) { o.jedzie = false; this.widac(o, true); o.P.nastroj = null; o.P.robi('idle', 0); } }
  zakoncz() {
    const M = this.M; if (M.po) { this.koniecGry(); this.M = null; this.naDeske(...M.P.punkt(...M.P.start), M.P.kurs); return M.po({ wygral: M.gra.koniec === 'ja', walkower: !!M.walkower, litery: { ...M.gra.litery }, stracone: M.stracone }); }
    const w = M.gra.koniec === 'ja', Z = this.zapis, id = M.S.id, cale = M.ile === 5, nowy = w && cale && !this.pokonany(id), przed = { elo: ranking.elo, miejsce: ranking.miejsce }; // szybka gra waży połowę i nie zalicza rywala
    ranking.mecz(id, w, { waga: cale ? 1 : 0.5 }); this.zapisz({ mecze: Z.mecze + 1, wygrane: Z.wygrane + w, pokonani: nowy ? [...Z.pokonani, id] : Z.pokonani, pamiec: { ...Z.pamiec, [id]: nauka(Z.pamiec[id], w, w ? M.stracone : []) } }); if (w && M.stawka) portfel.dodaj(M.stawka * 2, `S.K.A.T.E.: wygrana, ${M.S.imie}`); if (nowy) portfel.raz(`skejt-spot-${id}`, M.S.nagroda, `S.K.A.T.E.: ${M.S.imie} po raz pierwszy`);
    this.koniecGry(); this.M = null; this.naDeske(...M.P.punkt(...M.P.start), M.P.kurs); this.ekran.ciemno(1); if (!this.wejdz(M.o, this.poMeczu(M, w, nowy, przed))) this.ekran.ciemno(0);
  }
  *poMeczu(M, w, nowy, przed) {
    this.od = null; const S = M.S, a = poziom(przed.elo), b = poziom(ranking.elo), d = ranking.elo - przed.elo; yield; yield* this.mrok(0); this.es.pokaz(true); this.g.hud.root.classList.remove('gra-skejt'); const zysk = (w ? M.stawka : 0) + (nowy ? S.nagroda : 0);
    this.es.poziom({ tytul: b.nr > a.nr ? `Nowy poziom ${b.nr}: ${b.nazwa}` : `Poziom ${b.nr}: ${b.nazwa}`, od: b.nr === a.nr ? a.k : b.nr > a.nr ? 0 : 1, k: b.k, opis: `Ranking ${ranking.elo} (${d >= 0 ? '+' : '−'}${abs(d)})${zysk ? `. Zarobek ${zl(zysk)}` : !w && M.stawka ? `. Strata ${zl(M.stawka)}` : ''}` }); this.es.ranking(ranking.tabela, przed.miejsce);
    yield* this.rozmowa(M.walkower ? K.WALKOWER(S.litera) : w ? K.WYGRANA[S.id] : K.PRZEGRANA[S.id]); this.es.poziom(null); this.es.ranking(null); this.es.pokaz(false); if (nowy) { this.odblokuj(this.wygrana ? 'Wszystkie spoty twoje' : `${S.imie}: pokonan${S.ona ? 'a' : 'y'}`, SPOTY[S.spot].nazwa); yield* this.rozmowa(K.DALEJ[S.id]); const n = this.kolejny; if (n) this.zapisz({ szukam: n.id }); }
    if ((yield* this.wybor(['Rewanż', 'Na dziś starczy'], 1, { kto: S.litera, tekst: 'To co teraz?' })) === 0) yield* this.przed(M.o);
  }
}
