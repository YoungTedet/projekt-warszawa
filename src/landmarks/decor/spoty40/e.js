// Rysunek własnych przedmiotów partii e (opis: ../../spoty40/e.js). Funkcja dostaje (q, d, p, m): q – neutralna faktura barwiona kolorem, d – drewno, p – część z opisu, m – metal i lakier z połyskiem.
// Może też zwrócić tablicę gotowych siatek w osiach świata (np. z nadrukiem); nazwę, cień i zasięg nadaje im decor/spoty.js. Napisy: spoty40-e-druk.js, drobiazgi: spoty40-e-narzedzia.js.
import { FORTEPIAN_RYSUNKI } from './spoty40-e-fortepian.js';
import { DZWON_RYSUNKI } from './spoty40-e-dzwon.js';
import { KARUZELA_RYSUNKI } from './spoty40-e-karuzela.js';
import { ROZEK_RYSUNKI } from './spoty40-e-rozek.js';
import { SEJF_RYSUNKI } from './spoty40-e-sejf.js';
import { WANNY_RYSUNKI } from './spoty40-e-wanny.js';
import { ULE_RYSUNKI } from './spoty40-e-ule.js';
import { ANTENA_RYSUNKI } from './spoty40-e-antena.js';

export const RYSUNKI = { ...FORTEPIAN_RYSUNKI, ...DZWON_RYSUNKI, ...KARUZELA_RYSUNKI, ...ROZEK_RYSUNKI, ...SEJF_RYSUNKI, ...WANNY_RYSUNKI, ...ULE_RYSUNKI, ...ANTENA_RYSUNKI };
