// Ściana Wschodnia (Rotunda i hotele: rondo.js): słupki szklanych fasad, żaluzje i barwne pola witryn (abstrakcyjne, bez marek).
import { STREET } from '../marszalkowska.js';
import { Carver } from './rzezbiarz.js';
import { FotoBuilder, fotoUv, fotoOn, fotoCrop, LOOK } from '../../world/grafiki.js';
import { PLANSZE, BOK, SZYLDY, EKRANY_DC } from '../../data/domy-centrum.js';
import { mat } from '../../world/przedmioty.js';

export function marszalkowska({ propMaterial, facadeMaterial, lampMaterial }) {
  const c = new Carver({ ...STREET, as: 'lakier' }), g = new Carver(STREET), lm = new Carver(STREET), WHITE = 0xe8eae8;
  // Fronty domów towarowych: [od, do, płaszczyzna v, czy nadbudowa ma drugą kondygnację].
  // Zdjęcie na ścianie od ulicy (strona 'W') od u0 do u1; bok() to samo na ścianie zwróconej na południe (d = 1) albo na północ (d = −1).
  const P = new FotoBuilder(), at = (pts) => pts.map(([u, y, v]) => { const [x, z] = c.world(u, v); return [x, y, z]; });
  const foto = (F, u0, u1, y0, y1, v, glow, look = LOOK.FOLIA) => P.quad(at([[u0, y0, v], [u1, y0, v], [u1, y1, v], [u0, y1, v]]), [-c.s, 0, c.c], fotoOn(F, look, u0, y0), glow);
  const bok = (F, u, v0, v1, y0, y1, d, glow, look = LOOK.FOLIA) => { const [a, b] = d > 0 ? [v1, v0] : [v0, v1]; P.quad(at([[u, y0, a], [u, y0, b], [u, y1, b], [u, y1, a]]), [c.c * d, 0, c.s * d], fotoOn(F, look, u, a), glow); };
  // Domy Centrum: plansze, szyldy i ekrany tylko najemców z tego samego budynku (spis: data/domy-centrum.js, sprawdza go domy-test.mjs).
  for (const [, , ad, u0, u1] of PLANSZE) { g.panel('W', -315.8, u0 - 0.06, u1 + 0.06, 6.04, 16.76, 0x3c4144, null, 0.17); foto(fotoUv(ad), u0, u1, 6.1, 16.7, -315.6, 0.4, LOOK.SIATKA); }
  for (const [, , ad, v0, v1] of BOK) { c.box(231.7, 231.98, v0 - 0.06, v1 + 0.06, 6.04, 16.76, 0x3c4144); bok(fotoUv(ad), 232, v0, v1, 6.1, 16.7, 1, 0.4, LOOK.SIATKA); }
  for (const [, , zn, where, t, y, v, w] of SZYLDY) {
    const h = w / 4; if (where === 'front') { c.box(t - w / 2, t + w / 2, v - 0.16, v, y, y + h, 0x2b2e30, { bottom: true }); foto(fotoUv(zn), t - w / 2, t + w / 2, y, y + h, v + 0.012, 0.75); }
    else { c.box(t - 0.07, t + 0.07, v - w / 2, v + w / 2, y, y + h, 0x2b2e30, { bottom: true }); for (const s of [-1, 1]) { bok(fotoUv(zn), t + s * 0.08, v - w / 2 + 0.02, v + w / 2 - 0.02, y + 0.02, y + h - 0.02, s, 0.9); c.box(t - 0.02, t + 0.02, v + s * w * 0.36 - 0.02, v + s * w * 0.36 + 0.02, y + h, 5.4, 0x6c706d); } } // semafor pod sufitem podcienia
  }
  for (const [, , ad, u, v] of EKRANY_DC) { c.box(u - 0.72, u + 0.72, v - 0.09, v, 3.16, 5.1, 0x16181a, { bottom: true }); for (const s of [-0.5, 0.5]) c.box(u + s - 0.025, u + s + 0.025, v - 0.07, v - 0.02, 5.1, 5.4, 0x6c706d); foto(fotoCrop(ad, 0.74, 0.5), u - 0.67, u + 0.67, 3.22, 5.03, v + 0.012, 1.1, LOOK.EKRAN); }
  for (const [u0, u1, p, high] of [[-98.3, -1.3, -315.7, 0], [25.4, 128.7, -315.8, 1], [148.7, 231.6, -315.8, 1]]) {
    // Stalowoszare gzymsy z kilku warstw i balustrada na krawędzi dachu (zdjęcia z 2025–2026).
    for (const [y0, y1, o, k] of [[5.2, 5.5, 0.30, 0x737d81], [5.5, 5.7, 0.42, 0x9aa4a8], [17.15, 17.45, 0.22, 0x737d81], [17.45, 17.62, 0.36, 0x8f999d], [17.62, 18.0, 0.50, 0xa6afb3]]) c.box(u0, u1, p - 0.1, p + o, y0, y1, k, { bottom: true });
    for (const y of [18.12, 18.95]) c.box(u0, u1, p + 0.32, p + 0.37, y, y + 0.05, 0x7d878b); for (let t = u0 + 0.1; t < u1; t += 0.45) c.box(t - 0.02, t + 0.02, p + 0.33, p + 0.36, 18, 18.95, 0x7d878b);
    for (let t = u0 + 4; t < u1 - 4; t += 0.6) c.box(t - 0.09, t + 0.09, -321.95, -321.35, 17.75, high ? 23.4 : 20.4, mat('tynk', 0xa39a8c));
    // Podcień: sufit z metalowych lameli, liniowe oprawy i ciemny pas płyt przy krawędzi.
    for (let v = -321.7; v < p - 0.35; v += 0.2) c.box(u0 + 0.2, u1 - 0.2, v, v + 0.1, 5.36, 5.47, 0xc6cac9, { bottom: true });
    for (let t = u0 + 2.4; t < u1 - 2; t += 4.5) for (const v of [-320.2, -317.4]) lm.box(t - 0.75, t + 0.75, v - 0.07, v + 0.07, 5.3, 5.38, [2.5, 2.5, 2.5], { bottom: true });
    if (u0 !== 148.7) { const e = u0 > 0 ? 231.6 : u1; c.face([[u0, 0.012, p - 0.3], [e, 0.012, p - 0.3], [e, 0.012, p + 0.3], [u0, 0.012, p + 0.3]], mat('granit', 0x5a5a5a), [0, 1, 0]); }
    if (high) c.box(u0 + 3.5, u1 - 3.5, -321.95, -321.4, 20.35, 20.6, 0x3c3833);
  }
  // Cofnięty parter: aluminiowe słupki nad witrynami, a między lokalami także cokół i pas na wysokości szyldów. Wolne odcinki [od, do] odpowiadają lokalom z city.json.
  for (const [u0, u1, v0, v1, gaps] of [[-94, -1.6, -321.43, -321.8, [[-64.2, -62.8], [-46.4, -42.6], [-30.7, -24.7], [-13.9, -1.6]]], [30, 128.4, -321.91, -321.91, [[71.7, 80.8], [99.2, 108.8]]], [149, 230.2, -321.91, -321.91, [[149, 164.8], [183.2, 207.3], [225.7, 230.2]]]]) {
    const V = (u) => v0 + ((v1 - v0) * (u - u0)) / (u1 - u0), n = Math.round((u1 - u0) / 3), ALU = mat('stal', 0xaab0af), DARK = 0x565d5f;
    for (let i = 0; i <= n; i++) { const t = u0 + ((u1 - u0) * i) / n, v = V(t); if (v0 !== v1 && t < -81) continue; c.box(t - 0.06, t + 0.06, v - 0.1, v + 0.26, 4.24, 5.36, ALU); }
    for (let i = 0; i < n; i++) { const a = u0 + ((u1 - u0) * i) / n, b = u0 + ((u1 - u0) * (i + 1)) / n, v = V((a + b) / 2); if (v0 !== v1 && a < -81) continue; c.box(a, b, v - 0.1, v + 0.2, 5.2, 5.36, ALU, { bottom: true }); }
    for (const [a, b] of gaps) { const v = V((a + b) / 2), m = Math.max(1, Math.round((b - a) / 2.4)); c.box(a, b, v - 0.1, v + 0.24, 0, 0.32, DARK); c.box(a, b, v - 0.1, v + 0.30, 3.66, 4.16, DARK, { bottom: true }); c.box(a, b, v - 0.1, v + 0.17, 2.5, 2.57, ALU, { bottom: true });
      for (let i = 0; i <= m; i++) { const t = a + ((b - a) * i) / m; c.box(t - 0.06, t + 0.06, v - 0.1, v + 0.22, 0.32, 3.66, ALU); } }
  }
  for (let v = -339.5; v < -317.7; v += 0.2) c.box(128.9, 148.5, v, v + 0.1, 5.36, 5.47, 0xc6cac9, { bottom: true }); // przejście między domami
  for (let v = -338; v < -318; v += 4.5) for (const t of [131.5, 138.7, 146]) lm.box(t - 0.75, t + 0.75, v - 0.07, v + 0.07, 5.3, 5.38, [2.5, 2.5, 2.5], { bottom: true });
  // Centrum Marszałkowska: jasna podsufitka nad podcieniem narożnika przy Świętokrzyskiej, z rzędami opraw.
  for (const [a, b, v0, v1] of [[-269.7, -246, -332.3, -315.5], [-246, -214, -320.4, -315.5]]) { c.box(a, b, v0, v1, 6.3, 6.38, 0xb9bbb6, { bottom: true }); for (let t = a + 1.6; t < b - 0.6; t += 3.2) { c.box(t - 1.63, t - 1.57, v0, v1, 6.27, 6.31, 0x6c706d, { bottom: true }); for (let v = v0 + 1.6; v < v1 - 0.6; v += 3.2) lm.box(t - 0.5, t + 0.5, v - 0.06, v + 0.06, 6.25, 6.3, [2.5, 2.4, 2.2], { bottom: true }); } }
  // Marszałkowska 124: zielone szprosy między granitowymi pilastrami i głębokie pilastry.
  { const u0 = -176.2, u1 = -117.4, n = 19, b = (u1 - u0) / n, G = 0x2f5a48; for (let i = 0; i <= n; i++) c.box(u0 + i * b - 0.38, u0 + i * b + 0.38, -321.7, -321.12, 13, 34, mat('granit', 0x755b51)); for (let i = 0; i < n; i++) for (const k of [0.36, 0.5, 0.64]) c.box(u0 + (i + k) * b - 0.035, u0 + (i + k) * b + 0.035, -321.6, -321.45, 13.1, 33.9, G); c.box(u0 - 0.2, u1 + 0.2, -322, -320.95, 33.9, 34.7, 0x70574e, { bottom: true }); c.box(u0 + 0.72, u1 - 0.74, -321.9, -320.2, 9.6, 10, 0x7b625a, { bottom: true }); }
  return [c.mesh(propMaterial), g.mesh(facadeMaterial, { cast: false }), lm.mesh(lampMaterial, { cast: false }), P.mesh('grafiki Domów Centrum', 700)];
}
