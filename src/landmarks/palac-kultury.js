// Pałac Kultury i Nauki, 237 m: bryły (kolizje, cienie). Okna, attyki, zegar i kapitele: decor/palac-kultury.js.
// u rośnie na południe, v na zachód (Sala Kongresowa); fasada z portykiem patrzy na −v, czyli na plac Centralny.
import { createKit, STYLE } from './kit.js';

const STONE = 0xcdc1aa, TRIM = 0xdad0bb, ROOF = 0x8d8a80, GOLD = 0xd9b13c;
export const FRAME = { x: 12.5, z: 5.7, angle: 70 };
export const U = -1.45, V = -0.45; // oś wieży
// Wysokości z proporcji na zdjęciach: gzyms skrzydeł, gzyms główny (taras 114 m), arkady, zegar 165 m.
export const Y = { base: 18, wing: 65.4, main: 128.8, arcade: 158.6, clock: 176.2 };
// Małe portyki pawilonów: [środek u, linia frontu v, kierunek].
export const PORTICOS = [-119, -75, 70, 114].flatMap((u) => [[u, -90.7, -1], [u, 89.6, 1]]);
export const SIDE = [[-58, 1], [53.3, -1]]; // kolumnady pawilonów od strony dziedzińca: [linia u, strona]

// Pierścień trzonu: kwadrat o połowie boku h z cofniętym środkiem każdej ściany.
export const shaftRing = (h, m, d) => {
  const side = [[-h, -h], [-m, -h], [-m, -h + d], [m, -h + d], [m, -h]], out = [];
  for (let k = 0; k < 4; k++) for (const [a, b] of side) out.push(k === 0 ? [a, b] : k === 1 ? [-b, a] : k === 2 ? [-a, -b] : [b, -a]);
  return out.map(([a, b]) => [U + a, V + b]);
};

// Gotowe bryły; detale (decor/palac-kultury.js) nakładają na nie nocną iluminację.
export const BUILT = [];

