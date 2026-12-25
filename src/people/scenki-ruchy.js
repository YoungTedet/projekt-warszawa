// Ruchy siedmiu scenek ulicznych: streamer z kijem, strój pieroga, taniec, krojenie arbuza, sznurki balonów, podnoszenie transportera. Dokładane do DEFS w clips.js przez patelnia-ruchy.js.
// Taniec jest własny, a nie z nagrania, bo czwarta osoba ma mylić strony: `taniecLustro` to dokładne odbicie `taniec` w tej samej chwili.
const { sin: S, PI } = Math, TAU = PI * 2, L = -1, R = 1, lerp = (a, b, k) => a + (b - a) * k, ease = (v) => v * v * (3 - 2 * v), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// Osiem miar układu: z = biodra w bok, l i p = stopy w bok, dl i dp = nadgarstki [x, y, z], kl i kp = kierunek palców, obr = skręt klatki. Prawa strona to +z.
const MIARY = [
  { z: 0.17, l: -0.1, p: 0.36, dl: [0.3, 1.42, 0.12], dp: [0.1, 1.66, 0.56], kl: [0.2, 0.3, 1], kp: [0.1, 0.4, 1], obr: -0.35 },
  { z: 0.24, l: 0.14, p: 0.36, dl: [0.32, 1.24, 0.0], dp: [0.32, 1.24, 0.09], kl: [0.7, 0.7, 0.2], kp: [0.7, 0.7, -0.2], obr: 0 },
  { z: -0.02, l: -0.3, p: 0.12, dl: [0.1, 1.66, -0.56], dp: [0.3, 1.42, -0.12], kl: [0.1, 0.4, -1], kp: [0.2, 0.3, -1], obr: 0.35 },
  { z: -0.09, l: -0.3, p: -0.02, dl: [0.32, 1.24, -0.09], dp: [0.32, 1.24, 0.0], kl: [0.7, 0.7, 0.2], kp: [0.7, 0.7, -0.2], obr: 0 },
  { z: 0.03, l: -0.13, p: 0.17, dl: [0.02, 1.02, -0.22], dp: [0.1, 1.87, 0.22], kl: [0.6, -0.5, 0.6], kp: [0.1, 1, 0.1], obr: 0.2 },
  { z: -0.03, l: -0.13, p: 0.17, dl: [0.02, 1.02, -0.22], dp: [0.36, 1.2, 0.26], kl: [0.6, -0.5, 0.6], kp: [1, 0.1, 0], obr: -0.2 },
  { z: 0.06, l: -0.13, p: 0.17, dl: [0.24, 1.12, 0.08], dp: [0.27, 1.24, -0.08], kl: [0.1, 0.1, 1], kp: [0.1, 0.1, -1], obr: 0.12 },
  { z: 0.02, l: -0.13, p: 0.17, dl: [0.05, 1.78, -0.36], dp: [0.05, 1.78, 0.36], kl: [0, 1, -0.3], kp: [0, 1, 0.3], obr: 0 },
];
const TRZY = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

