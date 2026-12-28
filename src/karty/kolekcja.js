// Kolekcja gracza: karty, paczki i talie, zapisane w przeglądarce. Bez DOM, więc działa też w testach (scripts/karty-test.mjs).
// Misje i wygrane partie dają nagrody przez dodaj(id) i dodajPaczki(n).
import { KARTY, TALIE } from './dane.js';
export const ZASADY = { najmniej: 90, budzet: 100, rozdanie: 80, paczekNaStart: 3, wPaczce: 4, maxTalii: 20 }; // talia kosztuje od `najmniej` do `budzet` punktów, liczba kart jest dowolna; na partię dostaje się z niej losowe karty za `rozdanie` punktów
const KLUCZ = 'warszawa3d.karty', WAGI = [12, 8, 4, 1.5], IDY = Object.keys(KARTY); // wagi rzadkości w paczce: zwykła, rzadka, epicka, legendarna
export const CENY = { paczka: 80, karta: [30, 50, 90, 160] }; // sklep w telefonie: paczka czterech losowych kart albo wybrana karta, cena według rzadkości
export const NAZWY = ['Moja talia', 'Nocna zmiana', 'Praski desant', 'Ostatni tramwaj', 'Skład bez składu', 'Same konkrety', 'Betonowe serce', 'Wisła wieczorem', 'Plan B', 'Trzecia zmiana', 'Bilety do kontroli', 'Ekipa spod Pałacu', 'Złota godzina', 'Cisza nocna', 'Kebab o trzeciej', 'Wszystko na raz'];
export const koszt = (k) => k.reduce((a, id) => a + KARTY[id].c, 0);
// Ocena listy kart: czy da się nią grać i czym się wyróżnia.
export function ocena(k) {
  const o = { ile: k.length, koszt: koszt(k), pory: [0, 0, 0], klasy: {}, sila: k.reduce((a, id) => a + KARTY[id].s, 0) }; for (const id of k) { for (const p of KARTY[id].p) o.pory[p]++; o.klasy[KARTY[id].t] = (o.klasy[KARTY[id].t] ?? 0) + 1; }
  return Object.assign(o, { zaDrogo: Math.max(0, o.koszt - ZASADY.budzet), brakuje: Math.max(0, ZASADY.najmniej - o.koszt), dobra: o.koszt <= ZASADY.budzet && o.koszt >= ZASADY.najmniej, naPartie: o.ile ? Math.min(o.ile, Math.round((ZASADY.rozdanie * o.ile) / Math.max(o.koszt, 1))) : 0 });
}
const imienne = (id) => (KARTY[id].e ?? []).flatMap((e) => [e, e.gdy?.jest, e.gdy?.brak, e.lub?.jest].filter(Boolean).flatMap((x) => [].concat(x.karta ?? [], x.bez ?? []))).filter((x) => KARTY[x] && x !== id);
// Karty wymienione z nazwy w działaniu tej karty oraz te, które wymieniają ją.
export const powiazane = (id) => [...new Set([...imienne(id), ...IDY.filter((x) => imienne(x).includes(id))])];

