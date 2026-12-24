// Muzeum Sztuki Nowoczesnej oraz stałe bryły placu Centralnego: trybuna honorowa, kandelabry, ławki kręgowe, głazy, plac budowy TR.
// u rośnie na południe (wzdłuż Marszałkowskiej), v na zachód (w stronę Pałacu). Nawierzchnie i detale: decor/plac-centralny.js, decor/muzeum-sztuki.js.
import { createKit, STYLE } from './kit.js';
import { skin, MODE } from './skorki.js';

const WHITE = 0xf3f3ef, SHADE = 0xe3e3de, ROOF = 0xe9e9e4, GLASS = 0x5e6d74, GRANITE = 0xaeaca6;
export const MSN = { x: 204.8, z: -144.1, angle: 69.86, h: 52.1, w: 20 }; // połowy długości i szerokości
export const Y = { under: 3.6, low: 12.4, up: 13.5, top: 26 };
// Wnęki okienne odczytane ze zdjęć: [od, do] wzdłuż ściany, [dół, góra] w metrach.
export const NOTCH = {
  southUp: { t: [-8.2, 1.2], y: [16.2, 20.8] }, southLow: { t: [-3, 1.2], y: [7, 11.6] },
  westUp: { t: [-11.5, 8], y: [16, 21.4] }, westLow: { t: [-6, 8], y: [5.6, 9.6] }, westSmall: { t: [-28, -25], y: [7.2, 10] },
  eastUp: { t: [-14, 2], y: [16, 22.6] }, eastLow: { t: [24, 40], y: [5.2, 10.6] }, eastMid: { t: [-12, 4], y: [6.4, 10.8] },
};
// Trybuna honorowa: środek i kierunek (oś długa równoległa do frontu Pałacu).
export const TRIBUNE = { x: 151.6, z: -48.2, angle: 70 };
// Pięcioramienne kandelabry z OSM (x, z): cztery przy schodach i cztery na górnym placu.
export const CANDELABRA = [[98.4, -14.4], [89.3, -39.3], [83.3, -55.6], [104, 2.2], [63.4, 16.2], [71.6, 38.4], [43.2, -39.6], [35.2, -61.8]];
// Drzewa placu objęte okrągłymi ławkami.
export const RING_BENCHES = [[242.7, -75.3], [235.4, -74.3], [225.4, -71.6], [227.1, -77.6]];
export const BOULDERS = [[133, -73, 20], [161, -106, 100], [180, -77, 30], [116, -58, 70], [185, -30, 10], [170, -7, 65], [125, 3, 15], [140, -9, 80], [186, -100, 40]];
// Ogrodzenie budowy TR Warszawa (obrys z OSM) i dwa żurawie.
export const SITE = [[98, -83.1], [83.6, -78.6], [79.9, -89.7], [57.1, -157.2], [52.4, -161.6], [46.2, -164], [42.4, -173.2], [47.2, -182.7], [55.6, -184.8], [62.9, -180.8], [69.1, -180.7], [71.4, -174.7], [77.1, -176.7], [78.1, -174.1], [126.9, -192], [128.7, -186.8], [141.4, -191.3], [168.2, -117.8], [173.6, -119.8], [178.1, -108.2], [162.7, -102.7], [142.7, -94.7], [128, -90.5], [116.3, -88.7]];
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
    // Obrys z wnękami: S = +u, N = −u, W = +v, E = −v.
    const ring = (n, e = 0) => {
      const H = h - e, W = w - e, o = [], cut = (list, dir, f) => { if (list) for (const q of [list].flat(1).sort((a, b) => dir * (a.t[0] - b.t[0]))) for (const [t, d] of dir > 0 ? [[q.t[0], 0], [q.t[0], q.d], [q.t[1], q.d], [q.t[1], 0]] : [[q.t[1], 0], [q.t[1], q.d], [q.t[0], q.d], [q.t[0], 0]]) o.push(f(t, d)); };
      o.push([-H, -W]); cut(n.E, 1, (t, d) => [t, -W + d]); o.push([H, -W]); cut(n.S, 1, (t, d) => [H - d, t]); o.push([H, W]); cut(n.W, -1, (t, d) => [t, W - d]); o.push([-H, W]);
      return o;
    };
    const N = NOTCH, at = (q, d) => ({ t: q.t, d }), band = (y0, y1, n) => k.prism(ring(n), y0, y1, white);
    // Parter: słupy i trzon z OSM, przycięte do spodu bryły. Trzon to szklany hol z wnętrzem (opcja lobby).
    for (const b of osm.filter((b) => b.g === 'w944207076' && b.y0 === 0)) {
      if (b.r[0].length <= 8) { k.raw({ ...b, id: `msn/${b.id}`, g: this.id, y1: Y.under * 100, w: undefined, n: this.name, s: STYLE.BLANK }, { color: WHITE, roof: SHADE }); continue; }
      const o = { ...b, id: `msn/${b.id}`, g: this.id, y1: Y.under * 100 - 10, w: undefined, n: this.name, s: STYLE.BLANK, c: 0x6b665e, rc: SHADE };
      k.solids.push(skin(o, { mode: MODE.PANEL, panel: 0x4a4137, lo: 0, lobby: { h: Y.under - 0.1, bay: 2.6, panel: 0x463d33, wall: 0x9d958a, fx: 0.022, head: 0.16 } }));
    }
    // Pełne białe ściany między szklanymi wejściami.
    for (const [a, b] of [[-38, -27], [-13, -1], [12, 24]]) { k.box(a, b, -14.6, -13.6, 0, Y.under - 0.04, white); k.box(a + 3, b + 2, 13.6, 14.6, 0, Y.under - 0.04, white); }
    k.box(40.3, 41.3, -6, 9, 0, Y.under - 0.04, white);
    // Bryła dolna, cofnięta szczelina i bryła górna.
    band(Y.under, 5.2, {}); band(5.2, 5.6, { E: [at(N.eastLow, 3)] }); band(5.6, 7, { W: [at(N.westLow, 1.6)], E: [at(N.eastLow, 3), at(N.eastMid, 1.8)] });
    band(7, 9.6, { S: [at(N.southLow, 0.9)], W: [at(N.westLow, 1.6), at(N.westSmall, 0.9)], E: [at(N.eastLow, 3), at(N.eastMid, 1.8)] });
    band(9.6, 10.6, { S: [at(N.southLow, 0.9)], E: [at(N.eastLow, 3), at(N.eastMid, 1.8)] }); band(10.6, 11.6, { S: [at(N.southLow, 0.9)] }); band(11.6, Y.low, {});
    k.prism(ring({}, 1), Y.low, Y.up, { ...glass, color: 0x4c565b });
    for (const [a, b] of [[-h + 0.98, -30], [-14, 8], [30, h - 0.98]]) { k.box(a, b, w - 1.4, w - 0.9, Y.low, Y.up + 0.03, shade); k.box(a, b, -w + 0.9, -w + 1.4, Y.low, Y.up + 0.03, shade); }
    k.box(h - 1.4, h - 0.9, -w + 1.4, w - 1.4, Y.low, Y.up + 0.03, shade);
    band(Y.up, 16, {}); band(16, 20.8, { S: [at(N.southUp, 1.3)], W: [at(N.westUp, 1.8)], E: [at(N.eastUp, 5)] });
    band(20.8, 21.4, { S: [at(N.southUp, 1.3)], W: [at(N.westUp, 1.8)], E: [at(N.eastUp, 5)] }); band(21.4, 22.6, { S: [at(N.southUp, 1.3)], E: [at(N.eastUp, 5)] });
    band(22.6, Y.top, { S: [at(N.southUp, 1.3)] });
    // Szyby w głębi wnęk i cofnięte wypełnienie nad oknem południowym.
    const pane = (q, dir, d) => { const [a, b] = q.t, [y0, y1] = q.y, e = 0.06, p = { S: [h - d - 0.4, h - d + 0.25, a + e, b - e], W: [a + e, b - e, w - d - 0.4, w - d + 0.25], E: [a + e, b - e, -w + d - 0.25, -w + d + 0.4] }[dir]; k.box(...p, y0 - 0.03, y1 + 0.03, glass); };
    pane(N.southUp, 'S', 1.3); pane(N.southLow, 'S', 0.9); pane(N.westUp, 'W', 1.8); pane(N.westLow, 'W', 1.6); pane(N.westSmall, 'W', 0.9); pane(N.eastUp, 'E', 5); pane(N.eastLow, 'E', 3); pane(N.eastMid, 'E', 1.8);
    k.box(h - 1.7, h - 0.75, N.southUp.t[0] + 0.05, N.southUp.t[1] - 0.05, 20.8, 25.3, white); k.box(h - 1.7, h - 0.75, N.southUp.t[0] + 0.05, N.southUp.t[1] - 0.05, 16, 16.2, white);
    // Osobna wieża północna.
    const n = osm.find((b) => b.g === 'w1329680169');
    if (n) k.raw({ ...n, id: 'msn/wieza', g: this.id, y0: 0, y1: 2600, s: STYLE.BLANK, w: undefined, n: this.name }, { color: WHITE, roof: ROOF });

    SHELL.length = 0; SHELL.push(...k.solids.filter((b) => (b.c === WHITE || b.c === SHADE) && !b.loft));

    // --- trybuna honorowa: ściana frontowa o pochyłych końcach, podest ze stopniami i donice ---
    const t = createKit('trybuna', 'Trybuna honorowa', TRIBUNE), stone = { color: 0x9b9992, roof: 0xb4b3ac, style: STYLE.BLANK };
    t.loft([[0, t.rect(-12.9, 12.9, -7.4, -5.2)], [2.5, t.rect(-12.1, 12.1, -7.05, -5.2)]], stone);
    t.loft([[2.5, t.rect(-11.2, 11.2, -6.75, -5.25)], [3.3, t.rect(-10.9, 10.9, -6.6, -5.25)]], stone);
    for (let i = 0; i < 6; i++) t.box(-10.6 + i * 0.03, 10.6 - i * 0.03, -5.2 - i * 0.01, 1.9 - i * 0.55, i * 0.3, (i + 1) * 0.3, stone);
    for (const s of [-1, 1]) t.box(...[s * 12.1, s * 10.7].sort((a, b) => a - b), -5.3, 2.6, 0, 2.3, stone);
    for (const [a, b] of [[-9.8, -4.6], [4.2, 9.6]]) t.box(a, b, 2.2, 5, 0, 0.95, stone);
    t.box(-3, 2.2, -4.7, -3, 1.8, 2.5, stone);

    // --- drobne bryły placu: cokoły kandelabrów, nogi ławek kręgowych, granitowe głazy ---
    const s = createKit('plac-centralny', 'Plac Centralny', { x: 0, z: 0, angle: 0 }), gran = { color: GRANITE, roof: 0xb6b4ae, style: STYLE.BLANK }, metal = { color: 0x4a4f52, roof: 0x4a4f52, style: STYLE.BLANK };
    const turned = (x, z, a, l, d) => { const c = Math.cos((a * Math.PI) / 180), q = Math.sin((a * Math.PI) / 180); return [[-l, -d], [l, -d], [l, d], [-l, d]].map(([u, v]) => [x + u * c - v * q, z + u * q + v * c]); };
    for (const [x, z] of CANDELABRA) { s.prism(turned(x, z, 70, 1, 1), 0, 0.35, gran); s.prism(turned(x, z, 70, 0.62, 0.62), 0.35, 1.5, gran); }
    for (const [x, z] of RING_BENCHES) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; s.prism(turned(x + Math.cos(a) * 1.45, z + Math.sin(a) * 1.45, (a * 180) / Math.PI, 0.2, 0.03), 0, 0.42, metal); }
    for (const [x, z, a] of BOULDERS) s.prism(turned(x, z, a, 0.85, 0.42), 0, 0.55, gran);
    // Budowa TR Warszawa: fundamenty żurawi, kontenery socjalne, ściany żelbetowe stanu zero.
    const b = createKit('tr-budowa', 'Budowa TR Warszawa', { x: 151, z: -48, angle: 70 }), raw = { color: 0xa6a49e, roof: 0xb2b0aa, style: STYLE.BLANK };
    for (const { x, z } of CRANES) s.prism(turned(x, z, 70, 2.6, 2.6), 0, 1.4, raw);
    for (let i = 0; i < 4; i++) for (let f = 0; f < 2; f++) b.box(-150 + 0.04 * f, -147.6 - 0.04 * f, 35.5 + i * 4.4 + 0.02 * f, 39.8 + i * 4.4 - 0.02 * f, f * 2.6, f * 2.6 + 2.56, { color: i % 2 ? 0xd9dadb : 0x5f86a8, roof: 0xc9caca, style: STYLE.BLANK });
    return [...k.solids, ...t.solids, ...s.solids, ...b.solids];
  },
};
