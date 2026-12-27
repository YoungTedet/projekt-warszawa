// Budowa teatru od środka: rysunek przeszkód do jazdy i trzech wejść w parkanie. Miejsca, wymiary i kolizje: ../budowa-tr.js (nazwa funkcji = `co` części).
// Każda funkcja rysuje w osiach części: x wzdłuż, y w górę, z w poprzek. PROSTE to uboga wersja na dalszy plan. Nadruki: druk-miasta.js.
import { mat } from '../../world/przedmioty.js';
import { WEJSCIA, P, otwor, naBudowe, zBudowy, budowaCzesci } from '../budowa-tr.js';
import { Zestaw, klocek, deska, krazek, walec, rura, M, X, Y, Z, minus } from './druk-miasta.js';
import { wycinek, los, tablica, plansza, TLO, ZOLTY } from './budowa.js';

const { PI } = Math, W_GORE = [0, 0, -1];
const BETON = mat('beton', '#a39d92'), PLYTA = [mat('beton', '#989389'), mat('beton', '#8d887d'), mat('beton', '#a19b8f')], SKLEJKA = [mat('sklejka', '#b98d54'), mat('sklejka', '#a97c45')], FILM = [mat('sklejka', '#7d4f28'), mat('sklejka', '#8a5a2e')], DREWNO = mat('drewno', '#a98048'), PODKLAD = mat('drewno', '#5b4630'), RDZA = mat('rdza', '#6b3d27'), PRET = mat('rdza', '#5a4338'), MINIA = mat('lakier', '#7d2c22'), CZERWONY = mat('lakier', '#a8241b'), POMARANCZ = mat('plastik', '#d9760f'), BIALY = mat('plastik', '#e8e6de'), CIEMNE = mat('plastik', '#0d0c0b'), WALCOWANA = mat('stal', '#8b8f91'), SZARA = mat('lakier', '#8d9094');

