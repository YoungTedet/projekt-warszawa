// Spot przy Marszałkowskiej: niski murek techniczny z betonową płytą (OSM w221934525) z podjazdem i rampą z desek oraz rurką na dachu.
// Bryła jest prawdziwa, podjazd, rampa i rurka wymyślone. Jeden opis dla kolizji, deski (skate/rails.js) i rysunku (decor/spot-murek.js); bez three.js.
import { createKit, STYLE } from './kit.js';
import { PROP } from '../data/props.js';

// Osie: u wzdłuż dłuższego boku w stronę chodnika Marszałkowskiej, v w poprzek (na południe).
export const SPOT = { x: 277.45, z: 17.725, angle: -21.85, L: 2.635, W: 1.59, h: 1, half: 1.3, up: 6, down: -5.4, mat: -7.3, rail: { v: 0.55, a: -2.2, b: 2.2, h: 0.4 } };
const A = (SPOT.angle * Math.PI) / 180, C = Math.cos(A), S = Math.sin(A);
export const toWorld = (u, v) => [SPOT.x + u * C - v * S, SPOT.z + u * S + v * C];
export const toLocal = (x, z) => [(x - SPOT.x) * C + (z - SPOT.z) * S, (z - SPOT.z) * C - (x - SPOT.x) * S];
// Wysokość deski na podjeździe (u > 0) i rampie (u < 0).
export const boardY = (u) => { const { L, h, up, down } = SPOT, t = u > 0 ? (up - u) / (up - L) : (u - down) / (-L - down); return h * Math.max(0, Math.min(1, t)); };

export default {
  id: 'spot-murek', name: 'Murek przy Marszałkowskiej', osm: ['w221934525'],
  build() {
    const k = createKit(this.id, this.name, SPOT), { L, W, h } = SPOT;
    k.box(-L, L, -W + 0.07, W - 0.07, 0, h - 0.13, { color: 0x8d8a82, roof: 0x8d8a82, style: STYLE.BLANK, own: true });
    k.box(-L, L, -W, W, h - 0.13, h, { color: 0xa5a299, roof: 0xaeaba2, style: STYLE.BLANK, slab: true, own: true });
    return k.solids;
  },
};
export function spotSolids() {
  // Podjazd, płyta i rampa to dla kolizji jedna powierzchnia: na styku z osobną bryłą deska zatrzymywała się o jej krawędź. Boki płyty (v poza deskami) to zwykłe murki.
  const { L, W, up, down, half, h } = SPOT, ring = (a, b, c, d) => [[[a, c], [b, c], [b, d], [a, d]].map(([u, v]) => toWorld(u, v))];
  return [{ id: 'rampa', y0: 0, y1: h, rings: ring(down, up, -half, half), ramp: (x, z) => boardY(toLocal(x, z)[0]) }, ...[[-W, -half], [half, W]].map(([c, d]) => ({ id: 'murek', y0: 0, y1: h, rings: ring(-L, L, c, d) }))];
}
export const spotRail = () => { const { v, a, b, h } = SPOT.rail; return [toWorld(a, v), toWorld(b, v), SPOT.h + h]; };
// Donice przy chodniku stały na rozbiegu, a jeden słupek przy parkingu dokładnie na wyjeździe z rampy.
export function clearSpot(city) {
  { const { up, mat, half } = SPOT, [x, z] = toWorld((up + mat) / 2, 0); (city.deski ??= []).push({ x, z, a: A, len: up - mat + 0.6, w: half * 2 }); } // deski leżą na trawie, więc deska po nich jedzie, a nie grzęźnie
  for (const t of Object.values(city.tiles)) { const o = [], q = t.props ?? []; for (let i = 0; i < q.length; i += 5) { const [u, v] = toLocal(q[i + 1] / 100, q[i + 2] / 100); if (!(q[i] === PROP.PLANTER && u > 3 && u < 9 && Math.abs(v) < 6) && !(q[i] === PROP.BOLLARD && u > -10 && u < -8 && Math.abs(v) < 0.8)) o.push(...q.slice(i, i + 5)); } t.props = o; }
}
