// Ruchy karciarzy: siedzi z wachlarzem kart w lewej dłoni i kładzie kartę na stół. Dokładane na końcu DEFS w clips.js, jak patelnia-ruchy.js.
const { sin: S, PI } = Math, TAU = PI * 2, L = -1, R = 1, lerp = (a, b, t) => a + (b - a) * t, ease = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
export const WACHLARZ = [0.375, 0.905, -0.03]; // środek dołu wachlarza w miarach postaci: przód, góra, bok
export function KARCIARZE_RUCHY({ loop, sit, palm }) {
  const lewa = { to: [0.30, 0.86, -0.085], pole: [-0.35, -1, -0.6], handM: palm(L, [0.62, 0.45, 0.55], [-0.72, 0.62, -0.1]) }, trzyma = (t) => { const a = TAU * t; return { ...sit(t, { lean: 0.13, spread: 0.13 }), chest: [0.03 * S(a), 0.06, 0], head: [0.05 * S(a), 0.3 + 0.04 * S(2 * a), 0], armL: lewa }; };
  return {
    // Faza 0 = trzyma karty; 0–0,28 sięga do wachlarza, do 0,62 niesie kartę na stół, potem wraca na udo. Te same progi ma KLADZIE w karciarze-scena.js.
    sitKarty: { ...loop(1.7, 22, (t) => {
      const P = trzyma(0), w = ease((t - 0.28) / 0.34) * (1 - ease((t - 0.7) / 0.3)), K = [[0, P.armR.to], [0.24, [0.33, 0.9, 0.035]], [0.3, [0.33, 0.91, 0.035]], [0.62, [0.47, 0.855, 0.06]], [0.7, [0.47, 0.865, 0.06]], [1, P.armR.to]]; let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const q = ease((t - K[i][0]) / (K[i + 1][0] - K[i][0])), g = ease(t / 0.22) * (1 - ease((t - 0.74) / 0.26));
      return { ...P, spine: [0, 0.13 + 0.17 * w, 0], chest: [0.04 * w, 0.06 + 0.1 * w, 0], head: [0, 0.3 + 0.05 * w, 0], armR: { to: [0, 1, 2].map((k) => lerp(K[i][1][k], K[i + 1][1][k], q)), pole: [-0.6, -0.7, 0.6], handM: palm(R, [0.95, lerp(-0.25, 0.05, g), -0.1 - 0.25 * g], [0.1, -1, 0]) } };
    }), once: true },
  };
}
