// Wspólne drobiazgi partii e i f: potykacz z plakatem jako gotowa funkcja rysunku, wielokątna płyta, listwa wzdłuż krawędzi, kratownica. Osie i materiały jak w spoty40-a-narzedzia.js.
import { tuba, rama, wek } from './spoty40-a-narzedzia.js';
import { potykacz } from './spoty40-d-narzedzia.js';
import { Druk, POLE } from './spoty40-e-druk.js';

export const GORA = [0, 1, 0], CZERN = 0x1d1f21, STAL = 0xaab0b3, RDZA = 0x8a5236, MOSIADZ = 0xc9a24a;
export const plakat = (pole, B) => (q, d, p, m) => { const D = new Druk(); potykacz(m, d, q, D, POLE[pole], B); return [D.siatka(`potykacz ${pole}`, 130)]; };
// Punkty wielokąta foremnego: n boków, promień do narożnika R, obrót o w radianach.
export const foremny = (n, R, o = 0) => Array.from({ length: n }, (_, i) => { const t = o + (i / n) * Math.PI * 2; return [Math.cos(t) * R, Math.sin(t) * R]; });
// Rząd łbów śrub albo nitów: n półkul od a do b, na powierzchni o normalnej k.
export function nity(m, a, b, n, k, r, c) { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0.5, o = wek.plus(a, wek.minus(b, a), t); tuba(m, [[...o, r], [...wek.plus(o, k, r * 0.55), r * 0.55], [...wek.plus(o, k, r * 0.7), 0]], 6, c, { kula: true }); } }
export const plask = (y = 0) => rama([0, y, 0]);
// Kałuża o miękkim brzegu, tuż nad chodnikiem; f = faza kształtu.
export function kaluza(m, u, v, r, c, f = 0, y = 0.004) { const n = 32, p = (i) => { const t = (i / n) * Math.PI * 2, R = r * (1 + 0.16 * Math.sin(t * 2 + f) + 0.11 * Math.sin(t * 5 + f * 3) + 0.05 * Math.sin(t * 9 + f)); return [u + Math.cos(t) * R, y, v + Math.sin(t) * R * 0.8]; }; for (let i = 0; i < n; i++) m.face([[u, y, v], p(i), p(i + 1)], c, GORA); }
