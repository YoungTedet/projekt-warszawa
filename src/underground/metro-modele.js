// Dokładne modele wyposażenia podziemi, we własnym układzie przedmiotu (Fit z detale.js): u i v w poziomie, y od podłogi.
// Wymiary zewnętrzne są takie jak w wersjach prostych i w planach kolizji; tutaj dochodzą przekroje, śruby, uchwyty i spoiny.
import { K } from './metro-mesh.js';
import { Fit, round } from './detale.js';

const STEEL = 0xa3a6a8, DARK = 0x26282a, RUBBER = 0x18181a, WOOD = 0x7a4a2a, BOLT = 0x8a8e91, SEAM = 0x55595c;
const S = { k: K.steel };
const nudge = (c, d) => { const v = (q) => Math.max(0, Math.min(255, Math.round(((c >> q) & 255) * d))); return (v(16) << 16) | (v(8) << 8) | v(0); };

// ---------- ławka: u wzdłuż ściany, +v do ściany ----------
export function bench(f) {
  for (let i = 0; i < 4; i++) f.box(-0.9, 0.9, -0.27 + i * 0.12, -0.17 + i * 0.12, 0.42, 0.46, nudge(WOOD, 0.94 + ((i * 7) % 4) * 0.04), { r: 0.012 });
  for (let i = 0; i < 3; i++) f.box(-0.9, 0.9, 0.22, 0.26, 0.55 + i * 0.12, 0.64 + i * 0.12, nudge(WOOD, 0.95 + ((i * 5) % 3) * 0.05), { r: 0.012 });
  for (const d of [-0.7, 0.7]) { // noga z giętej rury: przód, belka pod siedziskiem i słupek oparcia z jednego kawałka
    f.tube(Fit.bend([[d, 0.012, -0.235], [d, 0.395, -0.235], [d, 0.395, 0.18]], 0.07), 0.022, STEEL, { n: 10, caps: false });
    f.tube(Fit.bend([[d, 0.012, 0.18], [d, 0.44, 0.18], [d, 0.86, 0.20]], 0.05), 0.02, STEEL, { n: 10 });
    for (const v of [-0.235, 0.18]) { f.box(d - 0.05, d + 0.05, v - 0.05, v + 0.05, 0, 0.012, STEEL, { r: 0.004, ...S, bottom: false }); for (const e of [-0.034, 0.034]) f.bolt([d + e, 0.012, v + e], [0, 1, 0], 0.009); }
    for (let i = 0; i < 4; i++) f.bolt([d, 0.46, -0.22 + i * 0.12], [0, 1, 0], 0.011); for (let i = 0; i < 3; i++) f.bolt([d, 0.595 + i * 0.12, 0.22], [0, 0, -1], 0.011);
    const e = d * 1.2; f.tube(Fit.bend([[e, 0.44, -0.19], [e, 0.66, -0.19], [e, 0.66, 0.21]], 0.06), 0.016, STEEL, { n: 8 }); // podłokietnik
  }
  f.box(-0.68, 0.68, -0.018, 0.018, 0.375, 0.40, STEEL, { r: 0.004, ...S });
}

// ---------- kosze: walec o promieniu r i wysokości h ----------
export function bin(f, r, h, c = 0x5a5d60) {
  f.lathe(0, 0, [[r * 0.86, 0], [r * 0.9, 0.035], [r * 0.9, 0.05], [r * 0.985, 0.055], [r, 0.07], [r, h * 0.77], [r * 1.045, h * 0.775], [r * 1.045, h * 0.80], [r, h * 0.805], [r, h - 0.045], [r * 0.985, h - 0.02], [r * 0.90, h], [r * 0.62, h], [r * 0.58, h - 0.02], [r * 0.58, h - 0.16]], c, { ...S, n: 24 });
  f.lathe(0, 0, [[r * 0.58, h - 0.16], [0, h - 0.17]], RUBBER, { n: 24 }); // głąb otworu
  f.lathe(0, 0, [[r * 0.565, h - 0.14], [r * 0.565, h - 0.004], [r * 0.66, h + 0.004], [r * 0.70, h - 0.012]], 0x202326, { n: 24 }); // wywinięty worek
  f.box(-0.004, 0.004, -r - 0.003, -r + 0.01, 0.08, h * 0.76, SEAM, { r: 0.001 }); f.tube([[0.05, h * 0.6, -r - 0.002], [0.05, h * 0.6, -r - 0.016]], 0.012, BOLT, { n: 10 }); // szczelina drzwiczek i zamek
  for (const y of [0.16, h * 0.66]) f.tube([[-0.02, y - 0.025, -r - 0.004], [-0.02, y + 0.025, -r - 0.004]], 0.007, BOLT, { n: 8 });
}

