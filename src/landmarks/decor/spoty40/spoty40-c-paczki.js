// Automat na paczki (24): stary moduł OutPost położony na paletach, jego daszek jako niski pad, kartony i wózek paletowy. Wymiary: ../../spoty40/c.js, wygląd szafy jak w world/paczkomat.js.
import { AUTOMAT } from '../../spoty40/c.js';
import { los, tuba, faz, rama, plytka, pierscien, sruba, wstega, krzywa } from './spoty40-a-narzedzia.js';
import { stojak } from './spoty40-a-warsztat.js';
import { paleta, karton } from './spoty40-c-narzedzia.js';
import { Druk, POLE, numer } from './spoty40-c-druk.js';

const CZERN = 0x26282b, ZOLTY = 0xf0b71a, DRZWI = [0xbfc3c6, 0xb6babd, 0xc4c7c9], GORA = [0, 1, 0];
// Skrytki od góry szafy (po położeniu: od −u); 0 = panel z ekranem.
const MODULY = [[0.2, 0.3, 0, 0.2, 0.2, 0.3], [0.41, 0.1, 0.1, 0.2, 0.2, 0.41, 0.41]], PANEL = 0.6;

export const PACZKI_RYSUNKI = {
  automat(q, d, p, m) {
    const D = new Druk(), { L, g: G, y0, h } = AUTOMAT, DL = L * 2 + 0.05, F = rama([0, 0, G], [0, 1, 0], [1, 0, 0]); for (const u of [-1.42, 0, 1.42]) paleta(d, q.sub(u, 0), 240 + u * 7); let nr = 0;
    MODULY.forEach((K, k) => {
      const u0 = -DL / 2 + k * (L + 0.05), u1 = u0 + L; m.as = 'lakier'; faz(m, u0, u1, -G, G - 0.012, y0, h, CZERN, { r: 0.008, top: k ? ZOLTY : CZERN, spod: true });
      // Listwy na krawędziach: po nich się ślizga, więc farba zeszła do blachy.
      m.as = 'stal'; for (const s of [-1, 1]) { const v = s < 0 ? -G : G - 0.012; m.face([[u0 + 0.004, h + 0.0012, v - s * 0.03], [u1 - 0.004, h + 0.0012, v - s * 0.03], [u1 - 0.004, h + 0.0012, v + s * 0.002], [u0 + 0.004, h + 0.0012, v + s * 0.002]], 0xb4babc, GORA); m.face([[u0 + 0.004, h - 0.022, v + s * 0.002], [u1 - 0.004, h - 0.022, v + s * 0.002], [u1 - 0.004, h + 0.0012, v + s * 0.002], [u0 + 0.004, h + 0.0012, v + s * 0.002]], 0x9ca3a5, [0, 0, s]); }
      for (let i = 0; i < 7; i++) { const a = u0 + 0.1 + los(i * 3 + k * 40) * (L - 0.6), v = (los(i + k * 9) - 0.5) * 0.44, l = 0.18 + 0.3 * los(i + 77), e = (los(i + 12) - 0.5) * 0.08; m.face([[a, h + 0.0009, v], [a + l, h + 0.0009, v + e], [a + l, h + 0.0009, v + e + 0.004], [a, h + 0.0009, v + 0.006]], 0xa9b0b2, GORA); } // rysy od wózka i desek
      let b = u0 + 0.09; const a0 = y0 + 0.012, a1 = h - 0.026;
      K.forEach((s0, i) => {
        const s = s0 || PANEL, e = b + s, n = nr; if (!s0) { m.as = 'plastik'; plytka(m, F, [[a0, b + 0.004], [a1, b + 0.004], [a1, e - 0.004], [a0, e - 0.004]], -0.012, 0.002, 0x24272b); D.na(q, F, (a0 + a1) / 2, (b + e) / 2, a1 - a0 - 0.012, s - 0.02, 0, POLE.ekran, 0.0028); m.as = 'plastik'; for (const [x0, x1, y] of [[a0 + 0.03, a1 - 0.03, b + 0.083], [a0 + 0.03, a1 - 0.03, b + 0.365]]) plytka(m, F, [[x0, y - 0.007], [x1, y - 0.007], [x1, y + 0.007], [x0, y + 0.007]], 0.002, 0.014, 0x111315); b = e; return; }
        nr++; const otwarta = (k === 0 && i === 1) || (k === 1 && i === 5);
        if (!otwarta) { m.as = 'lakier'; plytka(m, F, [[a0, b + 0.003], [a1, b + 0.003], [a1, e - 0.003], [a0, e - 0.003]], -0.012, 0.004, DRZWI[(i + k) % 3], { bok: 0x8d9295 }); D.na(q, F, a0 + 0.036, b + 0.026, 0.044, 0.03, 0, numer(n), 0.0052); m.as = 'stal'; pierscien(m, rama([(b + e) / 2, a1 - 0.03, G + 0.0052], [0, 1, 0], [1, 0, 0]), 0, 0.0095, 0, 0x8b9194, 7); if (s > 0.35) { m.as = 'lakier'; m.face([[a0 + 0.1, b + 0.09], [a0 + 0.103, b + 0.09], [a0 + 0.17, b + 0.28], [a0 + 0.162, b + 0.28]].map(([x, y]) => F(x, y, 0.0048)), 0x7f8588, F.n); } } else {
          // Otwarta skrytka: ciemne wnętrze, drzwiczki opadły na bok, w środku została paczka.
          const w = (x, y, z) => [y, x, G - z], A = [[a0, b + 0.006], [a1, b + 0.006], [a1, e - 0.006], [a0, e - 0.006]]; m.as = 'blacha'; m.face(A.map(([x, y]) => w(x, y, 0.0119)), 0x0d0e10, F.n);
          m.as = 'lakier'; const H = 0.32, y1 = 0.02, v1 = G + Math.sqrt(H * H - (a0 - y1) ** 2), P = [[b + 0.003, a0, G + 0.004], [e - 0.003, a0, G + 0.004], [e - 0.003, y1, v1], [b + 0.003, y1, v1]]; m.face(P, 0xa9adb0, [0, 0.8, 0.6]); m.face(P.map(([x, y, z]) => [x, y - 0.008, z - 0.004]), DRZWI[1], [0, -0.8, -0.6]); for (const x of [b + 0.003, e - 0.003]) m.face([[x, a0, G + 0.004], [x, y1, v1], [x, y1 - 0.008, v1 - 0.004], [x, a0 - 0.008, G]], 0x8d9295, [x === b + 0.003 ? -1 : 1, 0, 0]); m.as = 'stal'; for (const x of [b + 0.04, e - 0.04]) tuba(m, [[x - 0.02, a0 - 0.002, G + 0.006, 0.006], [x + 0.02, a0 - 0.002, G + 0.006, 0.006]], 6, 0x9ca3a5);
          const c = (b + e) / 2; karton(m.sub(c - 0.01, G - 0.06, 8), q.sub(c - 0.01, G - 0.06, 8), D, s * 0.62, 0.2, 0.17, null, { y: a0 + 0.004 }); }
        b = e; });
      // Zamek i zawiasy modułu, opaski transportowe.
      m.as = 'plastik'; for (const u of [u0 + 0.36, u1 - 0.42]) { wstega(m, [[u, y0 - 0.02, G + 0.008], [u, h + 0.003, G + 0.004], [u, h + 0.003, -G - 0.004], [u, y0 - 0.02, -G - 0.004]], 0.016, [1, 0, 0], 0x2f6fb0); m.as = 'stal'; m.box(u - 0.014, u + 0.014, G + 0.006, G + 0.012, h - 0.1, h - 0.06, 0xa9b0b2); m.as = 'plastik'; } });
    // Góra leżącej szafy: duże logo na boku pierwszego modułu, naklejki na drugim.
    D.na(q, rama([0, h, 0]), -DL / 2 + L * 0.5, -0.01, 1.72, 0.365, 0, POLE.outpost); D.na(q, rama([0, h, 0]), DL / 2 - L * 0.42, -0.12, 0.3, 0.112, 0.06, POLE.gora);
    // Spód szafy z nóżkami i uciętym zasilaniem.
    { const u = DL / 2; m.as = 'ocynk'; m.face([[u + 0.001, y0 + 0.01, -G + 0.02], [u + 0.001, y0 + 0.01, G - 0.03], [u + 0.001, h - 0.03, G - 0.03], [u + 0.001, h - 0.03, -G + 0.02]], 0x9aa1a4, [1, 0, 0]); for (const v of [-0.22, 0.2]) for (const y of [y0 + 0.07, h - 0.09]) tuba(m, [[u, y, v, 0.012], [u + 0.035, y, v, 0.012], [u + 0.035, y, v, 0.032], [u + 0.045, y, v, 0.032]], 10, 0x8b9194, { kap: [null, 0x6f7679] }); m.as = 'guma'; tuba(m, [[u, y0 + 0.2, -0.02, 0.03], [u + 0.012, y0 + 0.2, -0.02, 0.022]], 10, 0x17191a, { kap: [null, 0x17191a] }); tuba(m, krzywa([[u + 0.01, y0 + 0.2, -0.02], [u + 0.14, y0 + 0.14, -0.06], [u + 0.2, 0.012, -0.22], [u + 0.05, 0.012, -0.52], [u - 0.4, 0.012, -0.72]], 4, 0.011), 6, 0x1b1d1f, { kap: [null, 0xb9762f] }); }
    return [D.siatka('automat')];
  },
  // Daszek automatu na dwóch warstwach palet.
  daszek(q, d, p, m) {
    const U = AUTOMAT.pad, h = AUTOMAT.padH; for (const u of [-0.605, 0.605]) for (const y of [0, 0.144]) paleta(d, q.sub(u, 0.01 * (y ? 1 : -1), y ? 1.2 : -0.8, y), 260 + u * 9 + y * 50);
    m.as = 'lakier'; faz(m, -U, U, -0.37, 0.37, 0.288, h, CZERN, { r: 0.008, spod: true, top: 0x34373b }); m.as = 'blacha'; m.face([[-U + 0.06, h + 0.001, -0.31], [U - 0.06, h + 0.001, -0.31], [U - 0.06, h + 0.001, 0.31], [-U + 0.06, h + 0.001, 0.31]], 0x4a4f54, GORA); for (let i = 1; i < 6; i++) { const u = -U + (2 * U * i) / 6; m.box(u - 0.008, u + 0.008, -0.31, 0.31, h, h + 0.004, 0x5b6166); } // blacha z przetłoczeniami
    m.as = 'stal'; for (const s of [-1, 1]) { m.face([[-U, h + 0.0012, s * 0.338], [U, h + 0.0012, s * 0.338], [U, h + 0.0012, s * 0.372], [-U, h + 0.0012, s * 0.372]], 0xb4babc, GORA); for (let i = 0; i < 6; i++) sruba(m, [-U + 0.12 + i * ((2 * U - 0.24) / 5), h + 0.0012, s * 0.33], GORA, 0.007, 0x7c8386, { pod: false, h: 0.002 }); }
    m.as = 'lakier'; for (const s of [-1, 1]) { const o = s < 0 ? [[U - 0.03, h - 0.004, -0.3712], [-U + 0.03, h - 0.004, -0.3712], [-U + 0.03, 0.293, -0.3712], [U - 0.03, 0.293, -0.3712]] : [[-U + 0.03, h - 0.004, 0.3712], [U - 0.03, h - 0.004, 0.3712], [U - 0.03, 0.293, 0.3712], [-U + 0.03, 0.293, 0.3712]]; m.face(o, ZOLTY, [0, 0, s]); }
    m.as = 'plastik'; tuba(m, krzywa([[U - 0.02, 0.3, 0.2], [U + 0.06, 0.2, 0.24], [U + 0.1, 0.012, 0.32], [U + 0.3, 0.01, 0.2]], 3, 0.005), 5, 0xd8d6cf); return [];
  },
  // Paleta z kartonami na wózku i kilka paczek luzem.
  kartony(q, d, p, m) {
    const D = new Druk(), Y = 0.09, y = Y + 0.144; paleta(d, q.sub(0, 0, 0, Y), 280);
    const S = [[-0.38, -0.19, 0.4, 0.36, 0.3], [0.04, -0.2, 0.42, 0.36, 0.3], [0.42, -0.17, 0.32, 0.4, 0.26], [-0.34, 0.2, 0.48, 0.36, 0.3], [0.16, 0.2, 0.46, 0.36, 0.3], [-0.3, -0.16, 0.5, 0.36, 0.24, 0.3], [0.14, 0.17, 0.36, 0.3, 0.2, 0.3]]; S.forEach(([a, b, w, g, h, dy = 0], i) => { const r = (los(i * 3) - 0.5) * 7; karton(m.sub(a, b, r), q.sub(a, b, r), D, w, g, h, i % 3 === 1 ? POLE.gora : POLE.etykieta, { y: y + dy, barwa: [0xb58c5a, 0xa97f4e, 0xbd9766][i % 3] }); });
    m.as = 'plastik'; for (const s of [-1, 1]) wstega(m, [[-0.62, y + 0.02, s * 0.4], [0.61, y + 0.02, s * 0.4], [0.6, y + 0.13, s * 0.385]], 0.05, GORA, 0xcfd6d8); // resztka folii
    for (const [a, b, r, w, g, h, e] of [[1.5, -0.3, 24, 0.36, 0.28, 0.22, 0], [1.35, 0.24, -12, 0.3, 0.24, 0.16, 1]]) karton(m.sub(a, b, r), q.sub(a, b, r), D, w, g, h, e ? POLE.gora : POLE.etykieta); return [D.siatka('kartony')];
  },
  tablicaAutomatu(q, d, p, m) { const D = new Druk(); stojak(m, q, D, 1.1, 0.6, 1.36, POLE.urlop); return [D.siatka('tablica')]; },
};
