// Wiadomości w telefonie gracza: wątki z ludźmi z misji. Bez DOM; ekran i powiadomienie: src/ui/telefon.js.
// Misja pisze przez pisz(id, teksty), pyta przez zapytaj(id, { o: ['odpowiedź', …], zrob(i) }), a id to wpis z OSOBY w kontakty.js. Pytania nie są zapisywane: po odświeżeniu strony misja zadaje je od nowa.
import { OSOBY } from './kontakty.js';
const KLUCZ = 'warszawa3d.wiadomosci', ILE = 80;
export class Wiadomosci {
  constructor(magazyn = globalThis.localStorage, czekaj = (s) => new Promise((r) => setTimeout(r, s * 1000))) {
    Object.assign(this, { magazyn, czekaj }); this.watki = []; this.pyta = {}; this.pisza = {}; this.serie = {}; this.sluchacze = [];
    try { const d = JSON.parse(magazyn?.getItem(KLUCZ) ?? '[]'); if (Array.isArray(d)) this.watki = d.filter((w) => OSOBY[w?.id] && Array.isArray(w.l)); } catch { /* uszkodzony zapis traktujemy jak brak */ }
  }
  // f(id, tekst): tekst jest tylko przy nowej wiadomości od kogoś; bez niego zmienił się sam obraz.
  sluchaj(f) { this.sluchacze.push(f); }
  powiedz(id, tekst = null) { try { this.magazyn?.setItem(KLUCZ, JSON.stringify(this.watki)); } catch { /* bez zapisu gra dalej działa */ } for (const f of this.sluchacze) f(id, tekst); }
  get lista() { return this.watki.map((w) => ({ ...w, imie: OSOBY[w.id].imie })); }
  get ile() { return this.watki.reduce((s, w) => s + (w.nowe ?? 0), 0); }
  watek(id) { return this.watki.find((w) => w.id === id) ?? null; }
  // Najświeższy wątek jest na górze.
  wez(id) { let w = this.watek(id); if (!w) w = { id, l: [], nowe: 0 }; this.watki = [w, ...this.watki.filter((q) => q !== w)]; return w; }
  // l: [['on' | 'ja', tekst], …]; po cichu, bez powiadomienia.
  ustaw(id, l) { this.serie[id] = (this.serie[id] ?? 0) + 1; delete this.pisza[id]; delete this.pyta[id]; const w = this.wez(id); w.l = l.map((q) => [...q]); w.nowe = 0; this.powiedz(id); }
  dopisz(id, l) { const w = this.wez(id); w.l = [...w.l, ...l].slice(-ILE); this.powiedz(id); }
  // Wiadomości jedna po drugiej, z kropkami „pisze…”. Oddaje false, gdy w międzyczasie zaczęto wątek od nowa.
  async pisz(id, l) {
    const s = (this.serie[id] = (this.serie[id] ?? 0) + 1), moja = () => this.serie[id] === s;
    for (const [kto, t] of l) {
      if (kto === 'on') { this.pisza[id] = true; this.powiedz(id); } await this.czekaj(kto === 'on' ? 0.6 + t.length / 36 : 0.9); if (!moja()) return false; delete this.pisza[id];
      const w = this.wez(id); w.l = [...w.l, [kto, t]].slice(-ILE); if (kto === 'on') w.nowe = (w.nowe ?? 0) + 1; this.powiedz(id, kto === 'on' ? t : null); await this.czekaj(0.45); if (!moja()) return false;
    } return true;
  }
  zapytaj(id, q) { if (q) this.pyta[id] = q; else if (this.pyta[id]) delete this.pyta[id]; else return; this.powiedz(id); }
  odpowiedz(id, i) { const q = this.pyta[id]; if (!q?.o[i]) return false; delete this.pyta[id]; q.zrob(i); this.powiedz(id); return true; }
  przeczytane(id) { const w = this.watek(id); if (!w?.nowe) return; w.nowe = 0; this.powiedz(id); }
  przypomnij(id) { const w = this.watek(id), t = w?.l.findLast((q) => q[0] === 'on')?.[1]; if (!t) return; w.nowe = Math.max(1, w.nowe ?? 0); this.powiedz(id, t); }
}
export const wiadomosci = new Wiadomosci();
