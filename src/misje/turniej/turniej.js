// Turnieje S.K.A.T.E.: zapisy u Bola na Zagrodzie, drabinka 12 skaterów i mecze na spocie turnieju. Mecz prowadzi skejt.js (start z polem `po`), drabinkę i wyniki pozostałych liczy zawody.js, teksty: kwestie.js, ekran: src/ui/turniej.js. Opis: docs/misje.md, sekcja 13.
import * as THREE from 'three';
import { portfel, zl } from '../../gracz/portfel.js';
import { ranking } from '../../gracz/ranking.js';
import { gracz } from '../../people/miasto.js';
import { STALI } from '../../people/obsada.js';
import { EkranTurnieju } from '../../ui/turniej.js';
import { Postac } from '../postac.js';
import { Scena } from '../scena.js';
import { SPOTY, startSkejt, startSpotu } from '../skejt/miejsce.js';
import { Rywal, WSZYSCY, cechy } from '../skejt/skaterzy.js';
import { GOSCIE, JA, RUNDY, TURNIEJE, dograj, drabinka, mistrz, mojMecz, nowe, numer, rywalOskara, turniej, zamkniety, zapiszWynik, zawodnik } from './zawody.js';
import { widownia } from './widownia.js';
import * as K from './kwestie.js';

const { hypot, abs, round } = Math, WCZYTAJ = 95, WIDAC = 110, WIDZOW = 7, los = (l) => l[Math.floor(Math.random() * l.length)], STOI = ['idle', 'crossed', 'idle', 'listen'];
const mocne = (id) => { const { mocne: m, slabe: s } = cechy(zawodnik(id), 2); return `${imie(id)}, mocne: ${m.join(', ')}; słabe: ${s.join(', ')}`; }; // co umie następny rywal, żeby gracz wiedział, czym go zaskoczyć
const imie = (id) => (id === JA ? 'Oskar' : zawodnik(id).imie);

export class Turniej extends Scena {
  constructor(g, { odNowa = false } = {}) {
    super(g, 'turniej', { L: 'Bolo', ...Object.fromEntries([...WSZYSCY, ...GOSCIE].map((S) => [S.litera, S.imie])) }, { wygrane: [], grane: 0, trwa: null }); this.odNowa = odNowa; this.et = new EkranTurnieju(this.ekran.el); this.figury = new Map(); this.bryly = {}; this.zaczepni = {}; this.root = new THREE.Group(); this.root.name = 'turniej'; g.scene.add(this.root);
    if (this.zapis.trwa && !turniej(this.zapis.trwa.id)) this.zapisz({ trwa: null });
  }
  get skejt() { return this.g.misje?.()?.lista.find((m) => m.nazwa === 'skejt'); }
  get dostepna() { return this.odNowa || !!this.skejt?.dostepna; }
  get Z() { return this.zapis.trwa; }
  get T() { return this.Z && turniej(this.Z.id); }
  get P() { return this.Z && SPOTY[this.T.spot]; }
  get wToku() { return !!this.Z; }
  get wygrana() { return TURNIEJE.every((T) => this.zapis.wygrane.includes(T.id)); }
  zamkniety(T) { return zamkniety(T, { wygrane: this.zapis.wygrane, elo: ranking.elo }); }
  cel() { const P = this.P; return P && !this.skejt?.wToku ? { x: P.stoi[0], z: P.stoi[1], trasa: true, nazwa: `${this.T.nazwa}: ${RUNDY[mojMecz(this.Z)?.r ?? 3]}` } : null; }
  menu() {
    const n = TURNIEJE.find((T) => !this.zapis.wygrane.includes(T.id)), z = n && this.zamkniety(n); if (!this.dostepna) return { label: 'Turnieje S.K.A.T.E.', sub: 'Najpierw odbij Zagrodę z rąk brokułów.', value: 'zamknięte', act: () => true };
    return { label: 'Turnieje S.K.A.T.E.', sub: this.Z ? `${this.T.nazwa}: ${RUNDY[mojMecz(this.Z)?.r ?? 3]}. ${this.P.nazwa}.` : n ? `Następny: ${n.nazwa}, od ${n.od} punktów${z ? `. Masz ${ranking.elo}` : ''}. Zapisy u Bola na Zagrodzie.` : 'Wszystkie wygrane. Bolo zapisuje na kolejne.', value: this.Z ? 'trwa' : `${this.zapis.wygrane.length} z ${TURNIEJE.length}`,
      act: () => { const g = this.g; g.skate.menu.close(); if (g.misje?.()?.scena || this.skejt?.wToku) return; if (g.skate.active) g.toggleBoard(); g.goTo(...(this.Z ? startSpotu(this.T.spot) : startSkejt())); } };
  }

