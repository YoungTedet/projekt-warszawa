// Spoty z grudnia 2026, partia b. Opis, bryły i krawędzie; rysunek własnych przedmiotów: ../decor/spoty40/b.js. Bez three.js.
import { tor, plyta, rzecz, model, zapora, pacholki, wlasny } from '../spoty-czesci.js';

const ukryty = { ukryty: true };
// Szachownica: pole 0,7 m, środek pola (k, w) od 0 do 7; figury stoją na podeście.
export const SZACHY = { h: 0.34, pole: 0.7, brzeg: 3, krol: { u: -1.75, v: 0.95 }, figury: [['pion', 1, -1.05, -1.75], ['pion', 1, 0.35, -1.05], ['pion', 1, 1.75, -1.75], ['pion', 0, 1.75, -0.35], ['wieza', 0, 2.45, 2.45], ['skoczek', 1, 0.35, 2.45], ['hetman', 1, -1.05, 2.45], ['pion', 0, -2.45, -2.45]] };
const S = SZACHY, FIG = { pion: [0.17, 0.78], wieza: [0.2, 0.98], skoczek: [0.2, 1.05], hetman: [0.22, 1.55] };

// Kładka: pomost na wysokości `h`, stopnie po `b` m, poręcz `p` nad pomostem i biegiem, środkowa rurka `r`.
export const KLADKA = { h: 0.82, u: 1.6, v: 1.35, b: 0.3, n: 4, podjazd: -5, p: 0.72, r: 0.45, od: 0.5, dol: 3.12 };
const K = KLADKA, stopnie = (znak, v0, v1) => Array.from({ length: K.n }, (_, i) => { const a = K.u + i * K.b, h = (K.h * (K.n - i)) / (K.n + 1); return [Math.min(znak * a, znak * (a + K.b)), Math.max(znak * a, znak * (a + K.b)), v0, v1, h, 0, true]; });

// Dekoracja: leżąca fasada od u0 (na chodniku) do u1 (na skrzyniach, wysokość h), szeroka na 2·v; OKNA to otwory [u, u, v, v] po obu stronach środkowego pasa.
export const FASADA = { u0: -3.3, u1: 2.4, h: 0.72, v: 1.85, srodek: 0.66, okna: [[-1.5, -0.55], [0.5, 1.45]], okno: [0.7, 1.42] };
export const LATARNIA = { a: 4.2, b: 7.4, v: 1.0, h: 0.45 };
const F = FASADA, skos = (u) => (F.h * (u - F.u0)) / (F.u1 - F.u0);
const pas = (u0, u1, v0, v1) => [-1, 1].map((z) => ({ u0, u1, v0: Math.min(z * v0, z * v1), v1: Math.max(z * v0, z * v1), h: skos(u1), f: (u) => Math.max(0, skos(u)) }));

// Posąg: skrzynia transportowa (jej ścianka to najazd), pusty cokół i laweta; `posag` to środek posągu, `y` wysokość podłogi lawety.
export const PRACOWNIA = { najazd: -2.5, skrzynia: [-0.2, 2.1, 0.62, 0.6], cokol: [3.1, 5.5, 1.45, 2.35, 0.5], laweta: [1.1, 3.7, -3.0, -1.38], posag: [2.4, -2.19], y: 0.46 };
const O = PRACOWNIA;

// Psi tor: `stoz` piramida z dwóch ramp, `hust` huśtawka, `klad` kładka, `tycz` slalom [pierwsza, odstęp, ile, v], `obr` obręcz, `nam` namiot sędziego, `bram` bramka startu, `tunel` łuk tunelu.
export const PSI_TOR = { stoz: [[-6.6, 0], [-4.65, 0.85], [-4.35, 0.85], [-2.4, 0]], sv: [-0.25, 1.05], hust: [[2.6, 0], [5.6, 0.5]], hv: [0.05, 0.75], klad: [[-4.5, 0], [-2, 0.6], [1.8, 0.6], [4.3, 0]], kv: [-2.4, -1.55], tycz: [-3, 1.2, 8, -4], obr: [8.6, -5.6, 32], nam: [0.5, 4.2, 0.95], bram: [-10, -1.4, 1.9], tunel: [[6.6, 2.4], [7.5, 2.5], [8.3, 2.85], [8.85, 3.45], [9.05, 4.25]], tab: [3.2, 3.6] };
const T = PSI_TOR, slup = (u, v, r = 0.05, h = 2) => [u - r, u + r, v - r, v + r, h];

