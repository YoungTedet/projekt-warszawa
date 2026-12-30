// Kontakty w telefonie gracza, zdobywane w misjach. Bez DOM; ekran: src/ui/telefon.js. Nowy kontakt: wpis w OSOBY i kontakty.dodaj(id).
import { MECHANIK } from '../misje/auto/kwestie.js';
const KLUCZ = 'warszawa3d.kontakty';
export const OSOBY = { heniek: { imie: 'Heniek, mechanik', opis: 'Numer od Ryśka. Odbiera, kiedy chce.', teksty: MECHANIK }, gracjan: { imie: 'Gracjan', opis: 'Programista z korpo. Pisze, zanim pomyśli.', teksty: ['masz u mnie śniadanie', 'STARY', 'nie teraz, jestem na daily'] }, radek: { imie: 'Radek od filmu', opis: 'Zna wszystkich, którzy szukają operatora.', teksty: ['Dzwonisz, a oni czekają. Leć kręcić!', 'Nie mogę gadać, montuję.', 'Kasę wypłacają na miejscu, ja tylko daję numery.'] } };
export class Kontakty {
  constructor(magazyn = globalThis.localStorage) { this.magazyn = magazyn; this.ma = []; this.razy = {}; try { const d = JSON.parse(magazyn?.getItem(KLUCZ) ?? '[]'); if (Array.isArray(d)) this.ma = d.filter((id) => OSOBY[id]); } catch { /* uszkodzony zapis traktujemy jak brak */ } }
  get lista() { return this.ma.map((id) => ({ id, ...OSOBY[id] })); }
  dodaj(id) { if (!OSOBY[id] || this.ma.includes(id)) return false; this.ma.push(id); try { this.magazyn?.setItem(KLUCZ, JSON.stringify(this.ma)); } catch { /* bez zapisu gra dalej działa */ } return true; }
  zadzwon(id) { const l = OSOBY[id].teksty, n = (this.razy[id] = (this.razy[id] ?? -1) + 1); return l[n % l.length]; }
}
export const kontakty = new Kontakty();
