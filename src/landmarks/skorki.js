// Skórki elewacji: wzór fasady nakładany 6 cm przed ścianą zwykłej bryły (szkło kurtynowe, wstęgi okien, płyty, rytm Złotej 44).
// Bryła dalej odpowiada za kolizje i cień. Tu tylko dane, bez three.js; siatkę i shader buduje decor/skorki.js.
import { GLASS } from '../world/glass-kinds.js';
export const MODE = { CURTAIN: 0, RIBBON: 1, PUNCH: 2, SAIL: 3, STRIPES: 4, PANEL: 5, DIAGRID: 6, LOBBY: 7, DEEP: 8 };
export const SKINS = [];

// b – bryła kafla; o: mode, panel (kolor ramy/płyt), glass, kind (rodzaj szkła, world/glass-kinds.js), bay i floor (m), lo/hi (okno w kondygnacji 0…1; w PANEL lo = wysokość witryn w metrach),
// fx (grubość podziału pionowego 0…1), gap (udział pełnych pól; w CURTAIN wysokość poprzeczki 0…1), base (poziom, od którego liczą się kondygnacje), from (skórka dopiero od tej wysokości),
// edge(L, x, z, i, Lodcinka, nx, nz) → nadpisania dla ściany (lobby: null wyłącza hol),
// lobby: { h wysokość, bay przęsło, panel rama, wall ściana holu, fx pół ramy 0…1, head nadproże w metrach } = szklane przyziemie z wnętrzem liczonym w shaderze.
export function skin(b, o) {
  SKINS.push({ g: b.g, r: b.r, y0: b.y0, y1: b.y1 - (b.rh || 0), w: b.w, o });
  return b;
}

// Style wież zachodniej części centrum, których bryła z OSM jest dobra (zdjęcia: docs/referencje-zachod.md).
const dress = (s, o) => (b) => { if (b.y1 - b.y0 > 250 && !b.rs) skin(b, typeof o === 'function' ? o(b) : o); return s; };
const steelCorners = (L) => (L < 3.6 ? { mode: MODE.PANEL, panel: 0xb4b9b9, bay: 1.1, floor: 3.4, lo: 0 } : null);
const RONDO = { lobby: { h: 7.8, bay: 3, panel: 0x4c5a59, wall: 0xa89a82, head: 0.5 }, mode: MODE.CURTAIN, panel: 0x5f7a77, glass: 0x3a5d59, kind: GLASS.RONDO, bay: 1.5, floor: 3.9, lo: 0.2, hi: 0.97, fx: 0.035 };
// Niskie skrzydło Ronda 1: poziome zielonkawe łamacze światła nad przezroczystym parterem.
const RONDO_LOW = { lobby: { h: 5.4, bay: 3, panel: 0x4c5a59, wall: 0x9a8f7e, head: 0.45 }, mode: MODE.RIBBON, panel: 0x7c948a, glass: 0x274844, kind: GLASS.RONDO, bay: 1.5, floor: 1.95, lo: 0.34, hi: 0.96, fx: 0.02 };
const VARSO = { lobby: { h: 11.4, bay: 3, panel: 0x39434c, wall: 0xb39c7c, head: 0.6 }, mode: MODE.CURTAIN, panel: 0x43484b, glass: 0x27405f, kind: GLASS.VARSO, bay: 1.5, floor: 4, lo: 0.09, hi: 0.985, fx: 0.03 };
const BRICK = { lobby: { h: 4.6, bay: 5.2, panel: 0xb8ad9c, wall: 0x9c8f7c, fx: 0.09, head: 0.7 }, mode: MODE.PUNCH, panel: 0xbfb4a3, glass: 0x2a3138, bay: 3.2, floor: 3.6, lo: 0.22, hi: 0.8, fx: 0.2 };

// Hotel przy Złotej 48/54: kremowe płyty, okna z szarym polem pod spodem, w parterze wysokie przeszklenia między kamiennymi filarami.
const HOTEL = { mode: MODE.PUNCH, panel: 0xd3ccbd, glass: 0x3a4750, kind: GLASS.INTERCONTI, bay: 3.6, floor: 3.4, lo: 0.16, hi: 0.86, fx: 0.24, base: 8 };
const SHAFT = { mode: MODE.CURTAIN, panel: 0x596a70, glass: 0x2e444d, kind: GLASS.LIM, bay: 1.4, floor: 3.4, lo: 0.06, hi: 0.95, fx: 0.05 };
// Blok przy Emilii Plater 47: jasny tynk, loggie z pełnymi parapetami od ulicy, okna od podwórka. Parter z lokalami zostaje z zwykłej elewacji.
const SLAB = { mode: MODE.PUNCH, panel: 0xc3bcb0, glass: 0x2d3338, bay: 3.35, floor: 2.92, lo: 0.30, hi: 0.78, fx: 0.24, base: 4.08, from: 4.08 };

