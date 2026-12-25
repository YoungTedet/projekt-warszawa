// Budynki w środku kwartału, których obrys z OSM jest dobry, a wysokość albo podział brył nie: Kaskada, przychodnia na Śliskiej 5 i wykusze Siennej 45.
// Wymiary odczytane ze zdjęć są przybliżone, źródła: docs/referencje-podworka.md.
import { NEW_LOOK } from '../look.js';
import { createKit, STYLE } from './kit.js';
import { SKINS, MODE } from './skorki.js';

const SKIN = 'kwartal'; // jedna skórka na wszystkie bryły tego pliku = jedno wywołanie rysowania
const skin = (b, o) => { SKINS.push({ g: SKIN, r: b.r, y0: b.y0, y1: b.y1, w: b.w, o }); return b; };

// Kaskada (al. Jana Pawła II 12): brązoworóżowy granit z rzędami okien, nad nim dwa cofnięte piętra z zielonego szkła, od ronda szklana wieżyczka.
const near = (deep, frame, sill) => (NEW_LOOK ? { deep, frame, sill, fh: 14 } : {}); // z bliska prawdziwe ościeża i ramy (decor/glebia.js); przy chodniku razem ze skórką najwyżej 12 cm
const GRANITE = 0x8d7a70, TEAL = 0x3f7d74, GLASS = 0x18302e;
const STONE = { mode: MODE.PUNCH, panel: GRANITE, glass: 0x1d2927, bay: 2.55, floor: 3.2, lo: 0.2, hi: 0.76, fx: 0.2, base: 4.4, ...near(0.12, 0x3f4a48, 0x6d6059), lobby: { h: 4.4, bay: 5.1, panel: 0x6a5a52, wall: 0x9c8468, fx: 0.11, head: 0.7 } };
const SHEER = { mode: MODE.CURTAIN, panel: TEAL, glass: GLASS, bay: 1.45, floor: 3.2, lo: 0.05, hi: 0.95, fx: 0.045, base: 30 };
export const kaskada = {
  id: 'kaskada', name: 'Kaskada', osm: ['w30621661'],
  build(osm) {
    const k = createKit('kwartal-kaskada', this.name, { x: -418.8, z: 16.4, angle: -19.95 }), glass = { style: STYLE.GLASS, color: 0x2c5c55, roof: 0x7d8380 }, metal = { style: STYLE.BLANK, color: 0x2b8175, roof: 0x8d9290 };
    const body = k.prism([[0, 0], [14.05, 0], [27.87, 0], [56.59, 0], [57.08, -31.52], [11.76, -32.11], [0.57, -32.35]], 0, 30, { style: STYLE.BLANK, color: GRANITE, roof: 0x8f8b84 });
    if (osm[0].sh) body.sh = osm[0].sh; // lokale z OSM zostają na swoich ścianach
    skin(body, STONE);
    for (const [u0, u1, v0, v1, y0, y1] of [[1.8, 55.2, -30.4, -1.8, 30, 33.3], [4.6, 52.4, -27.6, -4.6, 33.3, 36.6]]) skin(k.box(u0, u1, v0, v1, y0, y1, glass), SHEER);
    skin(k.box(-0.4, 8.6, -8.6, 0.4, 0, 36.2, { ...glass, cap: undefined }), { ...SHEER, base: 0, floor: 3.3 }); k.box(-0.7, 8.9, -8.9, 0.7, 36.2, 36.6, metal);
    k.box(0.9, 7.3, -7.3, -0.9, 36.6, 40, { ...metal, cap: 'p', capHeight: 3.4 });
    skin(k.box(53.4, 57.3, -6.4, 0.35, 0, 33.3, glass), { ...SHEER, base: 0, floor: 3.3 });
    k.box(9.5, 49, -24.4, -23.9, 36.6, 38.6, metal); k.box(9.5, 49, -8.4, -7.9, 36.6, 38.6, metal); k.box(9.5, 10, -23.9, -8.4, 36.6, 38.6, metal); k.box(48.5, 49, -23.9, -8.4, 36.6, 38.6, metal);
    for (const [u, v, w, d, h] of [[15, -19, 5, 2.4, 1.9], [23, -13, 3, 2, 1.6], [30, -19, 6, 2.2, 2.1], [40, -14, 4, 3, 1.5]]) k.box(u, u + w, v, v + d, 36.6, 36.6 + h, { style: STYLE.BLANK, color: 0xa7acad, roof: 0x8b9091 });
    return k.solids;
  },
};

// Przychodnia (Śliska 5): czterokondygnacyjne skrzydło wzdłuż parkingu i dwukondygnacyjne przy ulicy, różowe pionowe żebra między oknami, białe szczyty.
const RIBS = { mode: MODE.PUNCH, panel: 0xcfa49c, glass: 0x2c3438, bay: 1.7, floor: 3.2, lo: 0.3, hi: 0.93, fx: 0.13, base: 0.35, ...near(0.06, 0xc9c9c4, 0x8b8f90) }, PLAIN = { mode: MODE.PANEL, panel: 0xd3d2cc, bay: 3.2, floor: 1.6, lo: 0 };
export const przychodnia = {
  id: 'przychodnia', name: 'Przychodnia', osm: ['w30612857'],
  build() {
    const k = createKit('kwartal-przychodnia', '', { x: -318, z: -15.9, angle: -19.3 }), o = { style: STYLE.BLANK, color: 0xd3d2cc, roof: 0x6b726d };
    skin(k.box(0.03, 16, -38.3, 0, 0, 13.4, o), { ...RIBS, edge: (L, x, z, i, l) => (l < 20 ? PLAIN : null) });
    skin(k.box(-21.55, 0, -38.33, -27.08, 0, 7, o), { ...RIBS, edge: (L, x, z, i, l) => (l < 14 ? PLAIN : null) });
    for (const [u, v, w, d, h, y] of [[3, -30, 2.6, 1.1, 1.1, 13.4], [8, -20, 1.2, 1.2, 0.7, 13.4], [11, -9, 2.2, 1.4, 1.5, 13.4], [5, -6, 0.6, 0.6, 1.2, 13.4], [-14, -33, 1.4, 0.8, 0.8, 7]]) k.box(u, u + w, v, v + d, y, y + h, { style: STYLE.BLANK, color: 0xb9bab6, roof: 0x9a9c99 });
    return k.solids;
  },
};

// Sienna 45: dwa wykusze przez cztery piętra. Bryły należą do grupy z OSM, więc dostają te same okna, tynk i wiek co kamienica.
export const sienna45 = {
  id: 'sienna-45', name: 'Sienna 45', osm: ['r71497'],
  build(osm) {
    const k = createKit('r71497', '', { x: -402.8, z: 32.2, angle: -19.95 }), main = osm[0];
    for (const [i, a] of [6.4, 18.9].entries()) {
      const b = a + 6.9; k.prism([[a, 0.3], [a, -0.12], [a + 1.1, -1.05], [b - 1.1, -1.05], [b, -0.12], [b, 0.3]], 3.5, 17.05);
      Object.assign(k.solids.at(-1), { id: `r71497/wykusz${i + 1}`, s: 1, e: 1, fl: 4, f: 'ssssss', c: main.c, rc: main.rc, rm: main.rm, x: main.x, n: undefined });
    }
    return [...osm, ...k.solids];
  },
};
export const KWARTAL = [kaskada, przychodnia, sienna45];
