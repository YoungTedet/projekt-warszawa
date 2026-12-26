// Pierzeja Zielnej: PAST-a (39), Mała PAST-a (37), Zielna 37A na słupach nad ul. Bagno, Zielna 41/43 i szklane sklepienie na skwerze.
// Obrysy z OSM; podział brył, wysokości pięter i kolory odczytane ze zdjęć, więc przybliżone (docs/referencje-zlota-chmielna.md).
// Detale (okna łukowe, gzymsy, Kotwica, słupy) dokłada decor/zielna.js w tym samym układzie: u wzdłuż ulicy na południe, v w głąb budynku.
import { createKit, STYLE } from './kit.js';
import { SKINS, MODE } from './skorki.js';

export const ZIELNA = { x: 25.7, z: -514.6, angle: 69.4 };
export const PAST = { u: 21.3, v: 17.65, top: 46.2 }, MALA = { u0: 21.3, u1: 45.6, top: 22.4 }, BAGNO = { u0: 45.65, core: 57.6, u1: 63.7, v: 17.6, y: 4.9, top: 30.6, posts: [1.1, 6.3, 11.5, 16.7].map((v) => [48.35, v]) };
const skin = (b, o, w = b.w) => { SKINS.push({ g: 'zielna', r: b.r, y0: b.y0, y1: b.y1, w, o }); return b; };
const BROWN = 0x9b938a, STONE = 0xd0cabc, BLACK = 0x2a3036, WHITE = 0xe0ded6, PINK = 0xd6c3b4;
const plain = (c, roof = 0x6f7173) => ({ style: STYLE.BLANK, color: c, roof });
const BACK = { mode: MODE.PUNCH, glass: 0x2b3439, bay: 3.2, floor: 3.7, lo: 0.26, hi: 0.78, fx: 0.28, base: 0.4 };

