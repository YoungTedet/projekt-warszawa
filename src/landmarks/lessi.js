// Kebab Lessi: czerwona buda na osi Pałacu, między pawilonami stacji Śródmieście. Obrys z OSM, reszta według zdjęcia opisanego w docs/grafiki.md.
// Osie lokalne: u wzdłuż frontu na wschód, v od Pałacu do Alej Jerozolimskich. Okno sprzedaży jest od Alej.
import { createKit, STYLE } from './kit.js';

export const FRAME = { x: 115.47, z: 283.04, angle: -19.25 };
export const SIZE = { u: 4.04, v: 2.96, wing: [4.04, 5.95, 0.51, 2.72], sill: 1.0, head: 2.2, low: 2.42, top: 3.36, win: [1.18, 3.02] }; // win: okno sprzedaży na froncie
export const TABLES = [[5.35, 4.15], [6.95, 3.35]], BIN = [4.45, 3.3];
const RED = 0xb8161c, DARK = 0x1c1614;
const OUT = [[0, 0], [4.04, 0], [4.04, 0.51], [5.95, 0.51], [5.95, 2.72], [4.04, 2.72], [4.04, 2.96], [0, 2.96]];

export const lessi = {
  id: 'kebab-lessi', name: 'Kebab Lessi', osm: ['w237839064'],
  build() {
    const k = createKit('kebab-lessi', this.name, FRAME), { u, v, wing, sill, low, head, top, win } = SIZE, o = { style: STYLE.BLANK, color: RED, roof: RED }, t = 0.1;
    k.prism(OUT, 0, sill, o); // cokół pełny: w środku nikt nie chodzi, a kucharzy widać od pasa w górę
    k.box(0, u, 0, t, sill, low, o); k.box(0, t, t, v, sill, low, o); k.box(u - t, u, t, v, sill, low, o);
    k.box(t, win[0], v - t, v, sill, low, o); k.box(win[1], u - t, v - t, v, sill, low, o); k.box(win[0], win[1], v - t, v, head, low, o);
    k.box(...wing, sill, low, o);
    k.prism(OUT, low, top, { style: STYLE.BLANK, color: DARK, roof: 0x3b3a39 });
    return k.solids;
  },
};

const toWorld = (u, v) => { const a = (FRAME.angle * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [FRAME.x + u * c - v * s, FRAME.z + u * s + v * c]; };
// Stoliki i kosz: tylko do kolizji, rysuje je decor/lessi.js.
export const lessiSolids = () => [...TABLES.map((p) => [...p, 0.36, 1.1]), [...BIN, 0.25, 1.05]].map(([u, v, r, h]) => ({ id: 'budka z kebabem', y0: 0, y1: h, rings: [[toWorld(u - r, v - r), toWorld(u + r, v - r), toWorld(u + r, v + r), toWorld(u - r, v + r)]] }));

// Ludzie [x, z, kąt, ruch]: dwoje za ladą, kolejka i jedzący na stojąco. Stoją też nocą.
export const lessiPeople = () => {
  const N = -Math.PI / 2, at = (u, v, a, clip, opt) => [...toWorld(u, v), a + (FRAME.angle * Math.PI) / 180, clip, opt];
  const eat = ([u, v], a, clip, r = 0.66) => at(u + Math.cos(a) * r, v + Math.sin(a) * r, a + Math.PI, clip);
  return [
    at(2.55, 1.95, -N, 'barista', { woman: false, age: 0.55, without: ['hat'] }), at(1.75, 1.1, -N + 0.5, 'barista', { without: ['hat'] }),
    at(2.35, 3.85, N, 'listen'), at(2.1, 4.8, N + 0.15, 'phone'), at(2.3, 5.75, N - 0.1, 'wait'), at(2.0, 6.7, N + 0.5, 'talk'), at(2.75, 6.75, N - 1.1, 'listen'),
    eat(TABLES[0], 0.4, 'eat'), eat(TABLES[0], 2.4, 'eat'), eat(TABLES[1], 1.2, 'eat'),
  ];
};
