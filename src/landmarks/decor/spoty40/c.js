// Rysunek własnych przedmiotów partii c (opis: ../../spoty40/c.js). Funkcja dostaje (q, d, p, m): q – neutralna faktura barwiona kolorem, d – drewno, p – część z opisu, m – metal i lakier z połyskiem.
// Oddaje tablicę gotowych siatek w osiach świata (nadruki); nazwę, cień i zasięg nadaje im decor/spoty.js. Każdy spot ma swój plik, wspólne przedmioty: spoty40-c-narzedzia.js, napisy: spoty40-c-druk.js.
import { ESTAKADA_RYSUNKI } from './spoty40-c-estakada.js';
import { PACZKI_RYSUNKI } from './spoty40-c-paczki.js';
import { SCHODY_RYSUNKI } from './spoty40-c-schody.js';
import { PRZYSTANEK_RYSUNKI } from './spoty40-c-przystanek.js';
import { GONDOLA_RYSUNKI } from './spoty40-c-gondola.js';
import { BILLBOARD_RYSUNKI } from './spoty40-c-billboard.js';
import { KIOSK_RYSUNKI } from './spoty40-c-kiosk.js';

export const RYSUNKI = { ...ESTAKADA_RYSUNKI, ...PACZKI_RYSUNKI, ...SCHODY_RYSUNKI, ...PRZYSTANEK_RYSUNKI, ...GONDOLA_RYSUNKI, ...BILLBOARD_RYSUNKI, ...KIOSK_RYSUNKI };
