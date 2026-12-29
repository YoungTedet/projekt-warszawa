// Miejsca misji „Statysta”: plan filmowy przy skośnej ławie na placu Defilad. Wszystko w osiach ławy (u wzdłuż, v w poprzek). Bez three.js, wspólne dla gry, map i testu.
import { LAWA } from '../../landmarks/palac-plac.js';
const { atan2, hypot, tan, PI } = Math;
export const w = (u, v) => LAWA.w(u, v), l = (x, z) => LAWA.l(x, z);
export const [X0, Z0] = w(0, 2);
// Kierunek postaci (cos, sin w osiach x, z) i kierunek jazdy deski (jak w fizyce: przód to −sin, −cos) z punktu do punktu.
export const kat = (a, b) => { const [x, z] = w(...a), [X, Z] = w(...b); return atan2(Z - z, X - x); }, kurs = (a, b) => { const [x, z] = w(...a), [X, Z] = w(...b); return atan2(-(X - x), -(Z - z)); };

export const KAMERA = { p: [5.5, 8.2], h: 1.5, cel: [-3, 1.3], celH: 1.12, szer: 57 }; // szer: poziomy kąt kadru w stopniach, taki sam na każdym ekranie
export const TOR = 1.45; // po tej linii statysta przechodzi za aktorami, przed ławą
export const ZNAK = -3.1; // krzyżyk z taśmy na torze
export const START = 3.5, ZA_AKTORAMI = -9.2; // skąd statysta rusza pieszo i gdzie znika za aktorami
const D = [KAMERA.cel[0] - KAMERA.p[0], KAMERA.cel[1] - KAMERA.p[1]], DL = hypot(...D), F = D.map((q) => q / DL), POL = tan((KAMERA.szer / 2) * (PI / 180));
// Gdzie na szerokości kadru jest punkt: −1 lewy brzeg, 1 prawy; za kamerą 9.
export const wKadrze = (u, v = TOR) => { const a = u - KAMERA.p[0], b = v - KAMERA.p[1], g = a * F[0] + b * F[1]; return g < 0.3 ? 9 : (-a * F[1] + b * F[0]) / g / POL; };
export const widac = (u, v = TOR) => Math.abs(wKadrze(u, v)) < 1;
export const BRZEG = (() => { let u = START; while (!widac(u) && u > -5) u -= 0.02; return u; })(); // tu wchodzi się w kadr

