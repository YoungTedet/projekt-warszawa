// Zbocze dla fizyki. Gra liczy wysokość od gruntu pod nogami, więc nachylenie wchodzi tu dwiema drogami (tylko okolice Zamku):
// na ziemi grawitacja przyspiesza deskę w dół stoku i ściąga ją w bok, a w locie grunt ucieka spod nóg albo się podnosi.
import { teren } from '../obszar.js';
const G = 9.4, s = [0, 0], MAX = 0.55, RUSH = 12; // od ok. 29° ściana jest za stroma, żeby po niej jechać: siła już nie rośnie
export function zbocze(S, dt) {
  if (S.state !== 'roll' || S.y > 0.3) return; teren.spad(S.x, S.z, s); const m = Math.hypot(s[0], s[1]); if (m < 0.012) return; const k = Math.min(1, MAX / m), gx = s[0] * k, gz = s[1] * k, cos = 1 / Math.sqrt(1 + gx * gx + gz * gz), [fx, fz] = S.fwd(), up = gx * fx + gz * fz, side = -gx * fz + gz * fx; // znaki jak przy rampie w stepRoll
  if (S.v > 0.25 || up < -0.03) { const a = -G * up * cos; S.v += a * dt * (a > 0 ? Math.max(0, 1 - Math.max(0, S.v - RUSH) / 4) : 1); if (S.v < 0) S.v = 0; }
  if (S.v > 0.5) S.dir += Math.max(-1, Math.min(1, (0.35 * G * side * cos) / Math.max(2, S.v))) * dt; // deska skręca lekko w dół stoku
}
// Po każdym kroku: gdy ciało jest w powietrzu, wysokość nad gruntem zmienia się także o różnicę samego gruntu.
export function opadanie(S, lot) { const y = teren.y(S.x, S.z), p = S.grunt; S.grunt = y; if (lot && p !== undefined && Math.abs(y - p) < 1.5) S.y = Math.max(0, S.y - (y - p)); }
