// Budynki przy ulicach okalających kwartał: al. Jana Pawła II, Marszałkowskiej, Świętokrzyskiej i Al. Jerozolimskich.
// Tu są tylko materiały i skórki brył z OSM (zdjęcia: docs/referencje-obwod.md); kamienice opisuje KNOWN w data/facades.js, a ozdoby rysuje decor/obwod.js.
import { skin, MODE } from './skorki.js';
import { GLASS } from '../world/glass-kinds.js';

const tall = (b) => b.y1 - b.y0;
const plain = (c, rc = 0x85878a) => ({ s: -1, c, rc });

export const OBWOD = {
  // ---------- Świętokrzyska ----------
  w235884189: (b) => { // nr 35: wieża Ściany Wschodniej, poziome pasy okien i balkonów w szarych płytach, u dołu ciemne szkło
    if (tall(b) > 5000) skin(b, { mode: MODE.RIBBON, panel: 0xc3c6c5, glass: 0x434e55, bay: 1.55, floor: 2.92, lo: 0.36, hi: 0.8, fx: 0.05, gap: 0.24, from: 7, edge: (L, x, z, i, l) => (l < 7 ? { mode: MODE.PANEL, bay: 1.4, floor: 1.46, lo: 0 } : null) });
    return tall(b) > 5000 ? { s: 2, c: 0xd3d5d3, rc: 0x9c9e9c } : plain(0x4a5052);
  },
  w333551405: (b) => { // skrzydło nr 31/33A i trzon wieży
    if (tall(b) > 5000) skin(b, { mode: MODE.PANEL, panel: 0xc3c6c5, bay: 1.4, floor: 1.46, lo: 0 });
    else if (tall(b) > 2000) skin(b, { mode: MODE.RIBBON, panel: 0xbfc0bc, glass: 0x3b464d, bay: 1.5, floor: 3.2, lo: 0.34, hi: 0.84, fx: 0.04 });
    return plain(b.y1 < 700 ? 0x53585a : 0xc3c6c5);
  },
  w337627920: (b) => { // Centrum Jasna: beżowy kamień, zaokrąglony narożnik i cofnięte szklane przyziemie; bliżej poczty ściana ze szkła
    if (b.y0 > 300) { skin(b, { mode: MODE.CURTAIN, panel: 0x7e8a8c, glass: 0x33474f, kind: GLASS.OFFICE, bay: 1.5, floor: 3.2, lo: 0.10, hi: 0.96, fx: 0.035 }); return { s: 0, c: 0x6d7a7e, rc: 0x8d8f8c }; }
    skin(b, { mode: MODE.PUNCH, panel: 0xcabda3, glass: 0x2f3c44, kind: GLASS.OFFICE, bay: 3, floor: 3.2, lo: 0.20, hi: 0.84, fx: 0.17, lobby: { h: 5.8, bay: 3, panel: 0xb3a68d, wall: 0xa58f70, fx: 0.05, head: 0.5 } }); return plain(0xcabda3, 0x9a9890);
  },
  // ---------- al. Jana Pawła II ----------
  w365216924: (b) => { skin(b, { mode: MODE.CURTAIN, panel: 0x33463f, glass: 0x17332c, kind: GLASS.LIM, bay: 1.5, floor: 3.1, lo: 0.10, hi: 0.96, fx: 0.035, base: 4.2, lobby: { h: 4.2, bay: 4.5, panel: 0x6a5548, wall: 0x9b8468, fx: 0.08, head: 0.6 }, edge: (L, x, z, i, l) => (l < 7 && l > 3 ? { mode: MODE.RIBBON, panel: 0xdfe1de, lo: 0.42, hi: 0.95, fx: 0.03 } : null) }); return { s: 0, c: 0x3a4f47, rc: 0x6f7472 }; }, // nr 13: ciemnozielone lustro, w narożniku białe pasy
  w239291184: (b) => { // Sienna 39: łukowy korpus z jasnych paneli z pasami okien, ciemne cofnięte piętra i brunatny kamienny cokół
    if (b.y0 >= 2600) { skin(b, { mode: MODE.RIBBON, panel: 0xc6cacb, glass: 0x35424a, kind: GLASS.OFFICE, bay: 1.35, floor: 3.36, lo: 0.36, hi: 0.80, fx: 0.05, gap: 0.12, base: 26 }); return plain(0xc6cacb, 0x8b8d8c); }
    if (b.y0 >= 1900) { if (b.r[0].length < 60 && b.id !== 'w239291186' && b.id !== 'w239291188') return plain(0xb9bdbd); skin(b, { mode: MODE.CURTAIN, panel: 0x5b6365, glass: 0x27343b, kind: GLASS.OFFICE, bay: 1.5, floor: 3.5, lo: 0.08, hi: 0.94, fx: 0.04, base: 19 }); return plain(0x5b6365, 0x9b9693); }
    if (tall(b) > 1500) skin(b, { mode: MODE.RIBBON, panel: 0x7d655a, glass: 0x2f3a40, kind: GLASS.OFFICE, bay: 1.5, floor: 3.55, lo: 0.32, hi: 0.86, fx: 0.06, gap: 0.10, base: 4.6 });
    return plain(0x7d655a, 0x6f7270);
  },
  w242689576: (b) => { // nr 17: łukowe skrzydło ze wstęgami okien, od północy szary kamień, na dachu żaluzje
    if (b.y1 === 6000) { skin(b, { mode: MODE.PANEL, panel: 0x8b8d89, bay: 3, floor: 0.42, lo: 0 }); return plain(0x8b8d89); }
    if (b.y1 === 5500 && b.r[0].length <= 20) { skin(b, { mode: MODE.RIBBON, panel: 0xa3adb2, glass: 0x24405a, kind: GLASS.OFFICE, bay: 1.5, floor: 3.55, lo: 0.34, hi: 0.92, fx: 0.03, base: 5, lobby: { h: 5, bay: 3, panel: 0x6d777c, wall: 0xa08e74, fx: 0.03, head: 0.6 } }); return { s: 0, c: 0x7f8d95, rc: 0x7a7c7c }; }
    if (tall(b) > 1500) skin(b, { mode: MODE.PUNCH, panel: 0x9d9c97, glass: 0x2c3c48, kind: GLASS.OFFICE, bay: 3, floor: 3.55, lo: 0.22, hi: 0.86, fx: 0.18, lobby: { h: 4.6, bay: 3, panel: 0x85847f, wall: 0xa08e74, fx: 0.06, head: 0.6 } });
    return plain(0x9d9c97, 0x7a7c7c);
  },
  w242689577: (b) => { // nr 19: kamienna krata i niebieska szklana wieża
    if (b.y1 >= 5000) { skin(b, { mode: MODE.CURTAIN, panel: 0x5e7d96, glass: 0x1f4468, kind: GLASS.OFFICE, bay: 1.5, floor: 3.6, lo: 0.10, hi: 0.96, fx: 0.035 }); return { s: 0, c: 0x5e7d96, rc: 0x7a7c7c }; }
    if (tall(b) > 2000) { skin(b, { mode: MODE.PUNCH, panel: 0xb7b5ae, glass: 0x2b3f4e, kind: GLASS.OFFICE, bay: 3, floor: 3.6, lo: 0.14, hi: 0.90, fx: 0.15, lobby: { h: 4.6, bay: 3, panel: 0x9b9992, wall: 0xa08e74, fx: 0.05, head: 0.6 } }); return plain(0xb7b5ae, 0x8c8e8c); }
    return { s: -1, c: 0x9a9c99 };
  },
  // ---------- Marszałkowska ----------
  w30241255: (b) => { // nr 89: szary kamień z wąskimi oknami, ciemna szklana galeria nad wejściem, na dachu ciemna metalowa wieża
    if (b.y0 >= 3000 && tall(b) > 400) { skin(b, { mode: MODE.CURTAIN, panel: 0x34383a, glass: 0x1f2a31, kind: GLASS.DARK, bay: 1.35, floor: 3.4, lo: 0.06, hi: 0.96, fx: 0.10 }); return { s: 0, c: 0x3a3f41, rc: 0x5d5f5f }; }
    if (b.s === 2) { skin(b, { mode: MODE.PUNCH, panel: 0x96948d, glass: 0x27333b, kind: GLASS.OFFICE, bay: 1.9, floor: 3.7, lo: 0.10, hi: 0.93, fx: 0.27, lobby: { h: 3.8, bay: 3.8, panel: 0x5b5a56, wall: 0x9c8a70, fx: 0.06, head: 0.5 } }); return plain(0x96948d, 0x777873); }
    if (b.y0 === 0) { skin(b, { mode: MODE.CURTAIN, panel: 0x6f7a7e, glass: 0x2a3d47, kind: GLASS.OFFICE, bay: 1.5, floor: 3.7, lo: 0.06, hi: 0.97, fx: 0.035, lobby: { h: 3.8, bay: 3, panel: 0x4a5052, wall: 0x9c8a70, fx: 0.03, head: 0.4 } }); return { s: 0, c: 0x66757b, rc: 0x777873 }; }
    if (tall(b) > 400) skin(b, { mode: MODE.CURTAIN, panel: 0x2a2c2d, glass: 0x2b3a42, bay: 1.4, floor: 5.5, lo: 0.05, hi: 0.95, fx: 0.03, base: b.y0 / 100 });
    return plain(0x2e3132, 0x4a4c4c);
  },
  w30241254: (b) => { // sąsiedni biurowiec bankowy: niebieskie szkło nad szarym cokołem
    if (tall(b) > 1500) { skin(b, { mode: MODE.CURTAIN, panel: b.y1 > 4000 ? 0x5d7a88 : 0x8f9b9e, glass: 0x1f4a5e, kind: GLASS.OFFICE, bay: 1.5, floor: 3.6, lo: 0.12, hi: 0.95, fx: 0.04, base: b.y0 / 100 }); return { s: 0, c: 0x5d7a88, rc: 0x7b8082 }; }
    if (b.y0 === 0) skin(b, { mode: MODE.PANEL, panel: 0xa3a9aa, bay: 1.8, floor: 1.2, lo: 0, lobby: { h: Math.min(3, b.y1 / 100), bay: 3, panel: 0x7f8789, wall: 0x9c8a70, fx: 0.04, head: 0.3 } });
    else if (tall(b) > 300 && !b.k) skin(b, { mode: MODE.RIBBON, panel: 0xa3a9aa, glass: 0x2b4450, bay: 1.8, floor: 4, lo: 0.25, hi: 0.85, fx: 0.03, base: b.y0 / 100 });
    return plain(0xa3a9aa, 0x7b8082);
  },
  w30241286: (b) => { skin(b, { mode: MODE.PUNCH, panel: 0xe3e2dc, glass: 0x2a343b, bay: 1.62, floor: 2.93, lo: 0.16, hi: 0.78, fx: 0.22, base: 4.8, lobby: { h: 4.8, bay: 3.24, panel: 0x8d8a82, wall: 0x9b8260, fx: 0.05, head: 0.5 } }); return plain(0xe3e2dc, 0x4b4c4c); }, // Żyletkowiec: pionowe żebra dodaje decor/obwod.js
  w30241270: (b) => { skin(b, { mode: MODE.PUNCH, panel: 0x8f7b66, glass: 0x2c3942, kind: GLASS.OFFICE, bay: 3, floor: 3.05, lo: 0.18, hi: 0.86, fx: 0.15, base: 4.6, lobby: { h: 4.6, bay: 3, panel: 0x5d5347, wall: 0xa08c70, fx: 0.05, head: 0.6 }, edge: (L, x, z, i, l) => (l < 3.2 ? { mode: MODE.CURTAIN, panel: 0x59666a, bay: 1.5, lo: 0.06, hi: 0.96, fx: 0.04 } : null) }); return plain(0x8f7b66, 0x77756f); }, // nr 76: ochrowobrązowe płyty, szklane narożniki
  // ---------- Al. Jerozolimskie ----------
  w961451261: (b) => { skin(b, { mode: MODE.RIBBON, panel: 0xab9a83, glass: 0x39434a, bay: 1.55, floor: 3.17, lo: 0.34, hi: 0.80, fx: 0.05, gap: 0.10, from: 3.9, base: 3.7 }); return plain(0xab9a83, 0x6f6d68); }, // nr 89: brązowobeżowe płyty, ciągłe pasy okien
  w961451265: (b) => { skin(b, { mode: MODE.PUNCH, panel: 0xd3bf92, glass: 0x2d3439, bay: 1.12, floor: 3.2, lo: 0.14, hi: 0.80, fx: 0.10, edge: (L, x, z, i, l) => (l < 0.95 ? { mode: MODE.PANEL, bay: 0.8, floor: 1.6, lo: 0 } : l > 1.6 ? { bay: 2.4, fx: 0.24 } : null) }); return plain(0xd3bf92, 0x8a867c); }, // nr 91: żółty piaskowiec, okna między gęstymi pilastrami
  r20255390: (b) => { // nr 93: białe pionowe ramy, między nimi szkło, na dachu cofnięte szklane piętro
    if (b.k || tall(b) < 100) return { s: -1, c: 0xe4e3dd, rc: 0xe4e3dd, y1: b.y1 + 3 }; // półki lica o 3 cm wyżej, bo leżą w płaszczyźnie dachów
    if (b.y0 >= 1900) { skin(b, { mode: MODE.CURTAIN, panel: 0x6d7678, glass: 0x33434b, bay: 1.5, floor: 3.2, lo: 0.04, hi: 0.94, fx: 0.03, base: 19.2 }); return { s: 0, c: 0x6d7678, rc: 0x8c8e8c }; }
    if (b.r[0].length < 60) return plain(0xe4e3dd);
    const thin = (L, x, z, i, l) => (l < 0.95 ? { mode: MODE.PANEL, panel: 0xe4e3dd, bay: 0.9, floor: 3.2, lo: 0, lobby: null } : null);
    skin(b, { mode: MODE.CURTAIN, panel: 0xb9babb, glass: 0x31424a, kind: GLASS.OFFICE, bay: 1.3, floor: 3.2, lo: 0.05, hi: 0.95, fx: 0.05, edge: thin, ...(b.y0 === 0 ? { lobby: { h: 5.6, bay: 2.6, panel: 0x7f8485, wall: 0xa49375, fx: 0.03, head: 0.4 } } : {}) });
    return plain(0xe4e3dd);
  },
  w30818215: (b) => { // Central Tower: granatowe lustro
    if (tall(b) > 300) skin(b, { mode: MODE.CURTAIN, panel: 0x3f576d, glass: 0x16365a, kind: GLASS.SPEKTRUM, bay: 1.5, floor: 3.2, lo: 0.05, hi: 0.97, fx: 0.03 });
    else if (b.y0 === 0 && tall(b) > 250) skin(b, { mode: MODE.PANEL, panel: 0x5a6872, bay: 3, floor: 1.2, lo: 0, lobby: { h: 3.1, bay: 3, panel: 0x47545d, wall: 0x9c8a70, fx: 0.03, head: 0.3 } });
    return { s: 0, c: 0x3f576d, rc: 0x6e7577 };
  },
  // ---------- pawilony, w których całe przyziemie zajmują witryny (ROWS w data/shops.js) ----------
  w30241269: () => plain(0xb9b7b0, 0x7d7f7e), w893898347: () => plain(0x8f9494, 0x7d7f7e), w279664602: () => plain(0xb4b2ab, 0x7d7f7e), w221720850: () => plain(0xbcbab2, 0x6c7472),
};

// Kamienica z OSM ma nad narożną kopułą iglicę 9 m; na zdjęciach stoi tam niska latarnia. Blok nr 83 wisiał nad ziemią, bo części przyziemia nie ma w OSM.
export function trimObwod(city) {
  for (const t of Object.values(city.tiles)) for (const b of t.buildings) {
    if (b.id === 'w984440156') { b.y0 = 3150; b.y1 = 3480; b.rs = 'd'; b.rh = 130; b.s = -1; }
    if (b.id === 'w983726373') { b.s = 1; b.rc = 0x7f8f88; }
    if (b.g === 'w28067206' && b.y0 === 0 && b.r[0].length < 14) { b.c = 0xc6beae; b.y1 = 320; b.fl = 1; b.w = undefined; } // Świętokrzyska 16: jasne kamienne słupy pod ceglaną okładziną
    if (b.id === 'w30818220') { b.y0 = 0; b.w = undefined; }
  }
}