// ---------- automat biletowy: przód w +v; nadruk leży 1 cm przed obudową, więc ramki muszą wystawać dalej ----------
export function ticketMachine(f) {
  f.prism(round(0.48, 0.33, 0.035), 0.09, 1.80, 0x8c8f92, { ...S, top: false }); f.prism(round(0.455, 0.30, 0.02), 0, 0.09, DARK, { top: false }); f.prism(round(0.48, 0.33, 0.035), 1.80, 1.85, 0xb51d28);
  f.box(-0.47, 0.47, 0.32, 0.35, 1.802, 1.842, 0xb51d28, { r: 0.012 }); f.box(-0.40, 0.40, 0.30, 0.346, 1.794, 1.803, 0xfff4e0, { r: 0.002, k: K.glow, a: 1.2 }); // daszek ze światłem na pulpit
  const ring = (u0, u1, y0, y1, w, d, c, o = {}) => { for (const [a, b, p, q] of [[u0 - w, u1 + w, y1, y1 + w], [u0 - w, u1 + w, y0 - w, y0], [u0 - w, u0, y0, y1], [u1, u1 + w, y0, y1]]) f.box(a, b, 0.325, d, p, q, c, { r: 0.004, bottom: true, ...o }); };
  ring(-0.343, 0.343, 0.957, 1.421, 0.022, 0.352, DARK); // ekran
  ring(-0.25, 0.25, 0.607, 0.686, 0.014, 0.35, 0x74787b, S); f.box(-0.19, -0.06, 0.33, 0.352, 0.632, 0.662, 0x151617, { r: 0.004 }); f.box(-0.02, 0.012, 0.33, 0.35, 0.625, 0.67, BOLT, { r: 0.003, ...S }); f.box(0.07, 0.21, 0.33, 0.35, 0.628, 0.666, 0x2f9b4f, { r: 0.006 }); // karta, monety, banknoty
  ring(-0.25, 0.25, 0.371, 0.529, 0.02, 0.35, 0x74787b, S); f.box(-0.25, 0.25, 0.33, 0.349, 0.371, 0.383, 0x5b5f62, { r: 0.003, ...S }); // kieszeń na bilety
  for (const k of [-1, 1]) { for (let i = 0; i < 7; i++) f.box(k * 0.48 - 0.004, k * 0.48 + 0.004, -0.2, 0.05, 0.24 + i * 0.03, 0.252 + i * 0.03, SEAM, { r: 0.002 }); for (const y of [0.16, 1.70]) for (const v of [-0.24, 0.24]) f.bolt([k * 0.48, y, v], [k, 0, 0], 0.008); }
}

// ---------- bramka: u wzdłuż przejścia (±half), v w poprzek (±d); arms = kołowrót ----------
export function gate(f, half, d, h, { lid = 0x3a3d40, steel = false, arms = false } = {}) {
  f.prism(round(half, d, d * 0.96, 7), 0.05, 0.93, STEEL, { ...S, soft: true, top: false }); f.prism(round(half - 0.02, d - 0.018, d * 0.85, 7), 0, 0.05, DARK, { soft: true, top: false });
  f.prism(round(half + 0.02, d + 0.01, d, 7), 0.93, h - 0.012, lid, { k: steel ? K.steel : 0, soft: true, top: false }); f.prism(round(half + 0.012, d + 0.002, d - 0.006, 7), h - 0.012, h, lid, { k: steel ? K.steel : 0, soft: true });
  f.prism(round(half + 0.003, d + 0.003, d * 0.98, 7), 0.905, 0.93, SEAM, { soft: true, top: false }); // cień pod pokrywą
  for (const k of [-1, 1]) {
    for (const u of [-0.30, 0.30]) f.box(u - 0.0025, u + 0.0025, k * d - 0.002, k * d + 0.002, 0.07, 0.90, SEAM, { r: 0.0008 }); // podział drzwiczek serwisowych
    f.tube([[0.24 * k, 0.80, k * d], [0.24 * k, 0.80, k * (d + 0.006)]], 0.012, BOLT, { n: 10 }); for (const u of [-0.27, 0.27]) for (const y of [0.11, 0.86]) f.bolt([u, y, k * d], [0, 0, k], 0.007);
    const u = k * (half - 0.16); // kasownik na pokrywie: czerwona obudowa z ciemnym czytnikiem i świecącym pierścieniem
    f.box(u - 0.095, u + 0.095, -0.072, 0.072, h - 0.002, h + 0.02, 0xc0202a, { r: 0.012, bottom: false }); f.lathe(u, 0, [[0.052, h + 0.02], [0.052, h + 0.024], [0.044, h + 0.026]], 0xe9e9e4, { n: 20 }); f.lathe(u, 0, [[0.044, h + 0.0255], [0, h + 0.0255]], 0x1b1d20, { n: 20 });
    const e = k * (half + 0.002); f.box(Math.min(e, e + k * 0.012), Math.max(e, e + k * 0.012), -0.062, 0.062, 0.685, 0.815, 0x1b1d20, { r: 0.006 }); // kierunek: strzałka na tabliczce
    const w = k * (half + 0.0155), A = [[w, 0.79, 0], [w, 0.75, 0.042], [w, 0.75, -0.042]], N = Array(3).fill([k, 0, 0]); f.face(A, N, 0x35d06a, null, K.glow, 1.1); f.face([[w, 0.75, -0.016], [w, 0.75, 0.016], [w, 0.71, 0.016], [w, 0.71, -0.016]], Array(4).fill([k, 0, 0]), 0x35d06a, null, K.glow, 1.1);
  }
  if (arms) for (const k of [-1, 1]) { // kołowrót: piasta w skośnej osłonie i trzy ramiona zakończone gałkami
    f.lathe(0.07, k * d, [[0.075, 0.80], [0.075, 0.90], [0.05, 0.93]], 0x6f7376, { ...S, n: 16 }); const c = [0.10, 0.86, k * (d + 0.03)]; f.tube([[0.07, 0.86, k * (d - 0.02)], c], 0.045, DARK, { n: 14 });
    f.tube([c, [0.14, 0.50, k * (d + 0.2)]], 0.017, STEEL, { n: 10 }); f.lathe(0.14, k * (d + 0.2), [[0, 0.478], [0.016, 0.484], [0.021, 0.50], [0.016, 0.516], [0, 0.522]], RUBBER, { n: 10 });
  }
}

