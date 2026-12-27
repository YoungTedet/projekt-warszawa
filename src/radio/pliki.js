// Piosenki z folderu na komputerze gracza. Pliki zostają na dysku: przeglądarka tylko je odtwarza, nic nie jest kopiowane ani wysyłane.
// Chrome i Edge pamiętają wybrany folder (showDirectoryPicker), Safari i Firefox pytają o niego po każdym uruchomieniu (input webkitdirectory).
import { STACJE } from './piosenki.js';
import { dopasuj, zNazwy } from './nazwy.js';
const DZWIEK = /\.(mp3|m4a|aac|ogg|opus|oga|flac|wav|webm)$/i, NAJWIECEJ = 3000;
// lista: [{ sciezka, plik }] → Map(id stacji → [piosenki z polem plik]). Stację podaje nazwa folderu; bez niej piosenka z listy trafia do swojej stacji, a obca do `gdzie`.
export function rozloz(lista, gdzie = STACJE[0].id) {
  const out = new Map(STACJE.map((s) => [s.id, []]));
  for (const { sciezka, plik } of lista) {
    if (!DZWIEK.test(sciezka)) continue; const katalogi = sciezka.split('/').slice(0, -1).join('/'), moja = STACJE.find((s) => s.folder.test(katalogi)); let trafiona = false;
    for (const s of moja ? [moja] : STACJE) { const p = dopasuj(sciezka, s.piosenki); if (!p) continue; trafiona = true; const L = out.get(s.id); if (!L.some((q) => q.wzor === p)) L.push({ ...p, wzor: p, plik, inne: !!p.o && !/zimerman/i.test(sciezka) }); }
    if (!trafiona) out.get(moja?.id ?? gdzie).push({ ...zNazwy(sciezka), plik, wlasna: true });
  }
  for (const s of STACJE) out.get(s.id).sort((a, b) => (a.wzor ? s.piosenki.indexOf(a.wzor) : 999) - (b.wzor ? s.piosenki.indexOf(b.wzor) : 999)); return out;
}
const BAZA = 'warszawa3d.radio', baza = () => new Promise((ok, zle) => { const r = indexedDB.open(BAZA, 1); r.onupgradeneeded = () => r.result.createObjectStore('foldery'); r.onsuccess = () => ok(r.result); r.onerror = () => zle(r.error); });
const wBazie = async (tryb, fn) => { const b = await baza(); try { return await new Promise((ok, zle) => { const r = fn(b.transaction('foldery', tryb).objectStore('foldery')); r.onsuccess = () => ok(r.result); r.onerror = () => zle(r.error); }); } finally { b.close(); } };
async function przejdz(katalog, sciezka = katalog.name, out = [], glebiej = 3) { for await (const w of katalog.values()) { if (out.length >= NAJWIECEJ) break; if (w.kind === 'file') { if (DZWIEK.test(w.name)) out.push({ sciezka: `${sciezka}/${w.name}`, plik: await w.getFile() }); } else if (glebiej) await przejdz(w, `${sciezka}/${w.name}`, out, glebiej - 1); } return out; }
export const folder = {
  // Folder z poprzedniej gry, jeśli przeglądarka go pamięta: { nazwa, wczytaj() }. Bez zgody przeglądarki wczytaj() wymaga kliknięcia lub klawisza.
  async ostatni() { try { const k = await wBazie('readonly', (s) => s.get('ostatni')); if (!k) return null; return { nazwa: k.name, zgoda: (await k.queryPermission?.({ mode: 'read' })) === 'granted', wczytaj: async () => { if ((await k.requestPermission({ mode: 'read' })) !== 'granted') return null; return przejdz(k); } }; } catch { return null; } },
  // Okno wyboru. Przeglądarka otwiera je tylko po kliknięciu lub klawiszu, nigdy z pada.
  async wybierz() {
    if (window.showDirectoryPicker) { let k; try { k = await window.showDirectoryPicker({ id: 'radio', mode: 'read', startIn: 'music' }); } catch (e) { if (e.name === 'AbortError') return null; throw e; } wBazie('readwrite', (s) => s.put(k, 'ostatni')).catch(() => {}); return przejdz(k); }
    return new Promise((ok) => { const i = document.createElement('input'); i.type = 'file'; i.webkitdirectory = true; i.multiple = true; i.onchange = () => ok([...i.files].slice(0, NAJWIECEJ).map((plik) => ({ sciezka: plik.webkitRelativePath || plik.name, plik }))); i.oncancel = () => ok(null); i.click(); });
  },
};