// ---------- wspólne klocki ----------
const naBoku = (d, s, x, y, z, w, h, pole) => d.add([x, y, z * s], s > 0 ? X : minus(X), Y, w, h, pole);
const naWierzchu = (d, x, y, z, w, h, pole, obrot = false) => (obrot ? d.add([x, y, z], Z, X, w, h, pole) : d.add([x, y, z], X, W_GORE, w, h, pole));
// Pochyła płyta: wierzch dokładnie po linii (x0, h0) → (x1, h1), bo po nim jedzie deska.
const pochyla = (G, x0, h0, x1, h1, z, w, t, c) => G.push(wycinek([[x0, Math.max(0.0015, h0)], [x1, Math.max(0.0015, h1)], [x1, Math.max(0.0005, h1 - t)], [x0, Math.max(0.0005, h0 - t)]], w, z, c, 0));
const naStoku = (d, x0, h0, x1, h1, z, w, pole, k = 0.5, dl = null) => { const L = Math.hypot(x1 - x0, h1 - h0), c = (x1 - x0) / L, s = (h1 - h0) / L; d.add([x0 + (x1 - x0) * k - s * 0.004, h0 + (h1 - h0) * k + c * 0.004, z], [c, s, 0], W_GORE, dl ?? L - 0.02, w, pole); };
// Podjazd ze sklejki na klinach: profil jak w opisie, arkusze ze szparami, blacha u dołu, taśma ostrzegawcza na bokach.
function podjazd(G, d, p, z, { c = SKLEJKA, nr = 0, bok = DREWNO, pasy = true } = {}) {
  const n = Math.max(1, Math.round((2 * z) / 1.25)), w = (2 * z) / n, t = 0.021;
  for (let i = 1; i < p.length; i++) {
    const [x0, h0] = p[i - 1], [x1, h1] = p[i], m = Math.max(1, Math.round((x1 - x0) / 2.5)), h = (x) => h0 + ((h1 - h0) * (x - x0)) / (x1 - x0);
    for (let k = 0; k < m; k++) { const a = x0 + ((x1 - x0) * k) / m, b = x0 + ((x1 - x0) * (k + 1)) / m; for (let j = 0; j < n; j++) { const q = nr + i * 7 + k * 3 + j; pochyla(G, a + 0.003, h(a), b - 0.003, h(b), -z + (j + 0.5) * w, w - 0.006, t, c[Math.floor(los(q) * c.length)]); naStoku(d, a, h(a), b, h(b), -z + (j + 0.5) * w, w - 0.02, los(q + 4) > 0.3 ? 'brud' : 'rysy'); } }
    if (Math.max(h0, h1) > 0.12) for (const s of [-1, 1]) { G.push(wycinek([[x0, 0.001], [x1, 0.001], [x1, Math.max(0.002, h1 - t)], [x0, Math.max(0.002, h0 - t)]], 0.045, s * (z - 0.035), bok, 0)); if (pasy) { const L = Math.hypot(x1 - x0, h1 - h0), C = (x1 - x0) / L, S = (h1 - h0) / L, od = h0 < 0.12 ? (0.12 * L) / Math.max(0.12, h1 - h0) : 0, dop = h1 < 0.12 ? (0.12 * L) / Math.max(0.12, h0 - h1) : 0, l = L - od - dop, q = (od + l / 2) / L; if (l > 0.3) d.add([x0 + (x1 - x0) * q + S * 0.075, h(x0 + (x1 - x0) * q) - 0.075, s * (z - 0.011)], s > 0 ? [C, S, 0] : [-C, -S, 0], [-S, C, 0], l, 0.085, 'pasy'); } }
    for (const [x, y, g] of [[x0, h0, 1], [x1, h1, -1]]) if (y < 0.01) { const e = x + g * 0.24, [a, b] = g > 0 ? [x, e] : [e, x]; pochyla(G, a, h(a) + 0.003, b, h(b) + 0.003, 0, 2 * z - 0.02, 0.004, WALCOWANA); for (let j = 0; j < 2 * n; j++) G.push(krazek(0.016, 0.004, e - g * 0.05, h(e - g * 0.05) + 0.004, -z + ((j + 0.5) * z) / n, M.ciemny, 'y', 6)); }
  }
}
const prostyPodjazd = (G, p, z, c) => G.push(wycinek([...p.map(([x, h]) => [x, Math.max(0.002, h)]), [p.at(-1)[0], 0], [p[0][0], 0]].filter((q, i, a) => !i || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > 0.004), 2 * z, 0, c, 0));
// Płyta drogowa 3 × 1 m ze stalowymi uchwytami w otworach; dłuższy bok w osi z.
const plyta = (G, d, x, y, z, g, nr, { w = 0.985, l = 2.97, gora = true } = {}) => { const o = (los(nr) - 0.5) * 0.02; G.push(klocek(w, g - 0.004, l, x + o * 0.3, y + g / 2, z + o, PLYTA[Math.floor(los(nr + 5) * 3)], 0.012, 1)); if (gora) { for (const s of [-1, 1]) for (const t of [-1, 1]) naWierzchu(d, x + s * w * 0.27, y + g + 0.001, z + o + t * l * 0.32, 0.17, 0.17, 'otwor'); naWierzchu(d, x, y + g + 0.0015, z, w, l, 'brud'); } };
export const pacholek = (G, d) => { G.push(klocek(0.3, 0.035, 0.3, 0, 0.0175, 0, M.guma, 0.012, 1), walec([[0.115, 0.03], [0.098, 0.12], [0.086, 0.12], [0.084, 0.14], [0.078, 0.18]], 0, 0, POMARANCZ, 14), walec([[0.078, 0.18], [0.056, 0.3]], 0, 0, BIALY, 14), walec([[0.056, 0.3], [0.046, 0.36]], 0, 0, POMARANCZ, 14), walec([[0.046, 0.36], [0.036, 0.42]], 0, 0, BIALY, 14), walec([[0.036, 0.42], [0.026, 0.48], [0.018, 0.49], [0, 0.49]], 0, 0, POMARANCZ, 14)); naBoku(d, 1, 0, 0.018, 0.1505, 0.28, 0.03, 'brud'); };
const prostyPacholek = (G) => G.push(deska(0.3, 0.035, 0.3, 0, 0.0175, 0, M.guma), walec([[0.115, 0.03], [0.02, 0.49]], 0, 0, POMARANCZ, 6));
// Lampa ostrzegawcza na baterie, jak na parkanie; stoi na wysokości y.
const lampa = (G, d, x, y, z) => { G.push(klocek(0.09, 0.1, 0.07, x, y + 0.05, z, M.czarny, 0.012, 1)); for (const s of [-1, 1]) { G.push(krazek(0.062, 0.045, x, y + 0.14, z + s * 0.035, POMARANCZ, s > 0 ? 'z' : '-z', 14)); d.add([x, y + 0.14, z + s * 0.082], s > 0 ? X : minus(X), Y, 0.16, 0.16, 'blask', 1.4); } };

