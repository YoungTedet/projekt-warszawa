// Pamięć usłyszanych rozmów między sesjami: numer rozmowy → kiedy (sekundy od 1970). Brak, blokada albo śmieci w localStorage = pusta pamięć, gra działa dalej.
const KEY = 'warszawa3d.slyszane', MOST = 400; // osobny klucz ma radio (src/radio/start.js)
const shelf = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };
export class Pamiec {
  constructor(store = shelf(), now = () => Date.now() / 1000, key = KEY) {
    this.key = key; this.store = store; this.now = now; this.at = {}; let d = null; try { d = JSON.parse(store?.getItem(key) ?? 'null'); } catch { /* uszkodzony zapis */ }
    if (d && typeof d === 'object' && !Array.isArray(d)) for (const [id, t] of Object.entries(d)) if (Number.isFinite(t) && t > 0) this.at[id] = t;
  }
  // Ile sekund temu gracz słyszał każdą z rozmów; zegar cofnięty liczy się jak „przed chwilą”.
  ages() { const n = this.now(); return Object.entries(this.at).map(([id, t]) => [id, Math.max(0, n - t)]); }
  last() { return Object.entries(this.at).sort((a, b) => b[1] - a[1])[0]?.[0]; }
  add(id) { this.at[id] = Math.round(this.now()); const l = Object.entries(this.at); if (l.length > MOST) this.at = Object.fromEntries(l.sort((a, b) => b[1] - a[1]).slice(0, MOST)); try { this.store?.setItem(this.key, JSON.stringify(this.at)); } catch { /* brak miejsca albo zakaz zapisu */ } }
}
