// Drzwi i pasażerowie autobusów i tramwajów: wspólny opis dla modeli (models.js), symulacji (traffic.js), rysowania (render.js) i pieszych (src/people).
// `v` to autobus z sim.cars (kind.big) albo tramwaj z sim.trams. Postój: c.dwell > 0 lub t.wait > 0 (sekundy do odjazdu, od 2 s drzwi się zamykają),
// otwarcie: v.door 0…1. Bez three.js.
import { carBodies } from './traffic.js';
import { TRAM } from '../data/tramwaj.js';
import { AUTOBUS } from '../data/autobus.js';

// Środki drzwi w układzie członu (x do przodu od jego środka), po prawej stronie; `y` = podłoga nad jezdnią, `hw` = połowa szerokości.
export const DOORS = {
  bus: { y: 0.38, hw: 1.275, units: [[4, 0.35, -4.35], [1.75]] },
  solo: { y: 0.38, hw: 1.275, units: [AUTOBUS.doors] },
  low: { y: 0.38, hw: 1.2, both: true, units: [[-0.55], [0], [0], [0], [0.55]] }, // ostatni człon to odwrócone czoło
  rotem: { y: 0.38, hw: 1.2, both: true, units: [0, 1, 2, 1, 0].map((k, i) => TRAM.doors[k].map((x) => (i === 4 ? -x : x))) },
  old: { y: 0.9, hw: 1.2, units: [[5.35, 1.8, -1.8, -5.35], [5.35, 1.8, -1.8, -5.35]] },
};
// Ile osób mieści człon, z siedzącymi i stojącymi; tyle miejsc ma na pewno układ w busCrew() (crew.js).
export const PLACES = { bus: [24, 12], solo: [26], low: [9, 12, 12, 12, 9], rotem: [9, 6, 8, 6, 9], old: [28, 28] };
export const kindOf = (v) => (v.kind ? v.kind.id : v.set.doors);
const left = (v) => (v.kind ? v.dwell : v.wait);
export const bodiesOf = (v) => (v.kind ? carBodies(v) : v.poses);

// Pojazd stoi na przystanku i można przechodzić przez drzwi.
export const doorsOpen = (v) => left(v) > 2 && v.door >= 0.9;
// Drzwi od strony przystanku: [{ x, z, ang, y, unit }]; (x, z) na poszyciu, ang na zewnątrz, unit = numer członu. Pusta tablica poza postojem.
export function doorsOf(v) { return left(v) > 0 ? doorPoints(kindOf(v), bodiesOf(v), v.side ?? 1, v.y || 0) : []; }
export function doorPoints(id, bodies, side = 1, up = 0) {
  const D = DOORS[id]; if (!D.both) side = 1; return bodies.flatMap((q, unit) => { const c = Math.cos(q.ang), s = Math.sin(q.ang), w = D.hw * side; return D.units[unit].map((u) => ({ x: q.x + c * u - s * w, z: q.z + s * u + c * w, ang: q.ang + (side * Math.PI) / 2, y: up + D.y, unit })); });
}

// Pasażerowie: v.pax = [osoby w członach]. `fill` losuje stan przy wprowadzeniu pojazdu na mapę, r = funkcja losująca 0…1.
export function fill(v, r) { v.pax = PLACES[kindOf(v)].map((n) => Math.round(n * (0.3 + 0.35 * r()))); }
export const freePlaces = (v, unit) => PLACES[kindOf(v)].reduce((n, p, i) => n + (unit === undefined || unit === i ? p - v.pax[i] : 0), 0);
// Jedna osoba wchodzi albo wychodzi drzwiami członu `unit`; gdy tam nie ma miejsca (nikogo), liczy się najbliższy człon. false = nie da się.
const near = (v, unit, ok) => v.pax.map((_, i) => i).filter(ok).sort((a, b) => Math.abs(a - unit) - Math.abs(b - unit))[0];
export function getOn(v, unit = 0) { const P = PLACES[kindOf(v)], i = near(v, unit, (k) => v.pax[k] < P[k]); if (i === undefined) return false; v.pax[i]++; return true; }
export function getOff(v, unit = 0) { const i = near(v, unit, (k) => v.pax[k] > 0); if (i === undefined) return false; v.pax[i]--; return true; }

// Czekanie na pieszych: dopóki v.busy > 0 (ustawia je kod pieszych w każdym kroku), drzwi się nie zamykają, ale najwyżej WAIT sekund ponad zwykły postój.
export const WAIT = 25;
export function hold(v, t, dt) { const n = t - dt; if (v.busy > 0 && t > 2 && n < 2.2 && v.over < WAIT) { v.over += dt; return 2.2; } return n; }