// ---------- poręcze ----------
// Biegnie od [u0, y0] do [u1, y1] na wysokościach `high` nad stopniami, mocowana do ściany po stronie k albo na słupkach.
export function handrail(f, v, u0, y0, u1, y1, { high = [0.95, 0.68], r = 0.022, posts = [], foot = true, out = 0.12, out1 = out } = {}) {
  const T = Math.max(...high), at = (u) => y0 + ((y1 - y0) * (u - u0)) / (u1 - u0), ends = Math.min(...high);
  if (high.length > 1) { f.tube(Fit.bend([[u0 + 0.02, at(u0) + ends, v], [u0 - out, at(u0) + ends, v], [u0 - out, at(u0) + T, v], [u0, at(u0) + T, v], [u1, at(u1) + T, v], [u1 + out, at(u1) + T, v], [u1 + out, at(u1) + ends, v], [u1 - 0.02, at(u1) + ends, v]], 0.07), r, STEEL, { n: 10, caps: false }); f.tube([[u0, at(u0) + ends, v], [u1, at(u1) + ends, v]], r, STEEL, { n: 10, caps: false }); }
  else f.tube(Fit.bend([[u0 - out, at(u0) + T - 0.09, v], [u0 - out, at(u0) + T, v], [u0, at(u0) + T, v], [u1, at(u1) + T, v], [u1 + out1, at(u1) + T, v], [u1 + out1, at(u1) + T - 0.09, v]], 0.05), r, STEEL, { n: 10 });
  for (const u of posts) { const y = at(u); f.tube([[u, y, v], [u, y + T - r, v]], 0.018, STEEL, { n: 10, caps: false }); if (foot) { f.lathe(u, v, [[0.055, y], [0.055, y + 0.008], [0.03, y + 0.014], [0.019, y + 0.03]], STEEL, { ...S, n: 14 }); } for (const h of high) f.lathe(u, v, [[0.018, y + h - r - 0.02], [0.026, y + h - r - 0.012], [0.026, y + h - r + 0.006]], STEEL, { ...S, n: 10 }); }
}
// Poręcz po łamanej pts [[u, y, v], …] ze słupkami w posts [u, y podłogi, v] o wysokości h; końce zawinięte w dół.
export function railLine(f, pts, r, posts, h) {
  const a = pts[0], b = pts.at(-1), n = Math.sign(b[0] - a[0]) || 1; f.tube(Fit.bend([[a[0] - n * 0.02, a[1] - 0.12, a[2]], [a[0] - n * 0.02, a[1], a[2]], ...pts.slice(1, -1), b, [b[0] + n * 0.1, b[1], b[2]], [b[0] + n * 0.1, b[1] - 0.12, b[2]]], 0.09), r, STEEL, { n: 12 });
  for (const [u, y, v] of posts) { f.tube([[u, y, v], [u, y + h - r, v]], 0.018, STEEL, { n: 10, caps: false }); f.lathe(u, v, [[0.055, y], [0.055, y + 0.008], [0.03, y + 0.014], [0.019, y + 0.03]], STEEL, { ...S, n: 14 }); f.lathe(u, v, [[0.018, y + h - r - 0.02], [0.028, y + h - r - 0.01], [0.028, y + h - r + 0.006]], STEEL, { ...S, n: 10 }); }
}
// Uchwyt ścienny pod poręczą: talerzyk na ścianie, gięty pręt i dwie śruby; k = strona ściany.
export function wallBracket(f, u, y, v, k, gap = 0.09) {
  f.tube(Fit.bend([[u, y - 0.02, v], [u, y - 0.075, v], [u, y - 0.075, v + k * gap]], 0.035), 0.0075, STEEL, { n: 8, caps: false }); f.tube([[u, y - 0.075, v + k * (gap - 0.008)], [u, y - 0.075, v + k * gap]], 0.032, STEEL, { n: 14 }); for (const e of [-0.018, 0.018]) f.bolt([u + e, y - 0.075, v + k * (gap - 0.008)], [0, 0, -k], 0.005);
}
// Balustrada ze szkłem o długości L: słupki z talerzykami, dolna listwa i uchwyty szyby. Szkło stoi osobno, w siatce `glass`.
export function balustrade(f, L, posts, h, high) {
  f.tube([[0, 1.08, 0], [L, 1.08, 0]], 0.034, STEEL, { n: 14 }); f.tube([[0, 0.08, 0], [L, 0.08, 0]], 0.022, STEEL, { n: 8 }); if (high) f.tube([[0, h, 0], [L, h, 0]], 0.025, STEEL, { n: 10 });
  for (const u of posts) {
    f.tube([[u, 0, 0], [u, high ? h : 1.05, 0]], 0.024, STEEL, { n: 10, caps: false }); f.lathe(u, 0, [[0.062, 0], [0.062, 0.009], [0.036, 0.015], [0.025, 0.034]], STEEL, { ...S, n: 14 }); for (const [a, b] of [[1, 1], [-1, -1]]) f.bolt([u + a * 0.032, 0.012, b * 0.032], [0, 1, 0], 0.007);
    for (const y of high ? [0.35, 1.2, 1.95] : [0.27, 0.83]) { f.box(u - 0.028, u + 0.028, -0.034, 0.034, y - 0.028, y + 0.028, STEEL, { r: 0.008, ...S }); for (const k of [-1, 1]) f.bolt([u, y, k * 0.034], [0, 0, k], 0.007); }
  }
}

