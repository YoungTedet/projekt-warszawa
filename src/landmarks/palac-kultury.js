// Pałac Kultury i Nauki, 237 m: bryły (kolizje, cienie). Okna, attyki, zegar i kapitele: decor/palac-kultury.js.
// u rośnie na południe, v na zachód (Sala Kongresowa); fasada z portykiem patrzy na −v, czyli na plac Centralny.
import { createKit, STYLE } from './kit.js';
import { bounds, inPolygon } from '../geo/polygon.js';

const STONE = 0xcdc1aa, TRIM = 0xdad0bb, ROOF = 0x8d8a80, GOLD = 0xd9b13c;
export const FRAME = { x: 12.5, z: 5.7, angle: 70 };
export const U = -1.45, V = -0.45; // oś wieży
// Wysokości z proporcji na zdjęciach: gzyms skrzydeł, gzyms główny (taras 114 m), arkady, zegar 165 m.
export const Y = { base: 18, wing: 65.4, main: 128.8, arcade: 158.6, clock: 176.2 };
// Małe portyki pawilonów: [środek u, linia frontu v, kierunek].
export const PORTICOS = [-119, -75, 70, 114].flatMap((u) => [[u, -90.7, -1], [u, 89.6, 1]]);
export const OWN = new Map([[70, 0], [114, -0.3]]); // portyki od zachodu, przed którymi schody buduje palac-zachod.js: środek u → gdzie względem frontu kończy się boczny murek
export const SIDE = [[-58, 1], [53.3, -1]]; // kolumnady pawilonów od strony dziedzińca: [linia u, strona]
export const SIDE_V = -67.1, SIDE_COLS = [-9.4, -6.2, -2.07, 2.07, 6.2, 9.4], FLOOR = { small: 1, side: 0.8, end: 1.2, terrace: 1.4 }, CHEEK = 0.5;
// Portyki szczytowe pawilonów (sześć kolumn, środkowe cztery wysunięte): [kierunek u, ściana, środek v, linia frontu].
export const ENDS = [[-1, -127.35, 66.6, -134.9], [-1, -128, -67.7, -135.4], [1, 123.3, -68.5, 131.7], [1, 123.6, 65.8, 131.9]];
export const END_FRONT = [-6.2, -2.07, 2.07, 6.2], END_OUTER = [-10.2, 10.2];
// Portyki skrzydeł środkowych (cztery wysokie kolumny): południowe z kinem i północne. Dalej: [ściany czołowe v0, v1], [lico i ściany skrzydeł cofniętych].
export const WINGS = [{ d: 1, wall: 63.7, v: -0.75, front: 68.2, face: [-13, 11.7], flank: 59.1, side: [-18, 17] }, { d: -1, wall: -69.8, v: -0.8, front: -73.9, face: [-12.3, 11.1], flank: -65.5, side: [-17.7, 16.4] }];
export const WING_COLS = [-6.6, -2.35, 2.35, 6.6];
// Bramy na dziedzińce po obu stronach Sali Kongresowej: środek u, połowa szerokości; dwa przejazdy o środkach ±ARCH.at.
export const GATES = [{ u: 51.6, w: 11.5, year: '1955' }, { u: -54.6, w: 11.4, year: '1952' }], GATE_V = [68, 82], ARCH = { at: 3.9, r: 2.2, spring: 5.7 };

