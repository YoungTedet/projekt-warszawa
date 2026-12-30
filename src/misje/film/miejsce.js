// Miejsca i przejazdy misji „Nagraj mi to”: trzy ujęcia na placu przed Pałacem, każde w wersji spokojnej i ostrej. Bez three.js, wspólne dla gry, map i testu.
// Trasa jest opisana w pilot.js. `s` to metr wybicia, `bok` to strona, po której jedzie kamerzysta (metry w prawo od skatera, ujemne w lewo), żeby nie wjechał w krawędź. Po zmianie: npm run test:film.
import { MUREK } from '../../landmarks/palac-plac.js';
const { cos, sin, atan2, PI } = Math;
const os = (x, z, k) => (u, v = 0) => [+(x + u * cos(k) - v * sin(k)).toFixed(2), +(z + u * sin(k) + v * cos(k)).toFixed(2)];
const M = MUREK.w, A = os(138.9, -54.3, atan2(12.8, 4.7)), L = os(212.8, -17.8, atan2(5.7, -16.4)); // osie: długi murek, aleja do parkingu, granitowe ławy wzdłuż trawnika

const murek = [M(-45, 2.2), M(-22, 2.2), M(-13, 1.25), M(8, 1.6), M(20, 2.4), M(48, 2.4)], aleja = [A(-34, 1.6), A(46, 1.6)];
const lawy = [[209.5, -62], [213.5, -36], [215.6, -24], [214.9, -18.6], L(1.5, -1.9), L(5, -1.1), L(14, -1.1), L(20, -0.9), L(28, -0.5), L(33, -1.6), L(38, -2.6)];
export const UJECIA = [
  { id: 'murek', nazwa: 'Długi murek', bok: 1.8,
    luz: { droga: murek, tempo: 4.9, triki: [{ s: 14, co: 'ollie' }, { s: 31.6, co: 'slizg', na: M(-7, 0.55), tempo: 6.1, zejdz: 10 }, { s: 72, co: 'kick' }] },
    ostro: { droga: murek, tempo: 5.4, triki: [{ s: 14, co: 'kick' }, { s: 31.6, co: 'slizg', na: M(-7, 0.55), tempo: 6.4, flip: 'kick', zejdz: 11, flip2: 'shove' }, { s: 72, co: 'tre' }] } },
  { id: 'aleja', nazwa: 'Linia przez plac', bok: 0.4,
    luz: { droga: aleja, tempo: 4.9, triki: [{ s: 13, co: 'shove' }, { s: 26, do: 37, co: 'manual' }, { s: 52, co: 'heel' }, { s: 67, co: 'ollie' }] },
    ostro: { droga: aleja, tempo: 5.6, triki: [{ s: 13, co: 'hard' }, { s: 28, co: 'heel' }, { s: 41, do: 54, co: 'manual' }, { s: 68, co: 'tre' }] } },
  { id: 'lawy', nazwa: 'Dwie ławy', bok: -1.3,
    luz: { droga: lawy, tempo: 5, triki: [{ s: 15, co: 'kick' }, { s: 50.5, co: 'slizg', na: L(9, 0), zejdz: 4 }, { s: 67.5, co: 'slizg', na: L(26, 0.3), zejdz: 7 }] },
    ostro: { droga: lawy, tempo: 5.6, triki: [{ s: 15, co: 'tre' }, { s: 50.5, co: 'slizg', na: L(9, 0), flip: 'kick', zejdz: 4 }, { s: 67.5, co: 'slizg', na: L(26, 0.3), poprzek: 1, zejdz: 7, flip2: 'kick' }] } },
];
// Kolejne kręcenie ma inne triki: płaskie są losowane bez powtórek w jednym ujęciu, ślizgi i manuale zostają. los: funkcja 0–1.
export const PLASKIE = { luz: ['ollie', 'kick', 'shove', 'heel'], ostro: ['kick', 'heel', 'hard', 'tre'] };
export function odmien(T, wersja, los = Math.random) { const l = [...PLASKIE[wersja]]; return { ...T, triki: T.triki.map((q) => (PLASKIE.luz.includes(q.co) || PLASKIE.ostro.includes(q.co) ? { ...q, co: l.splice(Math.floor(los() * l.length), 1)[0] ?? q.co } : q)) }; }
export const START = { x: murek[0][0], z: murek[0][1] }; // tu czeka skater i tu stoi znak zapytania na mapach
// Gdzie na starcie ujęcia stoi kamerzysta: `za` metrów za skaterem i `bok` w prawo; kierunek jak w fizyce deski.
export function zaSkaterem(droga, za = 2.6, bok = 0.9) { const [a, b] = droga, L = Math.hypot(b[0] - a[0], b[1] - a[1]), f = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return [a[0] - f[0] * za - f[1] * bok, a[1] - f[1] * za + f[0] * bok, atan2(-f[0], -f[1])]; }
// Początek dla ?misja=film, menu i Map: kilka metrów przed skaterem, przodem do niego [x, z, kierunek w stopniach, pochylenie].
export const startLinii = (droga, przed = -6) => { const [a, b] = droga, L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = a[0] + ((b[0] - a[0]) / L) * przed, z = a[1] + ((b[1] - a[1]) / L) * przed; /* przed: ile metrów w kierunku jazdy od osoby, ujemne: za nią */ return [x, z, (atan2(a[0] - x, z - a[1]) * 180) / PI, 0]; };
export const startFilmu = () => startLinii(murek);
// Koniec ujęcia: gdzie stoi skater i gdzie obok niego kamerzysta, gdy oglądają nagranie.
export function koniecUjecia(droga) { const [a, b] = droga.slice(-2), L = Math.hypot(b[0] - a[0], b[1] - a[1]), f = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return { skater: [b[0] - f[0], b[1] - f[1]], stoi: [b[0] - f[0] * 2.4, b[1] - f[1] * 2.4] }; }