// Barierka przy otworze: trzy rury o długości L i słupki na końcach.
export function barrier(f, L) {
  for (const h of [0.35, 0.7, 1]) f.tube([[0, h, 0], [L, h, 0]], h === 1 ? 0.028 : 0.014, STEEL, { n: 12 });
  for (const u of [0, L]) { f.tube([[u, 0, 0], [u, 1, 0]], 0.02, STEEL, { n: 12, caps: false }); f.lathe(u, 0, [[0.055, 0], [0.055, 0.008], [0.022, 0.03]], STEEL, { ...S, n: 14 }); }
}
// Pochwyty po obu stronach skrzydła i zawiasy; skrzydło stoi w płaszczyźnie v = 0, zawiasy 0,86 m w stronę −u.
export function doorPull(f) {
  for (const k of [-1, 1]) { f.tube(Fit.bend([[0, 0.92, k * 0.02], [0, 0.92, k * 0.075], [0, 1.28, k * 0.075], [0, 1.28, k * 0.02]], 0.03), 0.0125, STEEL, { n: 10 }); for (const y of [0.92, 1.28]) f.lathe(0, k * 0.022, [[0, y - 0.024], [0.022, y - 0.02], [0.022, y + 0.02], [0, y + 0.024]], STEEL, { ...S, n: 12 }); }
  for (const y of [0.3, 1.9]) f.tube([[-0.86, y - 0.06, 0.036], [-0.86, y + 0.06, 0.036]], 0.013, STEEL, { n: 10 });
}

// ---------- tablice i lampy ----------
// Tablica wisząca: aluminiowa rama o szerokości w, wysokości h i grubości 2·d; środek na y = 0, `up` = odległość stropu od górnej krawędzi. Szerokość biegnie po u.
export function board(f, w, h, d, up, { c = 0xd9d8d2, frame = 0xb4b7b9, rods = [-w * 0.35, w * 0.35], r = 0.015 } = {}) {
  const e = 0.016; f.box(-w / 2 + 0.004, w / 2 - 0.004, -d, d, -h / 2 + 0.004, h / 2 - 0.004, c, { r: 0.002 });
  for (const s of [-1, 1]) { f.box(-w / 2, w / 2, -d - 0.018, d + 0.018, Math.min(s * h / 2, s * (h / 2 - e)), Math.max(s * h / 2, s * (h / 2 - e)), frame, { r: 0.006, ...S }); f.box(Math.min(s * w / 2, s * (w / 2 - e)), Math.max(s * w / 2, s * (w / 2 - e)), -d - 0.018, d + 0.018, -h / 2, h / 2, frame, { r: 0.006, ...S }); }
  for (const u of rods) if (up > 0.02) { f.tube([[u, h / 2, 0], [u, h / 2 + up, 0]], r, STEEL, { n: 10, caps: false }); f.lathe(u, 0, [[r, h / 2 + up - 0.03], [0.045, h / 2 + up - 0.012], [0.045, h / 2 + up]], STEEL, { ...S, n: 14 }); f.lathe(u, 0, [[0.03, h / 2], [0.03, h / 2 + 0.012], [r, h / 2 + 0.024]], STEEL, { ...S, n: 12 }); }
}
// Oprawa świetlówkowa: blaszana podstawa, mleczny klosz z zaokrąglonym brzegiem, zaślepki i klamry. L po u, W po v; y = 0 to dół oprawy, h = wysokość do stropu.
// Klosz świeci także bokami, tak jak skrzynka w wersji prostej, więc przy zmianie modelu jasność się nie zmienia.
export function fluorescent(f, L, W, h, glow = 1.7, c = 0xfff0d2) {
  const u = L / 2, v = W / 2, body = 0xc9cbc8, cap = nudge(body, 0.88);
  f.box(-u, u, -v, v, h * 0.68, h, body, { r: 0.006 }); f.box(-u + 0.028, u - 0.028, -v + 0.006, v - 0.006, 0, h * 0.68, c, { r: Math.min(0.022, h * 0.34), k: K.glow, a: glow, bottom: true });
  for (const k of [-1, 1]) f.box(Math.min(k * u, k * (u - 0.03)), Math.max(k * u, k * (u - 0.03)), -v, v, -0.002, h * 0.7, cap, { r: Math.min(0.012, h * 0.3) });
  for (const q of [-0.3, 0.3]) for (const k of [-1, 1]) f.box(q * L - 0.012, q * L + 0.012, k > 0 ? v - 0.004 : -v - 0.003, k > 0 ? v + 0.003 : -v + 0.004, h * 0.42, h * 0.84, BOLT, { r: 0.002, ...S }); // klamry klosza
}
// Lampa peronowa na wysięgniku z galerii: rura z kolankiem, obejmy, dwa odbłyśniki z podwiniętym brzegiem. u wzdłuż torów, v w stronę torów od brzegu galerii (0).
export function arcLamp(f, { reach, drop, bar, bottom, top }) {
  const c = 0xb9b7ad, o = { k: 0 };
  for (const y of [0.42, 0.52]) f.tube([[0, y, 0], [0, y, 1.7]], 0.03, c, { ...o, n: 12 }); f.box(-0.09, 0.09, -0.002, 0.016, 0.34, 0.60, c, { r: 0.006 }); for (const [u, y] of [[-0.065, 0.37], [0.065, 0.37], [-0.065, 0.57], [0.065, 0.57]]) f.bolt([u, y, 0.016], [0, 0, 1], 0.011);
  f.tube([[0, 1.02, 0], [0, 0.55, 1.2]], 0.012, c, { ...o, n: 8 }); f.tube([[0.04, 0.70, reach], [0.04, drop, reach]], 0.045, c, { ...o, n: 14 }); f.box(-0.05, 0.13, reach - 0.055, reach + 0.055, 0.39, 0.55, nudge(c, 0.92), { r: 0.01 }); f.tube([[-0.75, bar, reach], [0.75, bar, reach]], 0.035, c, { ...o, n: 12 });
  for (const q of [-1, 1]) {
    const a = q > 0 ? 0.22 : -0.88, b = a + 0.66, m = (a + b) / 2, v0 = reach - 0.3, v1 = reach + 0.3, n = 0.72, y = 0.69;
    for (const [e, s] of [[a, -1], [b, 1]]) f.face([[e, bottom, v0], [e, bottom, v1], [m, top, v1], [m, top, v0]], Array(4).fill([s * n, y, 0]), c, null, 0); for (const [v, s] of [[v0, -1], [v1, 1]]) f.face([[a, bottom, v], [b, bottom, v], [m, top, v]], Array(3).fill([0, 0, s]), c, null, 0);
    f.box(a - 0.006, a + 0.012, v0 - 0.006, v1 + 0.006, bottom - 0.012, bottom + 0.022, c, { r: 0.005 }); f.box(b - 0.012, b + 0.006, v0 - 0.006, v1 + 0.006, bottom - 0.012, bottom + 0.022, c, { r: 0.005 }); for (const v of [v0, v1]) f.box(a, b, v - 0.008, v + 0.008, bottom - 0.012, bottom + 0.022, c, { r: 0.005 });
    f.face([[a, bottom + 0.02, v0], [b, bottom + 0.02, v0], [b, bottom + 0.02, v1], [a, bottom + 0.02, v1]], Array(4).fill([0, -1, 0]), 0xfff1d6, null, K.glow, 3.6); for (const k of [-0.13, 0.13]) f.tube([[a + 0.03, bottom + 0.008, reach + k], [b - 0.03, bottom + 0.008, reach + k]], 0.014, 0xfff6e4, { k: K.glow, a: 5, n: 8, caps: false }); // świetlówki na tle odbłyśnika
    f.box(m - 0.06, m + 0.06, reach - 0.05, reach + 0.05, top - 0.03, bar + 0.045, nudge(c, 0.9), { r: 0.01 });
  }
}