// Podcień Centrum LIM od Al. Jerozolimskich: słupy pod nadwieszonym piętrem (obrys OSM r15093078, rozstaw przybliżony).
const arcadeAt = ([ax, az, bx, bz]) => { const L = Math.hypot(bx - ax, bz - az); return { line: [ax, az, bx, bz], posts: Array.from({ length: Math.floor((L - 4) / 7.2) + 1 }, (_, i) => 2 + i * 7.2), at: (u) => [ax + ((bx - ax) * u) / L, az + ((bz - az) * u) / L] }; };
export const ARCADE = arcadeAt([-199.5, 463.0, -62.6, 415.6]);
export const arcadeSolids = () => ARCADE.posts.map((u) => { const [x, z] = ARCADE.at(u), r = 0.45; return { id: 'słup LIM', rings: [[[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]]], y0: 0, y1: 5 }; });
const LIFT = (b) => { skin(b, { lobby: { h: 3.3, bay: 1.1, panel: 0x565d60, wall: 0x85898a, head: 0.25, fx: 0.03 }, mode: MODE.PANEL, panel: 0x565d60, lo: 0 }); return { s: -1, c: 0x565d60, rc: 0x6b7072 }; }; // szklane windy metra

// Uskoki Varso, które nocą obrysowuje białe światło (decor/wieze-zachod.js).
const VARSO_PIETRA = ['w875519279', 'w875519280', 'w875519281'];
export const VARSO_PASY = [];

