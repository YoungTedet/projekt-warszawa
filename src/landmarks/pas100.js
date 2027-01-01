// Pas dołożony 1 stycznia 2027 (mapa szersza o 100 m z każdej strony): plac Pięciu Rogów z rzeźbą „Pisklę”, kościół Dzieciątka Jezus przy Lindleya i skórki nowszych budynków.
// Obrysy z OpenStreetMap, wysokości ze skanu GUGiK, wygląd ze zdjęć z Wikimedia Commons (docs/referencje-pas-100.md). Bez three.js; rysuje decor/pas100.js, a płyty placu world/surface.js.
import { createKit, STYLE } from './kit.js';
import { skin, MODE } from './skorki.js';
import { GLASS } from '../world/glass-kinds.js';

// ---------- skórki ----------
const wysoka = (o, s) => (b) => { if (b.y1 - b.y0 > 500 && !b.rs) skin(b, o); return s; };
export const PAS = {
  // Holiday Inn przy Twardej: srebrzyste i białe płyty przesunięte między piętrami, wąskie pionowe okna, ciemny przeszklony dół.
  w541522148: (b) => {
    if (b.y1 <= 1000) { skin(b, { mode: MODE.CURTAIN, panel: 0x2b3034, glass: 0x27333b, kind: GLASS.DARK, bay: 1.6, floor: 4.4, lo: 0.06, hi: 0.96, fx: 0.05 }); return { s: 0, c: 0x2b3034, rc: 0x6d7072 }; }
    skin(b, { mode: MODE.PUNCH, panel: 0xcfd3d5, glass: 0x232c33, kind: GLASS.OFFICE, bay: 2.1, floor: 3.2, lo: 0.06, hi: 0.94, fx: 0.33, base: 6.4, lobby: b.y0 < 100 ? { h: 6.2, bay: 3.2, panel: 0x2b3034, wall: 0x8d8478, fx: 0.04, head: 0.5 } : null }); return { s: -1, c: 0xcfd3d5, rc: 0x8a8d8e };
  },
  // Saski Crescent (Królewska 16): gęsta siatka grafitowych pionów ze złotawymi polami, szklany parter.
  w29856746: wysoka({ lobby: { h: 4.6, bay: 2.7, panel: 0x3c4449, wall: 0xa39a86, fx: 0.04, head: 0.5 }, mode: MODE.CURTAIN, panel: 0x747c7f, glass: 0x35464f, kind: GLASS.OFFICE, bay: 1.35, floor: 3.7, lo: 0.10, hi: 0.93, fx: 0.10 }, { s: 0, c: 0x6a7276, rc: 0x85888a }),
  // Czackiego 15/17: piaskowiec i głębokie kwadratowe okna z zielonkawym szkłem.
  w50228693: wysoka({ mode: MODE.PUNCH, panel: 0xd6cbb5, glass: 0x2c4a4c, kind: GLASS.OFFICE, bay: 3.5, floor: 3.75, lo: 0.20, hi: 0.86, fx: 0.15, base: 0.9 }, { s: -1, c: 0xd6cbb5, rc: 0x8d8b84 }),
  // Nowogrodzka 21: piaskowcowa fasada z pionowymi pasami okien i ciemnym parterem.
  w341813016: wysoka({ lobby: { h: 4.4, bay: 3.6, panel: 0x3a3632, wall: 0x9b8b74, fx: 0.05, head: 0.6 }, mode: MODE.PUNCH, panel: 0xb7a88f, glass: 0x26303a, kind: GLASS.OFFICE, bay: 3.0, floor: 3.5, lo: 0.08, hi: 0.94, fx: 0.20 }, { s: -1, c: 0xb7a88f, rc: 0x7d7a73 }),
  // Hotel przy Widok 9: białe płyty z przestawianymi oknami.
  w28759008: wysoka({ lobby: { h: 4.2, bay: 3.2, panel: 0x22262a, wall: 0x8c8272, fx: 0.04, head: 0.5 }, mode: MODE.PUNCH, panel: 0xe3e6e7, glass: 0x35505e, kind: GLASS.OFFICE, bay: 2.9, floor: 3.25, lo: 0.10, hi: 0.90, fx: 0.24 }, { s: -1, c: 0xe3e6e7, rc: 0x8f9293 }),
  // Szpitalna 6: grafitowe szkło z jasnymi pionowymi płytami.
  w25897468: wysoka({ mode: MODE.PUNCH, panel: 0x4a4b4c, glass: 0x2a3a45, kind: GLASS.DARK, bay: 2.6, floor: 3.3, lo: 0.07, hi: 0.93, fx: 0.12, base: 4.4, from: 4.4 }, { s: -1, c: 0x565654, rc: 0x6f7173 }),
  // Żelazna 27: turkusowe pasy balkonów, granatowy szczyt.
  w256281974: wysoka({ mode: MODE.RIBBON, panel: 0x8fb7b6, glass: 0x31424c, kind: GLASS.OFFICE, bay: 1.7, floor: 3.1, lo: 0.36, hi: 0.94, fx: 0.04, base: 4.2, from: 4.2 }, { s: -1, c: 0x5e6c72, rc: 0x3b4a58 }),
  // Królewska 18: srebrzysta rama, beżowe pola i ciemne szkło; nadwieszona góra ma ciemniejszą skórę, ale bez nadwieszenia, bo OSM go nie zna.
  w1342730329: (b) => { const g = b.y1 > 3000; if (b.y1 - b.y0 > 500) skin(b, { lobby: { h: 4.6, bay: 2.7, panel: 0x394046, wall: 0xa39a86, fx: 0.04, head: 0.5 }, mode: MODE.CURTAIN, panel: g ? 0x50575a : 0xa8a399, glass: 0x33444e, kind: GLASS.OFFICE, bay: 1.35, floor: 3.6, lo: 0.10, hi: 0.94, fx: 0.12 }); return { s: 0, c: 0x8b8d8a, rc: 0x6f7476 }; },
  // Atrium Centrum: beżowe płyty z kwadratowymi oknami nad brązowym przyziemiem; szklane trzony zostają z OSM.
  w242743539: (b) => { if (b.c === 0xebdfce && b.y1 - b.y0 > 800) { skin(b, { mode: MODE.PUNCH, panel: 0xcbb8a2, glass: 0x2b3d4b, kind: GLASS.OFFICE, bay: 2.9, floor: 3.55, lo: 0.28, hi: 0.78, fx: 0.24, base: 0.8 }); return { s: -1, c: 0xcbb8a2, rc: 0x8a7a6c }; } return b.c === 0x9e817a ? { s: -1, c: 0x8f6c5c } : {}; },
  // Sienna Center: beżowy kamień, pasy okien i ciemne szklane naroże w dole.
  r13679068: wysoka({ mode: MODE.PUNCH, panel: 0xd6ccb2, glass: 0x24323c, kind: GLASS.OFFICE, bay: 3.0, floor: 3.55, lo: 0.24, hi: 0.84, fx: 0.16, base: 4.6, lobby: { h: 4.4, bay: 3.4, panel: 0x2b3034, wall: 0x9b8f7c, fx: 0.05, head: 0.5 } }, { s: -1, c: 0xd6ccb2, rc: 0x8f8b80 }),
  // Stratos przy Skorupki 5: złotobrązowe pasy między ciągami okien.
  w30258364: wysoka({ mode: MODE.RIBBON, panel: 0xc39a58, glass: 0x26343f, kind: GLASS.OFFICE, bay: 1.6, floor: 3.4, lo: 0.30, hi: 0.94, fx: 0.04, base: 4.4, lobby: { h: 4.2, bay: 3.2, panel: 0x2b3034, wall: 0x9b8f7c, fx: 0.04, head: 0.5 } }, { s: -1, c: 0xc9b48c, rc: 0x8d8e8c }),
  // Dom Towarowy Braci Jabłkowskich: szary tynk szlachetny i szerokie okna hal sprzedaży między pilastrami.
  w28823842: wysoka({ mode: MODE.PUNCH, panel: 0xb3b0a8, glass: 0x2f3a40, bay: 4.4, floor: 4.5, lo: 0.13, hi: 0.86, fx: 0.11, base: 5.2, lobby: { h: 4.9, bay: 4.4, panel: 0x9c9990, wall: 0xb59f7c, fx: 0.10, head: 0.7 } }, { s: -1, c: 0xb3b0a8, rc: 0x7c7b77 }),
};