// Sala Kongresowa: walec o środku (u, v) i promieniu r. Kąty w stopniach od osi zachodniej (+v) ku południu (+u); trzy portale, między nimi okna w pilastrach i nisze.
export const DRUM = { u: -1.6, v: 84, r: 41, terrace: 47, portals: [-50, 0, 50], windows: [-74, -25, 25, 74], niches: [-83.6, -64.6, -35, -15, 15, 35, 64.6, 83.6], cols: [-4.2, -2.35, 2.35, 4.2] };
export const onDrum = (deg, t, n) => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [DRUM.u + t * c + n * s, DRUM.v - t * s + n * c]; };
// Płot placu budowy (remont trwa do 2027/2028) i kontenery zaplecza: [u, v].
export const HOARDING = [[-42.9, 107.2], [-45.6, 113.5], [-41.8, 121.4], [-33.6, 128.6], [-22.5, 133.4], [-12.6, 135], [-11.6, 130.6]];
export const NETTING = [[-38, -14], [-61, -39.5], [-82, -64]]; // pomarańczowa siatka na tarasie, kąty
export const STOCK = [[-41, 112, 0.4], [-37.4, 117.8, 0.7], [-33.8, 122.6, 0.8], [-29.4, 124.4, 1], [-24.4, 128.6, 1.2], [-18.4, 131.4, 1.3]], SKIP = [-36.2, 113.4]; // palety [u, v, obrót] i kontener na gruz
export const CABINS = [[-120, -108], [-107, -95], [-94, -82], [-81, -69]].map(([a, b]) => [a, b, 104.2, 107]);

