// Układ tekstury ruchów (bez three.js): jedyne miejsce, które wie, gdzie leży dany wiersz. Reszta kodu zna tylko numer wiersza liczony ciągiem przez wszystkie ruchy (`CLIPS[x].row`, `rowOf`, `rowA`, `rowB`).
// Wiersze idą w dół kolumny, a potem do następnej. Kolumna ma stałą wysokość, więc nowe ruchy dokładają kolumny, a nie wysokość.
import { ROW } from './rig.js';

// 4096 obsługuje praktycznie każda przeglądarka z WebGL 2, także Safari na starszych iPhone'ach. Potęga dwójki, bo wtedy karta dzieli numer wiersza bez zaokrągleń.
export const KOLUMNA = 4096, KOLUMN_MAX = Math.floor(4096 / ROW);
// Pierwszy wolny wiersz dla ruchu o `ile` wierszach, gdy zajęte jest `row`. Ruch nie przechodzi do następnej kolumny, bo karta miesza sąsiednie wiersze.
export function wolny(row, ile) { if (ile > KOLUMNA) throw new Error(`ruch ma ${ile} wierszy, a kolumna ${KOLUMNA}`); const left = KOLUMNA - (row % KOLUMNA); return ile > left ? row + left : row; }
export function kolumn(rows) { const n = Math.max(1, Math.ceil(rows / KOLUMNA)); if (n > KOLUMN_MAX) throw new Error(`tekstura ruchów: ${n} kolumn, mieści się ${KOLUMN_MAX}`); return n; }
export const lewy = (row) => Math.floor(row / KOLUMNA) * ROW, gorny = (row) => row % KOLUMNA; // teksel, od którego zaczyna się wiersz
// Miejsce wiersza w tablicy danych obrazu (`image` tekstury ruchów), w liczbach: po 4 na teksel.
export const wDanych = (image, row) => (gorny(row) * image.width + lewy(row)) * 4;

// Shader: `klatka(row)` raz na wiersz, `kosc(k, x)` dla każdego z tekseli x = kość · 3 + 0, 1, 2. Wymaga uniformów z `uklad()`; tekstura jednej postaci (Solo, src/skate) ma jeden wiersz i jedną kolumnę.
export const uklad = (t) => ({ tBones: { value: t }, uRows: { value: t.image.height }, uCols: { value: t.image.width / ROW } });
export const UKLAD = `uniform sampler2D tBones; uniform float uRows, uCols;
  vec2 klatka(float row){ float y = row / uRows, q = floor(y); return vec2(q * ${ROW}. + 0.5, y - q); }
  vec4 kosc(vec2 k, float x){ return textureLod(tBones, vec2((k.x + x) / (${ROW}. * uCols), k.y), 0.); }`;
