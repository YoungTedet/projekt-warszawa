// Wschodnia strona Marszałkowskiej i rondo Dmowskiego: Rotunda PKO, pawilon Cepelii oraz materiały Ściany Wschodniej.
// Wspólny układ: (0, 0), kąt 70°, więc u rośnie na południe wzdłuż ulicy, a v na zachód (fronty mają v ≈ −316).
import { createKit, STYLE } from './kit.js';

export const STREET = { x: 0, z: 0, angle: 70 };
export const ROTUNDA = { u: 288.7, v: -356.4, r: 17.1, glass: 15.7, eave: 11.3, top: 14.2, hub: 5.5 };
const same = (b, o) => ({ ...b, w: undefined, id: `${o}/${b.id}` });

export const rotunda = {
  id: 'rotunda', name: 'Rotunda PKO', osm: ['w743253236'],
  build() {
    const k = createKit(this.id, this.name, STREET), { u, v, glass, eave, hub, top } = ROTUNDA;
    k.prism(k.ellipse(u, v, glass, glass, 48), 0, eave, { style: STYLE.GLASS, color: 0x9db5a8, roof: 0xb9bdbb });
    k.prism(k.ellipse(u, v, hub, hub, 24), eave, top - 0.5, { style: STYLE.BLANK, color: 0xd9dcdb, roof: 0xc4c8c7 });
    return k.solids;
  },
};

export const cepelia = {
  id: 'cepelia', name: 'Pawilon Cepelii', osm: ['w28252466'],
  build(osm) {
    const k = createKit(this.id, this.name, STREET), white = { style: STYLE.BLANK, color: 0xf0f0ec, roof: 0xd4d4cf }, R = (e) => k.rect(414.35 + e, 447.4 - e, -260.2 + e, -242.85 - e);
    for (const b of osm.filter((b) => b.y0 === 0)) k.raw(same(b, 'cepelia'), { color: 0x4f5a5c, roof: 0xd4d4cf });
    k.prism(R(0), 3.5, 4.5, white); k.prism(R(0.25), 4.5, 7, { style: STYLE.GLASS, color: 0x7d9296, roof: 0xd4d4cf }); k.prism(R(0), 7, 8.1, white);
    return k.solids;
  },
};

// Domy Towarowe Centrum: ciemny przeszklony parter, mleczne szkło pięter, ciemna żaluzjowa nadbudowa.
const stores = (b) => (b.y1 <= 550 ? { s: 0, c: 0x55605f, rc: 0x8b8f8c } : b.y0 >= 1750 ? { s: -1, c: 0x5f5a53, rc: 0x98968f } : { s: 0, c: 0xb4cfc8, rc: 0x9aa09d });
export const EAST = {
  w963063721: stores, w25911176: stores,
  w235884188: { s: 2, c: 0xd9dbd9, rc: 0x9c9e9c }, w235884187: { s: 2, c: 0xd9dbd9, rc: 0x9c9e9c }, // wieżowce mieszkalne; styl 2, bo ziarno stylu 1 daje im cegłę
  w25911058: (b) => (b.y1 === 9500 ? { s: 1, c: 0xeae9e2, y1: 10600 } : { c: 0x59605f, rc: 0x84867f }), // Novotel: 106 m, OSM zaniża
  w28759009: (b) => (b.y0 === 0 && b.y1 === 350 ? {} : { c: 0xc9c2b2 }), // Hotel Metropol
};
