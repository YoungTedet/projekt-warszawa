// Drobiazgi stacji metra (Centrum i Świętokrzyska): drzwi służbowe, kaseta przywołania windy i ławka z listew. Same bryły, nadruki leżą w metro-print.js.
import { K } from './metro-mesh.js';

const STAL = 0xa3a6a8, JASNA = 0xc3c7c9, RAMA = 0x5d6266, CIEN = 0x121416;
// Układ ściany: side jak w Prints.sign ('t0', 't1', 's0', 's1' = strona, z której się patrzy), u wzdłuż ściany, d od ściany do patrzącego, y od posadzki.
function przy(m, s, t, y, side) {
  const wzdluz = side[0] === 't', n = side[1] === '1' ? 1 : -1, P = (u, h, d) => (wzdluz ? m.at(s + u, t + n * d, y + h) : m.at(s + n * d, t + u, y + h)), [nx, nz] = wzdluz ? m.f.across(s) : m.f.along(s), N = [nx * n, 0, nz * n];
  const B = (u0, u1, y0, y1, d0, d1, c, k = K.plain, a = 0) => { const [e, f] = [n * d0, n * d1].sort((p, q) => p - q), o = [y + y0, y + y1, c, k, a, { bottom: true }]; return wzdluz ? m.box(s + u0, s + u1, t + e, t + f, ...o) : m.box(s + e, s + f, t + u0, t + u1, ...o); };
  const pret = (a, b, r, c = STAL, k = K.steel, b2 = 8) => m.bar(P(...a), P(...b), r, c, k, b2);
  const krag = (u, h, d, r, c, k = K.plain, a = 0, b2 = 14) => { const p = (i) => P(u + Math.cos((i / b2) * 6.28319) * r, h + Math.sin((i / b2) * 6.28319) * r, d), uv = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (let i = 1; i < b2 - 1; i += 2) m.quad([p(0), p(i), p(i + 1), p(i + 2)], N, c, uv, k, a); };
  const guzik = (u, h, d0, d1, r, c, k = K.steel, a = 0) => { pret([u, h, d0], [u, h, d1], r, c, k, 14); krag(u, h, d1, r, c, k, a); };
  return { B, pret, krag, guzik };
}
// Drzwi służbowe w stalowej ościeżnicy, jedno lub dwoje skrzydeł; (s, t) środek na ścianie, w szerokość z ościeżnicą, żółte żebrowane skrzydło z metro-build.js.
export function drzwiSluzbowe(m, pr, tabliczka, s, t, side, y, w, zolty) {
  const { B, pret, guzik } = przy(m, s, t, y, side), a = w / 2, H = 2.15, dwoje = w > 1.4, R = 0.055, n = side[1] === '1' ? 1 : -1;
  for (const q of [-1, 1]) B(Math.min(q * a, q * (a - R)), Math.max(q * a, q * (a - R)), 0, H, -0.03, 0.075, RAMA, K.steel); B(-a, a, H - R, H, -0.03, 0.075, RAMA, K.steel); B(-a + R, a - R, 0, 0.015, -0.03, 0.085, 0x7d8285, K.steel);
  for (const q of dwoje ? [-1, 1] : [1]) { // q: strona zawiasów
    const [u0, u1] = dwoje ? [q < 0 ? -a + R + 0.004 : 0.004, q < 0 ? -0.004 : a - R - 0.004] : [-a + R + 0.004, a - R - 0.004], z = q > 0 ? u1 : u0, k = q > 0 ? u0 : u1, c = (u0 + u1) / 2;
    B(u0, u1, 0.018, H - R - 0.004, -0.02, 0.03, zolty, K.ribs, 1); B(u0 + 0.02, u1 - 0.02, 0.03, 0.27, 0.03, 0.034, STAL, K.steel); for (const u of [u0 + 0.045, u1 - 0.045]) for (const h of [0.055, 0.245]) guzik(u, h, 0.034, 0.037, 0.007, 0x7a7f82); // blacha od kopania
    for (const h of [0.28, 1.05, 1.86]) { pret([z + q * 0.002, h - 0.055, 0.04], [z + q * 0.002, h + 0.055, 0.04], 0.012, JASNA); pret([z + q * 0.002, h - 0.003, 0.04], [z + q * 0.002, h + 0.003, 0.04], 0.0135, 0x4a4f52); } // zawiasy
    B(c - 0.13, c + 0.13, 1.965, 2.03, 0.03, 0.085, 0x3f4447, K.steel); pret([c, 1.998, 0.085], [c + q * 0.2, 2.02, 0.17], 0.009, 0x6d7174); pret([c + q * 0.2, 2.02, 0.17], [c + q * 0.03, H - 0.03, 0.08], 0.009, 0x6d7174); // samozamykacz
    if (q > 0) { // skrzydło z klamką i kratką
      const e = k + 0.075; B(e - 0.022, e + 0.022, 0.93, 1.15, 0.03, 0.037, JASNA, K.steel); guzik(e, 1.09, 0.037, 0.05, 0.016, JASNA); pret([e, 1.09, 0.045], [e, 1.09, 0.085], 0.009, JASNA); pret([e - 0.008, 1.09, 0.083], [e + 0.125, 1.09, 0.083], 0.0095, JASNA); guzik(e, 0.985, 0.037, 0.043, 0.012, 0xb99a4a); B(e - 0.002, e + 0.002, 0.978, 0.992, 0.043, 0.0436, CIEN);
      B(c - 0.2, c + 0.2, 0.36, 0.62, 0.03, 0.032, CIEN); for (const [p, r, o, v] of [[-0.215, 0.215, 0.345, 0.365], [-0.215, 0.215, 0.615, 0.635], [-0.215, -0.195, 0.365, 0.615], [0.195, 0.215, 0.365, 0.615]]) B(c + p, c + r, o, v, 0.03, 0.044, RAMA, K.steel); for (let i = 0; i < 8; i++) B(c - 0.195, c + 0.195, 0.378 + i * 0.03, 0.395 + i * 0.03, 0.032, 0.041, 0x8c8f8c, K.steel);
      const h = 0.135, W = h * tabliczka[4], y1 = 1.56; B(c - W / 2 - 0.006, c + W / 2 + 0.006, y1 - h / 2 - 0.006, y1 + h / 2 + 0.006, 0.03, 0.035, JASNA, K.steel); pr.sign(tabliczka, side[0] === 't' ? s + c : s + n * 0.038, side[0] === 't' ? t + n * 0.038 : t + c, y + y1, side, h, 0.15);
    }
  }
  if (dwoje) B(-0.02, 0.02, 0.03, H - R - 0.01, 0.03, 0.036, 0xb58716, K.plain); // listwa przymykowa
}
// Kaseta przywołania windy: blacha na ścianie z nadrukiem, dwa przyciski z podświetlonym pierścieniem i zamek serwisowy. gora i dol: czy z tego poziomu winda tam jedzie.
export function kasetaWindy(m, pr, pole, s, t, side, y, gora, dol) {
  const { B, krag, guzik } = przy(m, s, t, y, side), n = side[1] === '1' ? 1 : -1, w = 0.13, h = w / pole[4], y0 = 1.13 - h / 2;
  B(-w / 2 - 0.012, w / 2 + 0.012, y0 - 0.012, y0 + h + 0.012, 0, 0.018, 0x4b5053, K.steel); B(-w / 2 - 0.004, w / 2 + 0.004, y0 - 0.004, y0 + h + 0.004, 0.018, 0.024, JASNA, K.steel); pr.sign(pole, side[0] === 't' ? s : s + n * 0.0262, side[0] === 't' ? t + n * 0.0262 : t, y + y0 + h / 2, side, h, 0.12);
  const guziki = [gora && 1, dol && -1].filter(Boolean); guziki.forEach((q, i) => { const v = y0 + h * 0.56 - (guziki.length > 1 ? (i - 0.5) * 0.074 : 0); guzik(0, v, 0.024, 0.031, 0.029, 0x5a5f62); krag(0, v, 0.0314, 0.0265, i ? 0xffe7b0 : 0xffd48a, K.glow, 0.75); guzik(0, v, 0.031, 0.037, 0.0215, JASNA); for (const [a, b] of [[0.011, 0.0], [0.0065, 0.0045], [0.002, 0.009]]) B(-a, a, v + q * b - 0.0022 - q * 0.003, v + q * b + 0.0022 - q * 0.003, 0.037, 0.0376, 0x1c2022); }); // strzałka z trzech wypukłych kresek
  guzik(0, y0 + h * 0.17, 0.024, 0.029, 0.011, 0xb99a4a); B(-0.0015, 0.0015, y0 + h * 0.17 - 0.006, y0 + h * 0.17 + 0.006, 0.029, 0.0294, CIEN); for (const u of [-1, 1]) for (const v of [y0 + 0.011, y0 + h - 0.011]) guzik(u * (w / 2 - 0.011), v, 0.0262, 0.0282, 0.0045, 0x7a7f82);
}
// Ławka: listwy z fazą na stalowych płaskownikach, stopy przykręcone do posadzki. Obrys i wysokość (0,45 m) jak bryła kolizji.
export function lawka(m, s, t, y, pol, g, drewno) {
  const n = Math.round((2 * g) / 0.115), k = (2 * g + 0.012) / n, f = 0.008, y1 = y + 0.45, y0 = y + 0.412, uv = [[0, 0], [1, 0], [1, 1], [0, 1]], [cx, cz] = m.f.across(s);
  for (let i = 0; i < n; i++) { // listwa z wierzchem węższym o fazę; odcień każdej trochę inny
    const a = t - g + i * k, b = a + k - 0.012, j = 0.88 + (((i * 7 + Math.round(Math.abs(s)) * 3) % 5) / 5) * 0.26, c = [16, 8, 0].reduce((v, q) => v | (Math.min(255, ((drewno >> q) & 255) * j) << q), 0), P = (S, T, h) => m.at(S, T, h), q = (p, N) => m.quad(p, N, c, uv, K.plain);
    q([P(s - pol + f, a + f, y1), P(s + pol - f, a + f, y1), P(s + pol - f, b - f, y1), P(s - pol + f, b - f, y1)], [0, 1, 0]);
    for (const [T, u, z] of [[a, a + f, -1], [b, b - f, 1]]) { q([P(s - pol, T, y1 - f), P(s + pol, T, y1 - f), P(s + pol - f, u, y1), P(s - pol + f, u, y1)], [cx * z * 0.707, 0.707, cz * z * 0.707]); m.wallS(T, s - pol, s + pol, y0, y1 - f, z, c); }
    for (const z of [-1, 1]) m.wallT(s + z * pol, a, b, y0, y1 - f, z, c); m.slab(s - pol, s + pol, a, b, y0, c, K.plain, 0, -1);
  }
  for (const d of [-pol + 0.22, pol - 0.22]) { const S = s + d, o = { bottom: true };
    m.box(S - 0.03, S + 0.03, t - g + 0.02, t + g - 0.02, y0 - 0.012, y0, STAL, K.steel, 0, o); for (const z of [-1, 1]) { const T = t + z * (g - 0.08); m.box(S - 0.03, S + 0.03, T - 0.006, T + 0.006, y + 0.008, y0 - 0.012, STAL, K.steel); m.box(S - 0.05, S + 0.05, T - 0.045, T + 0.045, y, y + 0.008, STAL, K.steel); for (const e of [-1, 1]) m.cyl(S + e * 0.035, T + 0.026, 0.009, y + 0.008, y + 0.017, 0x6d7174, K.steel, 0, 6, true); }
    m.box(S - 0.03, S + 0.03, t - g + 0.08, t + g - 0.08, y + 0.1, y + 0.112, STAL, K.steel, 0, o); // rozpórka przy ziemi
    for (let i = 0; i < n; i++) m.cyl(S, t - g + (i + 0.5) * k - 0.006, 0.008, y1 - 0.001, y1 + 0.0015, 0x8b8f91, K.steel, 0, 8, true); // łby śrub w listwach
  }
}