export const zielna = {
  id: 'zielna', name: 'PAST-a', osm: ['w27568865', 'w27568864', 'w27568861', 'w28333232', 'w221742603'],
  build(osm) {
    const k = createKit('zielna', '', ZIELNA), by = (g) => osm.find((b) => b.g === g), east = (L, x, z, i, l, nx) => nx > 0.8;
    // Skórka tylko na wskazanych ścianach; front rysuje decor.
    const skinOn = (b, o, ok) => { const w = {}, r = b.r[0], n = r.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = r[2 * j] - r[2 * i], dz = r[2 * j + 1] - r[2 * i + 1], L = Math.hypot(dx, dz) || 1; if (!ok(dz / L, -dx / L, L / 100)) w[`0:${i}`] = []; } return skin(b, o, w); };
    // PAST-a: tynkowana wieża, wyższy blok z windami od podwórka i szklane piętro na tarasie.
    const past = k.box(0, PAST.u, 0, PAST.v, 0, PAST.top, plain(BROWN)); past.n = 'PAST-a'; if (by('w27568865')?.sh) past.sh = by('w27568865').sh;
    skinOn(past, { ...BACK, panel: BROWN }, (nx) => nx < -0.8);
    skinOn(k.box(0, 6.95, PAST.v - 0.05, 25.7, 0, 52, plain(0x8a8883)), { ...BACK, panel: 0x8a8883, bay: 3.4, fx: 0.36, lo: 0.4, hi: 0.72 }, () => true);
    k.box(2.6, PAST.u - 2.6, 2.6, PAST.v - 0.2, PAST.top, 49.6, plain(0x9b9a95));
    // Mała PAST-a: kamienny front i cofnięta mansarda z ciemnej blachy.
    const mala = k.prism([[MALA.u0, 0], [MALA.u1, 0], [MALA.u1, 17.6], [35.9, 17.6], [35.9, 19.4], [30.4, 19.4], [30.4, 17.6], [MALA.u0, 17.6]], 0, MALA.top, plain(STONE)); if (by('w27568864')?.sh) mala.sh = by('w27568864').sh;
    skinOn(mala, { ...BACK, panel: 0xc9c2b2, floor: 3.6 }, (nx) => nx < -0.8);
    k.box(MALA.u0, MALA.u1 - 0.05, 1.5, 16.4, MALA.top, 28.2, plain(0x4c5154, 0x8b9194));
    // Zielna 37A: szkło nad ulicą, biała wieża schodów od południa sięga ziemi, z drugiej strony podpory przy ścianie sąsiada.
    const over = k.box(BAGNO.u0, BAGNO.core, 0, BAGNO.v, BAGNO.y, BAGNO.top - 1.2, plain(BLACK, 0x85898b));
    skin(over, { mode: MODE.RIBBON, panel: WHITE, glass: 0x151c23, bay: 1.35, floor: 3.55, lo: 0.2, hi: 0.985, fx: 0.022, base: BAGNO.y });
    const core = k.box(BAGNO.core, BAGNO.u1, -0.25, BAGNO.v + 0.1, 0, BAGNO.top, plain(WHITE, 0x8d9092)); skin(core, { mode: MODE.PANEL, panel: WHITE, bay: 1.2, floor: 0.75, lo: 0, gap: 0 });
    for (const [u, v] of BAGNO.posts) k.prism(k.ellipse(u, v, 0.4, 0.4, 14), 0, BAGNO.y, plain(0xdcdad3));
    // Zielna 41/43: różowawy kamień z zielonymi oknami, przy PAST-cie pochyła szklana ściana, na górze cofnięte szkło.
    const n43 = by('w28333232');
    if (n43) {
      const r = n43.r[0], n = r.length / 2; let cx = 0, cz = 0; for (let i = 0; i < n; i++) { cx += r[2 * i] / n; cz += r[2 * i + 1] / n; }
      const inset = r.map((v, i) => Math.round(v + ((i % 2 ? cz : cx) - v) * 0.13)), body = { ...n43, id: 'zielna/43', g: 'zielna', s: STYLE.BLANK, c: PINK, rc: 0x8b8d8d, y0: 0, y1: 2720, w: undefined, f: undefined, e: undefined };
      k.solids.push(body, { ...body, id: 'zielna/43-gora', sh: undefined, r: [inset], y0: 2720, y1: 3080, s: STYLE.BLANK, c: 0x4a6470 });
      skin(body, { mode: MODE.PUNCH, panel: PINK, glass: 0x24504c, bay: 3.1, floor: 3.75, lo: 0.24, hi: 0.76, fx: 0.27, base: 4.6, lobby: { h: 4.6, bay: 3.1, panel: 0xc2b1a4, wall: 0x9c8f7c, fx: 0.13, head: 0.9 }, edge: (L, x, z) => (Math.hypot(x - 23.8, z + 519.8) < 1.5 ? { mode: MODE.CURTAIN, panel: 0x6f8f86, glass: 0x2f6a5c, bay: 1.35, floor: 1.9, lo: 0.03, hi: 0.97, fx: 0.03, base: 0, lobby: null } : null) });
      skin(k.solids.at(-1), { mode: MODE.CURTAIN, panel: 0x5d747c, glass: 0x24485a, bay: 1.5, floor: 3.6, lo: 0.1, hi: 0.92, fx: 0.04, base: 27.2 });
    }
    return k.solids;
  },
};
// Szklane sklepienie nad wejściem 9 stacji Świętokrzyska (schody z OSM leżą dokładnie pod nim): przezroczystą siatkę rysuje decor/zielna.js, tutaj tylko kolizja.
// Otwarte od ul. Zielnej (u = −l); boki i tył zamyka szkło.
export const VAULT = { x: 57.4, z: -498.55, angle: -18.8, r: 2.9, h: 3.6, l: 7.1 };
export const vaultSolids = () => { const A = (VAULT.angle * Math.PI) / 180, c = Math.cos(A), s = Math.sin(A), at = (u, v) => [VAULT.x + u * c - v * s, VAULT.z + u * s + v * c], { l, r, h } = VAULT; return [[-l, l, -r - 0.15, -r + 0.15], [-l, l, r - 0.15, r + 0.15], [l - 0.1, l + 0.2, -r, r]].map(([a, b, p, q]) => ({ id: 'szklane sklepienie', rings: [[at(a, p), at(b, p), at(b, q), at(a, q)]], y0: 0, y1: h })); };
