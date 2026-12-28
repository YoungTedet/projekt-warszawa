// Rysunek własnych przedmiotów partii f (opis: ../../spoty40/f.js). Funkcja dostaje (q, d, p, m): q – neutralna faktura barwiona kolorem, d – drewno, p – część z opisu, m – metal i lakier z połyskiem.
// Może też zwrócić tablicę gotowych siatek w osiach świata (np. z nadrukiem); nazwę, cień i zasięg nadaje im decor/spoty.js.
import { PRZESKOK_RYSUNKI } from './spoty40-f-przeskok.js';
import { POLRURA_RYSUNKI } from './spoty40-f-polrura.js';
import { FOTELE_RYSUNKI } from './spoty40-f-fotele.js';
import { ZJEZDZALNIA_RYSUNKI } from './spoty40-f-zjezdzalnia.js';
import { KAJAKI_RYSUNKI } from './spoty40-f-kajaki.js';

export const RYSUNKI = { ...PRZESKOK_RYSUNKI, ...POLRURA_RYSUNKI, ...FOTELE_RYSUNKI, ...ZJEZDZALNIA_RYSUNKI, ...KAJAKI_RYSUNKI };