// ---------- przeszkody ----------
export const RYSUNKI = {
  stosPlyt(G, d, p, nr) {
    const { L, W, g, n } = p.q, m = Math.round(2 * L); for (let k = 0; k < n; k++) for (let i = 0; i < m; i++) plyta(G, d, -L + i + 0.5, k * g, 0, g, nr * 31 + k * 9 + i, { gora: k === n - 1, l: 2 * W - 0.03 });
    for (const s of [-1, 1]) { naBoku(d, s, s * 0.7, g * n - g / 2, W - 0.004, 0.32, 0.136, 'plytab'); for (let i = 0; i < m; i += 2) naBoku(d, s, -L + i + 1, (g * n) / 2, W - 0.0035, 1.9, g * n - 0.02, 'brud'); naWierzchu(d, 0, g * n + 0.002, s * (W - 0.1), 2 * L - 0.2, 0.17, 'rysy'); }
    for (const k of p.konce) podjazd(G, d, k < 0 ? [[-L - p.q.najazd, 0], [-L, g * n]] : [[L, g * n], [L + p.q.najazd, 0]], W - 0.3, { nr: nr * 13 + k });
  },
  belkaHeb(G, d) {
    const { L, w, h } = P.heb, y = h - 0.3; for (const x of [-3.9, -1.3, 1.3, 3.9]) { G.push(klocek(0.24, y, 0.95, x, y / 2, (los(x) - 0.5) * 0.12, PODKLAD, 0.012, 1)); for (const s of [-1, 1]) G.push(klocek(0.05, 0.035, 0.09, x, y + 0.017, s * (w + 0.04), M.ocynk, 0.006, 1), krazek(0.014, 0.02, x, y + 0.035, s * (w + 0.05), M.stal, 'y', 6)); }
    for (const q of [y + 0.0095, h - 0.0095]) G.push(klocek(2 * L, 0.019, 2 * w, 0, q, 0, MINIA, 0.005, 1)); G.push(deska(2 * L, 0.262, 0.012, 0, y + 0.15, 0, MINIA)); for (const s of [-1, 1]) { G.push(deska(2 * L, 0.02, 0.02, 0, h - 0.029, s * 0.012, MINIA), deska(2 * L, 0.02, 0.02, 0, y + 0.029, s * 0.012, MINIA)); for (const x of [-4.42, -2.2, 0, 2.2, 4.42]) G.push(deska(0.012, 0.262, 0.14, x, y + 0.15, s * 0.077, MINIA)); naBoku(d, s, 1.1, y + 0.16, 0.0072, 1.9, 0.29, 'heb'); for (const x of [-3.3, -1.1, 3.3]) naBoku(d, s, x, y + 0.13, 0.0068, 2, 0.24, 'zacieki'); G.push(deska(2 * L - 0.1, 0.0012, 0.022, 0, h + 0.0004, s * (w - 0.013), WALCOWANA)); }
    for (let i = 0; i < 4; i++) naWierzchu(d, -3.3 + i * 2.2, h + 0.0014, 0, 2.1, 0.26, i % 2 ? 'rysy' : 'zacieki'); naWierzchu(d, 0, 0.004, 0.62, 5, 0.5, 'ziarno');
  },
  szalunekPodest(G, d) { // ścienne szalunki ramowe położone jako podest: sklejka w żółtych ramach, z boku żebra, rygle i czerwone zastrzały
    const { p, z } = P.szalunek, n = 3, w = (2 * z) / n, t = 0.03;
    for (let i = 1; i < p.length; i++) { const [x0, h0] = p[i - 1], [x1, h1] = p[i], h = (x) => h0 + ((h1 - h0) * (x - x0)) / (x1 - x0); for (let j = 0; j < n; j++) { pochyla(G, x0, h0, x1, h1, -z + (j + 0.5) * w, w - 0.05, t, FILM[(i + j) % 2]); naStoku(d, x0, h0, x1, h1, -z + (j + 0.5) * w, w - 0.12, (i + j) % 2 ? 'rysy' : 'brud'); } for (let j = 0; j <= n; j++) for (const s of j && j < n ? [-1, 1] : [0]) pochyla(G, x0, h0 + 0.002, x1, h1 + 0.002, Math.max(-z + 0.013, Math.min(z - 0.013, -z + j * w + s * 0.013)), 0.026, 0.06, ZOLTY); for (const x of [x0 + 0.03, x1 - 0.03]) pochyla(G, x - 0.028, h(x - 0.028) + 0.0025, x + 0.028, h(x + 0.028) + 0.0025, 0, 2 * z, 0.012, ZOLTY); }
    for (const s of [-1, 1]) {
      G.push(wycinek([[-4.1, 0.002], [4.1, 0.002], [1.5, 0.72], [-1.5, 0.72]], 0.02, s * (z - 0.1), FILM[0], 0)); for (let x = -3.6; x < 3.7; x += 0.45) { const y = Math.min(0.74, ((4.3 - Math.abs(x)) * 0.8) / 2.8 - 0.05); if (y > 0.08) G.push(deska(0.05, y, 0.07, x, y / 2, s * (z - 0.055), ZOLTY)); }
      for (const [y, l] of [[0.16, 6.6], [0.5, 4.3]]) G.push(deska(l, 0.08, 0.05, 0, y, s * (z - 0.02), ZOLTY)); for (const x of [-1.2, 0.05, 1.2]) for (const y of [0.16, 0.5]) { G.push(krazek(0.045, 0.012, x, y, s * (z + 0.005), M.ocynk, s > 0 ? 'z' : '-z', 10), klocek(0.13, 0.028, 0.022, x, y, s * (z + 0.026), M.ocynk, 0.006, 1), krazek(0.011, 0.07, x, y, s * (z + 0.01), M.stal, s > 0 ? 'z' : '-z', 6)); }
      naBoku(d, s, 0.62, 0.335, z - 0.0885, 0.66, 0.11, 'szalunki'); for (const x of [-2, 0, 2]) naBoku(d, s, x, 0.25, z - 0.089, 1.9, 0.45, 'zacieki');
    }
    naWierzchu(d, 0, 0.805, 0, 1.6, 0.52, 'trasa');
  },
  ruryBetonowe(G, d) {
    const { L, n } = P.rury, y = P.rury.r, r = y - 0.0035; for (let i = 0; i < n; i++) { // obręcz jest najszersza, więc to ona leży na ziemi
      const x = (i - (n - 1) / 2) * 2 * L, l = L - 0.008, obrot = (g) => g.rotateZ(-PI / 2).translate(x, y, 0); G.push(obrot(walec([[0.2, -l], [r - 0.012, -l], [r, -l + 0.012], [r, l - 0.012], [r - 0.012, l], [0.2, l]], 0, 0, i % 2 ? BETON : PLYTA[0], 28)), obrot(walec([[0.2, l], [0.2, -l]], 0, 0, PLYTA[1], 16))); for (const s of [-1, 1]) G.push(obrot(walec([[r + 0.001, s * (l - 0.09) - 0.045], [r + 0.0035, s * (l - 0.09) - 0.045], [r + 0.0035, s * (l - 0.09) + 0.045], [r + 0.001, s * (l - 0.09) + 0.045]], 0, 0, RDZA, 28)));
      for (const s of [-1, 1]) { d.add([x + 0.2 * s, y + 0.03, s * (r + 0.0015)], s > 0 ? X : minus(X), Y, 0.9, 0.138, 'rurab'); for (const q of [-0.62, 0.55]) naBoku(d, s, x + q, r * 0.7, r + 0.0008, 0.9, 0.26, 'zacieki'); G.push(wycinek([[x - 0.7 + s * 0.2, 0.001], [x - 0.42 + s * 0.2, 0.001], [x - 0.42 + s * 0.2, 0.09]], 0.16, s * (r + 0.03), DREWNO, 0)); } naWierzchu(d, x, y + r + 0.0015, 0, 2.3, 0.08, 'rysy');
    }
    for (const x of [-4.4, -1.9, 0.6, 3.1]) G.push(klocek(0.12, 0.05, 0.62, x, 0.025, 0, DREWNO, 0.006, 1));
  },
  prety(G, d, p, nr) { // wiązki prętów na łatach, spięte drutem, z kapturkami na końcach
    const { L, w, h } = P.prety, r = 0.0175, lat = 0.07; for (const x of [-3.2, -1.1, 1.1, 3.2]) G.push(klocek(0.1, lat, 0.9, x, lat / 2, 0, DREWNO, 0.008, 1)); G.push(deska(2 * L - 0.34, h - lat - 0.03, 2 * w - 0.05, 0, (h + lat) / 2 - 0.01, 0, mat('rdza', '#2f221b')));
    const pret = (y, z, i) => { const a = -L + los(nr * 50 + i) * 0.16, b = L - los(nr * 50 + i + 30) * 0.16, wyzej = los(i + nr) * 0.004; G.push(rura([[a, y - wyzej, z], [b, y - wyzej, z]], r, los(i + 3) > 0.35 ? PRET : RDZA, 0, 6)); if (i % 3 === 0) for (const [x, s] of [[a, '-x'], [b, 'x']]) G.push(krazek(0.032, 0.05, x, y, z, POMARANCZ, s, 8)); };
    const m = Math.floor((2 * w) / 0.045); for (let i = 0; i <= m; i++) pret(h - r, -w + r + (i * (2 * w - 2 * r)) / m, i); for (const s of [-1, 1]) for (let i = 1; i < 5; i++) pret(h - r - i * 0.043, s * (w - r), 20 + i + (s > 0 ? 9 : 0));
    for (const x of [-2.2, 0, 2.2]) { G.push(deska(0.012, h - lat + 0.004, 0.006, x, (h + lat) / 2, w + 0.003, M.ciemny), deska(0.012, h - lat + 0.004, 0.006, x, (h + lat) / 2, -w - 0.003, M.ciemny), deska(0.012, 0.003, 2 * w + 0.01, x, h + 0.001, 0, M.ciemny)); } G.push(klocek(0.16, 0.1, 0.006, 1.4, 0.2, w + 0.006, BIALY, 0.002, 1)); d.add([1.4, 0.2, w + 0.0095], X, Y, 0.15, 0.09, 'numer');
  },
  wjazd(G, d) { // płyty w bramie: betoniarki rozjechały ziemię, więc leżą w poprzek, a na końcach mają kliny
    const { z } = P.wjazd; for (let i = 0; i < 6; i++) plyta(G, d, -2.5 + i, 0, 0, 0.15, 300 + i, { l: 2 * z - 0.02 }); for (const s of [-1, 1]) { G.push(wycinek(s < 0 ? [[-3.9, 0.002], [-3.01, 0.15], [-3.01, 0.001]] : [[3.9, 0.002], [3.01, 0.001], [3.01, 0.15]], 2 * z - 0.02, 0, M.guma, 0)); for (let k = 0; k < 4; k++) naStoku(d, s < 0 ? -3.9 : 3.01, s < 0 ? 0 : 0.15, s < 0 ? -3.01 : 3.9, s < 0 ? 0.15 : 0, -1.2 + k * 0.8, 0.34, 'pasy', 0.5, 0.7); }
    for (const t of [-0.72, 0.72]) for (const x of [-1.5, 1.5]) naWierzchu(d, x, 0.153, t, 3, 0.62, 'slad');
  },
  rampaWejscia(G, d) { // sklejka na rusztowaniowych rurach nad podstawą parkanu, z krawędziakami po bokach
    const { p, z } = P.rampa; podjazd(G, d, p, z, { nr: 77 }); for (const s of [-1, 1]) { for (const x of [-1.45, -0.2, 1.05]) G.push(rura([[x, 0.01, s * (z + 0.05)], [x, 0.78, s * (z + 0.05)]], 0.024, M.ocynk, 0, 8), klocek(0.14, 0.012, 0.14, x, 0.006, s * (z + 0.05), M.ocynk, 0.004, 1), klocek(0.075, 0.075, 0.07, x, 0.63, s * (z + 0.05), M.stal, 0.014, 1)); G.push(rura([[-1.7, 0.63, s * (z + 0.1)], [1.3, 0.63, s * (z + 0.1)]], 0.024, M.ocynk, 0, 8), rura([[-1.4, 0.06, s * (z + 0.1)], [1, 0.6, s * (z + 0.1)]], 0.024, M.ocynk, 0, 8)); }
    for (const x of [-1.05, 0.6]) for (const s of [-1, 1]) for (let y = 0; y < 2; y++) G.push(klocek(0.58, 0.235, 0.26, x + y * 0.03, 0.12 + y * 0.24, s * 0.9, BETON, 0.012, 1));
  },
};
const PROSTE = {
  stosPlyt(G, d, p) { const { L, W, g, n, najazd } = p.q; for (let k = 0; k < n; k++) G.push(deska(2 * L, g - 0.012, 2 * W, 0, (k + 0.5) * g, 0, PLYTA[k % 3])); for (const k of p.konce) prostyPodjazd(G, k < 0 ? [[-L - najazd, 0], [-L, g * n]] : [[L, g * n], [L + najazd, 0]], W - 0.3, SKLEJKA[0]); },
  belkaHeb(G) { const { L, w, h } = P.heb; for (const q of [h - 0.285, h - 0.012]) G.push(deska(2 * L, 0.024, 2 * w, 0, q, 0, MINIA)); G.push(deska(2 * L, 0.27, 0.03, 0, h - 0.15, 0, MINIA)); for (const x of [-3.9, -1.3, 1.3, 3.9]) G.push(deska(0.24, h - 0.3, 0.95, x, (h - 0.3) / 2, 0, PODKLAD)); },
  szalunekPodest(G) { const { p, z } = P.szalunek; prostyPodjazd(G, p, z - 0.03, FILM[0]); for (const s of [-1, 1]) G.push(deska(6.6, 0.1, 0.05, 0, 0.16, s * z, ZOLTY), deska(4.3, 0.1, 0.05, 0, 0.5, s * z, ZOLTY)); for (let j = 0; j <= 3; j++) for (let i = 1; i < p.length; i++) pochyla(G, p[i - 1][0], p[i - 1][1] + 0.008, p[i][0], p[i][1] + 0.008, Math.max(-z + 0.03, Math.min(z - 0.03, -z + j * 1.2)), 0.06, 0.012, ZOLTY); },
  ruryBetonowe(G) { const { L, n, r } = P.rury; G.push(walec([[0, -n * L], [r, -n * L], [r, n * L], [0, n * L]], 0, 0, BETON, 8).rotateZ(-PI / 2).translate(0, r, 0)); }, prety(G) { const { L, w, h } = P.prety; G.push(deska(2 * L - 0.1, h - 0.07, 2 * w, 0, h / 2 + 0.035, 0, PRET)); },
  wjazd(G) { prostyPodjazd(G, P.wjazd.p, P.wjazd.z, PLYTA[0]); }, rampaWejscia(G) { prostyPodjazd(G, P.rampa.p, P.rampa.z, SKLEJKA[0]); },
};

