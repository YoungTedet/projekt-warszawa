// Seria kolejnych nagrań po „Nagraj mi to”: dziesięć osób w dziesięciu miejscach, jedna odblokowuje następną. Kto, gdzie i o czym mówi: zlecenia.js, linie trików: miejsca.js. Filmowanie, podgląd, gleby i premiera są z misji z Radkiem (../film.js).
import { kontakty } from '../../../gracz/kontakty.js';
import { portfel } from '../../../gracz/portfel.js';
import { ranking } from '../../../gracz/ranking.js';
import { wiadomosci } from '../../../gracz/wiadomosci.js';
import { gracz } from '../../../people/miasto.js';
import { STALI } from '../../../people/obsada.js';
import { STYLE } from '../ocena.js';
import { Film } from '../film.js';
import { zwolnij } from '../nagranie.js';
import { odmien } from '../miejsce.js';
import { honorarium } from '../wyplata.js';
import { LINIE } from './miejsca.js';
import * as Z from './zlecenia.js';

const { hypot, max } = Math, L = Z.ZLECENIA, DALEKO = 60, SMS_PO = 6; // m: z takiej odległości nie widać już, że w miejscu poprzedniej osoby jest pusto; s: po tylu sekundach spokoju Radek pisze o następnej

export class Seria extends Film {
  // film: misja z Radkiem, która otwiera serię; nr: od razu to zlecenie (?misja=nagranie&nr=3), bez zmieniania zapisu.
  constructor(g, { film, nr = null } = {}) { super(g, { nazwa: 'nagrania', zapis: { zrobione: {}, sms: [] } }); this.film = film; this.wymus = nr; this.i = this.aktualne ?? 0; this.imiona.R = this.q.imie; this.smsZa = SMS_PO; }
  postaw() { this.i = 0; this.bryly = L.map((q) => this.bryl(Z.gdzieStoi(q))); }
  get bryla() { return this.bryly[this.i]; }
  get q() { return L[this.i ?? 0]; } // osoba, która teraz stoi na swoim miejscu
  get M() { return Z.gdzieStoi(this.q); }
  get T() { return Z.WSPOLNE; }
  get kto() { const q = this.q; return { imie: q.imie, osoba: STALI[q.osoba], kolor: q.kolor, wola: q.wola }; }
  start() { return Z.startZlecenia(this.q); }
  get otwarta() { return this.wymus !== null || !!this.film?.zalatwione; }
  get aktualne() { return this.wymus ?? Z.nastepne(this.zapis?.zrobione ?? {}, this.otwarta); }
  get komplet() { return L.every((q) => this.zapis.zrobione[q.id]); }
  get ile() { return L.filter((q) => this.zapis.zrobione[q.id]).length; }
  get zalatwione() { return !!this.zapis.zrobione[this.q.id]; }
  czeka(id) { const i = this.aktualne; return i !== null && !this.komplet && L[i].id === id; } // czy to zlecenie jest teraz na mapach
  znak() { const m = this.g.minimap?.(); if (!m || !this.bryly) return; const i = this.trwaPlan || (this.komplet && this.wymus === null) ? null : this.aktualne, q = i === null ? null : L[i]; if (this.znakOn === (q?.id ?? null)) return; this.znakOn = q?.id ?? null; m.znaki = m.znaki.filter((w) => w.id !== 'nagrania'); if (q) m.znaki.push({ id: 'nagrania', ...Z.gdzieStoi(q), typ: 'film' }); }
  menu() {
    const n = this.aktualne, q = n === null ? null : L[n]; return { label: 'Misje: kolejne nagrania', sub: !q ? 'Najpierw nakręć film Radkowi na placu przed Pałacem.' : this.komplet ? `Wszystkie filmy gotowe. Najsłabszy ma ${this.zapis.zrobione[q.id].rekord} na 100: ${q.imie}, ${q.miejsce}.` : `${q.imie}, ${q.miejsce}. ${q.opis}.`, value: this.trwaPlan ? 'trwa' : !q ? 'zamknięte' : `${this.ile} z ${L.length}`,
      act: () => { const g = this.g; if (!q || this.trwaPlan || this.scena) return; g.skate.menu.close(); if (g.skate.active) g.toggleBoard(); g.goTo(...Z.startZlecenia(q)); } };
  }