export class Kolekcja {
  constructor(magazyn = globalThis.localStorage, los = Math.random) { this.magazyn = magazyn; this.los = los; this.mam = new Set(); this.nowe = new Set(); this.talie = []; this.glowna = null; this.paczki = 0; this.nr = 1; this.wczytaj(); }
  wczytaj() {
    let d = null; try { d = JSON.parse(this.magazyn?.getItem(KLUCZ) ?? 'null'); } catch { /* uszkodzony zapis traktujemy jak brak */ } if (!d || !Array.isArray(d.mam)) return; const zna = (l) => (Array.isArray(l) ? [...new Set(l)].filter((id) => KARTY[id]) : []);
    this.mam = new Set(zna(d.mam)); this.nowe = new Set(zna(d.nowe).filter((id) => this.mam.has(id))); this.paczki = Math.max(0, d.paczki | 0); this.nr = Math.max(1, d.nr | 0);
    this.talie = (Array.isArray(d.talie) ? d.talie : []).filter((t) => t && t.id).map((t) => ({ id: String(t.id), nazwa: String(t.nazwa ?? NAZWY[0]).slice(0, 24), k: zna(t.k).filter((id) => this.mam.has(id)) })); this.glowna = this.talie.some((t) => t.id === d.glowna) ? d.glowna : this.talie[0]?.id ?? null;
  }
  zapisz() { try { this.magazyn?.setItem(KLUCZ, JSON.stringify({ mam: [...this.mam], nowe: [...this.nowe], talie: this.talie, glowna: this.glowna, paczki: this.paczki, nr: this.nr })); } catch { /* bez zapisu gra dalej działa */ } }
  get pusta() { return !this.mam.size; }
  get wszystkie() { return IDY; }
  brakuje() { return IDY.filter((id) => !this.mam.has(id)); }
  doKupienia() { return this.brakuje().filter((id) => !KARTY[id].zMisji); } // karty z polem `zMisji` daje tylko misja, więc nie ma ich w paczkach ani w sklepie
  // Pierwszy wybór: jedna z talii startowych i kilka paczek na dobry początek.
  start(id) { if (!this.pusta) return null; for (const k of TALIE[id].k) this.mam.add(k); this.paczki += ZASADY.paczekNaStart; const t = this.nowaTalia(TALIE[id].n, TALIE[id].k); this.glowna = t.id; this.zapisz(); return t; }
  dodaj(id) { if (!KARTY[id] || this.mam.has(id)) return false; this.mam.add(id); this.nowe.add(id); this.zapisz(); return true; }
  dodajPaczki(n = 1) { this.paczki += n; this.zapisz(); }
  // Paczka daje karty, których jeszcze nie ma, i zawsze choć jedną lepszą niż zwykła, dopóki takie zostały. Karty trafiają do kolekcji od razu, więc zamknięcie telefonu w połowie nic nie zabiera.
  otworz() {
    if (this.paczki < 1) return []; const wynik = [], losuj = (l) => { let x = this.los() * l.reduce((a, id) => a + WAGI[KARTY[id].r], 0); for (const id of l) if ((x -= WAGI[KARTY[id].r]) < 0) return id; return l.at(-1); };
    while (wynik.length < ZASADY.wPaczce) { const l = this.doKupienia().filter((id) => !wynik.includes(id)), lepsze = l.filter((id) => KARTY[id].r > 0); if (!l.length) break; const ostatnia = wynik.length === ZASADY.wPaczce - 1 && !wynik.some((id) => KARTY[id].r > 0) && lepsze.length; wynik.push(losuj(ostatnia ? lepsze : l)); }
    if (!wynik.length) return []; this.paczki--; for (const id of wynik) { this.mam.add(id); this.nowe.add(id); } this.zapisz(); return wynik.sort((a, b) => KARTY[a].r - KARTY[b].r);
  }
  // Trzy karty w sklepie, inne każdego dnia; kupiona zwalnia miejsce następnej. Ta sama data daje te same karty.
  wSklepie(data = new Date()) { const dzien = data.getFullYear() * 372 + data.getMonth() * 31 + data.getDate(), los = (id) => { let h = dzien; for (const z of id) h = Math.imul(h ^ z.charCodeAt(0), 16777619) >>> 0; h ^= h >>> 15; return Math.imul(h, 2246822519) >>> 0; }; return this.doKupienia().sort((a, b) => los(a) - los(b)).slice(0, 3); }
  obejrzana(id) { if (this.nowe.delete(id)) this.zapisz(); }
  // ---------- talie ----------
  talia(id) { return this.talie.find((t) => t.id === id) ?? null; }
  nowaTalia(nazwa = null, k = []) {
    if (this.talie.length >= ZASADY.maxTalii) return null; const zajete = new Set(this.talie.map((t) => t.nazwa)); const t = { id: `t${this.nr++}`, nazwa: nazwa ?? NAZWY.find((n) => !zajete.has(n)) ?? `Talia ${this.nr}`, k: k.filter((id) => this.mam.has(id)) }; this.talie.push(t); this.glowna ??= t.id; this.zapisz(); return t;
  }
  nazwij(t, nazwa) { const n = nazwa.trim().slice(0, 24); if (n) { t.nazwa = n; this.zapisz(); } }
  usunTalie(id) { this.talie = this.talie.filter((t) => t.id !== id); if (this.glowna === id) this.glowna = this.talie[0]?.id ?? null; this.zapisz(); }
  ustawGlowna(id) { if (this.talia(id)) { this.glowna = id; this.zapisz(); } }
  przelacz(t, id) { if (!this.mam.has(id)) return 'brak'; const i = t.k.indexOf(id); if (i >= 0) t.k.splice(i, 1); else t.k.push(id); this.zapisz(); return i >= 0 ? 'wyjeta' : 'dodana'; }
  // Dokłada z kolekcji karty pasujące do tego, co już jest w talii, dopóki starcza punktów.
  uzupelnij(t) {
    const dodane = []; for (;;) {
      const zostalo = ZASADY.budzet - koszt(t.k), l = [...this.mam].filter((id) => !t.k.includes(id) && KARTY[id].c <= zostalo); if (!l.length) break;
      const O = ocena(t.k), wart = (id) => KARTY[id].c * 0.25 + (O.klasy[KARTY[id].t] ?? 0) * 0.7 + powiazane(id).filter((x) => t.k.includes(x)).length * 3 + this.los() * 2.5; const id = l.reduce((a, b) => (wart(b) > wart(a) ? b : a)); t.k.push(id); dodane.push(id);
    } if (dodane.length) this.zapisz(); return dodane;
  }
}
