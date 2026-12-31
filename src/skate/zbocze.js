// Zbocze dla fizyki. Gra liczy wysokość od gruntu pod nogami, więc nachylenie wchodzi tu dwiema drogami (tylko okolice Zamku):
// na ziemi grawitacja przyspiesza deskę w dół stoku i ściąga ją w bok, a w locie grunt ucieka spod nóg albo się podnosi.
import { teren } from '../obszar.js';
import { findLock } from './lock.js';
const G = 9.4, s = [0, 0], MAX = 0.55, RUSH = 12; // od ok. 29° ściana jest za stroma, żeby po niej jechać: siła już nie rośnie
const SLIZG = 0.45, PED = 6.5; // ślizg po poręczy w dół schodów: jaka część siły zostaje po tarciu i do jakiej prędkości rozpędza
export function zbocze(S, dt) {
  if (S.state === 'grind' && S.grind) { teren.spad(S.x, S.z, s); const g = S.grind, up = Math.max(-MAX, Math.min(MAX, (s[0] * g.ux + s[1] * g.uz) * g.sgn)); if (up < 0 && S.v < PED) S.v = Math.min(PED, S.v - (G * SLIZG * up * dt) / Math.hypot(1, up)); return; }
  if (S.state === 'air') return szyna(S);
  if (S.state !== 'roll' || S.y > 0.3) return; teren.spad(S.x, S.z, s); const m = Math.hypot(s[0], s[1]); if (m < 0.012) return; const k = Math.min(1, MAX / m), gx = s[0] * k, gz = s[1] * k, cos = 1 / Math.sqrt(1 + gx * gx + gz * gz), [fx, fz] = S.fwd(), up = gx * fx + gz * fz, side = -gx * fz + gz * fx; // znaki jak przy rampie w stepRoll
  if (S.v > 0.25 || up < -0.03) { const a = -G * up * cos; S.v += a * dt * (a > 0 ? Math.max(0, 1 - Math.max(0, S.v - RUSH) / 4) : 1); if (S.v < 0) S.v = 0; }
  if (S.v > 0.5) S.dir += Math.max(-1, Math.min(1, (0.35 * G * side * cos) / Math.max(2, S.v))) * dt; // deska skręca lekko w dół stoku
}
// Lot nad zboczem trwa dłużej, niż wynika z toru policzonego przy wybiciu, więc deska mijała koniec wybranej krawędzi i nie łapała następnej, a niski murek przy schodach zabierał ją poręczy.
// Gdy deska opada, poręcz schodów wybieramy co klatkę od nowa, z bieżącego toru.
const OBOK = 0.5; // m; zbocze ściąga deskę w bok już na rozbiegu, więc skok wzdłuż poręczy może wypaść tyle obok niej
function* porecze(S) { for (const e of S.around()) if (e.high && e.stair) yield e; }
function szyna(S) {
  if (S.vy > 0 || S.y > 2.2 || !(S.popped || S.grindT > 0) || S.backAir || S.regrind > 0) return;
  const q = findLock(S, porecze(S), S.help, { gravity: G, wide: OBOK, skip: (e) => S.just(e) }); if (q?.lock) S.lock = q.lock;
}
// Po każdym kroku: gdy ciało jest w powietrzu, wysokość nad gruntem zmienia się także o różnicę samego gruntu.
// W centrum pochylenia poniżej 2% (dolna część placu Centralnego) w locie nie liczymy: oko ich nie widzi, a skoki i ślizgi wychodzą tak samo jak na równym.
export function opadanie(S, lot) { const y = teren.y(S.x, S.z), p = S.grunt, d = Math.hypot(S.x - S.gruntX, S.z - S.gruntZ); S.grunt = y; S.gruntX = S.x; S.gruntZ = S.z; if (teren.siatka?.miejscowy && Math.abs(y - p) < 0.02 * d + 1e-6) return; if (lot && p !== undefined && y !== p && S.y >= 0 && Math.abs(y - p) < 1.5) S.y = Math.max(0, S.y - (y - p)); } // poniżej ulicy (schody do przejść) grunt nic nie zmienia
