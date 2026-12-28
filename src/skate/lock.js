// Wyczuwanie ślizgu: z toru lotu wynika, na którą krawędź gracz skacze. Skater.stepAir() dociąga do niej deskę łagodnym łukiem. Bez DOM.
// Pomoc zależy od poziomu (LEVELS w skater.js): reach – ile metrów chybienia gra naprawi, near – jak wysoko nad krawędzią może wypaść przecięcie,
//  lift – ile brakującej wysokości dołoży do wybicia, steep – najostrzejszy najazd, pull – największe przyspieszenie boczne (m/s²).
import { STEP } from './stopnie.js';
export const CONTACT = { side: 0.26, above: 0.02, below: -0.1, first: 0.35, last: 0.2 }; // dotknięcie: najwyżej tyle m w bok i nad krawędzią; zapas przed początkiem i końcem krawędzi

export const HIGH = { lift: 0.3, weak: 1.6 }; // murek do pasa (edges.js: `high`): tyle brakującej wysokości gra dołoży do dobrego ollie; weak: dodatek dla poziomu ze słabszym wybiciem

// Parabola lotu: czas do opadnięcia na wysokość Y albo null, gdy szczyt wypada niżej.
export const fallTime = (y, vy, Y, g) => { const d = vy * vy - 2 * g * (Y - y); return d < 0 ? null : (vy + Math.sqrt(d)) / g; };

// s: { x, y, z, vy, v, dir }, edges: krawędzie w pobliżu, H: poziom, o: { gravity, fresh (tuż po wybiciu, można dołożyć wysokości), wide (klawisz ślizgu), skip(e) }
// Zwraca { lock } albo { near: 'nisko' | 'stromo' }, gdy zabrakło tylko wysokości lub kąta; null = w pobliżu nie ma celu.
export function findLock(s, edges, H, { gravity: g, fresh = false, wide = 0, skip = () => false, open = () => true }) {
  const fx = -Math.sin(s.dir), fz = -Math.cos(s.dir), steep = Math.cos(H.steep), low50 = Math.max(steep, Math.cos(0.8)), stair = Math.max(steep, Math.cos(STEP.angle)); let best = null, bc = Infinity, near = null;
  for (const e of edges) {
    const thin = e.kerb || e.step, dx = e.bx - e.ax, dz = e.bz - e.az, L = Math.hypot(dx, dz); if (L < 0.05 || skip(e)) continue;
    const ux = dx / L, uz = dz / L, lat = (s.x - e.ax) * uz - (s.z - e.az) * ux, vl = (fx * uz - fz * ux) * s.v; if (Math.abs(lat) > 6) continue;
    const along = fx * ux + fz * uz, t0 = (s.x - e.ax) * ux + (s.z - e.az) * uz;
    const k = ((e.y2 ?? e.y) - e.y) / L, ku = k * along * s.v, Y = e.y + k * t0; if (Y - s.y > 2) continue; // pochyła krawędź: liczymy lot względem niej
    let vy = s.vy - ku, low = false, T = fallTime(s.y, vy, Y, g);
    if (T === null || s.y + (vy * vy) / (2 * g) < Y + 0.05) { // za niskie wybicie: poziom decyduje, ile gra dołoży
      const need = Math.sqrt(Math.max(0, 2 * g * (Y + 0.05 - s.y))), miss = Y + 0.05 - s.y - (vy * vy) / (2 * g); low = !(fresh && vy > 0 && miss <= H.lift + (e.high ? HIGH.lift + (1 - H.pop) * HIGH.weak : 0)); vy = need; T = fallTime(s.y, vy, Y, g); if (T === null || s.vy <= 0) continue;
    }
    if (T < 0 || T > 1.3) continue;
    const end = lat + vl * T, at = t0 + along * s.v * T; if (at < -CONTACT.first || at > L + (Math.abs(along) > 0.9 ? -0.1 : 0.1)) continue;
    // Zamiar: jazda w stronę krawędzi. Skok równoległy liczy się tylko tuż przy niej, a skok od niej wcale.
    const toward = Math.abs(lat) < 0.08 ? 0.12 : (-vl * Math.sign(lat)) / Math.max(0.5, s.v), short = end * lat > 0 && toward > 0.08 ? 1.35 : 1, // lot kończy się przed krawędzią: bez pomocy byłoby zderzenie, więc można naprawić więcej
      reach = Math.max(wide, Math.min(1.15, H.reach * short) * (thin ? 0.9 : 1) * Math.min(1, Math.max(0, 0.42 + toward * 4)));
    let miss = Math.abs(end); if (miss > reach) { // tor przecina krawędź trochę za wysoko: jeszcze do ściągnięcia
      const tx = lat * vl < 0 ? -lat / vl : -1, h = s.y + vy * tx - (g * tx * tx) / 2 - Y; if (tx < 0 || tx > T || h > H.near * (thin ? 0.7 : 1) || vy - g * tx > 0.4 || reach <= 0) continue; miss = reach * (0.6 + 0.4 * Math.min(1, h / H.near));
    }
    if (Math.abs(along) < (e.kerb ? low50 : e.step ? stair : steep)) { if (Math.abs(along) > 0.3 && !thin) near ??= 'stromo'; continue; } if (low) { if (!thin) near = 'nisko'; continue; } // na krawężnik pod większym kątem się wskakuje, a schody się przeskakuje
    const cost = miss / Math.max(0.05, reach) + (1 - Math.abs(along)) * 0.4 + T * 0.1; if (cost < bc && open(e, Math.min(1, Math.max(0, at / L)))) { bc = cost; best = { e, L, ux, uz, sgn: Math.sign(along) || 1, miss: Math.min(1, miss / Math.max(0.05, reach)), vy: vy + ku, grade: k, end, short: end * lat > 0 ? Math.abs(end) : 0, land: [s.x + fx * s.v * T, s.z + fz * s.v * T] }; /* land: koniec samego toru lotu, short: ile metrów przed krawędzią */ }
  }
  return best ? { lock: best } : near ? { near } : null;
}

// q.aim: gdzie ma stanąć środek deski w poprzek krawędzi (0 = na niej; w noseslide'zie i tailslide'zie obok, bo na krawędzi leży koniec).
// Jeden krok dociągania: zwraca nową prędkość i kierunek. Tor kończy się na krawędzi i równolegle do niej, więc nie ma szarpnięcia ani przeskoku.
export function bend(s, q, T, pull, dt) {
  const fx = -Math.sin(s.dir), fz = -Math.cos(s.dir), nx = q.uz, nz = -q.ux, lat = (s.x - q.e.ax) * nx + (s.z - q.e.az) * nz - (q.aim ?? 0); let vl = (fx * nx + fz * nz) * s.v, va = (fx * q.ux + fz * q.uz) * s.v; const was = vl * vl;
  if (T > 0.025) { const a = (-6 * lat) / (T * T) - (4 * vl) / T; vl += Math.max(-pull, Math.min(pull, a)) * dt; }
  va = q.sgn * Math.sqrt(va * va + Math.max(0, was - vl * vl) * 0.45); // część rozpędu w bok przechodzi w jazdę wzdłuż krawędzi
  return { v: Math.hypot(vl, va), dir: Math.atan2(-(nx * vl + q.ux * va), -(nz * vl + q.uz * va)), lat };
}