// Wycinek pierścienia walca; wnęki [kąt, połowa szerokości, głębokość] mają ściany równoległe do osi wnęki.
function drumRing(r, a0, a1, notches = [], inner = null) {
  const D = 180 / Math.PI, out = [], cut = notches.map(([a, w, d]) => ({ a, w, d, h: Math.asin(w / r) * D })).sort((p, q) => p.a - q.a);
  for (let a = a0, k = 0; ;) {
    const n = cut[k];
    if (n && n.a - n.h < a + 2.25) { const e = Math.sqrt(r * r - n.w * n.w); if (n.a - n.h > a + 0.05) out.push(onDrum(a, 0, r)); out.push(onDrum(n.a, -n.w, e), onDrum(n.a, -n.w, r - n.d), onDrum(n.a, n.w, r - n.d), onDrum(n.a, n.w, e)); a = n.a + n.h + 0.6; k++; continue; }
    out.push(onDrum(Math.min(a, a1), 0, r)); if (!(a < a1)) break; a += 2.25;
  }
  if (inner) for (let a = a1; ; a -= 4) { out.push(onDrum(Math.max(a, a0), 0, inner)); if (!(a > a0)) break; }
  return out;
}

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
    const st = { color: STONE, roof: ROOF, style: STYLE.BLANK }, trim = { color: TRIM, roof: TRIM, style: STYLE.BLANK }, step = { ...trim, stairs: true };
    const block = (u0, u1, v0, v1, y0, y1, e = 0.6, h = 1) => { k.box(u0, u1, v0, v1, y0, y1, st); k.box(u0 - e, u1 + e, v0 - e, v1 + e, y1, y1 + h, trim); };
    const tower = (r, y0, y1, e, h) => block(U - r, U + r, V - r, V + r, y0, y1, e, h);

    // Parter do 18 m: obrys z OSM, w którym wykusze portyków zamieniamy na otwarte kolumnady, łuk Sali Kongresowej na osobny walec,
    // a zachodnie dziedzińce otwieramy bramami (pierścień wewnętrzny łączy się z zewnętrznym w miejscu bramy).
    const drop = (u, v) => (Math.abs(u) > 60 && (v < -88 || v > 87.4)) || (v > -78.3 && v < -56 && (Math.abs(u + 58) < 0.7 || Math.abs(u - 53.3) < 0.7))
      || (v > 84 && Math.abs(u) < 43) || (u < -128.6 || (u < -128 && v > 0) || u > 124.6) || (Math.abs(v) < 10 && (u < -70.4 || (u > 64.4 && u < 69)))
      || GATES.some((g) => Math.abs(u - g.u) < g.w - 1 && v > 80 && v < 84);
    const base = osmSolids.find((b) => b.y0 === 0 && b.y1 <= 2200);
    if (base) {
      const cm = (u, v) => [Math.round((FRAME.x + u * c - v * s) * 100), Math.round((FRAME.z + u * s + v * c) * 100)];
      const rings = base.r.map((f) => { const o = []; for (let i = 0; i < f.length; i += 2) { const x = f[i] / 100 - FRAME.x, z = f[i + 1] / 100 - FRAME.z; o.push([x * c + z * s, -x * s + z * c]); } return o; });
      // Dziedziniec zaczynamy obchodzić od narożnika bramy; punkty na jej wewnętrznej ścianie odpadają.
      const yards = rings.slice(1).map((r) => { const g = GATES.find((q) => q.u > 0 === r[0][0] > 0), on = ([u, v]) => v > 67.3 && Math.abs(u - g.u) < g.w - 0.1, n = r.length, k = r.findIndex((p, i) => !on(p) && on(r[(i + n - 1) % n])); return { g, pts: k < 0 ? [] : Array.from({ length: n }, (_, i) => r[(k + i) % n]).filter((p) => !on(p)) }; });
      const o = []; let last = null;
      for (const [u, v] of rings[0]) {
        if (drop(u, v)) { last = [u, v]; if (u > 124.6 && u < 127 && v < -53 && v > -58 && !o.some((p) => p[1] === -57.6)) o.push([123.2, -57.6], [124.2, -57.6]); continue; }
        if (v < -52 && Math.abs(u) < 26) { if (u > -23 && u < 17) continue; o.push([u, -45.4]); continue; } // portyk główny: ściana cofnięta o 7 m
        const yard = last && last[1] > 80 && last[1] < 84 && yards.find((q) => Math.abs(last[0] - q.g.u) < q.g.w && Math.abs(u - q.g.u) < q.g.w + 1); if (yard) o.push(...yard.pts);
        last = null; o.push([u, v]);
      }
      k.raw({ ...base, id: 'pkin/obrys', g: this.id, w: undefined, sh: undefined, /* bez witryn i markiz na zabytku */ n: this.name, s: STYLE.BLANK, r: [o.flatMap(([u, v]) => cm(u, v))] }, { color: STONE, roof: ROOF });
    } else k.box(-123, 119, -83, 80, 0, 18, st);

    // Portyk główny: stylobat ze schodami, dziesięć kolumn, belkowanie i attyka.
    for (let i = 0; i < 5; i++) k.box(-23.3 + i * 0.02, 17.5 - i * 0.02, -55.2 + i * 0.5, -45 - i * 0.02, i ? i * 0.22 : 0, (i + 1) * 0.22, i < 4 ? step : trim);
    for (let i = 0; i < 10; i++) k.prism(k.ellipse(-20.9 + i * 4, -51.2, 0.78, 0.78, 16), 1.1, 14.2, trim);
    k.box(-23.3, 17.5, -52.9, -45, 14.2, 18.6, st); k.box(-24, 18.2, -53.6, -45, 18.6, 19.4, trim);
    block(-13.5, 10.6, -46.5, -29.5, 18, 24.2);
    // Cokoły dwóch siedzących posągów przy schodach.
    for (const u of [-26.2, 20.4]) k.box(u - 1.7, u + 1.7, -57.5, -52.8, 0, 2.2, st);
    for (const [a, b] of [[-24.6, -23.34], [17.54, 18.8]]) k.box(a, b, -55.1, -44.9, 0, 1.6, trim); // murek między podestem a cokołem: bez niego spadało się w szczelinę
    // Schody: stopnie po 20 cm, każdy niższy wysunięty o `run`; u0…u1 i v0…v1 to spocznik, d = strona ('u' lub 'v', znak).
    // Boki schodów zamykają murki wyższe o 0,5 m od spocznika: z wyższej krawędzi nie da się spaść bokiem w bryłę.
    const cheek = (u0, u1, v0, v1, top) => k.box(u0, u1, v0, v1, 0, top + CHEEK, trim), run = (n, w = 0.36) => n * w - 0.12;
    const stairs = (u0, u1, v0, v1, top, axis, sign, run = 0.36) => {
      k.box(u0, u1, v0, v1, 0, top, trim); // niższe stopnie to wąskie listwy przy krawędzi; boki i tyły rozsunięte, żeby nie leżały w jednej płaszczyźnie
      for (let i = 1, y = top - 0.2; y > 0.05; i++, y -= 0.2) { const e = run * i, w = 0.03 * i, b = 0.5 + w; if (axis === 'u') k.box(sign > 0 ? u1 - b : u0 - e, sign > 0 ? u1 + e : u0 + b, v0 + w, v1 - w, 0, y, step); else k.box(u0 + w, u1 - w, sign > 0 ? v1 - b : v0 - e, sign > 0 ? v1 + e : v0 + b, 0, y, step); }
    };
    // Małe portyki pawilonów i kolumnady od dziedzińca.
    for (const [u, v, d] of PORTICOS) {
      const own = d > 0 && OWN.has(u); if (own) k.box(u - 6, u + 6, v - 5.6, v, 0, FLOOR.small, trim); else stairs(u - 6, u + 6, Math.min(v, v - d * 5.6), Math.max(v, v - d * 5.6), FLOOR.small, 'v', d);
      for (const o of [-6.6, 6]) cheek(u + o, u + o + 0.6, v - d * 5.5, own ? v + OWN.get(u) : v + d * run(5), FLOOR.small);
      for (const o of [-4.7, -1.75, 1.75, 4.7]) k.prism(k.ellipse(u + o, v - d * 1.1, 0.6, 0.6, 14), FLOOR.small, 9.6, trim);
      k.box(u - 6, u + 6, v, v - d * 5.6, 9.6, 12.4, st); k.box(u - 6.5, u + 6.5, v + d * 0.5, v - d * 5.6, 12.4, 13.1, trim);
    }
    for (const [u, d] of SIDE) {
      stairs(Math.min(u, u - d * 4.5), Math.max(u, u - d * 4.5), -77.7, -56.5, FLOOR.side, 'u', d);
      for (const o of [-78.35, -56.5]) cheek(u - d * 4.4, u + d * run(4), o, o + 0.65, FLOOR.side);
      for (const o of SIDE_COLS) k.prism(k.ellipse(u - d * 1, SIDE_V + o, 0.68, 0.68, 14), FLOOR.side, 9.6, trim);
      k.box(u, u - d * 4.5, -77.7, -56.5, 9.6, 12.4, st); k.box(u + d * 0.5, u - d * 4.5, -78.2, -56, 12.4, 13.1, trim);
    }
    // Portyki szczytowe: Świętokrzyska i Aleje Jerozolimskie.
    for (const [d, wall, v, front] of ENDS) {
      const span = (a, b) => [Math.min(a, b), Math.max(a, b)], back = front - d * 2.2, F = FLOOR.end;
      k.box(...span(wall - d * 0.1, back), v - 11.6, v + 11.6, 0, F, trim); stairs(...span(wall - d * 0.05, front), v - 10.4, v + 10.4, F, 'u', d, 0.38);
      for (const e of [-1, 1]) { cheek(...span(back + d * 0.02, front + d * run(6, 0.38)), ...span(v + e * 10.4, v + e * 11.5), F); if (e < 0 || d > 0 || v < 0) cheek(...span(wall - d * 0.02, back + d * 0.4), ...span(v + e * 11.55, v + e * 12.1), F); } // portyk północno-zachodni jest z boku otwarty na skarpę (palac-zachod.js)
      for (const o of END_FRONT) k.prism(k.ellipse(front - d * 1, v + o, 0.72, 0.72, 16), F, 10.7, trim);
      for (const o of END_OUTER) k.prism(k.ellipse(back - d * 1, v + o, 0.72, 0.72, 16), F, 10.7, trim);
      k.box(...span(wall - d * 0.6, back), v - 11.4, v + 11.4, 10.7, 12.6, st); k.box(...span(wall - d * 0.55, back + d * 0.6), v - 12, v + 12, 12.6, 13.25, trim);
      k.box(...span(wall - d * 0.5, front), v - 7.4, v + 7.4, 10.7, 13, st); k.box(...span(wall - d * 0.45, front + d * 0.7), v - 8.1, v + 8.1, 13, 13.7, trim);
    }

    // Skrzydła środkowe: czoło idzie jedną płaszczyzną od chodnika po gzyms, boki są cofnięte i niższe.
    for (const w of WINGS) {
      const span = (a, b) => [Math.min(a, b), Math.max(a, b)], core = w.d * 34.5;
      block(...span(core, w.wall), ...w.face, 18, 27.6, 0.9, 1); block(...span(core - w.d * 0.3, w.flank), ...w.side, 18, 25.4, 0.7, 0.9); block(...span(core + w.d * 2, w.wall - w.d * 2.2), w.face[0] + 2.2, w.face[1] - 2.2, 28.6, 32.4, 0.35, 0.6);
      stairs(...span(w.wall - w.d * 0.05, w.front), w.v - 8.6, w.v + 8.6, FLOOR.end, 'u', w.d, 0.38);
      for (const e of [-1, 1]) cheek(...span(w.wall - w.d * 0.02, w.front + w.d * run(6, 0.38)), ...span(w.v + e * 8.55, w.v + e * 9.65), FLOOR.end);
      for (const o of WING_COLS) { k.box(...span(w.front - w.d * 2.05, w.front - w.d * 0.05), w.v + o - 1, w.v + o + 1, FLOOR.end, 1.9, trim); k.prism(k.ellipse(w.front - w.d * 1.05, w.v + o, 0.8, 0.8, 16), 1.9, 14.2, trim); }
      k.box(...span(w.wall - w.d * 0.5, w.front), w.v - 7.75, w.v + 7.75, 14.2, 17.3, st); k.box(...span(w.wall - w.d * 0.45, w.front + w.d * 0.8), w.v - 8.5, w.v + 8.5, 17.3, 18.2, trim);
    }
    for (const [u0, u1] of [[-122, -73], [68, 118]]) for (const [v0, v1] of [[-81, -56], [53, 79]]) block(u0, u1, v0, v1, 18, 22.5);

    // Bramy: trzy filary, nad łukami mur do 16,4 m, przed nimi kolumny z belkowaniem.
    for (const { u, w } of GATES) {
      const [v0, v1] = GATE_V, top = ARCH.spring + ARCH.r, a = ARCH.at - ARCH.r, b = ARCH.at + ARCH.r;
      for (const [p, q] of [[-w, -b], [-a, a], [b, w]]) k.box(u + p, u + q, v0, v1, 0, top, st);
      k.box(u - w, u + w, v0, v1, top, 15.6, st); k.box(u - w, u + w, v0 - 0.4, v1 + 0.5, 15.6, 16.4, trim);
      for (const o of [-7.3, -0.85, 0.85, 7.3]) { k.box(u + o - 0.75, u + o + 0.75, v1, v1 + 2, 0, 0.35, trim); k.prism(k.ellipse(u + o, v1 + 1.05, 0.62, 0.62, 14), 0.35, 10.7, trim); }
      k.box(u - 8.6, u + 8.6, v1 - 0.5, v1 + 1.9, 10.7, 12.6, st); k.box(u - 9, u + 9, v1 - 0.45, v1 + 2.5, 12.6, 13.3, trim);
    }

    // Sala Kongresowa: taras ze schodami, dolny walec z trzema portalami, piętro z konsolami i stopniowany bęben.
    const D = DRUM, ringAt = (r, y0, y1, o, notches, a = 90) => k.prism(drumRing(r, -a, a, notches), y0, y1, o), F = FLOOR.terrace;
    const portal = D.portals.map((a) => [a, 6.6, 5.2]), bay = D.windows.map((a) => [a, 1.5, 0.45]), niche = D.niches.map((a) => [a, 0.85, 0.8]);
    k.prism(drumRing(D.terrace, -84, 84, [], 35), 0, F, { ...trim, color: 0xaea898, roof: 0xb3ac9c });
    for (const a of D.portals) {
      for (let i = 1; i < 7; i++) k.prism(drumRing(D.terrace + 0.42 * i, a - 11.4 + i * 0.05, a + 11.4 - i * 0.05, [], D.terrace - 0.7 + 0.07 * i), 0, F - 0.2 * i, step);
      for (const e of [-12.6, 12.6]) k.prism([[-0.95, -1.4], [0.95, -1.4], [0.95, 1.4], [-0.95, 1.4]].map(([t, n]) => onDrum(a + e, t, D.terrace + 0.9 + n)), 0, F + CHEEK + 0.02, { ...trim, color: 0xaea898 });
      for (const t of D.cols) { const [u, v] = onDrum(a, t, 39.6); k.prism(k.ellipse(u, v, 0.72, 0.72, 18), F, 10.7, trim); }
    }
    for (const e of [-1, 1]) k.prism([[D.r - 0.3, 0], [D.terrace - 0.1, 0], [D.terrace - 0.1, 0.55], [D.r - 0.3, 0.55]].map(([n, t]) => onDrum(e * 83.9, -e * t, n)), 0.2, F + CHEEK + 0.04, { ...trim, color: 0xaea898 });
    for (const [a, b] of [[-83.8, -63.4], [-36.6, -13.8], [13.8, 36.6], [63.4, 83.8]]) k.prism(drumRing(D.terrace - 0.05, a, b, [], D.terrace - 0.6), F, F + 0.5, { ...trim, color: 0xaea898 });
    ringAt(D.r, 1.2, 2.3, st, [...portal, ...bay]); ringAt(D.r, 2.3, 4.9, st, [...portal, ...bay, ...niche]); ringAt(D.r, 4.9, 10.7, st, [...portal, ...bay]);
    ringAt(D.r, 10.7, 12.1, trim); ringAt(D.r + 0.95, 12.1, 13.2, trim); ringAt(38.4, 13.2, 16.9, st); ringAt(40, 16.9, 17.7, trim); ringAt(39.2, 17.7, 18.9, trim);
    for (const [r, y0, y1] of [[26.5, 18, 23.2], [23.8, 23.6, 24.9], [21.6, 25.2, 26]]) { k.prism(k.ellipse(D.u, D.v, r, r, 96), y0, y1, st); k.prism(k.ellipse(D.u, D.v, r + 0.35, r + 0.35, 96), y1, y1 + 0.35, { ...trim, roof: 0xa1957f }); }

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

