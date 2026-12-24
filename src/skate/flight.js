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
    if (s.nollie) pitch = -pitch;
  }
  if (s.grabbing) pitch *= 0.2;
  const legs = rise ? lerp(Math.max(0.62, LEGS(f)), LEGS(f), high) + (flip ? 0.13 * Math.sin(clamp(a) * Math.PI) : 0) : s.left ? HOP(clamp(s.airT / (s.airT + (fallTime(s.y, s.vy, Math.min(s.y, s.leap?.y ?? floor), g) ?? 0) + 1e-3))) : s.ramped ? FLOAT(f) : lerp(0.66, 0.56, Math.sin(clamp(f) * Math.PI)); // po ślizgu: odepchnięcie od krawędzi, lekkie podciągnięcie kolan, nogi gotowe na ziemię
  // Lot poniżej miejsca wybicia: kolana zostają podciągnięte, a nogi prostują się dopiero w ostatniej ćwierci sekundy.
  const low = s.leap?.y ?? floor, wait = s.vy < 0 && !s.lock && s.popY - low > 0.4 ? ease(clamp(((fallTime(s.y, s.vy, low, g) ?? 0) - 0.1) / 0.2)) : 0;
  return { f, rise, high, near, a, pitch, legs: lerp(lerp(legs, 0.47, wait), s.lock ? 0.6 : s.popY - low > 1 ? 0.73 : lerp(0.65, 0.72, high), ease(near)), lift: 0.06 * Math.sin(f * Math.PI) * (1 - ease(near)), drop: flip ? 0.11 * Math.sin((a % 1) * Math.PI) : 0 };
}

// Praca stóp w trikach, w układzie jeźdźca (+x palce, −z nos). on: 1 na desce, 0 w powietrzu; x, y, z: miejsce nad blatem, gdy stopa jest w powietrzu.
export function footwork(type, a) {
  const F = FLIPS[type], roll = F.axis === 'roll', heel = roll && F.dir < 0, kick = roll ? Math.sin(clamp(a / 0.45) * Math.PI) : 0, hang = ease(clamp((a - 0.1) / 0.25)) * (1 - ease(clamp((a - 0.6) / 0.4))), scoop = F.spin ? Math.sin(clamp(a / 0.55) * Math.PI) * Math.sign(F.spin) * Math.min(1, Math.abs(F.spin) * 0.6 + 0.2) : 0;
  const back = roll ? [0.03, 0.15, 0.85, 0.97] : [0.02, 0.14, 0.8, 0.96], front = roll ? [0.05, 0.16, 0.89, 1] : [0.06, 0.2, 0.86, 1], on = ([p, q, r, t]) => 1 - ease(clamp((a - p) / (q - p))) * (1 - ease(clamp((a - r) / (t - r))));
  return {
    F: { on: on(front), fx: heel ? 0.07 + 0.2 * kick : roll ? -0.09 - 0.19 * kick : -0.02, fy: 0.15 + 0.06 * hang + 0.05 * kick, fz: -0.24 - 0.13 * kick, pitch: 0.55 * kick * (heel ? -0.6 : 1), roll: heel ? -0.35 * kick : 0.5 * kick }, // kopnięcie krawędzi nosa, potem kolano wciąga stopę nad deskę
    K: { on: on(back), fx: -0.03 - 0.17 * scoop, fy: 0.13 + 0.07 * hang, fz: 0.27 + 0.05 * Math.abs(scoop), pitch: 0.3 * Math.sin(clamp(a / 0.35) * Math.PI), roll: 0 }, // tylna zgarnia ogon i pierwsza wraca
  };
}
