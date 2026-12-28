// Rysunek własnych przedmiotów partii d (opis: ../../spoty40/d.js). Funkcja dostaje (q, d, p, m): q – neutralna faktura barwiona kolorem, d – drewno, p – część z opisu, m – metal i lakier z połyskiem.
// Oddaje tablicę gotowych siatek w osiach świata (nadruki); nazwę, cień i zasięg nadaje im decor/spoty.js. Każdy spot ma swój plik, wspólne przedmioty: spoty40-d-narzedzia.js, napisy: spoty40-d-druk.js.
import { DOSTAWA_RYSUNKI } from './spoty40-d-dostawa.js';
import { WOZKI_RYSUNKI } from './spoty40-d-wozki.js';
import { WARSZTAT_RYSUNKI } from './spoty40-d-warsztat.js';
import { BUDKI_RYSUNKI } from './spoty40-d-telefony.js';
import { SALA_RYSUNKI } from './spoty40-d-sala.js';
import { SILOWNIA_RYSUNKI } from './spoty40-d-silownia.js';

export const RYSUNKI = { ...DOSTAWA_RYSUNKI, ...WOZKI_RYSUNKI, ...WARSZTAT_RYSUNKI, ...BUDKI_RYSUNKI, ...SALA_RYSUNKI, ...SILOWNIA_RYSUNKI };
