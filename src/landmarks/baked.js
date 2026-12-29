// Śniadaniownia „Baked” z misji „Randka w ciemno”: zajmuje lokal i cztery okna przy Żurawiej 32/34. Tu jest otwór w ścianie (za witryną stoi prawdziwe wnętrze) i kolizje ogródka, front i wnętrze rysuje decor/baked.js. Miejsca: src/misje/randka/miejsce.js.
import { BAKED, DONICE, FRONT, KRZESLA, R_STOLU, STOLIKI, TABLICA, zeBaked } from '../misje/randka/miejsce.js';

const { cos, sin, hypot, PI } = Math;
const obrys = (u, v, a, w, d) => [[-w, -d], [w, -d], [w, d], [-w, d]].map(([p, q]) => zeBaked(u + (p * cos(a) - q * sin(a)) / 2, v + (p * sin(a) + q * cos(a)) / 2));
const kolo = (u, v, r, n = 10) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI; return zeBaked(u + cos(a) * r, v + sin(a) * r); });
// Zwraca false, gdy w danych nie ma tej ściany (testy na wycinku miasta).
export function baked(city) {
  const b = Object.values(city.tiles).flatMap((t) => t.buildings).find((q) => q.id === BAKED.bryla); if (!b) return false;
  const P = []; for (let i = 0; i < b.r[0].length; i += 2) P.push([b.r[0][i] / 100, b.r[0][i + 1] / 100]); const [L, R] = [-1, 1].map((s) => zeBaked(s * (FRONT.u - 0.12), 0));
  for (const [i, p] of P.entries()) { const q = P[(i + 1) % P.length], E = hypot(q[0] - p[0], q[1] - p[1]), ex = (q[0] - p[0]) / E, ez = (q[1] - p[1]) / E, t = [L, R].map(([x, z]) => (x - p[0]) * ex + (z - p[1]) * ez), bok = [L, R].map(([x, z]) => Math.abs((x - p[0]) * ez - (z - p[1]) * ex)); if (Math.max(...bok) > 0.2 || Math.min(...t) < 0 || Math.max(...t) > E) continue; b.gaps = [{ i, a: Math.min(...t), b: Math.max(...t), h: FRONT.h - 0.14, p, ex, ez }]; } // samo rysowanie: bez pola `gate` ściana dla kolizji zostaje cała
  if (!b.gaps) return false; city.solids ??= []; const add = (co, y1, r) => city.solids.push({ id: `baked: ${co}`, y0: 0, y1, rings: [r] });
  for (const [u, v] of STOLIKI) add('stolik', 0.75, kolo(u, v, R_STOLU)); for (const k of KRZESLA) add('krzesło', 0.92, obrys(k.u, k.v, k.a, 0.44, 0.42)); for (const [u, v, a] of DONICE) add('donica', 0.62, obrys(u, v, a, 1.27, 0.46)); add('tablica', 0.95, obrys(...TABLICA, 0.2, 0.6, 0.5)); return true;
}
// Na końcu applyLandmarks(), jak AUTO-GRAT: do tego czasu dawny lokal trzyma wolne dojście do drzwi.
export function zwolnijBaked(city) { for (const t of Object.values(city.tiles)) for (const b of t.buildings) if (b.id === BAKED.bryla && b.sh) { const l = []; for (let i = 0; i < b.sh.length; i += 4) if (hypot(b.sh[i] / 100 - BAKED.lokal[0], b.sh[i + 1] / 100 - BAKED.lokal[1]) > 1) l.push(...b.sh.slice(i, i + 4)); b.witryny = b.sh; b.sh = l; } }