export function SCENKI_RUCHY({ loop, stand, walk, palm }) {
  // `m` = −1 daje lustro: zamienia strony i odwraca wszystko, co idzie w bok.
  const taniec = (m) => loop(4.2, 64, (t) => {
    const u = t * 8, i = Math.floor(u) % 8, A = MIARY[(i + 7) % 8], B = MIARY[i], f = u - Math.floor(u), k = ease(clamp(f / 0.62)), beat = Math.abs(S(PI * f)), z = lerp(A.z, B.z, k), bok = (q) => m * q;
    const stopa = (a, b) => ({ z: lerp(a, b, k), y: 0.085 + (Math.abs(a - b) > 0.02 ? 0.055 * S(PI * k) : 0) }), l = stopa(A.l, B.l), p = stopa(A.p, B.p), roz = Math.max(Math.abs(l.z - (z - 0.088)), Math.abs(p.z - (z + 0.088))), hip = Math.min(0.9, 0.085 + Math.sqrt(0.82 ** 2 - roz * roz)) - 0.022 - 0.03 * beat, obr = lerp(A.obr, B.obr, k);
    const noga = (s, q, dz) => ({ p: [dz, q.y, bok(q.z)], yaw: -m * s * 0.2, pitch: q.y > 0.09 ? 0.12 : 0, pole: [1, 0, m * s * 0.3] }), reka = (s, a, b, ka, kb) => { const w = m * s, d = TRZY(ka, kb, k), n = [-0.25, 0.1, -s]; return { to: TRZY(a, b, k).map((v, j) => (j === 2 ? bok(v) : v)), pole: [-0.25, -0.75, w], handM: palm(w, [d[0], d[1], bok(d[2])], [n[0], n[1], bok(n[2])]) }; };
    const lewa = noga(-1, l, 0.03), prawa = noga(1, p, -0.02), lr = reka(-1, A.dl, B.dl, A.kl, B.kl), pr = reka(1, A.dp, B.dp, A.kp, B.kp);
    return { hip: [0, hip, bok(z)], pelvis: [m * obr * 0.35, 0.03, 0], spine: [m * obr * 0.4, 0.03 + 0.03 * beat, 0], chest: [m * obr * 0.5, 0.02, 0], head: [-m * obr * 0.9, 0.04 + 0.05 * beat, bok(0.05 * S(TAU * t))], footL: m > 0 ? lewa : prawa, footR: m > 0 ? prawa : lewa, armL: m > 0 ? lr : pr, armR: m > 0 ? pr : lr };
  });
  const kij = (w) => ({ to: [0.4, 1.3 + w, 0.17], pole: [-0.35, -1, 0.5], handM: palm(R, [0.72, 0.62, -0.1], [-0.25, 0.3, -1]) }); // wyciągnięta ręka z kijem
  const miska = (s, y = 1.12, x = 0.12) => ({ to: [x, y, s * 0.53], pole: [-0.1, -0.25, s], handM: palm(s, [0.35, -0.35, s], [0.2, -1, 0]) }); // ręce wystają ze stroju pieroga na boki
  const sznurek = { to: [0.2, 1.12, -0.24], pole: [-0.5, -1, -0.5], handM: palm(L, [0.55, 0.75, 0.15], [0, 0.1, 1]) };
  return {
    streamIdzie: walk({ stride: 1.16, swing: 0.2, lean: 0.01, head: [-0.12, -0.05, 0.02], over: (P, u) => ({ armR: kij(0.008 * Math.cos(2 * TAU * u)) }) }),
    streamStoi: loop(8, 40, (t) => ({ ...stand(t, { weight: 0.4, shift: 0.5 }), head: [-0.12 + 0.12 * S(TAU * t), -0.05 + 0.03 * S(TAU * 2 * t), 0.03], armR: kij(0.012 * S(TAU * 2 * t)) })),
    pierog: loop(6, 32, (t) => ({ ...stand(t, { shift: 0.9, width: 0.13 }), spine: [0, 0, 0.05 * S(TAU * t)], armL: miska(L, 1.12 + 0.02 * S(TAU * 2 * t)), armR: miska(R, 1.12 - 0.02 * S(TAU * 2 * t)) })),
    pierogMacha: loop(1.8, 28, (t) => ({ ...stand(t, { shift: 0.3, width: 0.13 }), armL: miska(L), armR: { to: [0.16, 1.62, 0.5 + 0.07 * S(TAU * 2 * t)], pole: [-0.1, -0.7, 1], handM: palm(R, [0.05, 1, 0.35 * S(TAU * 2 * t)], [1, 0, 0]) } })),
    pierogRece: loop(3, 28, (t) => { const q = 0.5 + 0.5 * S(TAU * t); return { ...stand(t, { shift: 0.5, width: 0.13 }), spine: [0, 0.03, 0], armL: miska(L, 1.12 + 0.2 * q, 0.2), armR: miska(R, 1.12 + 0.2 * q, 0.2) }; }), // rozkłada ręce
    taniec: taniec(1), taniecLustro: taniec(-1),
    // Prawa dłoń prowadzi nóż tam i z powrotem, lewa przytrzymuje arbuza; stół jest przed krojącym (scenki-rzeczy.js).
    kroi: loop(2.8, 36, (t) => { const P = stand(t, { shift: 0.15, width: 0.13 }), a = TAU * t, dol = 0.5 - 0.5 * Math.cos(a), tam = 0.035 * S(a * 4) * dol; return { ...P, spine: [0, 0.13, 0], chest: [0, 0.07, 0], head: [0, 0.34, 0], armR: { to: [0.36 + tam, 1.15 - 0.2 * dol, 0.12], pole: [-0.5, -0.8, 0.8], handM: palm(R, [0.95, -0.3, -0.05], [0, -0.15, -1]) }, armL: { to: [0.36, 1.0, -0.21], pole: [-0.5, -0.8, -0.8], handM: palm(L, [0.8, -0.45, 0.4], [0.1, -1, 0.2]) } }; }),
    nozStoi: loop(8, 32, (t) => ({ ...stand(t, { shift: 0.4, width: 0.12 }), head: [0.1 * S(TAU * t), 0.02, 0], armR: { to: [0.33, 1.06, 0.14], pole: [-0.5, -0.8, 0.8], handM: palm(R, [0.95, -0.3, -0.05], [0, -0.15, -1]) } })), // przestaje kroić i patrzy
    balony: loop(9, 36, (t) => ({ ...stand(t, { weight: -0.3, shift: 0.6 }), armL: sznurek })),
    balonySmiech: loop(4, 40, (t) => { const P = stand(t, { shift: 0.4 }), k = 0.5 - 0.5 * Math.cos(TAU * t), h = S(TAU * 14 * t) * k; return { ...P, spine: [0, 0.05 + 0.1 * k + 0.012 * h, 0], chest: [0, 0.04 + 0.06 * k + 0.02 * h, 0], head: [0.1 * S(TAU * t), -0.04 + 0.1 * k, 0.04], armL: sznurek }; }),
    kolano: loop(4, 32, (t) => { const P = stand(t, { weight: -0.7, shift: 0.1 }), q = 0.5 + 0.5 * S(TAU * 3 * t); return { ...P, hip: [P.hip[0] - 0.12, P.hip[1] - 0.09, P.hip[2]], spine: [0, 0.5, 0], chest: [0, 0.4, 0], head: [0, 0.1, 0], armL: sznurek, armR: { to: [0.27, 0.69 + 0.02 * q, 0.15], pole: [-0.5, -0.4, 1], handM: palm(R, [0.6, -0.75, -0.1], [-0.6, -0.6, 0]) } }; }), // maca prawe kolano
    schylaPrawa: loop(3, 16, (t) => { const P = stand(t, { shift: 0.1, width: 0.13 }), w = 0.01 * S(TAU * t); return { ...P, hip: [P.hip[0] - 0.14, P.hip[1] - 0.26, P.hip[2]], spine: [0, 0.62, 0.05], chest: [0, 0.4, 0], head: [0, 0.1, 0], armR: { to: [0.26, 0.5 + w, 0.27], pole: [-0.6, -0.5, 0.8], handM: palm(R, [0.1, -1, 0], [0, 0, -1]) } }; }), // chwyta uchwyt stojący na ziemi
  };
}
