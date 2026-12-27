// Rysunek własnych przedmiotów partii b (opis: ../../spoty40/b.js). Funkcja dostaje (q, d, p, m): q – neutralna faktura barwiona kolorem, d – drewno, p – część z opisu, m – metal i lakier z połyskiem.
// Może też zwrócić tablicę gotowych siatek w osiach świata (np. z nadrukiem); nazwę, cień i zasięg nadaje im decor/spoty.js.
import * as THREE from 'three';
import { SZACHY } from '../../spoty40/b.js';
import { los, zakres, kol, plat, bryla, pudlo, belka, rurka, tocz, plachta, figura, sruba, zwis, kabel, Naklejki, OSIE } from './spoty40-b-narzedzia.js';
import { POLE, nr, drukMaterial, uvOf } from './spoty40-b-druk.js';

const druki = () => new Naklejki(uvOf, drukMaterial), G = [0, 1, 0];

// ——— Szachy w parku ———
const FARBA = [0xdccfa9, 0x2b2724], GOLE = 0xa67c4c;
// Profile figur: [promień, wysokość, ostra krawędź?].
const PION = [[0.19, 0], [0.202, 0.025], [0.2, 0.065], [0.172, 0.09], [0.172, 0.12], [0.13, 0.16], [0.094, 0.25], [0.072, 0.42], [0.076, 0.495], [0.125, 0.52], [0.122, 0.548], [0.072, 0.562], [0.096, 0.6], [0.12, 0.665], [0.1, 0.725], [0.055, 0.768], [0, 0.78]];
const HETMAN = [[0.225, 0], [0.24, 0.03], [0.236, 0.08], [0.2, 0.11], [0.2, 0.15], [0.158, 0.2], [0.122, 0.34], [0.1, 0.62], [0.096, 0.88], [0.15, 0.905], [0.15, 0.94], [0.1, 0.955], [0.13, 0.985], [0.1, 1.01], [0.115, 1.12], [0.165, 1.3], [0.175, 1.345], [0.14, 1.35], [0.115, 1.385], [0.05, 1.42], [0.062, 1.47], [0.04, 1.51], [0, 1.52]];
const WIEZA = [[0.215, 0], [0.225, 0.03], [0.222, 0.08], [0.185, 0.11], [0.185, 0.15], [0.15, 0.2], [0.13, 0.4], [0.128, 0.62], [0.175, 0.66], [0.178, 0.7], [0.142, 0.715], [0.165, 0.77], [0.182, 0.79], [0.182, 0.87, 1], [0.13, 0.87, 1], [0.13, 0.8, 1], [0, 0.8]];
const PODSTAWA = [[0.215, 0], [0.225, 0.03], [0.222, 0.08], [0.185, 0.11], [0.185, 0.15], [0.165, 0.2], [0.17, 0.27], [0.15, 0.3], [0, 0.31]];
const KROL = [[0, 0, 1], [0.27, 0, 1], [0.27, 0.012, 1], [0.315, 0.012], [0.335, 0.035], [0.335, 0.085], [0.29, 0.115], [0.285, 0.155], [0.232, 0.21], [0.21, 0.36], [0.196, 0.58], [0.188, 0.85], [0.186, 1.1], [0.19, 1.27], [0.23, 1.3], [0.242, 1.325], [0.24, 1.36], [0.196, 1.385], [0.224, 1.425], [0.19, 1.46], [0.196, 1.56], [0.215, 1.72], [0.243, 1.86], [0.245, 1.895], [0.2, 1.915], [0.13, 1.965], [0.05, 1.99], [0.066, 2.03], [0.045, 2.07], [0, 2.075]];
// Farba olejna starta do drewna: przejścia są miękkie, a na wypukłych pierścieniach widać je częściej.
const TARTA = [0, 0.3, 0.65, 1], lin = (h) => new THREE.Color(h), mieszaj = (a, b, t) => `#${lin(a).lerp(lin(b), t).getHexString()}`;
const starta = [0, 1].map((s) => TARTA.map((t) => mieszaj(FARBA[s], GOLE, t)));
const obita = (m, prof, strona, ziarno, sila = 1) => { const F = starta[strona].map((h, i) => [0.94, 1, 1.05].map((j) => kol(m, 'olejne', h, j * (i ? 1 : 1), G))), rant = prof.map((p, i) => i > 0 && i < prof.length - 1 && p[0] >= prof[i - 1][0] && p[0] >= prof[i + 1][0]); return (i, k) => { const x = los(ziarno * 13 + i * 31 + k * 7), g = (rant[i] ? 0.3 : 0.05) * sila; return F[x > g ? 0 : x > g * 0.55 ? 1 : x > g * 0.25 ? 2 : 3][Math.floor(los(ziarno + Math.floor(k / 3) * 5 + i) * 3)]; }; };
const toczona = (m, u, v, prof, strona, ziarno, n) => tocz(m, [u, 0, v], G, prof, n, obita(m, prof, strona, ziarno), { od: ziarno, rogi: true });
const KON = [[-0.13, 0.29], [0.14, 0.29], [0.125, 0.37], [0.095, 0.45], [0.085, 0.52], [0.105, 0.575], [0.16, 0.59], [0.215, 0.6], [0.245, 0.645], [0.238, 0.7], [0.19, 0.745], [0.14, 0.81], [0.115, 0.89], [0.1, 0.95], [0.105, 1.04], [0.05, 0.985], [-0.01, 0.985], [-0.08, 0.93], [-0.135, 0.83], [-0.165, 0.68], [-0.165, 0.52], [-0.15, 0.4]];
const FIGURA = {
  pion: (m, u, v, s, z) => toczona(m, u, v, PION, s, z, 12), hetman: (m, u, v, s, z) => { toczona(m, u, v, HETMAN, s, z, 14); for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; bryla(m, [u + Math.cos(a) * 0.155, 1.37, v + Math.sin(a) * 0.155], [[Math.cos(a), 0, Math.sin(a)], G, [-Math.sin(a), 0, Math.cos(a)]], [0.014, 0.035, 0.03], kol(m, 'olejne', FARBA[s]), { k: 0.008, bez: '-1' }); } },
  wieza(m, u, v, s, z) { toczona(m, u, v, WIEZA, s, z, 14); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; bryla(m, [u + Math.cos(a) * 0.155, 0.91, v + Math.sin(a) * 0.155], [[Math.cos(a), 0, Math.sin(a)], G, [-Math.sin(a), 0, Math.cos(a)]], [0.026, 0.045, 0.045], kol(m, i === 2 ? 'drewno' : 'olejne', i === 2 ? GOLE : FARBA[s]), { k: 0.008, bez: '-1' }); } },
  skoczek(m, u, v, s, z) {
    toczona(m, u, v, PODSTAWA, s, z, 14); const g = m.sub(u, v, 200), C = kol(m, 'olejne', FARBA[s]), E = [[1, 0, 0], G, [0, 0, 1]]; figura(g, [0, 0, 0], E, KON, 0.24, C, { faza: 0.062, bok: kol(m, 'olejne', FARBA[s], 1.15) });
    for (const q of [-1, 1]) { tocz(g, [0.105, 0.8, q * 0.114], [0, 0, q], [[0.026, 0], [0.02, 0.012], [0, 0.016]], 7, kol(m, 'drewno', GOLE)); belka(g, [0.19, 0.64, q * 0.1], [0.235, 0.655, q * 0.075], 0.012, 0.012, ['drewno', GOLE, 0.7]); for (let i = 0; i < 6; i++) { const y = 0.45 + i * 0.09, x = -0.155 + Math.max(0, i - 3) * 0.035; belka(g, [x, y, q * 0.075], [x + 0.075, y + 0.035, q * 0.119], 0.016, 0.016, ['olejne', FARBA[s], s ? 2.2 : 0.75], { k: 0 }); } } // oko, pysk i grzywa
  },
};
function szachy(q, d, p, m) {
  const { h, pole, brzeg, figury } = SZACHY, D = druki(), B = brzeg - 0.2, I = 0x7d5f40;
  // Rama z dwóch desek na sobie i listwy na wierzchu, skręcona kątownikami.
  for (const s of [-1, 1]) { for (const [y0, y1, w] of [[0.004, 0.15, 0.03], [0.158, h - 0.045, 0.018]]) { pudlo(m, -brzeg + w, brzeg - w, s * brzeg - (s > 0 ? 0.075 : -0.025), s * brzeg - (s > 0 ? 0.025 : -0.075), y0, y1, ['drewno', I, 0.82 + 0.1 * (s + 1)]); pudlo(m, s * brzeg - (s > 0 ? 0.075 : -0.025), s * brzeg - (s > 0 ? 0.025 : -0.075), -brzeg + w, brzeg - w, y0, y1, ['drewno', I, 0.9]); }
    pudlo(m, -brzeg, brzeg, Math.min(s * B, s * brzeg), Math.max(s * B, s * brzeg), h - 0.045, h, ['drewno', I, 1.12], { k: 0.012 }); pudlo(m, Math.min(s * B, s * brzeg), Math.max(s * B, s * brzeg), -B + 0.003, B - 0.003, h - 0.045, h, ['drewno', I, 1.05], { k: 0.012 });
    for (const t of [-1, 1]) for (const [a, b] of [[1, 0], [0, 1]]) { const u = a ? s * (brzeg - 0.024) : s * (brzeg - 0.1), v = a ? t * (brzeg - 0.1) : t * (brzeg - 0.024); pudlo(m, u - (a ? 0.004 : 0.085), u + (a ? 0.004 : 0.085), v - (b ? 0.004 : 0.085), v + (b ? 0.004 : 0.085), 0.04, h - 0.06, ['ocynk', 0xa9afb2], { k: 0 }); for (const y of [0.09, 0.22]) sruba(m, [u + a * s * 0.004, y, v + b * t * 0.004], [a * s, 0, b * t], 0.013, kol(m, 'stal', 0x8d9396)); } }
  // Pola: malowana sklejka, każda płytka trochę inna; między nimi ciemna szpara.
  m.face([[-B, h - 0.012, -B], [B, h - 0.012, -B], [B, h - 0.012, B], [-B, h - 0.012, B]], kol(m, 'drewno', 0x2a211a), G);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const a = -B + i * pole + 0.004, b = -B + j * pole + 0.004, w = pole - 0.008, c = (i + j) % 2, n = i * 8 + j, y = h - 0.003 + 0.003 * los(n), os = OSIE[(i + j) % 4 < 2 ? 0 : 2]; plat(m, [[a, y, b], [a + w, y, b], [a + w, y, b + w], [a, y, b + w]], [G, G, G, G], kol(m, 'olejne', FARBA[c], (c ? 1.05 : 0.8) + 0.24 * los(n + 7), os, n)); if (los(n + 90) < 0.42) { const l = 0.08 + 0.26 * los(n + 50), s = los(n + 60) * (w - l), e = los(n + 70) < 0.5; plat(m, e ? [[a + s, y + 0.001, b], [a + s + l, y + 0.001, b], [a + s + l * 0.8, y + 0.001, b + 0.022], [a + s + l * 0.15, y + 0.001, b + 0.03]] : [[a, y + 0.001, b + s], [a + 0.026, y + 0.001, b + s + l * 0.2], [a + 0.018, y + 0.001, b + s + l * 0.85], [a, y + 0.001, b + s + l]], [G, G, G, G], kol(m, 'drewno', GOLE)); } }
  for (let i = 0; i < 13; i++) { const u = -2.6 + los(i) * 3.6, v = -2.2 + los(i + 20) * 4.4, a = (los(i + 40) - 0.5) * 0.7, L = 0.5 + los(i + 60) * 1.3, w = 0.007, x = Math.cos(a), z = Math.sin(a), y = h + 0.0025; plat(m, [[u, y, v], [u + x * L, y, v + z * L], [u + x * L - z * w, y, v + z * L + x * w], [u - z * w * 2, y, v + x * w * 2]], [G, G, G, G], kol(m, 'guma', i % 3 ? 0x3a3632 : 0x8f8a80)); } // ślady kółek
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const c = -B + (i + 0.5) * pole, w = s * (brzeg - 0.1), uv = [i / 8, 0, (i + 1) / 8, 1]; D.lezy(m, POLE.litery, w, c, h + 0.002, 0.13, 0.13, -90 * s, uv); D.lezy(m, POLE.cyfry, c, w, h + 0.002, 0.13, 0.13, s > 0 ? 0 : 180, uv); }
  const g = m.sub(0, 0, 0, h); figury.forEach(([co, s, u, v], i) => FIGURA[co](g, u, v, s, i + 1));
  // Zbite pionki obok planszy, skrzynia na figury i tablica z zasadami.
  FIGURA.pion(m, -0.9, -3.62, 0, 21); FIGURA.pion(m, -0.15, -3.5, 1, 22); tocz(m, [0.55, 0.2, -3.75], [0.93, -0.11, 0.35], PION, 12, obita(m, PION, 0, 23), { rogi: true });
  for (let i = 0; i < 4; i++) { const y = 0.03 + i * 0.135; for (const v of [3.5, 4.1]) pudlo(m, -4.1, -3.2, v - 0.012, v + 0.012, y, y + 0.127, ['drewno', 0x8d6a45, 0.85 + 0.25 * los(i + v)], { k: 0 }); for (const u of [-4.1, -3.2]) pudlo(m, u - 0.012, u + 0.012, 3.5, 4.1, y, y + 0.127, ['drewno', 0x8d6a45, 0.85 + 0.25 * los(i + u)], { k: 0 }); }
  for (let i = 0; i < 4; i++) pudlo(m, -4.13, -3.17, 3.47 + i * 0.166, 3.63 + i * 0.166, 0.572, 0.6, ['drewno', 0x9a744c, 0.85 + 0.3 * los(i + 3)]); for (const u of [-4.06, -3.24]) for (const v of [3.486, 4.114]) pudlo(m, u - 0.035, u + 0.035, v - 0.012, v + 0.012, 0.02, 0.57, ['drewno', 0x745437], { k: 0 });
  for (const u of [-4.116, -3.184]) rurka(m, [[u, 0.4, 3.68], [u + (u < -3.6 ? -0.05 : 0.05), 0.33, 3.72], [u + (u < -3.6 ? -0.06 : 0.06), 0.31, 3.8], [u + (u < -3.6 ? -0.05 : 0.05), 0.33, 3.88], [u, 0.4, 3.92]], 0.011, 5, kol(m, 'plotno', 0xc9b78e)); D.put(m, POLE.figury, [[-3.4, 0.46, 3.484], [-3.92, 0.46, 3.484], [-3.92, 0.2, 3.484], [-3.4, 0.2, 3.484]], [0, 0, -1]);
  const t = m.sub(-3.75, -3.6, -28); for (const v of [-0.42, 0.42]) { belka(t, [0, 0, v], [0, 1.5, v], 0.07, 0.07, ['drewno', 0x6f5338], { gora: [1, 0, 0] }); tocz(t, [0, 1.5, v], G, [[0.055, 0], [0.055, 0.012, 1], [0, 0.05]], 4, kol(m, 'ocynk', 0x9aa0a3), { od: 0.785 }); } pudlo(t, -0.055, -0.03, -0.46, 0.46, 0.93, 1.42, ['olejne', 0x274234]); for (const y of [0.93, 1.42]) pudlo(t, -0.066, -0.026, -0.485, 0.485, y - 0.02, y + 0.02, ['drewno', 0x7d5f40]); D.put(t, POLE.szachy, [[-0.0585, 1.4, -0.44], [-0.0585, 1.4, 0.44], [-0.0585, 0.95, 0.44], [-0.0585, 0.95, -0.44]], [-1, 0, 0]);
  return D.siatka('szachy');
}
// Król leży wzdłuż +u: opiera się krawędzią podstawy i rantem korony, w poprzek ma filc od spodu.
function krol(q, d, p, m) {
  const e = [0.9987, -0.0506, 0], o = [0, 0.337, 0], n = 18, F = obita(m, KROL.slice(2), 0, 5), filc = kol(m, 'plotno', 0x3d6b46); tocz(m, o, e, KROL.slice(2), n, F, { od: 0.3, rogi: true }); tocz(m, o, e, KROL.slice(0, 3), n, filc, { od: 0.3 });
  const at = (t, y = 0, z = 0) => [o[0] + e[0] * t + 0.0506 * y, o[1] + e[1] * t + 0.9987 * y, z], C = kol(m, 'olejne', FARBA[0], 1, [1, 0, 0]), E = [e, [0.0506, 0.9987, 0], [0, 0, 1]], w = Math.cos(0.5), z = Math.sin(0.5), T = [E[0], E[1].map((v, i) => v * w + E[2][i] * z), E[2].map((v, i) => v * w - E[1][i] * z)];
  bryla(m, at(2.17), T, [0.115, 0.028, 0.028], C, { k: 0.01 }); bryla(m, at(2.19), T, [0.027, 0.085, 0.027], C, { k: 0.01 }); // krzyż przekręcony razem z królem
  for (let i = 0; i < 5; i++) { const t = 0.5 + i * 0.27, r = 0.2 - i * 0.002, a = 0.5 + los(i) * 0.6; belka(m, at(t, r * Math.cos(a) - 0.002, r * Math.sin(a) * (i % 2 ? 1 : -1)), at(t + 0.16 + 0.2 * los(i + 5), (r - 0.004) * Math.cos(a + 0.08), (r - 0.004) * Math.sin(a + 0.08) * (i % 2 ? 1 : -1)), 0.012, 0.006, ['guma', 0x4a453e]); } // rysy po deskach
}

export const RYSUNKI = { szachy, krol };