// Rolki papieru: `maly` napoczęta rolka pod deskami [promień, połowa długości], deski od `od`, palety z ryzami, piramida z leżących (oś w poprzek) i stojące rolki [u, v].
export const ROLKI = { maly: [0.4, 0.7], od: -3.2, h: 0.84, r: 0.55, L: 1.4, palety: [0.8, 4.46, 1.5, 2.3, 0.47], piramida: [0.75, 1.87, -3.3], stoja: [[-2.0, -3.25], [-3.2, -3.4], [-2.75, -2.3]], papier: 7.6 };
const L13 = ROLKI, OR = (L13.piramida[0] + L13.piramida[1]) / 2;

// Schody w budowie: `b` głębokość i `w` wysokość stopnia, `n` stopni, podest do `u1`, najazd ze sklejki od `od` w pasie `sk`, murek [u0, u1, v0, v1, h], stopa fundamentu z prętami.
export const BETON = { b: 0.35, w: 0.14, n: 4, h: 0.7, u1: 2.6, v: [-1.5, 1.6], od: -3, sk: [-1.4, 0], murek: [-4.2, 0.6, 1.85, 2.2, 0.48], stopa: [-0.4, 2.7, -2.95, -2.55, 0.26] };
const B25 = BETON;

export const PARTIA = [
  { id: 'szachy', nr: 44, name: 'Szachy w parku', opis: 'Najazd na szachownicę, slalom między pionkami i ślizg po leżącym królu', x: -47.7, z: -218.9, angle: -34, trawa: true, start: [-8.5, -0.2], parts: [
    plyta(-6.7, -4.45, -1.5, 1.6), plyta(3.05, 8.7, -1.1, 1.5), { ...plyta(-3, 3, -3, 3), ...ukryty }, tor([[-4.45, 0], [-3, S.h]], -1.45, 0.35, 'sklejka'),
    wlasny('szachy', 0, 0, 0, { bryly: [[-S.brzeg, S.brzeg, -S.brzeg, S.brzeg, S.h], ...S.figury.map(([co, , u, v]) => { const [r, h] = FIG[co]; return [u - r, u + r, v - r, v + r, S.h + h]; }), [-4.1, -3.2, 3.5, 4.1, 0.6]] }),
    wlasny('krol', S.krol.u, S.krol.v, 3, { y: S.h, bryly: [[-0.02, 0.2, -0.3, 0.3, 0.6], [0.42, 1.96, -0.15, 0.15, 0.42]], linie: [[[0.36, 0, 0.515], [1.95, 0, 0.485]]] })] },
  { id: 'kladka', nr: 61, name: 'Kładka tymczasowa', opis: 'Podjazd dla wózków, pomost i poręcze nad schodami', x: -613.5, z: -91, angle: 174, start: [-9.4, -0.66], parts: [
    { ...tor([[K.podjazd, 0], [-K.u, K.h]], -1.3, -0.04), ...ukryty }, zapora(0, 2.32, 0, 2.3), zapora(0, -2.32, 0, 2.3), ...pacholki([-1.75, -2.2], [1.75, -2.2]),
    wlasny('kladka', 0, 0, 0, { bryly: [[-K.u, K.u, -K.v, K.v, K.h, 0.03], ...stopnie(-1, 0.04, 1.3), ...stopnie(1, -1.3, 1.3), [-1.25, 1.25, -2.15, -K.v, 0.09], [-1.25, 1.25, K.v, 2.15, 0.09]],
      linie: [...[-1.3, 1.3].map((v) => [[-K.u, v, K.h + K.p], [K.u, v, K.h + K.p]]), ...[-1.3, 1.3].map((v) => [[K.u, v, K.h + K.p], [K.dol, v, K.p]]), [[K.od, 0, K.h + K.r], [K.u, 0, K.h + K.r]], [[K.u, 0, K.h + K.r], [K.dol, 0, K.r]], [[-K.dol, 1.3, K.p], [-K.u, 1.3, K.h + K.p]], [[K.podjazd, -1.3, K.p], [-K.u, -1.3, K.h + K.p]]] })] },
  { id: 'prozna', nr: 48, name: 'Dekoracje na Próżnej', opis: 'Leżąca fasada z oknami do przeskoczenia i latarnia-atrapa jako rurka', x: -38.9, z: -536, angle: -20, start: [-8.2, 0], parts: [
    { ...tor([[F.u0, 0], [F.u1, F.h]], -F.srodek, F.srodek), ...ukryty }, rzecz('kamera', 9.2, -1.75, 168), rzecz('reflektor', -5.3, 2.3, -35), rzecz('reflektor', 8.3, 2.12, 215),
    wlasny('fasada', 0, 0, 0, { pola: [...pas(F.u0, F.okna[0][0], F.srodek, F.v), ...pas(F.okna[0][1], F.okna[1][0], F.srodek, F.v), ...pas(F.okna[1][1], F.u1, F.srodek, F.v), ...F.okna.flatMap(([a, b]) => pas(a, b, F.okno[1], F.v))], linie: [[[F.u1, -F.v, F.h], [F.u1, F.v, F.h]], ...[-F.v, F.v].map((v) => [[-0.6, v, skos(-0.6)], [F.u1, v, F.h]])] }),
    wlasny('latarnia_atrapa', 0, 0, 0, { bryly: [[LATARNIA.a + 0.1, LATARNIA.b, LATARNIA.v - 0.05, LATARNIA.v + 0.05, LATARNIA.h], [LATARNIA.a - 0.12, LATARNIA.a + 0.1, LATARNIA.v - 0.15, LATARNIA.v + 0.15, 0.55]], linie: [[[LATARNIA.a + 0.3, LATARNIA.v, LATARNIA.h], [LATARNIA.b, LATARNIA.v, LATARNIA.h]]] }),
    wlasny('wozek_weglarza', 5.3, -1.75, 6, { bryly: [[-0.8, 0.8, -0.5, 0.5, 0.95], [-0.5, 0.5, -0.72, 0.72, 1.0]] }), wlasny('rekwizyty', 0, 0, 0, { bryly: [[2.85, 3.45, -2.5, -1.9, 0.9], [7.45, 7.95, -2.3, -1.8, 0.9]] })] },
  { id: 'posag', nr: 45, name: 'Posąg do konserwacji', opis: 'Ścianka skrzyni jako najazd i pusty cokół jako murek', x: 103.5, z: 117, angle: -18, start: [-7.6, 0], parts: [
    { ...tor([[O.najazd, 0], [O.skrzynia[0], O.skrzynia[3]]], -0.6, 0.6), ...ukryty }, ...pacholki([0.35, -2.9], [0.35, -1.5]),
    wlasny('posag_laweta', 0, 0, 0, { bryly: [[O.skrzynia[0], O.skrzynia[1], -O.skrzynia[2], O.skrzynia[2], O.skrzynia[3]], [O.cokol[0], O.cokol[1], O.cokol[2], O.cokol[3], O.cokol[4]], [...O.laweta, 1.5], [O.laweta[1], O.laweta[1] + 1.05, -2.35, -2.03, 0.5], [6.0, 6.75, -2.75, -2.25, 0.85]] })] },
  { id: 'psi-tor', nr: 51, name: 'Psi tor przeszkód', opis: 'Piramida, huśtawka, kładka i slalom po godzinach zawodów', x: 261.78, z: -560.75, angle: 27, start: [-11.6, 0.4], parts: [
    ...pacholki([-6.2, 2], [-6.2, -0.9]), { ...tor(T.stoz, ...T.sv), ...ukryty }, { ...tor(T.hust, ...T.hv), ...ukryty }, { ...tor(T.klad, ...T.kv, 'deski', { brzeg: true }), ...ukryty },
    wlasny('psi_tor', 0, 0, 0, { bryly: [...Array.from({ length: T.tycz[2] }, (_, i) => slup(T.tycz[0] + i * T.tycz[1], T.tycz[3], 0.03, 1)), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => slup(T.nam[0] + a * T.nam[2], T.nam[1] + b * T.nam[2], 0.04))), slup(T.bram[0], T.bram[1]), slup(T.bram[0], T.bram[2]), [T.nam[0] - 0.55, T.nam[0] + 0.55, T.nam[1] + 0.05, T.nam[1] + 0.6, 0.72], [T.obr[0] - 0.62, T.obr[0] + 0.62, T.obr[1] - 0.45, T.obr[1] + 0.45, 1.6], [6.5, 7.8, 2.1, 2.8, 0.62], [7.8, 8.8, 2.4, 3.3, 0.62], [8.45, 9.35, 3.2, 4.3, 0.62], [T.tab[0] - 0.3, T.tab[0] + 0.3, T.tab[1] - 0.12, T.tab[1] + 0.12, 1.2]] })] },
  { id: 'rolki', nr: 53, name: 'Rolki papieru', opis: 'Deski oparte o rolkę i murek z ryz pod drukarnią', x: 173, z: -530, angle: -87, start: [-9.2, 0], parts: [
    { ...tor([[L13.od, 0], [-0.02, L13.h]], -0.58, 0.58), ...ukryty }, model('paleciak', 4.6, -2.5, 205), ...pacholki([-3.9, 1.9], [-3.9, -1.5]),
    wlasny('rolki', 0, 0, 0, { bryly: [[-0.02, 0.34, -L13.maly[1], L13.maly[1], 0.8, 0.03], [...L13.palety], [L13.piramida[0] - 0.55, L13.piramida[1] + 0.55, L13.piramida[2] - 0.7, L13.piramida[2] + 0.7, 1.1], [OR - 0.55, OR + 0.55, L13.piramida[2] - 0.7, L13.piramida[2] + 0.7, 2.05], ...L13.stoja.map(([u, v]) => [u - 0.5, u + 0.5, v - 0.5, v + 0.5, 1.4]), [-6.35, -6.2, -2.95, -1.35, 1.9]] })] },
  { id: 'beton', nr: 65, name: 'Schody w budowie', opis: 'Sklejka na świeżych stopniach i murek oporowy do ślizgu', x: -478, z: -504, angle: -39, start: [-9.8, -0.7], parts: [
    { ...tor([[B25.od, 0], [0, B25.h]], ...B25.sk), ...ukryty }, zapora(-5.7, 3.2, 4, 2), ...pacholki([3.6, 2.5], [3.3, -2.2]),
    wlasny('beton', 0, 0, 0, { bryly: [...Array.from({ length: B25.n }, (_, i) => [(i - B25.n) * B25.b, (i + 1 - B25.n) * B25.b, ...B25.v, (i + 1) * B25.w, 0, true]), [0, B25.u1, ...B25.v, B25.h], [...B25.murek], [...B25.stopa], [B25.stopa[0], B25.stopa[1], B25.stopa[2] + 0.05, B25.stopa[3] - 0.05, 1, 0.26], [4.0, 5.2, -3.55, -2.75, 0.55], [-3.9, -2.6, -2.7, -2.1, 0.62], [-5.32, -5.18, -2.5, -1.75, 1.5]] })] },
];
