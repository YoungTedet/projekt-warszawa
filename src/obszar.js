// Który kawałek mapy gramy: centrum (domyślnie) albo okolice Zamku (?obszar=zamek). W Node zawsze centrum, chyba że test poda `ustaw()`.
import { AREA } from '../config/area.js';
import { ZAMEK } from '../config/zamek.js';
import { PLASKO, Teren } from './geo/teren.js';
export let zamek = typeof location !== 'undefined' && new URLSearchParams(location.search).get('obszar') === 'zamek';
export const OBSZAR = zamek ? ZAMEK : AREA;
// `teren.y(x, z)` = wysokość gruntu; w centrum zawsze 0. Obiekt jest wspólny, więc wolno go importować przed wczytaniem.
export const teren = { ...PLASKO };
export function ustaw(buf) { zamek = true; const T = new Teren(buf); Object.assign(teren, { y: T.y.bind(T), spad: T.spad.bind(T), zakres: T.zakres.bind(T), siatka: T, plasko: false }); return T; }
// Miejscowy teren w centrum (plac z obeliskiem przy Pałacu); włącza go applyLandmarks(), także w testach.
export function wlaczWzgorze(T) { if (zamek) return; Object.assign(teren, { y: T.y, spad: T.spad, zakres: T.zakres.bind(T), siatka: T, plasko: false }); }
export async function wczytajTeren(url) { const r = await fetch(url); if (!r.ok) throw new Error(`Brak terenu okolic Zamku (${r.status})`); return ustaw(await r.arrayBuffer()); }
