// Spoty z grudnia 2026, partia a. Opis, bryły i krawędzie; rysunek własnych przedmiotów: ../decor/spoty40/a.js. Bez three.js.
import { tor, rzecz, zapora, tasma, pacholki, rzad, wlasny } from '../spoty-czesci.js';

// Tarcza zegara leży ukośnie: niski brzeg na ziemi od strony najazdu, wysoki na belkach. Pasy o różnej długości składają się na koło, więc spod deski nie wystaje niewidzialny róg.
export const TARCZA = { r: 3.1, dol: 0.03, gora: 0.95 };
const skos = (u) => TARCZA.dol + ((TARCZA.gora - TARCZA.dol) * (u + TARCZA.r)) / (2 * TARCZA.r);
const kolo = (n) => rzad(n, (i) => { const { r } = TARCZA, a = -r + (2 * r * i) / n, b = a + (2 * r) / n, m = Math.abs((a + b) / 2), c = Math.sqrt(r * r - m * m); return [{ u0: -c, u1: c, v0: a, v1: b, h: skos(c) + 0.01, f: skos }]; });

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
];
