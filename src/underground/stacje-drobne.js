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
