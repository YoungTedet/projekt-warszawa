// Co ludzie fotografują: przystają na skraju chodnika, robią zdjęcie albo selfie i idą dalej (walkers.js: `zdjecie`, crowd.js: poza i telefon). Nikt nie pozuje na stałe.
import { zamek } from '../obszar.js';
import { TURYSCI } from './zamek-sceny.js';
// x, z; od–do: z jakiej odległości; k: szansa przy jednym postoju.
export const WIDOKI = zamek ? TURYSCI.map(({ co }) => ({ x: co[0], z: co[1], od: 7, do: 70, k: 0.3 })) : [{ x: 4, z: -4, od: 75, do: 300, k: 0.34 }, { x: 204.8, z: -144.1, od: 45, do: 110, k: 0.12 }];
export const widok = (x, z) => { let best = null, b = 9; for (const w of WIDOKI) { const d = Math.hypot(w.x - x, w.z - z); if (d > w.od && d < w.do && d / w.do < b) { b = d / w.do; best = w; } } return best; };