// Dane miasta wokół Pałacu: chodniki z OSM biegną przez taras Sali Kongresowej i plac budowy, a murki z OSM zastępuje brzeg tarasu.
export function clearPalac(city) {
  const A = (FRAME.angle * Math.PI) / 180, c = Math.cos(A), s = Math.sin(A), local = (x, z) => { const a = x / 100 - FRAME.x, b = z / 100 - FRAME.z; return [a * c + b * s, -a * s + b * c]; };
  const site = (u, v) => { let on = false; const P = [[-20, 90], ...HOARDING]; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > v !== P[j][1] > v && u < ((P[j][0] - P[i][0]) * (v - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) on = !on; return on; };
  const f = BUILT.find((b) => b.id === 'pkin/obrys')?.r[0], hull = f && Array.from({ length: f.length / 2 }, (_, i) => [f[i * 2] / 100, f[i * 2 + 1] / 100]);
  const box0 = hull && bounds(hull), inHull = (x, z) => x >= box0[0] && x <= box0[2] && z >= box0[1] && z <= box0[3] && inPolygon(x, z, [hull]); // prostokąt najpierw, bo sprawdzamy każdy metr ścieżek całego miasta
  const inside = (u, v) => (v > 83 && Math.hypot(u - DRUM.u, v - DRUM.v) < DRUM.terrace + 4) || site(u, v) || site(u - 1.2, v - 1.2) || ENDS.some(([d, wall, w, front]) => Math.abs(v - w) < 13 && (u - wall) * d > -1 && (u - front) * d < 3.6)
    || WINGS.some((w) => Math.abs(v - w.v) < 10.5 && (u - w.wall) * w.d > -1 && (u - w.front) * w.d < 3.6) || PORTICOS.some(([a, w, d]) => Math.abs(u - a) < 7.5 && (v - w) * d > -6 && (v - w) * d < 2.8)
    || SIDE.some(([a, d]) => v > -79.5 && v < -54.8 && (u - a) * d > -5 && (u - a) * d < 2.4) || (Math.abs(u + 2) < 21 && v > -56 && v < -37) || (hull && inHull(FRAME.x + u * c - v * s, FRAME.z + u * s + v * c));
  const parked = (u, v) => CABINS.some(([u0, u1, v0, v1]) => u > u0 - 1.4 && u < u1 + 1.4 && v > v0 - 2.8 && v < v1 + 2.8);
  for (const t of Object.values(city.tiles)) {
    if (t.cars) t.cars = t.cars.filter((_, i) => { const k = i - (i % 3); return !parked(...local(t.cars[k], t.cars[k + 1])); }); // kontenery stoją na miejscach postojowych
    t.paths = t.paths.flatMap((p) => {
      if (p.k !== 'f') return [p];
      // Ścieżka co metr; z odcinków na zewnątrz zostają końce i pierwotne wierzchołki.
      const dense = []; for (let i = 0; i < p.p.length; i += 2) { const x = p.p[i], z = p.p[i + 1]; dense.push([x, z, true]); if (i + 2 < p.p.length) { const X = p.p[i + 2] - x, Z = p.p[i + 3] - z, n = Math.ceil(Math.hypot(X, Z) / 100); for (let k = 1; k < n; k++) dense.push([Math.round(x + (X * k) / n), Math.round(z + (Z * k) / n), false]); } }
      if (!dense.some(([x, z]) => inside(...local(x, z)))) return [p];
      const runs = []; let run = null; for (const q of dense) { if (inside(...local(q[0], q[1]))) { run = null; continue; } if (!run) runs.push((run = [])); run.push(q); }
      return runs.map((r) => r.filter((q, i) => q[2] || !i || i === r.length - 1)).filter((r) => r.length > 1).map((r) => ({ ...p, p: r.flatMap(([x, z]) => [x, z]) }));
    });
    t.fences = (t.fences ?? []).filter((f) => { if (f.k !== 'w') return true; for (let i = 0; i < f.p.length; i += 2) { const [u, v] = local(f.p[i], f.p[i + 1]); if ((Math.abs(Math.hypot(u - DRUM.u, v - DRUM.v) - DRUM.terrace) > 2.4 || v < 80) && !(u > -27 && u < 23 && v > -60 && v < -44)) return true; } return false; });
  }
  // Płot i kontenery: tylko kolizje, rysuje je decor/kongresowa.js.
  const box = (P, y1) => ({ id: 'pkin/budowa', rings: [P.map(([u, v]) => [FRAME.x + u * c - v * s, FRAME.z + u * s + v * c])], y0: 0, y1 });
  city.solids ??= [];
  for (let i = 1; i < HOARDING.length; i++) { const [a, b] = [HOARDING[i - 1], HOARDING[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (-(b[1] - a[1]) / L) * 0.09, y = ((b[0] - a[0]) / L) * 0.09; city.solids.push(box([[a[0] + x, a[1] + y], [b[0] + x, b[1] + y], [b[0] - x, b[1] - y], [a[0] - x, a[1] - y]], 2.2)); }
  const pad = (u, v, deg, a, b, h) => { const t = ((deg - FRAME.angle) * Math.PI) / 180, p = Math.cos(t), q = Math.sin(t); return box([[-a, -b], [a, -b], [a, b], [-a, b]].map(([m, n]) => [u + m * p - n * q, v + m * q + n * p]), h); };
  STOCK.forEach(([u, v, r], i) => city.solids.push(pad(u, v, 70 + r * 40, 0.75, 0.55, 0.7 + (i % 3) * 0.35))); city.solids.push(pad(...SKIP, 118, 2.2, 1.07, 1.5));
  for (const [a0, a1] of NETTING) for (let a = a0; a < a1 - 0.1; a += 3) { const b = Math.min(a1, a + 3); city.solids.push({ ...box([onDrum(a, 0, 45.86), onDrum(a, 0, 45.94), onDrum(b, 0, 45.94), onDrum(b, 0, 45.86)], FLOOR.terrace + 1.15) }); }
  for (const [u0, u1, v0, v1] of CABINS) city.solids.push(box([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], 5.6));
}
