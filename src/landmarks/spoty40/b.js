// Spoty z grudnia 2026, partia b. Opis, bryły i krawędzie; rysunek własnych przedmiotów: ../decor/spoty40/b.js. Bez three.js.
import { tor, plyta, rzecz, zapora, pacholki, wlasny } from '../spoty-czesci.js';

const ukryty = { ukryty: true };
// Szachownica: pole 0,7 m, środek pola (k, w) od 0 do 7; figury stoją na podeście.
export const SZACHY = { h: 0.34, pole: 0.7, brzeg: 3, krol: { u: -1.75, v: 0.95 }, figury: [['pion', 1, -1.05, -1.75], ['pion', 1, 0.35, -1.05], ['pion', 1, 1.75, -1.75], ['pion', 0, 1.75, -0.35], ['wieza', 0, 2.45, 2.45], ['skoczek', 1, 0.35, 2.45], ['hetman', 1, -1.05, 2.45], ['pion', 0, -2.45, -2.45]] };
const S = SZACHY, FIG = { pion: [0.17, 0.78], wieza: [0.2, 0.98], skoczek: [0.2, 1.05], hetman: [0.22, 1.55] };

// Kładka: pomost na wysokości `h`, stopnie po `b` m, poręcz `p` nad pomostem i biegiem, środkowa rurka `r`.
export const KLADKA = { h: 0.82, u: 1.6, v: 1.35, b: 0.3, n: 4, podjazd: -5, p: 0.72, r: 0.45, od: 0.5, dol: 3.12 };
const K = KLADKA, stopnie = (znak, v0, v1) => Array.from({ length: K.n }, (_, i) => { const a = K.u + i * K.b, h = (K.h * (K.n - i)) / (K.n + 1); return [Math.min(znak * a, znak * (a + K.b)), Math.max(znak * a, znak * (a + K.b)), v0, v1, h, 0, true]; });

export const PARTIA = [
  { id: 'szachy', nr: 44, name: 'Szachy w parku', opis: 'Najazd na szachownicę, slalom między pionkami i ślizg po leżącym królu', x: -47.7, z: -218.9, angle: -34, trawa: true, start: [-8.5, -0.2], parts: [
    plyta(-6.7, -4.45, -1.5, 1.6), plyta(3.05, 8.7, -1.1, 1.5), { ...plyta(-3, 3, -3, 3), ...ukryty }, tor([[-4.45, 0], [-3, S.h]], -1.45, 0.35, 'sklejka'),
    wlasny('szachy', 0, 0, 0, { bryly: [[-S.brzeg, S.brzeg, -S.brzeg, S.brzeg, S.h], ...S.figury.map(([co, , u, v]) => { const [r, h] = FIG[co]; return [u - r, u + r, v - r, v + r, S.h + h]; }), [-4.1, -3.2, 3.5, 4.1, 0.6]] }),
    wlasny('krol', S.krol.u, S.krol.v, 3, { y: S.h, bryly: [[-0.02, 0.2, -0.3, 0.3, 0.6], [0.42, 1.96, -0.15, 0.15, 0.42]], linie: [[[0.36, 0, 0.515], [1.95, 0, 0.485]]] })] },
  { id: 'kladka', nr: 61, name: 'Kładka tymczasowa', opis: 'Podjazd dla wózków, pomost i poręcze nad schodami', x: -613.5, z: -91, angle: 174, start: [-9.4, -0.66], parts: [
    { ...tor([[K.podjazd, 0], [-K.u, K.h]], -1.3, -0.04), ...ukryty }, zapora(0, 2.32, 0, 2.3), zapora(0, -2.32, 0, 2.3), ...pacholki([-1.75, -2.2], [1.75, -2.2]),
    wlasny('kladka', 0, 0, 0, { bryly: [[-K.u, K.u, -K.v, K.v, K.h, 0.03], ...stopnie(-1, 0.04, 1.3), ...stopnie(1, -1.3, 1.3), [-1.25, 1.25, -2.15, -K.v, 0.09], [-1.25, 1.25, K.v, 2.15, 0.09]],
      linie: [...[-1.3, 1.3].map((v) => [[-K.u, v, K.h + K.p], [K.u, v, K.h + K.p]]), ...[-1.3, 1.3].map((v) => [[K.u, v, K.h + K.p], [K.dol, v, K.p]]), [[K.od, 0, K.h + K.r], [K.u, 0, K.h + K.r]], [[K.u, 0, K.h + K.r], [K.dol, 0, K.r]], [[-K.dol, 1.3, K.p], [-K.u, 1.3, K.h + K.p]], [[K.podjazd, -1.3, K.p], [-K.u, -1.3, K.h + K.p]]] })] },
];
