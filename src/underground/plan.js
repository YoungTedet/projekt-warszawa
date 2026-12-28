// Jeden plan całych podziemi: patelnia + przejścia (przejscie.js) + stacja metra (metro-plan.js) + Dworzec Centralny (dworzec-plan.js) + stacja Świętokrzyska (swieto-plan.js). Format kawałków: levels.js.
import { Levels } from './levels.js';
import { przejscie } from './przejscie.js';
import { HOLES, HALL, STAIRS, DEPTH, PAVILION, toWorld } from '../landmarks/patelnia.js';
import { station, PAVILION_WELLS } from './metro-plan.js';
import { dworzec, LIGHT, toWorld as toHall } from './dworzec-plan.js';
import { swieto } from './swieto-plan.js';
import { HALL as HALL_FRAME } from '../landmarks/dworzec-hala.js';
import { spotySolids } from '../landmarks/spoty.js';
import { kawalki as tarasy } from '../landmarks/tarasy-plac.js';

// Obrys, w którym obowiązuje światło podziemi (mapa w light.js) i maska ziemi.
export const AREA = { x: 4, z: -92, w: 456, h: 420 };
// Drugi obszar światła: dworzec, prostokąt obrócony jak hala. o = początek w świecie, c i s = kierunek osi u.
export const AREA2 = { o: toHall(LIGHT.u, LIGHT.v), c: HALL_FRAME.c, s: HALL_FRAME.s, w: LIGHT.w, h: LIGHT.h };
// Trzeci obszar światła: stacja Świętokrzyska, na północ od AREA. Zapas obejmuje oba perony.
export const AREA3 = { x: 36, z: -524, w: 240, h: 212 };
export const hasUnderground = (b) => b.minX < 230 && b.maxX > 455 && b.minZ < -80 && b.maxZ > 290;
export const hasStation = () => station.pieces.length > 0;
export const STATION_DRAWN = true; // true, gdy index.js dodaje createStation(): wtedy decor/patelnia.js zdejmuje atrapy w tubach i pawilonie

let made = null;
export function underground() {
  if (made) return made;
  const W = (ring) => ring.map(([u, v]) => toWorld(u, v)), own = { y: -DEPTH, walls: false, look: null, name: 'Metro Centrum' }, a = przejscie();
  const patelnia = [{ ...own, id: 'patelnia', ring: W(HOLES[0]), sky: true }, ...STAIRS.map((s, i) => ({ ...own, id: `patelnia-schody-${i}`, ring: W(s.ring), sky: true, ramp: { lo: toWorld(...s.lo), hi: toWorld(...s.hi), y1: 0, n: s.n } })), { id: 'patelnia-przedsionek', ring: W(HALL), y: -DEPTH, top: -0.45, name: 'Metro Centrum', look: 'rondo' }];
  const pieces = [...patelnia, ...a.pieces, ...station.pieces, ...dworzec.pieces, ...swieto.pieces, ...tarasy()];
  const levels = new Levels(pieces); levels.gaps = [...(station.solids ?? []), ...dworzec.solids, ...swieto.solids].filter((s) => s.ramp);
  const back = { id: 'pawilon tył', line: true, rings: [[toWorld(PAVILION.u0, PAVILION.v0), toWorld(PAVILION.u1, PAVILION.v0)]], y0: -DEPTH - 0.3, y1: -1 }; // tu kończy się posadzka patelni, a niżej biegną schody metra
  const wells = PAVILION_WELLS.flatMap(([a, b, c, d]) => [[a, b], [a, d], [d, c]].map((l) => ({ id: 'pawilon barierka', line: true, rings: [l], y0: -DEPTH - 0.05, y1: -DEPTH + 1 }))); // otwory nad schodami metra: z trzech stron nie da się do nich wpaść
  return (made = { pieces, solids: [back, ...wells, ...a.solids, ...(station.solids ?? []), ...dworzec.solids, ...swieto.solids, ...spotySolids(null, true)], lamps: [...a.lamps, ...(station.lamps ?? []), ...dworzec.lamps, ...swieto.lamps], levels });
}
