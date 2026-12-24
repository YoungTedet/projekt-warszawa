// Dźwięki zastępcze do sprawdzania scen bez nagrań (?glosy=proba): mruczenie o długości zależnej od liczby znaków, każda osoba ma własną wysokość.
import { LINES } from './glosy.js';
export const URLS = Object.fromEntries([...LINES.keys()].map((id) => [`${id}.wav`, id]));
export function get(id) {
  const l = LINES.get(id), rate = 16000, n = Math.round(rate * (0.4 + l.mowa.length / 14)), out = new DataView(new ArrayBuffer(44 + n * 2)), str = (o, s) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
  let h = 7; for (const c of l.mowca) h = (h * 31 + c.charCodeAt(0)) % 997; const age = [l.wiek].flat()[0], f = (l.plec === 'k' ? 205 : 112) * (age < 15 ? 1.35 : age > 65 ? 0.9 : 1) * (0.88 + (h / 997) * 0.26); let ph = 0;
  str(0, 'RIFF'); out.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true); out.setUint32(24, rate, true); out.setUint32(28, rate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); str(36, 'data'); out.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) { const t = i / rate, end = Math.min(1, t * 20, ((n - i) / rate) * 12), syl = Math.abs(Math.sin(t * 14)) ** 0.6; ph += (f * (1.06 - 0.16 * (i / n) + 0.05 * Math.sin(t * 9))) / rate; const p = ph * 2 * Math.PI; out.setInt16(44 + i * 2, 15000 * end * syl * (0.6 * Math.sin(p) + 0.28 * Math.sin(2 * p) + 0.12 * Math.sin(4 * p)), true); }
  return Promise.resolve(out.buffer);
}
