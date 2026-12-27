// Okolice Zamku: to, co `applyLandmarks` robi dla centrum, bez jego ręcznych modeli i podziemi.
import { settle, freeWalls } from '../data/placement.js';
import { edgeLawns } from '../data/lawns.js';
import { starowka, latarnie } from '../data/starowka.js';
import { podstawy } from '../world/na-terenie.js';
import { biegi } from '../data/schody-zbocza.js';
export const START = { x: -14, z: 22, yaw: 25, pitch: 8 }; // plac Zamkowy, przodem do Kolumny i Zamku
export function applyZamek(city) { starowka(city); freeWalls(city); settle(city); latarnie(city); edgeLawns(city); city.kaluze = []; podstawy(city); biegi(city); return city; }
