// Ustawienie „Ruch kamery” (0–100%), zapamiętane w przeglądarce. Przy 0% kamera nie kołysze się wcale; ciało porusza się tak samo.
const KEY = 'warszawa3d.ruch';
export const motion = {
  load() { try { const v = JSON.parse(localStorage.getItem(KEY)); return typeof v === 'number' && v >= 0 && v <= 1 ? v : 1; } catch { return 1; } },
  save(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* tryb prywatny: ustawienie działa do zamknięcia karty */ } },
};
export function motionItem(stride) {
  const v = Math.round(stride.amount * 10);
  return { label: 'Ruch kamery', head: 'Pieszo', sub: 'Kołysanie w rytm kroków, ugięcie po skoku i przechył. Zmniejsz, jeśli robi Ci się niedobrze.', value: `<span class="bar" style="--v:${v * 10}%"></span>${v * 10}%`, adjust: (d) => { stride.amount = Math.min(10, Math.max(0, v + d)) / 10; motion.save(stride.amount); } };
}
