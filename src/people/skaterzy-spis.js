// Inni skaterzy w mieście: kto, w jakiej roli i gdzie. Bez three.js; czyta to także scripts/skaterzy.mjs i scripts/skaterzy-test.mjs.
import { FRAME, BENCHES, hasZagroda } from '../skate/zagroda.js';

// Układy miejsc: u wzdłuż, v w poprzek (m); `kat` = obrót osi u względem wschodu, jak `ang` postaci.
const rama = (x, z, kat) => { const c = Math.cos(kat), s = Math.sin(kat); return { x, z, kat, swiat: (u, v) => [x + u * c - v * s, z + u * s + v * c], lokal: (X, Z) => [(X - x) * c + (Z - z) * s, -(X - x) * s + (Z - z) * c] }; };
export const ramy = (city) => ({ zagroda: hasZagroda(city.bounds) ? rama(FRAME.x, FRAME.z, (FRAME.angle * Math.PI) / 180) : null, miejscowka: city.skate ? rama(city.skate.x, city.skate.z, city.skate.a) : null });
export const MM = 500; // jednostek na metr w torze (2 mm), bo miejsca mają do 45 m od środka
export const TOR = 13; // liczb na klatkę toru w public/ruchy/skaterzy.bin: czas (1/240 s), x, y, z (1/MM m od początku ramy), kąt (1e-4), stan, deska x, y, z (1/MM m), kwaternion deski (1e-4)
export const ROLKA = 0, LOT = 1, GLEBA = 2, PCHA = 4; // stan klatki: jedzie, w powietrzu lub na krawędzi, upadek; + PCHA: noga na ziemi

// WYGLĄD. Kto podstawia modele, rozpoznaje osobę po `P.skater` (numer 1–9, stały). `opt` i `popraw` to wygląd z obecnej szafy, dopóki modelu nie ma.
const BEZ = ['tote', 'backpack', 'cross', 'sun', 'glasses', 'phones', 'phone', 'cup', 'hat', 'belt', 'vee', 'shorts', 'legs'];
const mk = (nr, rola, miejsce, opt, popraw = {}) => ({ nr, kobieta: !!opt.woman, rola, miejsce, ziarno: 0.137 + nr * 0.0913, opt: { woman: false, age: 0.26, girth: 0.96, fit: 'jeans', skin: '#dcab88', ...opt, skater: nr, without: [...BEZ, ...(opt.with?.includes('cap') ? [] : ['cap'])] }, popraw: { cut: 0.34, pat: 0, ...popraw } });
export const SKATERZY = [
  mk(1, 'jedzie', 'zagroda', { style: 'short', hair: '#4a3525', top: '#eceae4', cap: '#d8d2c2', with: ['cap'] }, { bottom: '#1c1d20', denim: 0 }),
  mk(2, 'jedzie', 'zagroda', { style: 'short', hair: '#2b211a', top: '#8fb4d6', cap: '#22262d', with: ['cap'] }, { bottom: '#4d6d94', denim: 1, cut: 0.48 }),
  mk(3, 'jedzie', 'miejscowka', { woman: true, style: 'long', hair: '#6b4a2f', top: '#e2b93b' }, { bottom: '#7d8084', denim: 0, pat: 3, second: '#23262b', cut: 0.45 }),
  mk(4, 'stoi', 'zagroda', { style: 'curly', skin: '#7a4f35', hair: '#17130f', top: '#1d1e21' }, { bottom: '#c3ae88', denim: 0, pat: 3, second: '#efece4', shoes: '#3f7a4c' }),
  mk(5, 'siedzi', 'zagroda', { style: 'short', hair: '#e3d3a4', top: '#1d1e21' }, { bottom: '#26314d', denim: 0, pat: 3, second: '#d9d4c6' }),
  mk(6, 'siedzi', 'zagroda', { woman: true, style: 'bob', hair: '#3a2a20', top: '#3a3a3e', cap: '#cbb893', with: ['cap'] }, { bottom: '#5d7ea6', denim: 1, pat: 3, second: '#7d5aa0' }),
  mk(7, 'niesie', 'zagroda', { style: 'short', hair: '#33261c', fit: 'shirt', top: '#8a4038', cap: '#1b1c1f', with: ['cap'] }, { bottom: '#5a2029', denim: 0, pat: 9, second: '#e6e2d8' }),
  mk(8, 'jedzie', 'miejscowka', { style: 'short', hair: '#4a3525', top: '#6b4a33', with: ['shirt', 'hood'] }, { bottom: '#8a8474', denim: 0, bluza: true }),
  mk(9, 'biegnie', 'miejscowka', { style: 'short', hair: '#6b4d33', top: '#9a9ca0', with: ['shirt'] }, { bottom: '#5d7ea6', denim: 1, bluza: true }),
];

// MIEJSCA (u, v w ramie miejsca). `trasy` to id przejazdów ze scripts/skaterzy.mjs: pierwsza jest zwykła, `gleba` trafia się co kilka przejazdów.
const [B0] = BENCHES, N = -Math.PI / 2;
export const PLAN = {
  zagroda: {
    jazda: [{ nr: 1, trasy: ['rampy'] }, { nr: 2, trasy: ['pad'], gleba: ['gleba', 'wraca'], kolega: 4 }],
    kolega: { nr: 4, przed: 0.95 }, // stoi tyle metrów przed jeźdźcem 2, gdy ten kończy przejazd, i przybija z nim piątkę
    siedzi: [{ nr: 5, u: -31.95, v: B0[2] + 0.3, ang: N, y: B0[4] - 0.435, ruch: 'sitLegs' }, { nr: 6, u: -31.1, v: B0[2] + 0.3, ang: N, y: B0[4] - 0.435, ruch: 'sitTalk' }],
    chodzi: [{ nr: 7, bieg: false, droga: [[-39.6, 3.3], [-39.2, 5.25], [-19.4, 5.25], [-18.4, 4.2]] }],
    deski: [[-31.5, 3.1, 0.25]], // leżą za ławką: u, v, kąt
  },
  miejscowka: {
    jazda: [{ nr: 8, trasy: ['murek'] }, { nr: 3, trasy: ['slalom'] }],
    siedzi: [], chodzi: [{ nr: 9, bieg: true, droga: [[-25, -8.5], [-14, -8.8], [14, -8.8], [15.5, -7.6]] }], deski: [],
  },
};
// Kto stoi lub siedzi z planu scen (scenes.js) w tym miejscu, ustępuje skaterom.
export const zajmuje = (city) => { const R = ramy(city), out = []; for (const [m, P] of Object.entries(PLAN)) if (R[m]) for (const s of P.siedzi) { const [x, z] = R[m].swiat(s.u, s.v); out.push([x, z, 0.62]); } return out; };