export default {
  id: 'pkin',
  name: 'Pałac Kultury i Nauki',
  osm: ['r1319250'],
  build(osmSolids) {
    const k = createKit(this.id, this.name, FRAME), A = (FRAME.angle * Math.PI) / 180, c = Math.cos(A), s = Math.sin(A);
    const st = { color: STONE, roof: ROOF, style: STYLE.BLANK }, trim = { color: TRIM, roof: TRIM, style: STYLE.BLANK };
    const block = (u0, u1, v0, v1, y0, y1, e = 0.6, h = 1) => { k.box(u0, u1, v0, v1, y0, y1, st); k.box(u0 - e, u1 + e, v0 - e, v1 + e, y1, y1 + h, trim); };
    const tower = (r, y0, y1, e, h) => block(U - r, U + r, V - r, V + r, y0, y1, e, h);

    // Parter do 18 m: obrys z OSM, w którym wykusze portyków zamieniamy na otwarte kolumnady (dach portyku zachowuje obrys).
    const drop = (u, v) => (Math.abs(u) > 60 && (v < -88 || v > 87.4)) || (v > -78.3 && v < -56 && (Math.abs(u + 58) < 0.7 || Math.abs(u - 53.3) < 0.7));
    const base = osmSolids.find((b) => b.y0 === 0 && b.y1 <= 2200);
    if (base) {
      const rings = base.r.map((f, ri) => {
        const o = [];
        for (let i = 0; i < f.length; i += 2) {
          const x = f[i] / 100 - FRAME.x, z = f[i + 1] / 100 - FRAME.z, u = x * c + z * s, v = -x * s + z * c;
          if (ri === 0 && drop(u, v)) continue;
          if (ri === 0 && v < -52 && Math.abs(u) < 26) { // portyk główny: ściana cofnięta o 7 m
            if (u > -23 && u < 17) continue;
            o.push(Math.round((FRAME.x + u * c + 45.4 * s) * 100), Math.round((FRAME.z + u * s - 45.4 * c) * 100)); continue;
          }
          o.push(f[i], f[i + 1]);
        }
        return o;
      });
      k.raw({ ...base, id: 'pkin/obrys', g: this.id, w: undefined, n: this.name, s: STYLE.BLANK, r: rings }, { color: STONE, roof: ROOF });
    } else k.box(-123, 119, -83, 80, 0, 18, st);

    // Portyk główny: stylobat ze schodami, dziesięć kolumn, belkowanie i attyka.
    for (let i = 0; i < 5; i++) k.box(-23.3 + i * 0.02, 17.5 - i * 0.02, -55.2 + i * 0.5, -45 - i * 0.02, i ? i * 0.22 : 0, (i + 1) * 0.22, trim);
    for (let i = 0; i < 10; i++) k.prism(k.ellipse(-20.9 + i * 4, -51.2, 0.78, 0.78, 16), 1.1, 14.2, trim);
    k.box(-23.3, 17.5, -52.9, -45, 14.2, 18.6, st); k.box(-24, 18.2, -53.6, -45, 18.6, 19.4, trim);
    block(-13.5, 10.6, -46.5, -29.5, 18, 24.2);
    // Cokoły dwóch siedzących posągów przy schodach.
    for (const u of [-26.2, 20.4]) k.box(u - 1.7, u + 1.7, -57.5, -52.8, 0, 2.2, st);
    // Małe portyki pawilonów i kolumnady od dziedzińca.
    for (const [u, v, d] of PORTICOS) {
      k.box(u - 6, u + 6, v, v - d * 5.6, 0, 0.36, trim);
      for (const o of [-4.7, -1.75, 1.75, 4.7]) k.prism(k.ellipse(u + o, v - d * 1.1, 0.6, 0.6, 14), 0.36, 9.6, trim);
      k.box(u - 6, u + 6, v, v - d * 5.6, 9.6, 12.4, st); k.box(u - 6.5, u + 6.5, v + d * 0.5, v - d * 5.6, 12.4, 13.1, trim);
    }
    for (const [u, d] of SIDE) {
      k.box(u, u - d * 4.5, -77.7, -56.5, 0, 0.36, trim);
      for (let i = 0; i < 7; i++) k.prism(k.ellipse(u - d * 1, -76.4 + i * 3.1, 0.62, 0.62, 14), 0.36, 9.6, trim);
      k.box(u, u - d * 4.5, -77.7, -56.5, 9.6, 12.4, st); k.box(u + d * 0.5, u - d * 4.5, -78.2, -56, 12.4, 13.1, trim);
    }

    // Skrzydła środkowe i cztery pawilony narożne z attyką.
    block(-70, -34, -16, 15, 18, 29); block(31, 64, -16, 15, 18, 29);
    for (const [u0, u1] of [[-122, -73], [68, 118]]) for (const [v0, v1] of [[-81, -56], [53, 79]]) block(u0, u1, v0, v1, 18, 22.5);
    // Sala Kongresowa.
    k.prism(k.ellipse(U, 83, 32, 28, 40), 18, 23, st); k.prism(k.ellipse(U, 83, 32.6, 28.6, 40), 23, 24, trim);
    k.prism(k.ellipse(U, 83, 24, 21, 40), 24, 31, { ...st, cap: 'd', capHeight: 3.5 });

    // Wieża: niski cokół, trzon z cofniętym środkiem i cztery baszty po przekątnych.
    block(U - 36.6, U + 36.6, V - 33.4, V + 33.4, 18, 20.4, 0.4, 0.5);
    k.prism(shaftRing(21.6, 10.9, 1.3), 18, Y.main, st); k.prism(shaftRing(22.7, 11, 0.9), Y.main, Y.main + 1.3, trim);
    for (const a of [-1, 1]) for (const b of [-1, 1]) block(...[U + a * 17.6, U + a * 35.3].sort((p, q) => p - q), ...[V + b * 14.2, V + b * 32].sort((p, q) => p - q), 18, Y.wing, 0.8, 1.2);
    // Górne kondygnacje: arkady, zegar, latarnia i iglica.
    tower(8.7, Y.main + 1.3, Y.arcade - 1, 0.9, 1);
    tower(5.8, Y.arcade, Y.clock - 1.1, 0.9, 1.1);
    const sq = (r) => k.rect(U - r, U + r, V - r, V + r);
    // Rdzeń hełmu i iglicy (cień, kolizje w locie); wygląd: decor/iglica.js.
    k.loft([[Y.clock, sq(4.6)], [180, sq(2.6)], [184.5, sq(1.5)], [187, sq(1.3)], [194, sq(0.9)]], { color: 0x74a08c, roof: 0x74a08c, style: STYLE.BLANK });
    k.loft([[194, sq(0.8)], [209, sq(0.55)], [222, sq(0.38)], [237, sq(0.05)]], { color: GOLD, roof: GOLD, style: STYLE.BLANK });
    BUILT.length = 0; BUILT.push(...k.solids);
    return k.solids;
  },
};
