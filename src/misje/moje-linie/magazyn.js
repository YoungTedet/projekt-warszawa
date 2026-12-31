// Zapisane linie w przeglądarce (IndexedDB, tak jak zdjęcia z aparatu w src/ui/aparat.js). Bez bazy linie żyją do zamknięcia karty.
const BAZA = 'warszawa3d.linie', ILE = 30; // tyle linii zapisanych samoczynnie; zatrzymane na stałe się nie liczą i nigdy same nie znikają
const baza = () => new Promise((ok, zle) => { const r = indexedDB.open(BAZA, 1); r.onupgradeneeded = () => r.result.createObjectStore('linie', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => zle(r.error); });
const wBazie = async (tryb, fn) => { const b = await baza(); try { return await new Promise((ok, zle) => { const t = b.transaction('linie', tryb), r = fn(t.objectStore('linie')); if (tryb === 'readonly') r.onsuccess = () => ok(r.result); else t.oncomplete = () => ok(r.result); r.onerror = t.onabort = () => zle(r.error ?? t.error); }); } finally { b.close(); } };
// Których linii pozbyć się, gdy zapisanych samoczynnie jest za dużo. l: od najnowszej.
export const zbedne = (l, ile = ILE) => l.filter((q) => !q.stala).slice(ile);
export class Magazyn {
  constructor(poZmianie = () => {}) { this.l = []; this.trwale = true; this.poZmianie = poZmianie; this.gotowe = wBazie('readonly', (s) => s.getAll()).then((l) => { this.l = [...this.l, ...l.filter((q) => q.wersja === 1 && !this.l.some((p) => p.id === q.id))].sort((a, b) => b.id - a.id); poZmianie(); }).catch((e) => { this.trwale = false; console.warn('Moje linie:', e?.message); }); }
  async zapisz(L) { if (!this.l.includes(L)) this.l.unshift(L); for (const q of zbedne(this.l)) this.usun(q); this.poZmianie(); try { await wBazie('readwrite', (s) => s.put(L)); return true; } catch (e) { this.trwale = false; console.warn('Moje linie:', e?.message); return false; } }
  usun(L) { this.l = this.l.filter((q) => q !== L); this.poZmianie(); wBazie('readwrite', (s) => s.delete(L.id)).catch(() => {}); }
}
