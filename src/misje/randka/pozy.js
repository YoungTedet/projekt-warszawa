// Ruch przy stoliku i miny do randki. Poza = nastrój całego ciała (NASTROJ, GRACJAN) + krótka czynność nałożona na ręce, głowę i tułów (AKCJE: łyk kawy, kęs, telefon do ucha, śmiech…).
// Klocki `sit`, `gesture`, `palm` są z people/clips.js, mimikę rusza mina.js. Liczby w układzie postaci: x przód, y góra, z prawo; m.
import { sit, gesture, palm, DEFS } from '../../people/clips.js';
const { sin, abs, min, max, PI, hypot } = Math, faza = (t, d) => (t / d) % 1, R = 1, L = -1, clamp = (v) => min(1, max(0, v)), gladko = (k) => k * k * (3 - 2 * k), lerp = (a, b, k) => a + (b - a) * k, v3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const skala = (a, k) => a.map((v) => v * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = (a) => skala(a, 1 / (hypot(...a) || 1)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const obrot = (A, B, k) => { const Y = norm(v3(A[1], B[1], k)), x = v3(A[0], B[0], k), X = norm(x.map((v, i) => v - Y[i] * dot(x, Y))); return [X, Y, cross(X, Y)]; }; // macierz dłoni w pół drogi między dwiema
const PLASKO = (s) => palm(s, [0.88, -0.12, -s * 0.42], [0, -1, 0]);
// Ręka między pozami; ręka bez celu (`to`) przeskakuje, ale takich przy stole nie ma.
const reka = (a, b, k) => (k <= 0 || !b ? a : k >= 1 || !a?.to ? b : { to: v3(a.to, b.to, k), pole: v3(a.pole, b.pole, k), handM: a.handM && b.handM ? obrot(a.handM, b.handM, k) : b.handM ?? a.handM });
const naBlacie = (t, dx = 0, dz = 0) => ({ armL: { to: [0.35 + dx, 0.815 + 0.003 * sin(t * 1.3), -0.13 - dz], pole: [-0.35, -0.8, -0.7], handM: PLASKO(L) }, armR: { to: [0.35 + dx, 0.815 + 0.003 * sin(t * 1.1 + 1), 0.13 + dz], pole: [-0.35, -0.8, 0.7], handM: PLASKO(R) } });
const splecione = () => ({ armL: { to: [0.33, 0.83, -0.07], pole: [-0.35, -0.8, -0.8], handM: palm(L, [0.7, 0.05, 0.75], [-0.25, -0.75, 0.3]) }, armR: { to: [0.34, 0.845, 0.075], pole: [-0.35, -0.8, 0.8], handM: palm(R, [0.7, 0.05, -0.75], [-0.25, -0.75, -0.3]) } });
const podBroda = (t) => ({ armL: naBlacie(t, 0, -0.02).armL, armR: { to: [0.285, 1.0, 0.075], pole: [0.5, -1, 0.5], handM: palm(R, [-0.42, 0.85, -0.3], [-0.65, 0.35, -0.3]) } });
const zlozone = () => ({ armL: { to: [0.27, 1.12, 0.09], pole: [-0.35, -1, -0.75], local: true, handM: palm(L, [-0.45, 0.12, 1], [-1, 0, -0.35]) }, armR: { to: [0.3, 1.15, -0.07], pole: [-0.35, -1, 0.75], local: true, handM: palm(R, [-0.45, 0.35, -1], [-1, 0, 0.35]) } });
const gada = (P, t, p) => { const k = gladko(clamp(p.gest)); return k <= 0 ? P : { ...P, armR: reka(P.armR.local ? naBlacie(t).armR : P.armR, gesture(faza(t, 6.3), 0, 0.86, R), k) }; };
const dodaj = (a = [0, 0, 0], b, k = 1) => a.map((v, i) => v + b[i] * k);

// Nastroje Łucji: twarz [kąciki ust, brwi w górę, środek brwi (− złość), jedna brew], wzrok: 'on' na Gracjana, 'bok' w ulicę, 'dol' na stół.
export const NASTROJ = {
  spokojna: { twarz: [0.6, 0.1, -0.05, 0], wzrok: 'on', cialo: (t) => ({ ...sit(faza(t, 11), { lean: 0.1, spread: 0.06 }), ...naBlacie(t) }) },
  ciekawa: { twarz: [0.95, 0.75, 0.05, 0.2], wzrok: 'on', cialo: (t) => { const P = sit(faza(t, 9), { lean: 0.24, spread: 0.06 }); return { ...P, ...podBroda(t), spine: dodaj(P.spine, [0.06, 0, 0.04]) }; } },
  rozbawiona: { twarz: [1.2, 0.45, 0, 0], wzrok: 'on', usmiech: true, cialo: (t) => { const P = sit(faza(t, 9), { lean: 0.15, spread: 0.07 }); return { ...P, ...splecione(), chest: dodaj(P.chest, [0.05 * sin(t * 1.1), 0.012 * sin(t * 2.3), 0.03]) }; } },
  znudzona: { twarz: [-0.6, -0.8, 0, 0.45], wzrok: 'bok', cialo: (t) => { const P = sit(faza(t, 14), { lean: -0.04, spread: 0.09, feet: 0.5 }), b = naBlacie(t, -0.02), s = max(0, sin(t * 0.8)); return { ...P, armL: { to: [0.27, 0.6, -0.08], pole: [-0.6, -0.6, -0.7], handM: palm(L, [0.8, -0.3, 0.5], [0, -1, 0]) }, armR: { ...b.armR, handM: palm(R, [0.88, -0.12 + 0.12 * s * abs(sin(t * 9)), -0.42], [0, -1, 0]) }, spine: dodaj(P.spine, [-0.1, 0.05, -0.05]), chest: dodaj(P.chest, [-0.08, 0.06, -0.04]) }; } }, // bębni palcami w blat
  zdziwiona: { twarz: [-0.15, 1, 0.2, 0.6], wzrok: 'on', cialo: (t) => { const P = sit(faza(t, 12), { lean: -0.02, spread: 0.07 }); return { ...P, ...naBlacie(t, -0.03, 0.03), chest: dodaj(P.chest, [0, -0.03, 0.03]) }; } },
  speszona: { twarz: [-0.1, 0.35, 1, 0], wzrok: 'dol', cialo: (t) => { const P = sit(faza(t, 10), { lean: 0.17, spread: 0.045 }); return { ...P, ...splecione(), chest: dodaj(P.chest, [0, 0.12, 0]) }; } },
  zla: { twarz: [-1, -0.5, -1.35, 0], wzrok: 'on', cialo: (t) => { const P = sit(faza(t, 12), { lean: -0.03, spread: 0.07 }); return { ...P, ...zlozone(), chest: dodaj(P.chest, [-0.06, 0.02, 0]) }; } },
  karta: { twarz: [-0.1, -0.2, 0, 0.1], wzrok: 'karta', cialo: (t) => { const P = sit(faza(t, 13), { lean: 0.12, spread: 0.07 }); return { ...P, armL: { to: [0.34, 0.95, -0.12], pole: [-0.3, -1, -0.5], handM: palm(L, [0.35, 0.8, 0.45], [-0.3, 0.1, 1]) }, armR: { to: [0.34, 0.95, 0.12], pole: [-0.3, -1, 0.5], handM: palm(R, [0.35, 0.8, -0.45], [-0.3, 0.1, -1]) } }; } }, // trzyma menu
  czeka: { twarz: [-0.1, -0.1, 0, 0], wzrok: 'telefon', cialo: (t) => { const P = sit(faza(t, 12), { lean: 0.14, spread: 0.07 }); return { ...P, armL: naBlacie(t).armL, armR: DLON_TEL(t) }; } }, // przewija telefon nad stołem
};
const DLON_TEL = (t) => ({ to: [0.3, 0.93 + 0.004 * sin(t * 2.2), 0.09], pole: [-0.3, -1, 0.5], handM: palm(R, [0.55, 0.62, -0.45], [-0.72, 0.6, 0.1]) });
// Gracjan: im większy Przypał (p.trema 0–1), tym niżej się kuli, mocniej skacze mu noga i skubie palce.
export const GRACJAN = {
  siedzi: (t, p) => { const k = p.trema ?? 0, P = sit(faza(t, 10), { lean: 0.12 + 0.1 * k, spread: 0.13 }), n = 0.035 * k * abs(sin(t * (9 + 5 * k))), b = splecione(), d = 0.006 * k; for (const [a, s] of [['armL', 1], ['armR', -1]]) b[a].to = dodaj(b[a].to, [d * sin(t * 13), d * sin(t * 17 + s), 0]); return { ...P, ...b, footR: { ...P.footR, p: [P.footR.p[0], P.footR.p[1] + n, P.footR.p[2]], pitch: n * 5 } }; },
  dumny: (t) => { const P = sit(faza(t, 10), { lean: 0.02, spread: 0.15 }); return { ...P, ...naBlacie(t, 0, 0.05), chest: dodaj(P.chest, [0, -0.05, 0]) }; },
  slucha: (t) => { const P = sit(faza(t, 9), { lean: 0.24, spread: 0.12 }); return { ...P, ...podBroda(t) }; },
  podStolem: (t) => { const P = sit(faza(t, 9), { lean: 0.2, spread: 0.13 }); return { ...P, chest: dodaj(P.chest, [0, 0.08, 0]), armR: { to: [0.23, 0.63, 0.05], pole: [-0.5, -0.8, 0.6], handM: palm(R, [0.75, 0.35, -0.45], [-0.5, 0.8, 0.1]) }, armL: { to: [0.24, 0.65 + 0.006 * sin(t * 21), -0.06], pole: [-0.5, -0.8, -0.6], handM: palm(L, [0.65, 0.05, 0.7], [-0.2, -0.8, 0.4]) } }; }, // wpisuje pod blatem
  zalamany: (t) => { const P = sit(faza(t, 12), { lean: 0.42, spread: 0.15 }); return { ...P, armL: { to: [0.34, 0.98, -0.07], pole: [0.1, -1, -0.5], handM: palm(L, [-0.1, 1, 0.1], [-1, 0, 0]) }, armR: { to: [0.34, 0.98, 0.07], pole: [0.1, -1, 0.5], handM: palm(R, [-0.1, 1, -0.1], [-1, 0, 0]) } }; },
};
export const TREMA = (k) => [0.25 - 0.55 * k, 0.15 + 0.5 * k, 0.1 + 0.9 * k, 0];

// ---------- czynności ----------
// Każda: (u 0–1, postać, poza) => { k: siła 0–1, armR, armL, spine, chest, head (dodawane) }. `p.cel` to punkt świata (kubek, talerz), p.wDloniach mówi rzeczom, że idą za dłonią.
const wejscie = (u, a = 0.18, b = 0.82) => gladko(clamp(u / a)) * gladko(clamp((1 - u) / (1 - b)));
const etap = (u, a, b) => gladko(clamp((u - a) / (b - a)));
export const KUBEK = [-0.052, 0.0, 0.055]; // nadgarstek względem środka filiżanki
const USTA = (p, d = [0.012, -0.004]) => { const q = p.lokal(p.usta()); return [q[0] + d[0], q[1] + d[1], q[2]]; }, LYK = { szklanka: [0.066, -0.078], kubek: [0.072, -0.012] }, przyUstach = (p, h = 0) => { const q = p.lokal(p.usta()); return [q[0] + 0.055, q[1] - 0.115 + h, q[2] + 0.07]; };
const chwytKubka = (t) => palm(R, [0.75, 0.1 + 0.35 * t, -0.6], [-0.55, 0, -0.8]);
const doUst = (u, p, cel, ile = 1, o) => { const d = (u * ile) % 1, usta = USTA(p, o), w = etap(d, 0.22, 0.45) * (1 - etap(d, 0.68, 0.92)); p.wUstach = w; return { w, punkt: v3(cel, usta, w).map((v, i) => v + (i === 1 ? 0.05 * sin(w * PI) : 0)) }; };
// Widelec: nadgarstek stoi o WIDELEC(w) od czubka; przy talerzu dłoń jest za nim, przy ustach przed nimi.
export const WIDELEC = (w) => v3([-0.15, 0.095, 0.05], [0.135, 0.0, 0.1], w);
const zWidelcem = (q, dz = 0) => { const o = WIDELEC(q.w); return { to: [q.punkt[0] + o[0], q.punkt[1] + o[1] + dz, q.punkt[2] + o[2]], pole: [-0.3, -0.9, 0.7], handM: obrot(palm(R, [0.86, -0.35, -0.35], [-0.2, -0.9, -0.6]), palm(R, [0.35, 0.35, -0.85], [-0.7, 0, -0.6]), q.w) }; };
export const AKCJE = {
  pij: { d: 4.2, f: (u, p) => { const cel = p.lokal(p.cel), q = doUst(u, p, cel, 1, LYK[p.czym ?? 'kubek']); p.lyk = etap(u, 0.4, 0.48) * (1 - etap(u, 0.62, 0.7)); return { k: wejscie(u, 0.16, 0.86), armR: { to: dodaj(q.punkt, KUBEK), pole: [-0.2, -1, 0.5], handM: chwytKubka(p.lyk) }, head: [0, -0.16 * p.lyk, 0] }; } },
  jedz: { d: 6.4, f: (u, p) => { const cel = p.lokal(p.cel), q = doUst(u, p, cel, 2), d = (u * 2) % 1, dzioba = (1 - q.w) * sin(d * 40) * 0.008; return { k: wejscie(u, 0.1, 0.92), armR: zWidelcem(q, dzioba), spine: [0, 0.07 * (1 - q.w), 0], chest: [0, 0.05, 0] }; } },
  kradnij: { d: 4, f: (u, p) => { const cel = p.lokal(p.cel), q = doUst(u, p, cel), s = 1 - q.w; return { k: wejscie(u, 0.18, 0.88), armR: zWidelcem(q), spine: [0, 0.2 * s, 0], chest: [0, 0.12 * s, 0] }; } },
  siega: { d: 1.6, f: (u, p) => { const c = p.lokal(p.cel); return { k: wejscie(u, 0.4, 0.6), armR: { to: [c[0] - 0.14, c[1] + 0.07, c[2] + 0.03], pole: [-0.4, -0.8, 0.7], handM: palm(R, [0.86, -0.3, -0.3], [0, -1, 0]) }, spine: [0, 0.1, 0] }; } },
  smiech: { d: 2.6, f: (u, p) => { const k = sin(PI * u) ** 0.7, h = sin(p.t * 19) * k; return { k: 1, chest: [0.05, 0.12 * k + 0.028 * h, 0.04 * k], spine: [0.02, 0.08 * k + 0.012 * h, 0], glowa: -0.16 * k + 0.03 * h }; } },
  smiechDlon: { d: 3, f: (u, p) => { const k = sin(PI * u) ** 0.7, h = sin(p.t * 19) * k; return { k: wejscie(u, 0.2, 0.8), armR: { to: przyUstach(p, 0.008 * h), pole: [-0.1, -1, 0.7], handM: palm(R, [-0.05, 0.75, -0.7], [-1, 0.1, 0]) }, chest: [0.06, 0.14 * k + 0.028 * h, 0.05 * k], spine: [0.02, 0.08 * k, 0] }; } }, // śmieje się w dłoń
  zaslon: { d: 3.4, f: (u, p) => ({ k: wejscie(u), armR: { to: przyUstach(p), pole: [-0.1, -1, 0.7], handM: palm(R, [-0.05, 0.75, -0.7], [-1, 0.1, 0]) } }) },
  wlosy: { d: 2.4, f: (u) => { const s = etap(u, 0.35, 0.65); return { k: wejscie(u, 0.32, 0.72), armR: { to: [0.13 - 0.09 * s, 1.1 + 0.02 * sin(s * PI), 0.165], pole: [-0.1, -1, 0.5], handM: palm(R, [-0.55, 0.8, -0.2], [0, -0.2, -1]) }, chest: [0, 0, 0.04] }; } }, // zakłada włosy za ucho
  twarz: { d: 3, f: (u) => ({ k: wejscie(u, 0.2, 0.8), armR: { to: [0.26, 1.03, 0.07], pole: [0.2, -1, 0.5], handM: palm(R, [-0.3, 0.95, -0.25], [-1, -0.1, 0]) }, chest: [0, 0.2, 0], spine: [0, 0.1, 0] }) },
  wzrusz: { d: 1.9, f: (u, p) => { const q = 0.75 + 0.25 * sin(p.t * 5); return { k: wejscie(u, 0.25, 0.7), ...Object.fromEntries([['armL', L], ['armR', R]].map(([k, s]) => [k, { to: [0.28, 0.95 + 0.04 * q, s * (0.27 + 0.05 * q)], pole: [-0.6, -1, s * 0.3], handM: palm(s, [0.7, 0.15, s * 0.6], [0.15, 1, -s * 0.1]) }])), chest: [0, -0.03, 0] }; } },
  machnij: { d: 2, f: (u, p) => ({ k: wejscie(u, 0.25, 0.75), armR: { to: [0.3, 1.02, 0.2 + 0.07 * sin(p.t * 11)], pole: [-0.3, -1, 0.6], handM: palm(R, [0.25, 1, 0.5 * sin(p.t * 11)], [1, -0.1, 0]) } }) },
  wola: { d: 2.6, f: (u, p) => ({ k: wejscie(u, 0.2, 0.8), armR: { to: [0.12, 1.42, 0.24 + 0.02 * sin(p.t * 7)], pole: [0.2, -0.3, 1], handM: palm(R, [0.1, 1, 0], [1, 0, 0]) }, chest: [-0.1, -0.03, 0] }) }, // ręka w górze po kelnera
  ucho: { d: 1.5, f: (u) => ({ k: wejscie(u, 0.3, 0.75), armR: { to: [0.09, 1.09, 0.15], pole: [0.1, -1, 0.5], handM: palm(R, [-0.4, 0.9, -0.1], [0, 0, -1]) } }) }, // poprawia słuchawkę
  nuci: { d: 3.4, f: (u, p) => ({ k: wejscie(u, 0.15, 0.85), armR: { to: [0.32, 0.93 + 0.05 * abs(sin(p.t * 5)), 0.12], pole: [-0.4, -1, 0.6], handM: palm(R, [0.8, 0.3, -0.4], [0, -1, -0.2]) }, chest: [0.1 * sin(p.t * 5), 0.06 * abs(sin(p.t * 5)), 0], glowa: 0.12 * abs(sin(p.t * 5)) }) },
  rapuje: { d: 4, f: (u, p) => { const b = sin(p.t * 9.6); return { k: wejscie(u, 0.12, 0.88), armR: { to: [0.36 + 0.04 * b, 0.98 + 0.07 * b, 0.14], pole: [-0.4, -1, 0.8], handM: palm(R, [0.8, 0.1, -0.7], [-0.2, -0.95, -0.3]) }, armL: { to: [0.3 - 0.04 * b, 0.94 - 0.06 * b, -0.16], pole: [-0.4, -1, -0.8], handM: palm(L, [0.8, 0.1, 0.7], [-0.2, -0.95, 0.3]) }, chest: [0.12 * b, 0.08 * abs(b), 0], glowa: 0.1 * abs(b) }; } },
  podsuwa: { d: 2, f: (u, p) => { const c = p.lokal(p.cel), s = etap(u, 0.35, 0.7) * 0.1; return { k: wejscie(u, 0.25, 0.8), armR: { to: [c[0] - 0.2 + s, c[1] + 0.045, c[2] + 0.05], pole: [-0.4, -0.8, 0.7], handM: palm(R, [0.9, -0.15, -0.2], [0, -1, 0]) }, spine: [0, 0.12, 0] }; } },
  zaslania: { d: 2, f: (u) => ({ k: wejscie(u, 0.2, 0.8), armR: { to: [0.42, 0.9, 0.06], pole: [-0.4, -0.8, 0.8], handM: palm(R, [0.35, 0.2, -0.95], [1, -0.2, 0.2]) }, armL: { to: [0.42, 0.9, -0.1], pole: [-0.4, -0.8, -0.8], handM: palm(L, [0.35, 0.2, 0.95], [1, -0.2, -0.2]) }, spine: [0, 0.1, 0] }) }, // broni talerza
  zdjecie: { d: 4.6, f: (u, p) => ({ k: wejscie(u, 0.18, 0.86), armR: { to: [0.36, 1.03 + 0.006 * sin(p.t * 1.6), 0.075], pole: [-0.1, -1, 0.55], handM: palm(R, [0.25, 0.9, -0.35], [-1, 0.2, -0.1]) }, armL: { to: [0.36, 1.02, -0.075], pole: [-0.1, -1, -0.55], handM: palm(L, [0.3, 0.85, 0.42], [-1, 0.2, 0.15]) }, spine: [0, -0.06, 0], chest: [0, -0.04, 0] }) },
  pozuje: { d: 4.6, f: (u) => ({ k: wejscie(u, 0.2, 0.86), armL: { to: [0.285, 1.0, -0.075], pole: [0.5, -1, -0.5], handM: palm(L, [-0.42, 0.85, 0.3], [-0.65, 0.35, 0.3]) }, chest: [0.12, -0.03, 0.12], spine: [0.08, 0, 0.06], glowa: -0.08 }) },
  podaje: { d: 2.4, f: (u) => ({ k: wejscie(u, 0.3, 0.8), armR: { to: [0.5, 0.95, 0.03], pole: [-0.4, -0.8, 0.7], handM: palm(R, [0.95, 0.1, -0.2], [0, 0.95, 0.3]) }, spine: [0, 0.16, 0], chest: [0, 0.06, 0] }) },
  wita: { d: 2.4, f: (u, p) => ({ k: wejscie(u, 0.25, 0.75), armR: { to: [0.36, 0.98 + 0.015 * sin(p.t * 12), 0.26], pole: [-0.4, -1, 0.7], handM: palm(R, [0.9, 0.25, 0.1], [0, 0.1, -1]) }, spine: [0, 0.07, 0] }) },
  tel: { d: 9, f: (u) => ({ k: wejscie(u, 0.07, 0.93), armR: { to: [0.1, 1.045, 0.165], pole: [-0.2, -1, 0.3], handM: palm(R, [-0.38, 0.92, -0.05], [0.1, 0, -1]) } }) }, // telefon przy uchu
  wdech: { d: 3.4, f: (u) => { const k = sin(PI * u); return { k: 1, chest: [0, -0.09 * k, 0], spine: [0, -0.03 * k, 0], glowa: -0.05 * k }; } },
  odchyla: { d: 2.2, f: (u) => ({ k: 1, spine: [0, -0.13 * wejscie(u, 0.15, 0.7), 0], glowa: 0 }) },
  kiwa: { d: 2, f: (u, p) => ({ k: 1, glowa: 0.13 * sin(PI * u) * (0.5 + 0.5 * sin(p.t * 10)) }) },
};
// Poza podstawowa z nałożoną czynnością; `glowa` trafia do p.skinienie, bo głową rządzi spojrzenie.
export function zAkcja(cialo) {
  const f = (t, p) => { let P = gada(cialo(t, p), t, p); const a = p.akc; p.skinienie = 0; if (!a) return P; const u = (t - a.t0) / a.d; if (u >= 1 || u < 0) { p.akc = null; return P; } a.u = u; const q = AKCJE[a.n].f(u, p), k = q.k; p.skinienie = q.glowa ?? (q.head?.[1] ?? 0) * k; P = { ...P, spine: dodaj(P.spine, q.spine ?? [0, 0, 0], k), chest: dodaj(P.chest, q.chest ?? [0, 0, 0], k) }; for (const [r, s] of [['armR', R], ['armL', L]]) if (q[r]) { const od = P[r].local ? naBlacie(t)[r] : P[r]; void s; P[r] = P[r].local && k < 0.02 ? P[r] : reka(od, q[r], k); } return P; }; return f;
}

// ---------- na stojąco ----------
export const STOI = {
  taca: (t) => ({ ...DEFS.idle.pose(faza(t, 9)), armR: { to: [0.3, 1.12, 0.17], pole: [-0.5, -1, 0.5], handM: palm(R, [0.8, 0.1, -0.35], [0, 1, 0]) }, armL: { to: [0.3, 1.1, -0.17], pole: [-0.5, -1, -0.5], handM: palm(L, [0.8, 0.1, 0.35], [0, 1, 0]) } }),
  notuje: (t) => { const P = DEFS.idle.pose(faza(t, 9)); return { ...P, head: [0, 0.12, 0], armL: { to: [0.27, 1.12, -0.06], pole: [-0.5, -1, -0.7], handM: palm(L, [0.7, 0.1, 0.65], [-0.2, 0.95, 0]) }, armR: { to: [0.27 + 0.012 * sin(t * 9), 1.18 + 0.006 * sin(t * 13), 0.05], pole: [-0.5, -1, 0.8], handM: palm(R, [0.6, -0.45, -0.65], [-0.2, -0.8, -0.3]) } }; },
  stawia: (t, p) => { const k = 0.5 - 0.5 * Math.cos(2 * PI * clamp((t - p.t0) / 1.5)), P = DEFS.idle.pose(0.2); return { ...P, pelvis: [0, 0.16 * k, 0], spine: [0, 0.2 * k, 0], chest: [0, 0.14 * k, 0], armR: { to: [0.36 + 0.14 * k, 1.1 - 0.2 * k, 0.13], pole: [-0.5, -1, 0.5], handM: palm(R, [0.9, -0.1, -0.2], [0, 1, 0]) }, armL: { to: [0.36 + 0.14 * k, 1.1 - 0.2 * k, -0.13], pole: [-0.5, -1, -0.5], handM: palm(L, [0.9, -0.1, 0.2], [0, 1, 0]) } }; },
  przytula: (t) => { const P = DEFS.idle.pose(faza(t, 9)), b = 0.01 * sin(t * 1.6); return { ...P, spine: [b, 0.09, 0], chest: [b, 0.08, 0], armR: { to: [0.36, 1.32, -0.02], pole: [0, -0.6, 1], handM: palm(R, [0.3, 0.05, -1], [-1, 0, -0.2]) }, armL: { to: [0.34, 1.12, 0.04], pole: [0, -0.6, -1], handM: palm(L, [0.3, 0, 1], [-1, 0, 0.2]) } }; },
  otwiera: (t) => ({ ...DEFS.idle.pose(faza(t, 9)), armR: { to: [0.32, 1.2, 0.4], pole: [-0.3, -0.8, 0.8], handM: palm(R, [0.8, 0.2, 0.3], [0.2, 0.2, -1]) }, armL: { to: [0.32, 1.2, -0.4], pole: [-0.3, -0.8, -0.8], handM: palm(L, [0.8, 0.2, -0.3], [0.2, 0.2, 1]) } }),
  podajeDlon: (t) => ({ ...DEFS.idle.pose(faza(t, 9)), armR: { to: [0.4, 1.04 + 0.03 * sin(t * 11), 0.06], pole: [-0.5, -1, 0.4], handM: palm(R, [0.95, 0.1, -0.15], [0, 0.1, -1]) } }),
  zolwik: (t) => { const s = 0.5 + 0.5 * sin(t * 2.6); return { ...DEFS.idle.pose(faza(t, 9)), armR: { to: [0.36, 1.1 + 0.12 * s, 0.1 + 0.1 * s], pole: [-0.5, -1, 0.4], handM: palm(R, [0.9, 0.2, 0], [0, -0.6, -0.7]) }, armL: { to: [0.2 + 0.16 * s, 1.0 + 0.1 * s, -0.24], pole: [-0.5, -1, -0.5], handM: palm(L, [0.9, 0.2, 0], [0, -0.6, 0.7]) } }; },
};

// ---------- Oskar przy swoim stoliku ----------
export const OSKAR = (t, p) => { const P = { ...sit(faza(t, 12), { lean: 0.12, spread: 0.15 }), ...naBlacie(t, 0.0, 0.02) }, a = p.gestO, k = a ? wejscie(clamp((t - p.t0G) / 2.6), 0.18, 0.82) : 0; if (!a || k <= 0) return P; const b = sin(t * 5), q = { samolot: { armR: { to: [0.41, 1.06 + 0.05 * b, 0.2], pole: [-0.4, -1, 0.5], handM: palm(R, [0.8, 0.3, 0.25], [0.2, -1, 0]) }, armL: { to: [0.41, 1.06 - 0.05 * b, -0.2], pole: [-0.4, -1, -0.5], handM: palm(L, [0.8, 0.3, -0.25], [0.2, -1, 0]) } }, kciuk: { armR: { to: [0.44, 1.12, 0.08], pole: [-0.4, -1, 0.5], handM: palm(R, [0.85, 0.1, -0.5], [-0.4, 0, -0.9]) } }, sam: { armR: { to: [0.44, 1.12 + 0.03 * b, 0.1 + 0.03 * b], pole: [-0.4, -1, 0.5], handM: palm(R, [0.95, 0.25, -0.1], [0, -0.3 - 0.4 * b, -1]) }, armL: { to: [0.42, 1.08, -0.17], pole: [-0.4, -1, -0.5], handM: palm(L, [0.8, 0.3, -0.2], [0, 0.8, 0.6]) } } }[a]; return { ...P, armR: reka(P.armR, q.armR, k), armL: reka(P.armL, q.armL, k) }; };