// ---------- kościół Dzieciątka Jezus (Lindleya 12) ----------
// Osie: u wzdłuż fasady (na północ), v w głąb; zero w środku fasady. Rzut z OSM, podział ze zdjęć, wysokości wieży przybliżone.
export const LINDLEYA = { x: -613, z: 745.7, angle: -110.9 };
export const WIEZA_L = { u0: -3.9, u1: 2.7, v0: -0.7, v1: 6.1, dzwony: 22, okap: 26 }, BOKI_L = [[-7.5, -3.9], [2.7, 6.6]], BOK_L = { v0: 0.1, v1: 5.2, h: 17 };
export const NAWA_L = { u0: -7.7, u1: 6.6, v0: 5.2, v1: 27, okap: 11.5, szczyt: 17 }, TRANSEPT_L = { u0: -9.3, u1: 8.3, v0: 9.6, v1: 14.4, okap: 10, szczyt: 15 }, CHOR_L = { u0: -4.7, u1: 3.7, v1: 35, okap: 10, szczyt: 15 };
export const PRZYPORY = [[-3.75, -1.5, 0.9, 0.9, 15], [2.55, -1.5, 0.9, 0.9, 15], [-7.35, -0.5, 0.8, 0.8, 9], [6.45, -0.5, 0.8, 0.8, 9], [-8.5, 7.6, 1.5, 0.8, 8], [7.4, 7.6, 1.5, 0.8, 8], [-8.5, 19, 1.5, 0.8, 8], [-8.4, 24, 1.5, 0.8, 8]]; // środek u, v, szerokość, głębokość, wysokość
export const SCHODY_L = { u0: -2.1, u1: 0.9, n: 3, h: 0.15, d: 0.34, podest: 1.5 };
const MUR = { style: STYLE.BLANK, color: 0x8b4a36, roof: 0x5f7a6c };
export const kosciolLindleya = {
  id: 'kosciol-lindleya', name: 'Kościół Dzieciątka Jezus', osm: ['w961448744'],
  build() {
    const k = createKit(this.id, this.name, LINDLEYA), W = WIEZA_L, N = NAWA_L, T = TRANSEPT_L, C = CHOR_L, d = (o) => ({ ...MUR, cap: 'g', capHeight: o.szczyt - o.okap });
    k.box(W.u0, W.u1, W.v0, W.v1, 0, W.okap, MUR); for (const [a, b] of BOKI_L) k.box(a, b, BOK_L.v0, BOK_L.v1, 0, BOK_L.h, MUR);
    k.box(N.u0, N.u1, N.v0, N.v1, 0, N.szczyt, d(N)); k.box(T.u0, T.u1, T.v0, T.v1, 0, T.szczyt, d(T)); k.box(C.u0, C.u1, N.v1, C.v1, 0, C.szczyt, d(C));
    k.box(N.u1, 8.4, 15.3, 27.2, 0, 5.2, MUR); // zakrystia od południa
    for (const [u, v, w, g, h] of PRZYPORY) k.box(u - w / 2, u + w / 2, v - g / 2, v + g / 2, 0, h, MUR);
    const S = SCHODY_L; for (let i = 0; i < S.n; i++) { const r = (S.n - 1 - i) * S.d; k.box(S.u0 - r, S.u1 + r, W.v0 - S.podest - r, W.v0, i * S.h, (i + 1) * S.h, { style: STYLE.BLANK, color: 0xa09c94, roof: 0xa9a59c, stairs: true, granite: true }); }
    return k.solids;
  },
};

