// Muzeum Sztuki Nowoczesnej oraz stałe bryły placu Centralnego: trybuna honorowa, kandelabry, ławki kręgowe, głazy, plac budowy TR.
// u rośnie na południe (wzdłuż Marszałkowskiej), v na zachód (w stronę Pałacu). Nawierzchnie i detale: decor/plac-centralny.js, decor/muzeum-sztuki.js.
import { NEW_LOOK } from '../look.js';
import { createKit, STYLE } from './kit.js';
import { skin, MODE } from './skorki.js';

const WHITE = NEW_LOOK ? 0xd3d1ca : 0xf3f3ef, SHADE = NEW_LOOK ? 0xc4c2bb : 0xe3e3de, ROOF = NEW_LOOK ? 0xcac9c3 : 0xe9e9e4, /* biały beton odbija ok. 65% światła, a nie 90%, inaczej w słońcu ginie rysunek ściany */ GLASS = 0x5e6d74, GRANITE = 0xaeaca6;
export const MSN = { x: 204.8, z: -144.1, angle: 69.86, h: 52.1, w: 20 }; // połowy długości i szerokości
export const Y = { under: 3, low: 12.4, up: 13.4, top: 26 };
// Wnęki odczytane ze zdjęć (docs/referencje-plac-centralny.md): [od, do] wzdłuż ściany, [dół, góra] w metrach, d = głębokość wnęki, g = cofnięcie szyby.
export const NOTCH = {
  southUp: { t: [-6.8, 1.2], y: [15.6, 20.6], d: 1.3 }, southLow: { t: [-3.3, 1.4], y: [6.6, 11.5], d: 0.9 },
  westUp: { t: [-7.5, 11], y: [15.7, 20.9], d: 2.1 }, westLow: { t: [-8, 5.5], y: [6.8, 10.6], d: 1.4 }, westSmall: { t: [-24, -21.2], y: [6.4, 9.2], d: 0.6 },
  eastUp: { t: [-18, 0], y: [16, 22.6], d: 5 }, eastLow: { t: [24, 40], y: [5.2, 10.6], d: 3 }, eastMid: { t: [-12, 4], y: [6.4, 10.8], d: 1.8 }, eastEnd: { t: [-39, -35.5], y: [15.8, 20], d: 0.8 },
};
// Cofnięte pola bez szyb: pas nad oknami do samej attyki i portal wejścia głównego od strony placu.
export const FIELD = { southUp: { t: [-6.8, 1.2], y: [Y.up, Y.top], d: 0.75 }, westUp: { t: [-8.5, 12.6], y: [Y.up, Y.top], d: 0.9 } };
export const PORTAL = { t: [15.3, 26], y: [Y.under, 11.1], d: 0.5 };
// Szklane pasy w szczelinie między bryłami; pomiędzy nimi szczelinę zamyka biały beton.
export const STRIPS = { W: [[-44, -22], [15, 50]], E: [[-30, -8], [8, 47]] };
// Trybuna honorowa: środek i kierunek (oś długa równoległa do frontu Pałacu).
export const TRIBUNE = { x: 151.6, z: -48.2, angle: 70 };
export const TRYB = { rail: { u: 5.6, h: 0.6, at: [[5.35, 'h0'], [3.1, 'h1'], [1.5, 'h1'], [-0.1, 'h2'], [-1.1, 'h2']] }, h0: 0.39, h1: 1.215, h2: 2.04, beds: [[-5.4, 2.2, 0.7, 4.3, 2.4], [-11.4, -7.5, 3, 5.6, 1.5], [-11.4, -7.5, 1, 3, 2.3], [-12.05, -8.3, -2.6, -1.8, 2.5], [-8.1, -2.2, -3.4, -1.8, 2.5], [9, 12.05, -2.4, 2.2, 2.5], [9, 12.05, 2.2, 5.6, 1.8], [-10.1, 3.6, 8.6, 9.85, 0.5]],
  drzewka: [[-6.7, -2.6, 2.5, 3.9], [-3.4, -2.65, 2.5, 4.3], [0.7, 1.7, 2.4, 4.6], [-9.2, 2, 2.3, 3.8], [10.3, -0.4, 2.5, 4.4], [10.4, 3.9, 1.8, 3.9]], // drzewka w donicach: u, v, wysokość ziemi, wysokość drzewka
  krzewy: [[-4.3, 1.6, 2.4, 1.05], [-2.6, 1.5, 2.4, 1.15], [-7.5, -2.6, 2.5, 0.7], [11.2, -1.7, 2.5, 1]] };
