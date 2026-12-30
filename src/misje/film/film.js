// Misja poboczna „Nagraj mi to”: Radek kręci film i szuka operatora. Oskar jedzie za nim na desce z kamerą „Sonia VX-1000”, nagrywa trzy ujęcia, a potem razem oglądają prawdziwe nagranie i patrzą, jak rosną wyświetlenia.
// Mechanika filmowania: filmowanie.js, rozmowy i kamera: ../scena.js, teksty: kwestie.js, przejazdy: miejsce.js, zapłata: wyplata.js, ekran: src/ui/film.js. Opis: docs/misje.md.
import * as THREE from 'three';
import { portfel } from '../../gracz/portfel.js';
import { gracz } from '../../people/miasto.js';
import { STALI } from '../../people/obsada.js';
import { boardModel } from '../../skate/rider.js';
import { EkranFilmu } from '../../ui/film.js';
import { compile } from '../../world/shaders.js';
import { Postac } from '../postac.js';
import { Scena, czasKwestii } from '../scena.js';
import { kameraModel } from './kamera-model.js';
import { Aktor } from './aktor.js';
import { Filmowanie } from './filmowanie.js';
import { zwolnij, zapiszNaDysk } from './nagranie.js';
import { montaz } from './montaz.js';
import { Muzyka } from './muzyka.js';
import { START, UJECIA, odmien, koniecUjecia, startFilmu } from './miejsce.js';
import { wyplata } from './wyplata.js';
import * as K from './kwestie.js';

const { hypot, atan2, max, min, random } = Math, WCZYTAJ = 95, WIDAC = 120, SLYCHAC = 30, WOLA_CO = 9, DOBRE = 60, KOLOR = '#2d6cdf';

