// Ściana Wschodnia (Rotunda i hotele: rondo.js): słupki szklanych fasad, żaluzje i barwne pola witryn (abstrakcyjne, bez marek).
import { STREET } from '../marszalkowska.js';
import { Carver } from './rzezbiarz.js';
import { FotoBuilder, fotoUv, fotoOn, LOOK } from '../../world/grafiki.js';
import { WIELKIE, BRANZE, CELLS, DOMY, hang } from '../../data/grafiki.js';

export function marszalkowska({ propMaterial, facadeMaterial, lampMaterial }) {
  const c = new Carver(STREET), g = new Carver(STREET), lm = new Carver(STREET), WHITE = 0xe8eae8;
  // Fronty domów towarowych: [od, do, płaszczyzna v, czy nadbudowa ma drugą kondygnację].
  const HUES = [0xc9d8d2, 0x7fa79c, 0xd7b65c, 0xb85a48, 0x4f7f92, 0xdfe3df, 0x2f3c40];
  const ADS = [[0xb3262b, 0xf1efe9, 0x7d1a1f], [0xeceae4, 0x23262a, 0xc4372f], [0x26292c, 0xe8e5dc, 0xb99b5a], [0xeceae4, 0x3e6f8f, 0xd9b04a], [0x2f5e57, 0xe9d9b8, 0xd4714a], [0xc9d8d2, 0xeceae4, 0x7fa79c]];
  // Zdjęcie na ścianie od ulicy (strona 'W'): od u0 do u1, przykrywa barwne pole rysowane kodem.
  const P = new FotoBuilder(), N = [-c.s, 0, c.c], foto = (name, u0, u1, y0, y1, v, glow) => P.quad([[u0, y0], [u1, y0], [u1, y1], [u0, y1]].map(([u, y]) => { const [x, z] = c.world(u, v); return [x, y, z]; }), N, fotoOn(fotoUv(name), y1 - y0 > 6 ? LOOK.SIATKA : LOOK.FOLIA, u0, y0), glow);
  let big = 0;
  let seed = 9; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [u0, u1, p, high] of [[-98.3, -1.3, -315.7, 0], [25.4, 128.7, -315.8, 1], [148.7, 231.6, -315.8, 1]]) {
    for (const [y0, y1, o] of [[5.2, 5.75, 0.35], [9.35, 9.55, 0.1], [13.35, 13.55, 0.1], [17.1, 17.75, 0.3]]) c.box(u0, u1, p - 0.1, p + o, y0, y1, WHITE, { bottom: true });
    const n = Math.round((u1 - u0) / 3); for (let i = 0; i <= n; i++) { const t = u0 + ((u1 - u0) * i) / n; c.box(t - 0.05, t + 0.05, p - 0.1, p + 0.14, 5.75, 17.1, 0xd4dad7); }
    const small = [], wide = []; // mała grafika nie może wystawać spod wielkiej planszy
    for (let i = 0; i < n; i++) if (rand() < 0.16) { const a = u0 + ((u1 - u0) * i) / n + 0.08, w = (u1 - u0) / n - 0.16, f = Math.floor(rand() * 3), h = 3.55, hue = HUES[Math.floor(rand() * HUES.length)]; small.push([a, a + w, () => { g.panel('W', p, a, a + w, 5.8 + f * 4, 5.8 + f * 4 + h, hue, null, 0.06); foto(hang(BRANZE, ...c.world(a, p), 5), a + w / 2 - (h - 0.1) / 3, a + w / 2 + (h - 0.1) / 3, 5.85 + f * 4, 5.75 + f * 4 + h, p + 0.075, 0.45); }]); }
    // Wielkoformatowe grafiki na szkle pięter: abstrakcyjne pola bez napisów, jak plansze na fasadach w 2025 r.
    for (let u = u0 + 5; u < u1 - 16; u += 17 + rand() * 9) { const ad = DOMY[big++] ?? hang(WIELKIE, ...c.world(u + 5, p), 6), [, , aw, ah] = CELLS[ad] ?? [0, 0, 1, 1], w = Math.min(10.6 * (aw / ah), 15.5, u1 - 0.6 - u) + 0.2 + rand() * 0, [bg, a1, a2] = ADS[Math.floor(rand() * ADS.length)], Y0 = 6.1, Y1 = 16.7, m = u + w * (0.3 + rand() * 0.4); g.panel('W', p, u, u + w, Y0, Y1, bg, null, 0.16); wide.push([u, u + w]); foto(ad, u, u + w, Y0, Y1, p + 0.19, 0.4); const k = rand(); for (const o of [0.17]) { if (k < 0.4) { g.face([[u, Y0, p + o], [m, Y0, p + o], [u, Y1 - 3, p + o]], a1, [0, 0, 1]); g.face([[u + w, Y1, p + o], [m, Y1, p + o], [u + w, Y0 + 4, p + o]], a2, [0, 0, 1]); } else if (k < 0.7) { const D = Array.from({ length: 28 }, (_, i) => [m + Math.cos(i * 0.2244) * w * 0.27, 11.8 + Math.sin(i * 0.2244) * w * 0.27, p + o]); g.face(D, a1, [0, 0, 1]); g.panel('W', p, u, u + w, Y0, Y0 + 1.7, a2, null, o); } else for (let i = 0; i < 3; i++) g.panel('W', p, u + w * (0.12 + i * 0.28), u + w * (0.32 + i * 0.28), Y0 + 1.4, Y0 + 4.6 + i * 2.1, i % 2 ? a1 : a2, null, o); } }
    for (const [a, b, draw] of small) if (!wide.some(([q, r]) => a < r + 0.3 && b > q - 0.3)) draw();
    for (let t = u0 + 4; t < u1 - 4; t += 0.6) c.box(t - 0.09, t + 0.09, -321.95, -321.35, 17.75, high ? 23.4 : 20.4, 0xa39a8c);
    // Podcień: sufit z metalowych lameli, liniowe oprawy i ciemny pas płyt przy krawędzi.
    for (let v = -321.7; v < p - 0.35; v += 0.2) c.box(u0 + 0.2, u1 - 0.2, v, v + 0.1, 5.36, 5.47, 0x9a9f9f, { bottom: true });
    for (let t = u0 + 2.4; t < u1 - 2; t += 4.5) for (const v of [-320.2, -317.4]) lm.box(t - 0.75, t + 0.75, v - 0.07, v + 0.07, 5.3, 5.38, [2.5, 2.5, 2.5], { bottom: true });
    if (u0 !== 148.7) { const e = u0 > 0 ? 231.6 : u1; c.face([[u0, 0.012, p - 0.3], [e, 0.012, p - 0.3], [e, 0.012, p + 0.3], [u0, 0.012, p + 0.3]], 0x5a5a5a, [0, 1, 0]); }
    if (high) c.box(u0 + 3.5, u1 - 3.5, -321.95, -321.4, 20.35, 20.6, 0x3c3833);
  }
  for (let v = -339.5; v < -317.7; v += 0.2) c.box(128.9, 148.5, v, v + 0.1, 5.36, 5.47, 0x9a9f9f, { bottom: true }); // przejście między domami
  for (let v = -338; v < -318; v += 4.5) for (const t of [131.5, 138.7, 146]) lm.box(t - 0.75, t + 0.75, v - 0.07, v + 0.07, 5.3, 5.38, [2.5, 2.5, 2.5], { bottom: true });
  // Centrum Marszałkowska: jasna podsufitka nad podcieniem narożnika przy Świętokrzyskiej, z rzędami opraw.
  for (const [a, b, v0, v1] of [[-269.7, -246, -332.3, -315.5], [-246, -214, -320.4, -315.5]]) { c.box(a, b, v0, v1, 6.3, 6.38, 0xb9bbb6, { bottom: true }); for (let t = a + 1.6; t < b - 0.6; t += 3.2) { c.box(t - 1.63, t - 1.57, v0, v1, 6.27, 6.31, 0x6c706d, { bottom: true }); for (let v = v0 + 1.6; v < v1 - 0.6; v += 3.2) lm.box(t - 0.5, t + 0.5, v - 0.06, v + 0.06, 6.25, 6.3, [2.5, 2.4, 2.2], { bottom: true }); } }
  // Marszałkowska 124: zielone szprosy między granitowymi pilastrami i głębokie pilastry.
  { const u0 = -176.2, u1 = -117.4, n = 19, b = (u1 - u0) / n, G = 0x2f5a48; for (let i = 0; i <= n; i++) c.box(u0 + i * b - 0.38, u0 + i * b + 0.38, -321.7, -321.12, 13, 34, 0x755b51); for (let i = 0; i < n; i++) for (const k of [0.36, 0.5, 0.64]) c.box(u0 + (i + k) * b - 0.035, u0 + (i + k) * b + 0.035, -321.6, -321.45, 13.1, 33.9, G); c.box(u0 - 0.2, u1 + 0.2, -322, -320.95, 33.9, 34.7, 0x70574e, { bottom: true }); c.box(u0 - 0.2, u1 + 0.2, -321.9, -320.2, 9.6, 10, 0x7b625a, { bottom: true }); }
  return [c.mesh(propMaterial), g.mesh(facadeMaterial, { cast: false }), lm.mesh(lampMaterial, { cast: false }), P.mesh('grafiki Domów Centrum', 700)];
}
