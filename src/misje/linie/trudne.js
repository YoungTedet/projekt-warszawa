// Trudne wyzwania ze skate/spots.js: start i przejazd, który na pewno wychodzi. Jeden opis dla startu, toru na ziemi (tor.js) i pilota w scripts/linie-test.mjs. Bez three.js.
import { MUREK } from '../../landmarks/palac-plac.js';
import { Droga } from '../film/pilot.js';
import { os, rurka, spot } from './zadania.js';

const { atan2 } = Math;
const OPISY = () => ({
  szyna: { os: spot('torowisko'), tempo: 6.3, droga: [[-28, 1.5], [-13, 1.5], [-7, 1.2], [11, 1.2]], triki: [{ u: -10.15, co: 'slizg', na: [-4, 0.75], koniec: 'nose', flip: 'kick', zejdz: 10.2, flip2: 'heel' }] },
  'dluga-rurka': { os: rurka(), tempo: 6.3, droga: [[-16, -1.2], [-4, -1], [0, -0.85], [40, -0.7]], triki: [{ u: -0.6, co: 'slizg', na: [4, 0], zejdz: 19 }] },
  'tre-murek': { os: MUREK, tempo: 6, droga: [[-26, 2], [-13, 1.4], [8, 1.4], [24, 2]], triki: [{ u: -13.4, co: 'slizg', na: [-7, 0.55], flip: 'tre', zejdz: 4, flip2: 'laser' }] },
  'tre-manual': { os: MUREK, tempo: 5.8, droga: [[-37, 2.6], [10, 2.6]], triki: [{ u: -23, co: 'tre' }, { co: 'manual', u: -17.5, do: -11 }, { u: -10.5, co: 'hard' }] },
  'dwa-manuale': { os: { w: (u, v) => os(138.9, -54.3, atan2(12.8, 4.7)).w(10 - u, v) }, tempo: 5.9, droga: [[-36, 1.6], [46, 1.6]], triki: [{ u: -26, co: 'kick' }, { co: 'manual', u: -20.5, do: -14 }, { u: -13.5, co: 'heel' }, { co: 'manual', u: -9.8, do: -2.6 }, { u: -2, co: 'tre' }] },
});
// { id: { start: [x, z, kierunek], trasa } }
export function trasyTrudne() {
  return Object.fromEntries(Object.entries(OPISY()).map(([id, L]) => { const w = (p) => L.os.w(...p), droga = L.droga.map(w), u0 = L.droga[0][0], D = new Droga(droga); return [id, { start: [...droga[0], D.kat(0)], trasa: { droga, tempo: L.tempo, triki: L.triki.map(({ u, na, ...t }) => ({ ...t, s: u - u0, ...(t.do !== undefined && { do: t.do - u0 }), ...(na && { na: w(na) }) })) } }]; }));
}