export class Film extends Scena {
  constructor(g, { odNowa = false, nazwa = 'film', zapis = { stan: 'nowa', rekord: 0, zarobil: 0 } } = {}) {
    super(g, nazwa, { R: K.IMIE.R }, zapis); if (odNowa) this.zapisz({ stan: 'nowa' }); this.ef = new EkranFilmu(g.hud.root); this.muzyka = new Muzyka(g.sound.mixer); this.wolaT = 3; this.mowiDo = 0; this.nrW = 0; this.trwaPlan = false; this.potem = null; this.zeruj();
    this.postaw(); this.znak();
  }
  // Kto i gdzie czeka: seria kolejnych nagrań (seria/seria.js) podaje tu własne osoby, miejsca i teksty.
  get M() { return START; }
  get T() { return K; }
  get kto() { return { imie: K.IMIE.R, osoba: STALI.radek, kolor: KOLOR, wola: K.WOLA }; }
  start() { return startFilmu(); }
  // Bryła, o którą nie da się wejść, i miejsce omijane przez przechodniów.
  bryl(M) { const r = 0.27, b = { id: 'skater z kamerą', y0: 0, y1: 1.8, rings: [[[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, b]) => [M.x + a, M.z + b])], zywy: true, off: true }; this.g.collision.add(b); this.g.walkers?.post(M.x, M.z, 0.6); return b; }
  postaw() { this.bryla = this.bryl(this.M); }
  zeruj() { this.nr = 0; this.ujecia?.forEach((u) => zwolnij(u.klip)); this.ujecia = []; this.jak = { wersja: 'luz', styl: 'blisko', tytul: 2, wpadka: false, sciema: null, extra: false, muzyka: 'cisza' }; this.trasy = null; this.pomoc = 1; this.klamal = false; this.glebaByla = false; }
  get wToku() { return this.trwaPlan; }
  get zalatwione() { return this.zapis.stan === 'zrobione'; }
  cel() { return null; } // w trakcie ujęcia minimapa jest schowana, a poza nim nic nie czeka w innym miejscu
  znak() { const m = this.g.minimap(), on = !this.zalatwione && !this.trwaPlan; if (!m || this.znakOn === on) return; this.znakOn = on; m.znaki = m.znaki.filter((q) => q.id !== 'film'); if (on) m.znaki.push({ id: 'film', x: this.M.x, z: this.M.z, typ: 'film' }); }
  menu() { return { label: 'Misja: Nagraj mi to', sub: this.zalatwione ? `Najlepszy film: ${this.zapis.rekord} na 100. Wybierz, żeby nakręcić kolejny.` : 'Na placu przed Pałacem skater szuka kogoś, kto go nagra.', value: this.trwaPlan ? 'trwa' : this.zalatwione ? 'zaliczona' : 'nowa', act: () => { const g = this.g; g.skate.menu.close(); if (this.trwaPlan || this.scena) return; if (g.skate.active) g.toggleBoard(); g.goTo(...this.start()); } }; }

  // ---------- wczytanie i życie na placu ----------
  wczytaj() {
    return (this.praca ??= (async () => {
      const g = this.g, f = await gracz(this.kto.osoba, g.renderer), P = (this.R = new Postac(f)); f.mesh.name = this.kto.imie; this.grupa = new THREE.Group(); this.grupa.add(f.mesh); this.deska = boardModel(); this.deska.traverse((o) => { if (o.material?.userData?.rodzaj === 'olejne') o.material.color.set(this.kto.kolor); }); this.root = new THREE.Group(); this.root.name = 'film'; this.vx = kameraModel(); this.root.add(this.grupa, this.deska, this.vx); g.scene.add(this.root);
      this.osoby.R = P; this.naMiejsce(); this.aktor = new Aktor(g, f.blizniak(), this.kto.kolor); const siatki = []; for (const o of [this.root, this.aktor.rider.root]) o.traverse((m) => { if (m.isMesh) siatki.push(m); }); await compile(g.renderer, siatki, g.camera, g.scene, g.target()); /* bez zacięcia przy pierwszym pokazaniu */ this.F = this.stareF ??= new Filmowanie(g, this.aktor, this.ef); this.F.aktor = this.aktor; this.bryla.off = false;
    })().catch((e) => { console.warn('Misja z filmem:', e.message); this.blad = true; }));
  }
  naMiejsce() { this.stoiR(this.M.x, this.M.z, 2.4); this.R.robi('idle', 0); this.R.krok(0.05); }
  stoiR(x, z, ang) { this.R.staw(x, 0, z, ang); this.R.naScene(this.grupa); this.deska.position.set(x - 0.7 * Math.sin(ang) * -1, 0, z + 0.7 * Math.cos(ang) * -1); this.deska.rotation.y = ang; this.vx.position.set(x - 0.55 * Math.sin(ang) + 0.3 * Math.cos(ang), 0, z + 0.55 * Math.cos(ang) + 0.3 * Math.sin(ang)); this.vx.rotation.y = -ang - 0.5; this.naCo.kamera = [this.vx.position.x, 0.12, this.vx.position.z]; this.widacR(true); }
  widacR(on) { this.root.visible = on; this.bryla.off = !on || hypot(this.R.x - this.M.x, this.R.z - this.M.z) > 0.5; }
  po(plotno) { this.F?.po(plotno); }
  krok(dt, me, deska) {
    this.znak(); this.podpowiedz = null; if (this.F?.trwa) return this.F.krok(dt); const d = hypot(me.x - this.M.x, me.z - this.M.z); if (d < WCZYTAJ) this.wczytaj(); const R = this.R; if (!R || !this.F) return; this.root.visible = d < WIDAC; if (!this.root.visible) return;
    this.mowiDo -= dt; R.mowi = this.mowiDo > 0 ? 1 : 0; R.wzrok = d < 22 ? [me.x, me.y + 1.6, me.z] : null; if (d < 22) { const r = atan2(Math.sin(atan2(me.z - R.z, me.x - R.x) - R.ang), Math.cos(atan2(me.z - R.z, me.x - R.x) - R.ang)); if (Math.abs(r) > 0.5) this.obraca = true; if (this.obraca) { R.ang += Math.sign(r) * min(Math.abs(r), dt * 2.4); if (Math.abs(r) < 0.04) this.obraca = false; } }
    R.robi(this.mowiDo > 0 && d > 3 ? 'wola' : 'idle'); R.krok(dt); R.naScene(this.grupa); if (!this.zalatwione && d < SLYCHAC && d > 3.2 && (this.wolaT -= dt) < 0) { this.wolaT = WOLA_CO; this.wola(this.kto.wola[this.nrW++ % this.kto.wola.length]); }
    if (d < 2.9 && !(deska && me.v > 1.5) && Math.abs(me.y) < 0.6) this.podpowiedz = this.kto.imie;
  }
  wola(q) { const dur = czasKwestii(q.tekst) + 0.5; this.mowiDo = dur; this.g.captions()?.bubbles.say({ key: 'radek', group: 'radek', kto: this.kto.imie, tekst: q.tekst, mood: 'krzyk', dur, src: () => { const [x, y, z] = this.R.oczy(); return { x, y, z, top: y + 0.24 }; } }); this.glos(q); }

  // ---------- sceny ----------
  zagadaj() { if (this.podpowiedz !== this.kto.imie || this.scena || !this.F) return false; const m = this.g.mover, me = this.g.skate.active ? this.g.skate.skater : m, d = hypot(me.x - this.M.x, me.z - this.M.z) || 1, ux = (me.x - this.M.x) / d, uz = (me.z - this.M.z) / d; this.podpowiedz = null; return this.scenaZ(this.uRadka(), this.M.x, this.M.z, [this.M.x + ux * 1.35, this.M.z + uz * 1.35]); }
  // Rozmowa z Radkiem stojącym w (x, z); Oskar staje w `stoi`.
  scenaZ(gen, x, z, stoi) { const a = atan2(stoi[1] - z, stoi[0] - x); this.stoiR(x, z, a); this.R.robi('listen', 0); this.widokZOczu = null; return this.zacznij(gen, { z: this.R, stoi, deska: { x: stoi[0] - Math.sin(a) * 0.7, z: stoi[1] + Math.cos(a) * 0.7, dir: a } }); }
  ruch(dt) { this.R.krok(dt); this.R.naScene(this.grupa); }
  // Co wynika ze słów Oskara.
  skutek(s) { const J = this.jak; if (s === 'ostro' || s === 'luz') J.wersja = s; else if (s === 'blisko' || s === 'szeroko') J.styl = s; else if (/^t\d$/.test(s)) J.tytul = Number(s[1]); else if (s === 'punk' || s === 'bity' || s === 'cisza') J.muzyka = s; else if (s === 'wpadka') J.wpadka = true; else if (s === 'kasuje') J.extra = true; else if (s === 'szczery') this.pomoc = 1.5; else if (s === 'sciema') this.klamal = true; else if (s === 'przeprosil' || s === 'styl') J.sciema = s; else if (s === 'sztuka') this.znajomi = true; }
  poScenie() { this.muzyka.stop(); this.ef.naStol(null); const f = this.potem; this.potem = null; if (f) f(); else { this.trwaPlan = false; this.ef.zamknij(); this.widacR(true); } }
  // Ciemny ekran zostaje między sceną a ujęciem.
  *doUjecia() { yield* this.mrok(1); this.ef.zamknij(true); this.potem = () => this.ujecie(); }

  *uRadka() {
    this.zeruj(); yield* this.czekaj(0.4);
    if (this.zalatwione) { if ((yield* this.rozmowa(K.ZNOWU)) !== 'tak') return; }
    else { yield* this.rozmowa(K.POCZATEK); }
    yield* this.rozmowa(K.RYZYKO); yield* this.rozmowa(K.STYL); yield* this.rozmowa(K.START); this.trwaPlan = true; yield* this.doUjecia();
  }
  ujecie() {
    const U = UJECIA[this.nr], J = this.jak; this.trasy ??= UJECIA.map((q) => (this.zalatwione ? odmien(q[J.wersja], J.wersja) : q[J.wersja])); let T = this.trasy[this.nr]; this.widacR(false);
    // Na ostro Radek raz w trakcie filmu może się przewrócić na ostatnim triku; dobrze sfilmowana gleba też jest coś warta.
    if (J.wersja === 'ostro' && !this.glebaByla && this.nr > 0 && random() < (this.nr === 1 ? 0.4 : 0.7)) { this.glebaByla = true; T = { ...T, triki: T.triki.map((q, i) => (i === T.triki.length - 1 && q.co !== 'slizg' ? { ...q, gleba: true } : i === 0 && T.triki.at(-1).co === 'slizg' ? { ...q, gleba: true } : q)) }; }
    this.F.start({ trasa: T, styl: J.styl, bok: U.bok, pomoc: this.pomoc, czeka: this.pomoc > 1 ? 5 : 7, nazwa: `Ujęcie ${this.nr + 1} z ${UJECIA.length}: ${U.nazwa}`, opis: J.styl === 'blisko' ? 'Z bliska: skater ma wypełniać kadr' : 'Szeroko: cała postać i kawałek miasta', naKoniec: (w) => this.poUjeciu(U, w) });
  }
  poUjeciu(U, w) {
    w.klip.then((klip) => { w.klip = klip; }); const { skater, stoi } = koniecUjecia(U.luz.droga), s = this.g.skate.skater; s.place(stoi[0], stoi[1], s.dir); this.g.skate.carry.stop();
    const gen = { gotowe: () => this.pokaz(U, w), 'jego gleba': () => this.wywalil(w), gleba: () => this.powtorka(this.T.TY_LEZYSZ), zgubiony: () => this.powtorka(this.T.ZGUBIONY), przerwane: () => this.przerwane() }[w.powod](); if (!this.scenaZ(gen, ...skater, stoi)) { this.potem = null; this.trwaPlan = false; this.ef.zamknij(); this.naMiejsce(); return; }
    this.od = null; this.ekran.ciemno(1); this.ef.zamknij();
  }
  *wstep() { yield* this.czekaj(0.3); yield* this.mrok(0); }
  *powtorka(l) { yield* this.wstep(); yield* this.rozmowa(l); yield* this.doUjecia(); }
  *przerwane() { yield* this.wstep(); yield* this.rozmowa(this.T.PRZERWANE); if ((yield* this.rozmowa([{ wybor: this.T.PRZERWANE_WYBOR }])) === 'koniec') { yield* this.mrok(1); this.naMiejsceZGraczem(); yield* this.mrok(0); return; } yield* this.doUjecia(); }
  *wywalil(w) { yield* this.wstep(); const g = w.triki.find((q) => q.gleba); yield* this.rozmowa(g?.ok ? this.T.WYWALIL : this.T.POZA_KADREM); yield* this.doUjecia(); }
  // Po ujęciu: karta z oceną, a gracz decyduje, czy zostaje, czy powtórka, i czy mówi prawdę.
  *pokaz(U, w) {
    yield* this.wstep(); yield* this.rozmowa([K.PO[this.nr]]); this.ef.kino(true); this.ef.wynik(w, U.nazwa); this.ef.planszaTekst(null); for (let t = 0; !w.klip?.url && w.klip !== null && t < 2.6; ) t += yield; const u = { nazwa: U.nazwa, klip: w.klip?.url ? w.klip : null, slad: w.slad, triki: w.triki, czas: w.czas, ocena: w.ocena, wada: w.wada, petardy: w.petardy }; this.ef.pusc(u);
    const co = yield* this.rozmowaZFilmem([{ wybor: w.ocena >= DOBRE ? K.DOBRZE : K.SLABO }]); this.ef.kino(false); const stare = this.ujecia[this.nr]; if (!stare || u.ocena >= stare.ocena) { zwolnij(stare?.klip); this.ujecia[this.nr] = u; } else zwolnij(u.klip); // zostaje lepsza wersja
    if (co === 'znowu') { this.klamal = false; return yield* this.doUjecia(); } this.pomoc = 1; this.nr++; if (this.nr < UJECIA.length) return yield* this.doUjecia(); yield* this.premiera();
  }
  // Rozmowa, w której obok leci film.
  *rozmowaZFilmem(l) { const r = this.rozmowa(l); let q = r.next(); while (!q.done) { const dt = yield; if (this.ef.u && this.ef.graj(dt)) this.ef.pusc(this.ef.u); q = r.next(dt); } return q.value; }

  *premiera() {
    const J = this.jak, l = this.ujecia; yield* this.rozmowa(K.MONTAZ); yield* this.seans(l, K.TYTULY[J.tytul], J.muzyka);
    const srednia = l.reduce((n, u) => n + u.ocena, 0) / l.length; if (this.klamal && srednia < DOBRE) yield* this.rozmowa(K.SCIEMA_WYSZLA); const W = wyplata(l.map((u) => u.ocena), { ...J, petardy: l.reduce((n, u) => n + (u.petardy ?? 0), 0) }); yield* this.rozmowa(K.OCENY[W.poziom]);
    const Q = K.KOMENTARZE, wada = l.filter((u) => u.wada).sort((a, b) => a.ocena - b.ocena)[0]?.wada, kom = [...Q[W.poziom], ...(J.wpadka ? [Q.wpadka] : []), ...(W.poziom !== 'swietny' && wada ? [Q[wada]] : W.ocena >= DOBRE ? [Q[J.wersja]] : [])].slice(0, 4); yield* this.wyswietlenia(l, K.TYTULY[J.tytul], W.wysw, kom);
    // Za kolejny film płaci tylko to, o co jest lepszy od poprzednich.
    const kasa = max(0, W.zl - this.zapis.zarobil); if (kasa) portfel.dodaj(kasa, 'Misja: Nagraj mi to'); this.ef.kasa(kasa ? `+${kasa} zł` : 'Bez dopłaty: poprzedni film był lepszy'); this.zapisz({ stan: 'zrobione', rekord: max(this.zapis.rekord, W.ocena), zarobil: max(this.zapis.zarobil, W.zl) }); this.znak();
    yield* this.rozmowaZFilmem(K.FINAL[W.poziom]); if (l.some((u) => u.klip)) { this.ekran.mowa(null); if ((yield* this.wyborZFilmem(['Zapisz film na dysk', 'Dalej'], 1)) === 0) l.forEach((u, i) => u.klip && setTimeout(() => zapiszNaDysk(u.klip, `Nagraj mi to ${i + 1}`), i * 400)); } this.ef.kino(false); yield* this.rozmowa(K.KONIEC); yield* this.mrok(1); this.naMiejsceZGraczem(); yield* this.mrok(0);
  }
  // Zmontowany film: cięcia na triki, a na końcu najlepszy moment w zwolnionym tempie.
  *seans(l, tytul, muzyka) {
    this.muzyka.graj(muzyka); this.ekran.wybor(null); this.ef.kino(true, true); this.ef.znaki.replaceChildren(); this.ef.planszaTekst(tytul, 'Zdjęcia: Oskar'); yield* this.czekaj(2.2);
    this.ef.naStol(l); for (const c of montaz(l)) { this.muzyka.przytlum(!!c.powtorka); this.ef.ciecie(c); yield; for (;;) { const dt = yield; this.muzyka.krok(); this.ekran.dalej(this.dalejNapis().replace('dalej', 'przewiń')); if (this.ef.grajCiecie(dt) || this.we.a || this.mysz.klik) break; } } this.ekran.dalej(null); this.muzyka.stop(); this.ef.naStol(null); this.ef.kino(false); yield* this.czekaj(0.3);
  }
  // Licznik wyświetleń i komentarze [[kto, tekst], …]; na końcu na ekranie zostaje strona filmu.
  *wyswietlenia(l, tytul, wysw, kom) {
    this.ef.kino(true); this.ef.strona(tytul); this.ef.pusc(l.reduce((a, b) => (b.ocena > a.ocena ? b : a))); const ile = 5.5; let nk = 0;
    for (let t = 0; t < ile; ) { const dt = yield; t += dt; const k = min(1, t / ile); this.ef.ile(wysw * (1 - (1 - k) ** 3)); if (this.ef.graj(dt)) this.ef.pusc(this.ef.u); if (nk < kom.length && t > 0.9 + nk * 1.1) this.ef.komentarz(...kom[nk++]); if (this.we.a || this.mysz.klik) t = max(t, ile - 0.01); } while (nk < kom.length) this.ef.komentarz(...kom[nk++]); this.ef.ile(wysw);
  }
  *wyborZFilmem(l, nie) { const r = this.wybor(l, nie); let q = r.next(); while (!q.done) { const dt = yield; if (this.ef.graj(dt)) this.ef.pusc(this.ef.u); q = r.next(dt); } return q.value; }
  // Obaj wracają tam, gdzie Radek stoi na co dzień.
  naMiejsceZGraczem() { const [x, z] = this.start(), d = hypot(x - this.M.x, z - this.M.z), p = [this.M.x + ((x - this.M.x) / d) * 1.6, this.M.z + ((z - this.M.z) / d) * 1.6]; this.stoiR(this.M.x, this.M.z, atan2(p[1] - this.M.z, p[0] - this.M.x)); this.stoje(...p); this.widokZOczu = null; }
}
