// Pałac Kultury i Nauki, 237 m. u rośnie na południe, v na zachód (Sala Kongresowa).
import { createKit, STYLE } from './kit.js';

const STONE = 0xcdbb9a, TRIM = 0xdccdb0, ROOF = 0x8d8a80, GOLD = 0xd9a93a;

export default {
  id: 'pkin',
  name: 'Pałac Kultury i Nauki',
  osm: ['r1319250'],
  build(osmSolids) {
    const k = createKit(this.id, this.name, { x: 12.5, z: 5.7, angle: 70 });
    const st = { color: STONE, roof: ROOF }, trim = { color: TRIM, roof: TRIM, style: STYLE.BLANK };
    const U = -1.5, V = -0.5; // oś wieży
    // Prostopadłościan z gzymsem.
    const block = (u0, u1, v0, v1, y0, y1, e = 0.6, h = 1) => { k.box(u0, u1, v0, v1, y0, y1, st); k.box(u0 - e, u1 + e, v0 - e, v1 + e, y1, y1 + h, trim); };
    const tower = (r, y0, y1, e, h) => block(U - r, U + r, V - r, V + r, y0, y1, e, h);
    const pinnacle = (u, v, y, w, h) => { k.box(u - w, u + w, v - w, v + w, y, y + h * 0.55, trim); k.box(u - w * 0.7, u + w * 0.7, v - w * 0.7, v + w * 0.7, y + h * 0.55, y + h, { ...trim, cap: 'p', capHeight: h * 0.45 }); };
    const corners = (r, f) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => f(U + a * r, V + b * r));

    // Parter do 18 m: dokładny obrys z OSM, żeby pasował do ulic i dziedzińców.
    const base = osmSolids.filter((b) => b.y0 === 0 && b.y1 <= 2200);
    if (base.length) base.forEach((b) => k.raw({ ...b, id: 'pkin/obrys', g: this.id, w: undefined, n: this.name }, { color: STONE, roof: ROOF }));
    else k.box(-123, 119, -83, 80, 0, 18, st);

    // Skrzydła i cztery pawilony narożne.
    block(-70, -38, -18, 17, 18, 30); block(34, 64, -18, 17, 18, 30);
    for (const [u0, u1] of [[-122, -73], [68, 118]]) for (const [v0, v1] of [[-82, -56], [53, 79]]) {
      block(u0, u1, v0, v1, 18, 22.5);
      for (const u of [u0 + 3, u1 - 3]) for (const v of [v0 + 3, v1 - 3]) pinnacle(u, v, 23.5, 1.1, 5);
    }
    // Portyk od strony Placu Defilad i Sala Kongresowa.
    block(-12, 11, -46.5, -29.5, 18, 23);
    k.prism(k.ellipse(U, 83, 32, 28), 18, 23, st);
    k.prism(k.ellipse(U, 83, 32.6, 28.6), 23, 24, trim);
    k.prism(k.ellipse(U, 83, 24, 21), 24, 31, { ...st, cap: 'd', capHeight: 3.5 });

    // Trzon: szeroka podstawa, wieża z ryzalitami i narożnymi basztami.
    block(U - 35, U + 35, V - 22, V + 22, 18, 56);
    block(U - 22, U + 22, V - 32.5, V + 32.5, 18, 60);
    tower(26.5, 18, 67, 0.7, 1.2);
    corners(29, (u, v) => { k.box(u - 3.2, u + 3.2, v - 3.2, v + 3.2, 18, 50, st); pinnacle(u, v, 50, 2.4, 9); });
    k.box(U - 18, U + 18, V - 21.5, V + 21.5, 68.2, 137, st);
    k.box(U - 21.5, U + 21.5, V - 18, V + 18, 68.2, 137, st);
    k.box(U - 20, U + 20, V - 20, V + 20, 68.2, 131, st);
    corners(20.2, (u, v) => { k.box(u - 2.6, u + 2.6, v - 2.6, v + 2.6, 68.2, 122, st); pinnacle(u, v, 122, 2, 9); });
    k.box(U - 22.2, U + 22.2, V - 18.6, V + 18.6, 137, 138.6, trim);
    k.box(U - 18.6, U + 18.6, V - 22.2, V + 22.2, 137, 138.7, trim);
    // Attyki wokół tarasu widokowego.
    for (const o of [-16, -8, 0, 8, 16]) for (const e of [-20.8, 20.8]) { pinnacle(U + o, V + e, 138.6, 0.9, 6); pinnacle(U + e, V + o, 138.6, 0.9, 6); }
    // Górne stopnie, zegar, iglica.
    tower(11.5, 138.6, 152, 0.6, 1); corners(10.5, (u, v) => pinnacle(u, v, 153, 1.1, 7));
    tower(8.6, 153, 170, 0.6, 1); corners(8, (u, v) => pinnacle(u, v, 171, 0.9, 6));
    const dial = { style: STYLE.GLOW, color: 0xf4ecd6, roof: TRIM };
    k.box(U - 3, U + 3, V - 8.9, V + 8.9, 159, 165, dial); k.box(U - 8.9, U + 8.9, V - 3, V + 3, 159, 165, dial);
    tower(5.8, 171, 188, 0.5, 0.8);
    const sq = (r) => k.rect(U - r, U + r, V - r, V + r);
    k.loft([[188.8, sq(4.8)], [196, sq(3.9)], [204, sq(2.2)]], { ...st, style: STYLE.BLANK });
    k.loft([[204, sq(1.6)], [212, sq(1)], [237, sq(0.12)]], { color: GOLD, roof: GOLD, style: STYLE.BLANK });
    return k.solids;
  },
};
