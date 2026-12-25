// Fazy lotu deski i ciała. Czysta matematyka, bez three.js. Krzywe odczytane z nagrań 1000 kl./s: docs/referencje-deska.md.
// Czas liczymy ułamkiem lotu `f`: 0 = uderzenie ogona, 1 = dotknięcie ziemi, więc niskie i wysokie wybicie mają te same fazy.
import { fallTime } from './lock.js';
import { FLIPS } from './tricks.js';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (t) => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t;
const track = (k) => (f) => { if (f <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (f <= k[i][0]) { const [a, p] = k[i - 1], [b, q] = k[i]; return lerp(p, q, ease((f - a) / (b - a))); } return k.at(-1)[1]; };
// Kąt deski względem największego (a), nos w dół w drugiej połowie (b), odległość bioder od stóp przy pełnym wybiciu (legs).
const TILT = track([[0, 1], [0.1, 0.98], [0.17, 0.88], [0.25, 0.62], [0.34, 0.26], [0.43, 0], [1, 0]]), DIP = track([[0.38, 0], [0.54, 1], [0.64, 0.95], [0.88, 0], [1, 0]]);
const LEGS = track([[0, 0.62], [0.08, 0.76], [0.22, 0.6], [0.38, 0.45], [0.58, 0.45], [0.82, 0.66], [1, 0.74]]);
// Zeskok z krawędzi bez wybicia: odepchnięcie, kolana pod siebie, nogi wysunięte do styku, ale nie proste.
const HOP = track([[0, 0.55], [0.2, 0.66], [0.52, 0.5], [0.74, 0.52], [1, 0.66]]);
// Lot z rampy: na krawędzi wyprost, w powietrzu kolana pod sobą, przed powrotem na łuk nogi sięgają do nawierzchni.
const FLOAT = track([[0, 0.68], [0.3, 0.48], [0.68, 0.45], [0.88, 0.58], [1, 0.66]]);
const TAIL = { r: Math.hypot(0.4, 0.065), a: Math.atan2(0.065, 0.4), y: 0.08 }; // spód ogona w układzie deski
export const RISE = 18; // rad/s: tak szybko nos idzie w górę przy wybiciu (ok. 1000 °/s w modelu ollie)

// s: stan fizyki, g: grawitacja, floor: wysokość podłoża pod deską.
export function flightOf(s, g, floor) {
  const rise = s.popped && !s.ramped ? clamp((s.vy * s.vy) / (2 * g) + s.y - s.popY, 0, 1.4) : 0, left = fallTime(s.y, s.vy, Math.min(s.popY, s.y), g) ?? 0, total = s.airT + left, f = total > 0 ? clamp(s.airT / total) : 1;
  const down = s.vy < 0 || s.lock ? Math.min(fallTime(s.y, s.vy, floor, g) ?? 0, s.lock ? fallTime(s.y, s.vy, s.lock.e.y, g) ?? 9 : 9) : 9, near = 1 - clamp(down / 0.13); // near: 1 tuż przed dotknięciem
  const flip = s.flip ? FLIPS[s.flip.type] : null, a = flip ? s.flip.ang / flip.period : 0, high = clamp(rise / 0.75);
  let pitch = 0; if (rise) {
    const top = clamp(0.5 + 0.48 * rise, 0.5, 0.9), touch = TAIL.a + Math.asin(clamp((Math.max(0, s.y - s.popY) + TAIL.y - 0.004) / TAIL.r)); // dopóki ogon jest przy ziemi, kąt wynika z wysokości
    pitch = Math.min(top * TILT(f), RISE * s.airT, touch) - DIP(f) * (s.flip || s.flips.length ? 0.07 : 0.34 * clamp((rise - 0.3) / 0.5)); pitch *= 1 - ease(near);
    if (flip?.axis === 'roll' && flip.dir * flip.spin < 0) pitch += (flip.dir > 0 ? 0.7 : flip.spin < 2 ? 0.3 : 0) * Math.sin(clamp(a) * Math.PI) * high; // hardflip przechodzi między nogami prawie pionowo, inward heelflip łagodniej
    if (s.nollie) pitch = -pitch;
  }
  if (s.grabbing) pitch *= 0.2;
  const legs = rise ? lerp(Math.max(0.62, LEGS(f)), LEGS(f), high) + (flip ? 0.13 * Math.sin(clamp(a) * Math.PI) : 0) : s.left ? HOP(clamp(s.airT / (s.airT + (fallTime(s.y, s.vy, Math.min(s.y, s.leap?.y ?? floor), g) ?? 0) + 1e-3))) : s.ramped ? FLOAT(f) : lerp(0.66, 0.56, Math.sin(clamp(f) * Math.PI)); // po ślizgu: odepchnięcie od krawędzi, lekkie podciągnięcie kolan, nogi gotowe na ziemię
  // Lot poniżej miejsca wybicia: kolana zostają podciągnięte, a nogi prostują się dopiero w ostatniej ćwierci sekundy.
  const low = s.leap?.y ?? floor, wait = s.vy < 0 && !s.lock && s.popY - low > 0.4 ? ease(clamp(((fallTime(s.y, s.vy, low, g) ?? 0) - 0.1) / 0.2)) : 0;
  return { f, rise, high, near, a, pitch, legs: lerp(lerp(legs, 0.47, wait), s.lock ? 0.6 : s.popY - low > 1 ? 0.73 : lerp(0.65, 0.72, high), ease(near)), lift: 0.06 * Math.sin(f * Math.PI) * (1 - ease(near)), drop: flip ? 0.08 * Math.sin((a % 1) * Math.PI) : 0 };
}

// Praca stóp w trikach, w układzie jeźdźca (+x palce, −z nos). on: 1 na desce, 0 w powietrzu; x, y, z: miejsce nad blatem, gdy stopa jest w powietrzu.
export function footwork(type, a) {
  const F = FLIPS[type], rolls = F.axis === 'roll', heel = rolls && F.dir < 0, turn = rolls ? F.spin : F.dir * (F.period > 4 ? 2 : 1), big = Math.abs(turn) > 1.5, hard = rolls && !heel && F.spin < 0; // turn: w którą stronę ucieka ogon i jak mocno
  const kick = rolls ? Math.sin(clamp(a / 0.42) * Math.PI) * (big ? 0.72 : 1) : 0, hang = ease(clamp((a - 0.14) / 0.26)) * (1 - ease(clamp((a - 0.62) / 0.38))), scoop = Math.sin(clamp(a / 0.5) * Math.PI) * Math.sign(turn) * Math.min(1, Math.abs(turn) * 0.45 + 0.25) * (turn ? 1 : 0);
  const back = rolls ? [0.03, 0.26, 0.85, 0.97] : [0.02, 0.14, 0.8, 0.96], cross = rolls && F.dir * F.spin < 0, front = cross ? [0.01, 0.09, 0.89, 1] : rolls ? [0.05, 0.16, 0.89, 1] : [0.06, 0.2, 0.86, 1], on = ([p, q, r, t]) => 1 - ease(clamp((a - p) / (q - p))) * (1 - ease(clamp((a - r) / (t - r))));
  const skip = cross ? (heel ? 0.1 : 0.06) * Math.sin(clamp(a / 0.34) * Math.PI) : 0; // nos idzie w górę prosto pod stopą, więc ta najpierw przed nim ucieka
  const side = hard ? -0.13 : heel ? 0.27 : -0.24, wide = hard ? 0.05 * hang : 0; // kickflip: stopa zjeżdża z krawędzi od pięt, heelflip: pięta wychodzi przed palce, hardflip: kopnięcie prosto do przodu, nogi szeroko
  return {
    F: { on: on(front), fx: (heel ? 0.06 : rolls ? -0.06 : -0.02) + side * kick, fy: 0.16 + (big ? 0.12 : 0.09) * hang - 0.03 * kick + skip, fz: -0.24 - (hard ? 0.23 : 0.15) * kick - wide, pitch: (heel ? -0.45 : 0.7) * kick, roll: (heel ? -0.4 : hard ? 0.2 : 0.55) * kick }, // kopnięcie w bok i w dół poza deskę, potem kolano wciąga stopę wysoko nad blat
    K: { on: on(back), fx: -0.03 - 0.2 * scoop, fy: 0.14 + (big ? 0.12 : 0.09) * hang, fz: 0.27 + 0.06 * Math.abs(scoop) + wide, pitch: 0.35 * Math.sin(clamp(a / 0.35) * Math.PI), roll: -0.3 * scoop }, // tylna zgarnia ogon (za plecy albo przed palce) i pierwsza wraca
  };
}
