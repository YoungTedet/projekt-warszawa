// Nagrane ruchy (public/ruchy, docs/ruch-zrodla.md) dla postaci misji. W mieście leżą tylko na karcie graficznej, a Postac liczy kości na procesorze, więc misja bierze sobie kilka klipów z tych samych plików.
// Użycie: const R = await ruchy(['zKlotnia1', 'nArgue']); postac.robi(R.zKlotnia1); klip z `once` gra raz od chwili robi() i zostaje na ostatniej klatce. Bez three.js.
import { POSE, readPose } from '../people/nagrania-format.js';
import { NAGRANIA } from '../people/nagrania-spis.js';
import { ZYCIE } from '../people/zycie-spis.js';
import { PACZKA } from '../people/paczka-spis.js';
const PLIKI = { klipy: NAGRANIA, zycie: ZYCIE, paczka: PACZKA }, KATY = new Set([3, 6, 9, 12, 18, 27, 39, 48].flatMap((i) => [i, i + 1, i + 2])), PELNY = Math.round(Math.PI * 2 * 5000), POL = PELNY / 2;
export const szukaj = (id) => { for (const plik in PLIKI) { const c = PLIKI[plik].find((q) => q.id === id); if (c) return { ...c, plik }; } return null; };
// Poza między klatkami; u: ułamek klipu 0–1. Kąty idą krótszą drogą.
export function poza(c, u, B = (c.bufor ??= new Float32Array(POSE))) {
  const f = Math.max(0, Math.min(c.n, u * c.n)), a = Math.min(c.n - 1, Math.floor(f)), k = f - a, D = c.dane, p = a * POSE, q = p + POSE;
  for (let i = 0; i < POSE; i++) { let d = D[q + i] - D[p + i]; if (KATY.has(i)) { d %= PELNY; if (d > POL) d -= PELNY; else if (d < -POL) d += PELNY; } B[i] = D[p + i] + d * k; } return readPose(B, 0);
}
export const tnij = (c, src) => ({ ...c, dane: src.slice(c.row * POSE, (c.row + c.n + 1) * POSE) });
const pobrane = {}, surowy = (plik) => (pobrane[plik] ??= fetch(`${import.meta.env?.BASE_URL ?? '/'}ruchy/${plik}.bin`).then((r) => { if (!r.ok) throw new Error(`ruchy ${plik}: ${r.status}`); return r.arrayBuffer(); }).then((b) => new Int16Array(b)));
// { id: funkcja (t, postać) => poza }. Klip, którego nie ma, zastępuje null, a postać dostaje wtedy zwykły ruch.
export async function ruchy(lista) {
  const c = lista.map(szukaj).filter(Boolean), src = {}; for (const plik of new Set(c.map((q) => q.plik))) src[plik] = await surowy(plik); for (const plik in src) delete pobrane[plik]; const R = {};
  for (const q of c) { const k = tnij(q, src[q.plik]); R[q.id] = Object.assign((t, kto) => { const s = (t - (kto?.t0 ?? 0)) / k.dur; return poza(k, k.once ? Math.min(1, s) : s - Math.floor(s)); }, { klip: k }); } return R;
}
