// Skórki elewacji: wzór fasady nakładany 6 cm przed ścianą zwykłej bryły (szkło kurtynowe, wstęgi okien, płyty, rytm Złotej 44).
// Bryła dalej odpowiada za kolizje i cień. Tu tylko dane, bez three.js; siatkę i shader buduje decor/skorki.js.
export const MODE = { CURTAIN: 0, RIBBON: 1, PUNCH: 2, SAIL: 3, STRIPES: 4, PANEL: 5, DIAGRID: 6 };
export const SKINS = [];

// b – bryła kafla; o: mode, panel (kolor ramy/płyt), glass, bay i floor (m), lo/hi (okno w kondygnacji 0…1; w PANEL lo = wysokość witryn w metrach),
// fx (grubość podziału pionowego 0…1), gap (udział pełnych pól), base (poziom, od którego liczą się kondygnacje), edge(L, x, z, i) → nadpisania dla ściany.
export function skin(b, o) {
  SKINS.push({ g: b.g, r: b.r, y0: b.y0, y1: b.y1 - (b.rh || 0), w: b.w, o });
  return b;
}

// Style wież zachodniej części centrum, których bryła z OSM jest dobra (zdjęcia: docs/referencje-zachod.md).
const dress = (s, o) => (b) => { if (b.y1 - b.y0 > 250 && !b.rs) skin(b, typeof o === 'function' ? o(b) : o); return s; };
const steelCorners = (L) => (L < 3.6 ? { mode: MODE.PANEL, panel: 0xb4b9b9, bay: 1.1, floor: 3.4, lo: 0 } : null);
const RONDO = { mode: MODE.CURTAIN, panel: 0x7d9492, glass: 0x3a5d59, bay: 1.5, floor: 3.9, lo: 0.2, hi: 0.97, fx: 0.035 };
const VARSO = { mode: MODE.CURTAIN, panel: 0x2b3b4e, glass: 0x27405f, bay: 1.5, floor: 4, lo: 0.09, hi: 0.985, fx: 0.03 };
const BRICK = { mode: MODE.PUNCH, panel: 0xbfb4a3, glass: 0x2a3138, bay: 3.2, floor: 3.6, lo: 0.22, hi: 0.8, fx: 0.2 };

export const WEST = {
  w30621990: dress({ s: 0, c: 0x8fa3a1, rc: 0x8b8d8c }, (b) => (b.c === 0xedf3f6 ? { ...RONDO, mode: MODE.PANEL, panel: 0x575d61, bay: 6, floor: 0.6, lo: 0 } : RONDO)), // Rondo 1
  w30621656: dress({ s: 0, c: 0xb9bcb4, rc: 0x8d8f8c }, (b) => (b.y1 < 14000 // Warsaw Financial Center: front z miętowych pasów, wyższy trzon w jasnym kamieniu z wąskimi oknami
    ? { mode: MODE.RIBBON, panel: 0xaccfc6, glass: 0x14202a, bay: 1.5, floor: 3.9, lo: 0.38, hi: 0.95, fx: 0.03 }
    : { mode: MODE.PUNCH, panel: 0xd0cdc2, glass: 0x1b252c, bay: 2.8, floor: 3.9, lo: 0.2, hi: 0.94, fx: 0.24 })),
  w961565576: dress({ s: 0, c: 0x23323a, rc: 0x55585a }, { mode: MODE.CURTAIN, panel: 0x1a2226, glass: 0x1f3b41, bay: 1.5, floor: 3.9, lo: 0.16, hi: 0.97, fx: 0.05 }), // Skysawa
  w924778878: (b) => { if (b.y1 - b.y0 > 900) skin(b, { mode: MODE.CURTAIN, panel: 0x2b3436, glass: 0x2f4c50, bay: 1.5, floor: 3.9, lo: 0.2, hi: 0.95, fx: 0.06 }); return { s: 0, c: 0x35474a }; }, // Central Point
  w25742823: (b) => { // Centrum LIM: ciemnozielone szkło i stalowe narożniki
    if (b.y1 === 14000) { skin(b, { mode: MODE.CURTAIN, panel: 0x4d5f5a, glass: 0x17352f, bay: 1.5, floor: 3.45, lo: 0.05, hi: 0.985, fx: 0.035, edge: steelCorners }); return { s: 0, c: 0x2b3b38, rc: 0x7d7566 }; }
    if (b.y1 === 1500) skin(b, { mode: MODE.RIBBON, panel: 0x6d6e6a, glass: 0x27302f, bay: 3, floor: 5, lo: 0.3, hi: 0.78, fx: 0.03 });
    return { s: 0, c: 0x77776f, rc: 0x7c766b };
  },
  r19745206: (b) => { // Chałubińskiego 8: grafitowe żebra na całą wysokość
    if (b.y1 === 14000 && b.r[0].length > 100) { skin(b, { mode: MODE.CURTAIN, panel: 0x73797b, glass: 0x1f262b, bay: 1.8, floor: 3.4, lo: 0.03, hi: 0.985, fx: 0.17 }); return { s: 0, c: 0x4d5457, rc: 0x6d6f6e }; }
    return b.y1 === 14000 ? { s: -1, c: 0x8b8f90 } : { c: 0x5c5f60 };
  },
  w693894333: (b) => { // Varso Tower
    if (b.y1 - b.y0 > 900 && b.y0 < 24000 && b.c === 0x334e6b) skin(b, VARSO);
    return b.y0 >= 24000 ? { s: -1, c: 0x9aa1a8 } : b.c === 0x3f4140 ? { s: -1, c: 0x4a4e52 } : { s: 0, c: 0x2c3f57, rc: 0x4b5058 };
  },
  w713430685: (b) => { if (b.y1 - b.y0 >= 900) skin(b, b.s === 2 ? BRICK : { ...VARSO, panel: 0x41484d, glass: 0x2a3d50, lo: 0.24 }); return b.c === 0x050c1e ? { s: -1, c: 0x2b3036 } : {}; }, // Varso 2
  w812908596: (b) => { if (b.y1 - b.y0 >= 900) skin(b, b.s === 2 ? BRICK : { ...VARSO, panel: 0x41484d, glass: 0x2a3d50, lo: 0.24 }); return b.c === 0x050c1e ? { s: -1, c: 0x2b3036 } : {}; }, // Varso 1
  w367491791: dress({ s: 0, c: 0x2c3036 }, { mode: MODE.CURTAIN, panel: 0x191d22, glass: 0x26323e, bay: 1.7, floor: 3.5, lo: 0.12, hi: 0.97, fx: 0.05 }), // Cosmopolitan
};