// ---------- drzwi, winda, schody ruchome ----------
// Drzwi dwuskrzydłowe w ościeżnicy: środek u = 0, lico w stronę −v; w = szerokość, h = wysokość.
export function doubleDoor(f, w, c = 0xd9a21a, h = 2.15) {
  const e = nudge(c, 0.72); for (const k of [-1, 1]) { f.box(k > 0 ? w / 2 - 0.045 : -w / 2, k > 0 ? w / 2 : -w / 2 + 0.045, -0.045, 0.03, 0, h, e, { r: 0.005, bottom: false }); }
  f.box(-w / 2, w / 2, -0.045, 0.03, h - 0.045, h, e, { r: 0.005 });
  for (const k of [-1, 1]) {
    const a = k > 0 ? 0.004 : -w / 2 + 0.05, b = k > 0 ? w / 2 - 0.05 : -0.004, m = (a + b) / 2; f.box(a, b, -0.03, 0.02, 0.012, h - 0.05, c, { r: 0.004, k: K.ribs, a: 1 }); f.box(a + 0.03, b - 0.03, -0.034, -0.028, 0.03, 0.20, 0xa9acae, { r: 0.002, ...S }); // blacha cokołowa
    for (const y of [0.28, 1.05, 1.86]) f.tube([[k > 0 ? b + 0.004 : a - 0.004, y - 0.05, -0.04], [k > 0 ? b + 0.004 : a - 0.004, y + 0.05, -0.04]], 0.011, BOLT, { n: 8 });
    f.box(m - 0.16, m + 0.16, -0.062, -0.03, h - 0.16, h - 0.105, 0x8f9295, { r: 0.006, ...S }); f.tube([[m, h - 0.10, -0.05], [m - k * 0.2, h - 0.075, -0.05]], 0.007, 0x8f9295, { n: 6 }); // samozamykacz
  }
  f.box(0.05, 0.10, -0.038, -0.03, 0.90, 1.14, STEEL, { r: 0.003, ...S }); f.tube(Fit.bend([[0.075, 1.04, -0.034], [0.075, 1.04, -0.078], [0.205, 1.04, -0.078]], 0.018, 3), 0.0095, DARK, { k: 0, n: 8 }); f.tube([[0.075, 0.95, -0.036], [0.075, 0.95, -0.044]], 0.012, BOLT, { n: 10 });
}
// Kaseta wezwania windy: środek u = 0, y = 0 na środku, czoło w −v.
export function callPanel(f) {
  f.box(-0.06, 0.06, -0.02, 0.02, -0.11, 0.11, 0xb0b3b5, { r: 0.008, ...S }); for (const [y, on] of [[0.035, 1], [-0.03, 0]]) { f.tube([[0, y, -0.019], [0, y, -0.026]], 0.024, 0x2f3235, { k: 0, n: 16 }); f.tube([[0, y, -0.025], [0, y, -0.029]], 0.017, on ? 0xffb43a : 0xd6d7d5, { k: on ? K.glow : K.steel, n: 16, a: 0.9 }); }
  for (const u of [-0.045, 0.045]) for (const y of [-0.095, 0.095]) f.bolt([u, y, -0.02], [0, 0, -1], 0.004); f.box(-0.035, 0.035, -0.024, -0.019, 0.075, 0.09, 0x151617, { r: 0.001 });
}
// Gumowa poręcz o spłaszczonym przekroju, wzdłuż łamanej [[u, y, v], …] w płaszczyźnie v.
export function belt(f, path) {
  const w = path[0][2];
  const P = path.map(([u, h]) => [u, h]), n = P.length, N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  const prof = [[-0.040, -0.018], [-0.046, 0.004], [-0.034, 0.020], [0, 0.026], [0.034, 0.020], [0.046, 0.004], [0.040, -0.018]]; // przekrój gumy: spłaszczone C
  const pn = prof.map((q, i) => { const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  const pt = (i, j) => [P[i][0] + N[i][0] * prof[j][1], P[i][1] + N[i][1] * prof[j][1], w + prof[j][0]], nn = (i, j) => [N[i][0] * pn[j][1], N[i][1] * pn[j][1], pn[j][0]];
  for (let i = 1; i < n; i++) for (let j = 1; j < prof.length; j++) f.face([pt(i - 1, j - 1), pt(i, j - 1), pt(i, j), pt(i - 1, j)], [nn(i - 1, j - 1), nn(i, j - 1), nn(i, j), nn(i - 1, j)], RUBBER, null, 0);
}
// Poręcz schodów ruchomych z zaokrąglonymi głowicami. u od 0 do L wzdłuż biegu, y0 i y1 = poziom posadzki na końcach, w = szerokość balustrady.
// `e`: jak daleko za biegiem stoi głowica, `over`: o ile za bieg sięga pochyła balustrada, `up`: wysokość poręczy.
export function movingRail(f, L, y0, y1, w, { e = 0.45, over = 0.3, up = 0.94, plinth = 0x55585a } = {}) {
  const y = (u) => y0 + ((y1 - y0) * (u + over)) / (L + 2 * over), end = (u, s, b) => [[u - s * 0.10, b + 0.24, 0], [u + s * 0.11, b + 0.30, 0], [u + s * 0.15, b + 0.60, 0], [u + s * 0.11, b + 0.86, 0], [u - s * 0.06, b + up, 0]];
  const A = end(-e, -1, y0), B = end(L + e, 1, y1).reverse(), path = Fit.bend([...A, [0.05 - over, y(0.05 - over) + up, 0], [L + over - 0.05, y(L + over - 0.05) + up, 0], ...B], 0.16, 4);
  belt(f, path);
  for (const [u, s, b] of [[-e, -1, y0], [L + e, 1, y1]]) { // głowica: zaokrąglona blacha, gumowa tulejka wlotu poręczy, tabliczka i przycisk stop
    const c = [u - s * 0.02, b + 0.55], ring = Array.from({ length: 13 }, (_, i) => { const t = -1.5708 + (i / 12) * 3.14159; return [c[0] + s * Math.cos(t) * 0.12, c[1] + Math.sin(t) * 0.36]; }), back = [[u - s * 0.12, b + 0.91], [u - s * 0.12, b + 0.19]], R = [...ring, ...back], q = w / 2 - 0.02;
    for (const k of [-1, 1]) for (let i = 1; i < R.length - 1; i++) f.face([R[0], R[i], R[i + 1]].map(([a, h]) => [a, h, k * q]), Array(3).fill([0, 0, k]), 0x9a9da0, null, K.steel);
    R.forEach((a, i) => { const d = R[(i + 1) % R.length], l = Math.hypot(d[0] - a[0], d[1] - a[1]) || 1, m = [(a[0] + d[0]) / 2 - c[0], (a[1] + d[1]) / 2 - c[1]]; let g = [(d[1] - a[1]) / l, -(d[0] - a[0]) / l]; if (g[0] * m[0] + g[1] * m[1] < 0) g = g.map((v) => -v); f.face([[a[0], a[1], -q], [d[0], d[1], -q], [d[0], d[1], q], [a[0], a[1], q]], Array(4).fill([g[0], g[1], 0]), 0x9a9da0, null, K.steel); });
    f.box(Math.min(u - s * 0.12, u + s * 0.06), Math.max(u - s * 0.12, u + s * 0.06), -q - 0.004, q + 0.004, b, b + 0.24, plinth, { r: 0.01, ...S, bottom: false }); f.tube([[u + s * 0.02, b + 0.275, 0], [u + s * 0.10, b + 0.29, 0]], 0.062, RUBBER, { k: 0, n: 14 });
    for (const k of [-1, 1]) { f.box(u - s * 0.05 - 0.03, u - s * 0.05 + 0.03, k > 0 ? q : -q - 0.006, k > 0 ? q + 0.006 : -q, b + 0.42, b + 0.52, 0xd9a21a, { r: 0.002 }); f.tube([[u - s * 0.05, b + 0.47, k * (q + 0.004)], [u - s * 0.05, b + 0.47, k * (q + 0.018)]], 0.017, 0xc0202a, { k: 0, n: 14 }); }
  }
}
// Stalowy słupek kwadratowy 2·w z zaokrąglonymi krawędziami, stopką i śrubami.
export function post(f, w, h, c, k = 0) { f.box(-w, w, -w, w, 0, h, c, { r: Math.min(0.012, w * 0.3), k, bottom: false }); f.box(-w - 0.02, w + 0.02, -w - 0.02, w + 0.02, 0, 0.01, c, { r: 0.003, k, bottom: false }); for (const [a, b] of [[1, 1], [-1, -1]]) f.bolt([a * (w + 0.009), 0.01, b * (w + 0.009)], [0, 1, 0], 0.006); }

// ---------- przejścia i dworzec ----------
// Belka z dwiema świetlówkami w oprawkach: L po u, W po v; y = 0 to dół rur, h = wysokość do stropu.
export function twinTube(f, L, W, h, c = 0xfff6e6, glow = 1.5) {
  const u = L / 2; f.box(-u, u, -W * 0.5, W * 0.5, h * 0.55, h, 0xd8d8d4, { r: 0.006 }); f.box(-u + 0.01, u - 0.01, -0.03, 0.03, h * 0.2, h * 0.6, 0xc6c6c1, { r: 0.008 });
  for (const v of [-W * 0.25, W * 0.25]) { f.tube([[-u + 0.03, 0.016, v], [u - 0.03, 0.016, v]], 0.016, c, { k: K.glow, a: glow, n: 8, caps: false }); for (const k of [-1, 1]) f.box(Math.min(k * u, k * (u - 0.035)), Math.max(k * u, k * (u - 0.035)), v - 0.022, v + 0.022, -0.004, h * 0.6, 0xb9b9b4, { r: 0.006 }); }
}
// Okrągła oprawa sufitowa: pierścień i mleczny klosz; `h` = jak głęboko schodzi klosz, r = promień z pierścieniem. y = 0 to sufit.
export function dome(f, r, h, c, glow, ring = 0x8f8874) {
  f.lathe(0, 0, [[r * 0.86, -0.036], [r * 0.93, -0.041], [r * 0.985, -0.034], [r, -0.02], [r, 0]], ring, { n: 28 }); const n = 6, prof = Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * 1.5708; return [r * 0.86 * Math.sin(t), -0.03 - (h - 0.03) * Math.cos(t)]; }); f.lathe(0, 0, prof, c, { k: K.glow, a: glow, n: 28 });
}
// Stalowa obręcz na słupie: walec z zaokrąglonym brzegiem, szew i dwie śruby. y0..y1 od posadzki.
export function hoop(f, r, y0, y1, c = STEEL) { const e = 0.012; f.lathe(0, 0, [[r - 0.05, y0], [r - e, y0], [r, y0 + e], [r, y1 - e], [r - e, y1], [r - 0.05, y1]], c, { ...S, n: 48 }); f.box(r - 0.01, r + 0.006, -0.02, 0.02, y0 + 0.004, y1 - 0.004, SEAM, { r: 0.002 }); for (const v of [-0.034, 0.034]) f.bolt([r, (y0 + y1) / 2, v], [1, 0, 0], 0.008); }
// Portal windy: stalowe węgary i nadproże wokół drzwi o szerokości w i wysokości h, próg i strzałka piętra. Lico w −v, ściana na v = 0.
export function liftFrame(f, w, h) {
  for (const k of [-1, 1]) f.box(k > 0 ? w / 2 : -w / 2 - 0.06, k > 0 ? w / 2 + 0.06 : -w / 2, -0.045, 0.01, 0, h, 0xb4b7b9, { r: 0.008, ...S, bottom: false }); f.box(-w / 2 - 0.06, w / 2 + 0.06, -0.045, 0.01, h, h + 0.12, 0xb4b7b9, { r: 0.008, ...S });
  f.box(-w / 2, w / 2, -0.05, 0, 0, 0.012, 0x8a8d8f, { r: 0.003, ...S, bottom: false }); f.box(-0.11, 0.11, -0.05, -0.04, h + 0.025, h + 0.095, 0x101215, { r: 0.003 }); f.face([[-0.045, h + 0.045, -0.0505], [0.045, h + 0.045, -0.0505], [0, h + 0.08, -0.0505]], Array(3).fill([0, 0, -1]), 0xff8a2a, null, K.glow, 1);
}
// Bankomat: przód w +v; ramki dopasowane do pola `machine` z druk.js (nadruk leży 1 cm przed obudową, od 0,02 do 1,88 m).
export function atm(f) {
  const Q = 0.36, D = 0x26292d; f.prism(round(0.42, Q, 0.03), 0, 1.9, D, { soft: false }); f.box(-0.415, 0.415, Q - 0.03, Q + 0.004, 0.004, 1.896, 0xe5b317, { r: 0.012 });
  const ring = (a, b, p, q, w, d, c, o = {}) => { for (const [u0, u1, y0, y1] of [[a - w, b + w, q, q + w], [a - w, b + w, p - w, p], [a - w, a, p, q], [b, b + w, p, q]]) f.box(u0, u1, Q, Q + d, y0, y1, c, { r: 0.005, ...o }); };
  ring(-0.322, 0.322, 1.053, 1.604, 0.022, 0.035, D); f.box(-0.36, 0.36, Q, Q + 0.075, 1.63, 1.655, D, { r: 0.008 }); // ekran i daszek
  ring(-0.28, -0.042, 0.764, 0.943, 0.014, 0.03, 0x74787b, S); f.box(-0.24, -0.08, Q, Q + 0.03, 0.845, 0.875, 0x3bbf6a, { r: 0.004, k: K.glow, a: 0.6 }); // czytnik kart
  ring(0.042, 0.28, 0.626, 0.943, 0.014, 0.045, 0x74787b, S); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) f.box(0.062 + j * 0.052, 0.103 + j * 0.052, Q, Q + 0.022, 0.65 + i * 0.07, 0.70 + i * 0.07, j === 3 ? [0xc0202a, 0xd9a21a, 0x2f9b4f, 0x9da1a4][3 - i] : 0xb4b7b9, { r: 0.004, ...(j === 3 ? {} : S) }); // klawiatura
  ring(-0.28, 0.28, 0.227, 0.461, 0.018, 0.03, 0x74787b, S); f.box(-0.27, 0.27, Q, Q + 0.026, 0.335, 0.350, DARK, { r: 0.003 });
  for (const k of [-1, 1]) for (let i = 0; i < 6; i++) f.box(k * 0.42 - 0.003, k * 0.42 + 0.003, -0.2, 0.1, 0.25 + i * 0.035, 0.265 + i * 0.035, 0x111214, { r: 0.001 });
}
// Rynna na rower: korytko z podwiniętymi brzegami od punktu [u0, y0] do [u1, y1], szerokość 2·w, środek na v.
export function gutter(f, v, u0, y0, u1, y1, w, c) {
  const L = Math.hypot(u1 - u0, y1 - y0), n = [-(y1 - y0) / L, (u1 - u0) / L, 0], P = (u, y, e) => [u, y, v + e]; f.face([P(u0, y0, -w), P(u0, y0, w), P(u1, y1, w), P(u1, y1, -w)], Array(4).fill(n), c, [[0, 0], [0, 2 * w], [L, 2 * w], [L, 0]], K.steel);
  for (const e of [-w, w]) f.tube([P(u0, y0 + 0.02, e), P(u1, y1 + 0.02, e)], 0.025, c, { n: 10 }); for (let i = 1, q = Math.max(2, Math.round(L / 1.2)); i < q; i++) for (const e of [-w * 0.6, w * 0.6]) f.bolt([u0 + ((u1 - u0) * i) / q, y0 + ((y1 - y0) * i) / q, v + e], n, 0.009);
}
// Balustrada wokół zejścia z ulicy: okrągłe rury nałożone na kanciaste z render.js (te same promienie), stopki, obejmy i kule. u od 0 do L.
export function parapet(f, L, k, top, c) {
  f.tube([[0, top, 0], [L, top, 0]], 0.0305, c, { k: 0, n: 14 }); f.tube([[0, 0.28, 0], [L, 0.28, 0]], 0.0165, c, { k: 0, n: 8, caps: false });
  for (let i = 0; i <= k; i++) { const u = (L * i) / k; if (i % 12 === 0 || i === k) { f.tube([[u, 0.2, 0], [u, top, 0]], 0.0265, c, { k: 0, n: 12, caps: false }); f.lathe(u, 0, [[0.06, 0.2], [0.06, 0.212], [0.038, 0.222], [0.028, 0.25]], c, { n: 14 }); f.lathe(u, 0, [[0.034, top + 0.012], [0.036, top + 0.03], [0.026, top + 0.052], [0, top + 0.06]], c, { n: 14 }); for (const [a, b] of [[1, 1], [-1, -1]]) f.bolt([u + a * 0.034, 0.212, b * 0.034], [0, 1, 0], 0.007, c); } else f.tube([[u, 0.28, 0], [u, top, 0]], 0.0085, c, { k: 0, n: 6, caps: false }); }
}
// Ławka peronowa dworca: dwa siedziska po bokach wspólnego oparcia, z giętych stalowych listew. u wzdłuż, |u| ≤ 1,45, |v| ≤ 0,49.
export function stationBench(f) {
  const c = 0x6a6e70, d = 0x3a3c3e; for (const k of [-1, 1]) {
    for (let i = 0; i < 6; i++) f.box(-1.45, 1.45, k * (0.085 + i * 0.074) - 0.031, k * (0.085 + i * 0.074) + 0.031, 0.425, 0.45, c, { r: 0.008, ...S }); f.tube([[-1.45, 0.43, k * 0.478], [1.45, 0.43, k * 0.478]], 0.012, c, { n: 10 });
    for (let i = 0; i < 4; i++) f.box(-1.45, 1.45, k * 0.03 - 0.008, k * 0.03 + 0.008, 0.52 + i * 0.085, 0.585 + i * 0.085, c, { r: 0.006, ...S });
  }
  for (const u of [-1.1, 1.1]) { f.box(u - 0.04, u + 0.04, -0.45, 0.45, 0.385, 0.425, d, { r: 0.01, ...S }); f.box(u - 0.025, u + 0.025, -0.022, 0.022, 0.42, 0.85, d, { r: 0.008, ...S }); for (const k of [-1, 1]) { f.tube([[u, 0.012, k * 0.36], [u, 0.39, k * 0.30]], 0.03, d, { n: 12, caps: false }); f.lathe(u, k * 0.36, [[0.065, 0], [0.065, 0.01], [0.034, 0.024]], d, { ...S, n: 16 }); f.bolt([u, 0.45, k * 0.27], [0, 1, 0], 0.01); } }
  for (const u of [-1.4, -0.36, 0.36, 1.4]) for (const k of [-1, 1]) f.tube(Fit.bend([[u, 0.45, k * 0.44], [u, 0.66, k * 0.44], [u, 0.66, k * 0.035]], 0.06), 0.014, d, { n: 8 }); // podłokietniki
}
// Kosz peronowy o boku 2·w: obudowa z blachy, wlot z czterech stron pod daszkiem, popielniczka i drzwiczki z zamkiem.
export function squareBin(f, w, h, c = 0x8f9294) {
  f.prism(round(w - 0.02, w - 0.02, 0.03), 0, 0.05, DARK, { top: false }); f.prism(round(w, w, 0.035), 0.05, h - 0.24, c, S); f.prism(round(w - 0.03, w - 0.03, 0.02), h - 0.24, h - 0.05, 0x17191b, { top: false }); f.prism(round(w, w, 0.035), h - 0.05, h - 0.008, c, { ...S, bottom: true }); f.prism(round(w - 0.012, w - 0.012, 0.03), h - 0.008, h, c, S);
  for (const a of [-1, 1]) for (const b of [-1, 1]) f.box(a * (w - 0.03) - 0.02, a * (w - 0.03) + 0.02, b * (w - 0.03) - 0.02, b * (w - 0.03) + 0.02, h - 0.24, h - 0.05, c, { r: 0.006, ...S }); f.lathe(0, 0, [[0.09, h], [0.09, h + 0.006], [0.075, h + 0.006], [0.07, h + 0.001], [0, h + 0.001]], 0x55595c, { ...S, n: 20 });
  for (const k of [-1, 1]) { for (const u of [-w + 0.045, w - 0.045]) f.box(u - 0.002, u + 0.002, k * w - 0.002, k * w + 0.002, 0.08, h - 0.27, SEAM, { r: 0.0008 }); f.tube([[w - 0.08, h * 0.45, k * w], [w - 0.08, h * 0.45, k * (w + 0.007)]], 0.012, BOLT, { n: 10 }); }
}