// Rurka pośrodku szerokich schodów: wierzchołki [x, z, y] w świecie, od dołu; wspólne dla rysunku i deski (skate/rails.js).
export const trybRail = () => { const a = (TRIBUNE.angle * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), { u, h, at } = TRYB.rail; return at.map(([v, y]) => [TRIBUNE.x + u * c - v * s, TRIBUNE.z + u * s + v * c, TRYB[y] + h]); };
// Ścieżki z OSM biegną przez schody i taras, a piesi chodzą po y = 0, więc wchodzili w stopnie. Zostają dojścia do krawędzi.
export function clearTribune(city) {
  const a = (TRIBUNE.angle * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), inside = (x, z) => { const dx = x - TRIBUNE.x, dz = z - TRIBUNE.z, u = dx * c + dz * s, v = dz * c - dx * s; return Math.abs(u) < 12.95 && v > -4.72 && v < 9.65; };
  for (const t of Object.values(city.tiles)) t.paths = t.paths.flatMap((p) => { const q = p.p, out = []; let run = null, hit = false;
    for (let i = 0; i + 3 < q.length; i += 2) { let n = 0; for (let k = 0; k <= 10; k++) if (inside((q[i] + ((q[i + 2] - q[i]) * k) / 10) / 100, (q[i + 1] + ((q[i + 3] - q[i + 1]) * k) / 10) / 100)) n++; if (n > 3) { hit = true; run = null; continue; } if (!run) { run = [q[i], q[i + 1]]; out.push({ ...p, p: run }); } run.push(q[i + 2], q[i + 3]); }
    return hit ? out : [p]; });
}
// Pięcioramienne kandelabry z OSM (x, z): cztery przy schodach i cztery na górnym placu.
export const CANDELABRA = [[98.4, -14.4], [89.3, -39.3], [83.3, -55.6], [104, 2.2], [63.4, 16.2], [71.6, 38.4], [43.2, -39.6], [35.2, -61.8]];
// Granitowe podesty pod latarniami przy stopniach (obrys murków z OSM) w osiach trybuny: [u0, u1, v0, v1]; kolejność jak pierwsze cztery wpisy CANDELABRA. Pozostałe latarnie stoją na niskich płytach.
export const PODESTY = [[12.4, 14.9, 58.2, 63.3], [-14.1, -11.6, 58.2, 63.4], [-32, -29.2, 58.2, 63.4], [29.8, 33.3, 58.2, 63.3]], PODEST_H = 0.5, COKOL = { h: 1.7, dol: 0.85, gora: 0.66 };
export const podstawa = (i) => (i < PODESTY.length ? PODEST_H : 0.35); // na jakiej wysokości stoi cokół latarni
// Dziesięciometrowe maszty z pięcioma oprawami (OSM: light:count=5).
export const MASTS = [[231.5, -15.4], [166.1, -35.4], [184.8, -8.9], [134.4, 17.9], [229, -44.1], [154.1, -67.2], [217.8, -74.9]];
// Drzewa placu objęte okrągłymi ławkami.
export const RING_BENCHES = [[242.7, -75.3], [235.4, -74.3], [225.4, -71.6], [227.1, -77.6],
  [143.01, -61.65], [159.51, -27.58], [174.89, -23.7], [148.35, -92.52], [157.03, -77.27], [122.17, -34.64]]; // dalsze ze zdjęć z 2026 r.: przy północnym murze trybuny, na trawnikach i na dolnym placu
export const BOULDERS = [[133, -73, 20], [161, -106, 100], [180, -77, 30], [123.5, -56.2, 70], [185, -30, 10], [170, -7, 65], [125, 3, 15], [140, -9, 80], [186, -100, 40]];
// Ogrodzenie budowy TR Warszawa (obrys z OSM) i dwa żurawie.
export const SITE = [[98, -83.1], [83.6, -78.6], [79.9, -89.7], [57.1, -157.2], [52.4, -161.6], [46.2, -164], [42.4, -173.2], [47.2, -182.7], [55.6, -184.8], [62.9, -180.8], [69.1, -180.7], [71.4, -174.7], [77.1, -176.7], [78.1, -174.1], [126.9, -192], [128.7, -186.8], [141.4, -191.3], [168.2, -117.8], [173.6, -119.8], [178.1, -108.2], [162.7, -102.7], [142.7, -94.7], [128, -90.5], [116.3, -88.7]];
// Rodzaj ogrodzenia kolejnych odcinków SITE: k = barwne panele od placu, c = niski czarny płot od strony Pałacu, n = niebieska blacha.
export const hoarding = (i) => (i === 0 || i >= 18 ? 'k' : i <= 2 ? 'c' : 'n');
export const HOARD_H = { k: 2.3, c: 1.05, n: 2.2 };
export const CRANES = [{ x: 118, z: -98.5, h: 44, yaw: 25, jib: 48 }, { x: 92, z: -168, h: 52, yaw: 118, jib: 50 }];