export const AKTORZY = { B: [1.12, 6.02], L: [0.22, 6.62] }; // Bruno i Liliana
export const EKIPA = { K: [8.3, 7.7], J: [7.1, 10.4], T: [5.98, 8.59], D: [1.9, 9.3], S: [-1.5, 8.3], C: [11.6, 5.2] }; // reżyser, Jagoda z klapsem, operator, Zenon z tyczką mikrofonu, Heniek z blendą i Pola od makijażu
export const PRZY_BRUNIE = [1.78, 6.42]; // między ujęciami Pola pudruje tu Bruna
export const ROZMOWA = [9.5, 9.6]; // tu staje Oskar do rozmowy z reżyserem: za nim ma cały plan i Pałac
export const DESKA_LEZY = [10.6, 10.6];
export const NAJAZD = [16.5, 1.35]; // początek ujęć na desce, jazda w stronę −u
export const KARTONY = { u: -12, v: 1.35, a: 1.1, b: 1.6, h: 0.95 }; // stos dla kaskadera: środek i połówki boków; stoi tylko w ostatnim ujęciu i w kadrze widać go między aktorami
export const SPRZET = { lampy: [[3.2, 10.3], [-3.1, 9.1]], krzeslo: [9.75, 6.75], stolek: [6.6, 11.6] };
// Scenografia (scenografia.js): dwie ściany „pokoju Liliany” za ławą, wóz ekipy, namiot z makijażem i ciastem, agregat, podgląd reżysera i tabliczka.
export const POKOJ = { u0: -7.1, u1: -2.3, v: -2.35, bok: 1.5, h: 2.7 }, WOZ = { u: -7.4, v: 11.2, L: 4.99, W: 2.1 }, NAMIOT = { u: 13.4, v: 5.7, a: 1.5, h: 2.15 }, AGREGAT = [-3.6, 11.3], PODGLAD = [9.75, 5.55], TABLICZKA = [11.9, 9.4], SWIATLA = [-9.6, 4.6];
export const OKRUSZKI = [1.2, 0.1, -1.1, -2.2, -3.4, -4.5, -5.6];
export const KALORYFER = [3.05, 5.0]; // kaloryfer Bruna na wózku, na brzegu kadru
const kwadrat = ([u, v], a, b = a) => [[u - a, v - b], [u + a, v - b], [u + a, v + b], [u - a, v + b]].map((q) => w(...q));
// Bryły do zderzeń; włączone tylko wtedy, gdy plan stoi. Pierwsze są ludzie i sprzęt, ostatnie kartony.
export const BRYLY = [['Bruno', AKTORZY.B, 0.24, 1.8], ['Liliana', AKTORZY.L, 0.24, 1.75], ['reżyser', EKIPA.K, 0.24, 1.8], ['Jagoda', EKIPA.J, 0.24, 1.75], ['operator i kamera', [5.74, 8.4], 0.5, 1.8], ...SPRZET.lampy.map((p, i) => [`lampa ${i + 1}`, p, 0.35, 2.3]), ['krzesło reżysera', SPRZET.krzeslo, 0.3, 0.95], ['stołek', SPRZET.stolek, 0.28, 0.45], ['dźwiękowiec', EKIPA.D, 0.24, 1.8], ['oświetleniowiec', EKIPA.S, 0.24, 1.8], ['agregat', AGREGAT, 0.42, 0.6], ['podgląd', PODGLAD, 0.4, 0.95], ['tabliczka', TABLICZKA, 0.3, 1], ['światła', SWIATLA, 0.45, 1.8]].map(([id, p, r, y1]) => ({ id: `plan: ${id}`, y0: 0, y1, rings: [kwadrat(p, r)] })).concat([
  ['ściana pokoju', [(POKOJ.u0 + POKOJ.u1) / 2, POKOJ.v - 0.35], (POKOJ.u1 - POKOJ.u0) / 2, 0.45, 2.7], ['bok pokoju', [POKOJ.u0, POKOJ.v + POKOJ.bok / 2], 0.1, POKOJ.bok / 2, 2.7], ['fotel', [-6.35, -1.55], 0.4, 0.4, 0.9], ['kaloryfer na wózku', KALORYFER, 0.45, 0.32, 1.3], ['wóz ekipy', [WOZ.u, WOZ.v], WOZ.L / 2, WOZ.W / 2, 2.2], ['stół w namiocie', [NAMIOT.u, NAMIOT.v - 1.0], 1.2, 0.42, 0.95], ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b], i) => [`noga namiotu ${i + 1}`, [NAMIOT.u + a * NAMIOT.a, NAMIOT.v + b * NAMIOT.a], 0.06, 0.06, 2.1]),
].map(([id, p, a, b, y1]) => ({ id: `plan: ${id}`, y0: 0, y1, rings: [kwadrat(p, a, b)] })));
export const BRYLA_KARTONOW = { id: 'plan: kartony', y0: 0, y1: KARTONY.h, rings: [kwadrat([KARTONY.u, KARTONY.v], KARTONY.a, KARTONY.b)] };
export const startStatysty = () => { const [x, z] = w(14.5, 12.2), [X, Z] = w(...EKIPA.K); return [x, z, (atan2(X - x, z - Z) * 180) / PI, -3]; }; // [x, z, kierunek, pochylenie] dla ?misja=statysta, menu i Map
// Klin ze sklejki na krawężniku między krzyżykiem a kartonami. Bez niego deska staje na kamieniu, zanim dojedzie do stosu. Działa tylko w czasie ujęć na desce; zwraca funkcję, która wszystko cofa.
export const KLIN = { u0: -8.6, u1: -9.3, v: 1.35, b: 1.7, h: 0.06 };
export function polozKlin(kerbs) {
  if (!kerbs) return () => {}; const naKlinie = (u, v, m = 0) => u < KLIN.u0 + m && u > KLIN.u1 - 0.35 - m && Math.abs(v - KLIN.v) < KLIN.b, { cross, height } = kerbs;
  kerbs.cross = function (x0, z0, x1, z1) { return naKlinie(...l((x0 + x1) / 2, (z0 + z1) / 2), 0.3) ? null : cross.call(this, x0, z0, x1, z1); };
  kerbs.height = function (x, z) { const h = height.call(this, x, z), [u, v] = l(x, z); return naKlinie(u, v) ? Math.max(h, KLIN.h * Math.min(1, (KLIN.u0 - u) / (KLIN.u0 - KLIN.u1))) : h; };
  return () => { delete kerbs.cross; delete kerbs.height; };
}
// Światło planu nocą, dopisywane do mapy lamp (floodSpots w world/light.js), więc nic nie kosztuje w klatce: miejsce, wysokość, zasięg, siła. Źródła leżą wyżej i bliżej aktorów niż oprawy, bo mapa zna tylko światło padające z góry.
export const BLASK = [[[2.4, 8.4], 5.6, 17, 75], [[-1.9, 7.7], 5.6, 17, 75], [[-5.6, 1.6], 5, 13, 50]];