  // ---------- kto stoi na miejscu ----------
  krok(dt, me, deska) {
    this.znak(); if (this.F?.trwa) return this.F.krok(dt); this.podpowiedz = null; this.radekPisze(dt); const n = this.aktualne; if (n === null) return;
    if (n !== this.i && !this.trwaPlan && !this.zmienia) { const M = this.M; if (!this.R || hypot(me.x - M.x, me.z - M.z) > DALEKO) this.zmien(n); }
    if (!this.zmienia && n === this.i) super.krok(dt, me, deska); else if (this.R && !this.zmienia) super.krok(dt, me, false);
  }
  // Poprzednia osoba schodzi ze sceny, a następna wczyta się, gdy gracz podejdzie.
  zmien(n) {
    const po = () => { this.root?.removeFromParent(); this.aktor?.rider.root.removeFromParent(); if (this.bryla) this.bryla.off = true; this.R = this.aktor = this.root = this.F = null; this.osoby = {}; this.praca = null; this.i = n; this.imiona.R = this.q.imie; this.zmienia = false; this.zeruj(); }; if (!this.praca) return po(); this.zmienia = true; this.praca.then(po);
  }
  // SMS od Radka: przychodzi raz, gdy odblokuje się kolejna osoba.
  radekPisze(dt) {
    if (!this.otwarta || this.wymus !== null || this.trwaPlan) return; const k = this.komplet ? 'koniec' : L[this.aktualne].id; if (this.zapis.sms.includes(k) || (this.smsZa -= dt) > 0) return;
    this.smsZa = SMS_PO; this.zapisz({ sms: [...this.zapis.sms, k] }); kontakty.dodaj('radek'); wiadomosci.pisz('radek', [['on', k === 'koniec' ? Z.SMS_KONIEC : L[this.aktualne].sms]]);
  }