// ---------- plac Pięciu Rogów ----------
// „Pisklę” Joanny Rajkowskiej: jajo drozda stojące przy sadzawce; miejsce i wymiary ze zdjęć (przybliżone).
export const JAJO = { x: 640.4, z: -49.6, kat: 0.35, dl: 1.42, r: 0.98 };
export const SADZAWKA_PR = [645.8, -55.4];
// Obrys placu w jednym poziomie (wypukły, z OSM) i kierunek płyt: wzdłuż Brackiej.
export const PLAC_PR = [[580.3, -76.8], [594, -88.5], [620.3, -98.8], [633.6, -107.8], [680.4, -43.4], [664.2, -30.4], [604.5, -61]], KIERUNEK = Math.atan2(66.4, 45);
const F = (v) => v.toFixed(3);
const WEWNATRZ = PLAC_PR.map((a, i) => { const b = PLAC_PR[(i + 1) % PLAC_PR.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return `dot(gp - vec2(${F(a[0])}, ${F(a[1])}), vec2(${F(-(b[1] - a[1]) / L)}, ${F((b[0] - a[0]) / L)})) > 0.`; }).join(' && ');
const OSIE_PR = `vec2(dot(gp, vec2(${F(Math.cos(KIERUNEK))}, ${F(Math.sin(KIERUNEK))})), dot(gp, vec2(${F(-Math.sin(KIERUNEK))}, ${F(Math.cos(KIERUNEK))})))`;
const BLISKO = 'gp.x > 575. && gp.x < 685. && gp.y > -112. && gp.y < -26.';
// Gałąź w paving() (chodniki i plac) oraz kod dokładany do asfaltu: te same wielkie płyty betonu z odsłoniętym kruszywem na całym placu.
export const PLAC_PR_PAVING = `if (${BLISKO} && ${WEWNATRZ}) { q = ${OSIE_PR}; size = vec2(4.2, 2.8); shift = 0.; vary = 0.09; lines = 0.55; tone = vec3(1.16, 1.14, 1.08); k *= 1. + (nHash(floor(gp * 46.)) - 0.5) * 0.30 * fade(46.); } else`;
export const PLAC_PR_JEZDNIA = `
  if (${BLISKO} && ${WEWNATRZ}) { vec2 q = ${OSIE_PR} / vec2(4.2, 2.8), c = floor(q), f = (0.5 - abs(fract(q) - 0.5)) * vec2(4.2, 2.8); float w = max(gpw, 1e-4), h = nHash(c);
    diffuseColor.rgb = vec3(0.335, 0.328, 0.308); k = 0.90 + 0.10 * h; k *= 1. + (nHash(floor(gp * 46.)) - 0.5) * 0.30 * fade(46.); k *= 0.86 + 0.28 * nFbm(gp * 0.16); k *= 1. - 0.22 * smoothstep(0.50, 0.72, nFbm(gp * 0.8 + 5.)); k *= 1. - 0.45 * fade(0.5) * (1. - smoothstep(0.005, 0.005 + w, min(f.x, f.y))); }`;

const elipsa = (o, n = 14) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI, u = Math.cos(t) * o.dl * 0.9, v = Math.sin(t) * o.r * 0.9, c = Math.cos(o.kat), s = Math.sin(o.kat); return [o.x + u * c - v * s, o.z + u * s + v * c]; });
export function pas100(city) {
  const T = city.tileSize; if (!city.tiles[`${Math.floor(JAJO.x / T)},${Math.floor(JAJO.z / T)}`]) return;
  for (const t of Object.values(city.tiles)) for (const a of t.areas) if (a.k === 'plaza' && a.r[0].some((v, i) => i % 2 === 0 && Math.hypot(v / 100 - 664.1, a.r[0][i + 1] / 100 + 30.6) < 0.5)) a.plyty = 1; // wielkie płyty zamiast drobnej kostki
  (city.solids ??= []).push({ id: 'Pisklę', y0: 0, y1: 1.9, rings: [elipsa(JAJO)] });
}