// Białe bryły muzeum; decor/muzeum-sztuki.js okłada je jaśniejszym betonem z fugami.
export const SHELL = [];

export default {
  id: 'msn',
  name: 'Muzeum Sztuki Nowoczesnej',
  osm: ['w944207076', 'w1329680169', 'w1329680170'],
  build(osm) {
    const k = createKit(this.id, this.name, MSN), { h, w } = MSN;
    const white = { color: WHITE, roof: ROOF, style: STYLE.BLANK }, shade = { color: SHADE, roof: SHADE, style: STYLE.BLANK }, glass = { color: GLASS, roof: SHADE, style: STYLE.GLASS };
    // Obrys z wnękami: S = +u, N = −u, W = +v, E = −v. Bryła powstaje z pasów między kolejnymi wysokościami, na których coś się zmienia.
    const ring = (n, e = 0) => {
      const H = h - e, W = w - e, o = [], cut = (list, dir, f) => { for (const q of (list ?? []).slice().sort((a, b) => dir * (a.t[0] - b.t[0]))) for (const [t, d] of dir > 0 ? [[q.t[0], 0], [q.t[0], q.d], [q.t[1], q.d], [q.t[1], 0]] : [[q.t[1], 0], [q.t[1], q.d], [q.t[0], q.d], [q.t[0], 0]]) o.push(f(t, d)); };
      o.push([-H, -W]); cut(n.E, 1, (t, d) => [t, -W + d]); o.push([H, -W]); cut(n.S, 1, (t, d) => [H - d, t]); o.push([H, W]); cut(n.W, -1, (t, d) => [t, W - d]); o.push([-H, W]);
      return o;
    };
    const N = NOTCH, side = (k) => ({ s: 'S', w: 'W', e: 'E' })[k[0]], all = [...Object.entries(N).map(([k, q]) => ({ ...q, s: side(k), pane: true })), ...Object.entries(FIELD).map(([k, q]) => ({ ...q, s: side(k), field: k })), { ...PORTAL, s: 'W' }];
    const block = (y0, y1) => {
      const ys = [...new Set([y0, y1, ...all.flatMap((q) => q.y)])].filter((y) => y >= y0 && y <= y1).sort((a, b) => a - b);
      for (let i = 0; i < ys.length - 1; i++) {
        const m = (ys[i] + ys[i + 1]) / 2, on = all.filter((q) => m > q.y[0] && m < q.y[1]), n = {};
        for (const q of on) { if (q.pane && on.some((f) => f.field && N[f.field].t === q.t)) continue; (n[q.s] ??= []).push(q.field && on.some((p) => p.pane && p.t === N[q.field].t) ? { ...q, d: N[q.field].d } : q); }
        k.prism(ring(n), ys[i], ys[i + 1], white);
      }
    };
    // Parter: słupy i trzon z OSM, przycięte do spodu bryły. Trzon to szklany hol z wnętrzem (opcja lobby).
    for (const b of osm.filter((b) => b.g === 'w944207076' && b.y0 === 0)) {
      if (b.r[0].length <= 8) { k.raw({ ...b, id: `msn/${b.id}`, g: this.id, y1: Y.under * 100, w: undefined, n: this.name, s: STYLE.BLANK }, { color: WHITE, roof: SHADE }); continue; }
      const o = { ...b, id: `msn/${b.id}`, g: this.id, y1: Y.under * 100 - 10, w: undefined, n: this.name, s: STYLE.BLANK, c: 0x6b665e, rc: SHADE };
      k.solids.push(skin(o, { mode: MODE.PANEL, panel: 0x4a4137, lo: 0, lobby: { h: Y.under - 0.1, bay: 2.6, panel: 0x463d33, wall: 0x9d958a, fx: 0.022, head: 0.16 } }));
    }
    // Pełne białe ściany między szklanymi wejściami.
    for (const [a, b] of [[-38, -27], [-13, -1], [12, 24]]) { k.box(a, b, -14.6, -13.6, 0, Y.under - 0.04, white); if (a < 12) k.box(a + 3, b + 2, 13.6, 14.6, 0, Y.under - 0.04, white); } // od zachodu, na wprost portalu, jest szklane wejście główne
    k.box(40.3, 41.3, -6, 9, 0, Y.under - 0.04, white);
    // Bryła dolna, cofnięta szczelina i bryła górna.
    block(Y.under, Y.low); k.prism(ring({}, 1), Y.low, Y.up, { ...glass, color: 0x4c565b }); block(Y.up, Y.top);
    const solid = (list, H) => { const o = []; let a = -H; for (const [p, q] of list) { o.push([a, p]); a = q; } o.push([a, H]); return o.filter(([p, q]) => q - p > 0.1); }; // odcinki poza szkłem
    for (const [a, b] of solid(STRIPS.W, h - 0.4)) k.box(a, b, w - 1.4, w - 0.4, Y.low, Y.up + 0.03, white);
    for (const [a, b] of solid(STRIPS.E, h - 0.4)) k.box(a, b, -w + 0.4, -w + 1.4, Y.low, Y.up + 0.03, white);
    k.box(h - 1.4, h - 0.4, -w + 1.4, w - 1.4, Y.low, Y.up + 0.03, white); k.box(-h + 0.4, -h + 1.4, -w + 1.4, w - 1.4, Y.low, Y.up + 0.03, white);
    // Szyby w głębi wnęk i ościeża okna zachodniego węższego niż jego pole.
    for (const [key, q] of Object.entries(N)) { const [a, b] = q.t, [y0, y1] = q.y, e = 0.06, d = q.d, p = { S: [h - d - 0.4, h - d + 0.25, a + e, b - e], W: [a + e, b - e, w - d - 0.4, w - d + 0.25], E: [a + e, b - e, -w + d - 0.25, -w + d + 0.4] }[side(key)]; k.box(...p, y0 - 0.03, y1 + 0.03, glass); }
    for (const [a, b] of [[FIELD.westUp.t[0] - 0.05, N.westUp.t[0]], [N.westUp.t[1], FIELD.westUp.t[1] + 0.05]]) k.box(a, b, w - N.westUp.d - 0.3, w - FIELD.westUp.d, N.westUp.y[0] - 0.02, N.westUp.y[1] + 0.02, white);
    // Osobna wieża północna.
    const n = osm.find((b) => b.g === 'w1329680169');
    if (n) k.raw({ ...n, id: 'msn/wieza', g: this.id, y0: 0, y1: 2600, s: STYLE.BLANK, w: undefined, n: this.name }, { color: WHITE, roof: ROOF });

    SHELL.length = 0; SHELL.push(...k.solids.filter((b) => (b.c === WHITE || b.c === SHADE) && !b.loft));

    // --- trybuna honorowa według murków i schodów z OSM (w259909739 i sąsiednie); wysokości oszacowane ze zdjęć ---
    const t = createKit('trybuna', 'Trybuna honorowa', TRIBUNE), stone = { color: 0xa09a8e, roof: 0xb3ada0, style: STYLE.BLANK, granite: true }, dark = { color: 0x64646a, roof: 0x77777c, style: STYLE.BLANK, granite: true };
    const { h0, h1, h2 } = TRYB, rise = (h1 - h0) / 5;
    t.loft([[0, t.rect(-12.95, 12.95, -4.72, -3.4)], [2.5, t.rect(-12.4, 12.4, -4.45, -3.4)]], stone); t.loft([[2.5, t.rect(-12.1, 12.1, -4.3, -3.42)], [3.1, t.rect(-12, 12, -4.22, -3.42)]], stone);
    for (const s of [-1, 1]) for (const [a, b, y] of [[-3.9, 1, 3], [1, 2.7, 2.55], [2.7, 5.6, 2.2]]) t.box(...[s * 12.95, s * 12.05].sort((p, q) => p - q), a, b, 0, y, stone); // mury boczne; skos i zwieńczenie w decor/plac-centralny.js
    t.box(-12.05, 12.05, -3.4, -0.1, 0, h2, dark); t.box(-5.4, 2.2, -0.1, 0.7, 0, h2, dark); t.box(-12.05, -5.4, -0.1, 1, 0, h2, dark); // taras
    for (let i = 0; i < 5; i++) { // schody południowe (dwa biegi po pięć stopni), bieg i pochylnia od północy
      t.box(2.2, 9, 3.1, 5.1 - i * 0.4, h0 + i * rise, h0 + (i + 1) * rise, i < 4 ? { ...dark, stairs: true } : dark); t.box(2.2, 9, -0.1, 1.5 - i * 0.32, h1 + i * rise, h1 + (i + 1) * rise, i < 4 ? { ...dark, stairs: true } : dark);
      t.box(-7.5, -5.4, 3.9, 5.6 - i * 0.34, h0 + i * rise, h0 + (i + 1) * rise, i < 4 ? { ...dark, stairs: true } : dark); t.box(-7.5, -5.4, 1, 3.9 - i * 0.58, h1 + i * rise, h1 + (i + 1) * rise, i < 4 ? { ...dark, stairs: true } : dark);
    }
    t.box(2.2, 9, -0.1, 3.1, h0, h1, dark); t.box(-7.5, -5.4, 1, 3.9, h0, h1, dark); t.box(-7.5, 9.4, 0.7, 7.2, 0, h0, dark); // podest dolny
    for (let i = 0; i < 3; i++) { const y = [(i * h0) / 3, ((i + 1) * h0) / 3]; t.box(3.6, 9.4 - i * 0.02, 7.2, 9.6 - i * 0.45, ...y, i < 2 ? { ...stone, stairs: true } : stone); t.box(-10.1 + i * 1.1, -7.5, 5.6, 7.2, ...y, i < 2 ? { ...stone, stairs: true } : stone); t.box(-10.1 + i * 4.5, 3.6, 7.24, 8.6, ...y.map((q) => q * 0.96), i < 2 ? { ...stone, stairs: true } : stone); }
    TRYB.beds.forEach(([a, b, c, d, y], i) => t.box(a + 0.03, b - 0.03, c + 0.03, d - 0.03, i > 2 && i < 6 ? h2 : 0, y, dark)); // donice; te na tarasie zaczynają się od jego poziomu, żeby ściany się nie pokrywały

    // --- drobne bryły placu: cokoły kandelabrów, nogi ławek kręgowych, granitowe głazy ---
    const s = createKit('plac-centralny', 'Plac Centralny', { x: 0, z: 0, angle: 0 }), gran = { color: GRANITE, roof: 0xb6b4ae, style: STYLE.BLANK }, metal = { color: 0x4a4f52, roof: 0x4a4f52, style: STYLE.BLANK };
    const turned = (x, z, a, l, d) => { const c = Math.cos((a * Math.PI) / 180), q = Math.sin((a * Math.PI) / 180); return [[-l, -d], [l, -d], [l, d], [-l, d]].map(([u, v]) => [x + u * c - v * q, z + u * q + v * c]); };
    PODESTY.forEach(([a, b, c, d]) => t.box(a, b, c, d, 0, PODEST_H, { color: 0xaeaca6, roof: 0xb9b7b1, style: STYLE.BLANK, granite: true }));
    CANDELABRA.forEach(([x, z], i) => { const y = podstawa(i), r = COKOL.gora - 0.02; if (i >= PODESTY.length) s.prism(turned(x, z, 70, 1, 1), 0, y, gran); s.prism(turned(x, z, 70, r, r), y, y + COKOL.h - 0.02, gran); }); // skośne ściany cokołu dokłada decor/plac-centralny.js
    for (const [x, z] of RING_BENCHES) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; s.prism(turned(x + Math.cos(a) * 1.45, z + Math.sin(a) * 1.45, (a * 180) / Math.PI, 0.2, 0.03), 0, 0.42, metal); }
    for (const [x, z, a] of BOULDERS) s.prism(turned(x, z, a, 0.85, 0.42), 0, 0.55, gran);
    // Budowa TR Warszawa: fundamenty żurawi, kontenery socjalne, ściany żelbetowe stanu zero.
    const b = createKit('tr-budowa', 'Budowa TR Warszawa', { x: 151, z: -48, angle: 70 }), raw = { color: 0xa6a49e, roof: 0xb2b0aa, style: STYLE.BLANK };
    for (const { x, z } of CRANES) s.prism(turned(x, z, 70, 2.6, 2.6), 0, 1.4, raw);
    b.box(-149.85, -147.75, 35.67, 52.93, 0, 5.05, { color: 0xb9bdbb, roof: 0xc3c6c4, style: STYLE.BLANK }); // rdzeń ośmiu kontenerów, schowany w modelu z decor/budowa.js: daje cień i mapę światła; kolizje i schody: KONTENERY w plac-meble.js
    return [...k.solids, ...t.solids, ...s.solids, ...b.solids];
  },
};
