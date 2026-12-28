// Dwa wiadukty al. Jana Pawła II i ul. Chałubińskiego nad Al. Jerozolimskimi (rondo Czterdziestolatka).
// OSM zapisuje je jako „budynki” z zaokrąglonym dachem; tu są pomostem z balustradą, a auta jadą po nim górą.
// Bez three.js: z tych samych funkcji korzystają kolizje, ruch uliczny i rysowanie (decor/wiadukt.js).
import { createKit, STYLE } from './kit.js';

// Osie jezdni z OSM, obie liczone od końca północnego: początek, koniec.
const axis = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az); return { x: ax, z: az, ux: (bx - ax) / L, uz: (bz - az) / L, L }; };
export const DECKS = [axis(-350.55, 243.77, -189.26, 656.63), axis(-367.24, 251.46, -205.55, 663.51)];
export const DECK = { half: 4.2, road: 3.55, thick: 1.5, from: -12, to: 444, ramp0: 68, ramp1: 364 };
const raw = (s) => (s <= 0 || s >= 444 ? 0 : s < 68 ? (5 * s) / 68 : s <= 364 ? 5 + 2.6 * (1 - ((s - 216) / 148) ** 2) : (5 * (444 - s)) / 80);
// Wysokość jezdni w odległości s od północnego końca, z wygładzonymi załamaniami.
export const deckHeight = (s) => (raw(s - 14) + raw(s - 7) + raw(s) + raw(s + 7) + raw(s + 14)) / 5;
export const deckLocal = (k, x, z) => { const a = x - k.x, b = z - k.z; return [a * k.ux + b * k.uz, -a * k.uz + b * k.ux]; };
export const deckWorld = (k, s, d) => [k.x + k.ux * s - k.uz * d, k.z + k.uz * s + k.ux * d];

// Wysokość i pochylenie pojazdu jadącego wzdłuż wiaduktu; null dla ruchu dołem i w poprzek.
export function onDeck(x, z, ang) {
  if (x < -375 || x > -180 || z < 225) return null;
  for (const k of DECKS) {
    const [s, d] = deckLocal(k, x, z); if (Math.abs(d) > DECK.road + 0.4 || s < 0 || s > DECK.to) continue;
    const along = Math.cos(ang) * k.ux + Math.sin(ang) * k.uz; if (Math.abs(along) < 0.95) continue;
    return { y: deckHeight(s), tilt: Math.atan((deckHeight(s + 2) - deckHeight(s - 2)) / 4) * Math.sign(along) };
  }
  return null;
}
// Czy odcinek jezdni z OSM biegnie wiaduktem (nie rysujemy go wtedy na ziemi).
export const isDeckRoad = (p) => { const a = [p[0] / 100, p[1] / 100], b = [p.at(-2) / 100, p.at(-1) / 100]; return Math.hypot(a[0] - b[0], a[1] - b[1]) > 100 && DECKS.some((k) => [a, b].every(([x, z]) => { const [s, d] = deckLocal(k, x, z); return Math.abs(d) < 1.5 && s > -6 && s < k.L + 6; })); };

// Pochylone kawałki pomostu, mury najazdów i balustrady dla kolizji.
export function deckSolids() {
  const out = [], quad = (k, a, b, c, d) => [deckWorld(k, a, c), deckWorld(k, b, c), deckWorld(k, b, d), deckWorld(k, a, d)];
  for (const k of DECKS) for (let s = DECK.from; s < DECK.to; s += 12) {
    const e = Math.min(DECK.to, s + 12), h0 = deckHeight(s), h1 = deckHeight(e), lo = Math.min(h0, h1), hi = Math.max(h0, h1), wall = s < DECK.ramp0 || s >= DECK.ramp1 - 6;
    out.push({ id: 'wiadukt', rings: [quad(k, s, e, -DECK.half, DECK.half)], y0: wall ? 0 : lo - DECK.thick, y1: hi, ramp: (x, z) => deckHeight(Math.max(s, Math.min(e, deckLocal(k, x, z)[0]))) });
    if (hi > 0.5) for (let q = s; q < e; q += 4) { const t = Math.min(e, q + 4), y = [q, t].map(deckHeight); for (const g of [-1, 1]) out.push({ id: 'balustrada wiaduktu', rings: [quad(k, q, t, g * (DECK.half - 0.35), g * DECK.half)], y0: Math.max(0, Math.min(...y) - 0.4), y1: Math.max(...y) + 0.95 }); } // krótkie kawałki, bo jezdnia się wznosi
  }
  return out;
}
// Górna rura balustrady (decor/wiadukt.js: 0,98 m nad jezdnią, gruba na 17 cm) jako krawędź do ślizgu, ze spadkiem jezdni.
export function deckRails() {
  const out = []; for (const k of DECKS) for (let s = DECK.from; s < DECK.to; s += 12) { const e = Math.min(DECK.to, s + 12); if (Math.min(deckHeight(s), deckHeight(e)) > 0.5) for (const g of [-1, 1]) { const [a, b] = [s, e].map((q) => deckWorld(k, q, g * (DECK.half - 0.2))); out.push({ place: 'rura wiaduktu', ax: a[0], az: a[1], bx: b[0], bz: b[1], y: deckHeight(s) + 1.06, y2: deckHeight(e) + 1.06, rail: true, high: true }); } }
  return out;
}

const COLUMNS = [288, 289, 290, 291, 292, 293, 294, 295, 296, 297, 298, 299, 300, 301, 302, 303, 419, 420, 421, 422, 423, 424, 425, 426, 427, 428, 429, 430, 431, 432, 433, 434, 741, 743, 745, 746, 748, 750, 751, 752, 754, 756, 758, 760, 762, 765, 767, 769].map((n) => `w238425${n}`);
export default {
  id: 'w237753334', name: 'Wiadukt', osm: ['w237753334', 'w238377433', 'w238377434', 'w238377435', 'w238377436', 'w238377437', ...COLUMNS],
  // Zostają tylko słupy z OSM (granatowe, okrągłe), dociągnięte do spodu pomostu.
  build(old) {
    const kit = createKit(this.id, undefined, { x: 0, z: 0, angle: 0 });
    for (const b of old) {
      if (!COLUMNS.includes(b.g)) continue;
      const r = b.r[0], n = r.length / 2; let x = 0, z = 0; for (let i = 0; i < r.length; i += 2) { x += r[i] / 100 / n; z += r[i + 1] / 100 / n; }
      const k = DECKS.reduce((p, q) => (Math.abs(deckLocal(q, x, z)[1]) < Math.abs(deckLocal(p, x, z)[1]) ? q : p));
      kit.prism(kit.ellipse(x, z, 0.62, 0.62, 14), 0, deckHeight(deckLocal(k, x, z)[0]) - DECK.thick + 0.1, { style: STYLE.BLANK, color: 0x3a5d80, roof: 0x3a5d80 });
    }
    return kit.solids;
  },
};
