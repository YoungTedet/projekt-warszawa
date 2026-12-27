// Spoty z grudnia 2026, partia b. Opis, bryły i krawędzie; rysunek własnych przedmiotów: ../decor/spoty40/b.js. Bez three.js.
import { tor, plyta, pacholki, wlasny } from '../spoty-czesci.js';

const ukryty = { ukryty: true };
// Szachownica: pole 0,7 m, środek pola (k, w) od 0 do 7; figury stoją na podeście.
export const SZACHY = { h: 0.34, pole: 0.7, brzeg: 3, krol: { u: -1.75, v: 0.95 }, figury: [['pion', 1, -1.05, -1.75], ['pion', 1, 0.35, -1.05], ['pion', 1, 1.75, -1.75], ['pion', 0, 1.75, -0.35], ['wieza', 0, 2.45, 2.45], ['skoczek', 1, 0.35, 2.45], ['hetman', 1, -1.05, 2.45], ['pion', 0, -2.45, -2.45]] };
const S = SZACHY, FIG = { pion: [0.17, 0.78], wieza: [0.2, 0.98], skoczek: [0.2, 1.05], hetman: [0.22, 1.55] };

export const PARTIA = [
  { id: 'szachy', nr: 44, name: 'Szachy w parku', opis: 'Najazd na szachownicę, slalom między pionkami i ślizg po leżącym królu', x: -47.7, z: -218.9, angle: -34, trawa: true, start: [-9.2, -0.4], parts: [
    plyta(-5.5, -4.45, -1.5, 0.9), plyta(3.05, 8.7, -1.1, 1.5), { ...plyta(-3, 3, -3, 3), ...ukryty }, tor([[-4.45, 0], [-3, S.h]], -1.45, 0.35, 'sklejka'),
    wlasny('szachy', 0, 0, 0, { bryly: [[-S.brzeg, S.brzeg, -S.brzeg, S.brzeg, S.h], ...S.figury.map(([co, , u, v]) => { const [r, h] = FIG[co]; return [u - r, u + r, v - r, v + r, S.h + h]; }), [-4.1, -3.2, 3.5, 4.1, 0.6]] }),
    wlasny('krol', S.krol.u, S.krol.v, 3, { y: S.h, bryly: [[-0.02, 0.2, -0.3, 0.3, 0.6], [0.42, 1.96, -0.15, 0.15, 0.42]], linie: [[[0.36, 0, 0.515], [1.95, 0, 0.485]]] })] },
];
