// Kosz na trzy frakcje na peronach dworca: stalowa szafka z otworami od góry, drzwiczkami i barwnym pasem opisów z obu stron.
// m = Hall3 (osie dworca), nadruk(rogi, normalna, i) kładzie opis frakcji; bryła mieści się w obrysie kolizji (0,56 × 0,56 × 1 m).
import { K } from './metro-mesh.js';

export const FRAKCJE = [[0xe0b012, '#e0b012', '#16181a', 'metale', 'i tworzywa'], [0x2360a8, '#2360a8', '#ffffff', 'papier', 'i tektura'], [0x2a2d30, '#2a2d30', '#ffffff', 'odpady', 'zmieszane']]; // barwa bryły, tło, pismo, opis
const BLACHA = 0x9a9ea0, RAMA = 0x74797c, CIEMNY = 0x0c0d0e, H = 0.26, POLA = [-0.165, 0, 0.165], W = 0.068;

export function koszPeronu(m, nadruk, u, v, y) {
  const b = (u0, u1, v0, v1, y0, y1, c, k = K.steel, spod = false) => m.block(u + u0, u + u1, v + v0, v + v1, y + y0, y + y1, c, k, 0, spod);
  b(-0.23, 0.23, -0.23, 0.23, 0, 0.06, CIEMNY, K.plain); // cofnięty cokół
  for (const f of [-1, 1]) { m.side(v + f * 0.245, u - 0.245, u + 0.245, y + 0.06, y + 0.86, f, BLACHA, K.steel); m.face(u + f * 0.245, v - 0.245, v + 0.245, y + 0.06, y + 0.86, f, BLACHA, K.steel); }
  for (const p of [-1, 1]) for (const q of [-1, 1]) b(Math.min(p * H, p * 0.235), Math.max(p * H, p * 0.235), Math.min(q * H, q * 0.235), Math.max(q * H, q * 0.235), 0.03, 0.86, RAMA); // narożniki
  for (const f of [-1, 1]) {
    POLA.forEach((x) => { b(x - 0.073, x + 0.073, f > 0 ? 0.245 : -0.253, f > 0 ? 0.253 : -0.245, 0.09, 0.64, 0xa8acae); b(x + 0.048, x + 0.06, f > 0 ? 0.253 : -0.262, f > 0 ? 0.262 : -0.253, 0.34, 0.42, CIEMNY, K.plain); }); // drzwiczki z zamkiem
    POLA.forEach((x, i) => { const a = u + x - f * 0.078, b2 = u + x + f * 0.078, z = v + f * 0.25; nadruk([[a, y + 0.675, z], [b2, y + 0.675, z], [b2, y + 0.825, z], [a, y + 0.825, z]], [0, 0, f], i); }); // opis nad właściwym otworem z obu stron
    m.face(u + f * 0.247, v - 0.16, v + 0.16, y + 0.12, y + 0.8, f, 0xa8acae, K.steel);
  }
  // Pokrywa: rama wokół trzech otworów, barwne kołnierze i ciemne wnętrza pod ramą (nie w jej płaszczyźnie, bo migoczą).
  for (const q of [-1, 1]) b(-H, H, q > 0 ? 0.19 : -H, q > 0 ? H : -0.19, 0.86, 0.92, RAMA, K.steel, true);
  for (const [a, c] of [[-H, POLA[0] - W], [POLA[0] + W, POLA[1] - W], [POLA[1] + W, POLA[2] - W], [POLA[2] + W, H]]) b(a, c, -0.19, 0.19, 0.86, 0.92, RAMA, K.steel, true);
  POLA.forEach((x, i) => {
    const [c] = FRAKCJE[i], g = y + 0.55;
    for (const q of [-1, 1]) { m.flat(u + x - W, u + x + W, v + (q > 0 ? 0.192 : -0.236), v + (q > 0 ? 0.236 : -0.192), y + 0.9215, c); m.side(v + q * 0.19, u + x - W, u + x + W, g, y + 0.86, -q, CIEMNY); m.face(u + x + q * W, v - 0.19, v + 0.19, g, y + 0.86, -q, CIEMNY); }
    m.flat(u + x - W, u + x + W, v - 0.19, v + 0.19, g, CIEMNY);
  });
}