  // ---------- scenariusz ----------
  skutek(s) { if (s === 'stala') this.jak.stala = true; else if (s !== 'odwysw') super.skutek(s); }
  *uRadka() {
    const q = this.q; this.zeruj(); this.proba = 0; Object.assign(this.jak, { styl: q.styl ?? 'blisko', wersja: q.wersja ?? 'luz' }); yield* this.czekaj(0.4);
    if (this.zalatwione) { if ((yield* this.rozmowa(Z.ZNOWU)) !== 'tak') return; this.jak.wersja = 'ostro'; } else yield* this.rozmowa(q.poczatek); this.trwaPlan = true; yield* this.doUjecia();
  }
  ujecie() {
    const q = this.q, J = this.jak, U = { ...LINIE[q.linia], nazwa: q.tytul }; let T = U[J.wersja]; if (this.zalatwione) T = odmien(T, J.wersja); this.widacR(false); if (q.pora !== undefined) this.g.pora(q.pora); this.proba++;
    if (q.gleba && !this.glebaByla) { this.glebaByla = true; T = { ...T, triki: T.triki.map((t, i) => (i === T.triki.length - 1 ? { ...t, gleba: true } : t)) }; }
    this.F.start({ trasa: T, styl: J.styl, bok: U.bok, pomoc: this.pomoc, czeka: this.pomoc > 1 ? 5 : 7, nazwa: q.podejscia ? `${q.tytul}, próba ${this.proba} z ${q.podejscia}` : q.tytul, opis: `${{ blisko: 'Z bliska', szeroko: 'Szeroko', nogi: 'Tylko nogi i deska', zdaleka: 'Z daleka, użyj zbliżenia' }[J.styl]}. Cel: ${Z.cel(q)}`, naKoniec: (w) => this.poUjeciu(U, w, T) });
  }
  poUjeciu(U, w, T) { this.plan = T; super.poUjeciu(U, w); if (!this.trwaPlan) this.g.pora(null); }
  get prob() { return this.q.podejscia ? this.q.podejscia - this.proba : Infinity; } // ile prób zostało
  *doUjecia() { if (this.prob <= 0) { if (this.ujecia[0]) return yield* this.premiera(); yield* this.rozmowa(Z.KONIEC_PROB); return yield* this.wracamy(); } yield* super.doUjecia(); }
  *wracamy() { yield* this.mrok(1); this.naMiejsceZGraczem(); yield* this.mrok(0); }
  // Gleba skatera nie zabiera próby, bo to nie wina operatora.
  *wywalil(w) { this.proba--; yield* super.wywalil(w); }
  *pokaz(U, w) {
    const q = this.q; yield* this.wstep(); yield* this.rozmowa([Z.PO[this.proba % Z.PO.length]]); this.ef.kino(true); this.ef.wynik(w, U.nazwa); this.ef.planszaTekst(null); for (let t = 0; !w.klip?.url && w.klip !== null && t < 2.6; ) t += yield; const u = { nazwa: U.nazwa, klip: w.klip?.url ? w.klip : null, slad: w.slad, triki: w.triki, czas: w.czas, ocena: w.ocena, wada: w.wada, petardy: w.petardy }; this.ef.pusc(u);
    const brak = Z.czegoBrak(q, w, this.plan); if (brak) {
      yield* this.rozmowaZFilmem(Z.BRAKI[brak]); const co = this.prob > 0 ? yield* this.rozmowaZFilmem([{ wybor: Z.WYBOR_BRAK }]) : 'znowu'; this.ef.kino(false); zwolnij(u.klip); if (co === 'koniec') return yield* this.ujecia[0] ? this.premiera() : this.wracamy(); return yield* this.doUjecia();
    }
    const co = this.prob > 0 ? yield* this.rozmowaZFilmem([{ wybor: Z.WYBOR_DOBRZE }]) : 'dalej'; this.ef.kino(false); const stare = this.ujecia[0]; if (!stare || u.ocena >= stare.ocena) { zwolnij(stare?.klip); this.ujecia[0] = u; } else zwolnij(u.klip); // zostaje lepsza wersja
    this.pomoc = 1; if (co === 'znowu') return yield* this.doUjecia(); yield* this.premiera();
  }
  *premiera() {
    const q = this.q, J = this.jak, u = this.ujecia[0], stary = this.zapis.zrobione[q.id], l = [u]; yield* this.seans(l, q.tytul, q.muzyka); yield* this.rozmowa(q.dobrze); const W = honorarium(u.ocena, this.i, { ...J, muzyka: q.muzyka, petardy: u.petardy ?? 0 }); yield* this.wyswietlenia(l, q.tytul, W.wysw, [...q.komentarze, Z.OKLASKI[W.poziom]]);
    // Poprawiony film płaci tylko tyle, o ile jest lepszy.
    const kasa = max(0, W.zl - (stary?.zarobil ?? 0)); if (kasa) portfel.dodaj(kasa, `Nagranie: ${q.imie}`); this.ef.kasa(kasa ? `+${kasa} zł` : 'Bez dopłaty: poprzedni film był lepszy'); const nowe = !stary; this.wymus = null; this.zapisz({ zrobione: { ...this.zapis.zrobione, [q.id]: { rekord: max(stary?.rekord ?? 0, W.ocena), zarobil: max(stary?.zarobil ?? 0, W.zl), wysw: max(stary?.wysw ?? 0, W.wysw) } } });
    if (nowe) { ranking.raz(`nagranie-${q.id}`, 8 + this.i, `Nagranie: ${q.imie}`); yield* this.rozmowaZFilmem(q.koniec); } else yield* this.wyborZFilmem(['Dalej'], 0); this.ef.kino(false); this.smsZa = SMS_PO; yield* this.wracamy();
  }
  poScenie() { const dalej = !!this.potem; super.poScenie(); if (!dalej) this.g.pora(null); }
}