export const WEST = {
  w978451507: LIFT, w978765341: LIFT,
  w30621662: (b) => {
    if (b.y1 - b.y0 < 60 || b.k || b.rs) return { s: 0, c: 0x66737a };
    if (b.c === 0x588472 && b.y0 >= 800) { skin(b, SHAFT); return { s: 0, c: 0x596a70, rc: 0x7e8284 }; }
    if (b.y1 <= 800) { skin(b, { ...HOTEL, lobby: { h: b.y1 / 100 > 7 ? 7.4 : 4, bay: 5.4, panel: 0xcfc8b8, wall: 0x9b8b74, fx: 0.10, head: 0.5 }, ...(b.y0 >= 300 ? { mode: MODE.PUNCH, floor: 4.6, base: 3.2, lo: 0, hi: 0.86, fx: 0.10, bay: 5.4 } : {}) }); return { s: -1, c: 0xcfc8b8, rc: 0x9d988c }; }
    skin(b, HOTEL); return { s: -1, c: 0xd3ccbd, rc: 0x8f8c84 };
  },
  w30611696: (b) => {
    if (b.y1 - b.y0 > 1500) { skin(b, { ...SLAB, edge: (L, x, z, i, l, nx) => (nx > 0.7 && l > 30 ? { mode: MODE.RIBBON, lo: 0.40, hi: 0.94, fx: 0.035, glass: 0x23282c } : null) }); return { c: 0xc3bcb0, rc: 0x77756f }; }
    return b.y0 > 2000 ? { s: 1, c: 0xb9b2a6, rc: 0x77756f } : { c: 0xc3bcb0 };
  },
  w242755622: dress({ s: -1, c: 0xd9ccb8, rc: 0x86837c }, { lobby: { h: 4.4, bay: 4.2, panel: 0xb3a48e, wall: 0x9c8f7c, fx: 0.07, head: 0.6 }, mode: MODE.PUNCH, panel: 0xd9ccb8, glass: 0x33424c, kind: GLASS.OFFICE, bay: 2.8, floor: 3.2, lo: 0.24, hi: 0.80, fx: 0.16 }), // biurowiec al. Jana Pawła II 11
  w30621990: dress({ s: 0, c: 0x8fa3a1, rc: 0x8b8d8c }, (b) => (b.c === 0xedf3f6 ? { ...RONDO, lobby: null, mode: MODE.PANEL, panel: 0x575d61, bay: 6, floor: 0.6, lo: 0 } : b.c === 0x5d918f ? RONDO_LOW : RONDO)), // Rondo 1
  w30621656: dress({ s: 0, c: 0xb9bcb4, rc: 0x8d8f8c }, (b) => (b.y1 < 14000 // Warsaw Financial Center: front z miętowych pasów, wyższy trzon w jasnym kamieniu z wąskimi oknami
    ? { lobby: { h: 8.6, bay: 3, panel: 0x8fa8a1, wall: 0xb09f86, fx: 0.03, head: 0.6 }, mode: MODE.RIBBON, panel: 0xaccfc6, glass: 0x14202a, kind: GLASS.WFC, bay: 1.5, floor: 3.9, lo: 0.38, hi: 0.95, fx: 0.03 }
    : { lobby: { h: 8.6, bay: 5.6, panel: 0xcac6ba, wall: 0xa3947d, fx: 0.10, head: 1 }, mode: MODE.PUNCH, panel: 0xd0cdc2, glass: 0x1b252c, kind: GLASS.WFC, bay: 2.8, floor: 3.9, lo: 0.2, hi: 0.94, fx: 0.24 })),
  w961565576: dress({ s: 0, c: 0x23323a, rc: 0x55585a }, { lobby: { h: 8, bay: 3, panel: 0x1a2226, wall: 0x9d8f7a, head: 0.5 }, mode: MODE.CURTAIN, panel: 0x1a2226, glass: 0x1f3b41, kind: GLASS.DARK, bay: 1.5, floor: 3.9, lo: 0.16, hi: 0.97, fx: 0.05 }), // Skysawa
  w924778878: (b) => { if (b.y1 - b.y0 > 900) skin(b, { mode: MODE.CURTAIN, panel: 0x2b3436, glass: 0x2f4c50, bay: 1.5, floor: 3.9, lo: 0.2, hi: 0.95, fx: 0.06 }); return { s: 0, c: 0x35474a }; }, // Central Point
  w25742823: (b) => { // Centrum LIM: ciemnozielone szkło i stalowe narożniki
    if (b.y1 === 14000) { skin(b, { mode: MODE.CURTAIN, panel: 0x4d5f5a, glass: 0x17352f, kind: GLASS.LIM, bay: 1.5, floor: 3.45, lo: 0.05, hi: 0.985, fx: 0.035, edge: steelCorners }); return { s: 0, c: 0x2b3b38, rc: 0x7d7566 }; }
    if (b.y1 === 1500) skin(b, { mode: MODE.RIBBON, panel: 0x6d6e6a, glass: 0x27302f, bay: 3, floor: 5, lo: 0.3, hi: 0.78, fx: 0.03 });
    return { s: 0, c: 0x77776f, rc: 0x7c766b };
  },
  r19745206: (b) => { // Chałubińskiego 8: grafitowe żebra na całą wysokość
    if (b.y1 === 14000 && b.r[0].length > 100) { skin(b, { mode: MODE.CURTAIN, panel: 0x73797b, glass: 0x1f262b, kind: GLASS.DARK, bay: 1.8, floor: 3.4, lo: 0.03, hi: 0.985, fx: 0.17 }); return { s: 0, c: 0x4d5457, rc: 0x6d6f6e }; }
    return b.y1 === 14000 ? { s: -1, c: 0x8b8f90 } : { c: 0x5c5f60 };
  },
  w693894333: (b) => { // Varso Tower
    if (VARSO_PIETRA.includes(b.id)) VARSO_PASY.push({ r: b.r[0], y: b.y1 / 100 });
    if (b.y1 - b.y0 > 900 && b.y0 < 24000 && b.c === 0x334e6b) skin(b, VARSO);
    return b.y0 >= 24000 ? { s: -1, c: 0x9aa1a8 } : b.c === 0x3f4140 ? { s: -1, c: 0x4a4e52 } : { s: 0, c: 0x2c3f57, rc: 0x4b5058 };
  },
  w713430685: (b) => { if (b.y1 - b.y0 >= 900) skin(b, b.s === 2 ? BRICK : { ...VARSO, panel: 0x4d4f4e, glass: 0x2a3d50, lo: 0.24 }); return b.c === 0x050c1e ? { s: -1, c: 0x2b3036 } : {}; }, // Varso 2
  w812908596: (b) => { if (b.y1 - b.y0 >= 900) skin(b, b.s === 2 ? BRICK : { ...VARSO, panel: 0x4d4f4e, glass: 0x2a3d50, lo: 0.24 }); return b.c === 0x050c1e ? { s: -1, c: 0x2b3036 } : {}; }, // Varso 1
  w367491791: dress({ s: 0, c: 0x2c3036 }, { lobby: { h: 7, bay: 3.4, panel: 0x23272c, wall: 0xa08c70, head: 0.5 }, mode: MODE.CURTAIN, panel: 0x191d22, glass: 0x26323e, kind: GLASS.DARK, bay: 1.7, floor: 3.5, lo: 0.12, hi: 0.97, fx: 0.05 }), // Cosmopolitan
  // Q22: gładkie, prawie czarne lustro z cienkimi ramami; ażurowy szczyt i drobne słupy zostają bryłami.
  w389796182: (b) => { if (b.y1 - b.y0 > 5000) skin(b, { mode: MODE.CURTAIN, panel: 0x1f272c, glass: 0x1c2d38, kind: GLASS.Q22, bay: 1.35, floor: 3.9, lo: 0.10, hi: 0.985, fx: 0.03 }); return b.y1 - b.y0 <= 400 ? { s: 0, c: 0x26333c } : { s: 0, c: 0x1f2a32, rc: 0x4a4f52 }; },
  // Spektrum Tower: skrzydła z granatowego lustra w jasnej siatce, okrągły trzon z metalowymi pasami między piętrami.
  w239051055: (b) => {
    if (b.y1 - b.y0 > 900 && !b.rs) skin(b, b.r[0].length > 44 ? { mode: MODE.RIBBON, panel: 0x7d868b, glass: 0x243a5c, kind: GLASS.SPEKTRUM, bay: 1.5, floor: 3.7, lo: 0.34, hi: 0.95, fx: 0.03 }
      : { mode: MODE.CURTAIN, panel: 0x8f999e, glass: 0x1c3560, kind: GLASS.SPEKTRUM, bay: 1.5, floor: 3.7, lo: 0.02, hi: 0.985, fx: 0.028, gap: 0.42 });
    return b.y0 >= 12000 ? { s: 0, c: 0x55707c } : { s: 0, c: 0x2b3f5a, rc: 0x7b8083 };
  },
};
