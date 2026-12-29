// Kolekcja gracza: karty, paczki i talie, zapisane w przeglądarce. Bez DOM, więc działa też w testach (scripts/karty-test.mjs).
// Misje i wygrane partie dają nagrody przez dodaj(id) i dodajPaczki(n).
import { KARTY, TALIE } from './dane.js';
export const ZASADY = { najmniej: 90, budzet: 100, rozdanie: 80, paczekNaStart: 3, maxTalii: 20 }; // talia kosztuje od `najmniej` do `budzet` punktów, liczba kart jest dowolna; na partię dostaje się z niej losowe karty za `rozdanie` punktów
const KLUCZ = 'warszawa3d.karty', WAGI = [12, 8, 4, 1.5], IDY = Object.keys(KARTY); // wagi rzadkości w paczce: zwykła, rzadka, epicka, legendarna
// Rodzaje paczek: `ile` kart, z jakich klas (`klasy`, bez pola ze wszystkich) i od jakiej rzadkości jest gwarantowana jedna karta (`od`). Pojedynczych kart nie da się kupić.
// Na razie sprzedaje je aplikacja w telefonie. Sklep w mieście ma brać cenę stąd i wołać kolekcja.dodajPaczki(1, 'ekipa').
export const PACZKI = {
  miejska: { n: 'Miejska', o: 'Ze wszystkich klas', cena: 80, ile: 4, od: 1 },
  mury: { n: 'Mury miasta', o: 'Budynki i Miejsca', klasy: 'BM', cena: 90, ile: 3, od: 1 },
  ekipa: { n: 'Ekipa', o: 'Typy i Stwory', klasy: 'TZ', cena: 90, ile: 3, od: 1 },
  wynos: { n: 'Na wynos', o: 'Szama i W ruchu', klasy: 'SR', cena: 90, ile: 3, od: 1 },
  zlota: { n: 'Złota', o: 'Ze wszystkich klas', cena: 160, ile: 4, od: 2 },
};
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
  constructor(magazyn = globalThis.localStorage, los = Math.random) { this.magazyn = magazyn; this.los = los; this.mam = new Set(); this.nowe = new Set(); this.talie = []; this.glowna = null; this.paczki = 0; this.inne = {}; this.nr = 1; this.wczytaj(); }
  wczytaj() {
    let d = null; try { d = JSON.parse(this.magazyn?.getItem(KLUCZ) ?? 'null'); } catch { /* uszkodzony zapis traktujemy jak brak */ } if (!d || !Array.isArray(d.mam)) return; const zna = (l) => (Array.isArray(l) ? [...new Set(l)].filter((id) => KARTY[id]) : []);
    this.mam = new Set(zna(d.mam)); this.nowe = new Set(zna(d.nowe).filter((id) => this.mam.has(id))); this.paczki = Math.max(0, d.paczki | 0); this.inne = Object.fromEntries(Object.keys(PACZKI).filter((r) => r !== 'miejska' && d.inne?.[r] > 0).map((r) => [r, d.inne[r] | 0])); this.nr = Math.max(1, d.nr | 0);
    this.talie = (Array.isArray(d.talie) ? d.talie : []).filter((t) => t && t.id).map((t) => ({ id: String(t.id), nazwa: String(t.nazwa ?? NAZWY[0]).slice(0, 24), k: zna(t.k).filter((id) => this.mam.has(id)) })); this.glowna = this.talie.some((t) => t.id === d.glowna) ? d.glowna : this.talie[0]?.id ?? null;
  }
  zapisz() { try { this.magazyn?.setItem(KLUCZ, JSON.stringify({ mam: [...this.mam], nowe: [...this.nowe], talie: this.talie, glowna: this.glowna, paczki: this.paczki, inne: this.inne, nr: this.nr })); } catch { /* bez zapisu gra dalej działa */ } }
  get pusta() { return !this.mam.size; }
  get wszystkie() { return IDY; }
  brakuje() { return IDY.filter((id) => !this.mam.has(id)); }
  // Brakujące karty, które mogą być w paczce danego rodzaju. Kart z polem `zMisji` nie ma w żadnej, daje je tylko misja.
  pula(rodzaj = 'miejska') { const kl = PACZKI[rodzaj].klasy; return this.brakuje().filter((id) => !KARTY[id].zMisji && (!kl || kl.includes(KARTY[id].t))); }
  // Czy paczka da to, co obiecuje: choć jedną nową kartę, a złota także choć jedną epicką albo legendarną.
  maSens(rodzaj) { const l = this.pula(rodzaj); return PACZKI[rodzaj].od > 1 ? l.some((id) => KARTY[id].r >= PACZKI[rodzaj].od) : l.length > 0; }
  // Pierwszy wybór: jedna z talii startowych i kilka paczek na dobry początek.
  start(id) { if (!this.pusta) return null; for (const k of TALIE[id].k) this.mam.add(k); this.paczki += ZASADY.paczekNaStart; const t = this.nowaTalia(TALIE[id].n, TALIE[id].k); this.glowna = t.id; this.zapisz(); return t; }
  dodaj(id) { if (!KARTY[id] || this.mam.has(id)) return false; this.mam.add(id); this.nowe.add(id); this.zapisz(); return true; }
  // Zwykłe paczki liczy `paczki`, pozostałe rodzaje `inne`.
  ilePaczek(rodzaj = null) { return rodzaj === 'miejska' ? this.paczki : rodzaj ? this.inne[rodzaj] ?? 0 : this.paczki + Object.values(this.inne).reduce((a, n) => a + n, 0); }
  dodajPaczki(n = 1, rodzaj = 'miejska') { if (rodzaj === 'miejska') this.paczki += n; else if (PACZKI[rodzaj]) this.inne[rodzaj] = (this.inne[rodzaj] ?? 0) + n; this.zapisz(); }
  // Paczka daje tylko karty, których jeszcze nie ma, i zawsze choć jedną lepszą (`od`), dopóki takie zostały. Karty trafiają do kolekcji od razu, więc zamknięcie gry w połowie nic nie zabiera.
  otworz(rodzaj = 'miejska') {
    const P = PACZKI[rodzaj]; if (this.ilePaczek(rodzaj) < 1) return []; const wynik = [], losuj = (l) => { let x = this.los() * l.reduce((a, id) => a + WAGI[KARTY[id].r], 0); for (const id of l) if ((x -= WAGI[KARTY[id].r]) < 0) return id; return l.at(-1); };
    while (wynik.length < P.ile) { const l = this.pula(rodzaj).filter((id) => !wynik.includes(id)), lepsze = l.filter((id) => KARTY[id].r >= P.od); if (!l.length) break; const ostatnia = wynik.length === P.ile - 1 && !wynik.some((id) => KARTY[id].r >= P.od) && lepsze.length; wynik.push(losuj(ostatnia ? lepsze : l)); }
    if (!wynik.length) return []; this.dodajPaczki(-1, rodzaj); for (const id of wynik) { this.mam.add(id); this.nowe.add(id); } this.zapisz(); return wynik.sort((a, b) => KARTY[a].r - KARTY[b].r);
  }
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
