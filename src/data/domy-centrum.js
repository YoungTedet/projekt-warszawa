// Domy Towarowe Centrum (Wars, Sawa, Junior): lokale i reklamy na elewacji. Jeden opis dla szyldów, witryn, plansz i testu.
// Układ według OSM i zdjęć z 2025–2026 (docs/referencje-domy-centrum.md); nazwy są zmyślonymi parodiami, prawdziwych tu nie wpisuj.
// Osie jak STREET w landmarks/marszalkowska.js: u na południe wzdłuż Marszałkowskiej, v na zachód (front v ≈ −316, przyziemie −321,9).
export const DOMY_GRUPY = ['w25911176', 'w963063721'];
export const AXIS = 70; // kąt osi w stopniach
import { SIEC_ZNAK } from './sieci.js';
// Najemcy: nazwa → [tło szyldu, napis, znak (ICON w shops.js), wnętrze za szybą (INSIDE w shopfront.js)].
export const NAJEMCY = {
  'ĆĆĆ': ['#101010', '#ffffff', 0, 5], ojobuwie: ['#14213d', '#8ff0c4', 0, 5], WÓRBOX: ['#111111', '#d6ff3a', 0, 3], Lukier: ['#17181a', '#f2a51c', 0, 4], UNIKŁO: ['#d9261c', '#ffffff', 0, 3], MANKO: ['#f3f1ec', '#111111', 0, 3],
  'Swimming Elephant': ['#f3efe6', '#1f4f86', 0, 5], Rutyna: ['#2b2d29', '#efe7d6', 0, 5], 'FullPrice': ['#8e1230', '#ffffff', 0, 3], adi: ['#101114', '#ffffff', 0, 5],
  'TK Loww': ['#d3151d', '#ffffff', 0, 3], Bobrajders: ['#0f3d56', '#f4c95d', 0, 3], Popasy: ['#f47a1f', '#fff4e0', 0, 1], Ropucha: ['#2f6b2c', '#f6edc4', 1, 0], 'Kantor Pajton': ['#1d3b34', '#f1e27a', 0, 2], 'Kołacz na Kwadrat': ['#e9dcc0', '#7a3b1f', 0, 4],
};
// Pole atlasu ze znakiem najemcy (grupa ZNAKI).
export const ZNAK = { ...SIEC_ZNAK, 'ĆĆĆ': 'zn_ccc', 'ojobuwie': 'zn_ojo', 'WÓRBOX': 'zn_worbox', 'Lukier': 'zn_lukier', 'UNIKŁO': 'zn_uniklo', 'MANKO': 'zn_manko', 'Swimming Elephant': 'zn_slon', 'Rutyna': 'zn_rutyna', 'FullPrice': 'zn_fullprice', 'adi': 'zn_adi', 'TK Loww': 'zn_tkloww', 'Bobrajders': 'zn_bobr', 'Popasy': 'zn_popasy', 'Ropucha': 'zn_ropucha', 'Kantor Pajton': 'zn_pajton', 'Kołacz na Kwadrat': 'zn_kolacz' };
// Lokale: [budynek, nazwa, u, v] – środek frontu; punkt trafia na najbliższą ścianę budynku.
export const LOKALE = [
  ['Junior', 'ĆĆĆ', -92.5, -321.7], ['Junior', 'ojobuwie', -84.5, -321.7], ['Junior', 'WÓRBOX', -73.5, -321.7], ['Junior', 'Lukier', -53.5, -321.7], ['Junior', 'UNIKŁO', -40, -321.7], ['Junior', 'MANKO', -13, -321.7],
  ['Sawa', 'Swimming Elephant', 35, -321.9], ['Sawa', 'Lukier', 50, -321.9], ['Sawa', 'Rutyna', 62.5, -321.9], ['Sawa', 'FullPrice', 90, -321.9], ['Sawa', 'adi', 118, -321.9], ['Sawa', 'Kołacz na Kwadrat', 128.3, -343.7],
  ['Wars', 'TK Loww', 138.8, -321.8], ['Wars', 'Bobrajders', 174, -321.8], ['Wars', 'Popasy', 216.5, -321.8], ['Wars', 'Popasy', 230.7, -327.5], ['Wars', 'Ropucha', 230.7, -340], ['Wars', 'Kantor Pajton', 138.7, -340],
];
// Plansze na szkle pięter: [budynek, najemca, obraz, u0, u1]. Na prawdziwym Warsie i Sawie są po trzy; na Juniorze pewne są dwie południowe.
export const PLANSZE = [
  ['Junior', 'ĆĆĆ', 'dc_ccc', -94, -86], ['Junior', 'WÓRBOX', 'dc_worbox', -74, -66], ['Junior', 'UNIKŁO', 'dc_uniklo', -41, -33], ['Junior', 'MANKO', 'dc_manko', -13, -5],
  ['Sawa', 'Rutyna', 'dc_rutyna', 28.4, 36.4], ['Sawa', 'FullPrice', 'dc_fullprice', 61, 69], ['Sawa', 'adi', 'dc_adi', 92, 100],
  ['Wars', 'TK Loww', 'dc_tkloww', 152, 160], ['Wars', 'Bobrajders', 'dc_bobr', 180, 188], ['Wars', 'Popasy', 'dc_popasy', 208, 216],
];
// Bok Warsa od ulicy Widok: [budynek, najemca, obraz, v0, v1] na ścianie u = 231,6.
export const BOK = [['Wars', 'TK Loww', 'dc_tkloww2', -341, -329], ['Wars', 'Ropucha', 'dc_ropucha2', -328.6, -316.6]];
// Szyldy ze znakiem: [budynek, najemca, znak, rodzaj, u, dół y, v, szerokość]. front – od ulicy, semafor – prostopadle do ściany pod sufitem podcienia.
export const SZYLDY = [
  ...LOKALE.filter(([, , , v]) => v > -322).map(([dom, name, u, v]) => [dom, name, ZNAK[name], 'semafor', u + 3.6, 3.75, v + 1.5, 1.5]),
  // łącznik nad przejściem i nadbudowa Warsa
  ['Wars', 'TK Loww', 'zn_tkloww', 'front', 138.7, 10.4, -315.45, 12], ['Wars', 'Bobrajders', 'zn_bobr', 'front', 207, 18.7, -320.9, 6], ['Wars', 'Popasy', 'zn_popasy', 'front', 215, 18.7, -320.9, 6],
];
// Ekrany wiszące przy krawędzi podcienia: [budynek, najemca, obraz, u, v].
export const EKRANY_DC = [['Junior', 'ojobuwie', 'dc_ojo', -60, -316.7]];
