// Jeden plan całych podziemi: patelnia + przejścia (przejscie.js) + stacja metra (metro-plan.js). Format kawałków: levels.js.
import { Levels } from './levels.js';
import { przejscie } from './przejscie.js';
import { HOLES, HALL, STAIRS, DEPTH, toWorld } from '../landmarks/patelnia.js';
import { station } from './metro-plan.js';

// Obrys, w którym obowiązuje światło podziemi (mapa w light.js) i maska ziemi.
export const AREA = { x: 4, z: -92, w: 456, h: 420 };
export const hasUnderground = (b) => b.minX < 230 && b.maxX > 455 && b.minZ < -80 && b.maxZ > 290;
export const hasStation = () => station.pieces.length > 0;
export const STATION_DRAWN = true; // true, gdy index.js dodaje createStation(): wtedy decor/patelnia.js zdejmuje atrapy w tubach i pawilonie

let made = null;
export function underground() {
  if (made) return made;
  const W = (ring) => ring.map(([u, v]) => toWorld(u, v)), own = { y: -DEPTH, walls: false, look: null, name: 'Metro Centrum' }, a = przejscie();
  const patelnia = [{ ...own, id: 'patelnia', ring: W(HOLES[0]), sky: true }, ...STAIRS.map((s, i) => ({ ...own, id: `patelnia-schody-${i}`, ring: W(s.ring), sky: true, ramp: { lo: toWorld(...s.lo), hi: toWorld(...s.hi), y1: 0, n: s.n } })), { id: 'patelnia-przedsionek', ring: W(HALL), y: -DEPTH, top: -0.45, name: 'Metro Centrum', look: 'rondo' }];
  const pieces = [...patelnia, ...a.pieces, ...station.pieces];
  const levels = new Levels(pieces); levels.gaps = (station.solids ?? []).filter((s) => s.ramp);
  return (made = { pieces, solids: [...a.solids, ...(station.solids ?? [])], lamps: [...a.lamps, ...(station.lamps ?? [])], levels });
}
