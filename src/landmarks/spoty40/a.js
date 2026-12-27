// Spoty z grudnia 2026, partia a. Opis, bryły i krawędzie; rysunek własnych przedmiotów: ../decor/spoty40/a.js. Bez three.js.
import { tor, rzecz, zapora, tasma, pacholki, rzad, wlasny } from '../spoty-czesci.js';

// Tarcza zegara leży ukośnie: niski brzeg na ziemi od strony najazdu, wysoki na belkach. Pasy o różnej długości składają się na koło, więc spod deski nie wystaje niewidzialny róg.
export const TARCZA = { r: 3.1, dol: 0.03, gora: 0.95 };
const skos = (u) => TARCZA.dol + ((TARCZA.gora - TARCZA.dol) * (u + TARCZA.r)) / (2 * TARCZA.r);
const kolo = (n) => rzad(n, (i) => { const { r } = TARCZA, a = -r + (2 * r * i) / n, b = a + (2 * r) / n, m = Math.abs((a + b) / 2), c = Math.sqrt(r * r - m * m); return [{ u0: -c, u1: c, v0: a, v1: b, h: skos(c) + 0.01, f: skos }]; });

// Mokra farba: pięć pasów w poprzek przejazdu [u0, u1, v0, v1]; ostatni maszynka dopiero kończy.
export const PASY = [0, 1, 2, 3, 4].map((i) => [0.2 + i, 0.7 + i, i < 4 ? -1.4 : -0.5, 1.4]);
// Słupki sznurka z chorągiewkami wokół farby [u, v].
export const SLUPKI = [[-0.1, -1.78], [1.85, -1.8], [3.8, -1.78], [0.15, 1.72], [2.4, 1.74], [5.1, 1.7]];
// Ciepłociąg: załamanie w punkcie (0, 0), drugi odcinek skręcony o KOLANO stopni.
export const CIEPLA = { h: 0.55, r: 0.15, a: 6.8, b: 6.5, kolano: 22.5 };
// Półkole rzeźby: środek (0, v), promień R, wierzch h, n prostych kawałków między kątami 180° i 360°.
export const LUK = { v: 2.2, R: 3.2, h: 0.42, r: 0.11, n: 10 };
const naLuku = (i) => { const t = Math.PI * (1 + i / LUK.n); return [Math.cos(t) * LUK.R, LUK.v + Math.sin(t) * LUK.R]; };
const luk = rzad(LUK.n, (i) => { const [a, b] = [naLuku(i), naLuku(i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2; return [wlasny('kawalekLuku', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, { bryly: [[-L, L, -0.07, 0.07, LUK.h - 0.02]], linie: [[[-L, 0, LUK.h], [L, 0, LUK.h]]] })]; });
// Tablica odjazdów: połowy boków, wysokość wierzchu na niskim i wysokim końcu.
export const TABLICA = { u: 3.6, v: 0.95, dol: 0.17, gora: 0.42 };
const blat = (u) => TABLICA.dol + ((TABLICA.gora - TABLICA.dol) * (u + TABLICA.u)) / (2 * TABLICA.u);

export const PARTIA = [
  { id: 'wskazowka', nr: 41, name: 'Wskazówka z wieży', opis: 'Wskazówka zegara jako rurka, a za nią tarcza jako bank', x: 181.7, z: 46.1, angle: 160, parts: [
    wlasny('wskazowka', -4.4, 0, 0, { bryly: [[-2.9, 2.75, -0.04, 0.04, 0.54]], linie: [[[-2.9, 0, 0.55], [2.75, 0, 0.55]]] }),
    wlasny('tarczaZegara', 4.6, 0, 0, { pola: kolo(9) }),
    wlasny('skrzyniaZegara', -4.4, 2.75, 0, { bryly: [[-2.3, 0, -0.42, 0.42, 0.46], [0.5, 1.9, -0.42, 0.42, 0.95], [-2.95, -2.75, -0.2, 0.75, 1.3]], linie: [[[-2.3, -0.42, 0.46], [0, -0.42, 0.46]], [[-2.3, 0.42, 0.46], [0, 0.42, 0.46]]] }),
    tasma([0.7, -3.5], [4.6, -3.9], [8.3, -3.1]), tasma([0.7, 3.5], [4.6, 3.9], [8.3, 3.1]), ...pacholki([8.5, 2.2], [8.5, -2.2])] },
  { id: 'cieplociag', nr: 42, name: 'Rura nad wykopem', opis: 'Przejazd po rurze ciepłowniczej nad głębokim wykopem', x: -151.6, z: -40.3, angle: 246, parts: [
    tor([[-6.7, 0], [-3.15, 0.61]], -0.75, 0.75), tor([[3.15, 0.61], [6.7, 0]], -0.75, 0.75),
    wlasny('ruraWykop', 0, 0, 0, { linie: [[[-3.1, 0, 0.6], [3.1, 0, 0.6]]], bryly: [[-2.7, 2.7, -1.7, 1.33, 0.1], [-2.7, 2.7, 2.37, 2.9, 0.1], [-3.12, 3.12, -0.1, 0.1, 0.58, 0.06], [-3.4, 3.4, 1.33, 2.37, 0.17], [-3.2, 3.2, 1.33, 1.38, 1.12], [-3.2, 3.2, 2.32, 2.37, 1.12], [1.38, 1.82, -1.9, -1.66, 1.05], [-6.1, -3.5, -2.55, -1.75, 0.6]] }),
    zapora(-1.4, -2.3, 0, 2.2), zapora(1.4, -2.3, 0, 2.2), zapora(0, 3.3, 0, 2.4), ...pacholki([-3.2, -1.7], [3.3, -1.7], [-3.6, 2.9], [3.6, 2.9])] },
  { id: 'nowa-lampa', nr: 46, name: 'Nowa lampa', opis: 'Latarnia leży na belkach jako rurka, obok fundament i bęben z kablem', x: -240.4, z: -218.5, angle: 70, parts: [
    wlasny('nowaLampa', 0, 0, 0, { bryly: [[-4.9, 4.5, -0.04, 0.04, 0.44], [4.7, 5.25, -1.95, -1.05, 0.4]], linie: [[[-4.55, 0, 0.45], [4.35, 0, 0.45]]] }),
    wlasny('fundament', -2.1, -2.1, 0, { bryly: [[-1.15, 1.15, -0.21, 0.21, 0.48], [1.15, 1.4, -0.16, 0.16, 0.44]], linie: [[[-1.15, -0.21, 0.48], [1.15, -0.21, 0.48]], [[-1.15, 0.21, 0.48], [1.15, 0.21, 0.48]]] }),
    tor([[-1.5, 0], [0.92, 0.5]], 1.65, 2.45, 'deski'), wlasny('bebenKabla', 1.62, 2.05, 0, { bryly: [[-0.66, 0.66, -0.3, 0.3, 0.52], [-0.56, 0.56, -0.46, 0.46, 0.52], [-0.38, 0.38, -0.6, 0.6, 0.52]] }),
    wlasny('dolLampy', -4.4, 2.1, 0, { bryly: [[-0.5, 0.5, -0.5, 0.5, 0.08], [-1.35, -0.75, -0.3, 0.7, 0.3]] }), ...pacholki([-3.7, 1.3], [-5.1, 1.3], [-3.7, 2.85], [5.6, 0.7]), rzecz('wiadro', -2.6, 2.6)] },
  { id: 'mokra-farba', nr: 57, name: 'Mokra farba', opis: 'Deska na wiadrach, świeże pasy i murek z puszek farby', x: 345.5, z: -320.7, angle: -24, farba: PASY, parts: [
    tor([[-5.8, 0], [-4, 0.4]], -0.5, 0.5, 'deski'),
    wlasny('deskaNaWiadrach', -2.3, 0, 0, { bryly: [[-1.7, 1.7, -0.2, 0.2, 0.4]], linie: [[[-1.7, -0.2, 0.4], [1.7, -0.2, 0.4]], [[-1.7, 0.2, 0.4], [1.7, 0.2, 0.4]]] }),
    wlasny('pasy', 0, 0, 0, { bryly: [[4.1, 4.8, -1.75, -0.75, 0.9], [-0.55, -0.25, 1.35, 1.75, 0.6], [3.35, 3.65, 1.62, 1.92, 0.3], [2.75, 3.1, 1.66, 1.96, 0.3], ...SLUPKI.map(([u, v]) => [u - 0.03, u + 0.03, v - 0.03, v + 0.03, 0.85])] }),
    wlasny('paletyFarby', 6.9, 0.75, 0, { bryly: [[-1.2, 1.2, -0.4, 0.4, 0.45]], linie: [[[-1.2, -0.4, 0.45], [1.2, -0.4, 0.45]], [[-1.2, 0.4, 0.45], [1.2, 0.4, 0.45]]] }),
    ...pacholki([5.6, -1.6], [-0.6, -1.7])] },
  { id: 'ciepla-rura', nr: 63, name: 'Ciepła rura na Ciepłej', opis: 'Ciepłociąg z załamaniem do długiego ślizgu, obok bloczki podpór', x: -665, z: -343, angle: 76, para: [[0, 0, 0.6]], parts: [
    wlasny('cieplaRura', 0, 0, 0, { bryly: [[-CIEPLA.a, 0, -0.1, 0.1, 0.53], ...[-5.9, -3.6, -1.3].map((u) => [u - 0.16, u + 0.16, -0.28, 0.28, 0.2]), [-0.62, -0.3, -0.62, -0.22, 0.86], [-7.2, -6.85, -0.15, 0.15, 0.4]], linie: [[[-CIEPLA.a, 0, CIEPLA.h], [0, 0, CIEPLA.h]]] }),
    wlasny('cieplaRura2', 0, 0, CIEPLA.kolano, { bryly: [[0, CIEPLA.b, -0.1, 0.1, 0.53], ...[1.3, 3.6, 5.7].map((u) => [u - 0.16, u + 0.16, -0.28, 0.28, 0.2]), [6.55, 6.9, -0.15, 0.15, 0.4], [4.25, 4.95, -1, -0.66, 0.3]], linie: [[[0, 0, CIEPLA.h], [CIEPLA.b, 0, CIEPLA.h]]] }),
    wlasny('bloczki', -4.2, -1.65, 0, { bryly: [[-1.35, 1.35, -0.2, 0.2, 0.42]], linie: [[[-1.35, -0.2, 0.42], [1.35, -0.2, 0.42]], [[-1.35, 0.2, 0.42], [1.35, 0.2, 0.42]]] }),
    wlasny('kotPrzyRurze', -2.45, 0.74, 188, { bryly: [[-0.34, 0.34, -0.26, 0.26, 0.26]] }), ...pacholki([-7.3, 0.75], [-0.5, -1.05])] },
  { id: 'rzezba', nr: 67, name: 'Rzeźba do złożenia', opis: 'Stalowe półkole do ślizgu po łuku, obok bank i murek z płyt', x: -94, z: -273.7, angle: 166, parts: [
    ...luk, wlasny('rzezba', 0, LUK.v, 0, { bryly: [[-0.45, 0.45, -0.75, 0.15, 1.2], [-0.6, 0.6, -0.5, -0.1, 1.2], [-0.08, 0.08, 1.3, 1.5, 1.7], [-0.55, -0.4, 0.3, 1.5, 0.16], [0.4, 0.55, 0.3, 1.5, 0.16]] }),
    tor([[-5.2, 0], [-3.7, 0.42]], -3.35, -2.35, 'korten'),
    wlasny('plyty', -2.2, -2.85, 0, { bryly: [[-1.5, 1.5, -0.5, 0.5, 0.42]], linie: [[[-1.5, -0.5, 0.42], [1.5, -0.5, 0.42]], [[-1.5, 0.5, 0.42], [1.5, 0.5, 0.42]]] }),
    wlasny('planZlozenia', -4.7, 1.2, -58, { bryly: [[-0.6, 0.6, -0.05, 0.05, 1.5]] }), ...pacholki([-5.1, -0.4], [2.3, 3.2])] },
  { id: 'odjazdy', nr: 73, name: 'Tablica odjazdów', opis: 'Stara tablica z klapkami jako długi podest, obok rama do ślizgu', x: -128, z: 371, angle: 158, klapki: [-3.5, 3.5, -0.64, 0.9], parts: [
    tor([[-4.6, 0], [-3.6, TABLICA.dol]], -0.7, 0.7, 'stal'),
    wlasny('tablicaOdjazdow', 0, 0, 0, { pola: [{ u0: -TABLICA.u, u1: TABLICA.u, v0: -TABLICA.v, v1: TABLICA.v, h: TABLICA.gora, f: blat }], linie: [-1, 1].map((s) => [[-3.55, s * TABLICA.v, blat(-3.55)], [3.55, s * TABLICA.v, blat(3.55)]]) }),
    wlasny('ramaTablicy', 0, 2.45, 0, { bryly: [[-3.1, 3.1, -0.45, -0.39, 0.4], [-3.1, 3.1, 0.39, 0.45, 0.4], ...[-3.07, -1.03, 1.03, 3.07].map((u) => [u - 0.03, u + 0.03, -0.45, 0.45, 0.38])], linie: [[[-3.1, -0.42, 0.4], [3.1, -0.42, 0.4]], [[-3.1, 0.42, 0.4], [3.1, 0.42, 0.4]]] }),
    wlasny('sterownik', 1.7, -1.95, 180, { bryly: [[-0.32, 0.32, -0.2, 0.2, 1.05], [-1.7, -1.1, -0.2, 0.2, 0.34]] }), ...pacholki([4.3, -1.5], [-4.3, 1.4])] },
];
