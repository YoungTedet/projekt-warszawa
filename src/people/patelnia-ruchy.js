// Ruchy sceny na patelni: mówca z mikrofonem, ludzie z plakatami, ulotki, akordeon. Dokładane na końcu DEFS w clips.js, który podaje swoje narzędzia.
import { SCENKI_RUCHY } from './scenki-ruchy.js';
const { sin: S, PI } = Math, TAU = PI * 2, L = -1, R = 1, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
export const MIECH = (f) => 0.5 + 0.5 * S(TAU * f); // rozciągnięcie miecha 0–1 w fazie ruchu; to samo liczy patelnia-widok.js

export function PATELNIA_RUCHY({ loop, stand, sit, walk, palm, gesture }) {
  // Lewa dłoń trzyma mikrofon przy ustach, prawa przemawia.
  const mike = { to: [0.2, 1.425, -0.07], pole: [-0.2, -1, -0.5], handM: palm(L, [0.72, 0.42, 0.6], [-0.55, 0, 0.8]) };
  const speech = (dur, right, o = {}) => loop(dur, o.n ?? 24, (t) => { const a = TAU * t, P = stand(t, { shift: o.shift ?? 0.6, width: 0.125 }), q = 0.5 + 0.5 * S(a * (o.beat ?? 4)); return { ...P, spine: [0.08 * S(a), (o.lean ?? 0.04) + 0.03 * q, 0.02 * S(a)], chest: [0.1 * S(a), 0.03, 0], head: [0, -0.02 - 0.04 * q, 0.04 * S(a * 2)], armL: mike, armR: right(t, q, a) }; });
  // Kij plakatu w obu dłoniach; `up` podnosi go w rytm okrzyków.
  const stick = (P, up) => ({ ...P, armR: { to: [0.29, 1.32 + up, 0.05], pole: [-0.2, -1, 0.6], handM: palm(R, [0.35, 0.35, -0.85], [0.6, 0, 0.3]) }, armL: { to: [0.28, 1.05 + up, -0.05], pole: [-0.3, -1, -0.6], handM: palm(L, [0.35, 0.2, 0.9], [0.6, 0, -0.3]) } });
  const board = (P, up) => ({ ...P, ...Object.fromEntries([['armL', L], ['armR', R]].map(([k, s]) => [k, { to: [0.15, 1.8 + up, s * 0.31], pole: [0.1, -0.6, s], handM: palm(s, [0.1, 1, 0], [0, 0, -s]) }])) });
  const offer = (dur, reach) => loop(dur, 26, (t) => { const P = stand(t, { shift: 0.5 }), q = reach * clamp(1.6 * S(TAU * 2 * t)); return { ...P, spine: [-0.1 * q, 0.03 + 0.1 * q, 0], armR: { to: [lerp(0.27, 0.47, q), lerp(1.06, 1.2, q), 0.13], pole: [-0.5, -1, 0.4], handM: palm(R, [0.95, 0.1, -0.15], [-0.1, 0.7, -0.7]) }, armL: { to: [0.2, 1.05, -0.1], pole: [-0.5, -1, -0.6], handM: palm(L, [0.65, 0.05, 0.75], [0, 1, 0]) } }; });
  const squeeze = (press) => loop(3.2, 28, (t) => { const P = sit(t, { lean: 0.02, spread: 0.17 }), w = 0.17 + 0.12 * MIECH(t), a = TAU * t, k = 0.022 * press; return { ...P, spine: [0.05 * S(a), 0.06, 0.05 * S(a)], head: [0.25 * S(a), 0.14 + 0.05 * S(a * 2), 0.09 * S(a)],
    armR: { to: [0.29 - k * 0.5, 0.95 - k, w + 0.045], pole: [-0.5, -0.4, 1], handM: palm(R, [0.75, -0.55 - 0.18 * press, -0.25], [0, -0.1, -1]) }, armL: { to: [0.27, 0.92 + k * 0.6, -w - 0.05], pole: [-0.5, -0.4, -1], handM: palm(L, [0.8, -0.45, 0.2], [0, -0.1, 1]) } }; });
  return {
    mowa: speech(6, (t) => gesture(t, 0, 1.05, R), { n: 40 }),
    mowaPiesc: speech(3.2, (t, q) => ({ to: [0.2 + 0.08 * q, 1.6 + 0.1 * q, 0.28], pole: [-0.1, -0.7, 1], handM: palm(R, [0.2 + 0.2 * q, 1, 0], [0.2, 0, -1]) }), { beat: 5, lean: 0.06 }),
    mowaPalec: speech(4, (t, q, a) => ({ to: [0.42 + 0.06 * q, 1.3 + 0.05 * q, 0.15 + 0.06 * S(a)], pole: [-0.2, -1, 0.6], handM: palm(R, [1, 0.12, -0.1], [0, -0.9, -0.4]) }), { lean: 0.09 }),
    mowaRece: speech(5, (t, q) => ({ to: [0.25, 1.06 + 0.08 * q, 0.4], pole: [-0.7, -0.8, 0.3], handM: palm(R, [0.75, 0.15, 0.6], [0, 1, 0]) }), { beat: 2, lean: -0.02, shift: 1 }),
    mowaCisza: speech(9, () => ({ to: [0.0, 1.03, 0.2], pole: [-0.4, -0.1, 1], handM: palm(R, [0.75, -0.35, -0.55], [0, 0.1, -1]) }), { beat: 1, shift: 0.9 }), // czeka, aż tłum skończy
    plakat: loop(9, 20, (t) => stick(stand(t, { shift: 0.6, width: 0.12 }), 0.015 * S(TAU * 2 * t))),
    plakatHej: loop(2.4, 24, (t) => stick(stand(t, { shift: 0.2, width: 0.13 }), 0.05 + 0.09 * S(TAU * 3 * t))),
    transparent: loop(9, 20, (t) => board(stand(t, { shift: 0.5, width: 0.12 }), 0.02 * S(TAU * 2 * t))),
    transparentHej: loop(2.4, 24, (t) => board(stand(t, { shift: 0.2, width: 0.13 }), 0.03 + 0.035 * S(TAU * 3 * t))),
    ulotka: offer(3.2, 1), ulotkaCzeka: offer(8, 0.25),
    // Scenka z hulajnogą: łapie i podtrzymuje kogoś obiema rękami za ramię.
    lapie: loop(2, 12, (t) => { const P = stand(t, { weight: 0.3, shift: 0.1 }), w = 0.008 * S(TAU * 2 * t); return { ...P, hip: [P.hip[0] + 0.05, P.hip[1] - 0.03, P.hip[2]], spine: [0, 0.16, 0], chest: [0, 0.06, 0], armR: { to: [0.47, 1.24 + w, 0.17], pole: [-0.3, -0.9, 0.7], handM: palm(R, [0.95, 0.15, -0.2], [-0.1, 0, -1]) }, armL: { to: [0.45, 1.12 - w, -0.15], pole: [-0.3, -0.9, -0.7], handM: palm(L, [0.95, 0.1, 0.2], [-0.1, 0, 1]) } }; }),
    // Scenka przy schodach: stojąc, ciągnie siedzącego za rękaw obiema rękami (przedramię na wysokości ok. 0,85 m).
    ciagnie: loop(1.5, 8, (t) => { const P = stand(t, { weight: 0.2, shift: 0.1, width: 0.12 }), q = 0.5 + 0.5 * S(TAU * t), x = 0.6 - 0.08 * q, y = 0.83 + 0.05 * q; return { ...P, hip: [P.hip[0] - 0.03 - 0.03 * q, P.hip[1] - 0.05, P.hip[2]], spine: [0, 0.3 - 0.16 * q, 0], head: [0, 0.12, 0], armR: { to: [x, y, 0.05], pole: [-0.5, -0.8, 0.6], handM: palm(R, [0.95, -0.3, -0.1], [0, -0.2, -1]) }, armL: { to: [x - 0.03, y - 0.05, -0.04], pole: [-0.5, -0.8, -0.6], handM: palm(L, [0.95, -0.3, 0.1], [0, -0.2, 1]) } }; }),
    // Scenka z psami: ktoś ma podnieść nogę zaplątaną w smycz (P prawa, L lewa). Dłoń ze smyczą jak w `leashStand`.
    ...Object.fromEntries([['nogaP', R], ['nogaL', L]].map(([k, s]) => [k, loop(3, 12, (t) => { const P = stand(t, { weight: -s * 1.2, shift: 0.15 }), f = s > 0 ? 'footR' : 'footL', y = 0.36 + 0.02 * S(TAU * t); return { ...P, spine: [0, 0.16, 0.05 * s], head: [0.1 * s, 0.4, 0], [f]: { ...P[f], p: [0.2, y, s * 0.13], pitch: 0.45 }, armR: { to: [0.24, 1.0, 0.26], pole: [-0.7, -1, 0.3], handM: palm(R, [0.9, -0.35, 0.1], [0, -0.2, -1]) }, armL: { to: [0.12, 1.05, -0.42], pole: [-0.4, -0.6, -1], handM: palm(L, [0.5, -0.4, -0.7], [0, 1, 0]) } }; })])),
    // Scenka przy paczkomacie: na palcach sięga do najwyższej skrytki; zdejmuje, trzyma i stawia ciężką paczkę (dłonie po bokach pudła).
    siega: loop(2.4, 20, (t) => { const P = stand(t, { shift: 0.1, width: 0.09 }), q = 0.5 + 0.5 * S(TAU * 2 * t), y = 0.05 + 0.035 * q, f = (F) => ({ ...F, p: [F.p[0], F.p[1] + y * 0.8, F.p[2]], pitch: (F.pitch ?? 0) - 0.55 - 0.3 * q }); return { ...P, hip: [P.hip[0] + 0.06, P.hip[1] + y, P.hip[2]], spine: [0, -0.02, 0.05], head: [0, -0.42, 0], footL: f(P.footL), footR: f(P.footR), armR: { to: [0.36, 1.83 + 0.05 * q, 0.09 + 0.05 * S(TAU * t)], pole: [0.2, -0.6, 1], handM: palm(R, [0.35, 1, 0], [0.9, -0.3, 0]) } }; }),
    ...Object.fromEntries([['paczkaGora', [0.47, 1.6, 0], 0.02, -0.12], ['paczkaTrzyma', [0.36, 1.1, 0], -0.05, 0.12], ['paczkaStawia', [0.5, 0.42, 0], 0.62, 0.3]].map(([k, [x, y], lean, head]) => [k, loop(3, 14, (t) => { const P = stand(t, { weight: 0.1, shift: 0.1, width: 0.13 }), w = 0.008 * S(TAU * 2 * t), niski = y < 0.6, arm = (s) => ({ to: [x, y + w, s * 0.2], pole: [-0.3, -0.8, s], handM: palm(s, [0.9, 0.35, 0], [0, 0.1, -s]) }); return { ...P, hip: niski ? [P.hip[0] - 0.12, P.hip[1] - 0.24, P.hip[2]] : P.hip, spine: [0, lean, 0], chest: [0, niski ? 0.35 : 0, 0], head: [0, head, 0], armR: arm(R), armL: arm(L) }; })])),
    akordeon: squeeze(0), akordeonGra: squeeze(1), // faza = rozciągnięcie miecha według nagrania (grajkowie.js), drugi klip = palce wciśnięte
    ...SCENKI_RUCHY({ loop, stand, walk, palm }),
  };
}
