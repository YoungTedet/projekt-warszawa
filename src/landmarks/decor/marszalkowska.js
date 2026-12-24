// Ściana Wschodnia i rondo: łamany dach Rotundy, słupki szklanych fasad, żaluzje i barwne pola witryn (abstrakcyjne, bez marek).
import { STREET, ROTUNDA } from '../marszalkowska.js';
import { Carver } from './rzezbiarz.js';

export function marszalkowska({ propMaterial, facadeMaterial, lampMaterial }) {
  const c = new Carver(STREET), g = new Carver(STREET), lm = new Carver(STREET), WHITE = 0xe8eae8, STEEL = 0xb6bcba;
  { // Rotunda: 24 fałdy z blachy, zygzak na okapie, wygasający przy pierścieniu środkowym
    const { u, v, r, glass, eave, top, hub } = ROTUNDA, N = 48, P = (rad, i, y) => { const a = (i / N) * Math.PI * 2; return [u + Math.cos(a) * rad, y, v + Math.sin(a) * rad]; };
    for (let i = 0; i < N; i++) {
      const y = (k) => (k % 2 ? top : eave + 0.1), m = ((i + 0.5) / N) * Math.PI * 2, o = [Math.cos(m), 0, Math.sin(m)], shade = i % 2 ? 0xe3e6e5 : 0xced3d2;
      const a = P(r, i, y(i)), b = P(r, i + 1, y(i + 1)), d = P(hub, i + 1, top - 0.6), e = P(hub, i, top - 0.6);
      c.face([a, b, d], shade, [0, 1, 0]); c.face([a, d, e], shade, [0, 1, 0]); // wierzch
      c.face([a, b, d], 0x9ea4a3, [0, -1, 0]); c.face([a, d, e], 0x9ea4a3, [0, -1, 0]); // spód
      c.face([P(r + 0.02, i, y(i) - 0.35), P(r + 0.02, i + 1, y(i + 1) - 0.35), P(r + 0.02, i + 1, y(i + 1)), P(r + 0.02, i, y(i))], WHITE, o);
      c.face([P(glass + 0.02, i, eave), P(glass + 0.02, i + 1, eave), P(glass + 0.02, i + 1, y(i + 1) - 0.1), P(glass + 0.02, i, y(i) - 0.1)], 0x6f8480, o); // szkło pod fałdami
      const s = P(glass + 0.1, i, 0); c.box(s[0] - 0.07, s[0] + 0.07, s[2] - 0.07, s[2] + 0.07, 0, eave, STEEL);
    }
    c.lathe(u, v, [[glass + 0.12, 4.3], [glass + 0.3, 4.32], [glass + 0.3, 4.75], [glass + 0.12, 4.78]], 48, WHITE);
  }
  // Fronty domów towarowych: [od, do, płaszczyzna v, czy nadbudowa ma drugą kondygnację].
  const HUES = [0xc9d8d2, 0x7fa79c, 0xd7b65c, 0xb85a48, 0x4f7f92, 0xdfe3df, 0x2f3c40];
  let seed = 9; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [u0, u1, p, high] of [[-98.3, -1.3, -315.7, 0], [25.4, 128.7, -315.8, 1], [148.7, 231.6, -315.8, 1]]) {
    for (const [y0, y1, o] of [[5.2, 5.75, 0.35], [9.35, 9.55, 0.1], [13.35, 13.55, 0.1], [17.1, 17.75, 0.3]]) c.box(u0, u1, p - 0.1, p + o, y0, y1, WHITE, { bottom: true });
    const n = Math.round((u1 - u0) / 3); for (let i = 0; i <= n; i++) { const t = u0 + ((u1 - u0) * i) / n; c.box(t - 0.05, t + 0.05, p - 0.1, p + 0.14, 5.75, 17.1, 0xd4dad7); }
    for (let i = 0; i < n; i++) if (rand() < 0.16) { const a = u0 + ((u1 - u0) * i) / n + 0.08, w = (u1 - u0) / n - 0.16, f = Math.floor(rand() * 3), h = 3.55; g.panel('W', p, a, a + w, 5.8 + f * 4, 5.8 + f * 4 + h, HUES[Math.floor(rand() * HUES.length)], null, 0.06); }
    for (let t = u0 + 4; t < u1 - 4; t += 0.6) c.box(t - 0.09, t + 0.09, -321.95, -321.35, 17.75, high ? 23.4 : 20.4, 0xa39a8c);
    // Podcień: sufit z metalowych lameli, liniowe oprawy i ciemny pas płyt przy krawędzi.
    for (let v = -321.7; v < p - 0.35; v += 0.2) c.box(u0 + 0.2, u1 - 0.2, v, v + 0.1, 5.36, 5.47, 0x9a9f9f, { bottom: true });
    for (let t = u0 + 2.4; t < u1 - 2; t += 4.5) for (const v of [-320.2, -317.4]) lm.box(t - 0.75, t + 0.75, v - 0.07, v + 0.07, 5.3, 5.38, [2.5, 2.5, 2.5], { bottom: true });
    if (u0 !== 148.7) { const e = u0 > 0 ? 231.6 : u1; c.face([[u0, 0.012, p - 0.3], [e, 0.012, p - 0.3], [e, 0.012, p + 0.3], [u0, 0.012, p + 0.3]], 0x5a5a5a, [0, 1, 0]); }
    if (high) c.box(u0 + 3.5, u1 - 3.5, -321.95, -321.4, 20.35, 20.6, 0x3c3833);
  }
  for (let v = -339.5; v < -317.7; v += 0.2) c.box(128.9, 148.5, v, v + 0.1, 5.36, 5.47, 0x9a9f9f, { bottom: true }); // przejście między domami
  for (let v = -338; v < -318; v += 4.5) for (const t of [131.5, 138.7, 146]) lm.box(t - 0.75, t + 0.75, v - 0.07, v + 0.07, 5.3, 5.38, [2.5, 2.5, 2.5], { bottom: true });
  return [c.mesh(propMaterial), g.mesh(facadeMaterial, { cast: false }), lm.mesh(lampMaterial, { cast: false })];
}