  // ---------- ludzie na spocie ----------
  async figura(id) { // jeden wygląd na zawodnika, zostaje w pamięci do końca gry, bo korzysta z niego aktor meczu
    const S = zawodnik(id), f = await gracz(STALI[S.kto], this.g.renderer), w = new THREE.Group(); f.mesh.name = `turniej ${id}`; w.add(f.mesh); w.visible = false; this.root.add(w); return { id, S, kto: S.kto, litera: S.litera, imie: S.imie, f, w, P: new Postac(f), jedzie: false };
  }
  wez(id) { let q = this.figury.get(id); if (!q) this.figury.set(id, (q = this.figura(id).catch((e) => { console.warn('Turniej:', e.message); this.figury.delete(id); return null; }))); return q; }
  // Kto teraz stoi na spocie: rywal Oskara przy rozbiegu, a obok pozostali, najpierw ci, którzy jeszcze grają.
  sklad() { const Z = this.Z, m = mojMecz(Z), on = m && rywalOskara(m), graja = new Set(drabinka(Z).flat().filter((q) => !q.wynik).flatMap((q) => q.kto)); return { on, widzowie: Z.lista.filter((id) => id !== JA && id !== on).sort((a, b) => graja.has(b) - graja.has(a)).slice(0, WIDZOW) }; }
  bryla(P, n, x, z, on) { const k = `${P.id} ${n}`, r = 0.24; if (!this.bryly[k]) { if (!on) return; this.bryly[k] = { id: `turniej: ${k}`, y0: 0, y1: 1.8, rings: [[[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, c]) => [x + a, z + c])], zywy: true, off: true }; this.g.collision.add(this.bryly[k]); } this.bryly[k].off = !on; }
  // Wczytuje i ustawia ludzi. Oddaje rywala Oskara, gdy jest gotowy.
  async ustaw() {
    const Z = this.Z, P = this.P, { on, widzowie } = this.sklad(), nr = (this.nrUstaw = (this.nrUstaw ?? 0) + 1), miejsca = (this.miejsca ??= {}), M = (miejsca[P.id] ??= widownia(P, this.g.collision, WIDZOW)); this.stoja = []; this.naSpot = P.id;
    const o = on && (await this.wez(on)); if (nr !== this.nrUstaw || this.Z !== Z) return null; for (const q of this.figury.values()) q.then?.((x) => { if (x && nr === this.nrUstaw) x.w.visible = false; }); this.osoby = {}; this.zaczepni = {};
    if (o) { o.P.staw(P.stoi[0], 0, P.stoi[1], P.ang); o.P.robi('idle', 0); o.jedzie = false; o.w.visible = true; o.miejsce = -1; this.stoja.push(o); this.osoby[o.litera] = o.P; this.zaczepni = { [o.litera]: o.imie }; } this.rywal = o;
    (async () => { for (const [i, id] of widzowie.slice(0, M.length).entries()) { const w = await this.wez(id); if (nr !== this.nrUstaw) return; if (!w) continue; w.P.staw(M[i].x, 0, M[i].z, M[i].ang); w.P.robi(STOI[i % 4], 0); w.jedzie = false; w.miejsce = i; this.stoja.push(w); } })(); return o;
  }
  posprzataj() { this.nrUstaw = (this.nrUstaw ?? 0) + 1; for (const o of this.stoja ?? []) { o.w.visible = false; } for (const k in this.bryly) this.bryly[k].off = true; this.stoja = []; this.rywal = null; this.naSpot = null; this.osoby = {}; this.zaczepni = {}; }
  zyja(dt, wzrok) { for (const o of this.stoja ?? []) { const wid = !o.jedzie; if (o.w.visible !== wid) o.w.visible = wid; this.bryla(SPOTY[this.naSpot], o.miejsce, o.P.x, o.P.z, wid); if (!wid) continue; if (wzrok !== undefined) o.P.wzrok = wzrok; o.P.krok(dt); o.P.naScene(o.w); } }
  ruch(dt) { this.zyja(dt); }

  krok(dt, me, deska) {
    this.podpowiedz = null; const S = this.skejt; if (!S) return; const Z = this.Z; if (!Z || !this.dostepna) { if (this.naSpot) this.posprzataj(); if (this.trzyma) { S.turniej = null; this.trzyma = false; } return; }
    this.domknij(); if (!this.Z) return; const P = this.P, d = hypot(me.x - P.stoi[0], me.z - P.stoi[1]), blisko = d < (this.naSpot ? WIDAC : WCZYTAJ); if (blisko || this.trzyma) { S.turniej = blisko ? P.id : null; this.trzyma = blisko; } if (!blisko) { if (this.naSpot && !S.wToku) this.posprzataj(); return; }
    const on = rywalOskara(mojMecz(Z)); if (!S.wToku && !this.laduje && (this.naSpot !== P.id || (this.rywal?.id !== on && !this.czekam))) { this.czekam = true; this.ustaw().finally(() => { this.czekam = false; }); }
    const A = S.wToku && S.film && this.g.skate.film === S.film ? S.aktorzy?.[S.M?.o.id]?.s : null; this.zyja(dt, A ? [A.x, A.y + 1.2, A.z] : [me.x, me.y + 1.5, me.z]); const o = this.rywal;
    if (S.wToku || this.scena || this.laduje || !o || o.id !== on || o.jedzie) return; if (!(deska && me.v > 1.5) && abs(me.y) < 1 && hypot(me.x - P.stoi[0], me.z - P.stoi[1]) < 2.8) this.podpowiedz = o.imie;
  }
  // Zawody zapisane w połowie obliczeń (np. zamknięta karta) idą dalej same.
  domknij() { const Z = this.Z, m = mojMecz(Z); if (m && rywalOskara(m)) return; dograj(Z, { katalog: this.P.katalog }); if (mojMecz(Z)) this.zapisz(); else this.rozlicz(); }
  rozlicz() { // koniec zawodów: nagrody i zapis, tylko raz
    const Z = this.Z, T = this.T, w = mistrz(Z) === JA, nowy = w && !this.zapis.wygrane.includes(T.id), q = { w, nowy, zl: 0, punkty: 0 }; if (w) { q.zl = nowy ? T.nagroda : round(T.nagroda / 3); if (!nowy || !portfel.raz(`turniej-${T.id}`, q.zl, `Turniej: ${T.nazwa}`)) portfel.dodaj(q.zl, `Turniej: ${T.nazwa}`); q.punkty = ranking.raz(`turniej-${T.id}`, T.punkty, `Turniej: ${T.nazwa}`)?.ile ?? 0; }
    this.zapisz({ trwa: null, grane: this.zapis.grane + 1, wygrane: nowy ? [...this.zapis.wygrane, T.id] : this.zapis.wygrane }); return q;
  }
  zagadaj() { const o = this.rywal; if (!this.podpowiedz || this.scena || !o || !this.g.body.gotowe) return false; this.podpowiedz = null; return this.wejdz(o, this.naSpocie(o)); }
  wejdz(o, gen, P = this.P) { return this.zacznij(gen, { z: o.P, stoi: P.rozmowa, deska: { x: P.deska[0], z: P.deska[1], dir: P.kurs } }); }
  poScenie() { this.et.pokaz(null); this.osoby = this.rywal ? { [this.rywal.litera]: this.rywal.P } : {}; const f = this.potem; this.potem = null; f?.(); }

  // ---------- zapisy u Bola ----------
  zapisy(o) { return this.zacznij(this.uBola(), { z: o.P, stoi: o.rozmowa, deska: o.deska }); }
  opis(T) { const z = this.zamkniety(T), w = this.zapis.wygrane.includes(T.id); return `${T.nazwa}, ${T.poziom}${z ? (z.powod === 'elo' ? `: od ${T.od} punktów, masz ${ranking.elo}` : ': zamknięty') : `: ${zl(w ? round(T.nagroda / 3) : T.nagroda)}${w ? ', wygrany' : ''}`}`; }
  *uBola() {
    if (this.Z) { yield* this.kwestia(K.ZNOWU_TU); const n = yield* this.wybor([`Jadę: ${this.T.nazwa}, ${RUNDY[mojMecz(this.Z).r].toLowerCase()}`, 'Wycofaj mnie', 'Nie teraz'], 2, K.ZNOWU_TU); if (n === 0) { yield* this.mrok(1); this.potem = () => this.jedz(); return; } if (n === 2) return yield* this.kwestia(K.NARAZIE); this.zapisz({ trwa: null }); yield* this.kwestia(K.WYCOFAL); }
    yield* this.kwestia(K.ZAPISY);
    for (;;) {
      const n = yield* this.wybor([...TURNIEJE.map((T) => this.opis(T)), 'Jak to działa?', 'Na razie'], TURNIEJE.length + 1, this.ostatnia), T = TURNIEJE[n]; if (n === TURNIEJE.length) { yield* this.rozmowa(K.ZASADY); continue; } if (!T) return yield* this.kwestia(K.NARAZIE);
      const z = this.zamkniety(T); if (z) { yield* this.kwestia(z.powod === 'elo' ? K.ZA_NISKO(z.od, z.brak) : K.NAJPIERW(z.nazwa)); continue; }
      const Z = nowe(T, ranking.elo, (id) => zawodnik(id).elo ?? ranking.eloInnego(id)); yield* this.kwestia(K.JEDZIEMY(SPOTY[T.spot].nazwa)); yield* this.mrok(1); dograj(Z, { katalog: SPOTY[T.spot].katalog }); this.zapisz({ trwa: Z }); this.potem = () => this.jedz(); return;
    }
  }

  // ---------- na spocie ----------
  // Przenosi na spot i zaczyna rozmowę z następnym rywalem; obraz zostaje ciemny, aż wszyscy stoją.
  async jedz() {
    const g = this.g, E = this.ekran, P = this.P; if (!P || this.laduje) return; this.laduje = true; E.el.hidden = false; E.ciemno(1); this.skejt.turniej = P.id; this.trzyma = true; g.goTo(...startSpotu(this.T.spot)); let o = null; try { o = await this.ustaw(); } catch (e) { console.warn('Turniej:', e.message); }
    this.laduje = false; if (!o || this.g.misje().scena || !this.wejdz(o, this.naSpocie(o, true))) { E.ciemno(0); E.el.hidden = true; } else E.ciemno(1);
  }
  pokazDrabinke(Z, swieze = [], opis = null) {
    const T = turniej(Z.id), m = mojMecz(Z), wol = m && !drabinka(Z)[0].some((q) => q.kto.includes(JA)) && m.r === 1; this.et.pokaz({ tytul: T.nazwa, opis: opis ?? (m ? `${RUNDY[m.r]}: grasz z ${numer(Z, rywalOskara(m))}. w rozstawieniu, do ${T.litery[m.r]} liter${wol ? '. Pierwszą rundę masz wolną' : ''}. ${mocne(rywalOskara(m))}` : ''), rundy: RUNDY,
      mecze: drabinka(Z).map((R) => R.map((q) => ({ kto: q.kto.map((id) => id && { nr: numer(Z, id), imie: imie(id), ja: id === JA }), w: q.wynik ? q.kto.indexOf(q.wynik.w) : null, l: q.wynik?.l, teraz: q === m || (m && q.r === m.r && q.i === m.i), nowy: swieze.includes(`${q.r}-${q.i}`) }))) });
  }
  *naSpocie(o, wjazd = false, swieze = []) {
    if (wjazd) { this.od = null; yield; yield* this.mrok(0); } const Z = this.Z, m = mojMecz(Z); this.pokazDrabinke(Z, swieze);
    const n = yield* this.wybor([`Gram: ${o.imie}`, 'Przerwa, dokończę później'], 1); this.et.pokaz(null); if (n) return; yield* this.przed(o, m);
  }
  *przed(o, m) {
    const S = o.S, T = this.T, Z = this.Z, k = this.skejt, nastroj = (yield* this.rozmowa(K.PRZED(S.id, o.litera, m.r))) ?? 'luz', R = new Rywal(S, { katalog: this.P.katalog, pamiec: k.zapis.pamiec[S.id], nastroj, proste: k.proste, znane: k.zapis.znane });
    const dane = { o, R, ile: T.litery[m.r], stawka: 0, spot: T.spot, zaczyna: numer(Z, JA) > numer(Z, S.id) ? 'ja' : 'on', po: (w) => this.poMeczu(o, m, w) }; yield* this.mrok(1); this.potem = () => k.start(dane);
  }
  poMeczu(o, m, { wygral, walkower, litery }) {
    const Z = this.Z, T = this.T, S = o.S, P = this.P, ile = T.litery[m.r], przed = ranking.elo; ranking.mecz(S.id, wygral, { waga: ile === 5 ? 1 : 0.5, gosc: S.gosc ? S : null, za: T.nazwa }); const ja = walkower ? ile : litery.ja; zapiszWynik(Z, m, wygral ? JA : S.id, m.kto.map((id) => (id === JA ? ja : litery.on))); const punkty = ranking.elo - przed;
    const swieze = [`${m.r}-${m.i}`, ...dograj(Z, { katalog: P.katalog })], koniec = mojMecz(Z) ? null : this.rozlicz(); if (!koniec) this.zapisz(); o.jedzie = false; o.P.nastroj = null; this.ekran.ciemno(1); if (!this.wejdz(o, this.wynik(o, { Z, T, wygral, walkower, punkty, swieze, koniec }), P)) this.ekran.ciemno(0);
  }
  *wynik(o, { Z, T, wygral, walkower, punkty, swieze, koniec }) {
    this.od = null; yield; yield* this.mrok(0); yield* this.kwestia({ kto: o.litera, tekst: walkower ? K.WALKOWER : los(wygral ? K.PRZEGRAL : K.WYGRAL), nastroj: wygral ? null : 'smiech' }); const pkt = `Ranking ${ranking.elo - (koniec?.punkty ?? 0)} (${punkty < 0 ? '−' : '+'}${abs(punkty)})`;
    if (!koniec) { this.pokazDrabinke(Z, swieze, `Wygrana. ${pkt}. Dalej: ${RUNDY[mojMecz(Z).r].toLowerCase()}, ${imie(rywalOskara(mojMecz(Z)))}`); const n = yield* this.wybor([`Gram dalej: ${imie(rywalOskara(mojMecz(Z)))}`, 'Przerwa, dokończę później'], 1); this.et.pokaz(null); if (n) return; yield* this.mrok(1); this.potem = () => this.jedz2(); return; }
    this.pokazDrabinke(Z, swieze, koniec.w ? `Wygrywasz turniej. Nagroda ${zl(koniec.zl)}${koniec.punkty ? ` i ${koniec.punkty} punktów do rankingu` : ''}. ${pkt}` : `Odpadasz: ${RUNDY[drabinka(Z).findIndex((R) => R.some((q) => q.wynik && q.kto.includes(JA) && q.wynik.w !== JA))].toLowerCase()}. Wygrywa ${imie(mistrz(Z))}. ${pkt}`); yield* this.wybor([koniec.w ? 'Moje!' : 'Trudno'], 0); this.et.pokaz(null);
    if (!koniec.w) return yield* this.mrok(1); yield* this.kwestia({ kto: o.litera, tekst: K.MISTRZ[T.id] }); yield* this.kwestia(K.RADOSC); const n = TURNIEJE[TURNIEJE.indexOf(T) + 1]; if (koniec.nowy && n) this.odblokuj(n.nazwa, `Od ${n.od} punktów, zapisy u Bola`, 'Turniej odblokowany'); yield* this.mrok(1); // po ciemku zawodnicy się rozchodzą
  }
  // Następny rywal na tym samym spocie: od razu rozmowa i mecz, bo drabinkę gracz właśnie widział.
  async jedz2() { const E = this.ekran, Z = this.Z; if (!Z) return; this.laduje = true; E.el.hidden = false; E.ciemno(1); const o = await this.ustaw().catch(() => null), T = this; this.laduje = false; const gen = (function* () { T.od = null; yield; yield* T.mrok(0); yield* T.przed(o, mojMecz(Z)); })(); if (!o || !this.wejdz(o, gen)) { E.ciemno(0); E.el.hidden = true; } else E.ciemno(1); }
}
