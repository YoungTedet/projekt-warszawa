// Miejsca misji: brokuły na betonie Zagrody, trójka skejtów po drugiej stronie, przy mecie. Bez three.js.
import { toWorld } from '../../skate/zagroda.js';
const { atan2, PI } = Math, kat = (a, b) => atan2(b[1] - a[1], b[0] - a[0]);
export const START = [84, -226]; // tu zaczyna gracz z ?misja=wyscig i z map
export const SKEJCI = { D: [81.6, -240.6], N: [80.2, -239.3], J: [83.5, -241.6] }; // Domino, Dany, Majka
export const ROZMOWA_S = [82.3, -238.6]; // gdzie staje Oskar
export const DESKA_S = [83.4, -238.2];
export const BETON = { V: toWorld(-14, -3.2), B: toWorld(-15.6, -4.6), E: toWorld(-12.9, -5.0) }; // Oliwier, Bruno, Fabian
export const ROZMOWA_B = toWorld(-14.1, -1.6), DESKA_B = toWorld(-12.6, -1.2);
export const KOLKO = { s: toWorld(-23.5, -4.9), a: 4.2, b: 1.6, kat: (-18.6 * PI) / 180 }; // Fabian kręci się tu w kółko
export const ANG_S = Object.fromEntries(Object.entries(SKEJCI).map(([k, p]) => [k, kat(p, START)])), ANG_B = Object.fromEntries(Object.entries(BETON).map(([k, p]) => [k, kat(p, ROZMOWA_B)]));
export const ODEJSCIE = [toWorld(-11.6, -0.2), toWorld(-6.4, -0.4), toWorld(-3.8, -1.9), toWorld(4, -1.9)]; // którędy brokuły wyprowadzają hulajnogi: obok rampy i między nieckami
export const startWyscigu = () => [START[0], START[1], ((atan2(SKEJCI.D[0] - START[0], START[1] - SKEJCI.D[1]) * 180) / PI + 360) % 360, -2];
