// Portfel gracza, jeden dla całej gry: karty, wyzwania na desce, misje, sklep w telefonie. Bez DOM, więc działa też w testach (scripts/karty-test.mjs).
// Dawanie i płacenie: portfel.dodaj(50, 'Misja: szachista'), portfel.wydaj(40, 'Paczka kart') → false, gdy nie stać. Jednorazowa nagroda: portfel.raz('misja-szachy', 50, 'Misja: szachista').
const KLUCZ = 'warszawa3d.portfel', START = 100, HISTORIA = 30;
export const zl = (n) => `${String(Math.abs(n)).replace(/\B(?=(\d{3})+$)/g, ' ')} zł`;

export class Portfel {
  constructor(magazyn = globalThis.localStorage) { this.magazyn = magazyn; this.sluchacze = new Set(); this.stan = START; this.historia = []; this.odebrane = new Set(); this.wczytaj(); }
  wczytaj() {
    let d = null; try { d = JSON.parse(this.magazyn?.getItem(KLUCZ) ?? 'null'); } catch { /* uszkodzony zapis traktujemy jak brak */ } if (!d || !Number.isFinite(d.stan)) return;
    this.stan = Math.max(0, Math.round(d.stan)); this.historia = (Array.isArray(d.historia) ? d.historia : []).filter((h) => h && Number.isFinite(h.ile)).slice(0, HISTORIA); this.odebrane = new Set(Array.isArray(d.odebrane) ? d.odebrane.map(String) : []);
  }
  zapisz() { try { this.magazyn?.setItem(KLUCZ, JSON.stringify({ stan: this.stan, historia: this.historia, odebrane: [...this.odebrane] })); } catch { /* bez zapisu gra dalej działa */ } }
  naZmiane(f) { this.sluchacze.add(f); return () => this.sluchacze.delete(f); } // f({ stan, ile, za }), ile ujemne = wydatek
  stac(ile) { return this.stan >= ile; }
  ruch(ile, za) { this.stan += ile; this.historia.unshift({ ile, za, kiedy: Date.now() }); this.historia.length = Math.min(this.historia.length, HISTORIA); this.zapisz(); for (const f of this.sluchacze) f({ stan: this.stan, ile, za }); return true; }
  dodaj(ile, za = '') { ile = Math.round(ile); return ile > 0 && this.ruch(ile, za); }
  wydaj(ile, za = '') { ile = Math.round(ile); return ile >= 0 && this.stac(ile) && (!ile || this.ruch(-ile, za)); }
  // Nagroda, którą można dostać tylko raz (pierwsze zaliczenie wyzwania, misja).
  raz(klucz, ile, za = '') { if (this.odebrane.has(klucz)) return false; this.odebrane.add(klucz); return this.dodaj(ile, za); }
}
export const portfel = new Portfel();