// ---------- wejścia ----------
// Skrzydło bramy: rama z rur, siatka z prętów i blacha u dołu. Oś x od zawiasu, l = długość.
function skrzydlo(G, d, l, pole) {
  const h = 2, r = 0.024; G.push(rura([[0.03, 0.12, 0], [l, 0.12, 0], [l, h, 0], [0.03, h, 0], [0.03, 0.12, 0]], r, M.ocynk, 0.06, 8), rura([[0.03, 0.82, 0], [l, 0.82, 0]], 0.018, M.ocynk, 0, 6)); G.push(deska(l - 0.06, 0.64, 0.008, l / 2, 0.47, 0, mat('blacha', '#2b5cad'))); for (let i = 1; i < 12; i++) G.push(deska(0.03, 0.62, 0.02, (i * l) / 12, 0.47, 0, mat('blacha', '#1f4a94')));
  for (let i = 1; i < 26; i++) G.push(deska(0.006, 1.14, 0.006, (i * l) / 26, 1.41, 0, M.ocynk)); for (let i = 1; i < 6; i++) G.push(deska(l - 0.06, 0.006, 0.006, l / 2, 0.82 + i * 0.2, 0.005, M.ocynk));
  for (const y of [0.5, 1.6]) G.push(krazek(0.03, 0.1, 0, y - 0.05, 0, M.ciemny, 'y', 10)); G.push(krazek(0.055, 0.04, l - 0.12, 0.06, -0.02, M.guma, 'z', 14), klocek(0.04, 0.1, 0.03, l - 0.12, 0.11, 0, M.ocynk, 0.006, 1), klocek(0.1, 0.16, 0.05, l - 0.04, 1.02, 0, M.ciemny, 0.012, 1));
  for (const s of [-1, 1]) { naBoku(d, s, l / 2, 0.36, 0.0115, l - 0.1, 0.44, 'brud'); G.push(klocek(1.03, 0.53, 0.012, l * 0.52, 1.38, s * 0.016, M.jasna, 0.004, 1)); d.add([l * 0.52, 1.38, s * 0.0235], s > 0 ? X : minus(X), Y, 1, 0.5, pole); }
}
const slup = (G, d, x, z, h) => { G.push(klocek(0.12, h, 0.12, x, h / 2, z, ZOLTY, 0.012, 1), klocek(0.14, 0.03, 0.14, x, h + 0.012, z, M.ciemny, 0.008, 1), klocek(0.62, 0.24, 0.62, x, 0.12, z, BETON, 0.03, 1)); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) d.add([x, 0.62 + i * 0.5, z + s * 0.0605], s > 0 ? X : minus(X), Y, 0.118, 0.17, 'pasy'); };
function wejscia(S, D) {
  const przy = (q, fn, far) => { const { a, b } = otwor(q), kat = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2; S.dodaj(...m, kat, (G, d) => fn(G, d, l)); if (far) D.dodaj(...m, kat, (G, d) => far(G, d, l)); }; // x wzdłuż parkanu, +z na zewnątrz albo do środka, zależnie od obiegu
  { // brama od Pałacu: dwa skrzydła otwarte do środka (−z), słupy, tablica z numerem i lampy
    const q = WEJSCIA[0], [u, v] = zBudowy(...otwor(q).a), [u2, v2] = zBudowy(...otwor(q).b), cu = (u + u2) / 2, cv = (v + v2) / 2; for (const s of [-1, 1]) { const [x, z] = naBudowe(cu + s * 2.9, cv - 0.06); S.dodaj(x, z, 70 - 90, (G, d) => skrzydlo(G, d, 2.85, s > 0 ? 'brama1' : 'wejscie')); D.dodaj(x, z, 70 - 90, (G) => G.push(deska(2.85, 0.7, 0.03, 1.42, 0.47, 0, mat('blacha', '#2b5cad')), deska(2.85, 0.05, 0.05, 1.42, 1.98, 0, M.ocynk), deska(1.03, 0.53, 0.03, 1.48, 1.38, 0, mat('lakier', s > 0 ? '#1c4f8f' : '#c99a10')))); }
    S.dodaj(...naBudowe(cu, cv), 70, (G, d) => { for (const s of [-1, 1]) { slup(G, d, s * 2.9, 0, 2.5); lampa(G, d, s * 2.9, 2.54, 0); } }); D.dodaj(...naBudowe(cu, cv), 70, (G) => { for (const s of [-1, 1]) G.push(deska(0.12, 2.5, 0.12, s * 2.9, 1.25, 0, ZOLTY)); });
  }
  { // od placu: belka z napisem na dwóch słupach, widoczna z całej alejki, i dwa odsunięte przęsła
    const q = WEJSCIA[1]; przy(q, (G, d, l) => { for (const s of [-1, 1]) { slup(G, d, s * (l - 0.02), 0, 3.15); lampa(G, d, s * (l - 0.02), 3.19, 0); } G.push(rura([[-l, 3.0, 0], [l, 3.0, 0]], 0.03, ZOLTY, 0, 8), rura([[-l, 2.62, 0], [l, 2.62, 0]], 0.03, ZOLTY, 0, 8), klocek(2.62, 0.64, 0.02, 0, 2.81, 0, M.jasna, 0.006, 1)); for (const s of [-1, 1]) { d.add([0, 2.81, s * 0.0115], s > 0 ? X : minus(X), Y, 2.56, 0.6, 'wejscie'); for (const x of [-1.2, 1.2]) for (const y of [2.62, 3.0]) G.push(klocek(0.05, 0.08, 0.075, x, y, 0, M.ocynk, 0.01, 1)); } }, (G, d, l) => { for (const s of [-1, 1]) G.push(deska(0.12, 3.15, 0.12, s * l, 1.57, 0, ZOLTY)); G.push(deska(2.62, 0.64, 0.05, 0, 2.81, 0, mat('lakier', '#c99a10')), deska(2 * l, 0.06, 0.06, 0, 3.0, 0, ZOLTY)); });
  }
  { // od Muzeum: na sąsiednich panelach strzałki do wejścia, osobna z każdej strony parkanu, i słupki z lampami po obu stronach rampy
    const q = WEJSCIA[2]; przy(q, (G, d, l) => { for (const s of [-1, 1]) { slup(G, d, s * (l - 0.05), 0, 2.4); lampa(G, d, s * (l - 0.05), 2.44, 0); } for (const s of [-1, 1]) { G.push(klocek(0.93, 0.48, 0.012, -s * (l + 0.62), 1.72, s * 0.092, M.jasna, 0.004, 1)); d.add([-s * (l + 0.62), 1.72, s * 0.1], s > 0 ? X : minus(X), Y, 0.9, 0.45, 'skrotem'); } }, (G, d, l) => { for (const s of [-1, 1]) G.push(deska(0.12, 2.4, 0.12, s * (l - 0.05), 1.2, 0, ZOLTY)); });
  }
}
// Odsunięte przęsła od placu: te same płyty co w parkanie, na betonowych stopach, ustawione jak lejek; miejsca jak w opisie.
const przeslo = (nr) => (G, d, p) => {
  const L = p.L, w = plansza(nr), c = TLO[w] ?? TLO[0], k = mat('lakier', `#${c.toString(16).padStart(6, '0')}`); G.push(klocek(2 * L, 2.2, 0.05, 0, 1.17, 0, SZARA, 0.006, 1)); const s = p.lico; G.push(deska(2 * L - 0.02, 2.18, 0.012, 0, 1.17, s * 0.03, k)); d.add([0, 1.18, s * 0.0375], s > 0 ? X : minus(X), Y, 2 * L - 0.03, 2.16, `parkan${Math.max(0, w)}`); d.add([0, 0.45, s * 0.038], s > 0 ? X : minus(X), Y, 2 * L - 0.03, 0.7, 'brud');
  for (const y of [0.35, 1.15, 1.95]) G.push(deska(2 * L - 0.04, 0.07, 0.04, 0, y, -s * 0.045, M.ocynk)); for (const x of [-L + 0.03, 0, L - 0.03]) G.push(klocek(0.05, 2.24, 0.05, x, 1.16, -s * 0.045, M.ocynk, 0.008, 1)); for (const x of [-L + 0.35, L - 0.35]) { G.push(klocek(0.24, 0.13, 0.72, x, 0.065, 0, BETON, 0.02, 1)); d.add([x, 0.075, 0.3605], X, Y, 0.22, 0.1, 'brud'); } G.push(klocek(2 * L, 0.04, 0.09, 0, 2.29, 0, M.ocynk, 0.01, 1));
};
RYSUNKI.odsuniete = (G, d, p, nr) => przeslo(nr % 2 ? 1 : 3)(G, d, p);
PROSTE.odsuniete = (G, d, p) => G.push(deska(2 * p.L, 2.2, 0.08, 0, 1.17, 0, mat('lakier', '#2a1c63')));
RYSUNKI.pacholek = pacholek; PROSTE.pacholek = prostyPacholek;

// Strefy to osobne siatki, więc z bliska rysuje się tylko ta, przy której stoi gracz.
const STREFY = [['od Pałacu', (u, v) => v > 31], ['od placu', (u) => u > -66], ['od Muzeum', () => true]];
export function budowaPrzeszkody() {
  const S = STREFY.map(() => new Zestaw()), D = STREFY.map(() => new Zestaw());
  budowaCzesci().forEach((p, nr) => { const k = STREFY.findIndex(([, f]) => f(p.u, p.v)), [x, z] = naBudowe(p.u, p.v); if (!RYSUNKI[p.co]) return; S[k].dodaj(x, z, 70 + p.rot, (G, d) => RYSUNKI[p.co](G, d, p, nr), p.y); D[k].dodaj(x, z, 70 + p.rot, (G, d) => PROSTE[p.co]?.(G, d, p, nr), p.y); });
  const W = new Zestaw(), V = new Zestaw(); wejscia(W, V);
  return [...STREFY.flatMap(([n], k) => S[k].siatki(`budowa ${n}`, 55, 55, D[k])), ...W.siatki('wejścia na budowę', 70, 120, V)];
}
