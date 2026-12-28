// Pozy na ławce i miny do randki: jedna poza ciała, mimika i kierunek wzroku na każdą minę Pauli, do tego pozy Gracjana. Klocki `sit`, `gesture` i `palm` są z people/clips.js; mimikę rusza mina.js.
import { sit, gesture, palm } from '../../people/clips.js';
const { sin, abs } = Math, faza = (t, d) => (t / d) % 1, R = 1, L = -1;
const kolana = (o = 0) => ({ armL: { to: [0.3, 0.665, -0.05 - o], pole: [-0.7, -0.5, -0.7], handM: palm(L, [0.8, -0.35, 0.5], [0, -1, 0]) }, armR: { to: [0.32, 0.69, 0.05 + o], pole: [-0.7, -0.5, 0.7], handM: palm(R, [0.8, -0.35, -0.5], [0, -1, 0]) } }); // dłonie razem na udach
const zlozone = () => ({ armL: { to: [0.27, 1.12, 0.09], pole: [-0.35, -1, -0.75], local: true, handM: palm(L, [-0.45, 0.12, 1], [-1, 0, -0.35]) }, armR: { to: [0.3, 1.15, -0.07], pole: [-0.35, -1, 0.75], local: true, handM: palm(R, [-0.45, 0.35, -1], [-1, 0, 0.35]) } }); // ramiona skrzyżowane, trochę dalej od ciała niż w klipie `crossed`, bo sweter jest gruby
const mowi = (P, t, p) => (p.gest > 0.5 ? { ...P, armR: gesture(faza(t, 7), 0, 0.72, R) } : P);

// Miny Pauli: cialo(t, postać), twarz [kąciki ust, brwi w górę, środek brwi (− złość), jedna brew], wzrok: 'on' (patrzy na niego), 'bok' (w dal), 'dol' (w ziemię).
export const MINA = {
  spokojna: { twarz: [0.15, 0, 0, 0], wzrok: 'on', cialo: (t, p) => mowi({ ...sit(faza(t, 11), { lean: 0.03, spread: 0.07 }), ...kolana() }, t, p) },
  ciekawa: { twarz: [0.45, 0.85, 0.15, 0], wzrok: 'on', cialo: (t, p) => { const P = sit(faza(t, 9), { lean: 0.16, spread: 0.07 }); return mowi({ ...P, ...kolana(), spine: [0.1, P.spine[1], 0.05], head: [0, 0, 0.1] }, t, p); } },
  rozbawiona: { twarz: [1, 0.4, 0.1, 0], wzrok: 'on', usmiech: true, cialo: (t, p) => { const P = sit(faza(t, 9), { lean: 0.02, spread: 0.08 }), h = abs(sin(t * 7)) * (0.5 + 0.5 * sin(t * 1.3)); return mowi({ ...P, ...kolana(0.02), chest: [0.04, 0.02 + 0.035 * h, 0.03], spine: [0.04, 0.05 + 0.02 * h, 0.03] }, t, p); } },
  znudzona: { twarz: [-0.45, -0.7, 0, 0.35], wzrok: 'bok', cialo: (t, p) => { const P = sit(faza(t, 14), { lean: -0.05, spread: 0.1, feet: 0.52 }), s = 0.03 * abs(sin(t * 6)) * (sin(t * 0.9) > 0 ? 1 : 0); return mowi({ ...P, pelvis: [0, -0.2, 0], spine: [-0.12, 0.05, -0.06], chest: [-0.1, 0.1, -0.05], footR: { ...P.footR, pitch: -s * 6 } }, t, p); } },
  speszona: { twarz: [-0.1, 0.35, 1, 0], wzrok: 'dol', cialo: (t, p) => { const P = sit(faza(t, 10), { lean: 0.2, spread: 0.045, feet: 0.34 }), d = 0.008 * sin(t * 5); return mowi({ ...P, ...kolana(d), chest: [0, 0.16, 0] }, t, p); } },
  zla: { twarz: [-0.8, -0.35, -1, 0], wzrok: 'on', cialo: (t, p) => { const P = sit(faza(t, 12), { lean: -0.02, spread: 0.08 }); return mowi({ ...P, ...zlozone(), chest: [-0.08, 0.02, 0] }, t, p); } },
};
// Gracjan: im większa trema, tym bardziej skacze mu noga i tym niżej się kuli (p.trema 0–1 wpisuje randka.js).
export const GRACJAN = {
  siedzi: (t, p) => { const k = p.trema ?? 0, P = sit(faza(t, 10), { lean: 0.07 + 0.13 * k, spread: 0.13 }), n = 0.035 * k * abs(sin(t * (9 + 5 * k))); return mowi({ ...P, ...kolana(0.03 + 0.004 * k * sin(t * 17)), footR: { ...P.footR, p: [P.footR.p[0], P.footR.p[1] + n, P.footR.p[2]], pitch: n * 5 } }, t, p); },
  telefon: (t) => { const P = sit(faza(t, 9), { lean: 0.2, spread: 0.13 }); return { ...P, chest: [0, 0.14, 0], armR: { to: [0.31, 0.84, 0.05], pole: [-0.3, -1, 0.5], handM: palm(R, [0.55, 0.62, -0.45], [-0.72, 0.6, 0.1]) }, armL: { to: [0.33, 0.86 + 0.006 * sin(t * 21), -0.09], pole: [-0.3, -1, -0.5], handM: palm(L, [0.5, 0.45, 0.75], [-0.4, -0.5, 0.6]) } }; },
  zalamany: (t) => { const P = sit(faza(t, 12), { lean: 0.42, spread: 0.15 }); return { ...P, armL: { to: [0.4, 0.98, -0.07], pole: [0.1, -1, -0.5], handM: palm(L, [-0.1, 1, 0.1], [-1, 0, 0]) }, armR: { to: [0.4, 0.98, 0.07], pole: [0.1, -1, 0.5], handM: palm(R, [-0.1, 1, -0.1], [-1, 0, 0]) } }; },
};
export const TREMA = (k) => [0.15 - 0.45 * k, 0.15 + 0.5 * k, 0.15 + 0.85 * k, 0];
export const OSKAR = (t) => ({ ...sit(faza(t, 12), { lean: 0.12, spread: 0.16 }), ...kolana(0.05) });
export const TELEFON = [0.385, 0.915, 0.0]; // m: środek telefonu w układzie Gracjana w pozie `telefon`
